"use strict";
// Pozadinske ilustracije. Na početnoj se izmjenjuju svakih 20 sekundi,
// a u kvizu se prikazuje pozadina vezana uz kategoriju.
(() => {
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
    skola: ["skola.svg", "Školska ploča"]
  };
  // Kategorija → pozadina (ostale kategorije zadrže trenutačnu sliku)
  const BY_CAT = {
    povijest: "dubrovnik", geografija: "velebit", umjetnost: "dvorac", sport: "srebrni", znanost: "svemir",
    hrvatska: "bascanska", mitologija: "arena", 
    svemir: "svemir", zivotinje: "plitvice", biljke: "plitvice", dino: "velebit", tech: "svemir",
    nogomet: "srebrni", f1: "pista",
    domovina: "vodotoranj", gastro: "more", jezik: "bascanska", jezici: "skola", engleski: "skola",
    dalmacija: "more", slavonija: "vodotoranj", istra: "arena", zagorje: "dvorac", lika: "velebit",
    cinjenice: "svemir", mozgalice: "skola",
    s12: "skola", s34: "skola", s56: "skola", s78: "skola", ss12: "skola", ss34: "skola", matura: "skola"
  };
  const ROT = ["vodotoranj", "velebit", "dvorac", "bascanska", "srebrni", "arena", "plitvice", "dubrovnik", "more", "svemir"];
  const A = document.getElementById("bgA"), B = document.getElementById("bgB"), cap = document.getElementById("sceneCap");
  if(!A || !B) return;
  const r = new Uint32Array(1); crypto.getRandomValues(r);
  let i = r[0] % ROT.length, cur = ROT[i], front = A, back = B, timer = null;
  const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function paint(layer, key){ layer.style.backgroundImage = 'url("bg/' + SCENES[key][0] + '")'; }
  function go(key){
    if(!SCENES[key] || key === cur) return;
    cur = key; paint(back, key);
    const img = new Image(); img.src = "bg/" + SCENES[key][0];
    const swap = () => { if(cur !== key) return; back.classList.add("on"); front.classList.remove("on"); [front, back] = [back, front]; if(cap) cap.textContent = "📍 " + SCENES[key][1]; };
    if(img.complete) swap(); else img.onload = swap;
  }
  function rotate(){
    if(timer || still) return;
    timer = setInterval(() => { if(document.hidden) return; i = (i + 1) % ROT.length; go(ROT[i]); }, 20000);
  }
  paint(front, cur); front.classList.add("on"); if(cap) cap.textContent = "📍 " + SCENES[cur][1];
  rotate();
  window.KvizonaScene = {
    forCat(cat){ clearInterval(timer); timer = null; if(BY_CAT[cat]) go(BY_CAT[cat]); },
    rotate
  };
})();
