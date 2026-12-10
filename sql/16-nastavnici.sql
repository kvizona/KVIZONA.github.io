-- KVIZONA · Način za nastavnike: zadaće za razred s izvještajem po učeniku i po pitanju.
-- Zadaća je kviz za događaj (tablica events) s pitanjima iz baze; učenici je igraju preko koda ili poveznice,
-- a odgovore provjerava server (sq_plays, mode 'event'). Izvještaj vidi samo nastavnik koji je zadaću napravio.
begin;

alter table public.events add column if not exists kind text not null default 'kviz';
alter table public.events drop constraint if exists events_kind_check;
alter table public.events add constraint events_kind_check check (kind in ('kviz','zadaca'));

-- do 30 kvizova i zadaća po organizatoru (nastavnik s više razreda)
create or replace function public.events_guard() returns trigger
language plpgsql security definer set search_path = public
as $$ begin
  delete from public.events where expires_at < now() - interval '30 days';
  if (select count(*) from public.events where owner_id = new.owner_id) >= 30 then
    raise exception 'Možeš imati najviše 30 kvizova i zadaća. Obriši neki stari.';
  end if;
  return new;
end $$;

-- Nova zadaća: nasumična pitanja iz baze prema kategoriji, predmetu (subj) i razredu (raz).
-- subj 'ni' = priprema za nacionalni ispit (svi predmeti razreda).
create or replace function public.teacher_create(t text, cat text, subj text, raz text, n int, days int, maxp int) returns jsonb
language plpgsql security definer set search_path = public
as $$
declare qs jsonb; e public.events; tt text := btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g'));
begin
  if auth.uid() is null then raise exception 'nastavnik_prijava'; end if;
  if char_length(tt) < 3 or char_length(tt) > 60 or tt ~ '[<>]' then raise exception 'nastavnik_naslov'; end if;
  if n is null or n < 5 or n > 20 or days is null or days < 1 or days > 30 or maxp is null or maxp < 2 or maxp > 50 then raise exception 'nastavnik_neispravno'; end if;
  select jsonb_agg(d) into qs from (
    select q.data as d from public.questions q
    where q.status = 'approved' and q.category = cat
      and (coalesce(subj, '') in ('', 'ni') or q.data->>'subj' = subj)
      and (coalesce(raz, '') = '' or q.data->>'raz' = raz)
    order by random() limit n) x;
  if coalesce(jsonb_array_length(qs), 0) < 5 then raise exception 'nastavnik_premalo'; end if;
  insert into public.events (owner_id, title, questions, max_players, expires_at, kind)
  values (auth.uid(), tt, qs, maxp, now() + make_interval(days => days), 'zadaca') returning * into e;
  return jsonb_build_object('id', e.id, 'code', e.code, 'title', e.title, 'n', jsonb_array_length(qs), 'expires', e.expires_at);
end $$;

-- Izvještaj: učenici (bodovi, točni, vrijeme, točno/netočno po pitanju) i pitanja s točnim odgovorom.
create or replace function public.teacher_report(c text) returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare e public.events;
begin
  select * into e from public.events where code = upper(btrim(c));
  if not found or e.owner_id is distinct from auth.uid() then raise exception 'nastavnik_nije_tvoje'; end if;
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

revoke all on function public.teacher_create(text, text, text, text, int, int, int), public.teacher_report(text) from public, anon;
grant execute on function public.teacher_create(text, text, text, text, int, int, int), public.teacher_report(text) to authenticated;

commit;
