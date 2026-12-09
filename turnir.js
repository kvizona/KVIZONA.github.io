"use strict";
// KVIZONA · Tjedni turnir: ista pitanja za sve, jedan pokušaj tjedno.
// Server šalje pitanja bez rješenja, provjerava odgovore i sam računa bodove.
(() => {
const G = window.KvizonaGames, CFG = window.KVIZONA || {};
const API = String(CFG.url || "").replace(/\/$/, "");
const ON = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(API) && String(CFG.anonKey || "").length > 20;
const $ = id => document.getElementById(id);
if(!G || !$("turnir")) return;
const el = G.el;
const ALL = Object.assign({}, ...G.sets);
const catName = c => ALL[c] ? ALL[c].i + " " + ALL[c].n : c;
const ERR = {
  turnir_vec_odigran: "Ovotjedni turnir već si odigrao. Novi počinje u ponedjeljak!",
  turnir_nema_pitanja: "Turnir ovaj tjedan nema dovoljno pitanja. Javi se organizatoru.",
  turnir_nema_pokusaja: "Pokušaj je završen ili istekao. Otvori turnir ponovno.",
  turnir_tudji_pokusaj: "Pokušaj pripada drugom igraču."
};
async function rpc(name, body){
  const acc = window.KvizonaAccount, tok = acc && acc.token ? await acc.token() : null;
  const res = await fetch(API + "/rest/v1/rpc/" + name, {method: "POST", referrerPolicy: "no-referrer", cache: "no-store",
    headers: {apikey: CFG.anonKey, Authorization: "Bearer " + (tok || CFG.anonKey), "Content-Type": "application/json"}, body: JSON.stringify(body || {})});
  const text = await res.text(); let data = null; try{ data = text ? JSON.parse(text) : null; }catch{}
  if(!res.ok){ const m = String(data && data.message || "HTTP " + res.status); throw new Error(ERR[m] || "Veza sa serverom nije uspjela. Pokušaj ponovno."); }
  return data;
}
const daysLeft = ends => { const t = new Date(ends + "T00:00:00"), n = Math.ceil((t - new Date()) / 864e5); return Math.max(1, n); };
const dani = n => n + (n % 10 === 1 && n % 100 !== 11 ? " dan" : " dana");
const igraca = n => n + (n % 10 === 1 && n % 100 !== 11 ? " igrač" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? " igrača" : " igrača");

let INFO = null, T = null, timer = null;
function part(id){ ["tIntro","tGame","tEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function msg(t){ const m = $("tMsg"); m.textContent = t || ""; m.classList.toggle("hidden", !t); }

// ---------- gumb na početnoj ----------
async function drawBtn(){
  const b = $("turBtn"); if(!b || !ON) return;
  try{
    INFO = await rpc("tournament_info");
    $("turSub").textContent = "Tema: " + catName(INFO.category) + " · još " + dani(daysLeft(INFO.ends)) + (INFO.players ? " · " + igraca(INFO.players) : "") + (INFO.played ? " · ✅ odigrano" : "");
    b.classList.remove("hidden");
  }catch{ /* bez interneta gumb ostaje skriven */ }
}

// ---------- uvodni ekran ----------
async function open(){
  G.show("turnir"); part("tIntro"); msg(""); $("tBoard").replaceChildren(); $("tStart").classList.add("hidden");
  $("tTheme").textContent = "Učitavam…"; $("tPrev").textContent = ""; $("tLogin").classList.add("hidden");
  try{ INFO = await rpc("tournament_info"); }catch(e){ $("tTheme").textContent = ""; msg(e.message); return; }
  if(window.KvizonaScene) window.KvizonaScene.forCat(INFO.category);
  $("tTheme").textContent = "Tema ovog tjedna: " + catName(INFO.category);
  $("tWhen").textContent = INFO.n + " pitanja · turnir traje još " + dani(daysLeft(INFO.ends)) + " (do nedjelje u ponoć)";
  const me = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  if(me && INFO.prev && INFO.prev.some(p => p.nick === me) && G.tourBadge) G.tourBadge("podium");
  if(INFO.prev && INFO.prev.length){
    const medal = ["🥇","🥈","🥉"];
    $("tPrev").textContent = "Prošli tjedan (" + catName(INFO.prev_category) + "): " + INFO.prev.map((p, i) => medal[i] + " " + p.nick + " (" + p.score + ")").join("  ");
  }
  const anonDone = !INFO.logged && G.store("kvizona_turnir") === INFO.week;
  if(INFO.played){ msg("✅ Odigrao si ovotjedni turnir: " + INFO.my_score + " bodova (" + INFO.my_correct + "/" + INFO.n + " točno)."); }
  else if(anonDone){ msg("Ovaj tjedan već si odigrao bez prijave. Prijavi se da tvoj rezultat uđe na ljestvicu."); }
  else { $("tStart").textContent = INFO.started ? "Nastavi turnir" : "Kreni!"; $("tStart").classList.remove("hidden"); }
  $("tLogin").classList.toggle("hidden", !!INFO.logged);
  board($("tBoard"));
}
async function board(box){
  box.replaceChildren();
  try{
    const b = await rpc("tournament_board");
    if(!b.top.length){ box.append(el("li", "empty", "Još nitko nije odigrao. Budi prvi!")); return; }
    const me = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
    b.top.forEach(r => { const li = el("li", r.nick === me ? "me" : null); li.append(el("span", "lbr", ["🥇","🥈","🥉"][r.rk - 1] || r.rk + "."), el("span", "lbn", r.nick), el("span", "lbs", r.score + " b · " + r.s + " s")); box.append(li); });
    if(b.me && b.me.rk > 20){ const li = el("li", "me"); li.append(el("span", "lbr", b.me.rk + "."), el("span", "lbn", "Ti"), el("span", "lbs", b.me.score + " b")); box.append(li); }
  }catch{ box.append(el("li", "empty", "Ljestvica se trenutačno ne može učitati.")); }
}

// ---------- igra ----------
async function start(){
  $("tStart").disabled = true; msg("");
  try{
    const r = await rpc("tournament_start");
    T = {play: r.play, score: r.score || 0, q: r.q, correct: 0, grid: []};
    if(!INFO.logged) G.store("kvizona_turnir", INFO.week);
    part("tGame"); ask();
  }catch(e){ msg(e.message); }
  finally{ $("tStart").disabled = false; }
}
function ask(){
  const q = T.q, box = $("tOpts");
  $("tProg").textContent = "Pitanje " + (q.i + 1) + "/" + q.n; $("tScore").textContent = "Bodovi: " + T.score;
  $("tQ").textContent = q.question; $("tExpl").classList.add("hidden"); $("tNext").classList.add("hidden");
  box.replaceChildren(); box.classList.toggle("tf", q.type === "istina");
  q.opts.forEach((t, i) => {
    const b = el("button", "opt" + (q.type === "istina" ? " tfbtn" : ""), t); b.type = "button";
    b.addEventListener("click", () => answer(i)); box.append(b);
  });
  const bar = $("tBar").firstElementChild, t0 = Date.now(), lim = q.time * 1000;
  clearInterval(timer); bar.style.width = "100%";
  timer = setInterval(() => {
    const left = Math.max(0, lim - (Date.now() - t0)); bar.style.width = (left / lim * 100) + "%";
    $("tTime").textContent = Math.ceil(left / 1000) + " s";
    if(!left){ clearInterval(timer); answer(-1); }
  }, 100);
}
async function answer(i){
  if(T.busy) return; T.busy = true; clearInterval(timer);
  const btns = [...$("tOpts").children]; btns.forEach(b => b.disabled = true);
  if(btns[i]) btns[i].classList.add("picked");
  try{
    const r = await rpc("tournament_answer", {p: T.play, choice: i});
    T.score = r.score; T.correct = r.correct; T.done = r.done; T.grid.push(r.ok ? "🟩" : "🟥");
    if(btns[r.right]) btns[r.right].classList.add("ok");
    if(btns[i] && !r.ok) btns[i].classList.add("bad");
    $("tScore").textContent = "Bodovi: " + T.score;
    const ex = $("tExpl"); ex.textContent = (r.ok ? "✅ Točno! +" + r.pts : i < 0 ? "⏱️ Isteklo je vrijeme." : "❌ Netočno.") + (r.explanation ? " " + r.explanation : "");
    ex.classList.remove("hidden");
    $("tNext").textContent = r.done ? "Pogledaj rezultat" : "Sljedeće pitanje"; $("tNext").classList.remove("hidden");
  }catch(e){ $("tExpl").textContent = e.message; $("tExpl").classList.remove("hidden"); $("tNext").textContent = "Natrag"; $("tNext").classList.remove("hidden"); T.done = true; T.failed = true; }
  T.busy = false;
}
async function next(){
  if(T.failed){ open(); return; }
  if(T.done){ finish(); return; }
  $("tNext").disabled = true;
  try{ T.q = await rpc("tournament_next", {p: T.play}); ask(); }
  catch(e){ $("tExpl").textContent = e.message; }
  finally{ $("tNext").disabled = false; }
}
function finish(){
  part("tEnd"); drawBtn(); if(G.tourBadge) G.tourBadge("played");
  $("tFinal").textContent = T.score + " bodova";
  $("tEndMsg").textContent = T.correct + "/" + T.q.n + " točnih odgovora." + (INFO.logged ? "" : " Rezultat bez prijave ne ulazi na ljestvicu.");
  board($("tBoard2"));
}
function share(){
  const text = "🏆 Kvizona · tjedni turnir (" + catName(INFO.category).replace(/^\S+\s/, "") + ")\n" + T.score + " bodova · " + T.correct + "/" + T.q.n + "\n" + T.grid.join("") + "\nMožeš li bolje? " + location.origin + location.pathname.replace(/index\.html$/, "");
  const m = $("tShareMsg");
  (async () => {
    try{ if(navigator.share){ await navigator.share({text}); return; } await navigator.clipboard.writeText(text); m.textContent = "Kopirano! Zalijepi u WhatsApp, Viber ili poruku."; }
    catch(e){ if(e && e.name === "AbortError") return; m.textContent = text; }
    m.classList.remove("hidden");
  })();
}

$("turBtn").addEventListener("click", open);
$("tStart").addEventListener("click", start);
$("tNext").addEventListener("click", next);
$("tShare").addEventListener("click", share);
$("tLoginBtn").addEventListener("click", () => { if(window.KvizonaAccount && window.KvizonaAccount.open) window.KvizonaAccount.open(); });
document.querySelectorAll("#turnir [data-home]").forEach(b => b.addEventListener("click", () => { clearInterval(timer); drawBtn(); }));
setTimeout(drawBtn, 1500);
})();
