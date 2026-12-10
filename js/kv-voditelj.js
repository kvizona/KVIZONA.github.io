"use strict";
// KVIZONA · Način voditelja: nastavnik ili voditelj prikazuje pitanja na projektoru, ekipe odgovaraju bez mobitela.
// Sve radi na uređaju voditelja (bez servera i bez prijave). Rješenje se otkriva tek na klik voditelja.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEY = "kvizona_voditelj";
const read = () => { try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch{ return {}; } };
const save = v => { try{ localStorage.setItem(KEY, JSON.stringify(v)); }catch{} };
// vrste pitanja koje se dobro vide na projektoru (bez slika i dodirivanja)
const OK_TYPES = new Set(["abc", "istina", "uljez", "upis", "tragovi", "vise", "veza", "procjena", "spoji", "redom"]);
const TIME = {abc: 20, istina: 15, uljez: 25, upis: 30, tragovi: 60, vise: 20, veza: 40, procjena: 30, spoji: 60, redom: 45};
const HINT = {abc: "Odaberite točan odgovor", istina: "Točno ili netočno?", uljez: "Koji pojam ne pripada ostalima?", upis: "Napišite odgovor na papir",
  tragovi: "Pet tragova: tko prvi pogodi?", vise: "Koji ima najviše?", veza: "Što povezuje ove pojmove?", procjena: "Procijenite broj",
  spoji: "Spojite parove", redom: "Poredajte redom"};
const LET = "ABCDEFGH";
// desni stupac bez ijednog para u istom retku kao lijevi (lijevi je u izvornom redoslijedu)
const spojiRight = pairs => { const n = pairs.length, R = shuffle([...Array(n).keys()]);
  if(n > 1) for(let i = 0; i < n; i++) if(R[i] === i){ const j = (i + 1) % n; [R[i], R[j]] = [R[j], R[i]]; }
  return R.map(i => pairs[i][1]); };
const ALLC = Object.assign({}, window.KVIZONA_CATS, window.KVIZONA_FAN || {}, window.KVIZONA_THEME || {}, window.KVIZONA_LOCAL || {});
const PTS = 10;

let G = null, timer = null;   // G = {teams:[{n,s}], qs, i, open, got:Set, t0, cat}
const pool = () => (window.KV && window.KV.app && window.KV.app.POOL) || {};
const usable = q => OK_TYPES.has(q.type || "abc");
function catsWithQs(){
  const P = pool(), out = [];
  const mixN = Object.keys(window.KVIZONA_CATS).reduce((n, k) => n + (P[k] || []).filter(usable).length, 0);
  out.push({k: "mix", t: "🎲 Miks iz svih kategorija", n: mixN});
  Object.keys(ALLC).forEach(k => { const n = (P[k] || []).filter(usable).length; if(n >= 10) out.push({k, t: ALLC[k].i + " " + ALLC[k].n, n}); });
  return out;
}

// ---------- priprema ----------
function teamRow(name){
  const row = el("div", "vteam"), inp = el("input"); inp.type = "text"; inp.maxLength = 20; inp.value = name; inp.setAttribute("aria-label", "Ime ekipe");
  const x = el("button", "ghost small", "✕"); x.type = "button"; x.setAttribute("aria-label", "Ukloni ekipu");
  x.addEventListener("click", () => { if($("vTeams").children.length > 2){ row.remove(); drawAdd(); } });
  row.append(inp, x); return row;
}
function drawAdd(){ $("vAdd").classList.toggle("hidden", $("vTeams").children.length >= 8); }
function setup(){
  stop(); G = null;
  const s = read(), box = $("vTeams"); box.replaceChildren();
  (s.teams && s.teams.length >= 2 ? s.teams : ["Ekipa 1", "Ekipa 2", "Ekipa 3"]).slice(0, 8).forEach(n => box.append(teamRow(n)));
  drawAdd();
  const sel = $("vCat"); sel.replaceChildren();
  catsWithQs().forEach(c => { const o = el("option", null, c.t); o.value = c.k; sel.append(o); });
  if(s.cat && [...sel.options].some(o => o.value === s.cat)) sel.value = s.cat;
  $("vNum").value = String(s.num || 15);
  $("vMsg").textContent = "";
  part("vSet"); document.documentElement.classList.remove("vodon");
  window.KV.app.show("voditelj");
}
function begin(){
  const names = [...$("vTeams").querySelectorAll("input")].map(i => i.value.trim().replace(/\s+/g, " ")).filter(Boolean);
  if(names.length < 2){ $("vMsg").textContent = "Upiši barem dvije ekipe."; return; }
  if(new Set(names.map(n => n.toLowerCase())).size !== names.length){ $("vMsg").textContent = "Svaka ekipa mora imati drugačije ime."; return; }
  const cat = $("vCat").value, num = +$("vNum").value || 15, P = pool();
  const set = (cat === "mix" ? Object.keys(window.KVIZONA_CATS).flatMap(k => P[k] || []) : P[cat] || []).filter(usable);
  if(set.length < 5){ $("vMsg").textContent = "U ovoj kategoriji nema dovoljno pitanja."; return; }
  save({teams: names, cat, num});
  // isto pitanje ne ponavlja se dok se ne odigraju sva iz kategorije (pamti se na ovom uređaju)
  const seenKey = "kvizona_voditelj_vidjeno", seen = new Set((() => { try{ return JSON.parse(localStorage.getItem(seenKey)) || []; }catch{ return []; } })());
  let fresh = set.filter(q => !seen.has(q.question));
  if(fresh.length < num){ seen.clear(); fresh = set; }
  const qs = shuffle(fresh).slice(0, num);
  qs.forEach(q => seen.add(q.question));
  try{ localStorage.setItem(seenKey, JSON.stringify([...seen].slice(-3000))); }catch{}
  G = {teams: names.map(n => ({n, s: 0})), qs, i: 0, cat};
  document.documentElement.classList.add("vodon");
  part("vPlay"); question();
}

// ---------- pitanje ----------
function part(id){ ["vSet", "vPlay", "vEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function stop(){ clearInterval(timer); timer = null; }
function question(){
  const q = G.qs[G.i], t = q.type || "abc";
  G.open = false; G.got = new Set(); G.clue = 1;
  G.opts = (t === "abc" || t === "uljez") ? shuffle(q.answers.map((a, k) => ({a, ok: k === q.correct}))) :
           t === "vise" ? q.answers.map((a, k) => ({a, ok: k === q.correct, v: q.vals ? q.vals[k] : ""})) : null;
  G.mixed = t === "redom" ? shuffle(q.items) : t === "spoji" ? spojiRight(q.pairs) : null;
  const c = ALLC[q.category];
  $("vInfo").textContent = "Pitanje " + (G.i + 1) + " / " + G.qs.length + (c ? " · " + c.i + " " + c.n : "");
  $("vHint").textContent = HINT[t] || "";
  $("vQ").textContent = q.question;
  $("vReveal").classList.remove("hidden"); $("vNext").classList.add("hidden");
  $("vExpl").classList.add("hidden"); $("vWho").classList.add("hidden");
  $("vClue").classList.toggle("hidden", t !== "tragovi");
  body(); scores();
  // štoperica je samo podsjetnik: rješenje se ne otkriva samo
  stop(); G.left = TIME[t] || 20; tick(); timer = setInterval(tick, 1000);
}
function tick(){
  if($("voditelj").classList.contains("hidden")){ stop(); return; }
  const tm = $("vTime");
  tm.textContent = G.left > 0 ? G.left + " s" : "⏰ Vrijeme!";
  tm.classList.toggle("late", G.left <= 5);
  if(G.left <= 0) stop(); else G.left--;
}
function body(){
  const q = G.qs[G.i], t = q.type || "abc", box = $("vBody"), open = G.open; box.replaceChildren(); box.className = "vbody";
  if(G.opts){
    box.classList.add("vopts");
    G.opts.forEach((o, k) => {
      const d = el("div", "vopt" + (open ? (o.ok ? " ok" : " dim") : ""));
      d.append(el("b", "vlet", LET[k]), el("span", null, o.a));
      if(open && o.v) d.append(el("small", "vval", o.v));
      box.append(d);
    });
  } else if(t === "istina"){
    box.classList.add("vopts", "vtf");
    [["Točno", true], ["Netočno", false]].forEach(([a, v]) => box.append(el("div", "vopt" + (open ? (q.correct === v ? " ok" : " dim") : ""), a)));
  } else if(t === "tragovi"){
    const ol = el("ol", "vclues"); (open ? q.clues : q.clues.slice(0, G.clue)).forEach(c => ol.append(el("li", null, c))); box.append(ol);
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "veza"){
    const w = el("div", "vwords"); q.clues.forEach(c => w.append(el("span", null, c))); box.append(w);
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "upis"){
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "procjena"){
    box.append(el("p", "vsmall", "Raspon: " + q.min + " – " + q.max + (q.unit ? " " + q.unit : "")));
    if(open) box.append(el("div", "vans", "✔ " + q.answer + (q.unit ? " " + q.unit : "")), el("p", "vsmall", "Bodove dobiva ekipa s najbližom procjenom."));
  } else if(t === "redom"){
    const ol = el(open ? "ol" : "ul", "vlist"); (open ? q.items : G.mixed).forEach(c => ol.append(el("li", null, c))); box.append(ol);
  } else if(t === "spoji"){
    const g = el("div", "vpairs");
    if(open) q.pairs.forEach(p => g.append(el("div", "vpair", p[0] + "  =  " + p[1])));
    else { const L = el("ol", "vlist"), R = el("ol", "vlist vabc"); q.pairs.forEach(p => L.append(el("li", null, p[0]))); G.mixed.forEach(c => R.append(el("li", null, c))); g.append(L, R); }
    box.append(g);
  }
}
function reveal(){
  if(!G || G.open) return;
  G.open = true; stop(); $("vTime").textContent = "";
  body();
  const q = G.qs[G.i];
  $("vExpl").textContent = q.explanation || ""; $("vExpl").classList.toggle("hidden", !q.explanation);
  $("vReveal").classList.add("hidden"); $("vClue").classList.add("hidden");
  $("vNext").textContent = G.i + 1 >= G.qs.length ? "🏁 Konačni rezultat" : "Sljedeće pitanje →";
  $("vNext").classList.remove("hidden");
  who();
}
function who(){
  const box = $("vWhoBtns"); box.replaceChildren();
  G.teams.forEach((tm, k) => {
    const b = el("button", "vwho" + (G.got.has(k) ? " on" : ""), (G.got.has(k) ? "✔ " : "") + tm.n); b.type = "button"; b.setAttribute("aria-pressed", String(G.got.has(k)));
    b.addEventListener("click", () => { if(G.got.has(k)){ G.got.delete(k); tm.s -= PTS; } else { G.got.add(k); tm.s += PTS; } who(); scores(); });
    box.append(b);
  });
  $("vWho").classList.remove("hidden");
}
function scores(){
  const box = $("vScores"); box.replaceChildren();
  const top = Math.max(...G.teams.map(t => t.s));
  G.teams.forEach(t => { const d = el("div", "vsc" + (t.s > 0 && t.s === top ? " lead" : "")); d.append(el("span", null, t.n), el("b", null, String(t.s))); box.append(d); });
}
function next(){
  if(!G || !G.open) return;
  G.i++;
  if(G.i >= G.qs.length) return end();
  question();
}
function end(){
  stop(); part("vEnd");
  const r = G.teams.slice().sort((a, b) => b.s - a.s), box = $("vRank"); box.replaceChildren();
  let rk = 0, prev = null;
  r.forEach((t, k) => { if(t.s !== prev){ rk = k + 1; prev = t.s; } const li = el("li", "vrk" + (rk === 1 ? " win" : ""));
    li.append(el("span", "vmed", ["🥇", "🥈", "🥉"][rk - 1] || rk + "."), el("span", null, t.n), el("b", null, t.s + " b")); box.append(li); });
  const best = r.filter(t => t.s === r[0].s);
  if(G.i >= G.qs.length && window.KV.app.badge) window.KV.app.badge(s => { s.vod = (s.vod || 0) + 1; });   // značka samo za kviz odigran do kraja
  $("vWin").textContent = r[0].s === 0 ? "Ovaj put nitko nije osvojio bodove." : best.length > 1 ? "Neriješeno! Pobjednici: " + best.map(t => t.n).join(", ") : "🎉 Pobjednik: " + r[0].n + "!";
}

// ---------- tipkovnica i cijeli zaslon ----------
document.addEventListener("keydown", e => {
  if(!G || $("voditelj").classList.contains("hidden") || $("vPlay").classList.contains("hidden")) return;
  if(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if(e.target && e.target.tagName === "BUTTON" && e.target.closest("#vWho")) return;   // razmaknica na gumbu ekipe označava ekipu
  if(e.key === " "){ e.preventDefault(); if(!G.open) reveal(); }
  else if(e.key === "Enter" || e.key === "ArrowRight"){ e.preventDefault(); if(G.open) next(); else if((G.qs[G.i].type) === "tragovi") moreClue(); }
});
function moreClue(){ const q = G.qs[G.i]; if(G.clue < q.clues.length){ G.clue++; body(); } if(G.clue >= q.clues.length) $("vClue").classList.add("hidden"); }
function full(){
  const d = document;
  if(d.fullscreenElement){ d.exitFullscreen && d.exitFullscreen(); }
  else if(d.documentElement.requestFullscreen){ d.documentElement.requestFullscreen().catch(() => {}); }
}

document.addEventListener("DOMContentLoaded", () => {
  if(!$("voditelj")) return;
  $("vodBtn").addEventListener("click", setup);
  $("vAdd").addEventListener("click", () => { const n = $("vTeams").children.length; if(n < 8){ $("vTeams").append(teamRow("Ekipa " + (n + 1))); drawAdd(); } });
  $("vStart").addEventListener("click", begin);
  $("vReveal").addEventListener("click", reveal);
  $("vNext").addEventListener("click", next);
  $("vClue").addEventListener("click", moreClue);
  $("vFull").addEventListener("click", full);
  $("vStop").addEventListener("click", () => { if(G) end(); });
  $("vAgain").addEventListener("click", () => { document.documentElement.classList.remove("vodon"); setup(); });
  $("voditelj").querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => { stop(); G = null; document.documentElement.classList.remove("vodon"); if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); }));
});
})();
