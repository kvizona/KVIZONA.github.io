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
function set(k, v){ const p = read(); p[k] = v; save(p); apply(p); draw(); if(typeof drawThemeBtn === "function") drawThemeBtn(); }
document.addEventListener("DOMContentLoaded", () => {
  if(!$("prikaz")) return;
  $("pFont").addEventListener("click", e => { const b = e.target.closest("button[data-f]"); if(b) set("font", b.dataset.f); });
  $("pTheme").addEventListener("click", e => { const b = e.target.closest("button[data-t]"); if(b) set("theme", b.dataset.t === "auto" ? undefined : b.dataset.t); });
  $("pContrast").addEventListener("change", e => set("contrast", e.target.checked));
  $("pStill").addEventListener("change", e => set("still", e.target.checked));
  $("prikazBtn").addEventListener("click", () => { draw(); window.KV.app.show("prikaz"); });
  $("pReset").addEventListener("click", () => { save({}); apply({}); draw(); });
});
// gumb za temu na početnoj: jednim dodirom tamna ↔ svijetla (polazi od trenutačno prikazane)
const NS = "http://www.w3.org/2000/svg";
const SUN = "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4";
const MOON = "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z";
const sysDark = () => !(window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches);
const isDark = () => { const t = read().theme; return t ? t === "dark" : sysDark(); };
function drawThemeBtn(){
  const b = $("themeBtn"); if(!b) return;
  const dark = isDark(), s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", dark ? SUN : MOON); s.append(p);
  b.replaceChildren(s);
  b.setAttribute("aria-label", dark ? "Prebaci na svijetlu temu" : "Prebaci na tamnu temu"); b.title = b.getAttribute("aria-label");
}
document.addEventListener("DOMContentLoaded", () => {
  const b = $("themeBtn"); if(!b) return;
  drawThemeBtn();
  b.addEventListener("click", () => { set("theme", isDark() ? "light" : "dark"); drawThemeBtn(); });
  if(window.matchMedia) matchMedia("(prefers-color-scheme: light)").addEventListener("change", drawThemeBtn);
});
window.KV = Object.assign(window.KV || {}, {prikaz: {read, apply}});
})();
