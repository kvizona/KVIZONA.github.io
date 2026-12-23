-- KVIZONA · SQL 79: ispravci iz pregleda Teme, 3. dio (23. 12. 2026.)
-- 11 pitanja se briše, a 41 pitanje dobiva ispravljen sadržaj (pitanja koja ne otkrivaju odgovor, jasnija objašnjenja).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv79_prije as select count(*) as n from public.questions;

-- Ispravljena pitanja (id i novi sadržaj)
create temp table if not exists kv79_novo (id uuid primary key, d jsonb not null);
insert into kv79_novo (id, d) values
  ('378c3d8a-c281-47e8-9187-2e023a174cde'::uuid, $j${"answers": ["vraća dio ispušnih plinova u usis radi smanjenja dušikovih oksida", "povećava tlak turbopunjača radi veće snage motora", "ispušta paru iz hladnjaka radi nižeg tlaka u sustavu"], "correct": 0, "question": "Čemu služi EGR ventil?", "explanation": "Niža temperatura izgaranja znači manje NOx-a."}$j$::jsonb),
  ('175ac5d1-3030-434e-9c5c-8c0b8d92aed8'::uuid, $j${"type": "istina", "correct": false, "question": "Većina električnih automobila ima mjenjač s više stupnjeva prijenosa.", "explanation": "Netočno. Elektromotor daje pun moment od nule okretaja, pa je dovoljan jedan stupanj. Iznimke su npr. Porsche Taycan i Audi e-tron GT."}$j$::jsonb),
  ('7d511521-bf89-4a13-89a5-a47b9afa98ef'::uuid, $j${"type": "upis", "answers": ["Nordschleife"], "question": "Kako se zove stara, duga petlja staze Nürburgring?", "explanation": "Jackie Stewart nazvao ju je Zelenim paklom."}$j$::jsonb),
  ('efadbf6e-7e60-4a2b-90b7-4148d3648194'::uuid, $j${"answers": ["peta-prst (heel-and-toe)", "lijevom nogom kočenje", "skandinavski zaokret"], "correct": 0, "question": "Kako se zove tehnika kojom vozač istodobno koči i dodaje gas radi usklađivanja okretaja?", "explanation": "Tako se izbjegava trzaj pri spuštanju u niži stupanj."}$j$::jsonb),
  ('c4864285-a827-4378-89dd-c28cd0711de9'::uuid, $j${"answers": ["omogućuje da se kotači iste osovine u zavoju okreću različitom brzinom", "mijenja prijenosni omjer ovisno o brzini vožnje i opterećenju", "spaja motor i mjenjač te ublažava trzaje pri promjeni brzine"], "correct": 0, "question": "Koja je zadaća diferencijala?", "explanation": "Vanjski kotač u zavoju prelazi dulji put."}$j$::jsonb),
  ('3e1ba6a0-43bc-4903-a8ac-1ff48ed5383f'::uuid, $j${"max": 500, "min": 300, "step": 1, "type": "procjena", "unit": "km/h", "answer": 407, "question": "Kolika je bila najveća brzina Bugattija Veyrona 16.4 prema tvorničkim podacima (km/h)?", "explanation": "Rekord je postavljen 2005. na stazi Ehra-Lessien."}$j$::jsonb),
  ('f53d8b2b-abc2-4ffb-853f-604de1ee9290'::uuid, $j${"max": 30, "min": 10, "step": 0.1, "type": "procjena", "unit": "km", "answer": 20.8, "question": "Koliko je otprilike kilometara duga stara petlja Nürburgringa?", "explanation": "Petlja ima desetke zavoja i velike visinske razlike."}$j$::jsonb),
  ('e47291d1-c037-4429-b587-0651241380eb'::uuid, $j${"answers": ["zajednička visokotlačna cijev za ubrizgavanje goriva", "vrsta ovjesa s dva poprečna ramena po kotaču", "sustav za podmazivanje s odvojenim spremnikom ulja"], "correct": 0, "question": "Što je „common rail”?", "explanation": "Svi brizgaljci dobivaju gorivo iz iste cijevi pod vrlo visokim tlakom."}$j$::jsonb),
  ('abf03d7e-d66a-4131-9ec8-776ee7b2e0e6'::uuid, $j${"answers": ["auto u zavoju ide šire jer prednji kotači gube prianjanje", "stražnji dio auta izlazi iz zavoja jer gubi prianjanje", "auto se u zavoju previše naginje prema van"], "correct": 0, "question": "Što je podupravljanje?", "explanation": "Tipično je za automobile s prednjim pogonom."}$j$::jsonb),
  ('02cb3d0d-8e00-4be6-9f44-5cad1662cef0'::uuid, $j${"answers": ["stražnji kotači gube prianjanje i stražnji dio izlazi iz zavoja", "prednji kotači gube prianjanje i auto u zavoju ide šire", "auto kasni s reakcijom na zakretanje upravljača"], "correct": 0, "question": "Što je preupravljanje?", "explanation": "Driftanje je namjerno preupravljanje."}$j$::jsonb),
  ('10ce97b2-545e-4f99-a1a2-37e7e58ba458'::uuid, $j${"answers": ["pretvaranje kinetičke energije u električnu pri usporavanju", "kočenje motorom u nižem stupnju prijenosa na nizbrdici", "automatsko kočenje pred preprekom uz pomoć radara"], "correct": 0, "question": "Što je regenerativno kočenje?", "explanation": "Elektromotor tada radi kao generator."}$j$::jsonb),
  ('e84bec1a-8de0-4395-8828-41a5bc534b42'::uuid, $j${"answers": ["zvjezdani skup Plejade", "japansku zastavu", "šest planina"], "correct": 0, "question": "Što prikazuje Subaruov znak?", "explanation": "Subaru je japanski naziv za Plejade."}$j$::jsonb),
  ('24ba8615-25b7-4e23-9aef-0d74db1d9a3d'::uuid, $j${"answers": ["ograničava razliku u okretanju kotača i šalje više momenta kotaču s boljim prianjanjem", "blokira sva četiri kotača pri naglom kočenju da skrati zaustavni put", "isključuje pogon na stražnje kotače pri stalnoj brzini radi uštede"], "correct": 0, "question": "Što radi samoblokirajući diferencijal?", "explanation": "Koristan je na skliskoj podlozi i na stazi."}$j$::jsonb),
  ('5e8143c9-2ecf-472c-ac6c-29f2195bf772'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["prednji dijelovi kotača usmjereni su malo prema unutra", "kotači su pri vrhu nagnuti prema van više nego pri dnu", "kotači su pomaknuti malo unatrag u odnosu na osovinu"], "correct": 0, "question": "Što znači da su kotači postavljeni „toe-in”?", "explanation": "To pridonosi stabilnosti pri pravocrtnoj vožnji."}$j$::jsonb),
  ('95afd5c7-235b-4974-8d96-903cb7e733ec'::uuid, $j${"type": "upis", "answers": ["Giacomo Agostini", "Agostini"], "question": "Tko ima najviše naslova svjetskog prvaka u motociklizmu, u svim klasama zajedno?", "explanation": "Osvojio ih je 15. U najjačoj klasi ima ih osam, kao i Marc Márquez."}$j$::jsonb),
  ('4ed9b047-ac94-4dde-b2bb-fbffd9509d64'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Flamingi jedu s glavom okrenutom naopako.", "explanation": "Točno. Kljunom filtriraju vodu dok im je glava naglavce."}$j$::jsonb),
  ('0222fb28-92a8-4524-8e1d-bf8031640778'::uuid, $j${"max": 300, "min": 50, "step": 1, "type": "procjena", "unit": "", "answer": 128, "question": "Koliko je gradova bilo u Hrvatskoj prema popisu 2021.?", "explanation": "Uz 128 gradova Hrvatska ima i 428 općina."}$j$::jsonb),
  ('3d7eac9b-b16b-4568-9185-888a39edf3d0'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Lijenivci se kreću toliko sporo da im u krznu rastu alge.", "explanation": "Točno. Zato im krzno često ima zelenkastu boju."}$j$::jsonb),
  ('c00259cf-8593-492e-813a-2270eda3f381'::uuid, $j${"type": "istina", "correct": false, "question": "Mačka u svakom uhu ima samo tri mišića.", "explanation": "Netočno. Ima ih tridesetak, pa uši može okretati gotovo neovisno."}$j$::jsonb),
  ('b0998b25-2039-46ed-b818-68739d1dcedf'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": false, "question": "Metal galij tali se tek na oko 300 °C.", "explanation": "Netočno. Tali se na oko 30 °C, pa se može rastopiti i na dlanu."}$j$::jsonb),
  ('31338177-8ba3-4de3-ba30-750a7d6fbd1e'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Pčele mogu naučiti prepoznavati ljudska lica.", "explanation": "Točno. To su pokazali pokusi s medonosnim pčelama."}$j$::jsonb),
  ('1eb0fd46-eb7f-4e4e-80e0-e65c409dcd24'::uuid, $j${"max": 60, "min": 30, "step": 0.1, "type": "procjena", "unit": "godina", "answer": 44.3, "question": "Prema popisu iz 2021., kolika je prosječna starost stanovnika Hrvatske?", "explanation": "Godine 2001. prosjek je bio 39,3 godine."}$j$::jsonb),
  ('57428c13-03e0-408b-a6ee-f1a2d4310377'::uuid, $j${"type": "istina", "correct": false, "question": "Slon može skočiti uvis s mjesta.", "explanation": "Netočno. Odrasli slonovi ne mogu odvojiti sve četiri noge od tla."}$j$::jsonb),
  ('dbdc2beb-531c-451a-8d75-2eb1736083e9'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": false, "question": "Sveti Nikola bio je biskup u Rimu.", "explanation": "Netočno. Bio je biskup u Miri, u današnjoj Turskoj, u 4. stoljeću."}$j$::jsonb),
  ('e4292ded-f198-4f51-9864-4d53f7bd146c'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": false, "question": "U Japanu su prodajni automati rijetkost.", "explanation": "Netočno. Ondje je otprilike jedan prodajni automat na tridesetak stanovnika."}$j$::jsonb),
  ('db959470-7e33-42a6-b23e-0952086afc7f'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Većina Islanđana nema obiteljsko prezime, nego ime po ocu ili majci.", "explanation": "Točno. Npr. Jónsson (Jónov sin) ili Jónsdóttir (Jónova kći)."}$j$::jsonb),
  ('499a9ea7-d7e4-4a59-a58d-06c54554d4bb'::uuid, $j${"type": "istina", "correct": true, "question": "Mario je u prvoj igri nosio ime Jumpman.", "explanation": "Točno. Ime Mario dobio je poslije, po Mariju Segaleu, vlasniku Nintendova skladišta."}$j$::jsonb),
  ('96613f3c-9fd2-45f6-8a24-6b387a4ede6f'::uuid, $j${"type": "istina", "correct": true, "question": "Pac-Manov oblik inspirirala je pizza bez jedne kriške.", "explanation": "Točno. Tako je govorio tvorac igre Toru Iwatani."}$j$::jsonb),
  ('8caf96ee-29e2-49c1-8f4e-3be47f6b4402'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": false, "question": "Tetris je nastao u Japanu.", "explanation": "Netočno. Nastao je 1984. u Sovjetskom Savezu."}$j$::jsonb),
  ('1c58eca0-6c94-4eb0-a2ed-d57d78264778'::uuid, $j${"answers": ["The Legend of Zelda", "Final Fantasy", "Dark Souls"], "correct": 0, "question": "U kojoj igri igrač istražuje kraljevstvo Hyrule?", "explanation": "Prva igra serijala izašla je 1986."}$j$::jsonb),
  ('ca39b446-9de7-4336-af2c-078aeae76a3e'::uuid, $j${"answers": ["Donkey Kong", "Super Mario Bros.", "Mario Kart"], "correct": 0, "question": "U kojoj se igri Mario prvi put pojavio 1981.?", "explanation": "Morao je spasiti djevojku po imenu Pauline."}$j$::jsonb),
  ('7ff6b01d-c6c7-4cbb-b86d-6dc2e048fcc7'::uuid, $j${"type": "upis", "answers": ["spužva"], "question": "Što je puno rupa, a ipak drži vodu?", "explanation": "Spužva je puna rupica, a upravo u njima zadržava vodu."}$j$::jsonb),
  ('63d2ef63-de58-4316-a46a-a65ce11dd831'::uuid, $j${"answers": ["upališ jedan prekidač na nekoliko minuta, ugasiš ga, upališ drugi i siđeš opipati žarulje", "upališ sva tri prekidača, siđeš i prebrojiš koliko žarulja svijetli", "nije moguće jer su žarulje tri, a u podrum smiješ sići samo jednom"], "correct": 0, "question": "U podrumu su tri žarulje, a gore tri prekidača. U podrum smiješ sići samo jednom. Kako ćeš znati koji prekidač pali koju žarulju?", "explanation": "Upaljena je od drugog prekidača, topla ugašena od prvog, a hladna od trećeg."}$j$::jsonb),
  ('82d1d4be-337e-47ea-b514-aa0de84386b3'::uuid, $j${"type": "upis", "answers": ["burza"], "question": "Kako se zove mjesto na kojem se trguje dionicama?", "explanation": "Riječ se povezuje s obitelji Van der Beurze iz Brugesa."}$j$::jsonb),
  ('fca179e0-b96f-44a3-856c-dc7ddb84ce60'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["nevidljiva ruka", "zlatna sredina", "slobodni pad"], "correct": 0, "question": "Kako se zove Smithova slika tržišta koje se samo uravnotežuje?", "explanation": "Prema toj ideji cijene same usklađuju ponudu i potražnju."}$j$::jsonb),
  ('3095717b-b6de-4267-91a0-5663629c3bea'::uuid, $j${"answers": ["200 €", "500 €", "100 €"], "correct": 0, "question": "Koja je najveća euronovčanica koja se još izdaje?", "explanation": "Žute je boje."}$j$::jsonb),
  ('83dc6e13-37e4-455b-a567-da57cf627f4e'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Bogatstvo naroda", "Kapital", "Opća teorija"], "correct": 0, "question": "Koju je knjigu 1776. napisao Adam Smith?", "explanation": "Smith je bio škotski filozof i ekonomist."}$j$::jsonb),
  ('b5837ae3-4786-4a57-b800-9cb4ff2060ea'::uuid, $j${"answers": ["Wall Street", "Fifth Avenue", "Broadway"], "correct": 0, "question": "U kojoj je ulici njujorška burza?", "explanation": "Ime ulice dolazi od zida koji su nizozemski doseljenici podigli u 17. stoljeću."}$j$::jsonb),
  ('e9d2f5a0-94f5-4cab-92d8-f68265e38826'::uuid, $j${"type": "istina", "correct": true, "question": "Novčanica od 500 € i dalje je zakonsko sredstvo plaćanja.", "explanation": "Točno. Više se ne izdaje, ali i dalje vrijedi."}$j$::jsonb),
  ('0509e9f6-e6ad-48b9-bfd3-1f2d9d34386a'::uuid, $j${"answers": ["digitalna valuta zaštićena kriptografijom", "kovanica od plemenitog metala", "virtualna kreditna kartica"], "correct": 0, "question": "Što je kriptovaluta?", "explanation": "Transakcije se bilježe u zajedničkoj digitalnoj knjizi."}$j$::jsonb),
  ('80a98a34-cc03-4a14-948a-5a5ededea866'::uuid, $j${"answers": ["dulji pad gospodarske aktivnosti", "nagli rast cijena dionica", "razdoblje bez poreza"], "correct": 0, "question": "Što je recesija?", "explanation": "Dulja i dublja recesija zove se depresija."}$j$::jsonb)
on conflict (id) do nothing;

do $$
declare n int := (select count(*) from public.questions q join kv79_novo x on x.id = q.id);
begin
  if n = 0 then
    raise notice 'Nijedno od 41 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 41 then
    raise exception 'Nema svih 41 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- 1) Brisanje
delete from public.questions where id in ('a61b6871-6bd4-4d64-a93f-e08e289956a8','314cf5e6-d879-4e58-9a49-4dffee7086f2','24c65e7e-df96-44bc-a6e4-589818b6abd0','f6f57eb6-3020-42bd-9210-e6c6e2437ab7','e76f9e7e-ea8e-4510-8c0b-45e0ed399854','4848e47f-0c20-4b4c-8227-dc4ffc9c1fad','31a217bd-2de1-4684-b470-b3cd9af64c6c','b1a863f2-b0f0-4eb3-8d15-178c932b51b8','fac668de-ee41-454d-8ab8-74707db3aedd','25cdd646-cb45-4c0b-96a8-850a7e90f3dd','bc5dae4c-c56a-4b33-8d35-1c8fe085ac04');

-- 2) Izmjena
update public.questions q set data = x.d
from kv79_novo x
where q.id = x.id and q.data is distinct from x.d;

-- Provjera: treba pisati 8260 | 8249 | 41 | 0 (pri ponovnom pokretanju prije = poslije = 8249).
select (select n from kv79_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions q join kv79_novo x on q.id = x.id and q.data = x.d) as izmijenjenih,
       (select count(*) from public.questions where id in ('a61b6871-6bd4-4d64-a93f-e08e289956a8','314cf5e6-d879-4e58-9a49-4dffee7086f2','24c65e7e-df96-44bc-a6e4-589818b6abd0','f6f57eb6-3020-42bd-9210-e6c6e2437ab7','e76f9e7e-ea8e-4510-8c0b-45e0ed399854','4848e47f-0c20-4b4c-8227-dc4ffc9c1fad','31a217bd-2de1-4684-b470-b3cd9af64c6c','b1a863f2-b0f0-4eb3-8d15-178c932b51b8','fac668de-ee41-454d-8ab8-74707db3aedd','25cdd646-cb45-4c0b-96a8-850a7e90f3dd','bc5dae4c-c56a-4b33-8d35-1c8fe085ac04')) as obrisanih_ostalo;
