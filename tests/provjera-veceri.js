// KVIZONA · provjera kvizaških večeri: svaka runda u punoj verziji ima dovoljno pitanja svojih vrsta i kategorija
// Pokretanje: node tests/provjera-veceri.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
var window = globalThis;
eval(fs.readFileSync(path.join(root, "categories.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "js", "kv-veceri.js"), "utf8"));
const OK = new Set(["abc", "istina", "uljez", "upis", "tragovi", "vise", "veza", "procjena", "spoji", "redom"]);
const ALL = Object.assign({}, KVIZONA_CATS, KVIZONA_SCHOOL, KVIZONA_FAN, KVIZONA_THEME, KVIZONA_LOCAL);
const p = JSON.parse(fs.readFileSync(path.join(root, "pitanja.json"), "utf8"));
let bad = 0;
// svaka verzija (obična, božićna) i svaki uzrast Školske večeri provjerava se posebno
const check = (v, ime, runde, uz) => runde.forEach(r => {
  const kat = r.kat.map(k => k === "@" ? uz : k), subj = r.subj ? (Array.isArray(r.subj) ? r.subj : r.subj[uz]) : null;
  const dop = r.dop && r.dop[uz] ? r.dop[uz] : [];
  kat.concat(dop).forEach(k => { if(!ALL[k]){ bad++; console.log("✗ " + ime + " · " + r.n + ": nepoznata kategorija " + k); } });
  if(r.subj && !subj){ bad++; console.log("✗ " + ime + " · " + r.n + ": nema predmeta za uzrast " + uz); }
  (r.vrste || []).forEach(t => { if(!OK.has(t)){ bad++; console.log("✗ " + ime + " · " + r.n + ": vrsta se ne vidi na projektoru: " + t); } });
  const vr = r.vrste ? new Set(r.vrste) : OK;
  const ok = (q, kk) => kk.includes(q.category) && vr.has(q.type || "abc") && (!subj || subj.includes(q.subj));
  const n = p.filter(q => ok(q, kat)).length, nd = p.filter(q => ok(q, dop)).length;
  if(n + nd < r.broj.puna){ bad++; console.log("✗ " + ime + " · " + r.n + ": " + n + " pitanja, treba " + r.broj.puna); }
  else console.log("✓ " + ime + " · " + r.n + ": " + n + " pitanja" + (dop.length ? " + " + nd + " za dopunu" : ""));
});
window.KV.veceri.forEach(v => (v.uzrast ? v.uzrast.map(u => u.k) : [null]).forEach(uz => {
  const ime = v.n + (uz ? " (" + uz + ")" : "");
  check(v, ime, v.runde, uz);
  if(v.bozic) check(v, ime + " · božićna", v.bozic, uz);
}));
console.log(bad ? "✗ Neispravnih rundi: " + bad : "✓ Sve večeri imaju dovoljno pitanja");
process.exitCode = bad ? 1 : 0;
