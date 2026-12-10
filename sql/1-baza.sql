-- KVIZONA · baza podataka
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

-- Pitanja: svako pitanje spremljeno je u istom obliku kao u pitanja.json (polje data).
create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category ~ '^[a-z0-9]{2,20}$'),
  status      text not null default 'approved' check (status in ('approved','draft','rejected')),
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 6000),
  source      text check (char_length(source) <= 100),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists questions_status_cat on public.questions (status, category);

-- Prijave netočnih pitanja od igrača.
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  category    text not null check (char_length(category) <= 20),
  question    text not null check (char_length(question) between 1 and 500),
  snapshot    jsonb check (snapshot is null or octet_length(snapshot::text) < 6000),
  reason      text not null check (reason in ('netocno','nejasno','pravopis','drugo')),
  comment     text check (char_length(comment) <= 400),
  status      text not null default 'novo' check (status in ('novo','rijeseno'))
);
create index if not exists reports_status on public.reports (status, created_at desc);

-- Administratori (samo oni smiju mijenjati pitanja i čitati prijave).
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Zaštita na razini redaka (RLS): bez izričitog pravila nitko ne smije ništa.
alter table public.questions enable row level security;
alter table public.reports   enable row level security;
alter table public.admins    enable row level security;

drop policy if exists "svi citaju odobrena" on public.questions;
create policy "svi citaju odobrena" on public.questions
  for select to anon, authenticated using (status = 'approved');

drop policy if exists "admin upravlja pitanjima" on public.questions;
create policy "admin upravlja pitanjima" on public.questions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "svi mogu prijaviti" on public.reports;
create policy "svi mogu prijaviti" on public.reports
  for insert to anon, authenticated with check (status = 'novo');

drop policy if exists "admin upravlja prijavama" on public.reports;
create policy "admin upravlja prijavama" on public.reports
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin vidi sebe" on public.admins;
create policy "admin vidi sebe" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- Ovlasti: igrači (anon) smiju samo čitati pitanja i dodavati prijave.
revoke all on public.questions, public.reports, public.admins from anon, authenticated;
grant select on public.questions to anon, authenticated;
grant insert, update, delete on public.questions to authenticated;
grant insert on public.reports to anon, authenticated;
grant select, update, delete on public.reports to authenticated;
grant select on public.admins to authenticated;

-- Automatski datum izmjene.
create or replace function public.touch() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists questions_touch on public.questions;
create trigger questions_touch before update on public.questions for each row execute function public.touch();
