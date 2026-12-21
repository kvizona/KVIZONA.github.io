-- KVIZONA · SQL 69: ispravci iz pregleda Geografije (21. 12. 2026.)
-- 3 pitanja se brišu, a 8 pitanja dobiva ispravljen sadržaj (preciznija pitanja i objašnjenja, Krk i Cres).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv69_prije as select count(*) as n from public.questions;

do $$
declare n int := (select count(*) from public.questions where id in ('724822bf-707a-42f5-90fc-844eaa9a8ccb','1903fd4f-6e71-4db0-a00c-601fa5587f1e','19f454b5-5e25-4bed-97c2-9817d79fb637','56a7d543-ad48-44f5-8cef-007b43b25600','89c68201-2248-4939-a94a-cfa3c900c3fd','43b5aca2-b16e-4979-879b-42bd4b225548','e4c8e2fb-29e4-4275-9440-6469736f6c1b','90e3f182-04f8-44b8-9844-1f83fcd80bdf'));
begin
  if n = 0 then
    raise notice 'Nijedno od 8 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 8 then
    raise exception 'Nema svih 8 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- 1) Brisanje
delete from public.questions where id in ('b7b13cc8-2016-4961-b371-d0898a3ab6de','85dab7a7-c2a2-4927-9b0d-7d5db1aa8b60','ce87a00c-ddc6-4dde-8078-481b2a13c3dc');

-- 2) Ispravljena pitanja
update public.questions q set data = x.d
from (values
  ('724822bf-707a-42f5-90fc-844eaa9a8ccb'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Challenger Deep", "Mariana Point", "Kermadec"], "correct": 0, "question": "Kako se zove najdublja točka svjetskih oceana, duboka oko 10 900 m?", "explanation": "Dubina je oko 10.900 metara."}$j$::jsonb),
  ('1903fd4f-6e71-4db0-a00c-601fa5587f1e'::uuid, $j${"answers": ["Titicaca", "Viktorijino", "Tahoe"], "correct": 0, "question": "Koje se jezero smatra najvišim plovnim jezerom na svijetu?", "explanation": "Leži na oko 3800 m, između Perua i Bolivije."}$j$::jsonb),
  ('19f454b5-5e25-4bed-97c2-9817d79fb637'::uuid, $j${"answers": ["SAD-a i Kanade", "SAD-a i Meksika", "Kanade i Grenlanda"], "correct": 0, "question": "Na granici kojih su država Niagarini slapovi?", "explanation": "Sastoje se od tri slapa."}$j$::jsonb),
  ('56a7d543-ad48-44f5-8cef-007b43b25600'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["delta", "estuarij", "meandar"], "correct": 0, "question": "Kako se zove ušće rijeke koje se grana u više rukavaca?", "explanation": "Pri ušću rijeka uspori i taloži nanos, koji je razdvaja u više rukavaca, kao kod Nila ili Neretve."}$j$::jsonb),
  ('89c68201-2248-4939-a94a-cfa3c900c3fd'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["plodno tlo i voda", "nalazišta zlata", "zaštita od vjetra"], "correct": 0, "question": "Zašto je delta Nila bila tako važna za stari Egipat?", "explanation": "Nil je svake godine plavio obale i ostavljao plodni mulj, a sve oko njega bila je pustinja."}$j$::jsonb),
  ('43b5aca2-b16e-4979-879b-42bd4b225548'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["taloženjem prašine koju nosi vjetar", "raspadanjem vulkanske lave", "taloženjem morskih školjki"], "correct": 0, "question": "Kako nastaje les?", "explanation": "Les je sitna prašina koju vjetar nanosi u debele slojeve. Na njemu su vrlo plodna tla, kao u istočnoj Slavoniji."}$j$::jsonb),
  ('e4c8e2fb-29e4-4275-9440-6469736f6c1b'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["meandar", "slap", "kanjon"], "correct": 0, "question": "Kako se zove vijugavi zavoj rijeke u nizini?", "explanation": "Na vanjskoj strani zavoja rijeka brže teče i podgriza obalu, a na unutarnjoj taloži, pa se zavoji s vremenom sve više izvijaju."}$j$::jsonb),
  ('90e3f182-04f8-44b8-9844-1f83fcd80bdf'::uuid, $j${"type": "upis", "answers": ["Krk", "Cres"], "question": "Koji je najveći hrvatski otok?", "explanation": "Krk i Cres gotovo su jednako veliki, oko 406 km², pa se priznaju oba odgovora."}$j$::jsonb)
) as x(id, d)
where q.id = x.id and q.data is distinct from x.d;

-- Provjera: treba pisati 8403 | 8400 | 8 | 0 (pri ponovnom pokretanju prije = poslije = 8400).
select (select n from kv69_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions q join (values
  ('724822bf-707a-42f5-90fc-844eaa9a8ccb'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Challenger Deep", "Mariana Point", "Kermadec"], "correct": 0, "question": "Kako se zove najdublja točka svjetskih oceana, duboka oko 10 900 m?", "explanation": "Dubina je oko 10.900 metara."}$j$::jsonb),
  ('1903fd4f-6e71-4db0-a00c-601fa5587f1e'::uuid, $j${"answers": ["Titicaca", "Viktorijino", "Tahoe"], "correct": 0, "question": "Koje se jezero smatra najvišim plovnim jezerom na svijetu?", "explanation": "Leži na oko 3800 m, između Perua i Bolivije."}$j$::jsonb),
  ('19f454b5-5e25-4bed-97c2-9817d79fb637'::uuid, $j${"answers": ["SAD-a i Kanade", "SAD-a i Meksika", "Kanade i Grenlanda"], "correct": 0, "question": "Na granici kojih su država Niagarini slapovi?", "explanation": "Sastoje se od tri slapa."}$j$::jsonb),
  ('56a7d543-ad48-44f5-8cef-007b43b25600'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["delta", "estuarij", "meandar"], "correct": 0, "question": "Kako se zove ušće rijeke koje se grana u više rukavaca?", "explanation": "Pri ušću rijeka uspori i taloži nanos, koji je razdvaja u više rukavaca, kao kod Nila ili Neretve."}$j$::jsonb),
  ('89c68201-2248-4939-a94a-cfa3c900c3fd'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["plodno tlo i voda", "nalazišta zlata", "zaštita od vjetra"], "correct": 0, "question": "Zašto je delta Nila bila tako važna za stari Egipat?", "explanation": "Nil je svake godine plavio obale i ostavljao plodni mulj, a sve oko njega bila je pustinja."}$j$::jsonb),
  ('43b5aca2-b16e-4979-879b-42bd4b225548'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["taloženjem prašine koju nosi vjetar", "raspadanjem vulkanske lave", "taloženjem morskih školjki"], "correct": 0, "question": "Kako nastaje les?", "explanation": "Les je sitna prašina koju vjetar nanosi u debele slojeve. Na njemu su vrlo plodna tla, kao u istočnoj Slavoniji."}$j$::jsonb),
  ('e4c8e2fb-29e4-4275-9440-6469736f6c1b'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["meandar", "slap", "kanjon"], "correct": 0, "question": "Kako se zove vijugavi zavoj rijeke u nizini?", "explanation": "Na vanjskoj strani zavoja rijeka brže teče i podgriza obalu, a na unutarnjoj taloži, pa se zavoji s vremenom sve više izvijaju."}$j$::jsonb),
  ('90e3f182-04f8-44b8-9844-1f83fcd80bdf'::uuid, $j${"type": "upis", "answers": ["Krk", "Cres"], "question": "Koji je najveći hrvatski otok?", "explanation": "Krk i Cres gotovo su jednako veliki, oko 406 km², pa se priznaju oba odgovora."}$j$::jsonb)
) as x(id, d) on q.id = x.id and q.data = x.d) as izmijenjenih,
       (select count(*) from public.questions where id in ('b7b13cc8-2016-4961-b371-d0898a3ab6de','85dab7a7-c2a2-4927-9b0d-7d5db1aa8b60','ce87a00c-ddc6-4dde-8078-481b2a13c3dc')) as obrisanih_ostalo;
