-- KVIZONA · kvizovi za događaje (team building, rođendan, razred…)
-- Organizator (prijavljeni korisnik) složi kviz, igrači igraju preko linka/QR koda bez registracije.

-- Nasumični kod od 6 znakova (bez zbunjujućih 0/O i 1/I).
create or replace function public.event_code() returns text
language plpgsql volatile set search_path = public
as $$
declare abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := uuid_send(gen_random_uuid()); out text := '';
begin
  for i in 0..5 loop out := out || substr(abc, get_byte(b, i) % 32 + 1, 1); end loop;
  return out;
end $$;

create table if not exists public.events (
  id          bigint generated always as identity primary key,
  code        text not null unique default public.event_code(),
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title       text not null check (title = btrim(title) and char_length(title) between 3 and 60 and title !~ '[<>]'),
  questions   jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 50 and octet_length(questions::text) < 100000),
  max_players int not null default 50 check (max_players between 2 and 50),
  expires_at  timestamptz not null default now() + interval '30 days',
  created_at  timestamptz not null default now()
);
create index if not exists events_owner on public.events (owner_id);

create table if not exists public.event_results (
  id          bigint generated always as identity primary key,
  event_id    bigint not null references public.events(id) on delete cascade,
  name        text not null check (name = btrim(name) and char_length(name) between 2 and 24 and name !~ '[<>]'),
  score       int not null check (score >= 0),
  correct     int not null check (correct >= 0),
  total       int not null check (total >= 1),
  created_at  timestamptz not null default now()
);
create unique index if not exists event_results_name on public.event_results (event_id, lower(name));

alter table public.events        enable row level security;
alter table public.event_results enable row level security;

drop policy if exists "vlastiti dogadjaji" on public.events;
create policy "vlastiti dogadjaji" on public.events
  for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "rezultati mojih dogadjaja" on public.event_results;
create policy "rezultati mojih dogadjaja" on public.event_results
  for all to authenticated using (exists (select 1 from public.events e where e.id = event_id and e.owner_id = auth.uid()));

revoke all on public.events, public.event_results from anon, authenticated;
grant select, delete on public.events to authenticated;
grant insert (title, questions, max_players), update (title, questions, max_players) on public.events to authenticated;
grant select, delete on public.event_results to authenticated;

-- Najviše 10 kvizova po organizatoru; stari istekli kvizovi brišu se sami nakon 30 dana.
create or replace function public.events_guard() returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  delete from public.events where expires_at < now() - interval '30 days';
  if (select count(*) from public.events where owner_id = new.owner_id) >= 10 then
    raise exception 'Možeš imati najviše 10 kvizova. Obriši neki stari.';
  end if;
  return new;
end $$;
drop trigger if exists events_guard on public.events;
create trigger events_guard before insert on public.events for each row execute function public.events_guard();

-- Igrač dohvaća kviz preko koda (samo dok je aktivan).
create or replace function public.get_event(c text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object('title', e.title, 'questions', e.questions, 'expires', e.expires_at,
           'full', (select count(*) from public.event_results r where r.event_id = e.id) >= e.max_players)
  from public.events e where e.code = upper(btrim(c)) and e.expires_at > now()
$$;

-- Igrač sprema rezultat; vraća mjesto na ljestvici.
create or replace function public.submit_event_result(c text, n text, s int, ok int, t int) returns int
language plpgsql security definer set search_path = public
as $$
declare e public.events;
begin
  delete from public.events where expires_at < now() - interval '30 days';
  select * into e from public.events where code = upper(btrim(c)) and expires_at > now() for update;
  if not found then raise exception 'NEMA_KVIZA'; end if;
  if t <> jsonb_array_length(e.questions) or ok < 0 or ok > t or s < 0 or s > ok * 15 then raise exception 'NEISPRAVNO'; end if;
  if (select count(*) from public.event_results where event_id = e.id) >= e.max_players then raise exception 'POPUNJENO'; end if;
  begin
    insert into public.event_results (event_id, name, score, correct, total) values (e.id, btrim(n), s, ok, t);
  exception when unique_violation then raise exception 'IME_ZAUZETO';
  end;
  return (select count(*) + 1 from public.event_results where event_id = e.id and score > s);
end $$;

-- Javna ljestvica kviza (samo ime i bodovi).
create or replace function public.event_leaderboard(c text)
returns table (name text, score int, correct int, total int)
language sql stable security definer set search_path = public
as $$
  select r.name, r.score, r.correct, r.total from public.event_results r
  join public.events e on e.id = r.event_id
  where e.code = upper(btrim(c))
  order by r.score desc, r.created_at asc limit 100
$$;

revoke all on function public.event_code(), public.events_guard(), public.get_event(text),
  public.submit_event_result(text, text, int, int, int), public.event_leaderboard(text) from public;
grant execute on function public.event_code() to authenticated;
grant execute on function public.get_event(text), public.submit_event_result(text, text, int, int, int),
  public.event_leaderboard(text) to anon, authenticated;
