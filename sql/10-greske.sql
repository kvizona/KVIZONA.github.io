-- KVIZONA · vlastita dojava grešaka (bez vanjskih servisa)
-- Kad igraču pukne aplikacija, kratak zapis (bez osobnih podataka) sprema se ovdje; čita ga samo admin.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

create table if not exists public.client_errors (
  id         bigint generated always as identity primary key,
  key        text not null unique,                 -- ista greška se zbraja
  msg        text not null check (char_length(msg) <= 300),
  src        text check (char_length(src) <= 200), -- datoteka:redak:stupac
  screen     text check (char_length(screen) <= 30),
  ua         text check (char_length(ua) <= 160),  -- preglednik i sustav
  ver        text check (char_length(ver) <= 20),  -- verzija aplikacije
  count      int  not null default 1,
  created_at timestamptz not null default now(),
  last_at    timestamptz not null default now()
);
create index if not exists client_errors_last on public.client_errors (last_at desc);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;
drop policy if exists "admin vidi greske" on public.client_errors;
create policy "admin vidi greske" on public.client_errors for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, delete on public.client_errors to authenticated;

-- Upis greške: skraćuje tekst, zbraja iste greške, najviše 200 novih zapisa na sat, briše starije od 30 dana.
create or replace function public.log_client_error(m text, s text, sc text, u text, v text) returns void
language plpgsql security definer set search_path = public
as $$
declare k text;
begin
  m := left(btrim(coalesce(m, '')), 300);
  if m = '' then return; end if;
  s := left(coalesce(s, ''), 200); sc := left(coalesce(sc, ''), 30); u := left(coalesce(u, ''), 160); v := left(coalesce(v, ''), 20);
  delete from public.client_errors where last_at < now() - interval '30 days';
  k := md5(m || '|' || s || '|' || v);
  update public.client_errors set count = count + 1, last_at = now() where key = k;
  if found then return; end if;
  if (select count(*) from public.client_errors where created_at > now() - interval '1 hour') >= 200 then return; end if;
  insert into public.client_errors (key, msg, src, screen, ua, ver) values (k, m, s, sc, u, v) on conflict (key) do nothing;
end $$;
revoke all on function public.log_client_error(text, text, text, text, text) from public;
grant execute on function public.log_client_error(text, text, text, text, text) to anon, authenticated;

commit;
select 'Dojava grešaka je postavljena.' as poruka;
