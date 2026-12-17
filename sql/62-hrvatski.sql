-- KVIZONA · SQL 62: Hrvatski jezik – razvrstavanje 8 pitanja i serija 1 (59 novih pitanja za 3.–8. razred) (17. 12. 2026.)
-- Razvrstavanje: briše se 1 duplikat (3.–4. r. „suprotno od brzo”, isto je već u 1.–2. r.), 5 prelakih pitanja iz 3.–4. r. seli se u 1.–2. r.,
-- a 2 pitanja u 1.–2. r. dobivaju težinu 1 umjesto 2. Pitanja se traže po kategoriji i cijelom sadržaju.
-- Nova pitanja (frazemi, pravopis, lektira, podrijetlo riječi, gramatika): 3.–4. r. 19, 5.–6. r. 20, 7.–8. r. 20.
-- Izostavljeno pitanje o velikom početnom slovu (odgovori se razlikuju samo velikim i malim slovima).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

delete from public.questions q
where q.category = 's34' and q.data = $j${"tez": 1, "subj": "hrv", "answers": ["Sporo", "Glasno", "Visoko"], "correct": 0, "question": "Što je suprotno od „brzo“?", "explanation": "Puž ide sporo."}$j$::jsonb;

update public.questions q
set category = 's12'
from (values
  ($j${"tez": 1, "subj": "hrv", "answers": ["nizak", "širok", "dug"], "correct": 0, "question": "Što je suprotno od „visok”?", "explanation": "Riječi suprotnog značenja zovu se suprotnice."}$j$::jsonb),
  ($j${"tez": 1, "subj": "hrv", "answers": ["velikim", "malim", "bilo kojim"], "correct": 0, "question": "Kojim slovom pišemo prvu riječ u rečenici?", "explanation": "Svaka rečenica počinje velikim početnim slovom."}$j$::jsonb),
  ($j${"tez": 1, "subj": "hrv", "type": "istina", "correct": true, "question": "Imena gradova pišemo velikim početnim slovom.", "explanation": "Zagreb, Split i Osijek pišu se velikim slovom jer su imena naselja."}$j$::jsonb),
  ($j${"tez": 1, "subj": "hrv", "answers": ["pjesnik", "glumac", "ilustrator"], "correct": 0, "question": "Kako zovemo nekoga tko piše pjesme?", "explanation": "Pjesnik piše pjesme, a pisac priče i romane."}$j$::jsonb),
  ($j${"tez": 1, "subj": "hrv", "answers": ["naslov", "kiticu", "stih"], "correct": 0, "question": "Što pišemo na vrhu pjesme ili priče?", "explanation": "Naslov nam kaže o čemu je pjesma ili priča."}$j$::jsonb)
) as v(d)
where q.category = 's34' and q.data = v.d;

update public.questions q
set data = jsonb_set(q.data, '{tez}', '1')
from (values
  ($j${"tez": 2, "subj": "hrv", "type": "upis", "answers": ["5", "pet"], "question": "Koliko slova ima riječ ŠKOLA?", "explanation": "Š-K-O-L-A: pet slova."}$j$::jsonb),
  ($j${"tez": 2, "subj": "hrv", "answers": ["zatvoreno", "prazno", "tiho"], "correct": 0, "question": "Što je suprotno od riječi „otvoreno”?", "explanation": "Vrata mogu biti otvorena ili zatvorena."}$j$::jsonb)
) as v(d)
where q.category = 's12' and q.data = v.d;

insert into public.questions (category, status, data, source)
select x.c, 'approved', x.d, 'hrv-62'
from (values
  ('s34', $j${"subj": "hrv", "tez": 2, "answers": ["biti zaljubljen ili uzbuđen", "biti gladan", "imati bolove u trbuhu"], "correct": 0, "question": "Što znači frazem „imati leptiriće u trbuhu”?", "explanation": "Frazem je izraz čije se značenje ne može pogoditi iz pojedinih riječi: nitko zapravo nema leptire u trbuhu."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "answers": ["biti jako sretan", "živjeti na zadnjem katu", "biti jako umoran"], "correct": 0, "question": "Što znači frazem „biti na sedmom nebu”?", "explanation": "Tko je na sedmom nebu, presretan je."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "answers": ["potajno se ne slagati ili ne misliti iskreno", "štedjeti novac", "biti praznovjeran"], "correct": 0, "question": "Što znači frazem „držati figu u džepu”?", "explanation": "Takva osoba glasno kaže jedno, a potajno misli drugo."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "uljez", "answers": ["vrijeme", "cvijet", "mljeko", "lijepo"], "correct": 2, "question": "Koja riječ nije napisana ispravno?", "explanation": "Pravilno je „mlijeko”, s dugim ije."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "answers": ["noćas", "nočas", "noćaš"], "correct": 0, "question": "Koja je riječ ispravno napisana?", "explanation": "Noćas dolazi od riječi noć, pa se piše s ć."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "istina", "correct": true, "question": "Riječ „doći” piše se sa slovom ć.", "explanation": "Glagoli na -ći pišu se s ć: doći, ići, naći, reći."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["oči"], "question": "Kako glasi množina riječi „oko” (dio tijela)?", "explanation": "Oko – oči, kao i uho – uši: dio tijela ima posebnu množinu."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "upis", "answers": ["ljudi"], "question": "Kako glasi množina riječi „čovjek”?", "explanation": "Množina riječi čovjek je posebna riječ: ljudi."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["pijetlovi"], "question": "Kako glasi množina riječi „pijetao”?", "explanation": "Pijetao – pijetla – pijetlovi: a nestaje kad se riječ mijenja."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "answers": ["palindrom", "sinonim", "antonim"], "correct": 0, "question": "Kako se zove riječ koja se jednako čita sprijeda i straga, npr. „kajak”?", "explanation": "Palindromi su i „ana”, „oko” i rečenica „Ana voli Milovana”."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "upis", "answers": ["val"], "question": "Ako riječ LAV pročitaš unatrag, koju riječ dobiješ?", "explanation": "LAV unatrag je VAL. Slično je i RAK – KAR, ali to nije prava riječ."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["kosa"], "question": "Koja riječ znači i dio tijela i alat za košnju trave?", "explanation": "Kosa na glavi i kosa za košnju pišu se jednako, a znače različito."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "answers": ["veselo", "pas", "maše"], "correct": 0, "question": "Koja je riječ prilog u rečenici „Pas veselo maše repom.”?", "explanation": "Veselo kazuje kako pas maše, pa je prilog načina."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "uljez", "answers": ["kućica", "mačkica", "stolić", "psina"], "correct": 3, "question": "Koja riječ nije umanjenica?", "explanation": "Psina je uvećanica: velik pas."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "answers": ["Šuma Striborova", "Regoč", "Ribar Palunko i njegova žena"], "correct": 0, "question": "U kojoj se priči iz „Priča iz davnine” mladić oženi gujom koja se pretvorila u djevojku?", "explanation": "U „Šumi Striborovoj” snaha je zapravo guja, a majka zbog sina strada u Striborovoj šumi."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "answers": ["L. Frank Baum", "Roald Dahl", "Lewis Carroll"], "correct": 0, "question": "Tko je napisao „Čarobnjaka iz Oza”?", "explanation": "L. Frank Baum objavio je knjigu 1900."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "type": "tragovi", "clues": ["Rođena sam u Ogulinu.", "Više sam puta predložena za Nobelovu nagradu.", "Zovu me hrvatskim Andersenom.", "Izmislila sam šegrta Hlapića.", "Napisala sam „Priče iz davnine”."], "answers": ["Ivana Brlić-Mažuranić", "Ivana Brlić Mažuranić", "Brlić-Mažuranić"], "question": "Tko sam ja?", "explanation": "Ivana Brlić-Mažuranić (1874.–1938.) najpoznatija je hrvatska spisateljica za djecu."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 2, "type": "redom", "items": ["uvod", "zaplet", "vrhunac", "rasplet"], "question": "Poredaj dijelove priče.", "explanation": "Priča počinje uvodom, napetost raste u zapletu i najveća je u vrhuncu, a u raspletu se sve razriješi."}$j$::jsonb),
  ('s34', $j${"subj": "hrv", "tez": 3, "type": "istina", "correct": false, "question": "U riječi „pjesma” piše se ije.", "explanation": "U riječi „pjesma” je kratki je. Dugi ije piše se npr. u riječi „rijeka”."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["u dativu", "u lokativu", "u genitivu"], "correct": 0, "question": "U kojem je padežu riječ „baki” u rečenici „Pišem pismo baki.”?", "explanation": "Pišem komu? baki. Dativ odgovara na pitanja komu? čemu?"}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["trošiti nešto vrijedno na one koji to ne cijene", "hraniti domaće životinje", "rasipno trošiti nakit"], "correct": 0, "question": "Što znači frazem „bacati biser pred svinje”?", "explanation": "Frazem potječe iz Biblije."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["držati se dviju suprotnih strana", "biti jako umoran", "biti bogat"], "correct": 0, "question": "Što znači frazem „sjediti na dvije stolice”?", "explanation": "Tko sjedi na dvije stolice, ne želi se opredijeliti."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["nečija slaba točka", "brzo trčanje", "teška ozljeda"], "correct": 0, "question": "Što znači izraz „Ahilova peta”?", "explanation": "Grčki junak Ahilej bio je neranjiv osim u petu."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["besposleno zuriti uokolo", "prodavati jeftinu robu", "lagati"], "correct": 0, "question": "Što znači frazem „prodavati zjake”?", "explanation": "Zjake su prazni pogledi: tko ih prodaje, dangubi."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["biti otvoren, iskren i dobrodušan", "biti bolestan", "biti hrabar"], "correct": 0, "question": "Što znači frazem „nositi srce na dlanu”?", "explanation": "Takva osoba ne skriva osjećaje i rado pomaže."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["biti napadno uočljiv", "nekoga ozlijediti", "biti ljut"], "correct": 0, "question": "Što znači frazem „bosti oči”?", "explanation": "Nešto što bode oči odmah se primijeti, najčešće kao nešto neugodno."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["nemati nikakve veze s nečim", "ne voljeti luk", "biti jako gladan"], "correct": 0, "question": "Što znači frazem „ni luk jeo, ni luk mirisao”?", "explanation": "Kaže se za nekoga tko je nevin i ne zna ništa o nekom događaju."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "type": "spoji", "pairs": [["imati zlatne ruke", "biti vrlo vješt"], ["praviti od muhe slona", "jako pretjerivati"], ["prodavati maglu", "obmanjivati, lagati"], ["obećavati brda i doline", "obećavati previše"]], "question": "Spoji frazem i značenje.", "explanation": "Frazemi su ustaljeni izrazi prenesenog značenja."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["iz turskog", "iz engleskog", "iz njemačkog"], "correct": 0, "question": "Iz kojeg je jezika u hrvatski došla riječ „šećer”?", "explanation": "Šećer je turcizam, kao i čarapa, jastuk i boja."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["daleko", "glas", "žica"], "correct": 0, "question": "Riječ „telefon” složena je od grčkih riječi. Što znači „tele”?", "explanation": "Tele znači daleko, a fon zvuk ili glas. Isto „tele” je u riječima televizija i teleskop."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["životopis koji osoba piše o sebi", "knjiga o automobilima", "životopis poznate osobe"], "correct": 0, "question": "Što znači riječ „autobiografija”?", "explanation": "Auto na grčkom znači sam, bio život, a grafija pisanje."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["Zemlja", "mjera", "voda"], "correct": 0, "question": "Što znači grčki dio „geo” u riječima geografija i geometrija?", "explanation": "Geografija je opis Zemlje, a geometrija je izvorno značila mjerenje zemlje."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "type": "istina", "correct": true, "question": "Ponedjeljak je dobio ime jer dolazi poslije nedjelje.", "explanation": "Ponedjeljak znači dan po nedjelji."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "type": "uljez", "answers": ["hrabar", "junačan", "odvažan", "plašljiv"], "correct": 3, "question": "Koja riječ ne znači isto što i ostale?", "explanation": "Hrabar, junačan i odvažan su sinonimi, a plašljiv im je suprotnog značenja."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "type": "istina", "correct": false, "question": "Prilog „brzo” mijenja se po padežima.", "explanation": "Prilozi su nepromjenjive riječi."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "answers": ["Nemeček", "Boka", "Gereb"], "correct": 0, "question": "Kako se zove dječak koji umire na kraju romana „Junaci Pavlove ulice”?", "explanation": "Mali Nemeček razboli se jer je za družbu više puta pao u vodu."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "answers": ["u Budimpešti", "u Beču", "u Pragu"], "correct": 0, "question": "U kojem se gradu odvija radnja romana „Junaci Pavlove ulice”?", "explanation": "Roman Ferenca Molnára zbiva se u Budimpešti krajem 19. stoljeća."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 2, "type": "spoji", "pairs": [["Johanna Spyri", "Heidi"], ["J. M. Barrie", "Petar Pan"], ["Erich Kästner", "Emil"], ["Selma Lagerlöf", "Nils Holgersson"]], "question": "Spoji pisca i junaka.", "explanation": "Emil je junak romana „Emil i detektivi”, a Nils putuje Švedskom na leđima guske."}$j$::jsonb),
  ('s56', $j${"subj": "hrv", "tez": 3, "type": "istina", "correct": false, "question": "Basnopisac Ezop bio je Rimljanin.", "explanation": "Ezop je bio Grk i živio je u 6. stoljeću prije Krista."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["Dobriša Cesarić", "Tin Ujević", "Dragutin Tadijanović"], "correct": 0, "question": "Tko je napisao pjesmu „Voćka poslije kiše”?", "explanation": "Cesarić je i autor pjesama „Oblak” i „Slap”."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["Dragutin Tadijanović", "Dobriša Cesarić", "Antun Gustav Matoš"], "correct": 0, "question": "Tko je napisao pjesmu „Dugo u noć, u zimsku bijelu noć”?", "explanation": "Dragutin Tadijanović rođen je u Rastušju kraj Slavonskog Broda."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["Petar Preradović", "August Šenoa", "Ivan Mažuranić"], "correct": 0, "question": "Tko je napisao pjesmu „Rodu o jeziku”?", "explanation": "Preradović je bio pjesnik hrvatskog narodnog preporoda."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["Jean Giono", "Antoine de Saint-Exupéry", "Victor Hugo"], "correct": 0, "question": "Tko je napisao priču „Čovjek koji je sadio drveće”?", "explanation": "Francuski pisac Jean Giono objavio ju je 1953."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "tragovi", "clues": ["Rođen sam u Vrgorcu 1891.", "Dugo sam živio u Parizu.", "Boemski sam živio po zagrebačkim kavanama.", "Moja prva zbirka zove se „Lelek sebra”.", "Zovu me Tin."], "answers": ["Tin Ujević", "Augustin Ujević", "Ujević"], "question": "Tko sam ja?", "explanation": "Tin Ujević jedan je od najvećih hrvatskih pjesnika 20. stoljeća."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "answers": ["uzaludan posao koji se stalno ponavlja", "dobro plaćen posao", "brzo obavljen posao"], "correct": 0, "question": "Što znači izraz „Sizifov posao”?", "explanation": "Sizif je u grčkom mitu zauvijek gurao kamen uzbrdo, a kamen se uvijek otkotrljao natrag."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "answers": ["stalna prijetnja", "velika pobjeda", "mudra odluka"], "correct": 0, "question": "Što znači izraz „Damoklov mač”?", "explanation": "Damoklo je sjedio na prijestolju iznad kojeg je o konjskoj dlaci visio mač."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "answers": ["skrivena opasnost ili prijevara iznutra", "skupocjen dar", "neosvojiva tvrđava"], "correct": 0, "question": "Što znači izraz „trojanski konj”?", "explanation": "Grci su se sakrili u drvenog konja i tako ušli u Troju."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["težak problem koji se rješava odlučnim potezom", "čvrst brak", "tajni savez"], "correct": 0, "question": "Što znači izraz „Gordijski čvor”?", "explanation": "Aleksandar Veliki čvor nije razvezao, nego ga je presjekao mačem."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["patnja zbog nečeg željenog, a nedostižnog", "muke od hladnoće", "težak fizički posao"], "correct": 0, "question": "Što znači izraz „Tantalove muke”?", "explanation": "Tantal je stajao u vodi pod voćkom, a voda i plodovi uvijek su mu izmicali."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["studenata"], "question": "Kako glasi genitiv množine riječi „student”?", "explanation": "U genitivu množine pojavljuje se nepostojano a: studenata, kao i u riječima momaka i vojnika."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "type": "redom", "items": ["šesterac", "osmerac", "deseterac", "dvanaesterac"], "question": "Poredaj stihove od najkraćeg do najduljeg.", "explanation": "Stih se zove po broju slogova: šest, osam, deset i dvanaest."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "redom", "items": ["pluskvamperfekt", "perfekt", "prezent", "futur prvi"], "question": "Poredaj glagolska vremena od najdalje prošlosti prema budućnosti.", "explanation": "Pluskvamperfekt izriče radnju prije neke druge prošle radnje."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "type": "istina", "correct": false, "question": "Aorist je glagolsko vrijeme za buduće radnje.", "explanation": "Aorist je prošlo vrijeme: rekoh, dođoh, vidjeh."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "istina", "correct": false, "question": "Glagolski prilog sadašnji tvori se od svršenih glagola.", "explanation": "Tvori se od nesvršenih glagola: pjevati – pjevajući, čitati – čitajući."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "spoji", "pairs": [["epitet", "zeleno polje"], ["onomatopeja", "tik-tak"], ["gradacija", "hoda, trči, leti"], ["antiteza", "mlad i star"]], "question": "Spoji stilsku figuru i primjer.", "explanation": "Gradacija niže pojmove sve jačeg značenja, a antiteza suprotstavlja suprotnosti."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "type": "uljez", "answers": ["ljepši", "veći", "bolji", "najbolji"], "correct": 3, "question": "Koji oblik nije komparativ?", "explanation": "Najbolji je superlativ, najviši stupanj pridjeva."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 2, "type": "upis", "answers": ["apostrof", "apostrofom"], "question": "Kojim se pravopisnim znakom označuje izostavljeno slovo, npr. „nek' ide”?", "explanation": "Apostrof se piše na mjestu izostavljenog glasa."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["tercina", "tercet"], "question": "Kako se zove kitica od tri stiha?", "explanation": "Kitica od dva stiha je distih, od tri tercina, a od četiri katren."}$j$::jsonb),
  ('s78', $j${"subj": "hrv", "tez": 3, "answers": ["elegija", "oda", "epigram"], "correct": 0, "question": "Kako se zove pjesma u kojoj pjesnik tuguje, najčešće za nečijom smrću?", "explanation": "Oda slavi i veliča, a epigram je kratka šaljiva ili zajedljiva pjesma."}$j$::jsonb)
) as x(c, d)
where not exists (
  select 1 from public.questions e
  where e.category = x.c and e.data->>'question' = x.d->>'question'
    and coalesce(e.data->'clues', e.data->'answers', e.data->'pairs', e.data->'items', 'null'::jsonb) = coalesce(x.d->'clues', x.d->'answers', x.d->'pairs', x.d->'items', 'null'::jsonb)
);

-- Provjera: treba pisati 59 | 307 | 275 | 168 | 149.
select (select count(*) from public.questions where source = 'hrv-62') as novih,
       (select count(*) from public.questions where category = 's12') as r12,
       (select count(*) from public.questions where category = 's34') as r34,
       (select count(*) from public.questions where category = 's56') as r56,
       (select count(*) from public.questions where category = 's78') as r78;
