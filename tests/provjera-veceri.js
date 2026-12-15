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
window.KV.veceri.forEach(v => v.runde.forEach(r => {
  r.kat.forEach(k => { if(!ALL[k]){ bad++; console.log("✗ " + v.n + " · " + r.n + ": nepoznata kategorija " + k); } });
  (r.vrste || []).forEach(t => { if(!OK.has(t)){ bad++; console.log("✗ " + v.n + " · " + r.n + ": vrsta se ne vidi na projektoru: " + t); } });
  const vr = r.vrste ? new Set(r.vrste) : OK;
  const n = p.filter(q => r.kat.includes(q.category) && vr.has(q.type || "abc")).length;
  if(n < r.broj.puna){ bad++; console.log("✗ " + v.n + " · " + r.n + ": " + n + " pitanja, treba " + r.broj.puna); }
  else console.log("✓ " + v.n + " · " + r.n + ": " + n + " pitanja");
}));
console.log(bad ? "✗ Neispravnih rundi: " + bad : "✓ Sve večeri imaju dovoljno pitanja");
process.exitCode = bad ? 1 : 0;
