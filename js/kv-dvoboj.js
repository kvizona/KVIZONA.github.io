"use strict";
// KVIZONA · Dvoboj uživo: dva igrača istodobno igraju istih 10 pitanja.
// Pitanja, odgovore i bodove vodi server (sql/15-dvoboj.sql); ovaj modul samo prikazuje stanje i svake sekunde pita server što je novo.
(() => {
const G = window.KvizonaGames, CFG = window.KVIZONA || {};
const ON = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(String(CFG.url || "").replace(/\/$/, "")) && String(CFG.anonKey || "").length > 20;
const $ = id => document.getElementById(id);
if(!G || !$("dvu") || !ON) return;
const ERR = {
  dvoboj_nema: "Soba s tim kodom ne postoji ili je istekla.",
  dvoboj_pun: "U toj sobi već igraju dva igrača.",
  dvoboj_sam: "Ne možeš igrati sam protiv sebe. Pošalji kod prijatelju!",
  dvoboj_nema_pitanja: "Dvoboj trenutačno nije dostupan. Pokušaj kasnije.",
  dvoboj_revans_postoji: "Revanš je već predložen.",
  igra_previse: "Trenutačno je otvoreno previše dvoboja. Pokušaj za nekoliko minuta.",
  igra_nema_pokusaja: "Dvoboj je završen.",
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
let D = null;   // {play, code, me, st, phase: "wait"|"game"|"end", mine: kod revanša koji sam ja predložio}

function part(id){ ["duIntro","duWait","duEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
function msg(t){ $("duMsg").textContent = t || ""; $("duMsg").classList.toggle("hidden", !t); }
function myName(){
  const acc = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  return acc || $("duName").value.trim() || G.store("kvizona_ime") || "";
}
function open(code){
  stop(); G.show("dvu"); part("duIntro"); msg("");
  const acc = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  $("duNameRow").classList.toggle("hidden", !!acc);
  if(!acc) $("duName").value = G.store("kvizona_ime") || "";
  $("duCode").value = code || "";
  if(code) $("duJoin").focus();
}
function needName(){
  const n = myName().slice(0, 20).replace(/[<>]/g, "");
  if(!n){ msg("Upiši ime ili nadimak da te protivnik prepozna."); $("duName").focus(); return null; }
  G.store("kvizona_ime", n); return n;
}
async function enter(fn, args, btn){
  btn.disabled = true; msg("");
  try{
    const r = await call(fn, args);
    D = {play: r.play, code: r.code, me: r.me, st: null, phase: "wait", mine: null};
    $("duShowCode").textContent = r.code; $("duShareMsg").classList.add("hidden");
    $("duShare").classList.toggle("hidden", r.me !== 1);
    $("duStatus").textContent = r.me === 1 ? "Čekam protivnika… Pošalji mu kod ili poveznicu." : "Ulaziš u dvoboj…";
    G.show("dvu"); part("duWait"); loop();
  }catch(e){ msg(e.message); }
  finally{ btn.disabled = false; }
}
function create(){ const n = needName(); if(n) enter("duel_create", {nm: n}, $("duCreate")); }
function join(code){
  const n = needName(); if(!n) return;
  code = String(code || $("duCode").value).trim().toUpperCase();
  if(!/^[A-Z0-9]{4,6}$/.test(code)){ msg("Kod sobe ima 6 znakova."); return; }
  enter("duel_enter", {c: code, nm: n}, $("duJoin"));
}
function link(code){ return location.origin + location.pathname.replace(/index\.html$/, "") + "?du=" + code; }
async function share(){
  const text = "⚔️ Izazivam te na dvoboj uživo u Kvizoni! Kod sobe: " + D.code + "\n" + link(D.code), m = $("duShareMsg");
  try{ if(navigator.share){ await navigator.share({text}); return; } await navigator.clipboard.writeText(text); m.textContent = "Poziv je kopiran. Zalijepi ga prijatelju u poruku."; }
  catch(e){ if(e && e.name === "AbortError") return; m.textContent = text; }
  m.classList.remove("hidden");
}

// ---------- praćenje stanja (svake sekunde) ----------
function stop(){ D = null; $("duBar").classList.add("hidden"); }
function visible(){ return !$("dvu").classList.contains("hidden") || !$("game").classList.contains("hidden"); }
async function loop(){
  const me = D;
  while(D === me){
    if(!visible()){ stop(); return; }
    try{ D.st = await call("duel_state", {p: D.play}); draw(); }catch{ /* kratki prekid veze: pokušaj ponovno */ }
    if(D !== me) return;
    if(D.phase === "wait" && D.st && D.st.joined && D.st.start_in <= 0) begin();
    await sleep(1000);
  }
}
function draw(){
  const s = D.st;
  if(D.phase === "wait"){
    if(!s.joined) return;
    $("duShare").classList.add("hidden"); $("duShareMsg").classList.add("hidden");
    $("duStatus").textContent = "Protivnik: " + s.op_name + " · počinjemo za " + Math.max(1, Math.ceil(s.start_in)) + "…";
  } else if(D.phase === "game"){
    const bar = $("duBar"), st = s.left === "on" ? s.op_name + " je napustio dvoboj" : s.op_answered ? "✓ odgovorio/la" : "razmišlja…";
    const a = document.createElement("span"); a.textContent = "Ti: " + s.my_score;
    const b = document.createElement("span"); b.textContent = s.op_name + ": " + s.op_score + " ";
    const em = document.createElement("em"); em.textContent = st; b.append(em);
    bar.replaceChildren(a, b); bar.classList.remove("hidden");
  } else if(D.phase === "end") final();
}
async function begin(){
  D.phase = "starting";
  const me = D;
  try{
    let q;
    do{ q = await call("duel_next", {p: D.play}); if(q.wait) await sleep(500); }while(q && q.wait && D === me);
    if(D !== me) return;
    D.phase = "game";
    G.playServer({play: D.play, n: D.st.n, score: 0, q}, {mode: "duel", title: "⚔️ Dvoboj · " + D.st.op_name, onDone: done, next});
    draw();
  }catch(e){ D.phase = "wait"; msg(e.message); }
}
// Sljedeće pitanje: čeka dok protivnik ne odgovori na prethodno.
async function next(){
  const me = D, nb = $("next");
  try{
    for(;;){
      const q = await call("duel_next", {p: me.play});
      if(D !== me) return null;
      if(!q.wait){ nb.textContent = "Dalje"; return q; }
      nb.textContent = "Čekam da " + (D.st ? D.st.op_name : "protivnik") + " odgovori…";
      await sleep(700);
    }
  }finally{ nb.textContent = "Dalje"; }
}
function done(){
  if(!D) return G.show("home");
  D.phase = "end"; $("duBar").classList.add("hidden");
  G.show("dvu"); part("duEnd"); msg("");
  $("duRematch").classList.add("hidden"); $("duAccept").classList.add("hidden");
  $("duRes").textContent = "Čekam da protivnik završi…"; $("duScore").textContent = "";
  if(D.st) final();
}
function final(){
  const s = D.st;
  if(!(s.my_done && (s.op_done || s.left === "on"))) return;
  const win = s.left === "on" || s.my_score > s.op_score || (s.my_score === s.op_score && s.my_ms < s.op_ms);
  const tie = s.left !== "on" && s.my_score === s.op_score && s.my_ms === s.op_ms;
  $("duRes").textContent = tie ? "🤝 Neriješeno!" : win ? "🏆 Pobijedio/la si!" : "Pobijedio/la je " + s.op_name;
  $("duScore").textContent = s.left === "on" ? s.op_name + " je napustio/la dvoboj. Tvoj rezultat: " + s.my_score + " bodova."
    : "Ti: " + s.my_score + " (" + s.my_correct + "/" + s.n + ", " + (s.my_ms / 1000).toFixed(1) + " s) · " + s.op_name + ": " + s.op_score + " (" + s.op_correct + "/" + s.n + ", " + (s.op_ms / 1000).toFixed(1) + " s)";
  const offer = s.rematch && s.rematch !== D.mine;
  $("duRematch").classList.toggle("hidden", !!s.rematch || s.left === "on");
  $("duAccept").classList.toggle("hidden", !offer);
  if(offer) $("duAccept").textContent = "🔁 " + s.op_name + " traži revanš: prihvati!";
  if(s.rematch && s.rematch === D.mine) $("duScore").textContent += " · Revanš je predložen, čekam protivnika…";
}
async function rematch(){
  $("duRematch").disabled = true;
  try{
    const r = await call("duel_rematch", {p: D.play});
    D = {play: r.play, code: r.code, me: 1, st: null, phase: "wait", mine: r.code};
    $("duShowCode").textContent = r.code; $("duShare").classList.add("hidden");
    $("duStatus").textContent = "Revanš je predložen. Čekam protivnika…";
    part("duWait"); loop();
  }catch(e){ msg(e.message); }
  finally{ $("duRematch").disabled = false; }
}

$("dvuBtn").classList.remove("hidden");
$("dvuBtn").addEventListener("click", () => open(""));
$("duCreate").addEventListener("click", create);
$("duJoin").addEventListener("click", () => join());
$("duCode").addEventListener("keydown", e => { if(e.key === "Enter") join(); });
$("duShare").addEventListener("click", share);
$("duRematch").addEventListener("click", rematch);
$("duAccept").addEventListener("click", () => { const c = D && D.st && D.st.rematch; stop(); if(c) join(c); });
document.querySelectorAll("#dvu [data-home]").forEach(b => b.addEventListener("click", stop));
// poveznica s pozivom: ?du=KOD
const inv = new URLSearchParams(location.search).get("du");
if(inv && /^[A-Za-z0-9]{4,6}$/.test(inv)){
  history.replaceState(null, "", location.pathname);
  setTimeout(() => open(inv.toUpperCase()), 300);
}
window.KvizonaDuel = {open};
})();
