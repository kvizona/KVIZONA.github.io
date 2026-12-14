-- KVIZONA · SQL 48: sigurnost soba, sigurnosni zapisi i pospremanje prava.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run. Smije se pokrenuti i više puta.
-- Nakon ovoga odmah prenesi paket v104 na GitHub: ulazak u dvoboj i Blef ide preko novih funkcija.

-- ========== 1) Sigurnosni zapisi (vidi ih samo admin, brišu se nakon 30 dana) ==========
create table if not exists public.security_events (
  id       bigint generated always as identity primary key,
  at       timestamptz not null default now(),
  kind     text not null check (char_length(kind) <= 40),
  user_id  uuid,
  ref      text check (char_length(ref) <= 60),
  detail   text check (char_length(detail) <= 300)
);
create index if not exists security_events_at on public.security_events (at desc);
create index if not exists security_events_kind on public.security_events (kind, at desc);
alter table public.security_events enable row level security;
drop policy if exists "admin cita sigurnosne zapise" on public.security_events;
create policy "admin cita sigurnosne zapise" on public.security_events for select to authenticated using (public.is_admin());
drop policy if exists "admin brise sigurnosne zapise" on public.security_events;
create policy "admin brise sigurnosne zapise" on public.security_events for delete to authenticated using (public.is_admin());
revoke all on public.security_events from public, anon, authenticated;
grant select, delete on public.security_events to authenticated;

-- Upis zapisa: samo iz drugih serverskih funkcija. Najviše 5000 zapisa na sat, da poplava ne zatrpa bazu.
create or replace function public.sec_log(k text, r text, d text) returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.security_events where at < now() - interval '30 days';
  if (select count(*) from public.security_events where at > now() - interval '1 hour') >= 5000 then return; end if;
  insert into public.security_events (kind, user_id, ref, detail) values (left(k, 40), auth.uid(), left(r, 60), left(d, 300));
end $$;

-- ========== 2) Kodovi soba: 6 kriptografski slučajnih znakova (oko milijardu mogućnosti) ==========
create or replace function public.room_code() returns text
language plpgsql volatile set search_path = public
as $$
declare abc text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; b bytea := uuid_send(gen_random_uuid()); o text := '';
begin
  for i in 0..5 loop o := o || substr(abc, get_byte(b, i) % 32 + 1, 1); end loop;
  return o;
end $$;

-- Previše neuspjelih pokušaja ulaska: 10 u 10 minuta po prijavljenom igraču ili 300 u 10 minuta ukupno.
create or replace function public.room_join_blocked() returns boolean
language sql stable security definer set search_path = public
as $$
  select (auth.uid() is not null and (select count(*) from public.security_events
            where kind = 'ulaz_neuspjeh' and user_id = auth.uid() and at > now() - interval '10 minutes') >= 10)
      or (select count(*) from public.security_events where kind = 'ulaz_neuspjeh' and at > now() - interval '10 minutes') >= 300
$$;

-- ========== 3) Dvoboj: novi kodovi, ograničenje po igraču, ulazak samo preko duel_enter ==========
alter table public.duel_rooms add column if not exists made_by uuid;

create or replace function public.duel_create(nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare c text; qs jsonb; p uuid; n text := public.duel_name(nm); tries int := 0;
begin
  delete from public.sq_plays where mode = 'duel' and started_at < now() - interval '1 day';
  delete from public.duel_rooms where created_at < now() - interval '1 day';
  if (select count(*) from public.duel_rooms where created_at > now() - interval '10 minutes') >= 200 then raise exception 'igra_previse'; end if;
  if auth.uid() is not null and (select count(*) from public.duel_rooms where made_by = auth.uid() and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'igra_previse';
  end if;
  loop
    c := public.room_code();
    exit when not exists (select 1 from public.duel_rooms where code = c);
    tries := tries + 1; if tries > 20 then raise exception 'igra_previse'; end if;
  end loop;
  qs := public.duel_pick();
  p := public.duel_play(c, qs, n);
  insert into public.duel_rooms (code, p1, u1, n1, made_by) values (c, p, auth.uid(), n, auth.uid());
  return jsonb_build_object('code', c, 'play', p, 'me', 1, 'n', jsonb_array_length(qs));
end $$;

-- Ulazak u dvoboj. Pogrešan ili istekao kod vraća grešku (ne baca je), da zapis o pokušaju ostane spremljen.
create or replace function public.duel_enter(c text, nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare cc text := upper(btrim(coalesce(c, ''))); r public.duel_rooms;
begin
  if public.room_join_blocked() then
    if not exists (select 1 from public.security_events where kind = 'ulaz_ograniceno' and at > now() - interval '1 minute') then
      perform public.sec_log('ulaz_ograniceno', 'dvoboj', null);
    end if;
    return jsonb_build_object('err', 'ulaz_previse');
  end if;
  select * into r from public.duel_rooms where code = cc;
  if not found or r.created_at < now() - interval '30 minutes' then
    perform public.sec_log('ulaz_neuspjeh', 'dvoboj', left(cc, 10));
    return jsonb_build_object('err', 'dvoboj_nema');
  end if;
  return public.duel_join(cc, nm);
end $$;

-- ========== 4) Blef: novi kodovi, zaključavanje sobe, izbacivanje igrača ==========
alter table public.blef_rooms add column if not exists made_by uuid;
alter table public.blef_rooms add column if not exists locked boolean not null default false;
alter table public.blef_rooms add column if not exists kicked uuid[] not null default '{}';

create or replace function public.blef_create(nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare c text; p uuid; tries int := 0;
begin
  delete from public.blef_rooms where created_at < now() - interval '1 day';
  if (select count(*) from public.blef_rooms where created_at > now() - interval '10 minutes') >= 200 then raise exception 'igra_previse'; end if;
  if auth.uid() is not null and (select count(*) from public.blef_rooms where made_by = auth.uid() and created_at > now() - interval '10 minutes') >= 10 then
    raise exception 'igra_previse';
  end if;
  if (select count(*) from public.blef_pitanja where status = 'approved') < 5 then raise exception 'blef_nema_pitanja'; end if;
  loop
    c := public.room_code();
    exit when not exists (select 1 from public.blef_rooms where code = c);
    tries := tries + 1; if tries > 20 then raise exception 'igra_previse'; end if;
  end loop;
  insert into public.blef_rooms (code, made_by) values (c, auth.uid());
  insert into public.blef_players (code, name) values (c, public.duel_name(nm)) returning id into p;
  update public.blef_rooms set host = p where code = c;
  return jsonb_build_object('code', c, 'me', p);
end $$;

create or replace function public.blef_join(c text, nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; n text := public.duel_name(nm); p uuid; k int := 1;
begin
  select * into r from public.blef_rooms where code = upper(trim(c)) for update;
  if not found or r.created_at < now() - interval '3 hours' then raise exception 'blef_nema'; end if;
  if r.locked then raise exception 'blef_zakljucano'; end if;
  if r.phase <> 'lobby' then raise exception 'blef_pocelo'; end if;
  if (select count(*) from public.blef_players where code = r.code) >= 8 then raise exception 'blef_pun'; end if;
  while exists (select 1 from public.blef_players where code = r.code and lower(name) = lower(n)) loop
    k := k + 1; n := left(public.duel_name(nm), 17) || ' ' || k;
  end loop;
  insert into public.blef_players (code, name) values (r.code, n) returning id into p;
  return jsonb_build_object('code', r.code, 'me', p);
end $$;

create or replace function public.blef_enter(c text, nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare cc text := upper(btrim(coalesce(c, ''))); r public.blef_rooms;
begin
  if public.room_join_blocked() then
    if not exists (select 1 from public.security_events where kind = 'ulaz_ograniceno' and at > now() - interval '1 minute') then
      perform public.sec_log('ulaz_ograniceno', 'blef', null);
    end if;
    return jsonb_build_object('err', 'ulaz_previse');
  end if;
  select * into r from public.blef_rooms where code = cc;
  if not found or r.created_at < now() - interval '3 hours' then
    perform public.sec_log('ulaz_neuspjeh', 'blef', left(cc, 10));
    return jsonb_build_object('err', 'blef_nema');
  end if;
  if r.locked then return jsonb_build_object('err', 'blef_zakljucano'); end if;
  return public.blef_join(cc, nm);
end $$;

-- Domaćin zaključava ili otključava sobu (nitko novi ne može ući).
create or replace function public.blef_lock(me uuid, zak boolean) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms;
begin
  select r2.* into r from public.blef_rooms r2 join public.blef_players p on p.code = r2.code where p.id = me for update of r2;
  if not found then raise exception 'blef_nema'; end if;
  if r.host <> me then raise exception 'blef_nisi_domacin'; end if;
  update public.blef_rooms set locked = coalesce(zak, false) where code = r.code;
end $$;

-- Domaćin izbacuje igrača po imenu (imena su u sobi jedinstvena). Izbačeni ne može nastaviti igrati.
create or replace function public.blef_kick(me uuid, nm text) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; t uuid;
begin
  select r2.* into r from public.blef_rooms r2 join public.blef_players p on p.code = r2.code where p.id = me for update of r2;
  if not found then raise exception 'blef_nema'; end if;
  if r.host <> me then raise exception 'blef_nisi_domacin'; end if;
  select id into t from public.blef_players where code = r.code and name = nm;
  if t is null or t = me then return; end if;
  delete from public.blef_players where id = t;
  update public.blef_rooms set kicked = kicked || t where code = r.code;
  perform public.sec_log('blef_izbacen', r.code, left(nm, 40));
end $$;

-- Stanje igre: kao prije, uz oznaku zaključane sobe i poruku izbačenom igraču.
create or replace function public.blef_state(me uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; q public.blef_pitanja; o jsonb; res jsonb; c text;
begin
  update public.blef_players set seen = now() where id = me returning code into c;
  if c is null then
    if exists (select 1 from public.blef_rooms where me = any(kicked)) then raise exception 'blef_izbacen'; end if;
    raise exception 'blef_nema';
  end if;
  perform public.blef_tick(c);
  select * into r from public.blef_rooms where code = c;
  q := public.blef_q(r);
  res := jsonb_build_object('code', r.code, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds,
    'left', case when r.phase_end is null then null else greatest(0, ceil(extract(epoch from r.phase_end - now()))) end,
    'host', r.host = me, 'locked', r.locked,
    'players', (select jsonb_agg(jsonb_build_object('name', p.name, 'score', p.score, 'me', p.id = me,
        'away', p.seen < now() - interval '15 seconds',
        'done', case r.phase when 'write' then exists (select 1 from public.blef_lies l where l.code = c and l.round = r.round and l.player = p.id)
                             when 'vote' then exists (select 1 from public.blef_votes v where v.code = c and v.round = r.round and v.player = p.id)
                             else false end) order by p.score desc, p.joined) from public.blef_players p where p.code = c));
  if r.phase in ('write','vote','reveal') then
    res := res || jsonb_build_object('q', q.pitanje,
      'my_lie', (select txt from public.blef_lies where code = c and round = r.round and player = me),
      'my_vote', (select opt from public.blef_votes where code = c and round = r.round and player = me));
  end if;
  if r.phase = 'vote' then
    o := public.blef_options(c, r.round);
    res := res || jsonb_build_object('options', (select jsonb_agg(jsonb_build_object('id', x->>'id', 't', x->>'t', 'mine', x->'authors' ? me::text)) from jsonb_array_elements(o) x));
  elsif r.phase = 'reveal' then
    o := public.blef_options(c, r.round);
    res := res || jsonb_build_object('truth', q.odgovor, 'expl', q.objasnjenje, 'reveal', (select jsonb_agg(jsonb_build_object(
      't', x->>'t', 'truth', (x->>'truth')::boolean,
      'authors', (select coalesce(jsonb_agg(p.name), '[]') from public.blef_players p where p.id::text in (select jsonb_array_elements_text(x->'authors'))),
      'voters', (select coalesce(jsonb_agg(p.name), '[]') from public.blef_votes v join public.blef_players p on p.id = v.player where v.code = c and v.round = r.round and v.opt = x->>'id'))
      order by (x->>'truth')::boolean desc) from jsonb_array_elements(o) x));
  end if;
  return res;
end $$;

-- ========== 5) Nastavnici i brisanje računa: zapis sumnjivih pokušaja ==========
create or replace function public.teacher_report(c text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare e public.events;
begin
  select * into e from public.events where code = upper(btrim(c));
  if not found or e.owner_id is distinct from auth.uid() then
    perform public.sec_log('tudi_izvjestaj', left(upper(btrim(coalesce(c, ''))), 10), null);
    return jsonb_build_object('err', 'nastavnik_nije_tvoje');
  end if;
  return jsonb_build_object('title', e.title, 'code', e.code, 'kind', e.kind, 'expires', e.expires_at, 'n', jsonb_array_length(e.questions),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('q', q->>'question',
        'a', case coalesce(q->>'type', 'abc')
               when 'abc' then q->'answers'->>((q->>'correct')::int)
               when 'istina' then case when (q->>'correct')::boolean then 'Točno' else 'Netočno' end
               else coalesce(q->'answers'->>0, '') end) order by k), '[]')
      from jsonb_array_elements(e.questions) with ordinality x(q, k)),
    'students', (select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'done', p.finished, 'score', p.score,
        'correct', p.correct, 'answered', jsonb_array_length(p.answers), 's', round(p.ms / 1000.0),
        'ok', (select coalesce(jsonb_agg((a->>'ok')::boolean order by i), '[]') from jsonb_array_elements(p.answers) with ordinality y(a, i)),
        'at', p.started_at) order by p.finished desc, p.score desc, p.ms), '[]')
      from public.sq_plays p where p.mode = 'event' and p.ref = e.code));
end $$;

-- Brisanje računa: bilježi se samo da se dogodilo, bez ikakvog podatka o osobi.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public
as $$ begin
  if auth.uid() is null then raise exception 'nisi prijavljen'; end if;
  insert into public.security_events (kind) values ('racun_obrisan');
  delete from auth.users where id = auth.uid();
end $$;

-- ========== 6) Prava: što smije tko pozvati ==========
revoke all on function public.sec_log(text, text, text), public.room_code(), public.room_join_blocked(),
  public.duel_join(text, text), public.blef_join(text, text), public.sq_spoji(jsonb, text) from public, anon, authenticated;
revoke all on function public.duel_enter(text, text), public.blef_enter(text, text), public.blef_lock(uuid, boolean),
  public.blef_kick(uuid, text), public.duel_create(text), public.blef_create(text), public.blef_state(uuid) from public;
grant execute on function public.duel_enter(text, text), public.blef_enter(text, text), public.blef_lock(uuid, boolean),
  public.blef_kick(uuid, text), public.duel_create(text), public.blef_create(text), public.blef_state(uuid) to anon, authenticated;
revoke all on function public.teacher_report(text), public.delete_my_account() from public, anon;
grant execute on function public.teacher_report(text), public.delete_my_account() to authenticated;

-- Provjera: treba pisati „SQL 48 je pokrenut” i broj tablica bez RLS-a 0.
select 'SQL 48 je pokrenut' as stanje,
  (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity) as tablica_bez_rls;
