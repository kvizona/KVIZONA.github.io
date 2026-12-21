"use strict";
// KVIZONA · Brzalica (60 s točno/netočno) i Riječ dana (5 slova, 7 pokušaja, jedno slovo otkriveno)
(() => {
const G = window.KvizonaGames;
if(!G) return;
const $ = id => document.getElementById(id);
const el = G.el;
const shuffle = a => { const r = a.slice(); for(let i = r.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const showMsg = (id, text) => { const m = $(id); m.textContent = text; m.classList.remove("hidden"); };
async function shareText(text, msgId){
  try{
    if(navigator.share){ await navigator.share({text}); return; }
    await navigator.clipboard.writeText(text);
    showMsg(msgId, "Kopirano! Zalijepi u WhatsApp, Viber ili poruku.");
  }catch(e){ if(!e || e.name !== "AbortError") showMsg(msgId, text); }
}
const SITE = location.origin + location.pathname.replace(/index\.html$/, "");

// ================= BRZALICA =================
const BL_TIME = 60;
let bl = null;
function blPool(){
  const P = G.pool(), out = [];
  G.sets.forEach(set => Object.keys(set).forEach(k => (P[k] || []).forEach(q => { if(q.type === "istina") out.push(q); })));
  return out;
}
function blOpen(){
  G.show("blitz");
  $("blIntro").classList.remove("hidden"); $("blGame").classList.add("hidden"); $("blEnd").classList.add("hidden");
  const best = G.store("kvizona_blitz");
  $("blBest").textContent = best ? "Tvoj rekord: " + best + " točnih." : "";
}
function blStart(){
  const pool = shuffle(blPool());
  if(!pool.length) return;
  bl = {list: pool, i: 0, ok: 0, bad: 0, log: [], end: Date.now() + BL_TIME * 1000, busy: false};
  $("blIntro").classList.add("hidden"); $("blEnd").classList.add("hidden"); $("blGame").classList.remove("hidden"); $("blRevBox").classList.add("hidden");
  $("blShareMsg").classList.add("hidden");
  blDraw();
  clearInterval(bl.timer);
  bl.timer = setInterval(blTick, 100); blTick();
}
function blDraw(){
  if(bl.i >= bl.list.length){ bl.list = shuffle(bl.list); bl.i = 0; }
  $("blQ").textContent = bl.list[bl.i].question;
  $("blScore").textContent = "✅ " + bl.ok + " · ❌ " + bl.bad;
}
function blTick(){
  if(!bl) return;
  const left = Math.max(0, (bl.end - Date.now()) / 1000);
  $("blBar").firstElementChild.style.width = (left / BL_TIME * 100) + "%";
  $("blBar").classList.toggle("low", left <= 10);
  $("blTime").textContent = "⏱️ " + Math.ceil(left) + " s";
  if(left <= 0) blFinish();
}
function blAnswer(v){
  if(!bl || bl.busy || $("blGame").classList.contains("hidden")) return;
  const q = bl.list[bl.i], ok = q.correct === v, card = $("blitz");
  if(ok) bl.ok++; else bl.bad++;
  bl.log.push({q, v, ok});                                   // za pregled odgovora na kraju
  if(G.review) G.review(q, ok);                              // pogrešne tvrdnje idu u „Ponovi i zapamti”
  card.classList.remove("flash-ok", "flash-bad"); void card.offsetWidth; card.classList.add(ok ? "flash-ok" : "flash-bad");
  bl.i++; blDraw();
}
function blFinish(){
  clearInterval(bl.timer);
  const n = bl.ok, best = G.store("kvizona_blitz") || 0;
  if(n > best) G.store("kvizona_blitz", n);
  $("blGame").classList.add("hidden"); $("blEnd").classList.remove("hidden");
  $("blFinal").textContent = n + " točnih";
  $("blMsg").textContent = (n > best && best ? "🎉 Novi rekord! " : "") + "Netočnih: " + bl.bad + "." + (n <= best ? " Rekord: " + best + "." : "");
  bl.share = "Kvizona ⚡ Brzalica\n" + n + " točnih u 60 sekundi" + (bl.bad ? " (" + bl.bad + " netočnih)" : "") + "\nMožeš li bolje? " + SITE;
  bl.done = true;
  blReview();
}
// Pregled odgovora: sve odgovorene tvrdnje redom, s točnim odgovorom i objašnjenjem; kod netočnih i igračev odgovor.
const tf = b => b ? "Točno" : "Netočno";
function blReview(){
  const list = $("blRev"); list.replaceChildren();
  bl.log.forEach(({q, v, ok}) => {
    const li = el("li", ok ? "ok" : "bad");
    const bi = el("span", "bi", ok ? "✅" : "❌"); bi.setAttribute("role", "img"); bi.setAttribute("aria-label", ok ? "Točno odgovoreno" : "Netočno odgovoreno");
    li.append(bi);
    const tx = el("div", "bx");
    tx.append(el("p", "bt", q.question));
    tx.append(el("p", "ba", "Točan odgovor: " + tf(q.correct) + (ok ? "" : " · Tvoj odgovor: " + tf(v))));
    if(q.explanation) tx.append(el("small", null, q.explanation));
    li.append(tx); list.append(li);
  });
  $("blOnlyBad").checked = false; list.classList.remove("onlybad");
  $("blRevBox").classList.toggle("hidden", !bl.log.length);
}
$("blOnlyBad").addEventListener("change", e => $("blRev").classList.toggle("onlybad", e.target.checked));
$("blitzBtn").addEventListener("click", blOpen);
$("blStart").addEventListener("click", blStart);
$("blAgain").addEventListener("click", blStart);
$("blT").addEventListener("click", () => blAnswer(true));
$("blF").addEventListener("click", () => blAnswer(false));
$("blShare").addEventListener("click", () => bl && shareText(bl.share, "blShareMsg"));
document.querySelectorAll("#blitz [data-home]").forEach(b => b.addEventListener("click", () => { if(bl) clearInterval(bl.timer); }));

// ================= RIJEČ DANA =================
const WORDS = (window.KVIZONA_WORDS || []).filter(w => [...w].length === 5);
const WINFO = window.KVIZONA_WORD_INFO || {};
// Prihvaćaju se samo riječi s popisa (ako se popis nije učitao, prihvaća se sve).
const DICT = new Set((window.KVIZONA_DICT || "").split(" ").filter(Boolean).concat(WORDS));
const isWord = w => DICT.size <= WORDS.length || DICT.has(w);
const ROWS = [["e","r","t","z","u","i","o","p","š","đ"], ["a","s","d","f","g","h","j","k","l","č","ć","ž"], ["ENTER","c","v","b","n","m","⌫"]];
const LETTERS = new Set(ROWS.flat().filter(k => k.length === 1));
const START = Date.UTC(2026, 11, 7);
function dayNo(){ const [y, m, d] = G.today().split("-").map(Number); return Math.round((Date.UTC(y, m - 1, d) - START) / 864e5); }
function seededOrder(){
  let s = 20261207; const r = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const a = WORDS.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a;
}
let W = null;
function answerFor(n){ const o = seededOrder(); return o[((n % o.length) + o.length) % o.length]; }
function wLoad(){
  const n = dayNo(), saved = G.store("kvizona_word");
  W = saved && saved.day === n ? saved : {day: n, guesses: [], done: false, win: false, hint: false};
  W.answer = answerFor(n); W.rev = n % 5; wReset();
}
const TRIES = 7;
// Novi red: otkriveno slovo je već upisano (može se i prepisati), kursor je na prvoj kućici.
function wReset(){ W.cur = ["", "", "", "", ""]; W.cur[W.rev] = [...W.answer][W.rev]; W.pos = 0; }
function wSave(){ G.store("kvizona_word", {day: W.day, guesses: W.guesses, done: W.done, win: W.win, hint: !!W.hint}); }
function score(guess, ans){
  const g = [...guess], a = [...ans], res = Array(5).fill("n"), left = {};
  a.forEach((c, i) => { if(g[i] === c) res[i] = "g"; else left[c] = (left[c] || 0) + 1; });
  g.forEach((c, i) => { if(res[i] !== "g" && left[c]){ res[i] = "y"; left[c]--; } });
  return res;
}
function wDraw(){
  const b = $("wBoard"); b.replaceChildren();
  for(let r = 0; r < TRIES; r++){
    const row = el("div", "wrow"); row.id = "wr" + r;
    const g = W.guesses[r], live = r === W.guesses.length && !W.done ? W.cur : null;
    const chars = g ? [...g] : live ? live : [];
    const res = g ? score(g, W.answer) : null;
    for(let c = 0; c < 5; c++){
      const rev = live && c === W.rev && chars[c] === [...W.answer][W.rev];
      const cell = el("div", "wcell" + (res ? " " + res[c] : rev ? " rev" : chars[c] ? " f" : "") + (live && c === W.pos ? " cur" : ""), chars[c] || "");
      if(live){ cell.classList.add("live"); cell.addEventListener("click", () => { W.pos = c; msg(""); wDraw(); }); }
      if(rev) cell.title = "Otkriveno slovo";
      row.append(cell);
    }
    b.append(row);
  }
  const best = {};
  W.guesses.forEach(g => score(g, W.answer).forEach((r, i) => { const ch = [...g][i], rank = {g: 3, y: 2, n: 1}; if(!best[ch] || rank[r] > rank[best[ch]]) best[ch] = r; }));
  const k = $("wKeys"); k.replaceChildren();
  ROWS.forEach(row => {
    const div = el("div", "wkrow");
    row.forEach(key => {
      const btn = el("button", "wkey" + (key.length > 1 ? " wide" : "") + (best[key] ? " " + best[key] : ""), key === "ENTER" ? "Potvrdi" : key);
      btn.type = "button"; btn.addEventListener("click", () => wKey(key)); div.append(btn);
    });
    k.append(div);
  });
  const inf = WINFO[W.answer] || [];
  $("wTheme").textContent = inf[0] ? "Tema: " + inf[0] : "";
  const canHint = !!inf[1] && (W.hint || W.done || W.guesses.length >= 3);
  $("wHintBtn").classList.toggle("hidden", !canHint || W.hint || W.done);
  $("wHint").classList.toggle("hidden", !(canHint && (W.hint || W.done)));
  $("wHint").textContent = inf[1] ? "💡 " + inf[1] : "";
  $("wHintWait").classList.toggle("hidden", !inf[1] || canHint);
  $("wHintWait").textContent = "💡 Trag se otvara nakon 3. pokušaja (još " + Math.max(0, 3 - W.guesses.length) + ").";
  $("wEnd").classList.toggle("hidden", !W.done);
  if(W.done) wEndInfo();
}
function msg(t){ $("wMsg").textContent = t; }
function wKey(key){
  if(!W || W.done) return;
  if(key === "⌫" || key === "Backspace"){
    // Briše slovo pod kursorom; ako je kućica prazna, briše slovo lijevo.
    let p = W.pos;
    if(p > 4 || !W.cur[p]) p = Math.min(W.pos, 5) - 1;
    if(p >= 0){ W.cur[p] = ""; W.pos = p; }
    msg(""); return wDraw();
  }
  if(key === "Delete"){ if(W.pos <= 4) W.cur[W.pos] = ""; return wDraw(); }
  if(key === "ArrowLeft"){ W.pos = Math.max(0, Math.min(W.pos, 5) - 1); return wDraw(); }
  if(key === "ArrowRight"){ W.pos = Math.min(4, W.pos + 1); return wDraw(); }
  if(key === "ENTER" || key === "Enter"){
    if(W.cur.some(c => !c)){ msg("Popuni svih 5 kućica."); const row = $("wr" + W.guesses.length); row?.classList.remove("shake"); void row?.offsetWidth; row?.classList.add("shake"); return; }
    const word = W.cur.join("");
    if(!isWord(word)){ msg("Te riječi nema na popisu. Pokušaj drugu – pokušaj se ne broji."); const row = $("wr" + W.guesses.length); row?.classList.remove("shake"); void row?.offsetWidth; row?.classList.add("shake"); return; }
    W.guesses.push(word); wReset();
    if(W.guesses[W.guesses.length - 1] === W.answer){ W.done = true; W.win = true; msg(["Genijalno!", "Odlično!", "Bravo!", "Lijepo!", "Uspjelo je!", "Dobro je!", "Uf, za dlaku!"][W.guesses.length - 1]); wStats(true); }
    else if(W.guesses.length >= TRIES){ W.done = true; msg("Riječ je bila: " + W.answer.toUpperCase()); wStats(false); }
    else msg("");
    wSave(); return wDraw();
  }
  const ch = key.toLowerCase();
  if(LETTERS.has(ch)){
    if(W.pos > 4) return; // red je pun: novo slovo tek nakon brisanja ili dodira kućice
    const emptyFrom = from => { const r = [0, 1, 2, 3, 4].filter(i => i >= from).find(i => !W.cur[i]); return r !== undefined ? r : W.cur.findIndex(c => !c); };
    msg("");
    // Slovo se upisuje u bilo koju kućicu, pa i preko otkrivenog slova.
    W.cur[W.pos] = ch;
    if(W.pos + 1 === W.rev && W.cur[W.rev]) W.pos = W.rev;
    else { const n = emptyFrom(W.pos + 1); W.pos = n >= 0 ? n : 5; }
    wDraw();
  }
}
function wStats(win){
  const s = G.store("kvizona_word_stats") || {played: 0, wins: 0, streak: 0, best: 0, last: null};
  if(s.last === W.day) return;
  s.played++; if(win){ s.wins++; s.streak = s.last === W.day - 1 ? s.streak + 1 : 1; s.best = Math.max(s.best, s.streak); } else s.streak = 0;
  s.last = W.day; G.store("kvizona_word_stats", s);
}
function wEndInfo(){
  const s = G.store("kvizona_word_stats") || {played: 0, wins: 0, streak: 0, best: 0};
  $("wStats").textContent = "Odigrano: " + s.played + " · Pogođeno: " + s.wins + " · Niz: " + s.streak + " · Najduži niz: " + s.best + ". Nova riječ sutra!";
  if(!$("wMsg").textContent) msg(W.win ? "Pogođeno iz " + W.guesses.length + ". pokušaja!" : "Riječ je bila: " + W.answer.toUpperCase());
}
function wShare(){
  // Rezultat se dijeli kao rečenica, bez mreže kvadratića.
  const [y, m, d] = G.today().split("-");
  const res = W.win ? "pogođena u " + W.guesses.length + ". pokušaju od " + TRIES : "nije pogođena u " + TRIES + " pokušaja";
  shareText("Kvizona 🔤 Riječ dana " + Number(d) + ". " + Number(m) + ".: " + res + (W.hint ? ", uz 💡 trag." : ", bez traga.") + "\n" + SITE, "wShareMsg");
}
function wOpen(){
  wLoad(); msg(""); $("wShareMsg").classList.add("hidden");
  const first = !G.store("kvizona_word_help"); $("wHelp").classList.toggle("hidden", !first); if(first) G.store("kvizona_word_help", 1);
  G.show("word"); wDraw();
}
$("wHelpBtn").addEventListener("click", () => $("wHelp").classList.toggle("hidden"));
$("wHelpClose").addEventListener("click", () => $("wHelp").classList.add("hidden"));
$("wHintBtn").addEventListener("click", () => { if(!W || W.done) return; W.hint = true; wSave(); wDraw(); });
$("wordBtn").addEventListener("click", wOpen);
$("wShare").addEventListener("click", wShare);
document.addEventListener("keydown", e => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if(!$("word").classList.contains("hidden")){ if(["Enter", "Backspace", "Delete", "ArrowLeft", "ArrowRight"].includes(e.key) || e.key.length === 1){ e.preventDefault(); wKey(e.key); } return; }
  if(!$("blitz").classList.contains("hidden") && !$("blGame").classList.contains("hidden")){
    if(e.key === "ArrowLeft"){ e.preventDefault(); blAnswer(true); } else if(e.key === "ArrowRight"){ e.preventDefault(); blAnswer(false); }
  }
});
})();
