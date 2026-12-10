-- KVIZONA · tjedni turnir (bodove računa server, točni odgovori ne šalju se unaprijed)
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

-- Teme turnira izmjenjuju se same; za neki tjedan temu možeš zadati ručno:
--   insert into public.tournament_override (week, category) values ('2027-01-04', 'povijest');
create table if not exists public.tournament_override (
  week      date primary key check (extract(isodow from week) = 1),
  category  text not null check (category ~ '^[a-z0-9]{2,20}$')
);

create table if not exists public.tournament_weeks (
  week       date primary key,
  category   text not null,
  qids       text[] not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tournament_plays (
  id          uuid primary key default gen_random_uuid(),
  week        date not null references public.tournament_weeks(week) on delete cascade,
  user_id     uuid references auth.users(id) on delete cascade,
  started_at  timestamptz not null default now(),
  idx         int not null default 0,          -- koje je pitanje na redu
  q_sent      timestamptz not null default now(), -- kad je poslano pitanje koje je na redu
  score       int not null default 0,
  correct     int not null default 0,
  ms          int not null default 0,          -- ukupno vrijeme odgovaranja
  answers     jsonb not null default '[]',
  finished    boolean not null default false
);
-- Prijavljeni igrač ima jedan pokušaj tjedno.
create unique index if not exists tournament_once on public.tournament_plays (week, user_id) where user_id is not null;
create index if not exists tournament_board_idx on public.tournament_plays (week, finished, score desc, ms);

alter table public.tournament_override enable row level security;
alter table public.tournament_weeks    enable row level security;
alter table public.tournament_plays    enable row level security;
-- Nitko ne čita ni ne piše izravno: sve ide preko funkcija ispod.
revoke all on public.tournament_override, public.tournament_weeks, public.tournament_plays from anon, authenticated;
drop policy if exists "admin teme turnira" on public.tournament_override;
create policy "admin teme turnira" on public.tournament_override for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on public.tournament_override to authenticated;

-- Ponedjeljak tekućeg tjedna (po hrvatskom vremenu).
create or replace function public.tournament_monday() returns date
language sql stable set search_path = public
as $$ select date_trunc('week', (now() at time zone 'Europe/Zagreb'))::date $$;

-- Tjedan s temom i 15 pitanja; stvara se pri prvom pozivu u tjednu.
create or replace function public.tournament_week_row() returns public.tournament_weeks
language plpgsql security definer set search_path = public
as $$
declare
  w date := public.tournament_monday();
  r public.tournament_weeks;
  rot text[] := array['povijest','geografija','sport','znanost','film','glazba','umjetnost','hrvatska','nogomet','hrana','mitologija','f1','automoto'];
  cat text;
begin
  select * into r from public.tournament_weeks where week = w;
  if found then return r; end if;
  select category into cat from public.tournament_override where week = w;
  if cat is null then
    cat := rot[1 + (((w - date '2026-12-07') / 7) % array_length(rot, 1) + array_length(rot, 1)) % array_length(rot, 1)];
  end if;
  -- stari pokušaji neprijavljenih igrača ne trebaju za ljestvicu
  delete from public.tournament_plays where user_id is null and started_at < now() - interval '8 days';
  insert into public.tournament_weeks (week, category, qids)
  select w, cat, array_agg(id::text) from (
    select id from public.questions
    where status = 'approved' and category = cat
      and coalesce(data->>'type', 'abc') in ('abc', 'istina', 'vise')
      and (coalesce(data->>'type', 'abc') = 'istina' or jsonb_typeof(data->'answers') = 'array')
    order by random() limit 15
  ) t
  on conflict (week) do nothing;
  select * into r from public.tournament_weeks where week = w;
  return r;
end $$;

-- Pitanje bez točnog odgovora; odgovori su ispremiješani istim redom za cijeli pokušaj.
create or replace function public.tournament_q(p uuid, i int) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  w public.tournament_weeks; pl public.tournament_plays; d jsonb; t text; opts jsonb;
begin
  select * into pl from public.tournament_plays where id = p;
  select * into w from public.tournament_weeks where week = pl.week;
  if i >= coalesce(array_length(w.qids, 1), 0) then return null; end if;
  select data into d from public.questions where id::text = w.qids[i + 1];
  t := coalesce(d->>'type', 'abc');
  if t = 'istina' then
    opts := '["Točno","Netočno"]'::jsonb;
  else
    select jsonb_agg(a.v order by md5(p::text || i || a.n)) into opts
    from jsonb_array_elements_text(d->'answers') with ordinality a(v, n);
  end if;
  return jsonb_build_object('i', i, 'n', array_length(w.qids, 1), 'type', t, 'question', d->>'question',
    'opts', opts, 'time', case t when 'abc' then 15 else 12 end);
end $$;

-- Podaci za ekran turnira: tema, kraj tjedna, moj rezultat, prošlotjedni pobjednici.
create or replace function public.tournament_info() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  w public.tournament_weeks := public.tournament_week_row();
  me public.tournament_plays; prev jsonb;
begin
  if auth.uid() is not null then
    select * into me from public.tournament_plays where week = w.week and user_id = auth.uid();
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('nick', x.nickname, 'score', x.score) order by x.rk), '[]') into prev from (
    select p.nickname, t.score, row_number() over (order by t.score desc, t.ms) rk
    from public.tournament_plays t join public.profiles p on p.user_id = t.user_id
    where t.week = w.week - 7 and t.finished order by t.score desc, t.ms limit 3) x;
  return jsonb_build_object('week', w.week, 'category', w.category, 'n', coalesce(array_length(w.qids, 1), 0),
    'ends', (w.week + 7)::text, 'logged', auth.uid() is not null,
    'played', me.id is not null and me.finished, 'started', me.id is not null and not me.finished,
    'my_score', me.score, 'my_correct', me.correct,
    'players', (select count(*) from public.tournament_plays where week = w.week and finished and user_id is not null),
    'prev', prev, 'prev_category', (select category from public.tournament_weeks where week = w.week - 7));
end $$;

-- Početak (ili nastavak prekinutog) pokušaja.
create or replace function public.tournament_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  w public.tournament_weeks := public.tournament_week_row();
  pl public.tournament_plays;
begin
  if coalesce(array_length(w.qids, 1), 0) < 5 then raise exception 'turnir_nema_pitanja'; end if;
  if auth.uid() is not null then
    select * into pl from public.tournament_plays where week = w.week and user_id = auth.uid();
    if found and pl.finished then raise exception 'turnir_vec_odigran'; end if;
  end if;
  if pl.id is null then
    insert into public.tournament_plays (week, user_id) values (w.week, auth.uid()) returning * into pl;
  else
    -- nastavak: pitanje na kojem je stao vrijedi kao propušteno
    if pl.q_sent < now() - interval '20 seconds' and pl.idx < array_length(w.qids, 1) then
      update public.tournament_plays set idx = idx + 1, ms = ms + 15000, answers = answers || '[-1]'::jsonb, q_sent = now()
      where id = pl.id returning * into pl;
    end if;
    update public.tournament_plays set q_sent = now() where id = pl.id returning * into pl;
  end if;
  if pl.idx >= array_length(w.qids, 1) then
    update public.tournament_plays set finished = true where id = pl.id;
    raise exception 'turnir_vec_odigran';
  end if;
  return jsonb_build_object('play', pl.id, 'score', pl.score, 'q', public.tournament_q(pl.id, pl.idx));
end $$;

-- Odgovor: server provjerava, mjeri vrijeme i računa bodove.
create or replace function public.tournament_answer(p uuid, choice int) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  pl public.tournament_plays; w public.tournament_weeks; d jsonb; t text;
  opts jsonb; right_text text; right_idx int; ok boolean; el int; lim int; pts int := 0; n int;
begin
  select * into pl from public.tournament_plays where id = p for update;
  if not found or pl.finished then raise exception 'turnir_nema_pokusaja'; end if;
  if pl.user_id is distinct from auth.uid() then raise exception 'turnir_tudji_pokusaj'; end if;
  select * into w from public.tournament_weeks where week = pl.week;
  n := array_length(w.qids, 1);
  select data into d from public.questions where id::text = w.qids[pl.idx + 1];
  t := coalesce(d->>'type', 'abc');
  opts := public.tournament_q(p, pl.idx)->'opts';
  if t = 'istina' then
    right_idx := case when (d->>'correct')::boolean then 0 else 1 end;
  else
    right_text := d->'answers'->>((d->>'correct')::int);
    select (a.n - 1)::int into right_idx from jsonb_array_elements_text(opts) with ordinality a(v, n) where a.v = right_text limit 1;
  end if;
  lim := case t when 'abc' then 15000 else 12000 end;
  el := least(greatest((extract(epoch from (now() - pl.q_sent)) * 1000)::int, 0), lim + 3000);
  ok := coalesce(choice = right_idx, false) and el <= lim + 2000 and el >= 300;   -- prekasno ili nemoguće brzo = netočno
  if ok then pts := 10 - least(5, (el * 6) / (lim + 1)); end if;   -- 10 bodova, malo manje za sporiji odgovor
  update public.tournament_plays set
    idx = idx + 1, score = score + pts, correct = correct + ok::int, ms = ms + least(el, lim),
    answers = answers || to_jsonb(coalesce(choice, -1)), q_sent = now(), finished = (pl.idx + 1 >= n)
  where id = p returning * into pl;
  return jsonb_build_object('ok', ok, 'right', right_idx, 'pts', pts, 'score', pl.score, 'correct', pl.correct,
    'explanation', coalesce(d->>'explanation', ''), 'done', pl.finished);
end $$;

-- Sljedeće pitanje: vrijeme za odgovor počinje teći tek sada (objašnjenje se čita bez žurbe).
create or replace function public.tournament_next(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.tournament_plays;
begin
  select * into pl from public.tournament_plays where id = p for update;
  if not found or pl.finished then raise exception 'turnir_nema_pokusaja'; end if;
  if pl.user_id is distinct from auth.uid() then raise exception 'turnir_tudji_pokusaj'; end if;
  update public.tournament_plays set q_sent = now() where id = p;
  return public.tournament_q(p, pl.idx);
end $$;

-- Ljestvica: 20 najboljih prijavljenih igrača i moje mjesto.
create or replace function public.tournament_board() returns jsonb
language sql stable security definer set search_path = public
as $$
  with b as (
    select p.nickname, t.score, t.correct, t.ms, t.user_id,
           rank() over (order by t.score desc, t.ms) rk
    from public.tournament_plays t join public.profiles p on p.user_id = t.user_id
    where t.week = public.tournament_monday() and t.finished)
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('rk', rk, 'nick', nickname, 'score', score, 'correct', correct, 's', round(ms / 1000.0)) order by rk) from (select * from b order by rk limit 20) x), '[]'),
    'me', (select jsonb_build_object('rk', rk, 'score', score) from b where user_id = auth.uid()))
$$;

revoke all on function public.tournament_monday(), public.tournament_week_row(), public.tournament_q(uuid, int) from public, anon, authenticated;
revoke all on function public.tournament_info(), public.tournament_start(), public.tournament_answer(uuid, int), public.tournament_next(uuid), public.tournament_board() from public;
grant execute on function public.tournament_info(), public.tournament_start(), public.tournament_answer(uuid, int), public.tournament_next(uuid), public.tournament_board() to anon, authenticated;

commit;
select 'Tjedni turnir je postavljen.' as poruka;
