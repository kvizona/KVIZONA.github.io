"use strict";
// KVIZONA · Državna matura: izbor predmeta i razine.
(() => {
const $ = id => document.getElementById(id);
const A = () => window.KV.app;   // dijelovi iz app.js (POOL, start, show…), dostupni kad se app.js učita
const {el, store, hrN} = window.KV;
// Državna matura: zaseban ulaz s izborom predmeta (polje "subj" u pitanju).
const SUBJ = [
  {k:"mat", n:"Matematika", i:"📐", ob:1}, {k:"hrv", n:"Hrvatski jezik", i:"📖", ob:1}, {k:"eng", n:"Engleski jezik", i:"🇬🇧", ob:1},
  {k:"pov", n:"Povijest", i:"🏛️"}, {k:"geo", n:"Geografija", i:"🌍"}, {k:"bio", n:"Biologija", i:"🧬"}, {k:"kem", n:"Kemija", i:"⚗️"},
  {k:"fiz", n:"Fizika", i:"🔭"}, {k:"fil", n:"Filozofija, psihologija i sociologija", i:"🤔"}, {k:"pol", n:"Politika i gospodarstvo", i:"🏛"},
  {k:"umj", n:"Likovna i glazbena umjetnost", i:"🎨"}, {k:"lat", n:"Latinski jezik", i:"📜"}
];
const MIN_SUBJ = 8;
// Vježba bez štoperice za Maturu (uključena dok je igrač ne isključi; izbor se pamti).
$("matNoTimer").addEventListener("change", e => store("kvizona_notimer", e.target.checked));
function drawMaturaBtn(){
  const n = (A().POOL.matura||[]).length;
  $("maturaBtn").classList.toggle("hidden", !n);
  if(n) $("maturaSub").textContent = "Vježbaj po predmetima · " + n + " " + hrN(n, "pitanje", "pitanja", "pitanja") + " iz matematike, hrvatskog, engleskog i izbornih predmeta";
}
function openMatura(){
  const all = A().POOL.matura || [];
  $("matNoTimer").checked = store("kvizona_notimer") !== false;
  [["matObv", 1], ["matIzb", 0]].forEach(([id, ob]) => {
    const box = $(id); box.replaceChildren();
    SUBJ.filter(s => !!s.ob === !!ob).forEach(s => {
      const n = all.filter(q => q.subj===s.k).length; if(n < MIN_SUBJ) return;
      const b = el("button", "cat matcat"); b.type = "button";
      b.append(el("i", null, s.i), el("b", null, s.n), el("small", "cnt", n + " " + hrN(n, "pitanje", "pitanja", "pitanja")));
      const pl = A().progLine("matura:" + s.k); if(pl) b.append(el("small", "prog", pl));
      const hasRaz = all.some(q => q.subj===s.k && q.raz);
      b.addEventListener("click", () => hasRaz ? openRazine(s) : A().start("matura", s.k)); box.append(b);
    });
  });
  $("matSubj").classList.remove("hidden"); $("matLvl").classList.add("hidden");
  A().show("matura");
}
// Predmeti s dvije razine ispita (npr. matematika): izbor osnovne, više ili obiju.
const RAZ_N = {osn: "Osnovna razina", vis: "Viša razina"};
function openRazine(s){
  const qs = (A().POOL.matura || []).filter(q => q.subj===s.k), box = $("matLvlBox"); box.replaceChildren();
  $("matLvlTitle").textContent = s.i + " " + s.n + ": izaberi razinu";
  [["osn","🟢","Osnovna razina"],["vis","🔴","Viša razina"],[null,"🎯","Obje razine"]].forEach(([r, ic, nm]) => {
    const n = r ? qs.filter(q => q.raz===r).length : qs.length; if(!n) return;
    const b = el("button", "cat matcat"); b.type = "button";
    b.append(el("i", null, ic), el("b", null, nm), el("small", "cnt", n + " " + hrN(n, "pitanje", "pitanja", "pitanja")));
    b.addEventListener("click", () => A().start("matura", s.k, r)); box.append(b);
  });
  $("matSubj").classList.add("hidden"); $("matLvl").classList.remove("hidden"); window.scrollTo(0, 0);
}
$("matLvlBack").addEventListener("click", () => { $("matSubj").classList.remove("hidden"); $("matLvl").classList.add("hidden"); });
$("maturaBtn").addEventListener("click", openMatura);
$("matMix").addEventListener("click", () => A().start("matura"));
window.KV = Object.assign(window.KV || {}, {SUBJ, RAZ_N, drawMaturaBtn, openMatura});
})();
