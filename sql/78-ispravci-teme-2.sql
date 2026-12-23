-- KVIZONA · SQL 78: ispravci iz pregleda Teme, 2. dio (23. 12. 2026.)
-- 34 pitanja se brišu, a 33 pitanja dobivaju ispravljen sadržaj (pitanja koja ne otkrivaju odgovor, jasnija objašnjenja).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv78_prije as select count(*) as n from public.questions;

-- Ispravljena pitanja (id i novi sadržaj)
create temp table if not exists kv78_novo (id uuid primary key, d jsonb not null);
insert into kv78_novo (id, d) values
  ('45988cf8-cc01-4423-ab02-4b9e03d87397'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["koprolit", "jantar", "gastrolit"], "correct": 0, "question": "Kako se zove fosilizirani izmet?", "explanation": "Iz njega se može doznati čime se životinja hranila."}$j$::jsonb),
  ('359f14c8-fd61-42c4-bad1-601f2f3fa1cf'::uuid, $j${"type": "upis", "answers": ["mezozoik"], "question": "Kako se zove geološka era u kojoj su živjeli dinosauri?", "explanation": "Trajao je oko 186 milijuna godina."}$j$::jsonb),
  ('bb217c31-f6b7-4492-ae34-b08a80514b8b'::uuid, $j${"type": "upis", "answers": ["fosil"], "question": "Kako se zove okamenjeni ostatak ili otisak drevnog organizma?", "explanation": "Fosili mogu biti kosti, zubi, otisci stopala ili listova."}$j$::jsonb),
  ('6aaf269a-4380-436b-9287-d003879d645e'::uuid, $j${"answers": ["udar asteroida", "ledeno doba", "bolest"], "correct": 0, "question": "Što je, prema prevladavajućoj teoriji, uzrokovalo izumiranje dinosaura?", "explanation": "Udar je podigao golemu količinu prašine koja je zaklonila Sunce."}$j$::jsonb),
  ('2b663c64-eae2-44ab-a49b-e2497e46bf62'::uuid, $j${"type": "istina", "correct": true, "question": "Neki su dinosauri bili veliki poput kokoši.", "explanation": "Točno. Nisu svi dinosauri bili golemi."}$j$::jsonb),
  ('6abdd0de-f7f1-476e-98b5-673c461baa06'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["meteorit", "meteor", "meteoroid"], "correct": 0, "question": "Kako se zove komad svemirske stijene koji padne na Zemlju?", "explanation": "Dok leti svemirom, to je meteoroid, a svijetli trag u atmosferi je meteor."}$j$::jsonb),
  ('9d9189d7-b578-4dfa-9d79-1511fd4836b2'::uuid, $j${"answers": ["Sirius", "Polaris", "Vega"], "correct": 0, "question": "Koja je najsjajnija zvijezda noćnog neba?", "explanation": "Sirius je u zviježđu Veliki pas."}$j$::jsonb),
  ('56d420ba-64ec-4e03-b5f4-5e7e8da937b9'::uuid, $j${"type": "upis", "answers": ["Saturn"], "question": "Koji je planet najpoznatiji po prstenovima?", "explanation": "Kroz teleskop ih je prvi vidio Galileo Galilei 1610."}$j$::jsonb),
  ('41e2576a-4360-4993-bdd4-a5ea48f34d84'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Io", "Europa", "Kalisto"], "correct": 0, "question": "Koji Jupiterov mjesec ima najviše aktivnih vulkana?", "explanation": "Vulkane pokreće Jupiterovo plimno djelovanje."}$j$::jsonb),
  ('e5a53df1-4909-49f3-a1bd-72dbadcb8544'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Na Marsu postoji vodeni led.", "explanation": "Točno. Ima ga na polarnim kapama i ispod površine."}$j$::jsonb),
  ('7987ed96-f5cb-4344-be4d-286f07fa29b0'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["tamna energija", "tamna tvar", "crne rupe"], "correct": 0, "question": "Što se smatra odgovornim za ubrzano širenje svemira?", "explanation": "Što je točno tamna energija, još se ne zna."}$j$::jsonb),
  ('1aca3248-a183-4d27-b4ed-16fea73a16c9'::uuid, $j${"type": "upis", "answers": ["Google"], "question": "Kako se zove najkorištenija internetska tražilica?", "explanation": "Ime dolazi od riječi googol, broja s jedinicom i sto nula."}$j$::jsonb),
  ('1ef12c7c-4f0f-4edb-ab02-abc700218537'::uuid, $j${"answers": ["Apple", "Google", "Microsoft"], "correct": 0, "question": "Koja je tvrtka razvila operacijski sustav iOS?", "explanation": "Pokreće mobitele iPhone."}$j$::jsonb),
  ('83df6e7c-d608-44ae-a349-bf6f61c4ba18'::uuid, $j${"answers": ["Twitter", "Facebook", "Snapchat"], "correct": 0, "question": "Koja se društvena mreža nekad prepoznavala po plavoj ptici?", "explanation": "Plava ptica bila je zaštitni znak do 2023."}$j$::jsonb),
  ('9e29122f-f449-4592-8459-f74f38257245'::uuid, $j${"type": "upis", "answers": ["Apple"], "question": "Koja tvrtka proizvodi iPhone?", "explanation": "Ista tvrtka proizvodi i računala Mac i tablete iPad."}$j$::jsonb),
  ('001ca019-085f-4d11-903b-05845aba3d40'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Prva internetska domena .com registrirana je 1985.", "explanation": "Točno. Bila je to symbolics.com."}$j$::jsonb),
  ('a8c2c5c5-560c-4db3-aa5e-a1a4ca769dc6'::uuid, $j${"type": "spoji", "pairs": [["Apple", "Steve Jobs"], ["Microsoft", "Bill Gates"], ["Facebook", "Mark Zuckerberg"], ["Amazon", "Jeff Bezos"]], "question": "Spoji tvrtku i osnivača.", "explanation": "Microsoft je osnovan 1975., a Amazon 1994."}$j$::jsonb),
  ('6fcfb952-4ea4-4aec-a227-372e6b851cb2'::uuid, $j${"type": "upis", "answers": ["Tim Berners-Lee", "Berners-Lee"], "question": "Tko je izumio World Wide Web?", "explanation": "Izumio ga je 1989. da bi znanstvenici lakše dijelili podatke."}$j$::jsonb),
  ('06a972eb-2f0a-4942-bc60-5db93fbe632d'::uuid, $j${"answers": ["ishijadični živac", "vidni živac", "facijalni živac"], "correct": 0, "question": "Koji je najdulji živac u tijelu?", "explanation": "Proteže se od donjeg dijela leđa niz cijelu nogu."}$j$::jsonb),
  ('c4c00a31-fc97-465c-a0f7-7559fbc8e1b1'::uuid, $j${"type": "upis", "answers": ["4", "četiri"], "question": "Koliko šupljina ima ljudsko srce?", "explanation": "Srce ima dvije pretklijetke i dvije klijetke."}$j$::jsonb),
  ('9117bd28-35c9-4022-b13b-90506c96f05e'::uuid, $j${"answers": ["20", "32", "28"], "correct": 0, "question": "Koliko zuba ima mliječna denticija djeteta?", "explanation": "Prvi zubi obično niknu oko šestog mjeseca života."}$j$::jsonb),
  ('5187ae2c-1962-4523-b012-1d3152494823'::uuid, $j${"type": "upis", "answers": ["32"], "question": "Koliko zuba ima odrasli čovjek zajedno s umnjacima?", "explanation": "Umnjaci obično niču između 17. i 25. godine."}$j$::jsonb),
  ('e9352e94-cf84-48b0-95ac-2b4624870a46'::uuid, $j${"answers": ["od 140/90 mmHg", "od 110/70 mmHg", "od 120/80 mmHg"], "correct": 0, "question": "Od koje se vrijednosti krvni tlak smatra povišenim (hipertenzijom)?", "explanation": "Dijagnoza se postavlja na temelju više mjerenja."}$j$::jsonb),
  ('8c530ec2-0b48-4c35-9b27-cd70540a9442'::uuid, $j${"type": "istina", "correct": true, "question": "Srce kuca otprilike 100.000 puta na dan.", "explanation": "Točno. To je oko 70 otkucaja u minuti."}$j$::jsonb),
  ('2c0784d5-ecbc-432c-937b-ebe3876760b1'::uuid, $j${"type": "istina", "correct": false, "question": "Kost je najtvrđe tkivo u ljudskom tijelu.", "explanation": "Netočno. Najtvrđa je zubna caklina."}$j$::jsonb),
  ('d97e3b04-c246-4215-b63e-6837d2d5f52a'::uuid, $j${"type": "upis", "answers": ["joey"], "question": "Kako se na engleskom zove mladunče klokana?", "explanation": "Pri rođenju je velik poput zrna graha."}$j$::jsonb),
  ('cb6fb772-93d5-43b6-9a53-2ffbb8184eca'::uuid, $j${"type": "upis", "answers": ["janje"], "question": "Kako se zove mladunče ovce?", "explanation": "Ovca nosi mlado oko pet mjeseci."}$j$::jsonb),
  ('99cb37ad-6184-4157-819d-f7774da3ff49'::uuid, $j${"type": "upis", "answers": ["košuta"], "question": "Kako se zove ženka jelena?", "explanation": "Mladunče košute zove se tele ili jelenče, a lane je mladunče srne."}$j$::jsonb),
  ('4124382a-917d-4913-b249-7e0a9d3a55d4'::uuid, $j${"type": "upis", "answers": ["ovca"], "question": "Kako se zove ženka ovna?", "explanation": "Ovce se drže zbog mlijeka, mesa i vune."}$j$::jsonb),
  ('a3ec3c8f-12a3-47f9-8f65-06dbbb951517'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["čovječja ribica", "daždevnjak", "gatalinka"], "correct": 0, "question": "Koji slijepi vodozemac živi u podzemnim vodama Dinarida, pa i u Hrvatskoj?", "explanation": "Može živjeti i više od 100 godina."}$j$::jsonb),
  ('cc1159b4-61b5-446a-8b4c-9d14abbdfa9b'::uuid, $j${"type": "upis", "answers": ["Cres", "Cresu"], "question": "Koji je hrvatski otok najpoznatiji po bjeloglavim supovima?", "explanation": "Raspon krila doseže gotovo 2,8 m."}$j$::jsonb),
  ('70c11f6b-3ddc-42bf-b540-4932873d30bb'::uuid, $j${"answers": ["južnoj", "sjevernoj", "na obje podjednako"], "correct": 0, "question": "Na kojoj polutki u divljini žive gotovo svi pingvini?", "explanation": "Najviše ih živi na Antarktici i otocima oko nje."}$j$::jsonb),
  ('1389a349-b741-4cd7-b95f-a22fa90cda6b'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Neki pingvini žive gotovo na ekvatoru.", "explanation": "Točno. Galapagoški pingvin živi na otočju Galápagos."}$j$::jsonb)
on conflict (id) do nothing;

do $$
declare n int := (select count(*) from public.questions q join kv78_novo x on x.id = q.id);
begin
  if n = 0 then
    raise notice 'Nijedno od 33 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 33 then
    raise exception 'Nema svih 33 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- 1) Brisanje
delete from public.questions where id in ('5c0b8c5a-736f-4a20-8f82-e23cfef78468','57ab4d24-74fc-47d2-b114-f338693482ab','d6807aa6-dae2-487b-b10b-9fc75884ef62','7b799776-1eea-447e-96b6-89e943962538','4ac6c54f-9ffd-4674-9fc7-97cf92855e1e','c367b79e-e20c-4fe9-b572-64ab93359b6b','5426d196-3957-40da-bdd5-5d1e44b48fb4','4fc258a3-bf88-4bdd-b1bb-06b6c65dcd3f','3ff4068a-150c-4455-8d82-37006d7d06e8','90cc9e3c-0ac3-4092-95e5-536e73389164','111a18e3-4093-41f5-a082-4d1ff858e8f4','442e342c-a965-4a46-99eb-d71335892dd1','eb976e73-ebf8-4f9b-b6c3-e6fb9c943972','312b1c01-ff9e-4c99-99b0-c0bd49a9f5c1','35eb0894-b89f-4dd7-8ab3-01ae1e64006d','843fd38c-e751-4352-b7be-6d1ac6574354','59ce1d7a-6afa-427e-9a8d-74ba783b0a53','254196b8-88c1-4c72-bcfc-841bf0254452','3ac71f16-d479-4533-8d7d-d6e04eea4a45','8f4ce201-e786-4bf4-a1ea-19c69a1950d2','e0a505f0-b9a3-4164-a8ee-0db161da6d4d','724565c0-72ef-4f61-a73c-ca56e5b2ac9c','7eeb7a31-ae3c-4440-9c66-f3fd52f74479','91dd680b-999e-401f-a884-f2b2e6a8197d','e7d0387a-d6b6-4618-a80e-c2ec260c16b9','f790aca0-621f-49fb-bd03-5294ae9c2aa6','4ee3d82d-47fe-4ad0-a8f8-ad4e65d7c4b9','1b75e14d-bf62-4439-a9ae-26053938c7e2','ba72f745-d760-4c05-ad35-2c51e318d6b7','005e4e48-6603-403e-a4c0-abcf3fb86564','1d1cf63a-fcf0-475b-b7af-204a05dc25ac','d3eaee24-809e-423a-9e19-7d2190385339','280a0216-0a7b-4b61-ae39-858728941bc1','b2d79c9d-a88d-449c-8d34-4422edfd5fe6');

-- 2) Izmjena
update public.questions q set data = x.d
from kv78_novo x
where q.id = x.id and q.data is distinct from x.d;

-- Provjera: treba pisati 8294 | 8260 | 33 | 0 (pri ponovnom pokretanju prije = poslije = 8260).
select (select n from kv78_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions q join kv78_novo x on q.id = x.id and q.data = x.d) as izmijenjenih,
       (select count(*) from public.questions where id in ('5c0b8c5a-736f-4a20-8f82-e23cfef78468','57ab4d24-74fc-47d2-b114-f338693482ab','d6807aa6-dae2-487b-b10b-9fc75884ef62','7b799776-1eea-447e-96b6-89e943962538','4ac6c54f-9ffd-4674-9fc7-97cf92855e1e','c367b79e-e20c-4fe9-b572-64ab93359b6b','5426d196-3957-40da-bdd5-5d1e44b48fb4','4fc258a3-bf88-4bdd-b1bb-06b6c65dcd3f','3ff4068a-150c-4455-8d82-37006d7d06e8','90cc9e3c-0ac3-4092-95e5-536e73389164','111a18e3-4093-41f5-a082-4d1ff858e8f4','442e342c-a965-4a46-99eb-d71335892dd1','eb976e73-ebf8-4f9b-b6c3-e6fb9c943972','312b1c01-ff9e-4c99-99b0-c0bd49a9f5c1','35eb0894-b89f-4dd7-8ab3-01ae1e64006d','843fd38c-e751-4352-b7be-6d1ac6574354','59ce1d7a-6afa-427e-9a8d-74ba783b0a53','254196b8-88c1-4c72-bcfc-841bf0254452','3ac71f16-d479-4533-8d7d-d6e04eea4a45','8f4ce201-e786-4bf4-a1ea-19c69a1950d2','e0a505f0-b9a3-4164-a8ee-0db161da6d4d','724565c0-72ef-4f61-a73c-ca56e5b2ac9c','7eeb7a31-ae3c-4440-9c66-f3fd52f74479','91dd680b-999e-401f-a884-f2b2e6a8197d','e7d0387a-d6b6-4618-a80e-c2ec260c16b9','f790aca0-621f-49fb-bd03-5294ae9c2aa6','4ee3d82d-47fe-4ad0-a8f8-ad4e65d7c4b9','1b75e14d-bf62-4439-a9ae-26053938c7e2','ba72f745-d760-4c05-ad35-2c51e318d6b7','005e4e48-6603-403e-a4c0-abcf3fb86564','1d1cf63a-fcf0-475b-b7af-204a05dc25ac','d3eaee24-809e-423a-9e19-7d2190385339','280a0216-0a7b-4b61-ae39-858728941bc1','b2d79c9d-a88d-449c-8d34-4422edfd5fe6')) as obrisanih_ostalo;
