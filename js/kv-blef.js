"use strict";
// KVIZONA · Blef: 3–8 igrača u sobi s kodom. Svatko smisli uvjerljivu laž na neobično pitanje,
// zatim svi biraju istinu među lažima. Faze, provjeru i bodove vodi server (sql/17-blef.sql);
// modul svake sekunde pita server za stanje i samo ga prikazuje.
(() => {
const G = window.KvizonaGames, CFG = window.KVIZONA || {};
const ON = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(String(CFG.url || "").replace(/\/$/, "")) && String(CFG.anonKey || "").length > 20;
const $ = id => document.getElementById(id);
if(!G || !$("blef") || !ON) return;
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const ERR = {
  blef_nema: "Soba s tim kodom ne postoji ili je istekla.",
  blef_pocelo: "Igra u toj sobi je već počela.",
  blef_pun: "Soba je puna (najviše 8 igrača).",
  blef_malo: "Za igru su potrebna barem 3 igrača.",
  blef_nisi_domacin: "Igru pokreće igrač koji je otvorio sobu.",
  blef_nema_pitanja: "Blef trenutačno nije dostupan. Pokušaj kasnije.",
  blef_istina: "To je pravi odgovor! Smisli laž. 😉",
  blef_poveznica: "Bez poveznica i adresa, molim.",
  blef_rijec: "Smisli laž bez ružnih riječi.",
  blef_prazno: "Upiši svoj lažni odgovor.",
  blef_kasno: "Vrijeme je isteklo.",
  blef_svoja: "Ne možeš glasati za svoju laž.",
  blef_nema_odgovora: "Taj odgovor više ne postoji.",
  igra_previse: "Trenutačno je otvoreno previše soba. Pokušaj za nekoliko minuta.",
  blef_zakljucano: "Domaćin je zaključao sobu.",
  blef_izbacen: "Domaćin te izbacio iz sobe.",
  ulaz_previse: "Previše pokušaja s pogrešnim kodom. Pričekaj nekoliko minuta."
};
async function call(name, body){
  let r;
  try{ r = await G.rpcA(name, body); }
  catch(e){ throw new Error(ERR[e.message] || (e.status ? "Veza sa serverom nije uspjela. Pokušaj ponovno." : "Nema veze s internetom.")); }
  if(r && r.err) throw new Error(ERR[r.err] || "Pokušaj ponovno.");   // server vraća grešku kao podatak (npr. pogrešan kod sobe)
  return r;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let B = null;   // {me, code, st}

function part(id){ ["bfIntro", "bfLobby", "bfWrite", "bfVote", "bfReveal", "bfEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function msg(t){ $("bfMsg").textContent = t || ""; $("bfMsg").classList.toggle("hidden", !t); }
function myName(){
  const acc = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  return acc || $("bfName").value.trim() || G.store("kvizona_ime") || "";
}
function open(code){
  B = null; G.show("blef"); part("bfIntro"); msg("");
  const acc = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  $("bfNameRow").classList.toggle("hidden", !!acc);
  if(!acc) $("bfName").value = G.store("kvizona_ime") || "";
  $("bfCode").value = code || "";
}
async function enter(fn, args, btn){
  const n = myName().slice(0, 20).replace(/[<>]/g, "");
  if(!n){ msg("Upiši ime ili nadimak."); $("bfName").focus(); return; }
  G.store("kvizona_ime", n); btn.disabled = true; msg("");
  try{ const r = await call(fn, Object.assign({nm: n}, args)); B = {me: r.me, code: r.code, st: null, drawn: ""}; loop(); }
  catch(e){ msg(e.message); }
  finally{ btn.disabled = false; }
}
function join(code){
  code = String(code || $("bfCode").value).trim().toUpperCase();
  if(!/^[A-Z0-9]{4,6}$/.test(code)){ msg("Kod sobe ima 6 znakova."); return; }
  enter("blef_enter", {c: code}, $("bfJoin"));
}
const link = code => location.origin + location.pathname.replace(/index\.html$/, "") + "?blef=" + code;
async function share(){
  const text = "🎭 Igraj Blef sa mnom u Kvizoni! Kod sobe: " + B.code + "\n" + link(B.code), m = $("bfShareMsg");
  try{ if(navigator.share){ await navigator.share({text}); return; } await navigator.clipboard.writeText(text); m.textContent = "Poziv je kopiran. Zalijepi ga u poruku."; }
  catch(e){ if(e && e.name === "AbortError") return; m.textContent = text; }
  m.classList.remove("hidden");
}

// ---------- prikaz stanja ----------
function players(box, st, showDone, kick){
  box.replaceChildren();
  (st.players || []).forEach(p => {
    const li = el("li", (p.me ? "me" : "") + (p.away ? " away" : ""));
    li.append(el("span", null, (showDone ? (p.done ? "✓ " : "… ") : "") + p.name + (p.me ? " (ti)" : "")), el("b", null, p.score + " b"));
    if(kick && st.host && !p.me){   // domaćin može izbaciti igrača
      const x = el("button", "bfkick", "✕"); x.type = "button"; x.setAttribute("aria-label", "Izbaci igrača " + p.name);
      x.addEventListener("click", async () => { x.disabled = true; try{ await call("blef_kick", {me: B.me, nm: p.name}); }catch(e){ $("bfLobbyNote").textContent = e.message; } });
      li.append(x);
    }
    box.append(li);
  });
}
function draw(){
  const st = B.st; if(!st) return;
  const tag = st.phase + st.round;
  $("bfRound").textContent = st.phase === "lobby" || st.phase === "end" ? "" : "Runda " + st.round + " / " + st.rounds + (st.left != null ? " · ⏱ " + st.left + " s" : "");
  if(st.phase === "lobby"){
    part("bfLobby"); $("bfShowCode").textContent = st.code;
    players($("bfLobbyList"), st, false, true);
    $("bfLock").classList.toggle("hidden", !st.host);
    $("bfLock").textContent = st.locked ? "🔓 Otključaj sobu" : "🔒 Zaključaj sobu";
    $("bfLock").dataset.on = st.locked ? "1" : "";
    const n = (st.players || []).filter(p => !p.away).length;
    $("bfStart").classList.toggle("hidden", !st.host); $("bfStart").disabled = n < 3;
    $("bfLobbyNote").textContent = st.host ? (n < 3 ? "Čeka se još " + (3 - n) + " igrač(a) da bi igra mogla početi." : "Svi su tu? Pokreni igru!") : "Čeka se da domaćin pokrene igru.";
  } else if(st.phase === "write"){
    part("bfWrite"); $("bfWQ").textContent = st.q;
    if(B.drawn !== tag){ $("bfLie").value = ""; $("bfLie").disabled = false; $("bfSend").disabled = false; $("bfWNote").textContent = ""; }
    if(st.my_lie){ $("bfWNote").textContent = "Tvoja laž: „" + st.my_lie + "”. Možeš je promijeniti dok traje vrijeme."; }
    players($("bfWList"), st, true);
  } else if(st.phase === "vote"){
    part("bfVote"); $("bfVQ").textContent = st.q;
    const box = $("bfOpts"); box.replaceChildren();
    (st.options || []).forEach(o => {
      const b = el("button", "bfopt" + (st.my_vote === o.id ? " on" : ""), o.t + (o.mine ? " (tvoja laž)" : ""));
      b.type = "button"; b.disabled = o.mine;
      b.addEventListener("click", () => vote(o.id)); box.append(b);
    });
    $("bfVNote").textContent = st.my_vote ? "Glas je predan. Možeš ga promijeniti dok traje vrijeme." : "Koji je odgovor istinit?";
    players($("bfVList"), st, true);
  } else if(st.phase === "reveal"){
    part("bfReveal"); $("bfRQ").textContent = st.q;
    $("bfTruth").textContent = "Istina: " + st.truth; $("bfExpl").textContent = st.expl || "";
    const box = $("bfLies"); box.replaceChildren();
    (st.reveal || []).filter(x => !x.truth).forEach(x => {
      const li = el("li"); li.append(el("b", null, "„" + x.t + "”"), el("span", null, " · laž: " + x.authors.join(", ") + (x.voters.length ? " · prevareni: " + x.voters.join(", ") : " · nitko nije nasjeo")));
      box.append(li);
    });
    const tr = (st.reveal || []).find(x => x.truth);
    $("bfTruthBy").textContent = tr && tr.voters.length ? "Istinu su pogodili: " + tr.voters.join(", ") : "Istinu nitko nije pogodio!";
    players($("bfRList"), st, false);
  } else if(st.phase === "end"){
    part("bfEnd"); players($("bfEList"), st, false);
    const top = (st.players || [])[0];
    $("bfWin").textContent = top ? "🏆 Pobjednik: " + top.name + " (" + top.score + " b)" : "";
  }
  B.drawn = tag;
}
async function loop(){
  const me = B;
  while(B === me){
    if($("blef").classList.contains("hidden")){ B = null; return; }
    try{ B.st = await call("blef_state", {me: B.me}); draw(); }
    catch(e){ if(/ne postoji|izbacio/.test(e.message)){ msg(e.message); part("bfIntro"); B = null; return; } }
    if(B && B.st && B.st.phase === "end") return;
    await sleep(1000);
  }
}
$("bfLock").addEventListener("click", async () => {
  const b = $("bfLock"); if(!B) return; b.disabled = true;
  try{ await call("blef_lock", {me: B.me, zak: !b.dataset.on}); }catch(e){ $("bfLobbyNote").textContent = e.message; }
  finally{ b.disabled = false; }
});
async function start(){ $("bfStart").disabled = true; try{ await call("blef_start", {me: B.me}); }catch(e){ $("bfLobbyNote").textContent = e.message; } }
async function send(){
  const t = $("bfLie").value.trim(); if(!t){ $("bfWNote").textContent = ERR.blef_prazno; return; }
  $("bfSend").disabled = true;
  try{ await call("blef_lie", {me: B.me, t}); $("bfWNote").textContent = "Tvoja laž: „" + t + "”. Možeš je promijeniti dok traje vrijeme."; }
  catch(e){ $("bfWNote").textContent = e.message; }
  finally{ $("bfSend").disabled = false; }
}
async function vote(id){ try{ await call("blef_vote", {me: B.me, opt: id}); B.st.my_vote = id; draw(); }catch(e){ $("bfVNote").textContent = e.message; } }

$("blefBtn").classList.remove("hidden");
$("blefBtn").addEventListener("click", () => open(""));
$("bfCreate").addEventListener("click", () => enter("blef_create", {}, $("bfCreate")));
$("bfJoin").addEventListener("click", () => join());
$("bfCode").addEventListener("keydown", e => { if(e.key === "Enter") join(); });
$("bfShare").addEventListener("click", share);
$("bfStart").addEventListener("click", start);
$("bfSend").addEventListener("click", send);
$("bfLie").addEventListener("keydown", e => { if(e.key === "Enter"){ e.preventDefault(); send(); } });
$("bfAgain").addEventListener("click", () => open(""));
document.querySelectorAll("#blef [data-home]").forEach(b => b.addEventListener("click", () => { B = null; }));
// poveznica s pozivom: ?blef=KOD
const inv = new URLSearchParams(location.search).get("blef");
if(inv && /^[A-Za-z0-9]{4,6}$/.test(inv)){ history.replaceState(null, "", location.pathname); setTimeout(() => open(inv.toUpperCase()), 300); }
})();
