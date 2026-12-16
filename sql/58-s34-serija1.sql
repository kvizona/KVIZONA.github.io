-- KVIZONA · SQL 58: 3.–4. razred, serija 1 – 95 pitanja, i 21 kopija u Osnovnu školu kao 4. razred (16. 12. 2026.)
-- Hrvatski 48, engleski 17, matematika 15, likovna i glazbena 10, priroda i društvo 5.
-- Izostavljeno 5 pitanja iz pregleda (naziv ulice; 4 koja već postoje u drugom razredu).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
insert into public.questions (category, status, data, source)
select 's34', 'approved', x.d, 's34-58'
from (values
  ($q${"subj": "hrv", "tez": 1, "answers": ["velikim", "malim", "bilo kojim"], "correct": 0, "question": "Kojim slovom pišemo prvu riječ u rečenici?", "explanation": "Svaka rečenica počinje velikim početnim slovom."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["Jao, što me boli zub!", "Boli li te zub?", "Boli me zub."], "correct": 0, "question": "Koja je rečenica usklična?", "explanation": "Usklična rečenica izriče osjećaj i završava uskličnikom."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["knjige", "knjigi", "knjigama"], "correct": 0, "question": "Kako glasi množina riječi „knjiga”?", "explanation": "Jedna knjiga, dvije knjige, mnogo knjiga."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "type": "istina", "correct": true, "question": "Imena gradova pišemo velikim početnim slovom.", "explanation": "Zagreb, Split i Osijek pišu se velikim slovom jer su imena naselja."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["kruh", "voda", "mačka"], "correct": 0, "question": "Koja riječ ima samo jedan slog?", "explanation": "Kruh ima jedan samoglasnik, pa i jedan slog. Vo-da ima dva, a ma-čka dva sloga."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["nizak", "širok", "dug"], "correct": 0, "question": "Što je suprotno od „visok”?", "explanation": "Riječi suprotnog značenja zovu se suprotnice."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["ptičica", "ptičurina", "ptičji"], "correct": 0, "question": "Koja je riječ umanjenica od riječi „ptica”?", "explanation": "Umanjenica označava nešto malo, a uvećanica nešto veliko (ptičurina)."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["psina", "psić", "pasji"], "correct": 0, "question": "Koja je riječ uvećanica od riječi „pas”?", "explanation": "Psić je umanjenica, a pasji je pridjev."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["djevojčica", "djevojćica", "devojčica"], "correct": 0, "question": "Koja je riječ ispravno napisana?", "explanation": "Djevojčica se piše s je i s č."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["mlijeko", "mljeko", "mleko"], "correct": 0, "question": "Koja je riječ ispravno napisana?", "explanation": "U riječi mlijeko slog je dug, pa pišemo ije."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["srednjeg", "muškog", "ženskog"], "correct": 0, "question": "Kojeg je roda imenica „sunce”?", "explanation": "Kažemo: to sunce, kao to more ili to selo."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["u budućem", "u sadašnjem", "u prošlom"], "correct": 0, "question": "U kojem je vremenu glagol u rečenici „Sutra ću ići na izlet.”?", "explanation": "Riječ sutra i oblik ću ići pokazuju da će se radnja tek dogoditi."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["pjevala sam", "pjevam", "pjevat ću"], "correct": 0, "question": "Koji je glagol u prošlom vremenu?", "explanation": "Pjevam je sadašnje, a pjevat ću buduće vrijeme."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "type": "upis", "answers": ["uši"], "question": "Kako glasi množina imenice „uho”?", "explanation": "Jedno uho, a dva ili više – uši: moje uši."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "type": "istina", "correct": true, "question": "Riječca „ne” uz glagole piše se odvojeno.", "explanation": "Pišemo ne znam i ne volim. Iznimke su neću, nemam, nisam i nemoj."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "type": "spoji", "pairs": [["dan", "noć"], ["toplo", "hladno"], ["sretan", "tužan"], ["gore", "dolje"]], "question": "Spoji riječ i njezinu suprotnost.", "explanation": "Suprotnice su riječi suprotnog značenja."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["mali", "pas", "veselo"], "correct": 0, "question": "Koja je riječ pridjev u rečenici „Mali pas veselo trči.”?", "explanation": "Mali opisuje kakav je pas. Pas je imenica, a trči glagol."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Mama je rekla: „Operi ruke.”", "Mama je rekla „operi ruke”.", "Mama je rekla: operi ruke."], "correct": 0, "question": "Koja je rečenica s upravnim govorom ispravno napisana?", "explanation": "Iza najavne rečenice dolazi dvotočka, a tuđe riječi stoje u navodnicima i počinju velikim slovom."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["cvjetovi", "cvijetovi", "cvetovi"], "correct": 0, "question": "Kako glasi množina riječi „cvijet”?", "explanation": "U jednini je slog dug (ije), a u množini kratak (je)."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["džep", "đep", "dźep"], "correct": 0, "question": "Koja je riječ ispravno napisana?", "explanation": "Dž i đ su različita slova: džep, džem, ali đak, lađa."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "type": "upis", "answers": ["pridjev"], "question": "Kako se zove vrsta riječi koja opisuje osobine, npr. „plav”, „velik” ili „hrabar”?", "explanation": "Pridjevi kazuju kakvo je što."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Danas ne idem u školu.", "Danas idem u školu.", "Idem li danas u školu?"], "correct": 0, "question": "Koja je rečenica niječna?", "explanation": "Niječna rečenica nešto niječe, najčešće riječcom ne."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "type": "redom", "items": ["bubanj", "čaša", "ćup", "dinja", "đak"], "question": "Poredaj riječi abecednim redom.", "explanation": "U abecedi su redom b, c, č, ć, d, dž, đ."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["naslov", "kiticu", "stih"], "correct": 0, "question": "Što pišemo na vrhu pjesme ili priče?", "explanation": "Naslov nam kaže o čemu je pjesma ili priča."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["pjesnik", "glumac", "ilustrator"], "correct": 0, "question": "Kako zovemo nekoga tko piše pjesme?", "explanation": "Pjesnik piše pjesme, a pisac priče i romane."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["u bajci", "u basni", "u vijestima"], "correct": 0, "question": "U kojoj se vrsti priče pojavljuju vile, vještice i čarolije?", "explanation": "U bajkama se događaju čudesne stvari, a dobro na kraju pobjeđuje."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["ilustrator", "pisac", "knjižničar"], "correct": 0, "question": "Kako se zove osoba koja crta slike za knjigu?", "explanation": "Slike u knjizi zovu se ilustracije."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["u oblačićima", "ispod crteža", "na naslovnici"], "correct": 0, "question": "Gdje u stripu pišu riječi likova?", "explanation": "Strip priču pripovijeda crtežima, a govor likova stoji u oblačićima."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 1, "answers": ["Trnoružica", "Pepeljuga", "Snjeguljica"], "correct": 0, "question": "Koja je princeza u bajci zaspala na sto godina?", "explanation": "Trnoružicu je probudio princ nakon sto godina sna."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["Astrid Lindgren", "Roald Dahl", "Hans Christian Andersen"], "correct": 0, "question": "Tko je napisao „Pipi Dugu Čarapu”?", "explanation": "Prva knjiga o Pipi izašla je 1945."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["iz Švedske", "iz Norveške", "iz Danske"], "correct": 0, "question": "Iz koje je zemlje bila spisateljica Astrid Lindgren?", "explanation": "Astrid Lindgren jedna je od najčitanijih dječjih spisateljica na svijetu."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["raste mu nos", "pocrveni", "izgubi glas"], "correct": 0, "question": "Što se događa Pinokiju kad laže?", "explanation": "Pinokija je smislio talijanski pisac Carlo Collodi."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["Gospodin Nilsson", "Gospodin Mrkonja", "Bundaš"], "correct": 0, "question": "Kako se zove majmunčić Pipi Duge Čarape?", "explanation": "Pipi živi s majmunčićem i konjem, bez roditelja."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["Roald Dahl", "Astrid Lindgren", "Mato Lovrak"], "correct": 0, "question": "Tko je napisao „Charlieja i tvornicu čokolade”?", "explanation": "Roald Dahl bio je britanski pisac, a knjiga je izašla 1964."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["Willy Wonka", "Charlie Bucket", "Augustus Gloop"], "correct": 0, "question": "Kako se zove vlasnik tvornice čokolade u knjizi Roalda Dahla?", "explanation": "Charlie pronađe zlatnu ulaznicu i dobije priliku vidjeti Wonkinu tvornicu."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["basnopisac", "pjesnik", "ilustrator"], "correct": 0, "question": "Kako zovemo pisca koji piše basne?", "explanation": "Najpoznatiji basnopisci su Ezop i Jean de La Fontaine."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "type": "istina", "correct": true, "question": "U igrokazu likovi uglavnom razgovaraju.", "explanation": "Igrokaz je napisan za izvođenje na pozornici, pa se priča odvija kroz razgovor."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["glavni lik", "sporedni lik", "pripovjedač"], "correct": 0, "question": "Kako zovemo lik o kojem priča najviše govori?", "explanation": "Sporedni likovi pojavljuju se manje, a pripovjedač je onaj koji priču priča."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 2, "answers": ["Ezop", "Andersen", "braća Grimm"], "correct": 0, "question": "Tko je napisao basnu „Lisica i grožđe”?", "explanation": "Ezop je bio starogrčki basnopisac."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Bundaš", "Lajko", "Šarko"], "correct": 0, "question": "Kako se zove pas koji prati šegrta Hlapića?", "explanation": "Bundaš se pridružuje Hlapiću i Giti na putovanju."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Gita", "Pipi", "Lucija"], "correct": 0, "question": "Kako se zove djevojčica koju Hlapić upozna na putu?", "explanation": "Gita je nastupala u cirkusu, a s Hlapićem je proživjela mnoge zgode."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Vladimir Nazor", "Mato Lovrak", "Grigor Vitez"], "correct": 0, "question": "Tko je napisao priču „Bijeli jelen”?", "explanation": "Vladimir Nazor napisao je mnogo priča i pjesama za djecu."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Grigor Vitez", "Dragutin Tadijanović", "Vladimir Nazor"], "correct": 0, "question": "Tko je napisao zbirku pjesama „Kad bi drveće hodalo”?", "explanation": "Grigor Vitez jedan je od najpoznatijih hrvatskih pjesnika za djecu."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["Sunčana Škrinjarić", "Ivana Brlić-Mažuranić", "Nada Iveljić"], "correct": 0, "question": "Tko je napisao „Plesnu haljinu žutog maslačka”?", "explanation": "Sunčana Škrinjarić pisala je bajkovite priče za djecu."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["svog konja", "cijelu kuću", "brod"], "correct": 0, "question": "Što Pipi Duga Čarapa može podići jednom rukom?", "explanation": "Pipi je najjača djevojčica na svijetu i bez muke podiže svog konja."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["onomatopeja", "rima", "kitica"], "correct": 0, "question": "Kako se zove riječ koja oponaša zvuk, npr. „mijau” ili „bum”?", "explanation": "Onomatopeje su česte u pjesmama i stripovima."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "answers": ["vrhunac", "uvod", "završetak"], "correct": 0, "question": "Kako se zove dio priče u kojem je napetost najveća?", "explanation": "Priča ima uvod, zaplet, vrhunac, rasplet i završetak."}$q$::jsonb),
  ($q${"subj": "hrv", "tez": 3, "type": "istina", "correct": false, "question": "Svaka pjesma mora imati rimu.", "explanation": "Mnoge pjesme nemaju rimu, a ipak su pjesme."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 1, "answers": ["red", "blue", "green"], "correct": 0, "question": "Kako se na engleskom kaže „crvena”?", "explanation": "Blue je plava, a green zelena."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 1, "answers": ["pas", "mačka", "konj"], "correct": 0, "question": "Što znači „dog”?", "explanation": "Mačka je cat, a konj horse."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 1, "answers": ["ten", "two", "twelve"], "correct": 0, "question": "Kako se na engleskom kaže broj 10?", "explanation": "Two je 2, a twelve 12."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 1, "answers": ["mother", "father", "sister"], "correct": 0, "question": "Kako se na engleskom kaže „mama”?", "explanation": "Djeca često kažu i mum ili mom."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 1, "type": "spoji", "pairs": [["yellow", "žuta"], ["blue", "plava"], ["green", "zelena"], ["black", "crna"]], "question": "Spoji englesku riječ i boju.", "explanation": "Boje su među prvim engleskim riječima koje učimo."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["četvrtak", "utorak", "subota"], "correct": 0, "question": "Što znači „Thursday”?", "explanation": "Utorak je Tuesday, a subota Saturday."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["January", "June", "July"], "correct": 0, "question": "Kako se na engleskom kaže „siječanj”?", "explanation": "Imena mjeseci na engleskom pišu se velikim početnim slovom."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["20", "12", "2"], "correct": 0, "question": "Koji je broj „twenty”?", "explanation": "Twelve je 12, a two 2."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["brat", "sestra", "djed"], "correct": 0, "question": "Što znači „brother”?", "explanation": "Sestra je sister, a djed grandfather."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "type": "uljez", "answers": ["head", "hand", "leg", "apple"], "correct": 3, "question": "Koja riječ nije dio tijela?", "explanation": "Apple je jabuka. Head je glava, hand ruka, a leg noga."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["What time is it?", "How old are you?", "Where is it?"], "correct": 0, "question": "Kako na engleskom pitamo „Koliko je sati?”?", "explanation": "How old are you? znači „Koliko ti je godina?”, a Where is it? „Gdje je to?”."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 2, "answers": ["ispod", "iznad", "pored"], "correct": 0, "question": "Što znači „under”?", "explanation": "Iznad je over ili above, a pored next to."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 3, "answers": ["men", "mans", "mens"], "correct": 0, "question": "Kako glasi množina riječi „man”?", "explanation": "Man ima nepravilnu množinu: one man, two men."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 3, "type": "upis", "answers": ["fifteen"], "question": "Napiši broj 15 na engleskom.", "explanation": "Pazi: five je 5, ali 15 se piše fifteen, s f."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 3, "answers": ["She is my sister.", "She are my sister.", "She am my sister."], "correct": 0, "question": "Koja je rečenica ispravna?", "explanation": "Kažemo I am, you are, he is i she is."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 3, "answers": ["Pada kiša.", "Sunčano je.", "Puše vjetar."], "correct": 0, "question": "Što znači „It's raining”?", "explanation": "Sunčano je „It's sunny”, a puše vjetar „It's windy”."}$q$::jsonb),
  ($q${"subj": "eng", "tez": 3, "type": "redom", "items": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "question": "Poredaj dane u tjednu, počni od ponedjeljka.", "explanation": "Vikend čine Saturday i Sunday."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 1, "type": "upis", "answers": ["500"], "question": "Koliko je 250 + 250?", "explanation": "200 + 200 = 400 i 50 + 50 = 100, a 400 + 100 = 500."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 1, "answers": ["100", "10", "1000"], "correct": 0, "question": "Koliko je 1000 : 10?", "explanation": "Kad broj dijelimo s 10, makne se jedna nula."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 2, "type": "upis", "answers": ["60"], "question": "Koliko je 15 × 4?", "explanation": "10 × 4 = 40 i 5 × 4 = 20, a 40 + 20 = 60."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 2, "answers": ["550", "650", "450"], "correct": 0, "question": "Koliko je 900 − 350?", "explanation": "900 − 300 = 600, a 600 − 50 = 550."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 2, "answers": ["50", "40", "45"], "correct": 0, "question": "Koliko je 47 zaokruženo na desetice?", "explanation": "Jedinica 7 veća je od 5, pa zaokružujemo na više."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 2, "answers": ["16 cm", "15 cm", "8 cm"], "correct": 0, "question": "Koliki je opseg pravokutnika sa stranicama 5 cm i 3 cm?", "explanation": "5 + 3 + 5 + 3 = 16 cm."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 2, "answers": ["75", "50", "70"], "correct": 0, "question": "Koliko je polovina od 150?", "explanation": "150 : 2 = 75."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "answers": ["49 cm²", "28 cm²", "14 cm²"], "correct": 0, "question": "Kolika je površina kvadrata sa stranicom 7 cm?", "explanation": "Površina kvadrata je stranica puta stranica: 7 × 7 = 49 cm². 28 cm je opseg."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "type": "upis", "answers": ["255"], "question": "Koji broj nedostaje: □ + 245 = 500?", "explanation": "500 − 245 = 255."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "type": "upis", "answers": ["500"], "question": "Koliko je 125 × 4?", "explanation": "100 × 4 = 400 i 25 × 4 = 100, a 400 + 100 = 500."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "answers": ["jednakostranični", "jednakokračni", "raznostranični"], "correct": 0, "question": "Kako se zove trokut kojem su sve tri stranice jednake?", "explanation": "Jednakokračni ima dvije jednake stranice, a raznostranični nijednu."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "answers": ["200", "320", "180"], "correct": 0, "question": "Koliko minuta ima u 3 sata i 20 minuta?", "explanation": "3 × 60 = 180, a 180 + 20 = 200 minuta."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "type": "upis", "answers": ["9"], "question": "Ana ima 36 bombona i jednako ih podijeli sebi i trima prijateljicama. Koliko bombona dobije svaka?", "explanation": "Bombone dijele četiri djevojčice: 36 : 4 = 9."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "answers": ["9900", "9090", "9009"], "correct": 0, "question": "Koji je od ovih brojeva najveći?", "explanation": "Sva tri imaju 9 tisućica, a 9900 ima najviše stotica."}$q$::jsonb),
  ($q${"subj": "mat", "tez": 3, "answers": ["2300", "2030", "230"], "correct": 0, "question": "Koliko je metara 2 km i 300 m?", "explanation": "1 km = 1000 m, pa je 2 km = 2000 m, a 2000 + 300 = 2300 m."}$q$::jsonb),
  ($q${"subj": "umj", "tez": 1, "answers": ["crvena, žuta i plava", "zelena, narančasta i ljubičasta", "crna, bijela i siva"], "correct": 0, "question": "Koje su tri osnovne boje?", "explanation": "Miješanjem osnovnih boja dobivamo sve ostale."}$q$::jsonb),
  ($q${"subj": "umj", "tez": 2, "answers": ["zelenu", "narančastu", "ljubičastu"], "correct": 0, "question": "Koju boju dobijemo miješanjem žute i plave?", "explanation": "Žuta i crvena daju narančastu, a crvena i plava ljubičastu."}$q$::jsonb),
  ($q${"subj": "umj", "tez": 2, "answers": ["pejzaž", "portret", "mrtva priroda"], "correct": 0, "question": "Kako se zove slika koja prikazuje krajolik?", "explanation": "Portret prikazuje osobu."}$q$::jsonb),
  ($q${"subj": "umj", "tez": 3, "answers": ["mrtva priroda", "pejzaž", "autoportret"], "correct": 0, "question": "Kako se zove slika koja prikazuje voće, cvijeće i predmete?", "explanation": "Na mrtvoj prirodi predmeti su složeni na stolu i ne miču se."}$q$::jsonb),
  ($q${"subj": "umj", "tez": 3, "answers": ["mozaik", "kolaž", "grafika"], "correct": 0, "question": "Kako se zove slika složena od malih kamenčića ili pločica?", "explanation": "Kolaž se lijepi od komadića papira, a grafika se otiskuje."}$q$::jsonb),
  ($q${"subj": "glaz", "tez": 1, "answers": ["gitara", "truba", "flauta"], "correct": 0, "question": "Koje glazbalo ima žice i svira se trzanjem prstima?", "explanation": "Truba i flauta su puhačka glazbala."}$q$::jsonb),
  ($q${"subj": "glaz", "tez": 1, "answers": ["klavir", "gitara", "bubanj"], "correct": 0, "question": "Koje glazbalo ima crne i bijele tipke?", "explanation": "Klavir pripada glazbalima s tipkama."}$q$::jsonb),
  ($q${"subj": "glaz", "tez": 2, "answers": ["gudačkim", "puhačkim", "udaraljkama"], "correct": 0, "question": "Kojoj skupini glazbala pripada violina?", "explanation": "Violina zvuči kad gudalom prelazimo preko žica."}$q$::jsonb),
  ($q${"subj": "glaz", "tez": 2, "answers": ["piano", "forte", "presto"], "correct": 0, "question": "Koja glazbena oznaka znači „tiho”?", "explanation": "Forte znači glasno, a presto vrlo brzo."}$q$::jsonb),
  ($q${"subj": "glaz", "tez": 3, "answers": ["3", "4", "2"], "correct": 0, "question": "Koliko doba ima mjera 3/4?", "explanation": "Gornji broj kazuje koliko doba ima u taktu. U mjeri 3/4 svira se valcer."}$q$::jsonb),
  ($q${"subj": "pid", "tez": 2, "answers": ["gorskoj Hrvatskoj", "nizinskoj Hrvatskoj", "primorskoj Hrvatskoj"], "correct": 0, "question": "Kojem dijelu Hrvatske pripada Gospić?", "explanation": "Gospić je u Lici, a Lika je dio gorske Hrvatske."}$q$::jsonb),
  ($q${"subj": "pid", "tez": 2, "answers": ["Plitvička jezera", "Krka", "Kornati"], "correct": 0, "question": "Koji je najstariji nacionalni park u Hrvatskoj?", "explanation": "Plitvička jezera proglašena su nacionalnim parkom 1949."}$q$::jsonb),
  ($q${"subj": "pid", "tez": 2, "answers": ["u Zagrebu", "u Splitu", "u Rijeci"], "correct": 0, "question": "U kojem gradu zasjeda Hrvatski sabor?", "explanation": "Sabor zasjeda na Markovu trgu u Zagrebu, glavnom gradu Hrvatske."}$q$::jsonb),
  ($q${"subj": "pid", "tez": 3, "answers": ["krvožilni sustav", "dišni sustav", "probavni sustav"], "correct": 0, "question": "Kako se zove sustav organa koji čine srce i krvne žile?", "explanation": "Srce pumpa krv, a krvne žile je raznose po cijelom tijelu."}$q$::jsonb),
  ($q${"subj": "pid", "tez": 3, "answers": ["Karlovac", "Sisak", "Osijek"], "correct": 0, "question": "Kroz koji grad teku četiri rijeke: Kupa, Korana, Mrežnica i Dobra?", "explanation": "Karlovac zovu gradom na četiri rijeke."}$q$::jsonb)
) as x(d)
where not exists (
  select 1 from public.questions e
  where e.category = 's34' and e.data->>'question' = x.d->>'question'
    and coalesce(e.data->'answers', e.data->'pairs', e.data->'items', 'null'::jsonb) = coalesce(x.d->'answers', x.d->'pairs', x.d->'items', 'null'::jsonb)
);

insert into public.questions (category, status, data, source)
select 'osnovna', 'approved', x.d, 'os4-58'
from (values
  ($q${"subj": "hrv", "answers": ["u budućem", "u sadašnjem", "u prošlom"], "correct": 0, "question": "U kojem je vremenu glagol u rečenici „Sutra ću ići na izlet.”?", "explanation": "Riječ sutra i oblik ću ići pokazuju da će se radnja tek dogoditi.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["mali", "pas", "veselo"], "correct": 0, "question": "Koja je riječ pridjev u rečenici „Mali pas veselo trči.”?", "explanation": "Mali opisuje kakav je pas. Pas je imenica, a trči glagol.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["Mama je rekla: „Operi ruke.”", "Mama je rekla „operi ruke”.", "Mama je rekla: operi ruke."], "correct": 0, "question": "Koja je rečenica s upravnim govorom ispravno napisana?", "explanation": "Iza najavne rečenice dolazi dvotočka, a tuđe riječi stoje u navodnicima i počinju velikim slovom.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["cvjetovi", "cvijetovi", "cvetovi"], "correct": 0, "question": "Kako glasi množina riječi „cvijet”?", "explanation": "U jednini je slog dug (ije), a u množini kratak (je).", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["basnopisac", "pjesnik", "ilustrator"], "correct": 0, "question": "Kako zovemo pisca koji piše basne?", "explanation": "Najpoznatiji basnopisci su Ezop i Jean de La Fontaine.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["glavni lik", "sporedni lik", "pripovjedač"], "correct": 0, "question": "Kako zovemo lik o kojem priča najviše govori?", "explanation": "Sporedni likovi pojavljuju se manje, a pripovjedač je onaj koji priču priča.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["onomatopeja", "rima", "kitica"], "correct": 0, "question": "Kako se zove riječ koja oponaša zvuk, npr. „mijau” ili „bum”?", "explanation": "Onomatopeje su česte u pjesmama i stripovima.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "answers": ["vrhunac", "uvod", "završetak"], "correct": 0, "question": "Kako se zove dio priče u kojem je napetost najveća?", "explanation": "Priča ima uvod, zaplet, vrhunac, rasplet i završetak.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "hrv", "type": "istina", "correct": false, "question": "Svaka pjesma mora imati rimu.", "explanation": "Mnoge pjesme nemaju rimu, a ipak su pjesme.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "answers": ["16 cm", "15 cm", "8 cm"], "correct": 0, "question": "Koliki je opseg pravokutnika sa stranicama 5 cm i 3 cm?", "explanation": "5 + 3 + 5 + 3 = 16 cm.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "answers": ["49 cm²", "28 cm²", "14 cm²"], "correct": 0, "question": "Kolika je površina kvadrata sa stranicom 7 cm?", "explanation": "Površina kvadrata je stranica puta stranica: 7 × 7 = 49 cm². 28 cm je opseg.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "type": "upis", "answers": ["255"], "question": "Koji broj nedostaje: □ + 245 = 500?", "explanation": "500 − 245 = 255.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "answers": ["jednakostranični", "jednakokračni", "raznostranični"], "correct": 0, "question": "Kako se zove trokut kojem su sve tri stranice jednake?", "explanation": "Jednakokračni ima dvije jednake stranice, a raznostranični nijednu.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "answers": ["200", "320", "180"], "correct": 0, "question": "Koliko minuta ima u 3 sata i 20 minuta?", "explanation": "3 × 60 = 180, a 180 + 20 = 200 minuta.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "type": "upis", "answers": ["9"], "question": "Ana ima 36 bombona i jednako ih podijeli sebi i trima prijateljicama. Koliko bombona dobije svaka?", "explanation": "Bombone dijele četiri djevojčice: 36 : 4 = 9.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "mat", "answers": ["2300", "2030", "230"], "correct": 0, "question": "Koliko je metara 2 km i 300 m?", "explanation": "1 km = 1000 m, pa je 2 km = 2000 m, a 2000 + 300 = 2300 m.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "pid", "answers": ["gorskoj Hrvatskoj", "nizinskoj Hrvatskoj", "primorskoj Hrvatskoj"], "correct": 0, "question": "Kojem dijelu Hrvatske pripada Gospić?", "explanation": "Gospić je u Lici, a Lika je dio gorske Hrvatske.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "pid", "answers": ["Plitvička jezera", "Krka", "Kornati"], "correct": 0, "question": "Koji je najstariji nacionalni park u Hrvatskoj?", "explanation": "Plitvička jezera proglašena su nacionalnim parkom 1949.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "pid", "answers": ["u Zagrebu", "u Splitu", "u Rijeci"], "correct": 0, "question": "U kojem gradu zasjeda Hrvatski sabor?", "explanation": "Sabor zasjeda na Markovu trgu u Zagrebu, glavnom gradu Hrvatske.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "pid", "answers": ["krvožilni sustav", "dišni sustav", "probavni sustav"], "correct": 0, "question": "Kako se zove sustav organa koji čine srce i krvne žile?", "explanation": "Srce pumpa krv, a krvne žile je raznose po cijelom tijelu.", "raz": "4"}$q$::jsonb),
  ($q${"subj": "pid", "answers": ["Karlovac", "Sisak", "Osijek"], "correct": 0, "question": "Kroz koji grad teku četiri rijeke: Kupa, Korana, Mrežnica i Dobra?", "explanation": "Karlovac zovu gradom na četiri rijeke.", "raz": "4"}$q$::jsonb)
) as x(d)
where not exists (
  select 1 from public.questions e
  where e.category = 'osnovna' and e.data->>'question' = x.d->>'question'
    and coalesce(e.data->'answers', e.data->'pairs', e.data->'items', 'null'::jsonb) = coalesce(x.d->'answers', x.d->'pairs', x.d->'items', 'null'::jsonb)
);

-- Provjera: treba pisati 95 | 21.
select (select count(*) from public.questions where source = 's34-58') as s34_58,
       (select count(*) from public.questions where source = 'os4-58') as osnovna_4;
