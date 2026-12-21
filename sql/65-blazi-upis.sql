-- KVIZONA · SQL 65: blaža provjera upisa i zapisi „skoro točno” (near_misses) (21. 12. 2026.)
-- Isto ponašanje kao js/kv-osnova.js (paket v127): primjeri u tests/upis-primjeri.json provjeravaju se na oba mjesta.
--  · tipfeleri po duljini riječi: 1–3 slova točno, 4–5 slova jedna greška, 6+ slova dvije
--  · padeži: riječi se smiju razlikovati u zadnja 1–2 slova (Jelačić/Jelačića, Zeus/Zeusa)
--  · opće riječi (trg, otok, sveti, kralj, nacionalni park…) smiju se izostaviti
--  · dovoljno je prezime ili glavna (zadnja) riječ, ali nikad bez razlikovnih riječi (Južna, Gornji, Mali, Novi, II.…)
--  · brojevi, godine i datumi ostaju točni, ~ tolerancija ostaje, upis kraći od 3 slova mora biti potpuno isti
--  · kategorija engleski ostaje na staroj provjeri
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

-- ========== 1) Stara provjera ostaje pod imenom sq_match_stara (za engleski) ==========
do $$
begin
  if to_regprocedure('public.sq_match_stara(text, jsonb)') is null then
    alter function public.sq_match_osnova(text, jsonb) rename to sq_match_stara;
  end if;
end $$;

-- ========== 2) Pomoćne funkcije ==========
-- Udaljenost (zamjena, višak, manjak, dva zamijenjena susjedna slova); iznad granice vraća granica + 1.
create or replace function public.sq_lev(a text, b text, cap int) returns int
language plpgsql immutable set search_path = public
as $$
declare la int := length(a); lb int := length(b); d int[]; i int; j int; c int; w int := lb + 1;
begin
  if abs(la - lb) > cap then return cap + 1; end if;
  d := array_fill(0, array[(la + 1) * w]);
  for i in 0..la loop d[i * w + 1] := i; end loop;
  for j in 0..lb loop d[j + 1] := j; end loop;
  for i in 1..la loop
    for j in 1..lb loop
      c := case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end;
      d[i * w + j + 1] := least(d[(i - 1) * w + j + 1] + 1, d[i * w + j] + 1, d[(i - 1) * w + j] + c);
      if i > 1 and j > 1 and substr(a, i, 1) = substr(b, j - 1, 1) and substr(a, i - 1, 1) = substr(b, j, 1) then
        d[i * w + j + 1] := least(d[i * w + j + 1], d[(i - 2) * w + j - 1] + 1);
      end if;
    end loop;
  end loop;
  return least(d[la * w + lb + 1], cap + 1);
end $$;

-- Padeži: razlika samo u zadnja 1–2 slova (ako obje riječi imaju različit završetak, zajednički početak mora imati 5+ slova).
create or replace function public.sq_stemeq(a text, b text) returns boolean
language plpgsql immutable set search_path = public
as $$
declare p int := 0; ta int; tb int;
begin
  if a = b then return true; end if;
  while p < length(a) and p < length(b) and substr(a, p + 1, 1) = substr(b, p + 1, 1) loop p := p + 1; end loop;
  ta := length(a) - p; tb := length(b) - p;
  if ta > 2 or tb > 2 then return false; end if;
  return case when ta = 0 or tb = 0 then p >= 3 else p >= 5 end;
end $$;

-- Jedna riječ upisa prema jednoj riječi odgovora (extra = 1: „fali jedna greška”).
create or replace function public.sq_weq(x text, y text, extra int) returns boolean
language plpgsql immutable set search_path = public
as $$
declare t int;
begin
  if public.sq_stemeq(x, y) then return true; end if;
  if x ~ '[0-9]' or y ~ '[0-9]' then return false; end if;
  t := (case when length(y) <= 3 then 0 when length(y) <= 5 then 1 else 2 end) + extra;
  return t > 0 and public.sq_lev(x, y, t) <= t;
end $$;

-- Riječi bez općih riječi koje se smiju izostaviti (tekst je već prošao sq_norm: sv → sveti, dr → doktor).
create or replace function public.sq_words(s text) returns text[]
language plpgsql immutable set search_path = public
as $$
declare
  opt text[] := string_to_array('trg trga trgu ulica ulice ulici ulicu otok otoka otoku rijeka rijeke rijeci rijeku planina planine planini planinu '
    || 'jezero jezera jezeru kanal kanala kanalu rt rta rtu zaljev zaljeva zaljevu more mora moru grad grada gradu '
    || 'sveti sveta sveto svete svetog svetoga svetom svetu svetih crkva crkve crkvi crkvu katedrala katedrale katedrali katedralu '
    || 'tvrdava tvrdave tvrdavi tvrdavu kralj kralja kralju car cara caru ban bana banu knez kneza knezu sir doktor', ' ');
  a text[]; w text[];
begin
  a := array_remove(string_to_array(regexp_replace(s,
    '\m(nacionalni park|nacionalnog parka|nacionalnom parku|park prirode|parka prirode|parku prirode|np)\M', ' ', 'g'), ' '), '');
  select coalesce(array_agg(x order by n), '{}') into w from unnest(a) with ordinality u(x, n) where not (x = any(opt));
  if cardinality(w) > 0 then return w; end if;
  return array_remove(string_to_array(s, ' '), '');
end $$;

-- Razlikovna riječ: strana svijeta, gornji/donji, mali/veliki, novi/stari, redni broj, broj ili rimska brojka.
create or replace function public.sq_iskey(w text, last boolean) returns boolean
language sql immutable set search_path = public
as $$
  select w ~ '^(sjevern|juzn|istocn|zapadn|gornj|donj|mal|velik|nov|star|prv|drug|trec|cetvrt|pet|sest|sedm|osm|devet|deset)(i|a|o|e|og|oga|om|omu|oj|u|ih|im|ima)?$'
      or w ~ '[0-9]'
      or (w ~ '^m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$' and (length(w) >= 2 or (w = 'i' and last)))
$$;

-- Jedan prihvaćeni odgovor bez brojeva (blaža provjera).
create or replace function public.sq_soft(inp text, raw text, extra int) returns boolean
language plpgsql immutable set search_path = public
as $$
declare x text := public.sq_norm(inp); y text := public.sq_norm(raw); xw text[]; yw text[]; used boolean[]; w text; k int; j int; n int;
begin
  if x = '' or y = '' then return false; end if;
  if x = y then return extra = 0; end if;
  if length(replace(x, ' ', '')) < 3 then return false; end if;            -- upis kraći od 3 slova mora biti potpuno isti
  if replace(x, ' ', '') = replace(y, ' ', '') then return extra = 0; end if;
  xw := public.sq_words(x); yw := public.sq_words(y); n := cardinality(yw);
  used := array_fill(false, array[n]);
  foreach w in array xw loop
    k := 0;
    for j in 1..n loop
      if not used[j] and public.sq_weq(w, yw[j], extra) then k := j; exit; end if;
    end loop;
    if k = 0 then return false; end if;                                      -- riječ koje nema u odgovoru
    used[k] := true;
  end loop;
  if not used[n] then return false; end if;                                  -- glavna (zadnja) riječ mora biti upisana
  for j in 1..n loop
    if not used[j] and public.sq_iskey(yw[j], j = n) then return false; end if;
  end loop;
  return true;
end $$;

-- ========== 3) Nova osnovna provjera i provjera s kategorijom ==========
create or replace function public.sq_match_osnova(inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
declare raw text;
begin
  if public.sq_norm(inp) = '' then return false; end if;
  for raw in select v from jsonb_array_elements_text(accepted) v loop
    if raw ~ '[0-9]' then
      if public.sq_normm(inp) = public.sq_normm(raw) then return true; end if;   -- broj u odgovoru: točno podudaranje
      continue;
    end if;
    if public.sq_soft(inp, raw, 0) then return true; end if;
  end loop;
  return false;
end $$;

-- ~ tolerancija (kao u SQL-u 46), zatim stara provjera za engleski ili nova za sve ostalo.
create or replace function public.sq_match_k(cat text, inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
declare raw text; m text[]; s text; rest jsonb;
begin
  for raw in select v from jsonb_array_elements_text(accepted) v where v like '~%' loop
    m := regexp_match(raw, '^~(-?[0-9]+(?:\.[0-9]+)?(?:e-?[0-9]+)?)(?:±([0-9]+(?:\.[0-9]+)?)%)?$');
    if m is null then continue; end if;
    s := substring(public.sq_normm(inp) from '^-?[0-9]+(?:\.[0-9]+)?');
    if s is not null and abs(s::numeric - m[1]::numeric) <= abs(m[1]::numeric) * coalesce(m[2]::numeric, 2) / 100 + 0.000000001 then
      return true;
    end if;
  end loop;
  select coalesce(jsonb_agg(v), '[]'::jsonb) into rest from jsonb_array_elements_text(accepted) v where v not like '~%';
  if cat = 'engleski' then return public.sq_match_stara(inp, rest); end if;
  return public.sq_match_osnova(inp, rest);
end $$;

create or replace function public.sq_match(inp text, accepted jsonb) returns boolean
language sql immutable set search_path = public
as $$ select public.sq_match_k(null, inp, accepted) $$;

-- Netočan upis kojem fali jedna greška do priznavanja.
create or replace function public.sq_near(cat text, inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
begin
  if cat = 'engleski' or public.sq_norm(inp) = '' or public.sq_match_k(cat, inp, accepted) then return false; end if;
  return exists (select 1 from jsonb_array_elements_text(accepted) v where v not like '~%' and v !~ '[0-9]' and public.sq_soft(inp, v, 1));
end $$;

-- Zaštićena igra (dnevni izazov, turnir, dvoboj, događaji): provjera upisa dobiva kategoriju pitanja (_c).
do $$
declare d text := pg_get_functiondef('public.sq_act(uuid, jsonb)'::regprocedure);
begin
  if position('public.sq_match(' in d) > 0 then
    execute replace(d, 'public.sq_match(', 'public.sq_match_k(d->>''_c'', ');
  end if;
end $$;

revoke all on function public.sq_lev(text, text, int), public.sq_stemeq(text, text), public.sq_weq(text, text, int), public.sq_words(text),
  public.sq_iskey(text, boolean), public.sq_soft(text, text, int), public.sq_match_osnova(text, jsonb), public.sq_match_stara(text, jsonb),
  public.sq_match_k(text, text, jsonb), public.sq_match(text, jsonb), public.sq_near(text, text, jsonb) from public, anon, authenticated;

-- ========== 4) Zapisi „skoro točno” (vidi ih samo admin, brišu se nakon 60 dana) ==========
create table if not exists public.near_misses (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  question_id uuid,
  category    text,
  question    text check (char_length(question) <= 500),
  answer      text,
  upis        text not null check (char_length(upis) <= 80)
);
create index if not exists near_misses_at on public.near_misses (at desc);
alter table public.near_misses enable row level security;
drop policy if exists "admin cita skoro tocno" on public.near_misses;
create policy "admin cita skoro tocno" on public.near_misses for select to authenticated using (public.is_admin());
drop policy if exists "admin brise skoro tocno" on public.near_misses;
create policy "admin brise skoro tocno" on public.near_misses for delete to authenticated using (public.is_admin());
revoke all on public.near_misses from public, anon, authenticated;
grant select, delete on public.near_misses to authenticated;

-- Aplikacija šalje tekst pitanja i upis; server sam provjeri da upisu stvarno fali jedna greška. Isti upis za isto pitanje
-- bilježi se jednom, najviše 2000 zapisa na dan, a zapisi stariji od 60 dana brišu se.
create or replace function public.near_miss_log(q text, v text) returns void
language plpgsql security definer set search_path = public
as $$
declare r record; vv text := left(btrim(coalesce(v, '')), 80);
begin
  if char_length(vv) < 3 or coalesce(q, '') = '' then return; end if;
  delete from public.near_misses where at < now() - interval '60 days';
  if (select count(*) from public.near_misses where at > now() - interval '1 day') >= 2000 then return; end if;
  for r in select id, category, data from public.questions
           where status = 'approved' and data->>'question' = left(q, 500) and coalesce(data->>'type', 'abc') in ('upis', 'veza', 'tragovi')
           limit 50 loop
    if public.sq_near(r.category, vv, r.data->'answers') then
      if not exists (select 1 from public.near_misses where question_id = r.id and lower(upis) = lower(vv)) then
        insert into public.near_misses (question_id, category, question, answer, upis)
        values (r.id, r.category, r.data->>'question', r.data->'answers'->>0, vv);
      end if;
      return;
    end if;
  end loop;
end $$;
revoke all on function public.near_miss_log(text, text) from public;
grant execute on function public.near_miss_log(text, text) to anon, authenticated;

-- Provjera: treba pisati t | f | t | f | 0 (ili broj zapisa).
select public.sq_match('bana jelacica', '["Trg bana Jelačića"]') as jelacic,
       public.sq_match('koreja', '["Južna Koreja"]') as koreja,
       public.sq_match_k('engleski', 'cow', '["cow"]') as engleski,
       position('sq_match(' in replace(pg_get_functiondef('public.sq_act(uuid, jsonb)'::regprocedure), 'sq_match_k(', '')) > 0 as stari_poziv,
       (select count(*) from public.near_misses) as skoro_tocno;
