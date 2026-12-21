-- KVIZONA · SQL 72: ispravci iz pregleda Umjetnosti (21. 12. 2026.)
-- 11 pitanja se briše, a 14 pitanja dobiva ispravljen sadržaj (pitanja koja ne otkrivaju odgovor, jasnija objašnjenja).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv72_prije as select count(*) as n from public.questions;

do $$
declare n int := (select count(*) from public.questions where id in ('0e41096f-e606-429b-980d-c353bca106aa','91c27836-2832-4343-afa5-a1699781f40e','10693cdd-62fb-4c7b-adda-a793b0daf1a8','478f0bc0-ba51-46ae-ab54-0f3afd0e93c6','b5596c85-a54b-4632-b61b-7d209512db9b','a3525808-f21c-4e41-a36b-8fa7889ac8a5','2448e876-c1ae-4257-aa81-d40addbb256a','39e752f1-e542-449a-b699-ab9ec887f964','6696647f-9ae2-4c9d-a8d6-7134c53ec0f1','6889358f-11cd-4fac-a814-dfbc799593ec','e2ffedf2-4cef-43ff-92d5-17d21d451a9a','f1747407-be35-472b-9956-03123a0da14f','f8a08285-1be5-41d2-918d-281d2ab2ab35','92cd78f0-1dbd-4692-8e5c-03a72998eb70'));
begin
  if n = 0 then
    raise notice 'Nijedno od 14 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 14 then
    raise exception 'Nema svih 14 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- 1) Brisanje
delete from public.questions where id in ('5fe42e77-456e-4e0f-bc2c-f248da79adbc','2edbba1d-849a-42e3-96a4-2e6cfee98d2c','7a479bbb-3f7f-4e30-84a2-a59ebb1c1e26','38f65c70-a1b5-4336-bec0-ef29260728cb','26f158ed-0b7c-4c2d-9ad8-6ed17028111a','5150ff6e-0ba3-4174-a716-32169d199af4','9903d769-4c48-447a-a175-118d5caa6f99','cdb56cc3-fc8a-40e9-98c5-80868b4bcf68','98109fb1-f279-425f-8948-4a912a032728','c7a7cd58-24f9-4e88-be9c-18e617f18f8a','fc3919a2-17ef-4cab-9823-5916348045f6');

-- 2) Ispravljena pitanja
update public.questions q set data = x.d
from (values
  ('0e41096f-e606-429b-980d-c353bca106aa'::uuid, $j${"max": 10, "min": 2, "step": 0.01, "type": "procjena", "unit": "m", "answer": 5.17, "question": "Koliko je visok mramorni David iz 1504. u Firenci, bez postolja?", "explanation": "Visok je 5,17 m."}$j$::jsonb),
  ('91c27836-2832-4343-afa5-a1699781f40e'::uuid, $j${"type": "istina", "correct": true, "question": "Ep „Osman” ostao je nedovršen.", "explanation": "Točno. Nedostaju 14. i 15. pjevanje."}$j$::jsonb),
  ('10693cdd-62fb-4c7b-adda-a793b0daf1a8'::uuid, $j${"type": "tragovi", "clues": ["Rođen sam u Málagi.", "Imao sam plavo i ružičasto razdoblje.", "Naslikao sam Gospođice iz Avignona.", "Jedan sam od utemeljitelja kubizma.", "Naslikao sam Guernicu."], "label": "🧠 Teže pitanje", "answers": ["Picasso", "Pablo Picasso"], "question": "Tko sam ja?", "explanation": "Naslikao je i „Guernicu” (1937.)."}$j$::jsonb),
  ('478f0bc0-ba51-46ae-ab54-0f3afd0e93c6'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Tenebrizam", "Sfumato", "Impasto"], "correct": 0, "question": "Kako se zove Caravaggiova tehnika oštrog kontrasta svjetla i tame?", "explanation": "Caravaggio je likove izvlačio iz gotovo crne pozadine snažnim snopom svjetla."}$j$::jsonb),
  ('b5596c85-a54b-4632-b61b-7d209512db9b'::uuid, $j${"type": "upis", "answers": ["Monet", "Claude Monet"], "question": "Koji je francuski impresionist slikao lopoče u svom vrtu u Givernyju?", "explanation": "Njegova kuća i vrt u Givernyju danas su muzej."}$j$::jsonb),
  ('a3525808-f21c-4e41-a36b-8fa7889ac8a5'::uuid, $j${"type": "uljez", "label": "🧠 Teže pitanje", "answers": ["David", "Mojsije", "Posljednji sud", "Mislilac"], "correct": 3, "question": "Koje djelo nije Michelangelovo?", "explanation": "Mislilac je nastao krajem 19. stoljeća, više od tri stoljeća nakon Michelangelove smrti."}$j$::jsonb),
  ('2448e876-c1ae-4257-aa81-d40addbb256a'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Mauritshuisu u Haagu", "Rijksmuseumu", "Uffizijima"], "correct": 0, "question": "U kojem je muzeju „Djevojka s bisernom naušnicom”?", "explanation": "Slika je nastala oko 1665. u Delftu."}$j$::jsonb),
  ('39e752f1-e542-449a-b699-ab9ec887f964'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["disonanca", "konsonanca", "kadenca"], "correct": 0, "question": "Kako se zove napet, nesuzvučan spoj tonova u glazbi?", "explanation": "Disonanca stvara napetost koju uho želi razriješiti u suzvučje, konsonancu."}$j$::jsonb),
  ('6696647f-9ae2-4c9d-a8d6-7134c53ec0f1'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Vasilij Kandinski", "Rembrandt", "Claude Monet"], "correct": 0, "question": "Koji je slikar naslikao neke od prvih apstraktnih slika?", "explanation": "Kandinski je oko 1910. počeo slikati slike koje ne prikazuju ništa iz stvarnosti, nego samo boje i oblike."}$j$::jsonb),
  ('6889358f-11cd-4fac-a814-dfbc799593ec'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["montaža", "režija", "scenografija"], "correct": 0, "question": "Kako se zove spajanje snimljenih kadrova u film?", "explanation": "Redoslijedom i trajanjem kadrova montaža određuje ritam filma, pa ista snimka može djelovati napeto ili smiješno."}$j$::jsonb),
  ('e2ffedf2-4cef-43ff-92d5-17d21d451a9a'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["ironija", "hiperbola", "aliteracija"], "correct": 0, "question": "Kako se zove stilsko sredstvo kad se kaže suprotno od onoga što se misli?", "explanation": "Primjer: „Baš lijepo vrijeme!”, rečeno usred pljuska."}$j$::jsonb),
  ('f1747407-be35-472b-9956-03123a0da14f'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["negativni prostor", "perspektiva", "kontrast"], "correct": 0, "question": "Kako se zove prazan prostor oko glavnog motiva na slici?", "explanation": "Poznat je primjer Rubinove vaze, u kojoj se u praznom prostoru oko vaze vide dva lica."}$j$::jsonb),
  ('f8a08285-1be5-41d2-918d-281d2ab2ab35'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["kontrapunkt", "unisono", "solo"], "correct": 0, "question": "Kako se zove istodobno vođenje više samostalnih melodija?", "explanation": "Majstor kontrapunkta bio je Johann Sebastian Bach, osobito u fugama."}$j$::jsonb),
  ('92cd78f0-1dbd-4692-8e5c-03a72998eb70'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["katarza", "mimeza", "hibris"], "correct": 0, "question": "Kako je Aristotel nazvao pročišćenje koje gledatelj doživi uz tragediju?", "explanation": "Gledajući tuđu nesreću na pozornici, gledatelj proživi strah i sažaljenje i oslobodi ih se."}$j$::jsonb)
) as x(id, d)
where q.id = x.id and q.data is distinct from x.d;

-- Provjera: treba pisati 8387 | 8376 | 14 | 0 (pri ponovnom pokretanju prije = poslije = 8376).
select (select n from kv72_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions q join (values
  ('0e41096f-e606-429b-980d-c353bca106aa'::uuid, $j${"max": 10, "min": 2, "step": 0.01, "type": "procjena", "unit": "m", "answer": 5.17, "question": "Koliko je visok mramorni David iz 1504. u Firenci, bez postolja?", "explanation": "Visok je 5,17 m."}$j$::jsonb),
  ('91c27836-2832-4343-afa5-a1699781f40e'::uuid, $j${"type": "istina", "correct": true, "question": "Ep „Osman” ostao je nedovršen.", "explanation": "Točno. Nedostaju 14. i 15. pjevanje."}$j$::jsonb),
  ('10693cdd-62fb-4c7b-adda-a793b0daf1a8'::uuid, $j${"type": "tragovi", "clues": ["Rođen sam u Málagi.", "Imao sam plavo i ružičasto razdoblje.", "Naslikao sam Gospođice iz Avignona.", "Jedan sam od utemeljitelja kubizma.", "Naslikao sam Guernicu."], "label": "🧠 Teže pitanje", "answers": ["Picasso", "Pablo Picasso"], "question": "Tko sam ja?", "explanation": "Naslikao je i „Guernicu” (1937.)."}$j$::jsonb),
  ('478f0bc0-ba51-46ae-ab54-0f3afd0e93c6'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Tenebrizam", "Sfumato", "Impasto"], "correct": 0, "question": "Kako se zove Caravaggiova tehnika oštrog kontrasta svjetla i tame?", "explanation": "Caravaggio je likove izvlačio iz gotovo crne pozadine snažnim snopom svjetla."}$j$::jsonb),
  ('b5596c85-a54b-4632-b61b-7d209512db9b'::uuid, $j${"type": "upis", "answers": ["Monet", "Claude Monet"], "question": "Koji je francuski impresionist slikao lopoče u svom vrtu u Givernyju?", "explanation": "Njegova kuća i vrt u Givernyju danas su muzej."}$j$::jsonb),
  ('a3525808-f21c-4e41-a36b-8fa7889ac8a5'::uuid, $j${"type": "uljez", "label": "🧠 Teže pitanje", "answers": ["David", "Mojsije", "Posljednji sud", "Mislilac"], "correct": 3, "question": "Koje djelo nije Michelangelovo?", "explanation": "Mislilac je nastao krajem 19. stoljeća, više od tri stoljeća nakon Michelangelove smrti."}$j$::jsonb),
  ('2448e876-c1ae-4257-aa81-d40addbb256a'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Mauritshuisu u Haagu", "Rijksmuseumu", "Uffizijima"], "correct": 0, "question": "U kojem je muzeju „Djevojka s bisernom naušnicom”?", "explanation": "Slika je nastala oko 1665. u Delftu."}$j$::jsonb),
  ('39e752f1-e542-449a-b699-ab9ec887f964'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["disonanca", "konsonanca", "kadenca"], "correct": 0, "question": "Kako se zove napet, nesuzvučan spoj tonova u glazbi?", "explanation": "Disonanca stvara napetost koju uho želi razriješiti u suzvučje, konsonancu."}$j$::jsonb),
  ('6696647f-9ae2-4c9d-a8d6-7134c53ec0f1'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Vasilij Kandinski", "Rembrandt", "Claude Monet"], "correct": 0, "question": "Koji je slikar naslikao neke od prvih apstraktnih slika?", "explanation": "Kandinski je oko 1910. počeo slikati slike koje ne prikazuju ništa iz stvarnosti, nego samo boje i oblike."}$j$::jsonb),
  ('6889358f-11cd-4fac-a814-dfbc799593ec'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["montaža", "režija", "scenografija"], "correct": 0, "question": "Kako se zove spajanje snimljenih kadrova u film?", "explanation": "Redoslijedom i trajanjem kadrova montaža određuje ritam filma, pa ista snimka može djelovati napeto ili smiješno."}$j$::jsonb),
  ('e2ffedf2-4cef-43ff-92d5-17d21d451a9a'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["ironija", "hiperbola", "aliteracija"], "correct": 0, "question": "Kako se zove stilsko sredstvo kad se kaže suprotno od onoga što se misli?", "explanation": "Primjer: „Baš lijepo vrijeme!”, rečeno usred pljuska."}$j$::jsonb),
  ('f1747407-be35-472b-9956-03123a0da14f'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["negativni prostor", "perspektiva", "kontrast"], "correct": 0, "question": "Kako se zove prazan prostor oko glavnog motiva na slici?", "explanation": "Poznat je primjer Rubinove vaze, u kojoj se u praznom prostoru oko vaze vide dva lica."}$j$::jsonb),
  ('f8a08285-1be5-41d2-918d-281d2ab2ab35'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["kontrapunkt", "unisono", "solo"], "correct": 0, "question": "Kako se zove istodobno vođenje više samostalnih melodija?", "explanation": "Majstor kontrapunkta bio je Johann Sebastian Bach, osobito u fugama."}$j$::jsonb),
  ('92cd78f0-1dbd-4692-8e5c-03a72998eb70'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["katarza", "mimeza", "hibris"], "correct": 0, "question": "Kako je Aristotel nazvao pročišćenje koje gledatelj doživi uz tragediju?", "explanation": "Gledajući tuđu nesreću na pozornici, gledatelj proživi strah i sažaljenje i oslobodi ih se."}$j$::jsonb)
) as x(id, d) on q.id = x.id and q.data = x.d) as izmijenjenih,
       (select count(*) from public.questions where id in ('5fe42e77-456e-4e0f-bc2c-f248da79adbc','2edbba1d-849a-42e3-96a4-2e6cfee98d2c','7a479bbb-3f7f-4e30-84a2-a59ebb1c1e26','38f65c70-a1b5-4336-bec0-ef29260728cb','26f158ed-0b7c-4c2d-9ad8-6ed17028111a','5150ff6e-0ba3-4174-a716-32169d199af4','9903d769-4c48-447a-a175-118d5caa6f99','cdb56cc3-fc8a-40e9-98c5-80868b4bcf68','98109fb1-f279-425f-8948-4a912a032728','c7a7cd58-24f9-4e88-be9c-18e617f18f8a','fc3919a2-17ef-4cab-9823-5916348045f6')) as obrisanih_ostalo;
