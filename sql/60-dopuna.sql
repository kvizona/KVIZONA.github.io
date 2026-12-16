-- KVIZONA · SQL 60: dopuna – 5 pitanja za 3.–4. razred (zamjene), 1 kopija u Osnovnu školu (4. razred) i 9 pitanja za „Sve je povezano” (16. 12. 2026.)
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
insert into public.questions (category, status, data, source)
select x.c, 'approved', x.d, 'dopuna-60'
from (values
  ('s34', $q${"subj": "hrv", "tez": 1, "answers": ["spava", "mačka", "nijedna"], "correct": 0, "question": "Koja je riječ glagol u rečenici „Mačka spava.”?", "explanation": "Glagol kazuje što tko radi: mačka spava."}$q$::jsonb),
  ('s34', $q${"subj": "hrv", "tez": 3, "answers": ["cvjetić", "cvijetić", "cvetić"], "correct": 0, "question": "Kako glasi umanjenica riječi „cvijet”?", "explanation": "U riječi cvijet slog je dug, pa pišemo ije. U umanjenici cvjetić slog je kratak, pa pišemo je."}$q$::jsonb),
  ('s34', $q${"subj": "eng", "tez": 1, "answers": ["sretan", "tužan", "umoran"], "correct": 0, "question": "Što znači „happy”?", "explanation": "Tužan je sad, a umoran tired."}$q$::jsonb),
  ('s34', $q${"subj": "eng", "tez": 1, "answers": ["velik", "malen", "brz"], "correct": 0, "question": "Što znači „big”?", "explanation": "Malen je small, a brz fast."}$q$::jsonb),
  ('s34', $q${"subj": "eng", "tez": 2, "answers": ["prosinac", "studeni", "listopad"], "correct": 0, "question": "Koji je mjesec „December”?", "explanation": "Studeni je November, a listopad October."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["temperaturna inverzija", "urbani toplinski otok", "fen"], "correct": 0, "question": "Kako se zove pojava kad je zimi u dolini magla i hladno, a na vrhu brda sunčano i toplije?", "explanation": "Hladan i težak zrak zadržava se u dolini ispod toplijeg sloja, pa se ondje skuplja magla, a vrhovi su iznad nje na suncu."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["udvostruči se", "utrostruči se", "poveća se za 10 %"], "correct": 0, "question": "Što se dogodi s frekvencijom tona kad ga podignemo za jednu oktavu?", "explanation": "Glazba i fizika: ton a¹ ima 440 Hz, a a² oktavu više 880 Hz. Zato dva tona u razmaku oktave zvuče kao ista nota."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["ultramarin od lapis lazulija", "indigo", "kobaltno plavo"], "correct": 0, "question": "Koji je plavi pigment u srednjem vijeku bio skuplji od zlata?", "explanation": "Ultramarin se dobivao mljevenjem poludragog kamena lapis lazulija iz Afganistana, pa su ga slikari čuvali za ogrtač Bogorodice. Kobaltno plavo izumljeno je tek 1802."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["Fibonaccijev", "niz prostih brojeva", "niz kvadrata"], "correct": 0, "question": "Koji se niz brojeva krije u rasporedu sjemenki u cvjetu suncokreta?", "explanation": "Broj spirala sjemenki obično je uzastopan Fibonaccijev broj, npr. 34 i 55. Takav raspored omogućuje najgušće pakiranje sjemenki."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["manji je otpor zraka pa leti dalje", "lakše se drži", "stabilnija je na travi"], "correct": 0, "question": "Zašto loptica za golf ima udubljenja?", "explanation": "Udubljenja stvaraju tanak vrtložni sloj uz lopticu, pa se zrak kasnije odvaja od nje i otpor se smanji. Glatka loptica preletjela bi znatno kraću udaljenost."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["zbog oksidacije", "zbog fermentacije", "zbog isparavanja vode"], "correct": 0, "question": "Zašto prerezana jabuka posmeđi?", "explanation": "Enzimi u jabuci uz kisik iz zraka stvaraju smeđe tvari. Limunov sok usporava tu reakciju."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["Sirijusa", "Polarnice", "Vege"], "correct": 0, "question": "Pojava koje su zvijezde starim Egipćanima najavljivala poplavu Nila?", "explanation": "Prvi jutarnji izlazak Sirijusa nakon razdoblja nevidljivosti padao je oko početka poplave, pa su Egipćani po njemu određivali i početak godine."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["čičak-traka", "patentni zatvarač", "ljepljiva traka"], "correct": 0, "question": "Koji je izum nastao oponašanjem plodova čička?", "explanation": "Švicarski inženjer George de Mestral 1941. pod mikroskopom je vidio sitne kukice na čičku zapetom za psa i po njima smislio čičak-traku."}$q$::jsonb),
  ('povezano', $q${"label": "🧠 Teže pitanje", "answers": ["bakreno doba", "brončano doba", "željezno doba"], "correct": 0, "question": "Koje razdoblje slijedi neposredno nakon kamenog doba?", "explanation": "Bakar je bio prvi metal od kojeg su ljudi izrađivali oruđe. Tek kasnije, miješanjem bakra i kositra, nastala je bronca."}$q$::jsonb)
) as x(c, d)
where not exists (
  select 1 from public.questions e
  where e.category = x.c and e.data->>'question' = x.d->>'question'
    and coalesce(e.data->'answers', e.data->'pairs', e.data->'items', 'null'::jsonb) = coalesce(x.d->'answers', x.d->'pairs', x.d->'items', 'null'::jsonb)
);

insert into public.questions (category, status, data, source)
select x.c, 'approved', x.d, 'os4-60'
from (values
  ('osnovna', $q${"subj": "hrv", "answers": ["cvjetić", "cvijetić", "cvetić"], "correct": 0, "question": "Kako glasi umanjenica riječi „cvijet”?", "explanation": "U riječi cvijet slog je dug, pa pišemo ije. U umanjenici cvjetić slog je kratak, pa pišemo je.", "raz": "4"}$q$::jsonb)
) as x(c, d)
where not exists (
  select 1 from public.questions e
  where e.category = x.c and e.data->>'question' = x.d->>'question'
    and coalesce(e.data->'answers', e.data->'pairs', e.data->'items', 'null'::jsonb) = coalesce(x.d->'answers', x.d->'pairs', x.d->'items', 'null'::jsonb)
);

-- Provjera: treba pisati 14 | 1 | 262 | 50.
select (select count(*) from public.questions where source = 'dopuna-60') as dopuna_60,
       (select count(*) from public.questions where source = 'os4-60') as osnovna_4,
       (select count(*) from public.questions where category = 's34') as s34_ukupno,
       (select count(*) from public.questions where category = 'povezano') as sve_je_povezano;
