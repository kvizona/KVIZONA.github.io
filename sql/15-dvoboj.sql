-- KVIZONA · Dvoboj uživo: dva igrača istodobno igraju istih 10 pitanja (Miks).
-- Svaki igrač ima svoj pokušaj u sq_plays (mode 'duel'), pa odgovore i bodove provjerava isti serverski kod kao u turniru.
-- Sljedeće pitanje dobiva se tek kad su oba igrača završila prethodno.
begin;

alter table public.sq_plays drop constraint if exists sq_plays_mode_check;
alter table public.sq_plays add constraint sq_plays_mode_check check (mode in ('turnir','dnevni','event','duel'));

create table if not exists public.duel_rooms (
  code       text primary key,
  p1         uuid not null,              -- pokušaj izazivača (sq_plays.id)
  p2         uuid,                       -- pokušaj protivnika
  u1         uuid,
  n1         text not null,
  n2         text,
  start_at   timestamptz,                -- početak (nekoliko sekundi nakon ulaska protivnika)
  seen1      timestamptz not null default now(),
  seen2      timestamptz,
  left_by    int,                        -- 1 ili 2: igrač koji je napustio dvoboj
  rematch    text,                       -- kod sobe za revanš
  created_at timestamptz not null default now()
);
create index if not exists duel_rooms_created on public.duel_rooms (created_at);
alter table public.duel_rooms enable row level security;
revoke all on public.duel_rooms from anon, authenticated;

-- 10 pitanja, po jedno iz svake opće kategorije; samo brze vrste; bez službenih pitanja turnira i dnevnog izazova.
create or replace function public.duel_pick() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.tournament_weeks := public.tournament_week_row(); dd public.daily_days := public.daily_day_row(); qs jsonb;
begin
  select public.sq_load(array_agg(id order by random())) into qs from (
    select distinct on (category) id::text as id from public.questions
    where status = 'approved'
      and category in ('povijest','geografija','umjetnost','sport','znanost','hrvatska','film','glazba','mitologija','hrana')
      and coalesce(data->>'type', 'abc') in ('abc','istina','upis')
      and not (id::text = any(coalesce(w.qids, '{}'))) and not (id::text = any(coalesce(dd.qids, '{}')))
    order by category, random()) t;
  if coalesce(jsonb_array_length(qs), 0) < 5 then raise exception 'dvoboj_nema_pitanja'; end if;
  return qs;
end $$;

create or replace function public.duel_name(nm text) returns text
language sql stable security definer set search_path = public
as $$ select left(coalesce(nullif(trim(regexp_replace(
  coalesce((select nickname from public.profiles where user_id = auth.uid()), nm, ''), '[<>]', '', 'g')), ''), 'Igrač'), 20) $$;

create or replace function public.duel_play(c text, qs jsonb, nm text) returns uuid
language plpgsql security definer set search_path = public
as $$
declare id uuid;
begin
  insert into public.sq_plays (mode, ref, user_id, name, qs, n, bonus, q_open)
  values ('duel', c, auth.uid(), nm, qs, jsonb_array_length(qs), true, false) returning sq_plays.id into id;
  return id;
end $$;

-- Nova soba. Vraća kod sobe i tajni id pokušaja (zna ga samo taj igrač).
create or replace function public.duel_create(nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare c text; qs jsonb; p uuid; n text := public.duel_name(nm); tries int := 0;
begin
  delete from public.sq_plays where mode = 'duel' and started_at < now() - interval '1 day';
  delete from public.duel_rooms where created_at < now() - interval '1 day';
  if (select count(*) from public.duel_rooms where created_at > now() - interval '10 minutes') >= 200 then raise exception 'igra_previse'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPRSTUVZ23456789', 1 + floor(random() * 28)::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from public.duel_rooms where code = c);
    tries := tries + 1; if tries > 20 then raise exception 'igra_previse'; end if;
  end loop;
  qs := public.duel_pick();
  p := public.duel_play(c, qs, n);
  insert into public.duel_rooms (code, p1, u1, n1) values (c, p, auth.uid(), n);
  return jsonb_build_object('code', c, 'play', p, 'me', 1, 'n', jsonb_array_length(qs));
end $$;

-- Ulazak u sobu s kodom.
create or replace function public.duel_join(c text, nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.duel_rooms; p uuid; n text := public.duel_name(nm); qs jsonb;
begin
  select * into r from public.duel_rooms where code = upper(trim(c)) for update;
  if not found or r.created_at < now() - interval '30 minutes' then raise exception 'dvoboj_nema'; end if;
  if r.p2 is not null then raise exception 'dvoboj_pun'; end if;
  if auth.uid() is not null and auth.uid() = r.u1 then raise exception 'dvoboj_sam'; end if;
  if lower(n) = lower(r.n1) then n := left(n, 18) || ' 2'; end if;
  select pl.qs into qs from public.sq_plays pl where pl.id = r.p1;
  p := public.duel_play(r.code, qs, n);
  update public.duel_rooms set p2 = p, n2 = n, seen2 = now(), start_at = now() + interval '4 seconds' where code = r.code;
  return jsonb_build_object('code', r.code, 'play', p, 'me', 2, 'n', jsonb_array_length(qs));
end $$;

-- Stanje dvoboja za igrača s pokušajem p (poziva se svake sekunde; ujedno javlja da je igrač još tu).
create or replace function public.duel_state(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.duel_rooms; me int; a public.sq_plays; b public.sq_plays; gone int;
begin
  select * into r from public.duel_rooms where p1 = p or p2 = p;
  if not found then raise exception 'dvoboj_nema'; end if;
  me := case when r.p1 = p then 1 else 2 end;
  if me = 1 then update public.duel_rooms set seen1 = now() where code = r.code;
  else update public.duel_rooms set seen2 = now() where code = r.code; end if;
  select * into a from public.sq_plays where id = case when me = 1 then r.p1 else r.p2 end;
  select * into b from public.sq_plays where id = case when me = 1 then r.p2 else r.p1 end;
  -- protivnik se ne javlja više od 20 s tijekom igre: napustio je dvoboj
  if r.left_by is null and r.start_at is not null and not (a.finished and b.finished) then
    gone := case when me = 1 and r.seen2 < now() - interval '20 seconds' and not b.finished then 2
                 when me = 2 and r.seen1 < now() - interval '20 seconds' and not b.finished then 1 end;
    if gone is not null then update public.duel_rooms set left_by = gone where code = r.code; r.left_by := gone; end if;
  end if;
  return jsonb_build_object('code', r.code, 'me', me,
    'my_name', case when me = 1 then r.n1 else r.n2 end, 'op_name', case when me = 1 then r.n2 else r.n1 end,
    'joined', r.p2 is not null, 'start_in', case when r.start_at is null then null else greatest(0, extract(epoch from r.start_at - now())) end,
    'n', a.n, 'my_i', a.idx, 'my_score', a.score, 'my_correct', a.correct, 'my_ms', a.ms, 'my_done', a.finished,
    'op_i', coalesce(b.idx, 0), 'op_score', coalesce(b.score, 0), 'op_correct', coalesce(b.correct, 0), 'op_ms', coalesce(b.ms, 0), 'op_done', coalesce(b.finished, false),
    'op_answered', coalesce(case when a.q_open then b.idx > a.idx else b.idx >= a.idx end, false),
    'op_last', case when b.idx >= a.idx and a.idx > 0 then b.answers->(a.idx - 1) else null end,
    'left', case when r.left_by is null then null when r.left_by = me then 'ja' else 'on' end,
    'rematch', r.rematch);
end $$;

-- Sljedeće pitanje: tek kad je dvoboj počeo i kad je protivnik završio prethodno pitanje.
create or replace function public.duel_next(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.duel_rooms; a public.sq_plays; b public.sq_plays; lim int;
begin
  select * into r from public.duel_rooms where p1 = p or p2 = p for update;
  if not found then raise exception 'dvoboj_nema'; end if;
  select * into a from public.sq_plays where id = p;
  if a.finished then raise exception 'igra_nema_pokusaja'; end if;
  if a.q_open then return public.sq_next(p); end if;           -- pitanje je već poslano
  if r.p2 is null or r.start_at > now() then return jsonb_build_object('wait', true); end if;
  if r.left_by is null then
    select * into b from public.sq_plays where id = case when r.p1 = p then r.p2 else r.p1 end for update;
    if b.idx < a.idx then
      -- protivnik još odgovara; ako mu je isteklo vrijeme, pitanje mu se zatvara kao propušteno
      lim := public.sq_limit(b.qs->b.idx);
      if b.q_open and b.q_sent < now() - make_interval(secs => lim / 1000 + 3) then
        perform public.sq_close(b.id, false, 0, '—', lim, null);
        select * into b from public.sq_plays where id = b.id;
      end if;
      if b.idx < a.idx then return jsonb_build_object('wait', true); end if;
    end if;
  end if;
  return public.sq_next(p);
end $$;

-- Revanš: nova soba s istim imenom; protivnik je vidi kroz duel_state.
create or replace function public.duel_rematch(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.duel_rooms; me int; res jsonb;
begin
  select * into r from public.duel_rooms where p1 = p or p2 = p for update;
  if not found then raise exception 'dvoboj_nema'; end if;
  if r.rematch is not null then raise exception 'dvoboj_revans_postoji'; end if;
  me := case when r.p1 = p then 1 else 2 end;
  res := public.duel_create(case when me = 1 then r.n1 else r.n2 end);
  update public.duel_rooms set rematch = res->>'code' where code = r.code;
  return res;
end $$;

revoke all on function public.duel_pick(), public.duel_name(text), public.duel_play(text, jsonb, text) from public, anon, authenticated;
revoke all on function public.duel_create(text), public.duel_join(text, text), public.duel_state(uuid), public.duel_next(uuid), public.duel_rematch(uuid) from public;
grant execute on function public.duel_create(text), public.duel_join(text, text), public.duel_state(uuid), public.duel_next(uuid), public.duel_rematch(uuid) to anon, authenticated;

commit;
