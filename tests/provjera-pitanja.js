// KVIZONA · provjera svih pitanja u pitanja.json (ista pravila kao u admin.html)
// Pokretanje: node tests/provjera-pitanja.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
var window = globalThis;
eval(fs.readFileSync(path.join(root, "categories.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "admin.js"), "utf8").match(/function check\(q, cat\)\{[\s\S]*?\n\}\n/)[0]);
const ALL = Object.assign({}, KVIZONA_CATS, KVIZONA_SCHOOL, KVIZONA_FAN, KVIZONA_THEME, KVIZONA_LOCAL);
const p = JSON.parse(fs.readFileSync(path.join(root, "pitanja.json"), "utf8"));
let bad = 0;
const seen = new Map();
p.forEach((q, i) => {
  const e = check(q, q.category);
  if(e){ bad++; console.log("✗ #" + i + " [" + q.category + "] " + q.question + " → " + e); }
  if(!ALL[q.category]){ bad++; console.log("✗ #" + i + " nepoznata kategorija: " + q.category); }
  const k = q.category + "|" + q.question + "|" + JSON.stringify(q.answers || q.items || q.pairs || q.clues || q.cols || "");
  if(seen.has(k)){ bad++; console.log("✗ #" + i + " duplikat pitanja #" + seen.get(k) + ": " + q.question); } else seen.set(k, i);
});
console.log((bad ? "✗ Neispravnih: " + bad : "✓ Sva pitanja su ispravna") + " (ukupno " + p.length + ")");
process.exitCode = bad ? 1 : 0;
