-- KVIZONA · sigurnosne zakrpe nakon pregleda (9. 12. 2026.)
-- 1) štoperica se više ne može resetirati ponovnim traženjem pitanja
-- 2) gost igra vježbu s drugim pitanjima (službena pitanja turnira i dnevnog izazova samo za prijavljene)
-- 3) ograničenje broja pokušaja bez prijave (zaštita baze od zatrpavanja)
-- 4) kviz za događaj ne može se popuniti napuštenim lažnim imenima
-- 5) sumnjivo brzi savršeni rezultati vidljivi su adminu
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

-- je li igraču pitanje na redu već poslano (dok je otvoreno, štoperica se ne može vratiti na početak)
alter table public.sq_plays add column if not exists q_open boolean not null default true;
create index if not exists sq_anon_started on public.sq_plays (started_at) where user_id is null;

-- ===== zatvaranje pitanja: sljedeće pitanje još nije poslano =====
create or replace function public.sq_close(p uuid, ok boolean, base int, your text, el int, extra jsonb) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays; d jsonb; lim int; pts int := 0; ev public.events; ans jsonb;
begin
  select * into pl from public.sq_plays where id = p;
  d := pl.qs->pl.idx; lim := public.sq_limit(d);
  if ok then pts := base + case when pl.bonus then round(greatest(0, lim - el)::numeric / lim * 5)::int else 0 end; end if;
  update public.sq_plays set idx = idx + 1, score = score + pts, correct = correct + ok::int, ms = ms + least(el, lim),
    answers = answers || jsonb_build_array(jsonb_build_object('c', d->>'_c', 'ok', ok, 'pts', pts, 'el', el)),
    st = '{}', q_open = false, finished = (pl.idx + 1 >= pl.n)
  where id = p returning * into pl;
  if pl.finished then
    if pl.mode = 'dnevni' and pl.user_id is not null then
      select jsonb_agg(jsonb_build_object('c', x->>'c', 'ok', (x->>'ok')::boolean)) into ans from jsonb_array_elements(pl.answers) x;
      insert into public.results (user_id, day, mode, category, score, max, correct, total, answers)
      values (pl.user_id, pl.ref::date, 'dnevni', 'mix', pl.score, pl.n * 10, pl.correct, pl.n, ans) on conflict do nothing;
    elsif pl.mode = 'event' then
      select * into ev from public.events where code = pl.ref;
      if found then
        insert into public.event_results (event_id, name, score, correct, total) values (ev.id, pl.name, pl.score, pl.correct, pl.n)
        on conflict do nothing;
      end if;
    end if;
  end if;
  return jsonb_build_object('final', true, 'ok', ok, 'pts', pts, 'score', pl.score, 'correct', pl.correct, 'your', your,
    'explanation', coalesce(d->>'explanation', ''), 'rv', public.sq_reveal(d, pl.id::text || (pl.idx - 1)) || coalesce(extra, '{}'),
    'done', pl.finished, 'i', pl.idx - 1);
end $$;

-- ===== slanje pitanja: vrijeme počinje samo kad se pitanje prvi put pošalje =====
create or replace function public.sq_deliver(p uuid) returns public.sq_plays
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays;
begin
  select * into pl from public.sq_plays where id = p;
  if pl.finished then return pl; end if;
  if pl.q_open then
    -- pitanje je već poslano: ako mu je isteklo vrijeme, vrijedi kao propušteno i šalje se sljedeće
    if pl.q_sent < now() - make_interval(secs => public.sq_limit(pl.qs->pl.idx) / 1000 + 3) then
      perform public.sq_close(pl.id, false, 0, '—', public.sq_limit(pl.qs->pl.idx), null);
      select * into pl from public.sq_plays where id = p;
      if pl.finished then return pl; end if;
    else
      return pl;                                     -- isto pitanje, štoperica teče dalje
    end if;
  end if;
  update public.sq_plays set q_sent = now(), q_open = true where id = p returning * into pl;
  return pl;
end $$;

create or replace function public.sq_next(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays;
begin
  select * into pl from public.sq_plays where id = p for update;
  if not found or pl.finished then raise exception 'igra_nema_pokusaja'; end if;
  if pl.mode <> 'event' and pl.user_id is distinct from auth.uid() then raise exception 'igra_tudji_pokusaj'; end if;
  pl := public.sq_deliver(p);
  if pl.finished then raise exception 'igra_nema_pokusaja'; end if;
  return public.sq_q(pl) || jsonb_build_object('tleft', greatest(0, public.sq_limit(pl.qs->pl.idx) / 1000 - floor(extract(epoch from now() - pl.q_sent))::int));
end $$;

-- ===== potez: samo na pitanje koje je poslano =====
do $$
declare src text;
begin
  -- u postojeći sq_act ubaci provjeru da je pitanje poslano (bez prepisivanja cijele funkcije)
  select pg_get_functiondef('public.sq_act(uuid, jsonb)'::regprocedure) into src;
  if position('igra_pitanje_nije_poslano' in src) = 0 then
    src := replace(src, 'd := pl.qs->pl.idx; t := coalesce(d->>''type'', ''abc'');',
      'if not pl.q_open then raise exception ''igra_pitanje_nije_poslano''; end if;' || chr(10) || '  d := pl.qs->pl.idx; t := coalesce(d->>''type'', ''abc'');');
    if position('igra_pitanje_nije_poslano' in src) = 0 then raise exception 'zakrpa sq_act nije uspjela'; end if;
    execute src;
  end if;
end $$;

-- ===== početak ili nastavak: bez resetiranja štoperice, s ograničenjem za goste =====
create or replace function public.sq_begin(m text, r text, qs jsonb, nm text, bon boolean) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays;
begin
  if auth.uid() is not null and m <> 'event' then
    select * into pl from public.sq_plays where mode = m and ref = r and user_id = auth.uid();
  elsif m = 'event' then
    select * into pl from public.sq_plays where mode = m and ref = r and lower(name) = lower(nm);
  end if;
  if found and pl.finished then raise exception 'igra_vec_odigrana'; end if;
  if pl.id is null then
    if auth.uid() is null and m <> 'event' then
      delete from public.sq_plays where user_id is null and mode <> 'event' and started_at < now() - interval '1 day';
      if (select count(*) from public.sq_plays where user_id is null and mode <> 'event' and started_at > now() - interval '10 minutes') >= 300 then
        raise exception 'igra_previse';
      end if;
    end if;
    insert into public.sq_plays (mode, ref, user_id, name, qs, n, bonus)
    values (m, r, case when m = 'event' then null else auth.uid() end, nm, qs, jsonb_array_length(qs), bon) returning * into pl;
  else
    pl := public.sq_deliver(pl.id);
    if pl.finished then raise exception 'igra_vec_odigrana'; end if;
  end if;
  return jsonb_build_object('play', pl.id, 'mode', pl.mode, 'score', pl.score, 'correct', pl.correct, 'n', pl.n, 'bonus', pl.bonus,
    'q', public.sq_q(pl) || jsonb_build_object('tleft', greatest(0, public.sq_limit(pl.qs->pl.idx) / 1000 - floor(extract(epoch from now() - pl.q_sent))::int)));
end $$;

-- ===== gost: vježba s drugim pitanjima iste vrste (službena pitanja ostaju tajna do igre) =====
create or replace function public.tournament_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.tournament_weeks := public.tournament_week_row(); qs jsonb;
begin
  if coalesce(array_length(w.qids, 1), 0) < 5 then raise exception 'turnir_nema_pitanja'; end if;
  if auth.uid() is null then
    select public.sq_load(array_agg(id)) into qs from (
      select id::text as id from public.questions where status = 'approved' and category = w.category and not (id::text = any(w.qids))
      order by random() limit 15) t;
    if coalesce(jsonb_array_length(qs), 0) < 5 then raise exception 'turnir_nema_pitanja'; end if;
    return public.sq_begin('turnir', 'vjezba-' || w.week, qs, null, true);
  end if;
  if exists (select 1 from public.sq_plays where mode = 'turnir' and ref = w.week::text and user_id = auth.uid() and finished) then
    raise exception 'turnir_vec_odigran';
  end if;
  return public.sq_begin('turnir', w.week::text, public.sq_load(w.qids), null, true);
end $$;

create or replace function public.daily_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare dd public.daily_days := public.daily_day_row(); qs jsonb;
begin
  if coalesce(array_length(dd.qids, 1), 0) < 5 then raise exception 'dnevni_nema_pitanja'; end if;
  if auth.uid() is null then
    select public.sq_load(array_agg(id order by random())) into qs from (
      select distinct on (category) id::text as id from public.questions
      where status = 'approved' and category in ('povijest','geografija','umjetnost','sport','znanost','hrvatska','film','glazba','mitologija','hrana')
        and not (id::text = any(dd.qids))
      order by category, random()) t;
    if coalesce(jsonb_array_length(qs), 0) < 5 then raise exception 'dnevni_nema_pitanja'; end if;
    return public.sq_begin('dnevni', 'vjezba-' || dd.day, qs, null, false);
  end if;
  if exists (select 1 from public.sq_plays where mode = 'dnevni' and ref = dd.day::text and user_id = auth.uid() and finished)
     or exists (select 1 from public.results where user_id = auth.uid() and mode = 'dnevni' and day = dd.day) then
    raise exception 'dnevni_vec_odigran';
  end if;
  return public.sq_begin('dnevni', dd.day::text, public.sq_load(dd.qids), null, false);
end $$;

-- ===== kviz za događaj: mjesta zauzimaju samo završeni i trenutačno aktivni igrači =====
create or replace function public.event_start(c text, n text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare e public.events; nm text := btrim(regexp_replace(coalesce(n, ''), '\s+', ' ', 'g'));
begin
  select * into e from public.events where code = upper(btrim(c)) and expires_at > now();
  if not found then raise exception 'NEMA_KVIZA'; end if;
  if char_length(nm) < 2 or char_length(nm) > 24 or nm ~ '[<>]' then raise exception 'IME_NEISPRAVNO'; end if;
  if public.nick_bad(nm) then raise exception 'IME_NEDOZVOLJENO'; end if;
  if exists (select 1 from public.event_results where event_id = e.id and lower(name) = lower(nm)) then raise exception 'IME_ZAUZETO'; end if;
  if not exists (select 1 from public.sq_plays where mode = 'event' and ref = e.code and lower(name) = lower(nm)) then
    -- napušteni pokušaji (stariji od 30 min) ne zauzimaju mjesto
    if (select count(*) from public.event_results where event_id = e.id)
       + (select count(*) from public.sq_plays where mode = 'event' and ref = e.code and not finished and started_at > now() - interval '30 minutes') >= e.max_players then
      raise exception 'POPUNJENO';
    end if;
    -- najviše 3 pokušaja po mjestu ukupno (sprječava beskonačno „vježbanje“ pod lažnim imenima)
    if (select count(*) from public.sq_plays where mode = 'event' and ref = e.code) >= e.max_players * 3 then raise exception 'POPUNJENO'; end if;
  end if;
  return public.sq_begin('event', e.code,
    (select coalesce(jsonb_agg(q || jsonb_build_object('_c', 'event') order by k), '[]') from jsonb_array_elements(e.questions) with ordinality x(q, k)),
    nm, true);
exception when unique_violation then raise exception 'IME_ZAUZETO';
end $$;

-- ===== admin: sumnjivo brzi savršeni rezultati =====
create or replace function public.suspicious_plays() returns table (mode text, ref text, nickname text, score int, correct int, n int, avg_s numeric, started_at timestamptz)
language sql stable security definer set search_path = public
as $$
  select t.mode, t.ref, coalesce(p.nickname, t.name), t.score, t.correct, t.n,
         round(t.ms / 1000.0 / greatest(t.n, 1), 1), t.started_at
  from public.sq_plays t left join public.profiles p on p.user_id = t.user_id
  where public.is_admin() and t.finished and (t.user_id is not null or t.mode = 'event')
    and t.started_at > now() - interval '30 days'
    and t.correct >= t.n - 1 and t.ms / greatest(t.n, 1) < 2500
  order by t.started_at desc limit 100
$$;
revoke all on function public.suspicious_plays() from public, anon;
grant execute on function public.suspicious_plays() to authenticated;

revoke all on function public.sq_deliver(uuid) from public, anon, authenticated;
grant execute on function public.sq_next(uuid), public.tournament_start(), public.daily_start(), public.event_start(text, text) to anon, authenticated;

commit;
select 'Sigurnosne zakrpe su postavljene.' as poruka;
