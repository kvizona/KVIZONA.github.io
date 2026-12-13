-- KVIZONA · Blef: igrači smišljaju lažne odgovore na stvarna neobična pitanja i pokušavaju prevariti jedni druge.
-- Sobu, faze (pisanje → glasanje → otkrivanje), provjeru laži i bodove vodi server; pravi odgovor ne stiže u preglednik prije otkrivanja.
-- Bodovi: pogođena istina +100, a autor laži dobiva +50 za svakog igrača kojeg je prevario.
begin;

create table if not exists public.blef_pitanja (
  id          serial primary key,
  pitanje     text not null,
  odgovor     text not null,                 -- pravi odgovor kako se prikazuje
  prihvati    jsonb not null,                -- oblici pravog odgovora (laž koja im odgovara se odbija)
  objasnjenje text not null default '',
  status      text not null default 'approved'
);
alter table public.blef_pitanja enable row level security;
revoke all on public.blef_pitanja from anon, authenticated;

create table if not exists public.blef_rooms (
  code       text primary key,
  host       uuid,
  phase      text not null default 'lobby' check (phase in ('lobby','write','vote','reveal','end')),
  round      int not null default 0,
  rounds     int not null default 5,
  qids       int[] not null default '{}',
  phase_end  timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.blef_players (
  id     uuid primary key default gen_random_uuid(),   -- tajni ključ igrača (zna ga samo njegov preglednik)
  code   text not null references public.blef_rooms (code) on delete cascade,
  name   text not null,
  score  int not null default 0,
  seen   timestamptz not null default now(),
  joined timestamptz not null default now()
);
create index if not exists blef_players_code on public.blef_players (code);
create table if not exists public.blef_lies (
  code text not null, round int not null, player uuid not null references public.blef_players (id) on delete cascade, txt text not null,
  primary key (code, round, player)
);
create table if not exists public.blef_votes (
  code text not null, round int not null, player uuid not null references public.blef_players (id) on delete cascade, opt text not null,
  primary key (code, round, player)
);
alter table public.blef_rooms enable row level security;
alter table public.blef_players enable row level security;
alter table public.blef_lies enable row level security;
alter table public.blef_votes enable row level security;
revoke all on public.blef_rooms, public.blef_players, public.blef_lies, public.blef_votes from anon, authenticated;

create or replace function public.blef_q(r public.blef_rooms) returns public.blef_pitanja
language sql stable security definer set search_path = public
as $$ select * from public.blef_pitanja where id = r.qids[r.round] $$;

-- Ponuđeni odgovori runde: istina i sve laži (iste laži spojene), poredani po skrivenom ključu, isto za sve igrače.
create or replace function public.blef_options(c text, rd int) returns jsonb
language sql stable security definer set search_path = public
as $$
  with r as (select * from public.blef_rooms where code = c), q as (select p.* from r, public.blef_pitanja p where p.id = r.qids[rd]),
  o as (
    select lower(trim(q.odgovor)) as k, q.odgovor as t, true as truth, '{}'::uuid[] as authors from q
    union all
    select lower(trim(l.txt)), min(l.txt), false, array_agg(l.player) from public.blef_lies l where l.code = c and l.round = rd group by lower(trim(l.txt))
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', left(md5(c || rd || o.k), 10), 't', o.t, 'truth', o.truth, 'authors', to_jsonb(o.authors)) order by md5(c || rd || o.k || 'r')), '[]')
  from o
$$;

-- Pomak faze kad istekne vrijeme ili kad su svi prisutni gotovi. Poziva se iz blef_state, pod zaključanom sobom.
create or replace function public.blef_tick(c text) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; act int; done int; o jsonb; vt record; opt jsonb; a text;
begin
  select * into r from public.blef_rooms where code = c for update;
  if not found or r.phase in ('lobby','end') then return; end if;
  select count(*) into act from public.blef_players where code = c and seen > now() - interval '15 seconds';
  if r.phase = 'write' then
    select count(*) into done from public.blef_lies l join public.blef_players p on p.id = l.player
      where l.code = c and l.round = r.round and p.seen > now() - interval '15 seconds';
    if now() >= r.phase_end or done >= act then
      update public.blef_rooms set phase = 'vote', phase_end = now() + interval '20 seconds' where code = c;
    end if;
  elsif r.phase = 'vote' then
    select count(*) into done from public.blef_votes v join public.blef_players p on p.id = v.player
      where v.code = c and v.round = r.round and p.seen > now() - interval '15 seconds';
    if now() >= r.phase_end or done >= act then
      o := public.blef_options(c, r.round);
      for vt in select * from public.blef_votes bv where bv.code = c and bv.round = r.round loop
        opt := null;
        select x into opt from jsonb_array_elements(o) x where x->>'id' = vt.opt;
        if opt is null then continue; end if;
        if (opt->>'truth')::boolean then
          update public.blef_players set score = score + 100 where id = vt.player;
        else
          for a in select jsonb_array_elements_text(opt->'authors') loop
            if a::uuid <> vt.player then update public.blef_players set score = score + 50 where id = a::uuid; end if;
          end loop;
        end if;
      end loop;
      update public.blef_rooms set phase = 'reveal', phase_end = now() + interval '12 seconds' where code = c;
    end if;
  elsif r.phase = 'reveal' and now() >= r.phase_end then
    if r.round < least(r.rounds, coalesce(array_length(r.qids, 1), 0)) then
      update public.blef_rooms set round = round + 1, phase = 'write', phase_end = now() + interval '45 seconds' where code = c;
    else
      update public.blef_rooms set phase = 'end', phase_end = null where code = c;
    end if;
  end if;
end $$;

-- Nova soba; igrač koji je otvori je domaćin.
create or replace function public.blef_create(nm text) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare c text; p uuid; tries int := 0;
begin
  delete from public.blef_rooms where created_at < now() - interval '1 day';
  if (select count(*) from public.blef_rooms where created_at > now() - interval '10 minutes') >= 200 then raise exception 'igra_previse'; end if;
  if (select count(*) from public.blef_pitanja where status = 'approved') < 5 then raise exception 'blef_nema_pitanja'; end if;
  loop
    c := (select string_agg(substr('ABCDEFGHJKLMNPRSTUVZ23456789', 1 + floor(random() * 28)::int, 1), '') from generate_series(1, 4));
    exit when not exists (select 1 from public.blef_rooms where code = c);
    tries := tries + 1; if tries > 20 then raise exception 'igra_previse'; end if;
  end loop;
  insert into public.blef_rooms (code) values (c);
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
  if r.phase <> 'lobby' then raise exception 'blef_pocelo'; end if;
  if (select count(*) from public.blef_players where code = r.code) >= 8 then raise exception 'blef_pun'; end if;
  while exists (select 1 from public.blef_players where code = r.code and lower(name) = lower(n)) loop
    k := k + 1; n := left(public.duel_name(nm), 17) || ' ' || k;
  end loop;
  insert into public.blef_players (code, name) values (r.code, n) returning id into p;
  return jsonb_build_object('code', r.code, 'me', p);
end $$;

create or replace function public.blef_start(me uuid) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; q int[];
begin
  select r2.* into r from public.blef_rooms r2 join public.blef_players p on p.code = r2.code where p.id = me for update of r2;
  if not found then raise exception 'blef_nema'; end if;
  if r.host <> me then raise exception 'blef_nisi_domacin'; end if;
  if r.phase <> 'lobby' then return; end if;
  if (select count(*) from public.blef_players where code = r.code and seen > now() - interval '15 seconds') < 3 then raise exception 'blef_malo'; end if;
  select array_agg(id) into q from (select id from public.blef_pitanja where status = 'approved' order by random() limit 5) t;
  update public.blef_rooms set qids = q, rounds = least(5, array_length(q, 1)), round = 1, phase = 'write', phase_end = now() + interval '45 seconds' where code = r.code;
end $$;

create or replace function public.blef_lie(me uuid, t text) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; q public.blef_pitanja; s text := left(trim(regexp_replace(coalesce(t, ''), '[<>\n\r\t]', ' ', 'g')), 60);
begin
  select r2.* into r from public.blef_rooms r2 join public.blef_players p on p.code = r2.code where p.id = me;
  if not found then raise exception 'blef_nema'; end if;
  if r.phase <> 'write' or now() > r.phase_end + interval '2 seconds' then raise exception 'blef_kasno'; end if;
  if length(s) < 1 then raise exception 'blef_prazno'; end if;
  if s ~* '(https?://|www\.|\.(com|hr|net|org)\b|@)' then raise exception 'blef_poveznica'; end if;
  if s ~* '(jeb|kurac|kurc|pičk|pick|sranj|kurv|peder|govn|drolj)' then raise exception 'blef_rijec'; end if;
  q := public.blef_q(r);
  if public.sq_match(s, q.prihvati) or public.sq_match(s, jsonb_build_array(q.odgovor)) then raise exception 'blef_istina'; end if;
  insert into public.blef_lies (code, round, player, txt) values (r.code, r.round, me, s)
    on conflict (code, round, player) do update set txt = excluded.txt;
end $$;

create or replace function public.blef_vote(me uuid, opt text) returns void
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; o jsonb;
begin
  select r2.* into r from public.blef_rooms r2 join public.blef_players p on p.code = r2.code where p.id = me;
  if not found then raise exception 'blef_nema'; end if;
  if r.phase <> 'vote' or now() > r.phase_end + interval '2 seconds' then raise exception 'blef_kasno'; end if;
  select x into o from jsonb_array_elements(public.blef_options(r.code, r.round)) x where x->>'id' = opt;
  if o is null then raise exception 'blef_nema_odgovora'; end if;
  if o->'authors' ? me::text then raise exception 'blef_svoja'; end if;
  insert into public.blef_votes (code, round, player, opt) values (r.code, r.round, me, opt)
    on conflict (code, round, player) do update set opt = excluded.opt;
end $$;

-- Stanje sobe za igrača (poziva se svake sekunde; ujedno javlja da je igrač još tu).
create or replace function public.blef_state(me uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare r public.blef_rooms; q public.blef_pitanja; o jsonb; res jsonb; c text;
begin
  update public.blef_players set seen = now() where id = me returning code into c;
  if c is null then raise exception 'blef_nema'; end if;
  perform public.blef_tick(c);
  select * into r from public.blef_rooms where code = c;
  q := public.blef_q(r);
  res := jsonb_build_object('code', r.code, 'phase', r.phase, 'round', r.round, 'rounds', r.rounds,
    'left', case when r.phase_end is null then null else greatest(0, ceil(extract(epoch from r.phase_end - now()))) end,
    'host', r.host = me,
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

revoke all on function public.blef_q(public.blef_rooms), public.blef_options(text, int), public.blef_tick(text) from public, anon, authenticated;
grant execute on function public.blef_create(text), public.blef_join(text, text), public.blef_start(uuid), public.blef_lie(uuid, text),
  public.blef_vote(uuid, text), public.blef_state(uuid) to anon, authenticated;

commit;
