-- KVIZONA · profili i statistika igrača
create table if not exists public.profiles (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  nickname    text not null check (nickname = btrim(nickname) and char_length(nickname) between 3 and 20 and nickname !~ '[<>"''&\\/]'),
  adult       boolean not null check (adult),
  created_at  timestamptz not null default now()
);
create unique index if not exists profiles_nick on public.profiles (lower(nickname));

create table if not exists public.results (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  day         date not null check (day between current_date - 2 and current_date + 2),
  mode        text not null check (mode in ('kategorija','miks','dnevni')),
  category    text not null check (category ~ '^[a-z0-9]{2,20}$'),
  score       int  not null check (score between 0 and 200),
  max         int  not null check (max between 10 and 200 and score <= max),
  correct     int  not null check (correct between 0 and 20),
  total       int  not null check (total between 1 and 20 and correct <= total),
  answers     jsonb not null check (jsonb_typeof(answers) = 'array' and jsonb_array_length(answers) <= 20 and octet_length(answers::text) < 2000)
);
create index if not exists results_user on public.results (user_id, created_at desc);
-- Dnevni izazov igra se jednom dnevno po igraču.
create unique index if not exists results_daily_once on public.results (user_id, day) where mode = 'dnevni';

alter table public.profiles enable row level security;
alter table public.results  enable row level security;

drop policy if exists "vlastiti profil" on public.profiles;
create policy "vlastiti profil" on public.profiles
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "vlastiti rezultati citanje" on public.results;
create policy "vlastiti rezultati citanje" on public.results
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "vlastiti rezultati upis" on public.results;
create policy "vlastiti rezultati upis" on public.results
  for insert to authenticated with check (user_id = auth.uid());

revoke all on public.profiles, public.results from anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert on public.results to authenticated;

-- Je li nadimak slobodan (ne otkriva ništa drugo o igračima).
create or replace function public.nickname_free(n text) returns boolean
language sql stable security definer set search_path = public
as $$ select not exists (select 1 from public.profiles where lower(nickname) = lower(btrim(n))) $$;
revoke all on function public.nickname_free(text) from public;
grant execute on function public.nickname_free(text) to anon, authenticated;

-- Igrač briše vlastiti račun i sve svoje podatke.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public
as $$ begin
  if auth.uid() is null then raise exception 'nisi prijavljen'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
