-- KVIZONA · SQL 66: ispravak blaže provjere upisa iz SQL-a 65 (21. 12. 2026.)
-- Više se ne priznaju različiti pojmovi slični po pisanju (Austrija/Australija, Iran/Irak, kalcij/kalij, Mario/Marija).
-- Isto ponašanje kao js/kv-osnova.js (paket v128); primjeri u tests/upis-primjeri.json provjeravaju se na oba mjesta.
--  1) Poznati pojmovi: upis koji je točno neki drugi odgovor iz baze (i ponuđeni) ne priznaje se, osim ako je dio ovog
--     odgovora (Jelačić za Trg bana Jelačića) ili su oba oblika prihvaćena u istom pitanju (Zeus i Zeusa).
--     Popis je u tablici known_answers i sam se osvježava kad se pitanja dodaju, mijenjaju ili brišu.
--  2) Padeži: samo riječi od 5+ slova i samo padežni nastavci (-a, -e, -i, -u, -om, -em, -ima, -ama, -ovi, -evi).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

-- ========== 1) Poznati pojmovi ==========
-- a = normalizirani odgovor, b = odgovor prihvaćen uz njega u istom pitanju (uvijek i a = b).
create table if not exists public.known_answers (
  a text not null,
  b text not null,
  primary key (a, b)
);
alter table public.known_answers enable row level security;
revoke all on public.known_answers from public, anon, authenticated;

-- Parovi iz jednog pitanja. Ponuđeni odgovori (abc, uljez…) su različiti pojmovi; odgovori na upis, vezu, tragove
-- i asocijaciju (i stupci asocijacije) prihvaćaju se zajedno. Odgovori s brojevima i ~ tolerancijom se preskaču.
create or replace function public.sq_known_pairs(d jsonb) returns table(a text, b text)
language sql immutable set search_path = public
as $$
  with l(n, arr, tog) as (
    select 0::bigint, case when jsonb_typeof(d->'answers') = 'array' then d->'answers' else '[]'::jsonb end,
           coalesce(d->>'type', 'abc') in ('upis', 'veza', 'tragovi', 'asocijacija')
    union all
    select k, case when jsonb_typeof(c->'answers') = 'array' then c->'answers' else '[]'::jsonb end, true
    from jsonb_array_elements(case when jsonb_typeof(d->'cols') = 'array' then d->'cols' else '[]'::jsonb end) with ordinality x(c, k)
  ), t as (
    select distinct l.n, l.tog, public.sq_norm(e #>> '{}') v
    from l, jsonb_array_elements(l.arr) e
    where jsonb_typeof(e) = 'string' and (e #>> '{}') !~ '[0-9]' and (e #>> '{}') not like '~%'
  )
  select distinct t1.v, t2.v from t t1 join t t2 on t1.n = t2.n and (t1.v = t2.v or t1.tog)
  where t1.v <> '' and t2.v <> ''
$$;

create or replace function public.sq_known_refresh() returns void
language plpgsql security definer set search_path = public
as $$
begin
  delete from public.known_answers;
  insert into public.known_answers (a, b)
  select k.a, k.b from public.questions q, public.sq_known_pairs(q.data) k where q.status = 'approved'
  on conflict do nothing;
end $$;

-- Nova pitanja samo se dodaju u popis; izmjena ili brisanje pitanja složi popis ispočetka.
create or replace function public.sq_known_on_insert() returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.known_answers (a, b)
  select k.a, k.b from nt, public.sq_known_pairs(nt.data) k where nt.status = 'approved'
  on conflict do nothing;
  return null;
end $$;
create or replace function public.sq_known_on_change() returns trigger
language plpgsql security definer set search_path = public
as $$ begin perform public.sq_known_refresh(); return null; end $$;

drop trigger if exists known_answers_insert on public.questions;
create trigger known_answers_insert after insert on public.questions
  referencing new table as nt for each statement execute function public.sq_known_on_insert();
drop trigger if exists known_answers_change on public.questions;
create trigger known_answers_change after update or delete or truncate on public.questions
  for each statement execute function public.sq_known_on_change();

select public.sq_known_refresh();

-- ========== 2) Padeži: samo riječi od 5+ slova i samo padežni nastavci (Irak ≠ Iran) ==========
create or replace function public.sq_stemeq(a text, b text) returns boolean
language plpgsql immutable set search_path = public
as $$
declare p int := 0; ends text[] := array['', 'a', 'e', 'i', 'u', 'om', 'em', 'ima', 'ama', 'ovi', 'evi'];
begin
  if a = b then return true; end if;
  if least(length(a), length(b)) < 5 then return false; end if;
  while p < length(a) and p < length(b) and substr(a, p + 1, 1) = substr(b, p + 1, 1) loop p := p + 1; end loop;
  while p >= 4 loop
    if substr(a, p + 1) = any(ends) and substr(b, p + 1) = any(ends) then return true; end if;
    p := p - 1;
  end loop;
  return false;
end $$;

-- Je li upis dio ovog odgovora (svaka riječ upisa je riječ odgovora, uz padežni nastavak)?
create or replace function public.sq_contained(x text, y text) returns boolean
language sql immutable set search_path = public
as $$
  select not exists (select 1 from unnest(public.sq_words(x)) w
                     where not exists (select 1 from unnest(public.sq_words(y)) v where public.sq_stemeq(w, v)))
$$;

-- ========== 3) Provjera upisa s poznatim pojmovima (ostalo isto kao u SQL-u 65) ==========
create or replace function public.sq_soft(inp text, raw text, extra int) returns boolean
language plpgsql stable set search_path = public
as $$
declare x text := public.sq_norm(inp); y text := public.sq_norm(raw); xw text[]; yw text[]; used boolean[]; w text; k int; j int; n int;
begin
  if x = '' or y = '' then return false; end if;
  if x = y then return extra = 0; end if;
  if length(replace(x, ' ', '')) < 3 then return false; end if;            -- upis kraći od 3 slova mora biti potpuno isti
  -- drugi poznati pojam (Austrija ≠ Australija), osim ako je dio ovog odgovora ili prihvaćen u istom pitanju
  if exists (select 1 from public.known_answers k where k.a = x)
     and not exists (select 1 from public.known_answers k where k.a = x and k.b = y)
     and not public.sq_contained(x, y) then return false; end if;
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

create or replace function public.sq_match_osnova(inp text, accepted jsonb) returns boolean
language plpgsql stable set search_path = public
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

create or replace function public.sq_match_k(cat text, inp text, accepted jsonb) returns boolean
language plpgsql stable set search_path = public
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
language sql stable set search_path = public
as $$ select public.sq_match_k(null, inp, accepted) $$;

create or replace function public.sq_near(cat text, inp text, accepted jsonb) returns boolean
language plpgsql stable set search_path = public
as $$
begin
  if cat = 'engleski' or public.sq_norm(inp) = '' or public.sq_match_k(cat, inp, accepted) then return false; end if;
  return exists (select 1 from jsonb_array_elements_text(accepted) v where v not like '~%' and v !~ '[0-9]' and public.sq_soft(inp, v, 1));
end $$;

revoke all on function public.sq_known_pairs(jsonb), public.sq_known_refresh(), public.sq_known_on_insert(), public.sq_known_on_change(),
  public.sq_stemeq(text, text), public.sq_contained(text, text), public.sq_soft(text, text, int), public.sq_match_osnova(text, jsonb),
  public.sq_match_k(text, text, jsonb), public.sq_match(text, jsonb), public.sq_near(text, text, jsonb) from public, anon, authenticated;

-- Provjera: treba pisati f | f | f | t | t | broj poznatih pojmova (više tisuća).
select public.sq_match('Austrija', '["Australija"]') as austrija,
       public.sq_match('Iran', '["Irak"]') as iran,
       public.sq_match('Mario', '["Marija"]') as mario,
       public.sq_match('zeusa', '["Zeus"]') as zeusa,
       public.sq_match('bana jelacica', '["Trg bana Jelačića"]') as jelacic,
       (select count(distinct a) from public.known_answers) as poznatih;
