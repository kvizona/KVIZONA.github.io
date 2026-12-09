"use strict";
// KVIZONA · Karta svijeta: pronađi zadanu državu na karti
(() => {
const MAP = window.KVIZONA_MAP, G = window.KvizonaGames;
if(!MAP || !G) return;
const $ = id => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for(const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const REGIONS = [["svijet","🌍 Cijeli svijet"],["EU","🇪🇺 Europa"],["AF","🌍 Afrika"],["AZ","🌏 Azija"],["SA","🌎 Sjeverna i Srednja Amerika"],["JA","🌎 Južna Amerika"],["OC","🏝️ Oceanija"]];
const ROUNDS = 10, PTS = [10, 6, 3];
const SITE = location.origin + location.pathname.replace(/index\.html$/, "");
const shuffle = a => { const r = a.slice(); for(let i = r.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

let svg, gLand, gLabel, view, home, paths = [], st = null;
let nextT = 0; // zakašnjeli prijelaz na sljedeću državu; poništava se pri izlasku i novom početku

// ---------- crtanje karte ----------
function build(){
  const box = $("mapBox"); box.replaceChildren();
  svg = svgEl("svg", {viewBox: "0 0 " + MAP.w + " " + MAP.h, class: "wmap", role: "img", "aria-label": "Karta svijeta"});
  const defs = svgEl("defs", {});
  const grad = svgEl("radialGradient", {id: "oceanG", cx: "50%", cy: "45%", r: "75%"});
  grad.append(svgEl("stop", {offset: "0%", "stop-color": "#dff1fb"}), svgEl("stop", {offset: "100%", "stop-color": "#a9d3ee"}));
  defs.append(grad); svg.append(defs);
  svg.append(svgEl("path", {d: MAP.sphere, class: "ocean"}));
  svg.append(svgEl("path", {d: MAP.grat, class: "grat"}));
  gLand = svgEl("g", {}); gLabel = svgEl("g", {class: "labels"});
  const gDots = svgEl("g", {}), gHit = svgEl("g", {class: "hits"});
  paths = MAP.c.map((c, i) => {
    const cls = "land t" + (hash(c.n) % 5) + (c.p ? "" : " np");
    if(c.pt){
      // male države: vidljivi kružić + veći nevidljivi krug (ispod kopna) za lakši dodir
      const d = svgEl("circle", {cx: c.m[0], cy: c.m[1], r: 2, class: cls + " dot", "data-i": i, "vector-effect": "non-scaling-stroke"});
      const h = svgEl("circle", {cx: c.m[0], cy: c.m[1], r: 5, class: "hit", "data-i": i});
      gDots.append(d); gHit.append(h); return d;
    }
    const p = svgEl("path", {d: c.d, class: cls, "data-i": i, "vector-effect": "non-scaling-stroke"});
    gLand.append(p); return p;
  });
  svg.append(gHit, gLand, gDots, gLabel); // dodir oko kružića radi samo na moru, ne prekriva susjedne države
  box.append(svg);
  bindPanZoom();
}
function hash(s){ let h = 0; for(const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
function fit(b){
  const r = svg.clientWidth / Math.max(1, svg.clientHeight) || 2;
  let [x, y, w, h] = b, pad = 1.04;
  w *= pad; h *= pad; x -= w * (pad - 1) / 2; y -= h * (pad - 1) / 2;
  if(w / h < r){ const nw = h * r; x -= (nw - w) / 2; w = nw; } else { const nh = w / r; y -= (nh - h) / 2; h = nh; }
  return [x, y, w, h];
}
function setView(v){
  view = v; svg.setAttribute("viewBox", v.join(" "));
  const fs = (Math.min(v[2], v[3] * 2) / 30).toFixed(2);
  gLabel.querySelectorAll("text").forEach(t => t.setAttribute("font-size", fs));
  const r = Math.min(v[2], v[3] * 2) / 85;
  svg.querySelectorAll("circle.dot").forEach(c => c.setAttribute("r", r.toFixed(2)));
  svg.querySelectorAll("circle.hit").forEach(c => c.setAttribute("r", (r * 2.6).toFixed(2)));
}
function clampView(v){
  let [x, y, w, h] = v;
  w = Math.min(Math.max(w, 25), Math.max(MAP.w, home[2])); h = w * home[3] / home[2];
  x = Math.min(Math.max(x, Math.min(-w * 0.3, home[0])), Math.max(MAP.w - w * 0.7, home[0])); y = Math.min(Math.max(y, Math.min(-h * 0.3, home[1])), Math.max(MAP.h - h * 0.7, home[1]));
  return [x, y, w, h];
}
function zoomAt(f, cx, cy){
  const [x, y, w, h] = view;
  if(cx === undefined){ cx = x + w / 2; cy = y + h / 2; }
  const nw = w * f, nh = h * f;
  setView(clampView([cx - (cx - x) * f, cy - (cy - y) * f, nw, nh]));
}
function toMap(clientX, clientY){
  const r = svg.getBoundingClientRect();
  return [view[0] + (clientX - r.left) / r.width * view[2], view[1] + (clientY - r.top) / r.height * view[3]];
}
function bindPanZoom(){
  const pts = new Map(); let moved = 0, start = null, pinch = null;
  svg.addEventListener("pointerdown", e => { svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; start = {x: e.clientX, y: e.clientY, v: view.slice()};
    if(pts.size === 2){ const [a, b] = [...pts.values()]; pinch = {d: Math.hypot(a[0] - b[0], a[1] - b[1]), v: view.slice(), c: toMap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)}; } });
  svg.addEventListener("pointermove", e => {
    if(!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    const r = svg.getBoundingClientRect();
    if(pts.size === 2 && pinch){
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      const f = pinch.d / d, [x, y, w, h] = pinch.v, [cx, cy] = pinch.c;
      setView(clampView([cx - (cx - x) * f, cy - (cy - y) * f, w * f, h * f])); moved = 99; return;
    }
    if(pts.size === 1 && start){
      const dx = e.clientX - start.x, dy = e.clientY - start.y; moved = Math.max(moved, Math.hypot(dx, dy));
      if(moved > 6) setView(clampView([start.v[0] - dx / r.width * start.v[2], start.v[1] - dy / r.height * start.v[3], start.v[2], start.v[3]]));
    }
  });
  const up = e => {
    const tap = pts.size === 1 && moved <= 6;
    pts.delete(e.pointerId); if(pts.size < 2) pinch = null;
    if(pts.size === 1){ const [p] = [...pts.values()]; start = {x: p[0], y: p[1], v: view.slice()}; }
    if(tap && e.type === "pointerup"){
      const t = document.elementFromPoint(e.clientX, e.clientY);
      if(t && t.dataset && t.dataset.i !== undefined) pick(Number(t.dataset.i));
    }
  };
  svg.addEventListener("pointerup", up); svg.addEventListener("pointercancel", up);
  svg.addEventListener("wheel", e => { e.preventDefault(); const [cx, cy] = toMap(e.clientX, e.clientY); zoomAt(e.deltaY > 0 ? 1.2 : 1 / 1.2, cx, cy); }, {passive: false});
}

// ---------- igra ----------
function targetsFor(reg){
  return MAP.c.map((c, i) => i).filter(i => MAP.c[i].p && (reg === "svijet" || MAP.c[i].c === reg));
}
function drz(n){ const a = n % 10, b = n % 100; return n + (a === 1 && b !== 11 ? " država" : a >= 2 && a <= 4 && (b < 12 || b > 14) ? " države" : " država"); }
function openMenu(){
  clearTimeout(nextT); if(st) st.busy = true;
  G.show("karta");
  $("kMenu").classList.remove("hidden"); $("kGame").classList.add("hidden"); $("kEnd").classList.add("hidden");
  const best = G.store("kvizona_karta") || {};
  const list = $("kRegs"); list.replaceChildren();
  REGIONS.forEach(([k, n]) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "kreg";
    const t = document.createElement("b"); t.textContent = n;
    const s = document.createElement("span"); s.textContent = best[k] != null ? "Rekord: " + best[k] + "/100" : drz(targetsFor(k).length);
    b.append(t, s); b.addEventListener("click", () => start(k)); list.append(b);
  });
}
function start(reg){
  clearTimeout(nextT);
  if(!svg) build();
  const pool = targetsFor(reg);
  const n = Math.min(ROUNDS, pool.length);
  st = {reg, list: shuffle(pool).slice(0, n), i: 0, tries: 0, score: 0, grid: [], busy: false, max: n * 10};
  paths.forEach(p => p.classList.remove("ok", "bad", "found", "reveal", "dim"));
  if(reg !== "svijet") paths.forEach((p, i) => { if(MAP.c[i].c !== reg) p.classList.add("dim"); });
  gLabel.replaceChildren();
  $("kMenu").classList.add("hidden"); $("kEnd").classList.add("hidden"); $("kGame").classList.remove("hidden");
  const b = MAP.reg[reg], cw = svg.clientWidth || 340;
  svg.style.height = Math.round(Math.min(Math.max(cw * b[3] / b[2], cw * 0.95), window.innerHeight * 0.62, 560)) + "px";
  home = fit(b); setView(home.slice());
  $("kShareMsg").classList.add("hidden");
  ask();
}
function ask(){
  const c = MAP.c[st.list[st.i]];
  $("kTarget").textContent = c.n;
  $("kProg").textContent = (st.i + 1) + "/" + st.list.length;
  $("kScore").textContent = "Bodovi: " + st.score;
  const small = c.pt || Math.max(c.b[2] - c.b[0], c.b[3] - c.b[1]) < view[2] / 45;
  $("kMsg").textContent = c.pt ? "Mala država, označena je kružićem. Povećaj kartu da je lakše pronađeš." : small ? "Mala država: povećaj kartu prstima ili gumbom +." : "Dodirni državu na karti. Kartu možeš povećati prstima ili gumbima.";
  $("kMsg").className = "kmsg"; st.tries = 0; st.busy = false;
}
function label(i, cls){
  const c = MAP.c[i];
  const dy = c.pt ? -Math.min(view[2], view[3] * 2) / 40 : 0;
  const t = svgEl("text", {x: c.m[0], y: c.m[1] + dy, class: "lbl " + (cls || ""), "text-anchor": "middle", "font-size": (Math.min(view[2], view[3] * 2) / 30).toFixed(2)});
  t.textContent = c.n; gLabel.append(t); return t;
}
function pick(i){
  if(!st || st.busy || $("kGame").classList.contains("hidden")) return;
  const target = st.list[st.i], p = paths[i];
  if(!MAP.c[i].p && i !== target){ $("kMsg").textContent = MAP.c[i].n + " se ne traži u ovoj igri."; return; }
  if(i === target){
    const pts = PTS[st.tries]; st.score += pts; st.grid.push(st.tries ? "🟨" : "🟩");
    p.classList.add("ok"); label(i, "good");
    $("kMsg").textContent = (st.tries ? "Točno! " : "Pogodak iz prve! ") + "+" + pts + " bodova"; $("kMsg").className = "kmsg good";
    next(900);
  } else {
    st.tries++;
    p.classList.remove("bad"); void p.getBoundingClientRect(); p.classList.add("bad");
    const t = label(i, "wrong"); setTimeout(() => { t.remove(); p.classList.remove("bad"); }, 1200);
    if(st.tries >= 3){
      st.grid.push("🟥"); paths[target].classList.add("reveal"); label(target, "good");
      $("kMsg").textContent = "To je " + MAP.c[i].n + ". Točan odgovor (" + MAP.c[target].n + ") pokazan je na karti."; $("kMsg").className = "kmsg bad";
      showTarget(target); next(2200);
    } else {
      $("kMsg").textContent = "To je " + MAP.c[i].n + ". Pokušaj ponovno (još " + (3 - st.tries) + ")."; $("kMsg").className = "kmsg bad";
    }
  }
  $("kScore").textContent = "Bodovi: " + st.score;
}
function showTarget(i){
  const b = MAP.c[i].b, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  let [x, y, w, h] = view;
  const size = Math.max(b[2] - b[0], b[3] - b[1]);
  if(size < w / 25){ const nw = Math.max(home[2] / 5, size * 8, 40); h = h * nw / w; w = nw; }
  if(w !== view[2] || cx < x || cx > x + w || cy < y || cy > y + h) setView(clampView([cx - w / 2, cy - h / 2, w, h]));
}
function next(ms){
  st.busy = true;
  const game = st; clearTimeout(nextT);
  nextT = setTimeout(() => {
    if(st !== game) return;
    paths[st.list[st.i]].classList.remove("ok", "reveal"); paths[st.list[st.i]].classList.add("found");
    gLabel.replaceChildren();
    st.i++;
    if(st.i >= st.list.length) return finish();
    ask();
  }, ms);
}
function finish(){
  const pct = Math.round(st.score / st.max * 100);
  const best = G.store("kvizona_karta") || {}, prev = best[st.reg];
  if(prev == null || pct > prev){ best[st.reg] = pct; G.store("kvizona_karta", best); }
  $("kGame").classList.add("hidden"); $("kEnd").classList.remove("hidden");
  const name = REGIONS.find(r => r[0] === st.reg)[1];
  $("kFinal").textContent = pct + " / 100";
  $("kEndMsg").textContent = name + (prev != null && pct > prev ? " · 🎉 Novi rekord!" : prev != null ? " · Rekord: " + Math.max(prev, pct) + "/100" : "");
  $("kGrid").textContent = st.grid.join("");
  st.share = "Kvizona 🗺️ Karta svijeta · " + name.replace(/^\S+\s/, "") + "\n" + pct + "/100\n" + st.grid.join("") + "\n" + SITE;
}
async function share(){
  const msg = $("kShareMsg");
  try{
    if(navigator.share){ await navigator.share({text: st.share}); return; }
    await navigator.clipboard.writeText(st.share); msg.textContent = "Kopirano! Zalijepi u WhatsApp, Viber ili poruku.";
  }catch(e){ if(e && e.name === "AbortError") return; msg.textContent = st.share; }
  msg.classList.remove("hidden");
}
$("kartaBtn").addEventListener("click", openMenu);
$("kZoomIn").addEventListener("click", () => zoomAt(1 / 1.5));
$("kZoomOut").addEventListener("click", () => zoomAt(1.5));
$("kReset").addEventListener("click", () => setView(home.slice()));
$("kAgain").addEventListener("click", () => start(st.reg));
$("kOther").addEventListener("click", openMenu);
$("kShare").addEventListener("click", share);
$("kQuit").addEventListener("click", openMenu);
})();
