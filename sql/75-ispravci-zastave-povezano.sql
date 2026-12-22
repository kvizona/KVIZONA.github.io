-- KVIZONA · SQL 75: ispravci iz pregleda Zastava i kategorije Sve je povezano (22. 12. 2026.)
-- 25 pitanja dobiva ispravljen sadržaj (pitanja koja ne otkrivaju odgovor, jasnija objašnjenja).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv75_prije as select count(*) as n from public.questions;

-- Ispravljena pitanja (id i novi sadržaj)
create temp table if not exists kv75_novo (id uuid primary key, d jsonb not null);
insert into kv75_novo (id, d) values
  ('3e4341c4-a887-4bf1-8258-9540cbe62bda'::uuid, $j${"img": "mc", "type": "zastava", "answers": ["Monako", "Austrija", "Poljska"], "correct": 0, "question": "Čija je ovo zastava?", "explanation": "Glavni grad: Monako."}$j$::jsonb),
  ('a9a4fceb-69b4-4523-9ac1-95748d63fa52'::uuid, $j${"img": "id", "type": "zastava", "answers": ["Indonezija", "Poljska", "Singapur"], "correct": 0, "question": "Čija je ovo zastava?", "explanation": "Glavni grad: Jakarta."}$j$::jsonb),
  ('6f8a6153-f183-47b9-9047-c936ae0a596c'::uuid, $j${"img": "gq", "type": "zastava", "label": "🧠 Teže pitanje", "answers": ["Ekvatorska Gvineja", "Zelenortska Republika", "Južni Sudan"], "correct": 0, "question": "Čija je ovo zastava?", "explanation": "Glavni grad: Ciudad de la Paz (do 2026. Malabo)."}$j$::jsonb),
  ('6ae74d7f-fbc2-4607-b904-0a9013eb2d76'::uuid, $j${"cols": [{"clues": ["mač", "katana", "ratnik", "Kurosawa"], "answers": ["samuraj"]}, {"clues": ["riža", "nori", "wasabi", "sirova riba"], "answers": ["sushi", "suši"]}, {"clues": ["planina", "vulkan", "sveti vrh", "Honshu"], "answers": ["Fuji", "Fudži"]}, {"clues": ["bijela podloga", "Hinomaru", "sunce", "sredina"], "answers": ["crveni krug", "krug"]}], "type": "asocijacija", "answers": ["Japan"], "question": "Riješi asocijaciju", "explanation": "Samuraj, sushi, Fuji i crveni krug vode do rješenja: Japan."}$j$::jsonb),
  ('55e9776e-d027-4643-9acd-ed87cddd02df'::uuid, $j${"type": "spoji", "label": "🧠 Teže pitanje", "pairs": [["magnet", "Magnezija"], ["jeans", "Genova"], ["bajuneta", "Bayonne"], ["dolar", "Joachimsthal"]], "question": "Spoji riječ i mjesto po kojem je nazvana.", "explanation": "Dolar dolazi od tolira, srebrnjaka iz češkog Joachimsthala; jeans od francuskog naziva za Genovu."}$j$::jsonb),
  ('fd30f17d-2aae-4852-a645-5237520bb898'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Sirijus", "Polarnica", "Vega"], "correct": 0, "question": "Koja je zvijezda svojim izlaskom starim Egipćanima najavljivala poplavu Nila?", "explanation": "Prvi jutarnji izlazak Sirijusa nakon razdoblja nevidljivosti padao je oko početka poplave, pa su Egipćani po njemu određivali i početak godine."}$j$::jsonb),
  ('12029b6d-8147-4776-992c-2ef9a2d89943'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["čičak-traka", "patentni zatvarač", "ljepljiva traka"], "correct": 0, "question": "Koji je izum nastao promatranjem kukica na biljci koja se zapetljala u pseću dlaku?", "explanation": "Švicarski inženjer George de Mestral 1941. pod mikroskopom je vidio sitne kukice na čičku zapetom za psa i po njima smislio čičak-traku."}$j$::jsonb),
  ('6d1844fc-72df-494a-9148-066cfb0cecbe'::uuid, $j${"type": "uljez", "label": "🧠 Teže pitanje", "answers": ["uran", "neptunij", "plutonij", "titan"], "correct": 3, "question": "Koji kemijski element nije nazvan po planetu ili patuljastom planetu?", "explanation": "Titan je nazvan po Titanima iz grčke mitologije."}$j$::jsonb),
  ('52c81620-d494-4e77-b9c5-638964710c0c'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["lecitin", "kazein", "gluten"], "correct": 0, "question": "Koja tvar iz žumanjka u majonezi povezuje ulje i vodu?", "explanation": "Lecitin je emulgator: sprječava da se ulje i voda razdvoje."}$j$::jsonb),
  ('65761c46-fd19-4fe1-9038-1f1de876ba06'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["ultramarin", "indigo", "kobaltno plavo"], "correct": 0, "question": "Koji je plavi pigment u srednjem vijeku bio skuplji od zlata?", "explanation": "Ultramarin se dobivao mljevenjem poludragog kamena lapis lazulija iz Afganistana, pa su ga slikari čuvali za ogrtač Bogorodice. Kobaltno plavo izumljeno je tek 1802."}$j$::jsonb),
  ('2b3d9cd4-1929-472d-bfd9-6a02119c51df'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Fibonaccijev niz", "niz prostih brojeva", "niz kvadrata"], "correct": 0, "question": "Koji se niz brojeva krije u rasporedu sjemenki u cvjetu suncokreta?", "explanation": "Broj spirala sjemenki obično je uzastopan Fibonaccijev broj, npr. 34 i 55. Takav raspored omogućuje najgušće pakiranje sjemenki."}$j$::jsonb),
  ('3af1912b-0e94-4ffa-9cda-10b40c7fd0e6'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["incidencija", "prevalencija", "mortalitet"], "correct": 0, "question": "Kako se zove broj novih slučajeva bolesti u nekom razdoblju?", "explanation": "Incidencija broji nove slučajeve, a prevalencija sve koji u tom trenutku postoje."}$j$::jsonb),
  ('96303294-ca9f-4dda-bc3b-dc0d3310b7e7'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["utilitarizam", "deontologija", "stoicizam"], "correct": 0, "question": "Koji pravac u etici prosuđuje postupke prema njihovim posljedicama?", "explanation": "Utilitarizam gleda ukupnu dobrobit, a deontologija moralna pravila i dužnosti."}$j$::jsonb),
  ('6ba2e29c-bb21-4869-9ccc-2c22431328b5'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["trofička kaskada", "sukcesija", "simbioza"], "correct": 0, "question": "Kako se zove lanac posljedica kad nestanak grabežljivaca promijeni i brojnost biljaka ili algi?", "explanation": "Primjer: kad nestane morskih vidri, ježinci se namnože i popasu podmorske šume algi."}$j$::jsonb),
  ('d4de7929-ed65-4f42-adde-7d2f4f0289d4'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["mijenja kemiju i život tla", "stvara kiselu kišu", "mijenja klimu područja"], "correct": 0, "question": "Kako invazivna biljka može naštetiti domaćim biljkama i ispod zemlje?", "explanation": "Otpalo lišće i izlučevine korijena mijenjaju mikroorganizme i kemijska svojstva tla."}$j$::jsonb),
  ('d7332211-335f-45ad-b46b-27ffbd2ee07f'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Karl Popper", "John Locke", "Voltaire"], "correct": 0, "question": "Koji je filozof formulirao paradoks tolerancije?", "explanation": "Popper je upozorio da društvo koje tolerira sve, pa i netolerantne, na kraju može izgubiti toleranciju."}$j$::jsonb),
  ('3939acc1-bd15-4662-bd57-841777ad3817'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["Sokrat", "Aristotel", "Demokrit"], "correct": 0, "question": "Koji je filozof istinu tražio postavljajući pitanja sugovornicima na atenskom trgu?", "explanation": "Takav se način razgovora i danas zove sokratovska metoda."}$j$::jsonb),
  ('e8f999ba-2cfe-4e8c-a9ad-799b48c569c1'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["ljudi ga izdišu", "ispušta ga namještaj", "stvaraju ga žarulje"], "correct": 0, "question": "Zašto u zatvorenoj učionici punoj ljudi raste razina CO₂?", "explanation": "U izdahnutom zraku ima oko 4 % CO₂, stotinjak puta više nego u svježem zraku."}$j$::jsonb),
  ('0a1dc2cd-2f1e-42c3-8c5c-42e68e9e30f6'::uuid, $j${"label": "🧠 Teže pitanje", "answers": ["udvostruči se", "utrostruči se", "poveća se za 10 %"], "correct": 0, "question": "Što se dogodi s frekvencijom tona kad ga podignemo za jednu oktavu?", "explanation": "Zato dva tona u razmaku oktave zvuče kao ista nota."}$j$::jsonb),
  ('578b6b72-de60-4393-bbfb-fdc604cc0427'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": false, "question": "Električna jegulja biološki je jegulja.", "explanation": "Netočno. Srodnija je somovima i šaranima nego pravim jeguljama."}$j$::jsonb),
  ('7e90efa6-b167-4337-a581-f893b9e0b226'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Engleski naziv za subotu, Saturday, nazvan je po Saturnu.", "explanation": "Točno. Rimljani su dane posvećivali nebeskim tijelima; Sunday je dan Sunca, a Monday dan Mjeseca."}$j$::jsonb),
  ('c003b7ad-749a-4a92-afe9-163e140d4119'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Imena nota do, re, mi potječu od slogova srednjovjekovne latinske himne.", "explanation": "Točno. Guido iz Arezza u 11. stoljeću uzeo je početne slogove stihova himne Ut queant laxis; ut je poslije zamijenjen s do."}$j$::jsonb),
  ('119e3192-f8e8-4dde-9203-f98c094e736c'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Kilogram je do 2019. bio određen stvarnim metalnim valjkom koji se čuva kraj Pariza.", "explanation": "Točno. Od 2019. kilogram je određen Planckovom konstantom."}$j$::jsonb),
  ('2cb34d70-6c52-4767-bb97-0a6b41138c01'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Mjesec se svake godine udaljava od Zemlje za nekoliko centimetara.", "explanation": "Točno. Oko 3,8 cm godišnje, što su izmjerili laserom koji se odbija od zrcala koja su ostavili astronauti."}$j$::jsonb),
  ('588b012b-8793-4804-ad72-04bb9905ac76'::uuid, $j${"type": "istina", "label": "🧠 Teže pitanje", "correct": true, "question": "Riječ alkohol dolazi iz arapskog i izvorno je označavala fini prah za šminkanje očiju.", "explanation": "Točno. Al-kuḥl je bio prah antimona. Alkemičari su riječ prenijeli na pročišćenu bit tvari."}$j$::jsonb)
on conflict (id) do nothing;

do $$
declare n int := (select count(*) from public.questions q join kv75_novo x on x.id = q.id);
begin
  if n = 0 then
    raise notice 'Nijedno od 25 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 25 then
    raise exception 'Nema svih 25 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- Izmjena
update public.questions q set data = x.d
from kv75_novo x
where q.id = x.id and q.data is distinct from x.d;

-- Provjera: treba pisati 8318 | 8318 | 25.
select (select n from kv75_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions q join kv75_novo x on q.id = x.id and q.data = x.d) as izmijenjenih;
