# KVIZONA – upute za Claude Code

Hrvatski kviz znanja (PWA), https://kvizona.github.io. Vlasnik i jedini koji odobrava: Anton.
S Antonom se uvijek piše na hrvatskom, kratko i jednostavno (nije programer).
Glavna rekapitulacija: https://claude.ai/artifact/AcHwzxMuPmtcc9fkWcJN98

## Pravila (uvijek)
- Ništa se ne mijenja, ne radi ni ne briše bez Antonova odobrenja. Ideje se samo zapisuju.
- Činjenice u pitanjima ne mijenjaju se bez pitanja. Nova pitanja prvo idu na pregled (dokument),
  u bazu tek nakon odobrenja. Prije ubacivanja: `node tests/duplikati.js nova.json`.
- Tajni Supabase ključ (service_role), Brevo ključ i lozinke nikad u kod ni u razgovor.
  config.js ima samo javni ključ. Repozitorij je javan.
- Podjela posla: Claude chat radi pitanja, ideje i prijedloge izgleda i predaje JSON.
  Claude Code radi kod, SQL, pitanja.json, sw.js, testove i objavu; on određuje brojeve verzija i SQL-a.
  Nikad se ne radi na oba mjesta istodobno.

## Isporuka
1. Promjena aplikacije: povećaj `kvizona-vNNN` u sw.js (nova datoteka ide i u CORE).
   Alati koje aplikacija ne učitava (testovi, CLAUDE.md) ne traže novu verziju.
2. Testovi prolaze (dolje), commit na main, `git -c push.negotiate=true push origin main`.
3. Provjeri GitHub: `gh run list -R kvizona/kvizona.github.io` (Provjera Kvizone + Pages = success).
4. SQL datoteku pošalji Antonu u chat (SendUserFile) + poveznicu na GitHub. Tek nakon njegova
   „odobravam“ pokreni je preko Supabase konektora (projekt kvizona, id ixyyuqtpzjthxxagdert)
   i javi rezultat zadnjeg upita. Anton je može pokrenuti i sam u Supabase → SQL Editor.
   Čitanje baze (brojanje, provjera duplikata) smije bez pitanja; pisanje nikad bez odobrenja.
   Supabase na claude.ai služi samo za čitanje.
5. Kratko izvješće na hrvatskom: što je napravljeno, testovi, što Anton treba napraviti.

## Baza i pitanja
- Supabase tablica public.questions: id, category, status ('approved'), data jsonb (bez category), source.
  Okidač mijenja updated_at kod svake promjene.
- pitanja.json = kopija baze (s poljem category). Zapis: `json.dumps(P, ensure_ascii=False, indent=1)`,
  bez novog retka na kraju.
- SQL u sql/NN-opis.sql, smije se pokrenuti više puta: insert … where not exists
  (category + question + coalesce(answers, pairs, items)); na kraju upit koji pokazuje rezultat.
- Škola (s12, s34, s56, s78, ss12, ss34): obavezni subj i tez 1–3. Osnovna škola: raz "4"–"8".

## Testovi
- `node tests/provjera-pitanja.js` i `node tests/provjera-veceri.js` (brzo).
- Server (Postgres): `pg_ctlcluster 16 main start`; po potrebi `createuser -s root` kao postgres;
  `KV_PG=1 PGDATABASE=postgres python -m pytest tests/test_server.py -q`.
- Preglednik (Playwright), lokalno s ugrađenim Chromiumom:
  `sed 's#b = p.chromium.launch()#b = p.chromium.launch(executable_path="/opt/pw-browsers/chromium-1243/chrome-linux64/chrome")#' tests/test_igra.py > tests/_t_local.py`,
  `timeout 590 python -m pytest tests/_t_local.py -q -p no:cacheprovider`, zatim obriši _t_local.py i __pycache__.
  Dug ispis: pokreći s `| tail -5`.

## Kod
- Statična stranica bez vanjskih skripti; CSP zabranjuje inline stilove (sve u style.css).
- index.html, app.js (KV.app), style.css, moduli u js/ (kv-*.js), kategorije u categories.js.
- Teme html.t-dark / t-light; veličina slova fs-l / fs-xl; smanjeno kretanje `still` (js/kv-prikaz.js).
