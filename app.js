"use strict";
(() => {
const CATS = window.KVIZONA_CATS, SCHOOL = window.KVIZONA_SCHOOL, FAN = window.KVIZONA_FAN || {};
const THEME = window.KVIZONA_THEME || {}, LOCAL = window.KVIZONA_LOCAL || {};
const ALLC = Object.assign({}, CATS, SCHOOL, FAN, THEME, LOCAL);
const CFG = window.KVIZONA || {};
const REMOTE = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(String(CFG.url||"").replace(/\/$/,"")) && String(CFG.anonKey||"").length > 20;
const API = REMOTE ? String(CFG.url).replace(/\/$/,"") : "";
const MIX_SIZE = 10, ROUND_MAX = 10;
const TIMES = {abc:15, upis:25, istina:12, uljez:20, tragovi:40, slike:20, prebroji:25, sat:25, redom:30, spoji:40, zastava:15, karta:20, asocijacija:150, procjena:25, veza:30, vise:12};
const CLUE_EVERY = 8;                 // sekundi do sljedećeg traga
const SLOW_CATS = {s12:30, s34:30, hp:22, tolkien:22, nogomet:20, domace:20, marvel:20, starwars:20, pokemon:20, ww2:22, f1:22, kosarka:20, mozgalice:30, rukomet:20, disney:20, got:22, matura:22, automoto:22, osnovna:22};   // mlađi razredi i teška fan pitanja imaju više vremena
const $ = id => document.getElementById(id);
const POOL = {};
// Kviz za događaj: index.html?k=KOD
const EVT = (new URLSearchParams(location.search).get("k") || "").toUpperCase().trim();
const EVT_ON = REMOTE && /^[A-HJ-NP-Z2-9]{6}$/.test(EVT);
let isEvent = false, evtData = null, evtName = "";
let run, idx, score, locked, curName, lastKey = "mix", lastSubj = null, lastRaz = null, timer, left, limit;
// Zajednički alati iz js/kv-*.js (učitavaju se prije app.js)
const {shuffle, spojiOrder, seeded, ymd, today, yesterday, pretty, store, isStr, strs, valid, validFlag, norm, dist, matches, el, hrN,
       loadRemote, mergeRows, loadCached, remoteMeta, readMeta, writeMeta, saveCached, loadLocal, rpc,
       clockSvg, svgEl, flagSvg, mapSvg, flagSprite, Snd, SUBJ, RAZ_N, drawMaturaBtn, openMatura, cardImage, openWeek} = window.KV;
// Dijelovi koje koriste moduli (js/kv-matura.js, js/kv-ljestvica.js…)
window.KV.app = {POOL, start, show, progLine, badge: (...a) => badge(...a), get run(){ return run; }, isHard: q => isHard(q)};


function usePool(rows){
  Object.keys(POOL).forEach(k => delete POOL[k]);
  rows.filter(valid).forEach(q=>(POOL[q.category] ||= []).push(q));
  window.KV.setKnown(rows);   // poznati pojmovi za provjeru upisa (isti popis kao known_answers u SQL-u 66)
  REV_INDEX = null; buildMenu(); drawMaturaBtn(); if(window.KV.osnovna) window.KV.osnovna.draw(); drawReviewBtn(); drawDaily(); drawStreak(); drawBadgeBtn(); drawRecent();
  if($("catSearch").value.trim()) filterCats();
}
async function load(){
  if(EVT_ON) return loadEvent();
  try{
    let rows = await loadCached(), shown = false;
    if(rows){ usePool(rows); shown = true; }
    let fresh = null, meta = null;
    const getAll = () => loadRemote().then(r => r.length ? r : null).catch(e => { console.warn("Baza nedostupna", e); return null; });
    if(!shown){
      if(REMOTE) [meta, fresh] = await Promise.all([remoteMeta().catch(() => null), getAll()]);   // istodobno, ne jedno za drugim
      if(fresh){ saveCached(fresh); if(meta) writeMeta(meta, fresh.last, true); } else fresh = await loadLocal();
      usePool(fresh); shown = true;
    }else if(REMOTE){
      (async () => {
        const old = readMeta();
        meta = await remoteMeta().catch(() => null);
        if(!meta) return;
        if(meta === old.m && Date.now() - (old.t || 0) < 864e5) return;            // ništa novo
        const total = +meta.split("|")[0];
        let r = null;
        // Samo promjene: kad kopija ima id-ove pitanja, a potpuno preuzimanje nije starije od 7 dana.
        if(old.sync && rows.every(q => q._id) && Date.now() - (old.full || 0) < 7 * 864e5){
          const delta = await loadRemote(old.sync).catch(() => null);
          if(delta){
            const merged = mergeRows(rows, delta);
            if(merged.length === total){ r = merged; writeMeta(meta, delta.last); if(!delta.length) return; }
          }
        }
        if(!r){ r = await getAll(); if(!r) return; writeMeta(meta, r.last, true); }   // npr. pitanje je obrisano: sve ispočetka
        if(JSON.stringify(r) === JSON.stringify(rows)) return;                     // ista pitanja: ne crtaj ponovno
        saveCached(r);
        const apply = () => usePool(r);
        if(document.body.classList.contains("scrolling")) setTimeout(apply, 400); else apply();
      })();
    }
    $("loading").classList.add("hidden"); $("menu").classList.remove("hidden");
    if(REMOTE) $("weekBtn").classList.remove("hidden");
    if(DUEL) openDuel();
  }catch(e){
    console.error(e);
    $("loading").classList.add("hidden"); $("loadErr").classList.remove("hidden");
  }
}

const NEW_CATS = {olimpijske: "Novo", automoto: "Novo", f1: "Novo"};
const HARD_CATS = new Set(["automoto","hp","tolkien","domace","marvel","starwars","pokemon","ww2","disney","got","mozgalice"]);
const GROUP_COL = {ispiti:"#7c2d12", opce:"#1e2a5e", znanost:"#0f766e", zabava:"#7c3aed", sportfan:"#c2410c", fan:"#9d174d", hr:"#c8102e", jezici:"#0369a1", kraj:"#15803d", blagdani:"#b45309", zivot:"#a16207", skola:"#2563eb", ostalo:"#6b7280"};
function tile(box,key,c){
  const n = (POOL[key]||[]).length; if(!n) return;
  const b = el("button","cat"); b.type = "button"; b.dataset.key = key;
  b.append(el("i",null,c.i), el("b",null,c.n));   // broj pitanja prikazuje se samo u Maturi
  const pl = progLine(key); if(pl) b.append(el("small","prog", pl));
  if(NEW_CATS[key]) b.append(el("em","ctag new", NEW_CATS[key]));
  else if(HARD_CATS.has(key)) b.append(el("em","ctag hard","Teško"));
  b.addEventListener("click",()=> key==="matura" ? openMatura() : key==="osnovna" ? window.KV.osnovna.open() : start(key)); box.appendChild(b);
}
// ===== Ponovi i zapamti: pogrešno odgovorena pitanja vraćaju se nakon 1, 3, 7 i 14 dana =====
const REV_KEY = "kvizona_review", REV_DAYS = [1, 3, 7, 14];
let REV_INDEX = null;
const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
function revIndex(){
  if(REV_INDEX) return REV_INDEX;
  REV_INDEX = new Map();
  Object.values(POOL).forEach(list => list.forEach(q => REV_INDEX.set(hashKey(qkey(q)), q)));
  return REV_INDEX;
}
function reviewDue(){
  const rv = store(REV_KEY) || {}, day = dayNo(), idx = revIndex();
  return Object.keys(rv).filter(h => rv[h][1] <= day && idx.has(h)).map(h => idx.get(h));
}
function trackReview(cur, ok){
  if(isEvent || !cur || !cur.src || !ALLC[cur.src.category]) return;
  const rv = store(REV_KEY) || {}, h = hashKey(qkey(cur.src)), day = dayNo();
  if(!ok) rv[h] = [0, day + REV_DAYS[0]];
  else if(rv[h] && rv[h][1] <= day){
    const box = rv[h][0] + 1;
    if(box >= REV_DAYS.length) delete rv[h]; else rv[h] = [box, day + REV_DAYS[box]];
  } else return;
  const keys = Object.keys(rv); if(keys.length > 1500) keys.slice(0, keys.length - 1500).forEach(k => delete rv[k]);
  store(REV_KEY, rv);
}
function drawReviewBtn(){
  const btn = $("reviewBtn"); if(!btn || !Object.keys(POOL).length) return;
  const rv = store(REV_KEY) || {}, total = Object.keys(rv).length, due = total ? reviewDue().length : 0;
  btn.classList.toggle("hidden", !total);
  btn.disabled = !due;
  btn.textContent = due ? "🔁 Ponovi i zapamti · " + due : "🔁 U učenju · " + total;
}
$("reviewBtn").addEventListener("click", () => start("review"));

// ===== Moj napredak: najbolji rezultat, broj igara i točnost po kategoriji =====
const PROG_KEY = "kvizona_prog";
function trackProgress(correct, total){
  if(isEvent || isDaily || duelVs || lastKey === "mix" || lastKey === "review" || !total) return;
  const k = lastKey === "osnovna" ? "osnovna:" + lastRaz + (lastSubj ? ":" + lastSubj : "") : lastKey + (lastKey === "matura" && lastSubj ? ":" + lastSubj : "");
  const p = store(PROG_KEY) || {}, s = p[k] || {n:0, b:0, t:total, c:0, a:0};
  s.n++; s.c += correct; s.a += total;
  if(correct / total >= s.b / (s.t || 1)){ s.b = correct; s.t = total; }
  p[k] = s; store(PROG_KEY, p);
}
function progLine(k){
  const s = (store(PROG_KEY) || {})[k]; if(!s) return "";
  return "★ " + s.b + "/" + s.t + " · " + s.n + "×";
}
function refreshProgTiles(){
  document.querySelectorAll("#groups .cat").forEach(b => {
    const k = b.dataset.key; if(!k) return;
    const pl = progLine(k), old = b.querySelector(".prog");
    if(pl){ if(old) old.textContent = pl; else b.append(el("small","prog",pl)); } else if(old) old.remove();
  });
}
function progName(k){
  const [c, sub] = k.split(":");
  if(c === "matura" && sub){ const s = SUBJ.find(x => x.k === sub); return "🎓 Matura · " + (s ? s.n : sub); }
  if(c === "osnovna" && sub){ const [, r, p] = k.split(":"), s = (window.KV.OS_SUBJ || []).find(x => x.k === p); return "🏫 " + r + ". razred" + (p ? " · " + (p === "ni" ? "nacionalni ispit" : s ? s.n : p) : ""); }
  return ALLC[c] ? ALLC[c].i + " " + ALLC[c].n : null;
}

function openProgress(){
  const p = store(PROG_KEY) || {}, rows = Object.entries(p).filter(([k]) => progName(k)).map(([k, s]) => ({k, s, acc: s.a ? s.c / s.a : 0}));
  const games = rows.reduce((x, r) => x + r.s.n, 0), corr = rows.reduce((x, r) => x + r.s.c, 0), ans = rows.reduce((x, r) => x + r.s.a, 0);
  $("progSum").textContent = rows.length
    ? "Odigrao si " + games + " " + hrN(games, "partiju", "partije", "partija") + " u " + rows.length + " " + hrN(rows.length, "kategoriji", "kategorije", "kategorija") + " · točnost " + Math.round(100 * corr / ans) + " %"
    : "Još nema podataka. Odigraj neku kategoriju i ovdje će se pojaviti tvoj napredak.";
  const rv = store(REV_KEY) || {}, total = Object.keys(rv).length, due = total ? reviewDue().length : 0;
  const rb = $("progRev"); rb.replaceChildren();
  if(total){
    rb.append(el("b", null, "🔁 Ponovi i zapamti"), el("span", null, due ? "Danas za ponavljanje: " + due + ". Ukupno u učenju: " + total + "." : "U učenju: " + total + ". Sljedeće ponavljanje je uskoro."));
    if(due){ const go = el("button", "ghost small", "Ponovi sada"); go.type = "button"; go.addEventListener("click", () => start("review")); rb.append(go); }
  }
  rb.classList.toggle("hidden", !total);
  const top = $("progTop"); top.replaceChildren();
  const enough = rows.filter(r => r.s.a >= 10).sort((a, b) => b.acc - a.acc);
  if(enough.length >= 2){
    const box = (title, list) => { const d = el("div", "progbox"); d.append(el("b", null, title)); list.forEach(r => d.append(el("span", null, progName(r.k) + " · " + Math.round(r.acc * 100) + " %"))); return d; };
    const n = Math.min(3, Math.floor(enough.length / 2));
    const wrap = el("div", "progtop"); wrap.append(box("💪 Najjače", enough.slice(0, n)), box("🎯 Za vježbu", enough.slice(-n).reverse())); top.append(wrap);
  }
  const list = $("progList"); list.replaceChildren();
  rows.sort((a, b) => b.s.n - a.s.n).forEach(r => {
    const row = el("div", "progrow"), bar = el("div", "pbar"), fill = el("i");
    fill.style.width = Math.round(r.acc * 100) + "%"; bar.append(fill);
    row.append(el("span", "pn", progName(r.k)), el("span", "pv", "★ " + r.s.b + "/" + r.s.t + " · " + r.s.n + "× · " + Math.round(r.acc * 100) + " %"), bar);
    list.append(row);
  });
  show("napredak");
}
$("progBtn").addEventListener("click", openProgress);

// Vježba bez štoperice za Maturu (uključena dok je igrač ne isključi; izbor se pamti).
const noTimerNow = () => (lastKey==="matura" || lastKey==="osnovna" || lastKey==="s12") && !isDaily && !duelVs && !isEvent && store("kvizona_notimer") !== false;
// Početna stranica: kategorije su u sklopivim skupinama (window.KVIZONA_GROUPS u categories.js).
// Karte: jedna pločica otvara izbor između karte svijeta i karte Hrvatske
$("kartePick").addEventListener("click", () => { const r = $("karteRow"), open = r.classList.toggle("hidden") === false; $("kartePick").setAttribute("aria-expanded", String(open)); });
function groupState(){ return Object.fromEntries([...$("groups").children].map(d => [d.dataset.id, d.open])); }
function buildMenu(){
  const wrap = $("groups"); wrap.replaceChildren();
  const groups = (window.KVIZONA_GROUPS || []).map(g => Object.assign({}, g));
  const placed = new Set(groups.flatMap(g => g.cats));
  const rest = Object.keys(ALLC).filter(k => !placed.has(k) && k !== "matura" && k !== "osnovna");
  if(rest.length) groups.push({id: "ostalo", n: "Ostalo", i: "✨", cats: rest});
  const saved = store("kvizona_groups");
  groups.forEach(g => {
    const cats = g.cats.filter(k => ALLC[k] && (POOL[k] || []).length);
    if(!cats.length) return;
    const d = el("details", "grp"); d.dataset.id = g.id; d.style.setProperty("--gc", GROUP_COL[g.id] || "#1e2a5e");
    d.open = saved && g.id in saved ? !!saved[g.id] : !!g.open;
    const sum = el("summary");
    sum.append(el("span", "gi", g.i), el("b", null, g.n), el("span", "gn", String(cats.length)));
    const grid = el("div", "grid");
    cats.forEach(k => tile(grid, k, ALLC[k]));
    d.append(sum, grid);
    d.addEventListener("toggle", () => { if(!$("catSearch").value.trim()) store("kvizona_groups", groupState()); });
    wrap.append(d);
  });
}
function filterCats(){
  const q = norm($("catSearch").value), saved = store("kvizona_groups") || {};
  let any = false;
  [...$("groups").children].forEach(d => {
    let hits = 0;
    d.querySelectorAll(".cat").forEach(b => { const ok = !q || norm(b.textContent).includes(q); b.classList.toggle("hidden", !ok); if(ok) hits++; });
    d.classList.toggle("hidden", !!q && !hits);
    if(q) d.open = hits > 0;
    else d.open = d.dataset.id in saved ? !!saved[d.dataset.id] : d.dataset.id === "opce";
    if(hits) any = true;
  });
  $("catNone").classList.toggle("hidden", !q || any);
}
$("catSearch").addEventListener("input", filterCats);
function show(id){if(id==="home" && window.__swNew){ location.reload(); return; }clearInterval(timer);if(id!=="game"){ SRV = null; stopReading(); }["home","game","end","account","evt","week","badges","duel","blitz","word","karta","matura","napredak","turnir","prikaz","voditelj","kaladont","lanac","hrkarta","dvu","blef","osnovna","advent"].forEach(s=>$(s).classList.toggle("hidden",s!==id));window.scrollTo(0,0);
  document.body.classList.toggle("playing", id==="game" || id==="end");
  if(id==="home"){ drawRecent(); drawReviewBtn(); refreshProgTiles(); }
  if(id!=="game" && id!=="end") window.KvizonaScene?.rotate();
}

// Pamti odigrana pitanja u ovom pregledniku.
const SEEN_KEY = "kvizona_seen2";
function loadSeen(){ try{ return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || "[]")); }catch{ return new Set(); } }
function saveSeen(seen){ try{ localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-5000))); }catch{} }
const qkey = q => {
  const base = q.question + "|" + (q.clues || q.answers || (q.type==="redom" ? q.items : (q.pairs || []).flat())).join("|");
  const x = q.show || (q.type==="prebroji" ? JSON.stringify(q.items) : q.type==="sat" ? q.h + ":" + q.m : q.type==="asocijacija" ? JSON.stringify(q.cols) : q.type==="procjena" ? String(q.answer) : "");
  return x ? base + "|" + x : base;
};
function pick(set,size){
  const seen = loadSeen();
  const fresh = shuffle(set.filter(q=>!seen.has(qkey(q))));
  const old = shuffle(set.filter(q=>seen.has(qkey(q))));
  const chosen = fresh.concat(old).slice(0,size);
  if(fresh.length < size){ set.forEach(q=>seen.delete(qkey(q))); chosen.slice(fresh.length).forEach(q=>seen.add(qkey(q))); }
  chosen.slice(0,fresh.length).forEach(q=>seen.add(qkey(q)));
  saveSeen(seen);
  return chosen;
}
// ===== Serverski način: pitanja bez rješenja, svaki potez provjerava server (turnir, dnevni izazov, događaji) =====
let SRV = null;   // {mode, play, n, onDone, grid, last}
async function rpcA(name, body){
  const acc = window.KvizonaAccount, tok = acc && acc.token ? await acc.token() : null;
  const res = await fetch(API + "/rest/v1/rpc/" + name, {method:"POST", referrerPolicy:"no-referrer", cache:"no-store",
    headers:{apikey: CFG.anonKey, Authorization: "Bearer " + (tok || CFG.anonKey), "Content-Type":"application/json"}, body: JSON.stringify(body || {})});
  const text = await res.text(); let data = null; try{ data = text ? JSON.parse(text) : null; }catch{}
  if(!res.ok){ const e = new Error(String(data && data.message || "HTTP " + res.status)); e.status = res.status; throw e; }
  return data;
}
function fromPublic(q){
  const base = {srv:true, type:q.type, cat:q.cat, q:q.question, e:"", label:q.label || "", srvTime:q.time, srvLeft:q.tleft};
  switch(q.type){
    case "istina": return base;
    case "upis": return Object.assign(base, {accept: []});
    case "veza": return Object.assign(base, {words: q.words, accept: []});
    case "tragovi": return Object.assign(base, {clues: q.clues.slice(), total: q.total, shown: q.clues.length, accept: []});
    case "redom": return Object.assign(base, {mixed: q.mixed, items: [], pos: 0, miss: 0});
    case "spoji": return Object.assign(base, {left: q.left, right: q.right, pairs: [], done: 0, miss: 0});
    case "asocijacija": return Object.assign(base, {cols: Array.from({length: q.ncols}, () => ({clues: Array(q.nclues).fill(""), answers: []})), accept: [],
      open: Array.from({length: q.ncols}, () => Array(q.nclues).fill(0)), solved: Array(q.ncols).fill(0), opened: 0, miss: 0});
    case "procjena": return Object.assign(base, {min: q.min, max: q.max, step: q.step || 1, unit: q.unit || ""});
    case "vise": return Object.assign(base, {opts: q.opts.map(t => ({t, ok:false, v:""}))});
    default: return Object.assign(base, {opts: q.opts.map(t => ({t, ok:false})), show:q.show, sjena:!!q.sjena, h:q.h, m:q.m, flag:q.flag, img:q.img, mark:q.mark,
      pics: q.items ? shuffle(q.items.flatMap(([e,n]) => Array(n).fill(e))) : null});
  }
}
// Pokreće serversku igru u glavnom ekranu. r = odgovor *_start, opts = {mode, title, onDone(sažetak)}
function playServer(r, opts){
  SRV = {mode: opts.mode, play: r.play, n: r.n, onDone: opts.onDone, next: opts.next, grid: [], last: null};
  isDaily = false; isEvent = opts.mode === "event"; duelVs = null; lastKey = "srv"; curName = opts.title;
  run = Array(r.n); idx = r.q.i; run[idx] = fromPublic(r.q); score = r.score || 0;
  for(let k = 0; k < idx; k++) run[k] = {type:"abc", q:"", res:{ok:false, pts:0, your:"—"}};
  show("game"); render();
}
// Potez prema serveru; kod prekida veze javlja grešku i vraća null.
async function srvAct(cur, a){
  if(cur.pending) return null; cur.pending = true;
  try{ return await rpcA("sq_act", {p: SRV.play, a}); }
  catch(e){
    const vd = $("verdict"); vd.className = "verdict bad";
    vd.replaceChildren(el("span","vic","⚠"), el("span", null, /igra_nema_pokusaja|igra_pitanje_nije_poslano/.test(e.message) ? "Pokušaj je završen ili je vrijeme isteklo." : "Veza sa serverom je prekinuta. Pokušaj ponovno."));
    return null;
  } finally { cur.pending = false; }
}
// Konačan odgovor servera: prepiši rješenje u pitanje i bodove iz servera.
function srvApply(cur, r){
  const v = r.rv || {};
  if(cur.opts && v.right !== undefined) cur.opts.forEach((o, k) => { o.ok = k === v.right; if(v.vals) o.v = v.vals[k]; });
  if(v.truth !== undefined) cur.truth = v.truth;
  if(v.accept) cur.accept = v.accept;
  if(v.clues) cur.clues = v.clues;
  if(v.items) cur.items = v.items;
  if(v.pairs) cur.pairs = v.pairs;
  if(v.cols) cur.cols = v.cols;
  if(v.answer !== undefined) cur.answer = v.answer;
  cur.e = r.explanation || "";
  locked = true; clearInterval(timer);
  score = r.score; cur.res = {ok: r.ok, pts: r.pts, your: r.your};
  SRV.last = r; SRV.grid.push(!r.ok ? "🟥" : r.pts >= 10 ? "🟩" : "🟨");
}
async function srvChoose(cur, a, btn){
  if(locked || cur.pending) return;
  const r = await srvAct(cur, a); if(!r || locked) return;
  srvApply(cur, r);
  lockButtons(cur.type === "istina" ? (bb => bb.textContent === (cur.truth ? "Točno" : "Netočno")) : ((bb, k) => cur.opts[k] && cur.opts[k].ok));
  if(!r.ok && btn) btn.classList.add("bad");
  if(cur.type === "vise") showVals(cur);
  finish("", cur);
}
async function srvTimeUp(cur){
  if(locked || cur.pending) return;
  const r = await srvAct(cur, {k:"timeout"}); if(!r || locked) return;
  srvApply(cur, r); srvReveal(cur);
  finish("Vrijeme je isteklo. ", cur);
}
// Prikaz rješenja nakon isteka vremena ili neuspjeha (za interaktivne vrste).
function srvReveal(cur){
  const t = cur.type;
  if(t === "istina") lockButtons(bb => bb.textContent === (cur.truth ? "Točno" : "Netočno"));
  else if(cur.opts){ lockButtons((bb, k) => cur.opts[k] && cur.opts[k].ok); if(t === "vise") showVals(cur); }
  else if(t === "redom") revealRedom(cur);
  else if(t === "asocijacija") revealAsoc(cur);
  else if(t === "procjena"){ const r = $("pjRange"); if(r) r.disabled = true; }
  else if(t === "upis" || t === "veza" || t === "tragovi"){
    const inp = $("upisInput"); if(inp){ inp.disabled = true; inp.parentElement.querySelector("button").disabled = true; inp.classList.add("bad"); }
    if(t === "tragovi"){ $("moreBtn")?.remove(); cur.shown = cur.clues.length; drawClues(cur); $("cluePts")?.remove(); }
  }
  $("options").querySelectorAll("button").forEach(b => b.disabled = true);
}
function prep(q, rnd){
  const base = {src:q, type:q.type||"abc", cat:q.category, q:q.question, e:q.explanation||"", label:q.label||""};
  switch(base.type){
    case "upis":    return Object.assign(base,{accept:q.answers});
    case "istina":  return Object.assign(base,{truth:q.correct});
    case "uljez":   return Object.assign(base,{opts:shuffle(q.answers.map((t,i)=>({t,ok:i===q.correct})), rnd)});
    case "tragovi": return Object.assign(base,{clues:q.clues, accept:q.answers, shown:1});
    case "slike": case "sat": case "prebroji": case "zastava": case "karta":
      return Object.assign(base,{opts:shuffle(q.answers.map((t,i)=>({t,ok:i===q.correct})), rnd), show:q.show, sjena:!!q.sjena, h:q.h, m:q.m, flag:q.flag, img:q.img, mark:q.mark,
        pics: q.items ? shuffle(q.items.flatMap(([e,n]) => Array(n).fill(e)), rnd) : null});
    case "redom":   return Object.assign(base,{items:q.items, mixed:shuffle(q.items, rnd), pos:0, miss:0});
    case "procjena": return Object.assign(base,{min:q.min, max:q.max, step:q.step || 1, answer:q.answer, unit:q.unit || ""});
    case "veza":    return Object.assign(base,{words:q.clues, accept:q.answers});
    case "vise":    return Object.assign(base,{opts:q.answers.map((t,i)=>({t, ok:i===q.correct, v:q.vals ? q.vals[i] : ""}))});
    case "asocijacija": return Object.assign(base,{cols:q.cols, accept:q.answers, open:q.cols.map(() => [0,0,0,0]), solved:[0,0,0,0], opened:0, miss:0});
    case "spoji":   return Object.assign(base,{pairs:q.pairs}, spojiOrder(q.pairs, rnd), {done:0, miss:0});
    default:        return Object.assign(base,{type:"abc", opts:shuffle(q.answers.map((t,i)=>({t,ok:i===q.correct})), rnd)});
  }
}
let isDaily = false;
function startDaily(){
  duelVs = null;
  const done = store("kvizona_daily");
  if(done && done.date===today()) return share(done.text);
  const set = Object.keys(CATS).flatMap(k=>POOL[k]||[]).slice().sort((a,b)=>qkey(a)<qkey(b)?-1:1);
  if(!set.length) return;
  const rnd = seeded("kvizona|" + today());
  run = shuffle(set, rnd).slice(0, MIX_SIZE).map(q=>prep(q, rnd));
  isDaily = true; curName = "📅 Dnevni izazov"; lastKey = "mix";
  idx = 0; score = 0; show("game"); render();
}
function drawRecent(){
  const box = $("recent"); if(!box) return;
  const keys = (store("kvizona_recent") || []).filter(k => ALLC[k] && (POOL[k]||[]).length);
  box.replaceChildren(); box.classList.toggle("hidden", !keys.length);
  if(!keys.length) return;
  box.append(el("p","rtitle","↩️ Nastavi gdje si stao"));
  const row = el("div","rrow");
  keys.forEach(k => {
    const item = el("div","ritem"), b = el("button","rbtn"); b.type = "button"; b.dataset.k = k;
    b.append(el("span","ri",ALLC[k].i), el("span",null,ALLC[k].n)); b.addEventListener("click", () => k==="matura" ? openMatura() : k==="osnovna" ? window.KV.osnovna.open() : start(k));
    // ✕ briše samo zapis za ovu kategoriju; bodovi, značke i statistika ostaju
    const x = el("button","rx","✕"); x.type = "button"; x.dataset.k = k; x.setAttribute("aria-label", "Makni " + ALLC[k].n + " s popisa Nastavi gdje si stao");
    x.addEventListener("click", () => { forgetRecent(k); drawRecent(); });
    item.append(b, x); row.append(item);
  });
  box.append(row);
}
function forgetRecent(k){ const r = store("kvizona_recent"); if(r && r.includes(k)) store("kvizona_recent", r.filter(x => x !== k)); }
function drawDaily(){
  const done = store("kvizona_daily"), b = $("dailyBtn");
  const played = done && done.date===today();
  b.replaceChildren(el("span","dtxt"), el("em","dgo", played ? "📤 Podijeli" : "▶ Igraj"));
  b.firstChild.append(el("b",null,"📅 Dnevni izazov · " + pretty(today()).replace(/ \d{4}\.$/, "").replace(/ /g, "\u00a0")),
    el("span",null, played ? "✅ Odigrano: " + done.score + "/100 · novi izazov sutra" : "Istih 10 pitanja za sve danas, jedan pokušaj."));
  b.classList.toggle("done", !!played);
}
function drawStreak(){
  const st = store("kvizona_streak"), p = $("streak");
  const n = st && (st.last===today() || st.last===yesterday()) ? st.n : 0;
  p.textContent = "🔥 " + n + (n===1 ? " dan" : " dana") + " zaredom" + (st && st.last===today() ? "" : " · odigraj danas da niz ne pukne");
  p.classList.toggle("hidden", !n);
}
function bumpStreak(){
  const st = store("kvizona_streak") || {last:"", n:0};
  if(st.last===today()) return st.n;
  st.n = st.last===yesterday() ? st.n + 1 : 1; st.last = today();
  store("kvizona_streak", st); return st.n;
}
// Razine težine: teška su pitanja s oznakom „🧠” i zahtjevniji formati; laka su ostala.
const HARD_TYPES = new Set(["asocijacija","procjena","tragovi","upis","veza","spoji","redom"]);
const isHard = q => q.tez ? q.tez === 3 : (q.label || "").startsWith("🧠") || HARD_TYPES.has(q.type || "abc");   // školska pitanja imaju vlastitu težinu (tez 1–3)
const LEVELS = {easy: "Lagano", mix: "Mješovito", hard: "Teško"};
function level(){ const l = store("kvizona_level"); return LEVELS[l] ? l : "mix"; }
function drawLevel(){
  const box = $("levelBox"); if(!box) return; const cur = level();
  box.querySelectorAll("button").forEach(b => { const on = b.dataset.l === cur; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); });
}
function pickLevel(set, size){
  const l = level(); if(l === "mix") return pick(set, size);
  const want = set.filter(q => l === "hard" ? isHard(q) : !isHard(q));
  const first = pick(want, size);
  return first.length >= size ? first : first.concat(pick(set.filter(q => !want.includes(q)), size - first.length));
}
// Škola po razredima: krug od 10 = 4 laka, 4 srednja i 2 teška (Lagano: 6 + 4 iz tez 1 i 2, Teško: 6 + 4 iz tez 3 i 2),
// unutar težine što više različitih predmeta, i isti predmet ne dolazi dvaput zaredom kad ima izbora.
function pickVaried(set, n){
  const seen = loadSeen();
  if(set.filter(q => !seen.has(qkey(q))).length < n) set.forEach(q => seen.delete(qkey(q)));
  const fresh = shuffle(set.filter(q => !seen.has(qkey(q)))), out = [], subj = new Set();
  fresh.forEach(q => { if(out.length < n && !subj.has(q.subj)){ out.push(q); subj.add(q.subj); } });
  fresh.forEach(q => { if(out.length < n && !out.includes(q)) out.push(q); });
  out.forEach(q => seen.add(qkey(q))); saveSeen(seen);
  return out;
}
function pickSchool(set){
  const l = level(), plan = l === "easy" ? [[1,6],[2,4]] : l === "hard" ? [[3,6],[2,4]] : [[1,4],[2,4],[3,2]];
  let out = [];
  plan.forEach(([t, n]) => { out = out.concat(pickVaried(set.filter(q => q.tez === t), n)); });
  if(out.length < ROUND_MAX) out = out.concat(pickVaried(set.filter(q => !out.includes(q)), ROUND_MAX - out.length));
  out = shuffle(out);
  for(let i = 1; i < out.length; i++) if(out[i].subj === out[i-1].subj){
    const j = out.findIndex((q, k) => k > i && q.subj !== out[i-1].subj);
    if(j > 0) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
// 1.–2. razred: najviše 3 ponuđena odgovora (točan + 2 nasumična netočna, u istom redu kao prije)
const KID_TYPES = ["abc","uljez","slike","prebroji","sat"];
function kidOpts(c){
  if(!KID_TYPES.includes(c.type) || !c.opts || c.opts.length <= 3) return c;
  const keep = new Set([c.opts.find(o => o.ok)].concat(shuffle(c.opts.filter(o => !o.ok)).slice(0, 2)));
  c.opts = c.opts.filter(o => keep.has(o));
  return c;
}
function start(key, subj, raz){
  isDaily = false; duelVs = null; lastSubj = subj || null; lastRaz = raz || null;
  let set, size;
  if(key==="review"){
    const due = reviewDue(); if(!due.length){ show("home"); return; }
    lastKey = "review"; curName = "🔁 Ponovi i zapamti";
    run = shuffle(due).slice(0, ROUND_MAX).map(q => prep(q)); idx = 0; score = 0; show("game"); render(); return;
  }
  if(key==="mix"){set = Object.keys(CATS).flatMap(k=>POOL[k]||[]); size = MIX_SIZE; curName = "🎲 Miks";}
  else if(key==="matura" && subj){const s = SUBJ.find(x => x.k===subj) || {i:"🎓", n:"Matura"}; set = (POOL.matura||[]).filter(q => q.subj===subj && (!raz || q.raz===raz)); size = ROUND_MAX; curName = "🎓 Matura · " + s.n + (raz ? " · " + RAZ_N[raz].toLowerCase() : "");}
  else if(key==="osnovna" && raz){const s = (window.KV.OS_SUBJ || []).find(x => x.k===subj); set = (POOL.osnovna||[]).filter(q => q.raz===raz && (!subj || subj==="ni" || q.subj===subj)); size = ROUND_MAX; curName = "🏫 " + raz + ". razred" + (subj==="ni" ? " · nacionalni ispit" : s ? " · " + s.n : "");}
  else {const c = ALLC[key]; set = POOL[key]||[]; size = ROUND_MAX; curName = c.i + " " + c.n;}
  if(level() !== "mix") curName += " · " + LEVELS[level()];
  if(!set.length) return;
  lastKey = key;
  if(key!=="mix" && key!=="review" && !isEvent){ const r = (store("kvizona_recent") || []).filter(k => k!==key); r.unshift(key); store("kvizona_recent", r.slice(0,3)); }
  run = (SCHOOL[key] && set.every(q => q.tez) ? pickSchool(set) : pickLevel(set,size)).map(q=>prep(q));
  if(key === "s12") run = run.map(kidOpts);
  idx = 0; score = 0; show("game"); render();
}

const HINTS = {
  upis:"✍️ Upiši odgovor",
  istina:"⚖️ Točno ili netočno?",
  uljez:"🔍 Uljez: koji pojam ne pripada ostalima?",
  tragovi:"🧩 Pet tragova: što prije pogodiš, više bodova",
  slike:"👀 Pogledaj i odaberi",
  prebroji:"🔢 Prebroji",
  sat:"🕒 Koliko je sati?",
  redom:"👆 Dodiruj redom",
  spoji:"🔗 Spoji parove",
  zastava:"🏳️ Čija je ovo zastava?",
  karta:"📍 Pronađi na karti",
  asocijacija:"🧠 Asocijacija: otvaraj polja, pogodi stupce i konačno rješenje",
  procjena:"🎯 Procjena: što bliže, to više bodova",
  veza:"🔗 Što povezuje ove tri riječi?",
  vise:"⚖️ Više ili manje?"
};
const PICTURE = t => !/\p{L}{2,}/u.test(t) && [...t].length <= 6;   // kratko i bez riječi = sličica
function visual(cur){
  if(cur.type==="sat") return clockSvg(cur.h, cur.m);
  if(cur.type==="zastava"){ if(cur.img) return flagSprite(cur.img); return flagSvg(cur.flag); }
  if(cur.type==="karta") return mapSvg(cur.mark, cur.opts.map(o => o.t));
  if(cur.pics){ const g = el("div","pics"); cur.pics.forEach(e => g.append(el("span",null,e))); return g; }
  if(cur.show) return el("div", "show" + (cur.sjena ? " sjena" : ""), cur.show);
  return null;
}
// Završetak za interaktivne zadatke (poredaj, spoji)
function settle(cur, ok, pts, your, note){
  if(locked) return; locked = true; clearInterval(timer);
  if(ok && cur.jpen) pts = Math.max(1, pts - cur.jpen);
  if(ok) pts += speedBonus();
  score += pts; cur.res = {ok, pts, your};
  $("options").querySelectorAll("button").forEach(b => b.disabled = true);
  finish(note, cur);
}
function renderRedom(cur, box){
  box.className = "tiles";
  cur.mixed.forEach(t => {
    const b = el("button", "tile" + (PICTURE(t) ? " pic" : ""), t); b.type = "button";
    b.addEventListener("click", async () => {
      if(locked || b.classList.contains("ok")) return;
      if(SRV){
        const r = await srvAct(cur, {k:"tile", t}); if(!r || locked) return;
        if(r.final){
          srvApply(cur, r);
          if(r.ok){ cur.pos++; b.classList.add("ok"); b.dataset.n = cur.pos; } else revealRedom(cur);
          $("options").querySelectorAll("button").forEach(x => x.disabled = true);
          return finish(r.ok ? (cur.miss ? "Točno, uz jednu grešku! " : "Bravo, sve redom! ") : "Ups, dvije greške. Pravi redoslijed je označen brojevima. ", cur);
        }
        if(r.ok){ cur.pos = r.pos; b.classList.add("ok"); b.dataset.n = cur.pos; b.disabled = true; }
        else { cur.miss = r.miss; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake", "bad"); setTimeout(() => b.classList.remove("bad", "shake"), 500); }
        return;
      }
      if(t === cur.items[cur.pos]){
        cur.pos++; b.classList.add("ok"); b.dataset.n = cur.pos; b.disabled = true;
        if(cur.pos === cur.items.length) settle(cur, true, cur.miss ? 5 : 10, cur.items.join(" → "), cur.miss ? "Točno, uz jednu grešku! " : "Bravo, sve redom! ");
      } else {
        cur.miss++; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake", "bad");
        setTimeout(() => b.classList.remove("bad", "shake"), 500);
        if(cur.miss >= 2){ revealRedom(cur); settle(cur, false, 0, "dvije greške", "Ups, dvije greške. Pravi redoslijed je označen brojevima. "); }
      }
    });
    box.append(b);
  });
}
function revealRedom(cur){
  [...$("options").querySelectorAll(".tile")].forEach(b => { b.dataset.n = cur.items.indexOf(b.textContent) + 1; b.classList.add("ok"); });
}
const PAIR_COLORS = 4;
function renderSpoji(cur, box){
  box.className = "spoji";
  const L = el("div","col"), R = el("div","col");
  let sel = null;
  const mk = (t, side) => { const b = el("button", "tile" + (PICTURE(t) ? " pic" : ""), t); b.type = "button"; b.dataset.side = side; return b; };
  const pairOf = t => cur.pairs.find(p => p[0] === t || p[1] === t);
  const click = b => {
    if(locked || b.classList.contains("ok")) return;
    if(!sel || sel.dataset.side === b.dataset.side){ if(sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); return; }
    const a = sel; sel = null; a.classList.remove("sel");
    if(SRV){
      srvAct(cur, {k:"pair", a:a.textContent, b:b.textContent}).then(r => {
        if(!r || locked) return;
        const good = () => { const c = "p" + (cur.done % PAIR_COLORS); cur.done++; [a, b].forEach(x => { x.classList.add("ok", c); x.disabled = true; }); };
        const bad = () => [a, b].forEach(x => { x.classList.remove("shake"); void x.offsetWidth; x.classList.add("shake", "bad"); setTimeout(() => x.classList.remove("bad", "shake"), 500); });
        if(r.final){
          srvApply(cur, r); if(r.ok) good(); else bad();
          $("options").querySelectorAll("button").forEach(x => x.disabled = true);
          return finish(r.ok ? (cur.miss ? "Spojeno! Broj grešaka: " + cur.miss + ". " : "Bravo, sve je spojeno bez greške! ") : "Tri greške. Točni parovi: " + cur.pairs.map(p => p[0] + " = " + p[1]).join(", ") + ". ", cur);
        }
        if(r.ok) good(); else { cur.miss = r.miss; bad(); }
      });
      return;
    }
    const p = pairOf(a.textContent);
    if(p && (p[0] === b.textContent || p[1] === b.textContent)){
      const c = "p" + (cur.done % PAIR_COLORS); cur.done++;
      [a, b].forEach(x => { x.classList.add("ok", c); x.disabled = true; });
      if(cur.done === cur.pairs.length) settle(cur, true, [10, 7, 4][cur.miss] || 4, cur.miss ? cur.miss + " greške" : "sve točno",
        cur.miss ? "Spojeno! Broj grešaka: " + cur.miss + ". " : "Bravo, sve je spojeno bez greške! ");
    } else {
      cur.miss++;
      [a, b].forEach(x => { x.classList.remove("shake"); void x.offsetWidth; x.classList.add("shake", "bad"); setTimeout(() => x.classList.remove("bad", "shake"), 500); });
      if(cur.miss >= 3) settle(cur, false, 0, "tri greške", "Tri greške. Točni parovi: " + cur.pairs.map(p => p[0] + " = " + p[1]).join(", ") + ". ");
    }
  };
  cur.left.forEach(t => { const b = mk(t, "L"); b.addEventListener("click", () => click(b)); L.append(b); });
  cur.right.forEach(t => { const b = mk(t, "R"); b.addEventListener("click", () => click(b)); R.append(b); });
  box.append(L, R);
}
// ----- više ili manje: nakon odgovora prikaži vrijednosti -----
function showVals(cur){
  if(!cur.opts.some(o => o.v)) return;
  [...$("options").querySelectorAll(".visebtn")].forEach((b, i) => { if(!b.querySelector("small")) b.append(el("small",null,cur.opts[i].v)); });
}
// ----- procjena: klizač, bodovi prema udaljenosti od točnog broja -----
const fmtNum = n => Number(n).toLocaleString("hr-HR", {maximumFractionDigits: 2});
function procjenaPts(cur, x){
  const e = Math.abs(x - cur.answer) / (cur.max - cur.min);
  return e <= 0.01 ? 10 : Math.max(0, Math.round(10 * (1 - e / 0.2)));
}
function renderProcjena(cur, box){
  box.className = "procjena";
  const mid = Math.round(((cur.min + cur.max) / 2) / cur.step) * cur.step;
  const val = el("div","pjval"); const num = el("b",null,fmtNum(mid)); val.append(num, el("span",null," " + cur.unit));
  const row = el("div","pjrow");
  const r = el("input"); r.type = "range"; r.min = cur.min; r.max = cur.max; r.step = cur.step; r.value = mid; r.id = "pjRange";
  r.setAttribute("aria-label","Tvoja procjena");
  const upd = () => { num.textContent = fmtNum(r.value); };
  r.addEventListener("input", upd);
  const minus = el("button","pjstep","−"), plus = el("button","pjstep","+");
  [minus, plus].forEach((b, k) => { b.type = "button"; b.setAttribute("aria-label", k ? "Povećaj" : "Smanji");
    b.addEventListener("click", () => { if(locked) return; r.value = Math.min(cur.max, Math.max(cur.min, Number(r.value) + (k ? 1 : -1) * cur.step)); upd(); }); });
  row.append(minus, r, plus);
  const ends = el("div","pjends"); ends.append(el("span",null,fmtNum(cur.min)), el("span",null,fmtNum(cur.max)));
  const ok = el("button","primary","Potvrdi procjenu"); ok.type = "button";
  ok.addEventListener("click", async () => {
    if(locked) return;
    if(SRV){
      const x = Number(r.value), res = await srvAct(cur, {k:"num", v:x}); if(!res || locked) return;
      srvApply(cur, res); r.disabled = true;
      const mark = el("div","pjans"); mark.style.left = "calc(48px + " + ((cur.answer - cur.min) / (cur.max - cur.min)).toFixed(4) + " * (100% - 96px))"; row.append(mark);
      $("options").querySelectorAll("button").forEach(b => b.disabled = true);
      return finish((res.pts >= 10 ? "Pogodak! " : res.ok ? "Blizu! " : "Promašaj. ") + "Točno: " + fmtNum(cur.answer) + " " + cur.unit + ", tvoja procjena: " + fmtNum(x) + ". ", cur);
    }
    const x = Number(r.value), pts = procjenaPts(cur, x);
    r.disabled = true;
    const mark = el("div","pjans"); mark.style.left = "calc(48px + " + ((cur.answer - cur.min) / (cur.max - cur.min)).toFixed(4) + " * (100% - 96px))"; row.append(mark);
    settle(cur, pts >= 4, pts, fmtNum(x) + " " + cur.unit,
      (pts >= 10 ? "Pogodak! " : pts >= 4 ? "Blizu! " : "Promašaj. ") + "Točno: " + fmtNum(cur.answer) + " " + cur.unit + ", tvoja procjena: " + fmtNum(x) + ". +" + pts + " bodova. ");
  });
  box.append(val, row, ends, ok);
}
// ----- asocijacija: 4 stupca × 4 traga, rješenja stupaca vode do konačnog rješenja -----
const LET = "ABCD";
const asocPts = cur => Math.max(3, 10 - Math.floor(cur.opened / 2) - cur.miss);
function asocForm(ph, label, onOk){
  const f = el("form","upis small"); f.autocomplete = "off";
  const i = el("input"); i.type = "text"; i.maxLength = 60; i.placeholder = ph; i.spellcheck = false;
  i.setAttribute("autocapitalize","off"); i.setAttribute("aria-label", label); i.setAttribute("enterkeyhint","done");
  const b = el("button", null, "✓"); b.type = "submit"; b.setAttribute("aria-label", "Provjeri");
  f.append(i, b);
  f.addEventListener("submit", e => { e.preventDefault(); if(locked || !i.value.trim()) return;
    if(!onOk(i.value)){ i.classList.remove("shake"); void i.offsetWidth; i.classList.add("shake"); i.value = ""; } });
  return f;
}
function drawAsocPts(cur){ const p = $("asocPts"); if(p) p.textContent = "Konačno rješenje trenutačno vrijedi " + asocPts(cur) + " bodova"; }
function solveCol(cur, ci){
  cur.solved[ci] = 1;
  const col = $("acol" + ci);
  col.querySelectorAll(".acell").forEach((b, hi) => { b.textContent = cur.cols[ci].clues[hi]; b.classList.add("open"); b.disabled = true; });
  const res = el("div", "acell sol", cur.cols[ci].answers[0]);
  col.querySelector("form")?.replaceWith(res);
}
function renderAsoc(cur, box){
  box.className = "asoc";
  const grid = el("div", "agrid");
  cur.cols.forEach((c, ci) => {
    const col = el("div", "acol"); col.id = "acol" + ci;
    c.clues.forEach((t, hi) => {
      const b = el("button", "acell", LET[ci] + (hi + 1)); b.type = "button";
      b.addEventListener("click", async () => {
        if(locked || cur.open[ci][hi] || cur.solved[ci]) return;
        if(SRV){
          const r = await srvAct(cur, {k:"cell", c:ci, h:hi}); if(!r || locked) return;
          if(r.final){ srvApply(cur, r); srvReveal(cur); return finish("Vrijeme je isteklo. ", cur); }
          cur.cols[ci].clues[hi] = r.text; cur.open[ci][hi] = 1; cur.opened++; b.textContent = r.text; b.classList.add("open"); b.disabled = true; drawAsocPts(cur);
          return;
        }
        cur.open[ci][hi] = 1; cur.opened++; b.textContent = t; b.classList.add("open"); b.disabled = true; drawAsocPts(cur);
      });
      col.append(b);
    });
    col.append(asocForm(LET[ci] + " = ?", "Rješenje stupca " + LET[ci], v => {
      if(SRV){ srvAct(cur, {k:"col", c:ci, v}).then(r => { if(!r || locked) return; if(r.final){ srvApply(cur, r); srvReveal(cur); return finish("Vrijeme je isteklo. ", cur); }
        if(r.ok){ cur.cols[ci] = r.col; solveCol(cur, ci); } else { const i = col.querySelector("input"); if(i){ i.classList.remove("shake"); void i.offsetWidth; i.classList.add("shake"); i.value = ""; } } }); return true; }
      if(!matches(v, c.answers, cur.cat)) return false; solveCol(cur, ci); return true; }));
    grid.append(col);
  });
  box.append(grid);
  const fin = el("div", "afinal");
  fin.append(asocForm("Konačno rješenje…", "Konačno rješenje", v => {
    if(SRV){
      srvAct(cur, {k:"final", v}).then(r => {
        if(!r || locked) return;
        if(r.final){ srvApply(cur, r); revealAsoc(cur); $("options").querySelectorAll("button").forEach(b => b.disabled = true); return finish(r.ok ? "Točno! +" + r.pts + " bodova. " : "Vrijeme je isteklo. Rješenje: " + cur.accept[0] + ". ", cur); }
        cur.miss++; drawAsocPts(cur); const i = fin.querySelector("input"); if(i){ i.classList.remove("shake"); void i.offsetWidth; i.classList.add("shake"); i.value = ""; }
      });
      return true;
    }
    if(matches(v, cur.accept, cur.cat)){ const pts = asocPts(cur); revealAsoc(cur); settle(cur, true, pts, v, "Točno! +" + pts + " bodova. "); return true; }
    cur.miss++; drawAsocPts(cur); return false;
  }));
  const p = el("p", "hint"); p.id = "asocPts"; fin.append(p);
  const give = el("button", "ghost small", "Odustajem, prikaži rješenje"); give.type = "button";
  give.addEventListener("click", async () => { if(locked) return;
    if(SRV){ const r = await srvAct(cur, {k:"give"}); if(!r || locked) return; srvApply(cur, r); revealAsoc(cur); $("options").querySelectorAll("button").forEach(b => b.disabled = true); return finish("Rješenje: " + cur.accept[0] + ". ", cur); }
    revealAsoc(cur); settle(cur, false, 0, "odustao", "Rješenje: " + cur.accept[0] + ". "); });
  fin.append(give);
  box.append(fin); drawAsocPts(cur);
}
function revealAsoc(cur){
  cur.cols.forEach((c, ci) => { if(!cur.solved[ci]) solveCol(cur, ci); });
  $("options").querySelectorAll("input").forEach(i => i.disabled = true);
  const f = $("options").querySelector(".afinal form");
  if(f) f.replaceWith(el("div", "acell sol final", cur.accept[0]));
  $("asocPts")?.remove();
}
let combo = 0, bestCombo = 0, jk = {half: false, time: false};
const HALF_TYPES = ["abc","uljez","slike","zastava","karta","prebroji","sat"];
function drawJokers(cur){
  const box = $("jokers"), canHalf = HALF_TYPES.includes(cur.type) && cur.opts && cur.opts.length >= 3;
  box.classList.toggle("hidden", isEvent || !!SRV || locked || (!canHalf && jk.time) || (jk.half && jk.time));
  $("jk50").classList.toggle("hidden", !canHalf); $("jk50").disabled = jk.half || locked;
  $("jkTime").disabled = jk.time || locked;
  $("jk50").textContent = jk.half ? "½ 50:50 ✓" : "½ 50:50"; $("jkTime").textContent = jk.time ? "⏱ +10 s ✓" : "⏱ +10 s";
}
function useHalf(){
  const cur = run[idx]; if(locked || jk.half || !cur.opts) return;
  jk.half = true; cur.jpen = (cur.jpen || 0) + 5;
  const wrong = [...$("options").querySelectorAll(".opt")].filter((b, k) => cur.opts[k] && !cur.opts[k].ok);
  shuffle(wrong).slice(0, Math.max(1, wrong.length - 1)).forEach(b => { b.disabled = true; b.classList.add("gone"); });
  drawJokers(cur);
}
function useTime(){
  const cur = run[idx]; if(locked || jk.time) return;
  jk.time = true; cur.jpen = (cur.jpen || 0) + 3;
  left += 10; limit = Math.max(limit, left); tick(); drawJokers(cur);
}
function drawCombo(){ const c = $("combo"); c.textContent = combo >= 2 ? "🔥 " + combo + " zaredom" : ""; c.classList.toggle("hidden", combo < 2); }
function render(){
  const cur = run[idx]; locked = false;
  if(idx === 0){ combo = 0; bestCombo = 0; jk = {half: false, time: false}; }
  drawCombo();
  window.KvizonaScene?.forCat(cur.cat);
  $("game").classList.remove("flash-ok","flash-bad");
  $("verdict").classList.add("hidden");
  $("count").textContent = curName + " · " + (idx+1) + "/" + run.length;
  $("score").textContent = "Bodovi: " + score;
  $("prog").style.width = (idx/run.length*100) + "%";
  const hint = cur.label || HINTS[cur.type] || "";
  $("qhint").textContent = hint; $("qhint").classList.toggle("hidden", !hint);
  $("question").textContent = cur.q;
  const kid = lastKey === "s12" && cur.cat === "s12" && !SRV;
  $("game").classList.toggle("kid", kid); stopReading();
  $("readBtn").classList.toggle("hidden", !(kid && hrVoice()));
  $("expl").classList.add("hidden"); $("next").classList.add("hidden"); $("reportBox").classList.add("hidden");
  $("visual")?.remove();
  const box = $("options"); box.replaceChildren(); box.className = "";
  limit = cur.srvTime || Math.max(TIMES[cur.type] || TIMES.abc, SLOW_CATS[cur.cat] || 0);

  if(cur.type==="upis" || cur.type==="tragovi" || cur.type==="veza"){
    if(cur.type==="veza"){ const w = el("div","veza"); cur.words.forEach(t => w.append(el("span",null,t))); box.append(w); }
    if(cur.type==="tragovi"){ const ol = el("ol","clues"); ol.id = "clues"; box.append(ol); drawClues(cur); }
    const form = el("form","upis"); form.autocomplete = "off";
    const inp = el("input"); inp.id = "upisInput"; inp.type = "text"; inp.maxLength = 80;
    inp.placeholder = "Upiši odgovor…"; inp.setAttribute("autocapitalize","off"); inp.spellcheck = false;
    inp.setAttribute("aria-label","Tvoj odgovor");
    const btn = el("button",null,"Potvrdi"); btn.type = "submit";
    form.append(inp, btn);
    form.addEventListener("submit", e => { e.preventDefault(); if(inp.value.trim()) typed(inp.value); });
    box.append(form);
    if(cur.type==="tragovi"){
      const more = el("button","ghost small","Još jedan trag"); more.type = "button"; more.id = "moreBtn";
      more.addEventListener("click", () => revealClue(cur)); box.append(more);
    }
    setTimeout(()=>inp.focus(), 50);
  } else if(cur.type==="redom"){
    renderRedom(cur, box);
  } else if(cur.type==="spoji"){
    renderSpoji(cur, box);
  } else if(cur.type==="asocijacija"){
    renderAsoc(cur, box);
  } else if(cur.type==="procjena"){
    renderProcjena(cur, box);
  } else if(cur.type==="vise"){
    box.className = "vise";
    cur.opts.forEach((o, i) => {
      if(i===1) box.append(el("span","ili","ili"));
      const b = el("button","opt visebtn"); b.type = "button"; b.append(el("b",null,o.t));
      b.addEventListener("click", () => { if(locked) return; if(SRV) return srvChoose(cur, {k:"pick", i}, b); choose(o.ok, b, (bb,k)=>cur.opts[k].ok, o.t); showVals(cur); });
      box.append(b);
    });
  } else if(cur.type==="istina"){
    box.className = "tf";
    [["Točno",true],["Netočno",false]].forEach(([t,v]) => {
      const b = el("button","opt tfbtn",t); b.type = "button";
      b.addEventListener("click", () => SRV ? srvChoose(cur, {k:"tf", v}, b) : choose(v===cur.truth, b, bb => bb.textContent===(cur.truth?"Točno":"Netočno"), t));
      box.append(b);
    });
  } else {
    if(cur.type==="uljez") box.className = "grid4";
    const letters = "ABCD", pic = ["slike","prebroji","sat","zastava","karta"].includes(cur.type) && cur.opts.every(o => o.t.length <= 14);
    const vis = visual(cur);
    if(pic) box.className = "picopts n" + cur.opts.length;
    if(vis){ const wrap = el("div","visual"); wrap.id = "visual"; wrap.append(vis); box.before(wrap); }
    cur.opts.forEach((o,i)=>{
      const b = el("button", pic ? "opt big" + (PICTURE(o.t) ? " emo" : "") : "opt", pic ? o.t : null); b.type = "button";
      if(!pic){ b.append(el("span","ltr",letters[i]), el("span","otx",o.t)); }
      b.addEventListener("click",()=> SRV ? srvChoose(cur, {k:"pick", i}, b) : choose(o.ok, b, (bb,k)=>cur.opts[k].ok, o.t));
      box.appendChild(b);
    });
  }
  left = cur.srvLeft != null ? Math.max(1, Math.min(limit, cur.srvLeft)) : limit; delete cur.srvLeft;   // nastavak: vrijeme teče dalje
  tick(); clearInterval(timer); drawJokers(cur);
  const nt = noTimerNow();   // Matura bez štoperice: nema odbrojavanja ni džokera za vrijeme
  $("tbar").classList.toggle("off", nt); $("jkTime").classList.toggle("hidden", nt);
  if(nt){ if($("jk50").classList.contains("hidden")) $("jokers").classList.add("hidden"); return; }
  timer = setInterval(()=>{
    const before = Math.ceil(left);
    left = Math.max(0,left-0.1); tick();
    if(Math.ceil(left) < before && before <= 5 && left > 0) Snd.tick();
    if(cur.type==="tragovi" && cur.shown<(cur.total || cur.clues.length) && (limit-left) >= cur.shown*CLUE_EVERY) revealClue(cur, true);
    if(left<=0) timeUp(cur);
  },100);
}
function drawClues(cur){
  const ol = $("clues"); ol.replaceChildren();
  cur.clues.slice(0,cur.shown).forEach(c => ol.append(el("li",null,c)));
  const pts = el("p","hint", "Trenutačno vrijedi " + cluePoints(cur) + " bodova");
  pts.id = "cluePts";
  const old = $("cluePts"); if(old) old.remove();
  ol.insertAdjacentElement("afterend", pts);
  const more = $("moreBtn"); if(more) more.disabled = cur.shown>=(cur.total || cur.clues.length);
}
const cluePoints = cur => Math.max(2, 10 - 2*(cur.shown-1));
function revealClue(cur, auto){
  if(locked || cur.shown>=(cur.total || cur.clues.length)) return;
  if(SRV){
    srvAct(cur, {k:"clue", auto: !!auto}).then(r => { if(!r || locked) return; if(r.final){ srvApply(cur, r); srvReveal(cur); return finish("", cur); }
      cur.clues = r.clues; cur.shown = r.clues.length; drawClues(cur); });
    return;
  }
  cur.shown++; drawClues(cur);
}
function tick(){
  const fr = Math.max(0, Math.min(1, left/limit)), bar = $("tbar").firstElementChild;
  bar.style.width = (fr*100) + "%";
  $("tbar").classList.toggle("low", left<=5);
}
// ----- prijava netočnog pitanja -----
const REASONS = [["netocno","Netočan odgovor"],["nejasno","Nejasno pitanje"],["pravopis","Pravopisna greška"],["drugo","Nešto drugo"]];
const reported = new Set();
function reportsToday(){ const r = store("kvizona_reports"); return r && r.date===today() ? r.n : 0; }
function drawReport(cur){
  const box = $("reportBox"); box.replaceChildren(); box.classList.remove("open");
  if(!REMOTE || isEvent || SRV){ box.classList.add("hidden"); return; }
  box.classList.remove("hidden");
  const key = qkey(cur.src);
  if(reported.has(key)){ box.append(el("p","okmsg","Hvala, prijava za ovo pitanje je poslana.")); return; }
  const open = el("button","linkbtn","⚠️ Prijavi grešku"); open.type = "button";
  box.append(open);
  open.addEventListener("click", () => {
    open.remove(); box.classList.add("open");
    let reason = "";
    const row = el("div","reasons");
    REASONS.forEach(([v,t]) => { const b = el("button","chip",t); b.type = "button";
      b.addEventListener("click", () => { reason = v; [...row.children].forEach(c => c.classList.toggle("on", c===b)); send.disabled = false; });
      row.append(b); });
    const txt = el("textarea"); txt.maxLength = 300; txt.placeholder = "Po želji: što nije u redu? (najviše 300 znakova)"; txt.rows = 2;
    const send = el("button","primary small","Pošalji prijavu"); send.type = "button"; send.disabled = true;
    const msg = el("p","hint","");
    send.addEventListener("click", async () => {
      if(!reason) return;
      if(reportsToday() >= 20){ msg.textContent = "Danas si poslao puno prijava. Hvala! Pokušaj ponovno sutra."; return; }
      send.disabled = true; msg.textContent = "Šaljem…";
      try{
        const res = await fetch(API + "/rest/v1/reports", {method:"POST", referrerPolicy:"no-referrer",
          headers:{apikey: CFG.anonKey, "Content-Type":"application/json", Prefer:"return=minimal"},
          body: JSON.stringify({category: cur.cat, question: String(cur.q + (cur.clues ? " | " + cur.clues[0] : "")).slice(0,500),
                                snapshot: cur.src, reason, comment: txt.value.trim().slice(0,300) || null})});
        if(!res.ok) throw new Error("HTTP " + res.status);
        reported.add(key); store("kvizona_reports", {date: today(), n: reportsToday() + 1});
        box.replaceChildren(el("p","okmsg","Hvala! Prijava je poslana i pregledat ćemo je."));
      }catch(e){ msg.textContent = "Prijava trenutačno nije uspjela. Pokušaj ponovno."; send.disabled = false; }
    });
    box.append(el("p","hint","Što nije u redu s ovim pitanjem?"), row, txt, send, msg);
  });
}
// Netočan upis kojem fali jedna greška do priznavanja: šalje se serveru (SQL 65), koji ga još jednom provjeri i zabilježi
// u near_misses (prikaz u adminu). Šalje se samo tekst pitanja i upis, bez ikakvih podataka o igraču.
const TEXT_TYPES = new Set(["upis","veza","tragovi"]);
let nearSent = 0;
function logNearMiss(question, upis){
  if(!REMOTE || nearSent >= 20) return; nearSent++;
  try{
    fetch(API + "/rest/v1/rpc/near_miss_log", {method: "POST", keepalive: true, referrerPolicy: "no-referrer",
      headers: {apikey: CFG.anonKey, Authorization: "Bearer " + CFG.anonKey, "Content-Type": "application/json"},
      body: JSON.stringify({q: String(question).slice(0, 500), v: String(upis).slice(0, 80)})}).catch(() => {});
  }catch{}
}
function finish(note, cur){
  drawReport(cur); $("jokers").classList.add("hidden");
  $("score").textContent = "Bodovi: " + score;
  const res = cur.res || {ok:false, pts:0};
  trackReview(cur, res.ok);
  if(!res.ok && !isEvent && TEXT_TYPES.has(cur.type) && res.your && res.your !== "—" && window.KV.nearMiss(res.your, cur.accept || [], cur.cat)) logNearMiss(cur.q, res.your);
  let v = note.trim();
  if(!v) v = res.ok ? "Točno!" : "Netočno.";
  if(res.ok && res.pts && !/\+\d/.test(v)) v += " +" + res.pts + " bodova.";
  if(!res.ok && !/Točan odgovor|Točno:|Rješenje|Točni parovi|redoslijed/.test(v)) { const t = String(rightText(cur)); v += " Točan odgovor: " + t + (/[.!?]$/.test(t) ? "" : "."); }
  const late = /^Vrijeme/.test(v);
  const vd = $("verdict"); vd.className = "verdict " + (res.ok ? "ok" : "bad");
  vd.replaceChildren(el("span","vic", res.ok ? "✓" : late ? "⏱" : "✕"), el("span", null, v));
  combo = res.ok ? combo + 1 : 0; bestCombo = Math.max(bestCombo, combo); drawCombo();
  if(res.ok && combo >= 3){ const c = $("combo"); c.classList.remove("hot"); void c.offsetWidth; c.classList.add("hot"); }
  feedback(res);
  const e = (cur.e || "").trim();
  $("expl").replaceChildren(); if(e) $("expl").append(el("b",null,"Znaš li? "), document.createTextNode(e));
  $("expl").classList.toggle("hidden", !e);
  $("next").textContent = idx === run.length-1 ? "Prikaži rezultat" : "Dalje";
  $("next").classList.remove("hidden"); $("next").focus();
}
function drawSnd(){ const b = $("sndBtn"); if(!b) return; b.textContent = Snd.on ? "🔊" : "🔇"; b.setAttribute("aria-label", Snd.on ? "Isključi zvuk" : "Uključi zvuk"); b.setAttribute("aria-pressed", String(Snd.on)); }
$("sndBtn").addEventListener("click", () => { Snd.toggle(); drawSnd(); });
$("jk50").addEventListener("click", useHalf);
$("levelBox").addEventListener("click", e => { const b = e.target.closest("button[data-l]"); if(!b) return; store("kvizona_level", b.dataset.l); drawLevel(); });
// tri ulaza na početnoj (i „Sve kategorije”): pomak do odabrane cjeline
$("menu").addEventListener("click", e => {
  const b = e.target.closest("button[data-go]"); if(!b) return;
  const t = $(b.dataset.go); if(!t) return;
  const still = document.documentElement.classList.contains("still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  t.scrollIntoView({behavior: still ? "auto" : "smooth", block: "start"});
});
// „Igram s obitelji i prijateljima”: ako su svi gumbi skriveni, skrij cjelinu i njezin ulaz (Kvizaške večeri rade i bez interneta, pa je cjelina obično vidljiva)
(() => {
  const btns = ["vecBtn","dvuBtn","blefBtn","turBtn"].map(id => $(id)).filter(Boolean);
  const sync = () => { const none = btns.every(b => b.classList.contains("hidden"));
    $("secDruzi").classList.toggle("hidden", none);
    document.querySelector('.entry[data-go="secDruzi"]')?.classList.toggle("hidden", none); };
  const mo = new MutationObserver(sync); btns.forEach(b => mo.observe(b, {attributes: true, attributeFilter: ["class"]})); sync();
})();
drawLevel();
$("jkTime").addEventListener("click", useTime);
drawSnd();
// Vizualna povratna informacija: bljesak kartice, „+bodovi“ koji odleti do rezultata
function feedback(res){
  if(res.ok) Snd.ok(); else Snd.bad();
  const g = $("game");
  g.classList.remove("flash-ok","flash-bad"); void g.offsetWidth;
  g.classList.add(res.ok ? "flash-ok" : "flash-bad");
  const sc = $("score"); sc.classList.remove("bump"); void sc.offsetWidth; if(res.ok && res.pts) sc.classList.add("bump");
  if(res.ok && res.pts){
    const f = el("span","flypts","+" + res.pts); f.setAttribute("aria-hidden","true");
    sc.append(f); setTimeout(() => f.remove(), 1200);
  }
  const bad = $("options").querySelector(".opt.bad");
  if(bad){ bad.classList.remove("shake"); void bad.offsetWidth; bad.classList.add("shake"); }
}
function lockButtons(isRight){
  [...$("options").querySelectorAll(".opt")].forEach((b,k)=>{ b.disabled = true; if(isRight && isRight(b,k)) b.classList.add("ok"); });
}
function rightText(cur){
  if(cur.type==="istina") return cur.truth ? "Točno" : "Netočno";
  if(cur.type==="redom") return cur.items.join(" → ");
  if(cur.type==="spoji") return cur.pairs.map(p => p[0] + " = " + p[1]).join(", ");
  if(cur.type==="procjena") return fmtNum(cur.answer) + " " + cur.unit;
  if(cur.opts) return cur.opts.find(o=>o.ok).t;
  return cur.accept[0];
}
function choose(ok, btn, isRight, your){
  if(locked) return; locked = true; clearInterval(timer);
  const pts = ok ? Math.max(1, 10 - (run[idx].jpen || 0)) + speedBonus() : 0;
  run[idx].res = {ok, pts, your};
  lockButtons(isRight);
  score += pts; if(!ok) btn.classList.add("bad");
  finish("", run[idx]);
}
async function srvTyped(cur, value){
  const inp = $("upisInput");
  const r = await srvAct(cur, {k:"text", v:value}); if(!r || locked) return;
  if(!r.final){ inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake"); inp.value = ""; cur.clues = r.clues; cur.shown = r.clues.length; drawClues(cur); return; }
  srvApply(cur, r);
  inp.disabled = true; inp.parentElement.querySelector("button").disabled = true; inp.classList.add(r.ok ? "ok" : "bad");
  if(cur.type==="tragovi"){ $("moreBtn")?.remove(); cur.shown = cur.clues.length; drawClues(cur); $("cluePts")?.remove(); }
  finish((r.ok ? "Točno! " + (cur.type==="tragovi" ? "+" + r.pts + " bodova. " : "") : "Netočno. Točan odgovor: " + cur.accept[0] + ". "), cur);
}
function typed(value){
  const cur = run[idx], inp = $("upisInput");
  if(SRV) return srvTyped(cur, value);
  const ok = matches(value, cur.accept, cur.cat);
  if(cur.type==="tragovi" && !ok && cur.shown<cur.clues.length){
    inp.classList.remove("shake"); void inp.offsetWidth; inp.classList.add("shake");
    inp.value = ""; revealClue(cur); return;     // netočno: otkrij sljedeći trag i pokušaj ponovno
  }
  endTyped(ok, value, cur);
}
function endTyped(ok, value, cur){
  if(locked) return; locked = true; clearInterval(timer);
  const gained = ok ? Math.max(1, (cur.type==="tragovi" ? cluePoints(cur) : 10) - (cur.jpen || 0)) + speedBonus() : 0;
  score += gained;
  cur.res = {ok, pts: gained, your: value===null ? "—" : value};
  const inp = $("upisInput");
  inp.disabled = true; inp.parentElement.querySelector("button").disabled = true;
  inp.classList.add(ok ? "ok" : "bad");
  if(cur.type==="tragovi"){
    const more = $("moreBtn"); if(more) more.remove();
    cur.shown = cur.clues.length; drawClues(cur); $("cluePts")?.remove();
  }
  const note = (value===null ? "Vrijeme je isteklo. " : ok ? "Točno! " + (cur.type==="tragovi" ? "+" + gained + " bodova. " : "") : "Netočno. ")
             + (ok ? "" : "Točan odgovor: " + cur.accept[0] + ". ");
  finish(note, cur);
}
function timeUp(cur){
  if(SRV) return srvTimeUp(cur);
  if(cur.type==="upis" || cur.type==="tragovi" || cur.type==="veza") return endTyped(false, null, cur);
  if(cur.type==="procjena"){ const r = $("pjRange"); if(r) r.disabled = true; return settle(cur, false, 0, "—", "Vrijeme je isteklo. Točno: " + fmtNum(cur.answer) + " " + cur.unit + ". "); }
  if(cur.type==="vise"){ if(locked) return; locked = true; clearInterval(timer); cur.res = {ok:false, pts:0, your:"—"}; lockButtons((bb,k)=>cur.opts[k].ok); showVals(cur); return finish("Vrijeme je isteklo. ", cur); }
  if(cur.type==="redom"){ revealRedom(cur); return settle(cur, false, 0, "—", "Vrijeme je isteklo. Pravi redoslijed je označen brojevima. "); }
  if(cur.type==="asocijacija"){ revealAsoc(cur); return settle(cur, false, 0, "—", "Vrijeme je isteklo. Rješenje: " + cur.accept[0] + ". "); }
  if(cur.type==="spoji") return settle(cur, false, 0, "—", "Vrijeme je isteklo. Točni parovi: " + cur.pairs.map(p => p[0] + " = " + p[1]).join(", ") + ". ");
  if(locked) return; locked = true; clearInterval(timer);
  cur.res = {ok:false, pts:0, your:"—"};
  if(cur.type==="istina") lockButtons(bb => bb.textContent===(cur.truth?"Točno":"Netočno"));
  else lockButtons((bb,k)=>cur.opts[k].ok);
  finish("Vrijeme je isteklo. ", cur);
}
// U kvizu za događaj brži odgovor donosi do 5 bodova više (za poredak na ljestvici).
const speedBonus = () => isEvent ? Math.round(Math.max(0, left) / limit * 5) : 0;
async function srvNext(){
  const nb = $("next");
  if(SRV.last && SRV.last.done){
    const sum = {score, correct: SRV.last.correct, n: SRV.n, grid: SRV.grid.join(""), mode: SRV.mode};
    const done = SRV.onDone; SRV = null; lastKey = "mix"; return done(sum);
  }
  nb.disabled = true;
  try{ const q = SRV.next ? await SRV.next() : await rpcA("sq_next", {p: SRV.play}); if(!q || !SRV) return; idx = q.i; run[idx] = fromPublic(q); render(); }
  catch(e){ const vd = $("verdict"); vd.className = "verdict bad"; vd.replaceChildren(el("span","vic","⚠"), el("span", null, "Veza sa serverom je prekinuta. Pokušaj ponovno.")); }
  finally{ nb.disabled = false; }
}
// Čitanje naglas (1.–2. razred): govor ugrađen u preglednik, samo ako uređaj ima hrvatski glas
let HR_VOICE = null;
function hrVoice(){
  if(!("speechSynthesis" in window)) return null;
  if(!HR_VOICE) HR_VOICE = speechSynthesis.getVoices().find(v => /^hr([-_]|$)/i.test(v.lang)) || null;
  return HR_VOICE;
}
if("speechSynthesis" in window) speechSynthesis.addEventListener?.("voiceschanged", () => {
  HR_VOICE = null; const cur = run && run[idx];
  if(cur && $("game").classList.contains("kid") && hrVoice()) $("readBtn").classList.remove("hidden");
});
function stopReading(){ if("speechSynthesis" in window) speechSynthesis.cancel(); }
function readAloud(){
  const cur = run && run[idx], v = hrVoice(); if(!cur || !v) return;
  stopReading();
  const opts = cur.type === "istina" ? ["Točno ili netočno?"] : (cur.opts || []).map(o => o.t).filter(t => !PICTURE(t));
  const u = new SpeechSynthesisUtterance([cur.q].concat(opts).join(". "));
  u.voice = v; u.lang = v.lang; u.rate = 0.9;
  speechSynthesis.speak(u);
}
function next(){
  if(SRV) return srvNext();
  idx++;
  if(idx >= run.length && isEvent) return endEvent();
  if(idx >= run.length){
    const max = run.length*10, pct = score/max;
    $("endCat").textContent = curName;
    $("final").textContent = score + " / " + max;
    $("msg").textContent = pct>=0.8 ? "Odlično, pravi kvizaš!" : pct>=0.5 ? "Dobro ti ide, uskoro si pri vrhu." : "Dobar početak, probaj ponovno.";
    Snd.end(pct >= 0.5);
    const rk = rankFor(pct), correct = run.filter(r => r.res && r.res.ok).length;
    $("rankIco").textContent = rk[0]; $("rankName").textContent = rk[1];
    $("stCorrect").textContent = correct + "/" + run.length; $("stCombo").textContent = bestCombo ? "🔥 " + bestCombo : "–";
    $("stPct").textContent = Math.round(pct*100) + " %";
    trackProgress(correct, run.length);
    const streak = bumpStreak();
    const grid = run.map(r => !r.res || !r.res.ok ? "🟥" : r.res.pts<10 ? "🟨" : "🟩").join("");
    const title = isDaily ? "Dnevni izazov " + pretty(today()) : curName.replace(/^\S+\s/,"");
    lastCard = {title, score, max, rank: rk, correct, total: run.length, best: bestCombo, grid: run.map(r => !r.res || !r.res.ok ? 0 : r.res.pts<10 ? 1 : 2)};
    lastShare = "Kvizona 🇭🇷 · " + title + "\n" + score + "/" + max + (streak>1 ? " · 🔥" + streak : "") + "\n" + grid + "\n" + location.origin + location.pathname.replace(/index\.html$/,"");
    if(isDaily) store("kvizona_daily", {date: today(), score, text: lastShare});
    if(window.KvizonaAccount && !isDaily) window.KvizonaAccount.saveResult({
      day: today(), mode: isDaily ? "dnevni" : lastKey==="mix" || lastKey==="review" ? "miks" : "kategorija",
      category: isDaily || lastKey==="mix" || lastKey==="review" ? "mix" : lastKey, score, max,
      correct: run.filter(r => r.res && r.res.ok).length, total: run.length,
      answers: run.map(r => ({c: r.cat, ok: !!(r.res && r.res.ok)}))
    });
    if(!isDaily) forgetRecent(lastKey);   // krug je riješen do kraja: kategorija nestaje s kartice „Nastavi gdje si stao”
    $("again").textContent = isDaily ? "🎲 Igraj miks" : "Igraj ponovno";
    drawReview(); $("shareMsg").classList.add("hidden");
    endExtras(max);
    drawDaily(); drawStreak();
    show("end");
  } else render();
}
let lastShare = "", lastCard = null;
const RANKS = [[0.9,"🏆","Genijalac"],[0.7,"🎓","Profesor"],[0.5,"📚","Znalac"],[0.3,"✏️","Učenik"],[0,"🌱","Početnik"]];
function rankFor(p){ const r = RANKS.find(x => p >= x[0]); return [r[1], r[2]]; }
async function shareImage(){
  if(!lastCard) return;
  const msg = $("shareMsg");
  try{
    const blob = await cardImage(lastCard), file = new File([blob], "kvizona-rezultat.png", {type: "image/png"});
    if(navigator.canShare && navigator.canShare({files: [file]})){ await navigator.share({files: [file], text: lastShare}); return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kvizona-rezultat.png"; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg.textContent = "Slika je spremljena. Podijeli je na Instagramu, WhatsAppu ili gdje želiš."; msg.classList.remove("hidden");
  }catch(e){ if(e && e.name === "AbortError") return; msg.textContent = "Slika se nije mogla napraviti, pokušaj s tekstom."; msg.classList.remove("hidden"); }
}
function drawReview(){
  const ol = $("review"); ol.replaceChildren();
  run.forEach(r => {
    const li = el("li", r.res && r.res.ok ? "rv ok" : "rv bad");
    li.append(el("p","rvq", r.q));
    if(r.clues) li.append(el("p","rvsmall", "Tragovi: " + r.clues.join(" · ")));
    const yours = r.res ? r.res.your : "—";
    li.append(el("p","rvsmall", (r.res && r.res.ok ? "✅ " : "❌ ") + "Tvoj odgovor: " + yours + (r.res && r.res.ok ? (r.res.pts<10 ? " (+" + r.res.pts + ")" : "") : " · Točno: " + rightText(r))));
    ol.append(li);
  });
}
async function share(text){
  const msg = $("shareMsg");
  try{
    if(navigator.share){ await navigator.share({text}); return; }
    await navigator.clipboard.writeText(text);
    if(msg){ msg.textContent = "Kopirano! Zalijepi u WhatsApp, Viber ili poruku."; msg.classList.remove("hidden"); }
  }catch(e){
    if(e && e.name==="AbortError") return;
    if(msg){ msg.textContent = text; msg.classList.remove("hidden"); }
  }
}
$("shareBtn").addEventListener("click",()=>share(lastShare));
$("shareImg").addEventListener("click",shareImage);
// Dnevni izazov igra se na serveru (bodove računa server); bez interneta igra se lokalna verzija bez ljestvice.
$("dailyBtn").addEventListener("click",()=>{
  const done = store("kvizona_daily");
  if(done && done.date===today()) return share(done.text);
  if(window.KvizonaDaily) window.KvizonaDaily.start(); else startDaily();
});
$("mixBtn").addEventListener("click",()=>start("mix"));
$("next").addEventListener("click",next);
$("readBtn").addEventListener("click", readAloud);
$("again").addEventListener("click",()=>start(isDaily ? "mix" : lastKey, isDaily ? null : lastSubj, isDaily ? null : lastRaz));
$("homeTop").addEventListener("click",()=>$("homeBtn").click());
$("homeBtn").addEventListener("click",()=>{ if(isEvent){ location.href = location.pathname; return; } drawDaily(); drawStreak(); show("home"); });
$("backBtn").addEventListener("click",()=>{ if(isEvent){ if(confirmLeave()) show("evt"); return; } show("home"); });

// ---------- kviz za događaj ----------
let leaveAsk = 0;
function confirmLeave(){ if(Date.now() - leaveAsk < 4000) return true; leaveAsk = Date.now(); $("count").textContent = "Klikni Natrag još jednom za izlaz (rezultat se neće spremiti)"; return false; }
const EVT_KEY = "kvizona_evt_" + EVT;
async function loadEvent(){
  try{
    evtData = await rpc("get_event", {c: EVT});
    $("loading").classList.add("hidden");
    if(!evtData || !evtData.n){ $("loadErr").textContent = "Kviz s kodom " + EVT + " ne postoji ili je istekao. Provjeri link kod organizatora."; $("loadErr").classList.remove("hidden"); return; }
    $("evtTitle").textContent = evtData.title;
    $("evtInfo").textContent = evtData.n + " pitanja · točan odgovor 10 bodova + do 5 bodova za brzinu";
    document.title = evtData.title + " · Kvizona";
    const played = store(EVT_KEY);
    if(played){
      $("evtForm").classList.add("hidden");
      evtNote("Već si odigrao/la ovaj kviz kao „" + played.name + "“ (" + played.score + " bodova).", true);
      drawBoard($("evtBoard0"), played.name);
    } else if(evtData.full){
      $("evtForm").classList.add("hidden"); evtNote("Kviz je popunjen. Javi se organizatoru.");
      drawBoard($("evtBoard0"), "");
    }
    show("evt");
  }catch(e){
    console.error(e); $("loading").classList.add("hidden"); $("loadErr").classList.remove("hidden");
  }
}
function evtNote(text, ok){ const m = $("evtMsg"); m.textContent = text; m.className = ok ? "okmsg" : "err"; }
function nameError(n){
  if(n.length < 2 || n.length > 24) return "Ime mora imati 2 do 24 znaka.";
  if(/[<>]/.test(n)) return "Ime ne smije sadržavati znakove < i >.";
  return null;
}
$("evtForm").addEventListener("submit", e => {
  e.preventDefault();
  const n = $("evtName").value.trim().replace(/\s+/g, " "), bad = nameError(n);
  if(bad) return evtNote(bad);
  evtName = n; $("evtMsg").className = "hidden";
  const btn = $("evtForm").querySelector("button"); if(btn) btn.disabled = true;
  rpcA("event_start", {c: EVT, n}).then(r => {
    G_EVT_NAME = n;
    playServer(r, {mode: "event", title: "🎉 " + evtData.title, onDone: endEventSrv});
  }).catch(err => {
    const m = String(err.message);
    evtNote(/IME_ZAUZETO/.test(m) ? "Ime „" + n + "“ već je zauzeto. Upiši drugo ime." : /POPUNJENO/.test(m) ? "Kviz je popunjen. Javi se organizatoru." :
      /NEMA_KVIZA/.test(m) ? "Kviz je istekao." : /IME_NEDOZVOLJENO/.test(m) ? "To ime nije dopušteno. Upiši neko drugo." :
      /igra_vec_odigrana/.test(m) ? "Pod tim imenom kviz je već odigran." : "Kviz se trenutačno ne može pokrenuti. Provjeri internet.");
  }).finally(() => { if(btn) btn.disabled = false; });
});
let G_EVT_NAME = "";
// Kraj kviza za događaj: bodove je izračunao i spremio server.
async function endEventSrv(sum){
  const name = G_EVT_NAME, max = sum.n * 15;
  isEvent = true;
  $("endCat").textContent = "🎉 " + evtData.title;
  $("final").textContent = sum.score + " / " + max;
  $("msg").textContent = "✅ " + sum.correct + " od " + sum.n + " točnih odgovora";
  ["shareBtn","shareImg","rankBox","endStats","again","saveNote","shareMsg","duelBtn"].forEach(id => $(id)?.classList.add("hidden"));
  $("homeBtn").textContent = "Kvizona · početna";
  drawReview(); show("end");
  store(EVT_KEY, {name, score: sum.score});
  const box = $("evtBoard"); box.classList.remove("hidden"); box.replaceChildren();
  try{
    const rows = await rpc("event_leaderboard", {c: EVT});
    const rank = (rows || []).findIndex(r => r.name.toLowerCase() === name.toLowerCase()) + 1;
    if(rank) box.append(el("p","okmsg","🏆 " + name + ", trenutačno si " + rank + ". na ljestvici!"));
  }catch(e){}
  drawBoard(box, name, true);
}
async function endEvent(){
  const max = run.length * 15, correct = run.filter(r => r.res && r.res.ok).length;
  $("endCat").textContent = curName;
  $("final").textContent = score + " / " + max;
  $("msg").textContent = "✅ " + correct + " od " + run.length + " točnih odgovora";
  ["shareBtn","shareImg","rankBox","endStats","again","saveNote","shareMsg"].forEach(id => $(id).classList.add("hidden"));
  $("homeBtn").textContent = "Kvizona · početna";
  drawReview(); show("end");
  const box = $("evtBoard"); box.classList.remove("hidden"); box.replaceChildren(el("p","sub","Spremam rezultat…"));
  await submitEvent(box, evtName, correct);
}
async function submitEvent(box, name, correct){
  try{
    const rank = await rpc("submit_event_result", {c: EVT, n: name, s: score, ok: correct, t: run.length});
    store(EVT_KEY, {name, score});
    box.replaceChildren(el("p","okmsg","🏆 " + name + ", trenutačno si " + rank + ". na ljestvici!"));
    drawBoard(box, name, true);
  }catch(e){
    const m = String(e.message);
    if(/IME_ZAUZETO/.test(m)){
      box.replaceChildren(el("p","err","Ime „" + name + "“ već je na ljestvici. Upiši drugo ime:"));
      const f = el("form","upis"), inp = el("input"), b = el("button",null,"Spremi");
      inp.maxLength = 24; inp.value = name + " 2"; b.type = "submit"; f.append(inp, b);
      f.addEventListener("submit", ev => { ev.preventDefault(); const n = inp.value.trim().replace(/\s+/g, " "), bad = nameError(n);
        if(bad){ inp.classList.add("bad"); return; } box.replaceChildren(el("p","sub","Spremam…")); submitEvent(box, n, correct); });
      box.append(f);
    } else {
      box.replaceChildren(el("p","err", /POPUNJENO/.test(m) ? "Kviz je u međuvremenu popunjen pa se rezultat nije spremio." :
        /NEMA_KVIZA/.test(m) ? "Kviz je istekao pa se rezultat nije spremio." : "Rezultat se nije spremio. Provjeri internet."));
      if(!/POPUNJENO|NEMA_KVIZA/.test(m)){ const r = el("button","ghost small","Pokušaj ponovno"); r.type = "button";
        r.addEventListener("click", () => { box.replaceChildren(el("p","sub","Spremam…")); submitEvent(box, name, correct); }); box.append(r); }
    }
  }
}
async function drawBoard(box, me, keep){
  const wrap = el("div","board");
  try{
    const rows = await rpc("event_leaderboard", {c: EVT});
    if(!keep) box.replaceChildren();
    wrap.append(el("h2", null, "🏆 Ljestvica"));
    if(!rows || !rows.length){ wrap.append(el("p","sub","Još nitko nije odigrao.")); box.append(wrap); return; }
    const ol = el("ol","lb");
    rows.slice(0, 50).forEach((r, i) => {
      const li = el("li", r.name === me ? "me" : null);
      li.append(el("span","lbr", ["🥇","🥈","🥉"][i] || (i+1) + "."), el("span","lbn", r.name), el("span","lbs", r.score + " b · " + r.correct + "/" + r.total));
      ol.append(li);
    });
    wrap.append(ol);
    const ref = el("button","ghost small","↻ Osvježi ljestvicu"); ref.type = "button";
    ref.addEventListener("click", () => { wrap.remove(); drawBoard(box, me, true); });
    wrap.append(ref); box.append(wrap);
  }catch(e){ box.append(el("p","err","Ljestvica se trenutačno ne može učitati.")); }
}
// ---------- značke ----------
const STATS_KEY = "kvizona_stats";
// [id, ikona, naziv, opis, uvjet, napredak → [trenutno, cilj]]
const nCats = (s, set) => Object.keys(set).filter(k => s.cats[k]).length;
const BADGES = [
  ["prvi","🌱","Prvi korak","Odigraj prvi krug.", s => s.rounds >= 1, s => [s.rounds, 1]],
  ["r10","🎯","Zagrijan","Odigraj 10 krugova.", s => s.rounds >= 10, s => [s.rounds, 10]],
  ["r50","🏃","Kvizaš","Odigraj 50 krugova.", s => s.rounds >= 50, s => [s.rounds, 50]],
  ["r200","🏛️","Živa enciklopedija","Odigraj 200 krugova.", s => s.rounds >= 200, s => [s.rounds, 200]],
  ["r500","📚","Legenda Kvizone","Odigraj 500 krugova.", s => s.rounds >= 500, s => [s.rounds, 500]],
  ["sav1","💯","Savršenstvo","Odgovori točno na sva pitanja u krugu.", s => s.perfect >= 1, s => [s.perfect, 1]],
  ["sav5","👑","Nepogrešivi","Imaj 5 savršenih krugova.", s => s.perfect >= 5, s => [s.perfect, 5]],
  ["sav25","💎","Dijamantni um","Imaj 25 savršenih krugova.", s => s.perfect >= 25, s => [s.perfect, 25]],
  ["upis50","✍️","Pero u ruci","Točno upiši 50 odgovora.", s => (s.upis || 0) >= 50, s => [s.upis || 0, 50]],
  ["upis500","🖋️","Majstor nadopunjavanja","Točno upiši 500 odgovora.", s => (s.upis || 0) >= 500, s => [s.upis || 0, 500]],
  ["niz3","🔥","Na plamenu","Igraj 3 dana zaredom.", s => s.streak >= 3, s => [s.streak, 3]],
  ["niz7","☀️","Tjedan bez pauze","Igraj 7 dana zaredom.", s => s.streak >= 7, s => [s.streak, 7]],
  ["niz30","🌙","Mjesec dana","Igraj 30 dana zaredom.", s => s.streak >= 30, s => [s.streak, 30]],
  ["niz100","🌟","Sto dana","Igraj 100 dana zaredom.", s => s.streak >= 100, s => [s.streak, 100]],
  ["dnevni10","📅","Dnevni ritual","Odigraj 10 dnevnih izazova.", s => s.daily >= 10, s => [s.daily, 10]],
  ["dnevni50","🗓️","Vjerni izazivač","Odigraj 50 dnevnih izazova.", s => s.daily >= 50, s => [s.daily, 50]],
  ["istra","🧭","Istraživač","Odigraj 10 različitih kategorija.", s => Object.keys(s.cats).length >= 10, s => [Object.keys(s.cats).length, 10]],
  ["sve","🌍","Svestrani","Odigraj svih 10 općih kategorija.", s => nCats(s, CATS) >= Object.keys(CATS).length, s => [nCats(s, CATS), Object.keys(CATS).length]],
  ["skola","🎒","Đak generacije","Odigraj sve školske razrede.", s => Object.keys(SCHOOL).every(k => s.cats[k]), s => [nCats(s, SCHOOL), Object.keys(SCHOOL).length]],
  ["matura","🎓","Maturant","Odigraj krug za državnu maturu.", s => !!s.cats.matura, s => [s.cats.matura ? 1 : 0, 1]],
  ["fan","🔮","Pravi fan","Imaj savršen krug u fan kategoriji.", s => Object.keys(FAN).some(k => s.fanPerfect[k]), null],
  ["olimp","🏅","Olimpijac","Imaj savršen krug u Olimpijskim igrama.", s => !!(s.perf && s.perf.olimpijske), null],
  ["dvoboj","⚔️","Pobjednik dvoboja","Pobijedi prijatelja u dvoboju.", s => s.duelWins >= 1, s => [s.duelWins, 1]],
  ["blagdan","🎄","Blagdanski duh","Odigraj tematski kviz.", s => Object.keys(THEME).some(k => s.cats[k]), null],
  ["kraj","🗺️","Lokalpatriot","Odigraj kviz o nekom kraju.", s => Object.keys(LOCAL).some(k => s.cats[k]), null],
  ["kal1","🔗","Kaladontaš","Završi jedan kaladont.", s => (s.kal || 0) >= 1, s => [s.kal || 0, 1]],
  ["kal10","⛓️","Neprekinuti lanac","Riješi kaladont od 10 pitanja bez greške.", s => !!s.kal10, null],
  ["vrem20","⏳","Vremeplov","Složi 20 događaja zaredom na vremenskoj crti u Lancu vremena.", s => !!s.vrem20, null],
  ["proc5","🎯","Kalkulator","U procjeni pogodi brojku s odstupanjem do 5 %.", s => !!s.proc5, null],
  ["hrk","🇭🇷","Domaći teren","Odigraj krug na karti Hrvatske.", s => (s.hrk || 0) >= 1, s => [s.hrk || 0, 1]],
  ["hrk3","🧭","Živi GPS","Osvoji barem 80 bodova na teškoj karti Hrvatske.", s => !!s.hrk3, null],
  ["vod","👩‍🏫","Voditelj","Vodi kviz do kraja u Načinu voditelja.", s => (s.vod || 0) >= 1, s => [s.vod || 0, 1]],
  ["turnir","🏆","Turnirski borac","Odigraj tjedni turnir.", s => (s.tour || 0) >= 1, s => [s.tour || 0, 1]],
  ["turnir10","🎖️","Stalni natjecatelj","Odigraj 10 tjednih turnira.", s => (s.tour || 0) >= 10, s => [s.tour || 0, 10]],
  ["postolje","🥇","Na postolju","Budi među prva tri na tjednom turniru.", s => !!s.podium, null],
  ["advent","🎁","Adventski kalendar","Otvori sva 24 prozorčića adventskog kalendara.", s => (s.advent || 0) >= 24, s => [s.advent || 0, 24]]
];
function loadStats(){
  const s = store(STATS_KEY) || {};
  return Object.assign({rounds:0, perfect:0, daily:0, duelWins:0, cats:{}, fanPerfect:{}, got:{}}, s);
}
function curStreak(){ const st = store("kvizona_streak"); return st && (st.last===today() || st.last===yesterday()) ? st.n : 0; }
function evalBadges(s){
  s.streak = curStreak();
  const fresh = [];
  BADGES.forEach(b => { if(!s.got[b[0]] && b[4](s)){ s.got[b[0]] = today(); fresh.push(b); } });
  return fresh;
}
function drawBadgeBtn(){
  const s = loadStats(); evalBadges(s); store(STATS_KEY, s);
  $("badgeBtn").textContent = "🏅 Moje značke · " + Object.keys(s.got).length + "/" + BADGES.length;
}
function openBadges(){
  const s = loadStats(); evalBadges(s); store(STATS_KEY, s);
  const n = Object.keys(s.got).length;
  $("badgeInfo").textContent = "Osvojeno " + n + " od " + BADGES.length + ". Odigrano krugova: " + s.rounds + ", savršenih: " + s.perfect + ".";
  const box = $("badgeList"); box.replaceChildren();
  BADGES.forEach(b => {
    const on = !!s.got[b[0]], d = el("div", "badge" + (on ? " on" : ""));
    d.append(el("span","bi", b[1]), el("b", null, b[2]), el("small", null, on ? "Osvojeno " + pretty(s.got[b[0]]) : b[3]));
    if(!on && b[5]){   // napredak do značke, npr. 7/10
      const [c, g] = b[5](s), bar = el("span", "bar"), fill = el("i");
      fill.style.width = Math.min(100, Math.round(100 * c / g)) + "%"; bar.append(fill);
      d.append(bar, el("small", null, Math.min(c, g) + " / " + g));
    }
    box.append(d);
  });
  show("badges");
}
function endExtras(max){
  const s = loadStats(), correct = run.filter(r => r.res && r.res.ok).length;
  s.rounds++;
  if(lastKey !== "mix" && lastKey !== "review" && !isDaily) s.cats[lastKey] = true;
  if(isDaily) s.daily++;
  s.upis = (s.upis || 0) + run.filter(r => r && r.type === "upis" && r.res && r.res.ok).length;
  if(correct === run.length){ s.perfect++; if(FAN[lastKey] && !isDaily) s.fanPerfect[lastKey] = true;
    if(lastKey !== "mix" && lastKey !== "review" && !isDaily){ s.perf = s.perf || {}; s.perf[lastKey] = true; } }
  // dvoboj
  const res = $("duelRes"); res.classList.add("hidden");
  if(duelVs){
    const win = score > duelVs.s, tie = score === duelVs.s;
    if(win) s.duelWins++;
    res.textContent = (win ? "🏆 Pobijedio/la si! " : tie ? "🤝 Neriješeno! " : "😅 Ovaj put bolji je " + duelVs.n + ". ") + "Ti: " + score + " · " + duelVs.n + ": " + duelVs.s;
    res.className = "duelres " + (win ? "win" : tie ? "tie" : "lose");
  }
  const fresh = evalBadges(s); store(STATS_KEY, s); drawBadgeBtn();
  const nb = $("badgeNew"); nb.replaceChildren(); nb.classList.toggle("hidden", !fresh.length);
  fresh.forEach(b => { const d = el("div","badge on pop"); d.append(el("span","bi",b[1]), el("b",null,"Nova značka: " + b[2]), el("small",null,b[3])); nb.append(d); });
  // gumb za dvoboj (ne za dnevni izazov)
  $("duelBtn").classList.toggle("hidden", isDaily);
  $("duelBtn").textContent = duelVs ? "⚔️ Uzvrati izazov " + duelVs.n : "⚔️ Izazovi prijatelja na ista pitanja";
  $("duelMsg").classList.add("hidden");
}

// ---------- dvoboj s prijateljem ----------
let duelVs = null;
const DUEL = (() => { try{ const d = new URLSearchParams(location.search).get("d"); if(!d || d.length > 1500) return null;
  const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(d.replace(/-/g,"+").replace(/_/g,"/")), c => c.charCodeAt(0))));
  if(!j || typeof j.c !== "string" || !Array.isArray(j.q) || j.q.length < 1 || j.q.length > 20) return null;
  return {c: String(j.c).slice(0,20), n: String(j.n || "Prijatelj").slice(0,20).replace(/[<>]/g,""), s: Math.max(0, Math.min(500, j.s|0)), q: j.q.map(String).slice(0,20)};
}catch{ return null; } })();
function hashKey(str){ let h = 0x811c9dc5; for(let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
function duelPool(c){ return c === "mix" || c === "review" || !POOL[c] ? Object.values(POOL).flat() : POOL[c]; }
function catLabel(c){ return c === "mix" ? "🎲 Miks" : c === "review" ? "🔁 Ponovi i zapamti" : ALLC[c] ? ALLC[c].i + " " + ALLC[c].n : c; }
function openDuel(){
  const pool = duelPool(DUEL.c), map = new Map(pool.map(q => [hashKey(qkey(q)), q]));
  const qs = DUEL.q.map(h => map.get(h)).filter(Boolean);
  if(!qs.length){ $("loadErr").textContent = "Pitanja iz ovog dvoboja više ne postoje. Odigraj običan krug!"; $("loadErr").classList.remove("hidden"); return; }
  $("duelTitle").textContent = DUEL.n + " te izaziva!";
  $("duelInfo").textContent = DUEL.n + " je u kategoriji " + catLabel(DUEL.c) + " osvojio/la " + DUEL.s + " bodova na " + qs.length + " pitanja. Igraš ista pitanja. Možeš li bolje?";
  $("duelStart").onclick = () => {
    isDaily = false; lastKey = POOL[DUEL.c] ? DUEL.c : "mix"; duelVs = DUEL; curName = "⚔️ " + catLabel(DUEL.c);
    run = qs.map(q => prep(q)); idx = 0; score = 0; show("game"); render();
  };
  show("duel");
}
$("duelBtn").addEventListener("click", async () => {
  const acc = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
  let name = acc || store("kvizona_ime") || "";
  if(!name){ name = (prompt("Kako da te prijatelj vidi? (ime ili nadimak)") || "").trim().slice(0,20).replace(/[<>]/g,""); if(!name) return; store("kvizona_ime", name); }
  const data = JSON.stringify({c: lastKey, n: name, s: score, q: run.map(r => hashKey(qkey(r.src)))});
  const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(data))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const link = location.origin + location.pathname.replace(/index\.html$/,"") + "?d=" + b64;
  const text = "⚔️ Izazivam te u Kvizoni! Osvojio/la sam " + score + " bodova u kategoriji " + catLabel(lastKey).replace(/^\S+\s/,"") + ". Možeš li bolje?\n" + link;
  const m = $("duelMsg");
  try{
    if(navigator.share){ await navigator.share({text}); return; }
    await navigator.clipboard.writeText(text); m.textContent = "Link je kopiran! Pošalji ga prijatelju."; m.classList.remove("hidden");
  }catch(e){ if(e && e.name === "AbortError") return; m.textContent = link; m.classList.remove("hidden"); }
});

$("badgeBtn").addEventListener("click", openBadges);
document.querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => { drawDaily(); drawStreak(); show("home"); }));

// Instalacija kao aplikacija (PWA)
// Dok se stranica pomiče, tijelo ima klasu "scrolling" (snijeg stoji, ponovno crtanje čeka).
{ let st = 0; addEventListener("scroll", () => { document.body.classList.add("scrolling"); clearTimeout(st); st = setTimeout(() => document.body.classList.remove("scrolling"), 250); }, {passive: true}); }
// Karta svijeta (oko 180 KB) učitava se tek kad je igrač otvori.
function loadScript(src){ return new Promise((ok, fail) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fail; document.body.append(s); }); }
{ const btn = $("kartaBtn");
  const lazy = () => {
    btn.removeEventListener("click", lazy); btn.disabled = true;
    loadScript("karta-data.js").then(() => loadScript("karta.js"))
      .then(() => { btn.disabled = false; btn.click(); })
      .catch(() => { btn.disabled = false; btn.addEventListener("click", lazy); const sp = btn.querySelector("span"); if(sp) sp.textContent = "Nema veze, pokušaj ponovno"; });
  };
  if(btn && !window.KVIZONA_MAP) btn.addEventListener("click", lazy); }
// Spremljena kopija aplikacije: kad stigne nova verzija, aplikacija se osvježi na početnoj (nikad usred igre).
if("serviceWorker" in navigator){
  const hadSW = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then(reg => {
    document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible") reg.update().catch(()=>{}); });
  }).catch(()=>{});
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if(!hadSW || window.__swNew) return;
    window.__swNew = true;
    if(!$("home").classList.contains("hidden") && !document.body.classList.contains("playing")) location.reload();
  });
}
let installEvt = null;
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; $("installBtn").classList.remove("hidden"); });
$("installBtn").addEventListener("click", async () => { if(!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(()=>{}); installEvt = null; $("installBtn").classList.add("hidden"); });
// Serverski dnevni izazov javlja kraj: niz dana, statistika i značke.
function dailyDone(score, correct, total, grid){
  const streak = bumpStreak();
  const text = "Kvizona 🇭🇷 · Dnevni izazov " + pretty(today()) + "\n" + score + "/" + (total * 10) + (streak > 1 ? " · 🔥" + streak : "") + "\n" + grid + "\n" + location.origin + location.pathname.replace(/index\.html$/,"");
  store("kvizona_daily", {date: today(), score, text});
  const s = loadStats(); s.rounds++; s.daily++; if(correct === total) s.perfect++;
  evalBadges(s); store(STATS_KEY, s); drawBadgeBtn(); drawDaily(); drawStreak();
  return text;
}
// Drugi dijelovi aplikacije (kaladont, način voditelja) javljaju napredak za značke.
function badge(update){
  const s = loadStats(); update(s);
  const fresh = evalBadges(s); store(STATS_KEY, s); drawBadgeBtn();
  if(fresh.length){
    const t = el("div", "badgetoast"); 
    fresh.forEach(b => { const d = el("div","badge on pop"); d.append(el("span","bi",b[1]), el("b",null,"Nova značka: " + b[2]), el("small",null,b[3])); t.append(d); });
    document.body.append(t); setTimeout(() => t.remove(), 4500);
  }
  return fresh;
}
// Tjedni turnir javlja odigrani pokušaj i mjesto na postolju (za značke).
function tourBadge(kind){
  const s = loadStats();
  if(kind === "played") s.tour = (s.tour || 0) + 1; else if(kind === "podium") s.podium = true;
  evalBadges(s); store(STATS_KEY, s); drawBadgeBtn();
}
window.KvizonaGames = {review: (q, ok) => trackReview({src: q}, ok), pool: () => POOL, sets: [CATS, FAN, THEME, LOCAL], show, today, share, el, store, tourBadge, dailyDone, localDaily: startDaily, playServer, rpcA};
load();
})();
