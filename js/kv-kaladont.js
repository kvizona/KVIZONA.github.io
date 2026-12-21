"use strict";
// KVIZONA · Kaladont: lanac od 5 ili 10 pitanja na upisivanje.
// Svaki sljedeći odgovor počinje sa zadnja dva slova prethodnog odgovora (prvo pitanje nema traga).
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const WORD = /^[a-zčćžšđ]{4,}$/;          // jedna riječ, samo slova, barem 4
const SKIP = new Set(["matura", "engleski", "jezici"]);
const TIME = 30, BONUS = {5: 20, 10: 50}, BEST = "kvizona_kaladont";
let K = null, timer = null;   // K = {chain, i, score, ok, open}

const low = s => String(s).toLocaleLowerCase("hr");
function candidates(){
  const P = (window.KV && window.KV.app && window.KV.app.POOL) || {}, out = [];
  Object.keys(P).forEach(c => { if(SKIP.has(c)) return;
    (P[c] || []).forEach(q => { if(q.type === "upis" && q.answers && WORD.test(low(q.answers[0]))) out.push(q); }); });
  return out;
}
// slaže lanac: nasumični početak, a zatim uvijek pitanje čiji odgovor počinje sa zadnja dva slova prethodnog
function buildChain(n){
  const all = candidates(); if(all.length < n * 3) return null;
  const by = new Map();
  all.forEach(q => { const k = low(q.answers[0]).slice(0, 2); if(!by.has(k)) by.set(k, []); by.get(k).push(q); });
  for(let t = 0; t < 400; t++){
    const c = [pick(all)], used = new Set([low(c[0].answers[0])]);
    while(c.length < n){
      const end = low(c[c.length - 1].answers[0]).slice(-2);
      const opts = (by.get(end) || []).filter(q => !used.has(low(q.answers[0])));
      if(!opts.length) break;
      const q = pick(opts); c.push(q); used.add(low(q.answers[0]));
    }
    if(c.length === n) return c;
  }
  return null;
}
const ans = j => K.chain[j].answers[0];
const known = j => K.res[j] !== undefined;                 // odgovor je otkriven (točno ili netočno)
const startHint = j => j > 0 && known(j - 1) ? ans(j - 1).slice(-2).toLocaleUpperCase("hr") : "";
const endHint = j => j < K.n - 1 && known(j + 1) ? ans(j + 1).slice(0, 2).toLocaleUpperCase("hr") : "";
// odgovor sa spojnim slovima istaknutim (prva dva i zadnja dva slova, kojima se lanac nastavlja)
function joined(j){
  const w = ans(j), f = el("span", "kword"), a = j > 0 ? 2 : 0, z = j < K.n - 1 ? 2 : 0;   // odgovori imaju barem 4 slova
  if(a) f.append(el("b", "kjoin", w.slice(0, a)));
  f.append(document.createTextNode(w.slice(a, w.length - z)));
  if(z) f.append(el("b", "kjoin", w.slice(-z)));
  return f;
}

function part(id){ ["klSet", "klPlay", "klEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function stop(){ clearInterval(timer); timer = null; }
function open(){
  stop(); K = null; part("klSet");
  const b = (() => { try{ return JSON.parse(localStorage.getItem(BEST)) || {}; }catch{ return {}; } })();
  $("klBest").textContent = (b[5] != null || b[10] != null) ? "Najbolje: " + (b[5] != null ? b[5] + " (5 pitanja)" : "") + (b[5] != null && b[10] != null ? " · " : "") + (b[10] != null ? b[10] + " (10 pitanja)" : "") : "";
  $("klMsg").textContent = "";
  window.KV.app.show("kaladont");
}
function begin(n){
  const chain = buildChain(n);
  if(!chain){ $("klMsg").textContent = "Pitanja se još učitavaju. Pokušaj za trenutak."; return; }
  K = {chain, n, order: [...Array(n).keys()], p: 0, score: 0, ok: 0, res: [], skipUsed: false, skipped: -1};
  part("klPlay"); question();
}
const cur = () => K.order[K.p];
function drawChain(box, final){
  box.replaceChildren();
  K.chain.forEach((q, j) => {
    const done = known(j), now = !final && j === cur();
    const s = el("span", "klink" + (done ? (K.res[j] ? " ok" : " bad") : now ? " now" : j === K.skipped ? " skip" : ""));
    if(done) s.append(joined(j));
    else if(now){ const a = startHint(j), z = endHint(j); s.textContent = a && z ? a + "…" + z : a ? a + "…" : z ? "…" + z : "?"; }
    else s.textContent = j === K.skipped ? "⏭" : "?";
    box.append(s);
  });
}
function question(){
  const j = cur(), q = K.chain[j]; K.open = true;
  $("klInfo").textContent = "Pitanje " + (K.p + 1) + " / " + K.n + " · " + K.score + " b";
  $("klQ").textContent = q.question;
  const a = startHint(j), z = endHint(j);
  $("klHint").textContent = a && z ? "Odgovor počinje s " + a + "… i završava s …" + z
    : a ? "Odgovor počinje s: " + a + "…" : z ? "Odgovor završava s: …" + z
    : j === 0 ? "Prvo pitanje: bez traga. Sljedeći odgovor počinjat će sa zadnja dva slova ovog odgovora."
    : "Prethodno pitanje si preskočio, pa ovo nema traga.";
  const inp = $("klIn"); inp.value = ""; inp.disabled = false;
  $("klOk").classList.remove("hidden"); $("klSkip").classList.remove("hidden"); $("klNext").classList.add("hidden");
  // preskakanje: jednom po igri, ne na zadnjem pitanju u redu
  $("klLater").classList.toggle("hidden", K.skipUsed || K.p >= K.n - 1);
  $("klFb").className = "kfb hidden"; $("klFb").replaceChildren();
  drawChain($("klChain"));
  stop(); K.left = TIME; tick(); timer = setInterval(tick, 1000);
  setTimeout(() => inp.focus(), 50);
}
function later(){
  if(!K || !K.open || K.skipUsed || K.p >= K.n - 1) return;
  stop(); K.skipUsed = true; K.skipped = cur();
  [K.order[K.p], K.order[K.p + 1]] = [K.order[K.p + 1], K.order[K.p]];   // sljedeće pitanje ide prvo, preskočeno odmah nakon njega
  question();
}
function tick(){
  if(!K || $("kaladont").classList.contains("hidden")){ stop(); return; }
  $("klTime").textContent = K.left + " s"; $("klTime").classList.toggle("late", K.left <= 5);
  if(K.left <= 0){ answer(null); return; }
  K.left--;
}
function answer(txt, why){
  if(!K || !K.open) return;
  const j = cur(), q = K.chain[j];
  if(txt !== null && !txt.trim()) return;
  K.open = false; stop();
  const ok = txt !== null && window.KV.matches(txt, q.answers, q.category);
  K.res[j] = ok; if(ok){ K.ok++; K.score += 10; }
  $("klIn").disabled = true;
  ["klOk", "klSkip", "klLater"].forEach(id => $(id).classList.add("hidden"));
  const fb = $("klFb"); fb.className = "kfb " + (ok ? "ok" : "bad");
  const head = el("b", null, ok ? "✔ Točno: " : (why === "skip" ? "Preskočeno. " : txt === null ? "⏰ Vrijeme je isteklo. " : "✕ Netočno. ") + "Točan odgovor: ");
  head.append(joined(j)); fb.append(head);
  if(q.explanation) fb.append(el("p", null, q.explanation));
  K.p++;
  if(K.p < K.n){
    const nj = cur(), a = startHint(nj), z = endHint(nj);
    if(a || z) fb.append(el("p", "khint2", "Sljedeći odgovor " + (a ? "počinje s " + a + "…" : "") + (a && z ? " i " : "") + (z ? "završava s …" + z : "")));
  }
  drawChain($("klChain"));
  $("klInfo").textContent = "Pitanje " + K.p + " / " + K.n + " · " + K.score + " b";
  $("klNext").textContent = K.p >= K.n ? "🏁 Rezultat" : "Sljedeće pitanje →";
  $("klNext").classList.remove("hidden"); $("klNext").focus();
}
function next(){ if(!K || K.open) return; if(K.p >= K.n) return end(); question(); }
function end(){
  stop(); part("klEnd");
  const perfect = K.ok === K.n, bonus = perfect ? BONUS[K.n] : 0, total = K.score + bonus;
  $("klScore").textContent = total + " bodova";
  $("klSum").textContent = K.ok + " od " + K.n + " točno" + (perfect ? " · cijeli lanac bez greške, bonus +" + bonus + "! 🎉" : "");
  drawChain($("klFinal"), true);
  try{ const b = JSON.parse(localStorage.getItem(BEST)) || {}; if(!(b[K.n] >= total)){ b[K.n] = total; localStorage.setItem(BEST, JSON.stringify(b)); } }catch{}
  const n = K.n;
  if(window.KV.app.badge) window.KV.app.badge(s => { s.kal = (s.kal || 0) + 1; if(perfect && n === 10) s.kal10 = true; s.upis = (s.upis || 0) + K.ok; });
}

document.addEventListener("DOMContentLoaded", () => {
  if(!$("kaladont")) return;
  $("kalBtn").addEventListener("click", open);
  $("kl5").addEventListener("click", () => begin(5));
  $("kl10").addEventListener("click", () => begin(10));
  $("klOk").addEventListener("click", () => answer($("klIn").value));
  $("klSkip").addEventListener("click", () => answer(null, "skip"));
  $("klLater").addEventListener("click", later);
  $("klIn").addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); answer($("klIn").value); } });
  $("klNext").addEventListener("click", next);
  $("klAgain").addEventListener("click", open);
  $("kaladont").querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => { stop(); K = null; }));
});
})();
