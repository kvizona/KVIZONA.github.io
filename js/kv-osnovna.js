"use strict";
// KVIZONA · Osnovna škola: izbor razreda (4.–8.) i predmeta; za 4. i 8. razred i priprema za nacionalni ispit.
(() => {
const $ = id => document.getElementById(id);
const A = () => window.KV.app;   // dijelovi iz app.js, dostupni kad se app.js učita
const {el, store, hrN} = window.KV;
const OS_SUBJ = [
  {k:"mat", n:"Matematika", i:"📐"}, {k:"hrv", n:"Hrvatski jezik", i:"📖"}, {k:"eng", n:"Engleski jezik", i:"🇬🇧"},
  {k:"pid", n:"Priroda i društvo", i:"🌱"}, {k:"pri", n:"Priroda", i:"🌿"}, {k:"bio", n:"Biologija", i:"🧬"}, {k:"kem", n:"Kemija", i:"⚗️"}, {k:"fiz", n:"Fizika", i:"🔭"},
  {k:"geo", n:"Geografija", i:"🌍"}, {k:"pov", n:"Povijest", i:"🏛️"}
];
const RAZREDI = ["4","5","6","7","8"];
const all = () => A().POOL.osnovna || [];
const brP = n => n + " " + hrN(n, "pitanje", "pitanja", "pitanja");
function draw(){
  const n = all().length;
  $("osnovnaBtn").classList.toggle("hidden", !n);
  if(n) $("osnovnaSub").textContent = "Vježba po predmetima i nacionalni ispiti, 4.–8. razred · " + brP(n);
}
function open(){
  $("osNoTimer").checked = store("kvizona_notimer") !== false;
  const box = $("osRaz"); box.replaceChildren();
  RAZREDI.forEach(r => {
    const n = all().filter(q => q.raz === r).length; if(!n) return;
    const b = el("button", "cat matcat"); b.type = "button";
    b.append(el("i", null, r + "."), el("b", null, r + ". razred"), el("small", "cnt", brP(n)));
    b.addEventListener("click", () => openRazred(r)); box.append(b);
  });
  $("osPart1").classList.remove("hidden"); $("osPart2").classList.add("hidden");
  A().show("osnovna");
}
function openRazred(r){
  const qs = all().filter(q => q.raz === r), box = $("osPred"); box.replaceChildren();
  $("osRazTitle").textContent = r + ". razred: izaberi predmet";
  OS_SUBJ.forEach(s => {
    const n = qs.filter(q => q.subj === s.k).length; if(!n) return;
    const b = el("button", "cat matcat"); b.type = "button";
    b.append(el("i", null, s.i), el("b", null, s.n), el("small", "cnt", brP(n)));
    const pl = A().progLine("osnovna:" + r + ":" + s.k); if(pl) b.append(el("small", "prog", pl));
    b.addEventListener("click", () => A().start("osnovna", s.k, r)); box.append(b);
  });
  const ni = r === "4" || r === "8";
  $("osNi").classList.toggle("hidden", !ni);
  if(ni){ $("osNi").textContent = "📝 Priprema za nacionalni ispit (" + r + ". razred)"; $("osNi").onclick = () => A().start("osnovna", "ni", r); }
  $("osAll").textContent = "🎲 Sve iz " + r + ". razreda";
  $("osAll").onclick = () => A().start("osnovna", null, r);
  $("osPart1").classList.add("hidden"); $("osPart2").classList.remove("hidden"); window.scrollTo(0, 0);
}
$("osNoTimer").addEventListener("change", e => store("kvizona_notimer", e.target.checked));
$("osnovnaBtn").addEventListener("click", open);
$("osBack").addEventListener("click", () => { $("osPart1").classList.remove("hidden"); $("osPart2").classList.add("hidden"); });
window.KV = Object.assign(window.KV || {}, {OS_SUBJ, osnovna: {draw, open}});
})();
