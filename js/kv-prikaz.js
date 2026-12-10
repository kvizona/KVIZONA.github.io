"use strict";
// KVIZONA · prikaz (dostupnost): veličina slova, jači kontrast i bez animacija. Izbor se pamti u pregledniku.
// Učitava se rano (u <body>), da se postavke primijene prije crtanja stranice.
(() => {
const KEY = "kvizona_prikaz", root = document.documentElement;
const read = () => { try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch{ return {}; } };
const save = p => { try{ localStorage.setItem(KEY, JSON.stringify(p)); }catch{} };
function apply(p){
  root.classList.toggle("fs-l", p.font === "l");
  root.classList.toggle("fs-xl", p.font === "xl");
  root.classList.toggle("hc", !!p.contrast);
  root.classList.toggle("still", !!p.still);
  root.classList.toggle("t-dark", p.theme === "dark");      // tema: automatski (prema sustavu), tamna ili svijetla
  root.classList.toggle("t-light", p.theme === "light");
}
apply(read());
const $ = id => document.getElementById(id);
function draw(){
  const p = read();
  document.querySelectorAll("#pFont button").forEach(b => { const on = (p.font || "n") === b.dataset.f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  document.querySelectorAll("#pTheme button").forEach(b => { const on = (p.theme || "auto") === b.dataset.t; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
  if($("pContrast")) $("pContrast").checked = !!p.contrast;
  if($("pStill")) $("pStill").checked = !!p.still;
}
function set(k, v){ const p = read(); p[k] = v; save(p); apply(p); draw(); }
document.addEventListener("DOMContentLoaded", () => {
  if(!$("prikaz")) return;
  $("pFont").addEventListener("click", e => { const b = e.target.closest("button[data-f]"); if(b) set("font", b.dataset.f); });
  $("pTheme").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if(b) set("theme", b.dataset.t === "auto" ? undefined : b.dataset.t); });
  $("pContrast").addEventListener("change", e => set("contrast", e.target.checked));
  $("pStill").addEventListener("change", e => set("still", e.target.checked));
  $("prikazBtn").addEventListener("click", () => { draw(); window.KV.app.show("prikaz"); });
  $("pReset").addEventListener("click", () => { save({}); apply({}); draw(); });
});
window.KV = Object.assign(window.KV || {}, {prikaz: {read, apply}});
})();
