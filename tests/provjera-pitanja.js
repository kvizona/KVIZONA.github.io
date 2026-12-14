// KVIZONA · provjera svih pitanja u pitanja.json (ista pravila kao u admin.html)
// Pokretanje: node tests/provjera-pitanja.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
var window = globalThis;
eval(fs.readFileSync(path.join(root, "categories.js"), "utf8"));
eval(fs.readFileSync(path.join(root, "admin.js"), "utf8").match(/function check\(q, cat\)\{[\s\S]*?\n\}\n/)[0]);
const ALL = Object.assign({}, KVIZONA_CATS, KVIZONA_SCHOOL, KVIZONA_FAN, KVIZONA_THEME, KVIZONA_LOCAL);
const p = JSON.parse(fs.readFileSync(path.join(root, "pitanja.json"), "utf8"));
// Škola po razredima: svako pitanje ima predmet (subj) i težinu (tez 1–3); Osnovna škola: razred 4–8.
const SKOLA = ["s12", "s34", "s56", "s78", "ss12", "ss34"];
const PREDMETI = ["mat", "hrv", "eng", "pid", "pri", "bio", "kem", "fiz", "geo", "pov", "inf", "teh", "umj", "lik", "glaz", "pol", "fil", "lat", "vjer", "tzk"];
function extra(q){
  if(SKOLA.includes(q.category)){
    if(![1, 2, 3].includes(q.tez)) return "tez mora biti 1, 2 ili 3";
    if(!PREDMETI.includes(q.subj)) return "nepoznat predmet (subj): " + q.subj;
    if(q.category === "s12" && q.type === "upis" && q.answers[0].length > 12) return "u 1.–2. razredu upis traži samo broj ili kratku riječ (do 12 znakova)";
  }
  if(q.category === "osnovna" && !["4", "5", "6", "7", "8"].includes(q.raz)) return "raz mora biti \"4\"–\"8\"";
  return null;
}
let bad = 0;
const seen = new Map();
p.forEach((q, i) => {
  const e = check(q, q.category);
  if(e){ bad++; console.log("✗ #" + i + " [" + q.category + "] " + q.question + " → " + e); }
  if(!ALL[q.category]){ bad++; console.log("✗ #" + i + " nepoznata kategorija: " + q.category); }
  const e2 = extra(q);
  if(e2){ bad++; console.log("✗ #" + i + " [" + q.category + "] " + q.question + " → " + e2); }
  const k = q.category + "|" + q.question + "|" + JSON.stringify(q.answers || q.items || q.pairs || q.clues || q.cols || "");
  if(seen.has(k)){ bad++; console.log("✗ #" + i + " duplikat pitanja #" + seen.get(k) + ": " + q.question); } else seen.set(k, i);
});
console.log((bad ? "✗ Neispravnih: " + bad : "✓ Sva pitanja su ispravna") + " (ukupno " + p.length + ")");
process.exitCode = bad ? 1 : 0;
