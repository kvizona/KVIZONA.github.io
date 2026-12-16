"use strict";
// Pozadinske ilustracije. Na početnoj se izmjenjuju svakih 20 sekundi,
// a u kvizu se prikazuje pozadina vezana uz kategoriju.
(() => {
  // Tema 2026 nema naslikanih pozadina: ostaje samo sučelje koje ostatak aplikacije poziva.
  window.KvizonaScene = {forCat(){}, rotate(){}};
  if(!window.KVIZONA_STARE_POZADINE) return;
  const SCENES = {
    vodotoranj: ["vodotoranj.svg", "Vukovarski vodotoranj"],
    velebit: ["velebit.svg", "Velebit nad Jadranom"],
    dvorac: ["dvorac.svg", "Dvorac Pejačević, Virovitica"],
    bascanska: ["bascanska.svg", "Baščanska ploča, oko 1100."],
    srebrni: ["srebrni.svg", "Srebrni, Svjetsko prvenstvo 2018."],
    arena: ["arena.svg", "Arena, Pula"],
    plitvice: ["plitvice.svg", "Plitvička jezera"],
    dubrovnik: ["dubrovnik.svg", "Dubrovačke zidine"],
    more: ["more.svg", "Jadransko more"],
    svemir: ["svemir.svg", "Noćno nebo"],
    pista: ["pista.svg", "Trkaća staza"],
    skola: ["skola.svg", "Školska ploča"],
    zagreb: ["zagreb.svg", "Zagreb, Gornji grad"],
    dvorana: ["dvorana.svg", "Sportska dvorana"],
    pozornica: ["pozornica.svg", "Pozornica"],
    advent: ["advent.svg", "Advent"],
    proljece: ["proljece.svg", "Proljetna livada"],
    dolac: ["dolac.svg", "Tržnica Dolac"],
    radionica: ["radionica.svg", "Radionica"],
    piksel: ["piksel.svg", "Pikselski svijet"],
    utvrda: ["utvrda.svg", "Stara utvrda"],
    zastave: ["zastave.svg", "Zastave"]
  };
  // Kategorija → pozadina (ostale kategorije zadrže trenutačnu sliku)
  const BY_CAT = {
    povijest: "dubrovnik", geografija: "velebit", umjetnost: "dvorac", sport: "srebrni", znanost: "svemir",
    hrvatska: "bascanska", mitologija: "arena", 
    svemir: "svemir", zivotinje: "plitvice", biljke: "plitvice", dino: "velebit", tech: "svemir",
    nogomet: "srebrni", f1: "pista", automoto: "pista",
    domovina: "vodotoranj", gastro: "more", jezik: "bascanska", jezici: "skola", engleski: "skola",
    dalmacija: "more", slavonija: "vodotoranj", istra: "arena", zagorje: "dvorac", lika: "velebit",
    cinjenice: "svemir", mozgalice: "skola", povezano: "skola",
    zagreb: "zagreb", novac: "zagreb", kosarka: "dvorana", rukomet: "dvorana",
    film: "pozornica", domace: "pozornica", glazba: "pozornica", domglazba: "pozornica", disney: "pozornica",
    bozic: "advent", uskrs: "proljece", zdravlje: "proljece", hrana: "dolac", zenski: "dolac",
    majstori: "radionica", igre: "piksel", crtici: "piksel", pokemon: "piksel",
    hp: "utvrda", tolkien: "utvrda", got: "utvrda", ww2: "utvrda", marvel: "svemir", starwars: "svemir", zastave: "zastave",
    s12: "skola", s34: "skola", s56: "skola", s78: "skola", ss12: "skola", ss34: "skola", matura: "skola"
  };
  const ROT = ["vodotoranj", "velebit", "dvorac", "bascanska", "srebrni", "arena", "plitvice", "dubrovnik", "more", "svemir", "zagreb", "dolac"];
  const A = document.getElementById("bgA"), B = document.getElementById("bgB"), cap = document.getElementById("sceneCap");
  let capT = 0;   // natpis s imenom pozadine pokaže se 5 sekundi pa nestane
  const showCap = t => { cap.textContent = t; cap.classList.remove("fade"); clearTimeout(capT); capT = setTimeout(() => cap.classList.add("fade"), 5000); };
  if(!A || !B) return;
  const r = new Uint32Array(1); crypto.getRandomValues(r);
  let i = r[0] % ROT.length, cur = ROT[i], front = A, back = B, timer = null;
  const still = (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) || document.documentElement.classList.contains("still");
  function paint(layer, key){ layer.style.backgroundImage = 'url("bg/' + SCENES[key][0] + '")'; }
  function go(key){
    if(!SCENES[key] || key === cur) return;
    cur = key; paint(back, key);
    const img = new Image(); img.src = "bg/" + SCENES[key][0];
    const swap = () => { if(cur !== key) return; back.classList.add("on"); front.classList.remove("on"); [front, back] = [back, front]; if(cap) showCap("📍 " + SCENES[key][1]); };
    if(img.complete) swap(); else img.onload = swap;
  }
  function rotate(){
    if(timer || still) return;
    timer = setInterval(() => { if(document.hidden) return; i = (i + 1) % ROT.length; go(ROT[i]); }, 20000);
  }
  paint(front, cur); front.classList.add("on"); if(cap) showCap("📍 " + SCENES[cur][1]);
  rotate();
  // Doba dana (približno za Hrvatsku): jutro, dan, zalazak, noć
  const RISE = [7.5,7.0,6.3,6.3,5.5,5.1,5.2,5.8,6.5,7.1,6.9,7.4], SET = [16.5,17.3,18.0,19.7,20.3,20.7,20.7,20.2,19.3,18.3,16.6,16.2];
  function tod(){
    const d = new Date(), h = d.getHours() + d.getMinutes()/60, m = d.getMonth();
    const t = h < RISE[m] - .5 || h >= SET[m] + .75 ? "night" : h < RISE[m] + 1.5 ? "morning" : h >= SET[m] - 1 ? "evening" : "day";
    ["morning","day","evening","night"].forEach(k => document.body.classList.toggle("tod-" + k, k === t));
  }
  tod(); setInterval(tod, 5 * 60000);
  window.KvizonaScene = {
    forCat(cat){ clearInterval(timer); timer = null; if(BY_CAT[cat]) go(BY_CAT[cat]); },
    rotate
  };
})();
