"use strict";
// KVIZONA · Adventski kalendar: od 1. do 24. prosinca svaki dan se otvara jedan prozorčić s blagdanskim pitanjem.
// Propušteni prozorčići mogu se otvoriti i kasnije; svako se pitanje odgovara jednom. Napredak se pamti u pregledniku.
(() => {
const $ = id => document.getElementById(id);
const {el, store, matches} = window.KV;
const D = [
  ["Kako se zove razdoblje priprave za Božić koje počinje četiri nedjelje prije Božića?", ["advent", "došašće"], "Advent počinje prve nedjelje nakon 26. studenoga."],
  ["Što znači latinska riječ „adventus”, po kojoj je advent dobio ime?", ["dolazak"], "Hrvatski naziv za advent je i došašće."],
  ["Koliko nedjelja ima advent?", ["4", "četiri"], "Na svaku nedjelju pali se po jedna svijeća na adventskom vijencu."],
  ["Kako se zove vijenac od zimzelenih grančica s četiri svijeće?", ["adventski vijenac", "adventski"], "Svaka svijeća označava jednu adventsku nedjelju."],
  ["Kako se zove pratilac svetog Nikole koji nestašnoj djeci donosi šibu?", ["Krampus"], "Krampus dolazi uoči blagdana svetog Nikole, 5. prosinca navečer."],
  ["Koji se svetac slavi 6. prosinca, kad djeca u očišćenim čizmicama nađu darove?", ["sveti Nikola", "Nikola", "sv. Nikola"], "Sveti Nikola bio je biskup u Miri u današnjoj Turskoj."],
  ["Koje je boje svijeća koja se na adventskom vijencu pali treće nedjelje?", ["ružičasta", "roza", "ružičaste"], "Treća nedjelja zove se Gaudete („Radujte se”)."],
  ["Kako se zove ukrašeno medeno srce iz sjeverozapadne Hrvatske, upisano na UNESCO-ov popis nematerijalne baštine?", ["licitarsko srce", "licitar", "licitari"], "Licitari su na UNESCO-ovu popisu od 2010."],
  ["Koji je hrvatski grad tri godine zaredom (2016.–2018.) proglašen najboljim adventskim odredištem u Europi?", ["Zagreb"], "Izbor je proveo portal European Best Destinations."],
  ["Kako se zove skladatelj melodije pjesme „Tiha noć” (1818.)?", ["Franz Xaver Gruber", "Gruber", "Franz Gruber"], "Tekst je napisao svećenik Joseph Mohr."],
  ["U kojoj je današnjoj državi nastala pjesma „Tiha noć”?", ["Austrija", "Austriji"], "Prvi put je izvedena u Oberndorfu kraj Salzburga."],
  ["Kako se zove tradicionalni božićni kolač od dizanog tijesta punjen mljevenim orasima?", ["orahnjača"], "Uz nju se često peče i makovnjača."],
  ["Što se tradicionalno sije na blagdan svete Lucije, 13. prosinca, da do Božića naraste?", ["pšenica", "božićna pšenica", "pšenicu"], "Zelena pšenica simbol je novog života i plodne godine."],
  ["Kako se zove prikaz Isusova rođenja s figuricama Marije, Josipa, pastira i životinja?", ["jaslice"], "Prve žive jaslice priredio je sveti Franjo Asiški 1223."],
  ["U kojem je gradu prema Bibliji rođen Isus?", ["Betlehem", "Betlehemu"], "Betlehem je južno od Jeruzalema."],
  ["Kako se zove zvijezda koja je prema Bibliji mudrace dovela do Betlehema?", ["Betlehemska zvijezda", "betlehemska", "zvijezda repatica", "repatica"], "Zato se zvijezda često stavlja na vrh božićnog drvca."],
  ["Koliko je prema predaji bilo mudraca s Istoka koji su donijeli darove?", ["3", "tri"], "Predaja ih zove Gašpar, Melkior i Baltazar."],
  ["Koji se blagdan slavi 6. siječnja, kad se spominje dolazak mudraca?", ["Sveta tri kralja", "Bogojavljenje", "Tri kralja"], "Tim blagdanom završava božićno vrijeme u narodnim običajima."],
  ["Kojega se sveca slavi 26. prosinca, dan nakon Božića?", ["sveti Stjepan", "Stjepan", "Stjepanje", "sv. Stjepan"], "Sveti Stjepan smatra se prvim kršćanskim mučenikom."],
  ["Kako se zove misa koja se služi u ponoć na Badnju večer?", ["polnoćka"], "Polnoćkom počinje proslava Božića."],
  ["Kako se zove najkraći dan u godini, oko 21. prosinca?", ["zimski solsticij", "solsticij", "kratkodnevnica", "zimski suncostaj"], "Nakon njega dani postaju sve dulji."],
  ["Kako se u narodu zove posljednji dan u godini, 31. prosinca?", ["Stara godina", "Silvestrovo", "Silvestrova"], "Ime Silvestrovo dolazi od pape svetog Silvestra, čiji je blagdan tada."],
  ["Kako se zove cjepanica koja se po starom običaju na Badnju večer unosi u kuću i pali na ognjištu?", ["badnjak"], "Po njoj je ime dobio i dan prije Božića."],
  ["Kako se zove dan prije Božića, 24. prosinca?", ["Badnjak", "Badnji dan"], "Sretan Božić! 🎄"]
];
const YEAR = new Date().getFullYear(), KEY = "kvizona_advent_" + YEAR;
const now = () => new Date();
const inSeason = () => now().getMonth() === 11;                     // cijeli prosinac
const openUpTo = () => inSeason() ? Math.min(24, now().getDate()) : 0;
const load = () => store(KEY) || {};
let cur = null;
function draw(){
  const b = $("advBtn"); if(!b) return;
  b.classList.toggle("hidden", !inSeason());
  if(!inSeason()) return;
  const st = load(), n = Object.keys(st).length;
  $("advSub").textContent = n >= 24 ? "Otvorio si sva 24 prozorčića. Sretan Božić!" : "Danas se otvara prozorčić br. " + openUpTo() + " · otvoreno " + n + "/24";
}
function grid(){
  const st = load(), box = $("advGrid"), upTo = openUpTo(); box.replaceChildren();
  for(let d = 1; d <= 24; d++){
    const b = el("button", "advwin" + (d in st ? (st[d] ? " ok" : " miss") : d <= upTo ? " ready" : " shut")); b.type = "button";
    b.append(el("b", null, String(d)), el("small", null, d in st ? (st[d] ? "✓" : "✗") : d <= upTo ? "otvori" : "🔒"));
    if(d > upTo && !(d in st)) b.disabled = true;
    b.addEventListener("click", () => openDay(d)); box.append(b);
  }
  const n = Object.keys(st).length, ok = Object.values(st).filter(Boolean).length;
  $("advInfo").textContent = "Otvoreno " + n + "/24 · točno " + ok + (upTo < 24 ? " · sljedeći prozorčić otvara se sutra" : "");
}
function open(){ $("advQ").classList.add("hidden"); grid(); window.KV.app.show("advent"); }
function openDay(d){
  const st = load(), [q, acc, ex] = D[d - 1]; cur = d;
  $("advDay").textContent = d + ". prosinca";
  $("advText").textContent = q;
  const done = d in st;
  $("advInput").value = ""; $("advInput").disabled = done; $("advGo").classList.toggle("hidden", done);
  $("advRes").className = "advres hidden";
  if(done) showRes(st[d], acc, ex);
  $("advQ").classList.remove("hidden");
  if(!done) $("advInput").focus();
  $("advQ").scrollIntoView({block: "nearest"});
}
function showRes(ok, acc, ex){
  const r = $("advRes"); r.className = "advres " + (ok ? "ok" : "bad");
  r.textContent = (ok ? "Točno! " : "Točan odgovor: " + acc[0] + ". ") + ex;
}
function answer(){
  const v = $("advInput").value.trim(); if(!v || !cur) return;
  const st = load(); if(cur in st) return;
  const [, acc, ex] = D[cur - 1], ok = matches(v, acc);
  st[cur] = ok; store(KEY, st);
  $("advInput").disabled = true; $("advGo").classList.add("hidden");
  showRes(ok, acc, ex); grid(); draw();
  const n = Object.keys(st).length;
  if(window.KV.app && window.KV.app.badge) window.KV.app.badge(s => { s.advent = Math.max(s.advent || 0, n); });
}
$("advBtn").addEventListener("click", open);
$("advGo").addEventListener("click", answer);
$("advInput").addEventListener("keydown", e => { if(e.key === "Enter") answer(); });
$("advClose").addEventListener("click", () => $("advQ").classList.add("hidden"));
draw();
window.KV = Object.assign(window.KV || {}, {advent: {open, draw, D}});
})();
