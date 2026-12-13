"use strict";
// KVIZONA · Lanac vremena: solo igra s tri načina.
//  a) Vremenska crta: novi događaj umetni na pravo mjesto u lanac; niz traje do prve greške.
//  b) Više ili manje: od dvije stavke odaberi onu s većom brojkom; pobjednik ostaje, dolazi novi izazivač.
//  c) Procjena: 10 pitanja, upiši broj; što si bliže, to više bodova.
// Podaci su u js/kv-lanac-podaci.js (window.KV_LANAC).
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const r = a.slice(); for(let i = r.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const D = () => window.KV_LANAC || {dogadjaji: [], brojke: {}};
const TEME = {sve: "🌍 Sve pomiješano", s: "🏛️ Svijet", h: "🇭🇷 Hrvatska", i: "💡 Izumi i znanost", p: "🏅 Sport", f: "🎬 Film i glazba"};
const BEST = "kvizona_lanac";
const SITE = location.origin + location.pathname.replace(/index\.html$/, "");
let L = null;   // stanje igre

const store = (k, v) => { try{ if(v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); }catch{ return null; } };
const best = () => store(BEST) || {};
function saveBest(key, val){ const b = best(); if(!(b[key] >= val)){ b[key] = val; store(BEST, b); return true; } return false; }
const godina = y => y < 0 ? (-y) + ". pr. Kr." : y + ".";
const broj = v => v.toLocaleString("hr-HR", {maximumFractionDigits: 2});
function part(id){ ["lnSet", "lnCrta", "lnVm", "lnPr", "lnEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function msg(t){ $("lnMsg").textContent = t || ""; }

// ---------- početni zaslon ----------
function open(){
  window.KV.app.show("lanac"); part("lnSet"); msg("");
  const t = $("lnTeme"); t.replaceChildren();
  Object.keys(TEME).forEach(k => { const b = el("button", "chip" + (k === "sve" ? " on" : ""), TEME[k]); b.type = "button"; b.dataset.t = k;
    b.addEventListener("click", () => { t.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === b)); }); t.append(b); });
  const b = best();
  $("lnBest").textContent = "Najbolje: vremenska crta " + (b.crta || 0) + " · više ili manje " + (b.vm || 0) + " · procjena " + (b.pr || 0) + " b";
}
const tema = () => ($("lnTeme").querySelector(".chip.on") || {}).dataset?.t || "sve";

// ---------- a) vremenska crta ----------
function crtaStart(){
  const t = tema(), all = D().dogadjaji.filter(d => t === "sve" || d[2] === t);
  if(all.length < 10) return msg("Za ovu temu još nema dovoljno događaja.");
  const deck = shuffle(all);
  L = {mode: "crta", tema: t, deck, line: [deck.pop()], cur: deck.pop(), n: 0};
  part("lnCrta"); crtaDraw();
}
function crtaDraw(wrong){
  $("lnCrtaInfo").textContent = "Složeno: " + L.n;
  $("lnKarta").textContent = L.cur[0];
  const box = $("lnLanac"); box.replaceChildren();
  const gap = i => { const b = el("button", "lngap", "＋ ovdje"); b.type = "button"; b.setAttribute("aria-label", "Umetni " + (i === 0 ? "na početak" : i === L.line.length ? "na kraj" : "između " + godina(L.line[i - 1][1]) + " i " + godina(L.line[i][1])));
    b.disabled = !!wrong; b.addEventListener("click", () => crtaPlace(i)); return b; };
  box.append(gap(0));
  L.line.forEach((d, i) => {
    const k = el("div", "lnkarika" + (wrong && wrong.ok === d ? " ok" : ""));
    k.append(el("b", "lngod", godina(d[1])), el("span", null, d[0])); box.append(k); box.append(gap(i + 1));
  });
}
function crtaPlace(i){
  const y = L.cur[1], prev = L.line[i - 1], next = L.line[i];
  const ok = (!prev || prev[1] <= y) && (!next || y <= next[1]);
  if(ok){
    L.line.splice(i, 0, L.cur); L.n++;
    if(!L.deck.length) return end("Složio si sve događaje iz ove teme! 🎉");
    L.cur = L.deck.pop(); return crtaDraw();
  }
  // pogreška: pokaži gdje je karta trebala stajati
  let j = L.line.findIndex(d => d[1] > y); if(j < 0) j = L.line.length;
  L.line.splice(j, 0, L.cur); crtaDraw({ok: L.cur});
  $("lnKarta").textContent = "✗ " + L.cur[0] + " (" + godina(y) + ")";
  setTimeout(() => end(), 1600);
}

// ---------- b) više ili manje ----------
function vmGroup(skip){
  const B = D().brojke, keys = Object.keys(B).filter(k => k !== skip && B[k].stavke.length >= 4);
  const k = pick(keys); return {k, left: shuffle(B[k].stavke)};
}
function vmStart(){
  const g = vmGroup();
  L = {mode: "vm", g, a: g.left.pop(), b: g.left.pop(), n: 0, open: true};
  part("lnVm"); vmDraw();
}
function vmDraw(show){
  const B = D().brojke[L.g.k];
  $("lnVmInfo").textContent = "Niz: " + L.n;
  $("lnVmQ").textContent = B.vise;
  [["lnVmA", L.a], ["lnVmB", L.b]].forEach(([id, s]) => {
    const b = $(id); b.replaceChildren(el("b", null, s[0]));
    if(show) b.append(el("span", "lnvmbroj", broj(s[1]) + " " + B.jed));
    b.disabled = !!show; b.classList.remove("ok", "bad");
  });
  $("lnVmIzvor").textContent = "Izvor: " + B.izvor;
}
function vmPick(side){
  if(!L || !L.open) return;
  const mine = side === "a" ? L.a : L.b, other = side === "a" ? L.b : L.a;
  const ok = mine[1] >= other[1];
  L.open = false; vmDraw(true);
  $(side === "a" ? "lnVmA" : "lnVmB").classList.add(ok ? "ok" : "bad");
  if(!ok) return setTimeout(() => end(), 1800);
  L.n++;
  setTimeout(() => {
    const win = mine[1] >= other[1] ? mine : other;
    if(!L.g.left.length){ L.g = vmGroup(L.g.k); L.a = L.g.left.pop(); }
    else L.a = win;
    L.b = L.g.left.pop(); L.open = true; vmDraw();
  }, 1100);
}

// ---------- c) procjena ----------
const PR_N = 10;
function prStart(){
  const B = D().brojke, all = [];
  Object.keys(B).forEach(k => B[k].stavke.forEach(s => all.push([k, s])));
  L = {mode: "pr", qs: shuffle(all).slice(0, PR_N), i: 0, score: 0, best5: false, open: true};
  part("lnPr"); prDraw();
}
function prDraw(){
  const [k, s] = L.qs[L.i], B = D().brojke[k];
  $("lnPrInfo").textContent = "Pitanje " + (L.i + 1) + " / " + PR_N + " · " + L.score + " b";
  $("lnPrQ").textContent = B.proc.replace("{x}", s[0]);
  $("lnPrJed").textContent = B.jed;
  $("lnPrIn").value = ""; $("lnPrIn").disabled = false; $("lnPrOk").classList.remove("hidden");
  $("lnPrFb").classList.add("hidden"); $("lnPrNext").classList.add("hidden");
  L.open = true; $("lnPrIn").focus();
}
// prihvaća 1.234.567, 1 234 567 i 12,5
function parseBroj(t){
  let s = String(t).trim().replace(/\s/g, "");
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "");
  s = s.replace(",", ".");
  const v = Number(s); return isFinite(v) && s !== "" ? v : null;
}
function prAnswer(){
  if(!L || !L.open) return;
  const g = parseBroj($("lnPrIn").value);
  if(g === null || g < 0) return void ($("lnPrFb").textContent = "Upiši broj, npr. 1234 ili 12,5.", $("lnPrFb").classList.remove("hidden"));
  const [k, s] = L.qs[L.i], v = s[1], B = D().brojke[k];
  const e = Math.abs(g - v) / v, pts = e <= 0.05 ? 100 : Math.max(0, Math.round(100 * (1 - e)));
  if(e <= 0.05) L.best5 = true;
  L.score += pts; L.open = false;
  const fb = $("lnPrFb");
  fb.textContent = "Točno: " + broj(v) + " " + B.jed + ". " + (e < 0.005 ? "Pogodak u broj! " : "Promašio si za " + Math.round(e * 100) + " %. ") + "+" + pts + " b · Izvor: " + B.izvor;
  fb.classList.remove("hidden"); $("lnPrIn").disabled = true; $("lnPrOk").classList.add("hidden");
  $("lnPrNext").textContent = L.i + 1 >= PR_N ? "🏁 Rezultat" : "Sljedeće pitanje →";
  $("lnPrNext").classList.remove("hidden"); $("lnPrNext").focus();
}
function prNext(){ if(!L || L.open) return; L.i++; if(L.i >= PR_N) return end(); prDraw(); }

// ---------- kraj ----------
function end(note){
  const m = L.mode, val = m === "pr" ? L.score : L.n;
  const rec = saveBest(m, val);
  const naziv = {crta: "Vremenska crta", vm: "Više ili manje", pr: "Procjena"}[m];
  $("lnEndT").textContent = naziv;
  $("lnEndS").textContent = m === "pr" ? L.score + " bodova od " + PR_N * 100 : (m === "crta" ? "Složio si " + L.n + " događaja" : "Niz od " + L.n + " točnih");
  $("lnEndN").textContent = (note ? note + " " : "") + (rec && val > 0 ? "Novi osobni rekord! 🏆" : "Najbolje dosad: " + (best()[m] || 0));
  L.share = "Kvizona ⏳ Lanac vremena · " + naziv + ": " + (m === "pr" ? L.score + "/" + PR_N * 100 + " bodova" : m === "crta" ? L.n + " složenih događaja" : "niz od " + L.n) + "\n" + SITE;
  $("lnShareMsg").classList.add("hidden");
  part("lnEnd");
  const n = L.n, b5 = L.best5;
  if(window.KV.app.badge) window.KV.app.badge(s => { s.lanac = (s.lanac || 0) + 1; if(m === "crta" && n >= 20) s.vrem20 = true; if(m === "pr" && b5) s.proc5 = true; });
}
async function share(){
  if(!L || !L.share) return;
  try{ if(navigator.share){ await navigator.share({text: L.share}); return; } await navigator.clipboard.writeText(L.share); $("lnShareMsg").textContent = "Kopirano! Zalijepi u WhatsApp, Viber ili poruku."; }
  catch(e){ if(e && e.name === "AbortError") return; $("lnShareMsg").textContent = L.share; }
  $("lnShareMsg").classList.remove("hidden");
}
function again(){ if(!L) return open(); ({crta: crtaStart, vm: vmStart, pr: prStart})[L.mode](); }

document.addEventListener("DOMContentLoaded", () => {
  if(!$("lanac")) return;
  $("lanacBtn").addEventListener("click", open);
  $("lnCrtaBtn").addEventListener("click", crtaStart);
  $("lnVmBtn").addEventListener("click", vmStart);
  $("lnPrBtn").addEventListener("click", prStart);
  $("lnVmA").addEventListener("click", () => vmPick("a"));
  $("lnVmB").addEventListener("click", () => vmPick("b"));
  $("lnPrOk").addEventListener("click", prAnswer);
  $("lnPrIn").addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); L && L.open ? prAnswer() : prNext(); } });
  $("lnPrNext").addEventListener("click", prNext);
  $("lnAgain").addEventListener("click", again);
  $("lnMenu").addEventListener("click", open);
  $("lnShare").addEventListener("click", share);
  $("lanac").querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => { L = null; }));
});
})();
