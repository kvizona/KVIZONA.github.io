// KVIZONA · provjera nove datoteke pitanja prije ubacivanja u bazu
// Pokretanje: node tests/duplikati.js nova-pitanja.json
// Datoteka je popis pitanja (JSON), svako s poljem category, kao u pitanja.json.
// Ispisuje samo ono što treba pogledati:
//   ✗ neispravno   – pitanje ne prolazi ista pravila kao u admin.html
//   = već u bazi   – isto pitanje i isti odgovori u istoj kategoriji (SQL bi ga preskočio)
//   ≈ slično       – isti tekst pitanja (bez obzira na velika slova, kvačice i interpunkciju) već postoji
//   ⧉ dvaput       – isto pitanje dvaput u novoj datoteci
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
var window = globalThis;
eval(fs.readFileSync(path.join(root, "categories.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "admin.js"), "utf8").match(/function check\(q, cat\)\{[\s\S]*?\n\}\n/)[0]);
const ALL = Object.assign({}, KVIZONA_CATS, KVIZONA_SCHOOL, KVIZONA_FAN, KVIZONA_THEME, KVIZONA_LOCAL);

const file = process.argv[2];
if(!file){ console.log("Upotreba: node tests/duplikati.js nova-pitanja.json"); process.exit(2); }
let nova;
try { nova = JSON.parse(fs.readFileSync(file, "utf8")); }
catch(e){ console.log("✗ Datoteka se ne može pročitati kao JSON: " + e.message); process.exit(2); }
if(!Array.isArray(nova)){ console.log("✗ Datoteka mora biti popis pitanja: [ {...}, {...} ]"); process.exit(2); }

const baza = JSON.parse(fs.readFileSync(path.join(root, "pitanja.json"), "utf8"));
const odg = q => JSON.stringify(q.answers || q.pairs || q.items || null);   // kao coalesce(answers, pairs, items) u SQL-u
const tocno = q => q.category + "|" + q.question + "|" + odg(q);
const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();

const uBazi = new Set(baza.map(tocno));
const slicno = new Map();
baza.forEach(q => { const k = norm(q.question); if(k && !slicno.has(k)) slicno.set(k, q); });

let los = 0, isto = 0, sl = 0, dva = 0;
const vidjeno = new Map();
nova.forEach((q, i) => {
  const br = "#" + (i + 1) + " [" + q.category + "] " + q.question;
  const e = !ALL[q.category] ? "nepoznata kategorija" : check(q, q.category);
  if(e){ los++; console.log("✗ neispravno  " + br + " → " + e); }
  const k = norm(q.question);
  if(vidjeno.has(k)){ dva++; console.log("⧉ dvaput     " + br + " (isto kao #" + vidjeno.get(k) + ")"); }
  else vidjeno.set(k, i + 1);
  if(uBazi.has(tocno(q))){ isto++; console.log("= već u bazi " + br); return; }
  const s = slicno.get(k);
  if(s){ sl++; console.log("≈ slično     " + br + "\n                u bazi [" + s.category + "]: " + s.question + " → " + odg(s)); }
});

const novih = nova.length - isto;
console.log("\nUkupno " + nova.length + ": nije u bazi " + novih + " (od toga sličnih " + sl + "), već u bazi " + isto +
  ", dvaput u datoteci " + dva + ", neispravnih " + los + ".");
process.exit(los ? 1 : 0);
