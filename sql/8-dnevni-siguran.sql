-- KVIZONA · siguran dnevni izazov i filtar nadimaka
-- Bodove dnevnog izazova računa server, a tjedna ljestvica zbraja samo takve rezultate.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

-- ========== 1) Dnevni izazov na serveru ==========
create table if not exists public.daily_days (
  day        date primary key,
  qids       text[] not null,
  created_at timestamptz not null default now()
);
create table if not exists public.daily_plays (
  id         uuid primary key default gen_random_uuid(),
  day        date not null references public.daily_days(day) on delete cascade,
  user_id    uuid references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  idx        int not null default 0,
  q_sent     timestamptz not null default now(),
  score      int not null default 0,
  correct    int not null default 0,
  ms         int not null default 0,
  answers    jsonb not null default '[]',
  finished   boolean not null default false
);
create unique index if not exists daily_plays_once on public.daily_plays (day, user_id) where user_id is not null;
alter table public.daily_days  enable row level security;
alter table public.daily_plays enable row level security;
revoke all on public.daily_days, public.daily_plays from anon, authenticated;

create or replace function public.daily_today() returns date
language sql stable set search_path = public
as $$ select (now() at time zone 'Europe/Zagreb')::date $$;

-- Današnjih 10 pitanja: po jedno iz glavnih kategorija.
create or replace function public.daily_day_row() returns public.daily_days
language plpgsql security definer set search_path = public
as $$
declare d date := public.daily_today(); r public.daily_days;
begin
  select * into r from public.daily_days where day = d;
  if found then return r; end if;
  delete from public.daily_plays where user_id is null and started_at < now() - interval '3 days';
  insert into public.daily_days (day, qids)
  select d, array_agg(id order by random()) from (
    select distinct on (category) id::text as id from public.questions
    where status = 'approved'
      and category in ('povijest','geografija','umjetnost','sport','znanost','hrvatska','film','glazba','mitologija','hrana')
      and coalesce(data->>'type', 'abc') in ('abc', 'istina', 'vise')
      and (coalesce(data->>'type', 'abc') = 'istina' or jsonb_typeof(data->'answers') = 'array')
    order by category, random()
  ) t
  on conflict (day) do nothing;
  select * into r from public.daily_days where day = d;
  return r;
end $$;

create or replace function public.daily_q(p uuid, i int) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare dd public.daily_days; pl public.daily_plays; d jsonb; t text; opts jsonb; c text;
begin
  select * into pl from public.daily_plays where id = p;
  select * into dd from public.daily_days where day = pl.day;
  if i >= coalesce(array_length(dd.qids, 1), 0) then return null; end if;
  select data, category into d, c from public.questions where id::text = dd.qids[i + 1];
  t := coalesce(d->>'type', 'abc');
  if t = 'istina' then opts := '["Točno","Netočno"]'::jsonb;
  else
    select jsonb_agg(a.v order by md5(p::text || i || a.n)) into opts
    from jsonb_array_elements_text(d->'answers') with ordinality a(v, n);
  end if;
  return jsonb_build_object('i', i, 'n', array_length(dd.qids, 1), 'type', t, 'question', d->>'question',
    'opts', opts, 'cat', c, 'time', case t when 'abc' then 15 else 12 end);
end $$;

create or replace function public.daily_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare dd public.daily_days := public.daily_day_row(); pl public.daily_plays; n int;
begin
  n := coalesce(array_length(dd.qids, 1), 0);
  if n < 5 then raise exception 'dnevni_nema_pitanja'; end if;
  if auth.uid() is not null then
    select * into pl from public.daily_plays where day = dd.day and user_id = auth.uid();
    if found and pl.finished then raise exception 'dnevni_vec_odigran'; end if;
    if not found and exists (select 1 from public.results where user_id = auth.uid() and mode = 'dnevni' and day = dd.day) then
      raise exception 'dnevni_vec_odigran';
    end if;
  end if;
  if pl.id is null then
    insert into public.daily_plays (day, user_id) values (dd.day, auth.uid()) returning * into pl;
  else
    if pl.q_sent < now() - interval '20 seconds' and pl.idx < n then
      update public.daily_plays set idx = idx + 1, ms = ms + 15000, answers = answers || '[{"ok":false}]'::jsonb, q_sent = now()
      where id = pl.id returning * into pl;
    end if;
    update public.daily_plays set q_sent = now() where id = pl.id returning * into pl;
  end if;
  if pl.idx >= n then raise exception 'dnevni_vec_odigran'; end if;
  return jsonb_build_object('play', pl.id, 'score', pl.score, 'correct', pl.correct, 'q', public.daily_q(pl.id, pl.idx));
end $$;

create or replace function public.daily_answer(p uuid, choice int) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  pl public.daily_plays; dd public.daily_days; d jsonb; t text; c text;
  opts jsonb; right_text text; right_idx int; ok boolean; el int; lim int; pts int := 0; n int;
begin
  select * into pl from public.daily_plays where id = p for update;
  if not found or pl.finished then raise exception 'dnevni_nema_pokusaja'; end if;
  if pl.user_id is distinct from auth.uid() then raise exception 'dnevni_tudji_pokusaj'; end if;
  select * into dd from public.daily_days where day = pl.day;
  n := array_length(dd.qids, 1);
  select data, category into d, c from public.questions where id::text = dd.qids[pl.idx + 1];
  t := coalesce(d->>'type', 'abc');
  opts := public.daily_q(p, pl.idx)->'opts';
  if t = 'istina' then right_idx := case when (d->>'correct')::boolean then 0 else 1 end;
  else
    right_text := d->'answers'->>((d->>'correct')::int);
    select (a.n - 1)::int into right_idx from jsonb_array_elements_text(opts) with ordinality a(v, n) where a.v = right_text limit 1;
  end if;
  lim := case t when 'abc' then 15000 else 12000 end;
  el := least(greatest((extract(epoch from (now() - pl.q_sent)) * 1000)::int, 0), lim + 3000);
  ok := coalesce(choice = right_idx, false) and el <= lim + 2000 and el >= 300;
  if ok then pts := 10 - least(5, (el * 6) / (lim + 1)); end if;
  update public.daily_plays set
    idx = idx + 1, score = score + pts, correct = correct + ok::int, ms = ms + least(el, lim),
    answers = answers || jsonb_build_array(jsonb_build_object('c', c, 'ok', ok, 'pts', pts)), q_sent = now(), finished = (pl.idx + 1 >= n)
  where id = p returning * into pl;
  -- prijavljenom igraču rezultat ide u statistiku i na tjednu ljestvicu
  if pl.finished and pl.user_id is not null then
    insert into public.results (user_id, day, mode, category, score, max, correct, total, answers)
    values (pl.user_id, pl.day, 'dnevni', 'mix', pl.score, n * 10, pl.correct, n,
            (select jsonb_agg(jsonb_build_object('c', x->>'c', 'ok', (x->>'ok')::boolean)) from jsonb_array_elements(pl.answers) x))
    on conflict do nothing;
  end if;
  return jsonb_build_object('ok', ok, 'right', right_idx, 'pts', pts, 'score', pl.score, 'correct', pl.correct,
    'explanation', coalesce(d->>'explanation', ''), 'done', pl.finished);
end $$;

create or replace function public.daily_next(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.daily_plays;
begin
  select * into pl from public.daily_plays where id = p for update;
  if not found or pl.finished then raise exception 'dnevni_nema_pokusaja'; end if;
  if pl.user_id is distinct from auth.uid() then raise exception 'dnevni_tudji_pokusaj'; end if;
  update public.daily_plays set q_sent = now() where id = p;
  return public.daily_q(p, pl.idx);
end $$;

revoke all on function public.daily_today(), public.daily_day_row(), public.daily_q(uuid, int) from public, anon, authenticated;
revoke all on function public.daily_start(), public.daily_answer(uuid, int), public.daily_next(uuid) from public;
grant execute on function public.daily_start(), public.daily_answer(uuid, int), public.daily_next(uuid) to anon, authenticated;

-- Igrač više ne smije sam upisati rezultat dnevnog izazova (upisuje ga server).
drop policy if exists "vlastiti rezultati upis" on public.results;
create policy "vlastiti rezultati upis" on public.results
  for insert to authenticated with check (user_id = auth.uid() and mode <> 'dnevni');

-- ========== 2) Filtar nadimaka ==========
create or replace function public.nick_bad(n text) returns boolean
language sql immutable set search_path = public
as $$
  select exists (
    select 1 from unnest(array['jeb','kurac','kurc','picka','picke','picki','picku','sranj','govn','kurv','peder','drolj','supak',
      'fuck','shit','bitch','cunt','nigg','hitler','ustas','cetnik','sieg','penis','vagin','porn','seks','kreten','debil',
      'idiot','smrad','gamad','cigan','svabo','balij','zds','fasis','fascis'])
    w where position(w in regexp_replace(translate(replace(replace(replace(replace(replace(replace(replace(replace(replace(replace(lower(n), 'č', 'c'), 'ć', 'c'), 'ž', 'z'), 'š', 's'), 'đ', 'd'), 'Č', 'c'), 'Ć', 'c'), 'Ž', 'z'), 'Š', 's'), 'Đ', 'd'), '013457@$', 'oieastas'), '[^a-z]', '', 'g')) > 0)
$$;

create or replace function public.profiles_nick_check() returns trigger
language plpgsql set search_path = public
as $$ begin
  if public.nick_bad(new.nickname) then raise exception 'nadimak_nije_dozvoljen'; end if;
  return new;
end $$;
drop trigger if exists profiles_nick_check on public.profiles;
create trigger profiles_nick_check before insert or update of nickname on public.profiles
  for each row execute function public.profiles_nick_check();

commit;
-- Postojeći nadimci koje bi filtar sada odbio (ako ih ima, javi pa ih promijenimo):
select nickname as sporni_nadimak from public.profiles where public.nick_bad(nickname);
