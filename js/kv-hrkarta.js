"use strict";
// KVIZONA · Karta Hrvatske: pronađi grad, otok, planinu ili znamenitost klikom na kartu.
// Bodovi: do 15 km 10 bodova, do 20 km 5 bodova, dalje 0. Krug ima 10 mjesta zadane težine.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, a) => { const e = document.createElementNS(NS, tag); for(const k in a) e.setAttribute(k, a[k]); return e; };
// projekcija iste slike karte (bg/karta-hr.webp, 1000 × 967 px): ekvidistantna uz faktor cos(44,4°)
const PR = {lon0: 13.30, lat1: 46.62, c: Math.cos(44.4 * Math.PI / 180), w: 1000, h: 967};
PR.k = PR.w / ((19.55 - 13.30) * PR.c);
const toXY = (la, lo) => [(lo - PR.lon0) * PR.c * PR.k, (PR.lat1 - la) * PR.k];
const toLL = (x, y) => [PR.lat1 - y / PR.k, PR.lon0 + x / (PR.c * PR.k)];
function km(a, b){   // udaljenost dviju točaka [šir, duž] u km
  const r = Math.PI / 180, dla = (b[0] - a[0]) * r, dlo = (b[1] - a[1]) * r;
  const h = Math.sin(dla / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dlo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
// najbliža točka na izlomljenoj liniji: za planinu se računa hrbat, za otok njegova os
function inside(g, ring){
  let c = false;
  for(let i = 0, j = ring.length - 1; i < ring.length; j = i++){
    const [yi, xi] = ring[i], [yj, xj] = ring[j];
    if((yi > g[0]) !== (yj > g[0]) && g[1] < (xj - xi) * (g[0] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function nearest(g, pts, area){
  if(area){ if(inside(g, pts)) return {d: 0, p: g}; pts = pts.concat([pts[0]]); }   // područje: unutra je pogodak, inače do obruba
  if(pts.length === 1) return {d: km(g, pts[0]), p: pts[0]};
  const c = Math.cos(g[0] * Math.PI / 180), X = p => [p[1] * c * 111.32, p[0] * 110.57], G = X(g);
  let best = null;
  for(let i = 0; i < pts.length - 1; i++){
    const A = X(pts[i]), B = X(pts[i + 1]), dx = B[0] - A[0], dy = B[1] - A[1];
    const u = Math.max(0, Math.min(1, ((G[0] - A[0]) * dx + (G[1] - A[1]) * dy) / (dx * dx + dy * dy || 1)));
    const q = [pts[i][0] + u * (pts[i + 1][0] - pts[i][0]), pts[i][1] + u * (pts[i + 1][1] - pts[i][1])], d = km(g, q);
    if(!best || d < best.d) best = {d, p: q};
  }
  return best;
}
const FULL = 15, HALF = 20, ROUNDS = 10;
const LEVELS = [[1, "🟢 Lako", "veći gradovi, veliki otoci i najpoznatija mjesta"], [2, "🟡 Srednje", "manji gradovi, otoci, planine i parkovi"], [3, "🔴 Teško", "mala mjesta, otočići, vrhovi i skrivene znamenitosti"]];
const SEEN = "kvizona_hrkarta_vidjeno", BEST = "kvizona_hrkarta";
const read = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) || d; }catch{ return d; } };
const save = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} };
let S = null, svg = null;

function part(id){ ["hkSet", "hkPlay", "hkEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function open(){
  S = null; part("hkSet");
  const best = read(BEST, {}), box = $("hkLevels"); box.replaceChildren();
  LEVELS.forEach(([lv, name, desc]) => {
    const b = el("button", "mode hklevel"); b.type = "button";
    b.append(el("b", null, name), el("span", null, desc + (best[lv] != null ? " · najbolje " + best[lv] + "/100" : "")));
    b.addEventListener("click", () => begin(lv)); box.append(b);
  });
  window.KV.app.show("hrkarta");
}
function begin(lv){
  const all = (window.KVIZONA_HR_MJESTA || []).filter(m => m[2] === lv);
  const seen = new Set(read(SEEN, []));
  let fresh = all.filter(m => !seen.has(m[0]));
  if(fresh.length < ROUNDS){ fresh = all; all.forEach(m => seen.delete(m[0])); }
  const list = fresh.slice().sort(() => Math.random() - 0.5).slice(0, ROUNDS);
  list.forEach(m => seen.add(m[0])); save(SEEN, [...seen].slice(-400));
  S = {lv, list, i: 0, score: 0, res: [], open: false, zoom: false};
  part("hkPlay"); setZoom(false); round();
}
function setZoom(z){ if(S) S.zoom = z; $("hkMap").classList.toggle("zoom", z); $("hkZoom").textContent = z ? "🔍 Smanji kartu" : "🔍 Povećaj kartu"; }
function round(){
  const m = S.list[S.i]; S.open = true;
  $("hkInfo").textContent = (S.i + 1) + " / " + ROUNDS + " · " + S.score + " b";
  $("hkTarget").textContent = m[0]; $("hkKind").textContent = m[1];
  $("hkFb").className = "hkfb hidden"; $("hkFb").replaceChildren();
  $("hkNext").classList.add("hidden");
  svg.replaceChildren();
}
function mark(cls, x, y, r){ svg.append(svgEl("circle", {cx: x, cy: y, r, class: cls})); }
function guess(ev){
  if(!S || !S.open) return;
  const img = $("hkImg"), rc = img.getBoundingClientRect();
  const x = (ev.clientX - rc.left) / rc.width * PR.w, y = (ev.clientY - rc.top) / rc.height * PR.h;
  if(x < 0 || y < 0 || x > PR.w || y > PR.h) return;
  S.open = false;
  const m = S.list[S.i], g = toLL(x, y);
  const best = nearest(g, m[3], m[4] === "područje");   // najbliža točka na liniji (planine, otoci) ili sama točka
  const d = Math.round(best.d), pts = d <= FULL ? 10 : d <= HALF ? 5 : 0;
  S.score += pts; S.res.push({n: m[0], d, pts});
  const [tx, ty] = toXY(best.p[0], best.p[1]), sc = S.zoom ? 0.55 : 1.4;   // na povećanoj karti manje oznake
  // krug od 15 km oko točnog mjesta, crta od pokušaja do mjesta, oznake
  if(m[3].length > 1)   // planina, otok ili poluotok: prikaži cijelu liniju
    svg.append(svgEl(m[4] === "područje" ? "polygon" : "polyline", {points: m[3].map(p => toXY(p[0], p[1]).join(",")).join(" "), class: m[4] === "područje" ? "hkarea" : "hkridge"}));
  svg.append(svgEl("circle", {cx: tx, cy: ty, r: FULL * PR.k / 111.2, class: "hkzone"}));
  svg.append(svgEl("line", {x1: x, y1: y, x2: tx, y2: ty, class: "hkline"}));
  mark("hkme", x, y, 7 * sc); mark("hkok", tx, ty, 8 * sc);
  const [lx, ly] = m[3].length > 1 ? toXY(m[3][Math.floor(m[3].length / 2)][0], m[3][Math.floor(m[3].length / 2)][1]) : [tx, ty];
  const lbl = svgEl("text", {x: lx, y: ly - 16 * sc, class: "hklbl" + (S.zoom ? "" : " big"), "text-anchor": "middle"}); lbl.textContent = m[0]; svg.append(lbl);
  const fb = $("hkFb"); fb.className = "hkfb " + (pts === 10 ? "ok" : pts ? "mid" : "bad");
  fb.append(el("b", null, (pts === 10 ? "🎯 Pogodak! " : pts ? "👍 Blizu! " : "✕ Promašaj. ") + (d < 1 ? "Točno na mjestu" : "Udaljenost: " + d + " km") + " · +" + pts + " b"));
  $("hkInfo").textContent = (S.i + 1) + " / " + ROUNDS + " · " + S.score + " b";
  S.i++;
  $("hkNext").textContent = S.i >= ROUNDS ? "🏁 Rezultat" : "Sljedeće mjesto →";
  $("hkNext").classList.remove("hidden");
}
function next(){ if(!S || S.open) return; if(S.i >= ROUNDS) return end(); round(); }
function end(){
  part("hkEnd");
  $("hkScore").textContent = S.score + " / 100";
  const hits = S.res.filter(r => r.pts === 10).length;
  $("hkSum").textContent = "Pogodaka unutar " + FULL + " km: " + hits + " od " + ROUNDS + " · " + LEVELS[S.lv - 1][1];
  const box = $("hkList"); box.replaceChildren();
  S.res.forEach(r => { const li = el("li", r.pts === 10 ? "ok" : r.pts ? "mid" : "bad"); li.append(el("span", null, r.n), el("b", null, r.d + " km · " + r.pts + " b")); box.append(li); });
  const best = read(BEST, {}); if(!(best[S.lv] >= S.score)){ best[S.lv] = S.score; save(BEST, best); }
  const sc = S.score, lv = S.lv;
  if(window.KV.app.badge) window.KV.app.badge(s => { s.hrk = (s.hrk || 0) + 1; if(sc >= 80 && lv === 3) s.hrk3 = true; });
}

document.addEventListener("DOMContentLoaded", () => {
  if(!$("hrkarta")) return;
  svg = svgEl("svg", {viewBox: "0 0 " + PR.w + " " + PR.h, class: "hksvg", "aria-hidden": "true"});
  $("hkMap").append(svg);
  $("hrkBtn").addEventListener("click", open);
  $("hkImg").addEventListener("click", guess);
  $("hkNext").addEventListener("click", next);
  $("hkZoom").addEventListener("click", () => setZoom(!(S && S.zoom)));
  $("hkAgain").addEventListener("click", open);
});
})();
