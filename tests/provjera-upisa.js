// KVIZONA · provjera blaže provjere upisa u aplikaciji (js/kv-osnova.js), na primjerima iz tests/upis-primjeri.json.
// Iste primjere provjerava i server (tests/test_server.py), pa aplikacija i server moraju odlučiti isto.
// Pokretanje: node tests/provjera-upisa.js
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
global.window = {};
eval(fs.readFileSync(path.join(root, "js/kv-osnova.js"), "utf8"));
const {matches, nearMiss, setKnown} = window.KV;
setKnown(JSON.parse(fs.readFileSync(path.join(root, "pitanja.json"), "utf8")));   // poznati pojmovi, kao u aplikaciji
const P = JSON.parse(fs.readFileSync(path.join(__dirname, "upis-primjeri.json"), "utf8"));
let bad = 0;
const chk = (name, list, fn, want) => list.forEach(([v, acc, cat]) => {
  if(fn(v, acc, cat || undefined) !== want){ bad++; console.log("✗ " + name + ": „" + v + "” → " + JSON.stringify(acc) + (cat ? " [" + cat + "]" : "")); }
});
chk("treba proći", P.prolazi, matches, true);
chk("treba pasti", P.pada, matches, false);
chk("treba biti skoro", P.skoro, nearMiss, true);
chk("ne smije biti skoro", P.nije_skoro, nearMiss, false);
const n = P.prolazi.length + P.pada.length + P.skoro.length + P.nije_skoro.length;
if(bad){ console.log("✗ Neispravno: " + bad + " od " + n); process.exit(1); }
console.log("✓ Provjera upisa: svih " + n + " primjera je ispravno");
