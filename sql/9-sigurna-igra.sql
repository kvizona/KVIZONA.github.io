-- KVIZONA · sigurna igra na serveru za sve vrste pitanja
-- Turnir, dnevni izazov i kvizovi za događaje igraju se preko servera: mobitel dobiva pitanje
-- bez rješenja, a server provjerava svaki potez, mjeri vrijeme i računa bodove.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

-- ===================== pomoćne funkcije =====================
-- Isto pojednostavljenje teksta kao u aplikaciji (mala slova, bez kvačica i interpunkcije).
create or replace function public.sq_norm(s text) returns text
language sql immutable set search_path = public
as $$
  select regexp_replace(regexp_replace(regexp_replace(btrim(regexp_replace(
    translate(lower(coalesce(s, '')), 'čćšžđáàâäãåéèêëíìîïóòôöõúùûüýñç₀₁₂₃₄₅₆₇₈₉', 'ccszdaaaaaaeeeeiiiiooooouuuuync0123456789'),
    '[^a-z0-9]+', ' ', 'g')), '\m(dr|doctor)\M', 'doktor', 'g'), '\msv\M', 'sveti', 'g'), '\mst\M', 'saint', 'g')
$$;

-- Razlikuju li se dva teksta za najviše jedno slovo (zamjena, višak ili manjak)?
create or replace function public.sq_dist1(a text, b text) returns boolean
language plpgsql immutable set search_path = public
as $$
declare la int := length(a); lb int := length(b); i int := 1;
begin
  if abs(la - lb) > 1 then return false; end if;
  if la < lb then return public.sq_dist1(b, a); end if;   -- a je dulji ili jednak
  while i <= lb and substr(a, i, 1) = substr(b, i, 1) loop i := i + 1; end loop;
  if la = lb then return substr(a, i + 1) = substr(b, i + 1); end if;
  return substr(a, i + 1) = substr(b, i);
end $$;

create or replace function public.sq_match(inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
declare x text := public.sq_norm(inp); y text;
begin
  if x = '' then return false; end if;
  for y in select public.sq_norm(v) from jsonb_array_elements_text(accepted) v loop
    if x = y or (length(y) >= 5 and y !~ '^\d+$' and public.sq_dist1(x, y)) then return true; end if;
  end loop;
  return false;
end $$;

-- Ispremiješan niz, uvijek isti za isti „seed“ (isti pokušaj i pitanje).
create or replace function public.sq_shuffle(arr jsonb, seed text) returns jsonb
language sql immutable set search_path = public
as $$ select coalesce(jsonb_agg(v order by md5(seed || '|' || n)), '[]'::jsonb) from jsonb_array_elements(arr) with ordinality a(v, n) $$;

-- Vrijeme za pitanje (ms): kao u aplikaciji, uz dulje vrijeme za mlađe razrede i teže kategorije.
create or replace function public.sq_limit(d jsonb) returns int
language sql immutable set search_path = public
as $$
  select 1000 * greatest(
    case coalesce(d->>'type', 'abc') when 'upis' then 25 when 'istina' then 12 when 'uljez' then 20 when 'tragovi' then 40
      when 'slike' then 20 when 'prebroji' then 25 when 'sat' then 25 when 'redom' then 30 when 'spoji' then 40 when 'zastava' then 15
      when 'karta' then 20 when 'asocijacija' then 150 when 'procjena' then 25 when 'veza' then 30 when 'vise' then 12 else 15 end,
    case d->>'_c' when 's12' then 30 when 's34' then 30 when 'mozgalice' then 30 when 'hp' then 22 when 'tolkien' then 22 when 'ww2' then 22
      when 'f1' then 22 when 'got' then 22 when 'matura' then 22 when 'automoto' then 22
      when 'nogomet' then 20 when 'domace' then 20 when 'marvel' then 20 when 'starwars' then 20 when 'pokemon' then 20
      when 'kosarka' then 20 when 'rukomet' then 20 when 'disney' then 20 else 0 end)
$$;

-- Pitanje kakvo vidi igrač: bez točnog odgovora.
create or replace function public.sq_public(d jsonb, seed text, st jsonb) returns jsonb
language plpgsql immutable set search_path = public
as $$
declare t text := coalesce(d->>'type', 'abc'); o jsonb;
begin
  o := jsonb_build_object('type', t, 'question', d->>'question', 'label', coalesce(d->>'label', ''), 'cat', d->>'_c', 'time', public.sq_limit(d) / 1000);
  if t in ('abc','uljez','slike','sat','prebroji','zastava','karta') then
    o := o || jsonb_build_object('opts', public.sq_shuffle(d->'answers', seed))
           || jsonb_strip_nulls(jsonb_build_object('show', d->'show', 'sjena', d->'sjena', 'h', d->'h', 'm', d->'m', 'flag', d->'flag', 'img', d->'img', 'mark', d->'mark', 'items', d->'items'));
  elsif t = 'vise' then o := o || jsonb_build_object('opts', d->'answers');
  elsif t = 'veza' then o := o || jsonb_build_object('words', d->'clues');
  elsif t = 'tragovi' then o := o || jsonb_build_object('clues', (select coalesce(jsonb_agg(c order by n), '[]') from jsonb_array_elements(d->'clues') with ordinality x(c, n) where n <= coalesce((st->>'shown')::int, 1)), 'total', jsonb_array_length(d->'clues'));
  elsif t = 'redom' then o := o || jsonb_build_object('mixed', public.sq_shuffle(d->'items', seed));
  elsif t = 'spoji' then o := o || jsonb_build_object('left', public.sq_shuffle((select jsonb_agg(p->0) from jsonb_array_elements(d->'pairs') p), seed || 'L'),
                                                     'right', public.sq_shuffle((select jsonb_agg(p->1) from jsonb_array_elements(d->'pairs') p), seed || 'R'));
  elsif t = 'asocijacija' then o := o || jsonb_build_object('ncols', jsonb_array_length(d->'cols'), 'nclues', jsonb_array_length(d->'cols'->0->'clues'));
  elsif t = 'procjena' then o := o || jsonb_build_object('min', d->'min', 'max', d->'max', 'step', coalesce(d->'step', '1'::jsonb), 'unit', coalesce(d->>'unit', ''));
  end if;
  return o;
end $$;

-- Rješenje za prikaz nakon odgovora.
create or replace function public.sq_reveal(d jsonb, seed text) returns jsonb
language plpgsql immutable set search_path = public
as $$
declare t text := coalesce(d->>'type', 'abc'); r int;
begin
  if t in ('abc','uljez','slike','sat','prebroji','zastava','karta') then
    select (n - 1)::int into r from jsonb_array_elements_text(public.sq_shuffle(d->'answers', seed)) with ordinality a(v, n)
      where v = d->'answers'->>((d->>'correct')::int) limit 1;
    return jsonb_build_object('right', r);
  elsif t = 'vise' then return jsonb_build_object('right', (d->>'correct')::int, 'vals', d->'vals');
  elsif t = 'istina' then return jsonb_build_object('truth', (d->>'correct')::boolean);
  elsif t in ('upis','veza') then return jsonb_build_object('accept', d->'answers');
  elsif t = 'tragovi' then return jsonb_build_object('accept', d->'answers', 'clues', d->'clues');
  elsif t = 'redom' then return jsonb_build_object('items', d->'items');
  elsif t = 'spoji' then return jsonb_build_object('pairs', d->'pairs');
  elsif t = 'asocijacija' then return jsonb_build_object('cols', d->'cols', 'accept', d->'answers');
  elsif t = 'procjena' then return jsonb_build_object('answer', d->'answer');
  end if;
  return '{}'::jsonb;
end $$;

-- ===================== pokušaji =====================
create table if not exists public.sq_plays (
  id         uuid primary key default gen_random_uuid(),
  mode       text not null check (mode in ('turnir','dnevni','event')),
  ref        text not null,                     -- tjedan, dan ili kod kviza
  user_id    uuid references auth.users(id) on delete cascade,
  name       text,                              -- ime igrača u kvizu za događaj
  qs         jsonb not null,                    -- pitanja s rješenjima (nikad se ne šalju)
  n          int not null,
  idx        int not null default 0,
  q_sent     timestamptz not null default now(),
  st         jsonb not null default '{}',       -- stanje trenutnog pitanja (tragovi, spajanje…)
  score      int not null default 0,
  correct    int not null default 0,
  ms         int not null default 0,
  answers    jsonb not null default '[]',
  bonus      boolean not null default false,    -- do 5 bodova za brzinu
  finished   boolean not null default false,
  started_at timestamptz not null default now()
);
create unique index if not exists sq_once_user on public.sq_plays (mode, ref, user_id) where user_id is not null;
create unique index if not exists sq_once_name on public.sq_plays (ref, lower(name)) where mode = 'event';
create index if not exists sq_board on public.sq_plays (mode, ref, finished, score desc, ms);
alter table public.sq_plays enable row level security;
revoke all on public.sq_plays from anon, authenticated;

-- Pitanje na redu (javni oblik).
create or replace function public.sq_q(pl public.sq_plays) returns jsonb
language sql stable set search_path = public
as $$ select case when pl.idx >= pl.n then null else
  public.sq_public(pl.qs->pl.idx, pl.id::text || pl.idx, pl.st) || jsonb_build_object('i', pl.idx, 'n', pl.n) end $$;

-- Zatvaranje pitanja: bodovi, bonus za brzinu, prijelaz na sljedeće; na kraju upis rezultata.
create or replace function public.sq_close(p uuid, ok boolean, base int, your text, el int, extra jsonb) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays; d jsonb; lim int; pts int := 0; ev public.events; ans jsonb;
begin
  select * into pl from public.sq_plays where id = p;
  d := pl.qs->pl.idx; lim := public.sq_limit(d);
  if ok then pts := base + case when pl.bonus then round(greatest(0, lim - el)::numeric / lim * 5)::int else 0 end; end if;
  update public.sq_plays set idx = idx + 1, score = score + pts, correct = correct + ok::int, ms = ms + least(el, lim),
    answers = answers || jsonb_build_array(jsonb_build_object('c', d->>'_c', 'ok', ok, 'pts', pts)),
    st = '{}', q_sent = now(), finished = (pl.idx + 1 >= pl.n)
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

-- Potez igrača. a = {"k": vrsta poteza, ...}
create or replace function public.sq_act(p uuid, a jsonb) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  pl public.sq_plays; d jsonb; t text; cs jsonb; el int; lim int; seed text; k text := a->>'k';
  v text; i int; tr jsonb; shown int; total int; pos int; miss int; done int; ok boolean; c int; h int; pts int; e numeric;
begin
  select * into pl from public.sq_plays where id = p for update;
  if not found or pl.finished then raise exception 'igra_nema_pokusaja'; end if;
  if pl.mode <> 'event' and pl.user_id is distinct from auth.uid() then raise exception 'igra_tudji_pokusaj'; end if;
  d := pl.qs->pl.idx; t := coalesce(d->>'type', 'abc'); cs := pl.st; seed := pl.id::text || pl.idx;
  lim := public.sq_limit(d);
  el := greatest(0, (extract(epoch from (now() - pl.q_sent)) * 1000)::int);
  -- prekasno (uz 3 s zbog interneta) ili nemoguće brzo: pitanje se zatvara kao netočno
  if k = 'timeout' or el > lim + 3000 then return public.sq_close(p, false, 0, '—', least(el, lim), null); end if;

  if t in ('abc','uljez','slike','sat','prebroji','zastava','karta','vise') and k = 'pick' then
    i := (a->>'i')::int;
    tr := public.sq_reveal(d, seed);
    return public.sq_close(p, el >= 300 and i = (tr->>'right')::int, 10,
      coalesce(case when t = 'vise' then d->'answers'->>i else public.sq_shuffle(d->'answers', seed)->>i end, '—'), el, null);

  elsif t = 'istina' and k = 'tf' then
    return public.sq_close(p, el >= 300 and (a->>'v')::boolean = (d->>'correct')::boolean, 10, case when (a->>'v')::boolean then 'Točno' else 'Netočno' end, el, null);

  elsif t in ('upis','veza') and k = 'text' then
    v := left(coalesce(a->>'v', ''), 80);
    return public.sq_close(p, el >= 300 and public.sq_match(v, d->'answers'), 10, v, el, null);

  elsif t = 'tragovi' and k in ('clue','text') then
    total := jsonb_array_length(d->'clues');
    -- trag se otvara i sam svakih 8 sekundi, kao u aplikaciji
    shown := least(total, greatest(coalesce((cs->>'shown')::int, 1), 1 + el / 8000));
    if k = 'clue' then
      if coalesce(a->>'auto', '') <> 'true' then shown := least(total, shown + 1); end if;   -- ručno: još jedan trag
      update public.sq_plays set st = jsonb_build_object('shown', shown) where id = p;
      return jsonb_build_object('final', false, 'clues', (select jsonb_agg(c2 order by n) from jsonb_array_elements(d->'clues') with ordinality x(c2, n) where n <= shown));
    end if;
    v := left(coalesce(a->>'v', ''), 80);
    if public.sq_match(v, d->'answers') then return public.sq_close(p, true, greatest(2, 10 - 2 * (shown - 1)), v, el, null); end if;
    if shown >= total then return public.sq_close(p, false, 0, v, el, null); end if;
    shown := shown + 1;   -- netočno: otvara se sljedeći trag
    update public.sq_plays set st = jsonb_build_object('shown', shown) where id = p;
    return jsonb_build_object('final', false, 'ok', false, 'clues', (select jsonb_agg(c2 order by n) from jsonb_array_elements(d->'clues') with ordinality x(c2, n) where n <= shown));

  elsif t = 'redom' and k = 'tile' then
    pos := coalesce((cs->>'pos')::int, 0); miss := coalesce((cs->>'miss')::int, 0);
    if a->>'t' = d->'items'->>pos then
      pos := pos + 1;
      if pos >= jsonb_array_length(d->'items') then
        return public.sq_close(p, true, case when miss > 0 then 5 else 10 end, array_to_string(array(select jsonb_array_elements_text(d->'items')), ' → '), el, null);
      end if;
      update public.sq_plays set st = jsonb_build_object('pos', pos, 'miss', miss) where id = p;
      return jsonb_build_object('final', false, 'ok', true, 'pos', pos);
    end if;
    miss := miss + 1;
    if miss >= 2 then return public.sq_close(p, false, 0, 'dvije greške', el, null); end if;
    update public.sq_plays set st = jsonb_build_object('pos', pos, 'miss', miss) where id = p;
    return jsonb_build_object('final', false, 'ok', false, 'miss', miss);

  elsif t = 'spoji' and k = 'pair' then
    done := coalesce((cs->>'done')::int, 0); miss := coalesce((cs->>'miss')::int, 0);
    ok := exists (select 1 from jsonb_array_elements(d->'pairs') pr
                  where (pr->>0 = a->>'a' and pr->>1 = a->>'b') or (pr->>0 = a->>'b' and pr->>1 = a->>'a'))
          and not coalesce(cs->'got', '[]'::jsonb) ? (a->>'a');
    if ok then
      done := done + 1;
      if done >= jsonb_array_length(d->'pairs') then
        return public.sq_close(p, true, (array[10, 7, 4])[least(miss, 2) + 1], case when miss > 0 then miss || ' greške' else 'sve točno' end, el, null);
      end if;
      update public.sq_plays set st = jsonb_build_object('done', done, 'miss', miss, 'got', coalesce(cs->'got', '[]'::jsonb) || jsonb_build_array(a->>'a', a->>'b')) where id = p;
      return jsonb_build_object('final', false, 'ok', true, 'done', done);
    end if;
    miss := miss + 1;
    if miss >= 3 then return public.sq_close(p, false, 0, 'tri greške', el, null); end if;
    update public.sq_plays set st = cs || jsonb_build_object('miss', miss) where id = p;
    return jsonb_build_object('final', false, 'ok', false, 'miss', miss);

  elsif t = 'asocijacija' and k in ('cell','col','final','give') then
    cs := jsonb_build_object('open', coalesce(cs->'open', '[]'::jsonb), 'solved', coalesce(cs->'solved', '[]'::jsonb), 'miss', coalesce((cs->>'miss')::int, 0));
    if k = 'cell' then
      c := (a->>'c')::int; h := (a->>'h')::int;
      if c < 0 or c >= jsonb_array_length(d->'cols') or h < 0 or h >= jsonb_array_length(d->'cols'->c->'clues') then raise exception 'igra_neispravno'; end if;
      if not (cs->'open') ? (c || '-' || h) then cs := jsonb_set(cs, '{open}', (cs->'open') || to_jsonb(c || '-' || h)); end if;
      update public.sq_plays set st = cs where id = p;
      return jsonb_build_object('final', false, 'text', d->'cols'->c->'clues'->>h, 'pts_now', greatest(3, 10 - jsonb_array_length(cs->'open') / 2 - (cs->>'miss')::int));
    elsif k = 'col' then
      c := (a->>'c')::int;
      if c < 0 or c >= jsonb_array_length(d->'cols') then raise exception 'igra_neispravno'; end if;
      if public.sq_match(a->>'v', d->'cols'->c->'answers') then
        cs := jsonb_set(cs, '{solved}', (cs->'solved') || to_jsonb(c));
        update public.sq_plays set st = cs where id = p;
        return jsonb_build_object('final', false, 'ok', true, 'col', d->'cols'->c);
      end if;
      return jsonb_build_object('final', false, 'ok', false);
    elsif k = 'final' then
      if public.sq_match(a->>'v', d->'answers') then
        return public.sq_close(p, true, greatest(3, 10 - jsonb_array_length(cs->'open') / 2 - (cs->>'miss')::int), left(a->>'v', 80), el, null);
      end if;
      cs := jsonb_set(cs, '{miss}', to_jsonb((cs->>'miss')::int + 1));
      update public.sq_plays set st = cs where id = p;
      return jsonb_build_object('final', false, 'ok', false, 'pts_now', greatest(3, 10 - jsonb_array_length(cs->'open') / 2 - (cs->>'miss')::int));
    else
      return public.sq_close(p, false, 0, 'odustao', el, null);
    end if;

  elsif t = 'procjena' and k = 'num' then
    e := abs((a->>'v')::numeric - (d->>'answer')::numeric) / nullif((d->>'max')::numeric - (d->>'min')::numeric, 0);
    pts := case when e <= 0.01 then 10 else greatest(0, round(10 * (1 - e / 0.2)))::int end;
    return public.sq_close(p, el >= 300 and pts >= 4, pts, a->>'v', el, null);
  end if;
  raise exception 'igra_neispravno';
end $$;

-- Sljedeće pitanje: vrijeme počinje teći tek sada.
create or replace function public.sq_next(p uuid) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare pl public.sq_plays;
begin
  select * into pl from public.sq_plays where id = p for update;
  if not found or pl.finished then raise exception 'igra_nema_pokusaja'; end if;
  if pl.mode <> 'event' and pl.user_id is distinct from auth.uid() then raise exception 'igra_tudji_pokusaj'; end if;
  update public.sq_plays set q_sent = now() where id = p returning * into pl;
  return public.sq_q(pl);
end $$;

-- Početak ili nastavak pokušaja (zajedničko za sve načine).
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
    insert into public.sq_plays (mode, ref, user_id, name, qs, n, bonus)
    values (m, r, case when m = 'event' then null else auth.uid() end, nm, qs, jsonb_array_length(qs), bon) returning * into pl;
  else
    -- nastavak prekinutog pokušaja: pitanje na kojem se stalo vrijedi kao propušteno
    if pl.q_sent < now() - make_interval(secs => public.sq_limit(pl.qs->pl.idx) / 1000 + 5) then
      perform public.sq_close(pl.id, false, 0, '—', public.sq_limit(pl.qs->pl.idx), null);
      select * into pl from public.sq_plays where id = pl.id;
      if pl.finished then raise exception 'igra_vec_odigrana'; end if;
    end if;
    update public.sq_plays set q_sent = now() where id = pl.id returning * into pl;
  end if;
  return jsonb_build_object('play', pl.id, 'mode', pl.mode, 'score', pl.score, 'correct', pl.correct, 'n', pl.n, 'bonus', pl.bonus, 'q', public.sq_q(pl));
end $$;

-- Pitanja iz baze po popisu id-ova, s oznakom kategorije (_c).
create or replace function public.sq_load(ids text[]) returns jsonb
language sql stable security definer set search_path = public
as $$ select coalesce(jsonb_agg(q.data || jsonb_build_object('_c', q.category) order by x.n), '[]')
      from unnest(ids) with ordinality x(id, n) join public.questions q on q.id::text = x.id $$;

-- ===================== tjedni turnir (sve vrste pitanja) =====================
create or replace function public.tournament_week_row() returns public.tournament_weeks
language plpgsql security definer set search_path = public
as $$
declare
  w date := public.tournament_monday(); r public.tournament_weeks;
  rot text[] := array['povijest','geografija','sport','znanost','film','glazba','umjetnost','hrvatska','nogomet','hrana','mitologija','f1','automoto'];
  cat text;
begin
  select * into r from public.tournament_weeks where week = w;
  if found then return r; end if;
  select category into cat from public.tournament_override where week = w;
  if cat is null then cat := rot[1 + (((w - date '2026-12-07') / 7) % array_length(rot, 1) + array_length(rot, 1)) % array_length(rot, 1)]; end if;
  delete from public.sq_plays where user_id is null and mode <> 'event' and started_at < now() - interval '8 days';
  insert into public.tournament_weeks (week, category, qids)
  select w, cat, array_agg(id) from (select id::text as id from public.questions where status = 'approved' and category = cat order by random() limit 15) t
  on conflict (week) do nothing;
  select * into r from public.tournament_weeks where week = w;
  return r;
end $$;

create or replace function public.tournament_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.tournament_weeks := public.tournament_week_row(); qs jsonb;
begin
  if coalesce(array_length(w.qids, 1), 0) < 5 then raise exception 'turnir_nema_pitanja'; end if;
  if auth.uid() is not null and exists (select 1 from public.sq_plays where mode = 'turnir' and ref = w.week::text and user_id = auth.uid() and finished) then
    raise exception 'turnir_vec_odigran';
  end if;
  qs := public.sq_load(w.qids);
  return public.sq_begin('turnir', w.week::text, qs, null, true);
end $$;

create or replace function public.tournament_info() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare w public.tournament_weeks := public.tournament_week_row(); me public.sq_plays; prev jsonb;
begin
  if auth.uid() is not null then select * into me from public.sq_plays where mode = 'turnir' and ref = w.week::text and user_id = auth.uid(); end if;
  select coalesce(jsonb_agg(jsonb_build_object('nick', x.nickname, 'score', x.score) order by x.rk), '[]') into prev from (
    select p.nickname, t.score, row_number() over (order by t.score desc, t.ms) rk
    from public.sq_plays t join public.profiles p on p.user_id = t.user_id
    where t.mode = 'turnir' and t.ref = (w.week - 7)::text and t.finished order by t.score desc, t.ms limit 3) x;
  return jsonb_build_object('week', w.week, 'category', w.category, 'n', coalesce(array_length(w.qids, 1), 0),
    'ends', (w.week + 7)::text, 'logged', auth.uid() is not null,
    'played', me.id is not null and me.finished, 'started', me.id is not null and not me.finished,
    'my_score', me.score, 'my_correct', me.correct,
    'players', (select count(*) from public.sq_plays where mode = 'turnir' and ref = w.week::text and finished and user_id is not null),
    'prev', prev, 'prev_category', (select category from public.tournament_weeks where week = w.week - 7));
end $$;

create or replace function public.tournament_board() returns jsonb
language sql stable security definer set search_path = public
as $$
  with b as (
    select p.nickname, t.score, t.correct, t.ms, t.user_id, rank() over (order by t.score desc, t.ms) rk
    from public.sq_plays t join public.profiles p on p.user_id = t.user_id
    where t.mode = 'turnir' and t.ref = public.tournament_monday()::text and t.finished)
  select jsonb_build_object(
    'top', coalesce((select jsonb_agg(jsonb_build_object('rk', rk, 'nick', nickname, 'score', score, 'correct', correct, 's', round(ms / 1000.0)) order by rk) from (select * from b order by rk limit 20) x), '[]'),
    'me', (select jsonb_build_object('rk', rk, 'score', score) from b where user_id = auth.uid()))
$$;

-- dosadašnji rezultati turnira prelaze u novu tablicu
insert into public.sq_plays (mode, ref, user_id, qs, n, idx, score, correct, ms, answers, bonus, finished, started_at)
select 'turnir', t.week::text, t.user_id, '[]', t.idx, t.idx, t.score, t.correct, t.ms, '[]', true, true, t.started_at
from public.tournament_plays t where t.finished and t.user_id is not null
on conflict do nothing;

-- ===================== dnevni izazov (sve vrste pitanja) =====================
create or replace function public.daily_day_row() returns public.daily_days
language plpgsql security definer set search_path = public
as $$
declare dd date := public.daily_today(); r public.daily_days;
begin
  select * into r from public.daily_days where day = dd;
  if found then return r; end if;
  delete from public.sq_plays where user_id is null and mode = 'dnevni' and started_at < now() - interval '3 days';
  insert into public.daily_days (day, qids)
  select dd, array_agg(id order by random()) from (
    select distinct on (category) id::text as id from public.questions
    where status = 'approved' and category in ('povijest','geografija','umjetnost','sport','znanost','hrvatska','film','glazba','mitologija','hrana')
    order by category, random()) t
  on conflict (day) do nothing;
  select * into r from public.daily_days where day = dd;
  return r;
end $$;

create or replace function public.daily_start() returns jsonb
language plpgsql security definer set search_path = public
as $$
declare dd public.daily_days := public.daily_day_row();
begin
  if coalesce(array_length(dd.qids, 1), 0) < 5 then raise exception 'dnevni_nema_pitanja'; end if;
  if auth.uid() is not null and (
       exists (select 1 from public.sq_plays where mode = 'dnevni' and ref = dd.day::text and user_id = auth.uid() and finished)
    or exists (select 1 from public.results where user_id = auth.uid() and mode = 'dnevni' and day = dd.day)) then
    raise exception 'dnevni_vec_odigran';
  end if;
  return public.sq_begin('dnevni', dd.day::text, public.sq_load(dd.qids), null, false);
end $$;

-- ===================== kviz za događaj =====================
-- Igrač dobiva naslov i broj pitanja, ali ne i rješenja.
create or replace function public.get_event(c text) returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object('title', e.title, 'n', jsonb_array_length(e.questions), 'expires', e.expires_at,
           'full', (select count(*) from public.event_results r where r.event_id = e.id) >= e.max_players)
  from public.events e where e.code = upper(btrim(c)) and e.expires_at > now()
$$;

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
  if not exists (select 1 from public.sq_plays where mode = 'event' and ref = e.code and lower(name) = lower(nm))
     and (select count(*) from public.sq_plays where mode = 'event' and ref = e.code) >= e.max_players then
    raise exception 'POPUNJENO';
  end if;
  return public.sq_begin('event', e.code,
    (select coalesce(jsonb_agg(q || jsonb_build_object('_c', 'event') order by k), '[]') from jsonb_array_elements(e.questions) with ordinality x(q, k)),
    nm, true);
exception when unique_violation then raise exception 'IME_ZAUZETO';
end $$;

-- Stari način spremanja rezultata (bodove je slao mobitel) više nije dopušten.
revoke execute on function public.submit_event_result(text, text, int, int, int) from anon, authenticated, public;

-- ===================== ovlasti =====================
revoke all on function public.sq_norm(text), public.sq_dist1(text, text), public.sq_match(text, jsonb), public.sq_shuffle(jsonb, text),
  public.sq_limit(jsonb), public.sq_public(jsonb, text, jsonb), public.sq_reveal(jsonb, text), public.sq_q(public.sq_plays),
  public.sq_close(uuid, boolean, int, text, int, jsonb), public.sq_begin(text, text, jsonb, text, boolean), public.sq_load(text[]) from public, anon, authenticated;
revoke all on function public.sq_act(uuid, jsonb), public.sq_next(uuid), public.event_start(text, text) from public;
grant execute on function public.sq_act(uuid, jsonb), public.sq_next(uuid), public.event_start(text, text),
  public.tournament_start(), public.tournament_info(), public.tournament_board(), public.daily_start(), public.get_event(text) to anon, authenticated;
-- stare funkcije s ograničenim vrstama pitanja više se ne koriste
revoke execute on function public.tournament_answer(uuid, int), public.tournament_next(uuid), public.daily_answer(uuid, int), public.daily_next(uuid) from anon, authenticated, public;

commit;
select 'Sigurna igra je postavljena.' as poruka;
