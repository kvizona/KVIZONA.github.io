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
const SLOW_CATS = {s12:30, s34:30, hp:22, tolkien:22, nogomet:20, domace:20, marvel:20, starwars:20, pokemon:20, ww2:22, f1:22, kosarka:20, mozgalice:30, rukomet:20, disney:20, got:22, matura:22, automoto:22};   // mlađi razredi i teška fan pitanja imaju više vremena
const $ = id => document.getElementById(id);
const POOL = {};
// Kviz za događaj: index.html?k=KOD
const EVT = (new URLSearchParams(location.search).get("k") || "").toUpperCase().trim();
const EVT_ON = REMOTE && /^[A-HJ-NP-Z2-9]{6}$/.test(EVT);
let isEvent = false, evtData = null, evtName = "";
let run, idx, score, locked, curName, lastKey = "mix", lastSubj = null, lastRaz = null, timer, left, limit;

function shuffle(arr, rnd){
  const a = arr.slice(), r = new Uint32Array(a.length);
  if(!rnd) crypto.getRandomValues(r);
  for(let i=a.length-1;i>0;i--){const j=rnd ? Math.floor(rnd()*(i+1)) : r[i]%(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
// Ponovljiv slučajni niz iz teksta (isti datum = ista pitanja za sve igrače).
function seeded(str){
  let h = 1779033703 ^ str.length;
  for(let i=0;i<str.length;i++){ h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h<<13 | h>>>19; }
  return () => { h = Math.imul(h ^ h>>>16, 2246822507); h = Math.imul(h ^ h>>>13, 3266489909); h ^= h>>>16; return (h>>>0) / 4294967296; };
}
const ymd = d => d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0");
const today = () => ymd(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate()-1); return ymd(d); };
const pretty = s => { const [y,m,d] = s.split("-"); return (+d) + ". " + (+m) + ". " + y + "."; };
function store(k, v){ try{ if(v===undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); }catch{ return null; } }
const isStr = a => typeof a==="string" && a.trim().length>0;
const strs = (a,min,max) => Array.isArray(a) && a.length>=min && a.length<=max && a.every(isStr);
function valid(q, anyCat){
  if(!q || !isStr(q.question) || !(anyCat || ALLC[q.category])) return false;
  switch(q.type){
    case "upis":    return strs(q.answers,1,10);
    case "istina":  return typeof q.correct==="boolean";
    case "uljez":   return strs(q.answers,4,4) && Number.isInteger(q.correct) && q.correct>=0 && q.correct<=3;
    case "tragovi": return strs(q.clues,3,6) && strs(q.answers,1,10);
    case "slike":
    case "sat":
    case "zastava":
    case "karta":
    case "prebroji": {
      if(!strs(q.answers,2,4) || !Number.isInteger(q.correct) || q.correct<0 || q.correct>=q.answers.length) return false;
      if(q.type==="sat") return Number.isInteger(q.h) && q.h>=1 && q.h<=12 && Number.isInteger(q.m) && q.m>=0 && q.m<60;
      if(q.type==="zastava") return q.img ? /^[a-z]{2}$/.test(q.img) : validFlag(q.flag);
      if(q.type==="karta") return Array.isArray(q.mark) && q.mark.length===2 && q.mark.every(Number.isFinite);
      if(q.type==="prebroji") return Array.isArray(q.items) && q.items.length>=1 && q.items.length<=4 &&
        q.items.every(x => Array.isArray(x) && isStr(x[0]) && Number.isInteger(x[1]) && x[1]>=1 && x[1]<=15);
      return q.show===undefined || isStr(q.show);
    }
    case "redom":   return strs(q.items,3,5);
    case "spoji":   return Array.isArray(q.pairs) && q.pairs.length>=2 && q.pairs.length<=4 && q.pairs.every(x => strs(x,2,2));
    case "procjena": return [q.min,q.max,q.answer].every(Number.isFinite) && q.min < q.max && q.answer >= q.min && q.answer <= q.max && (q.step===undefined || q.step > 0);
    case "veza":    return strs(q.clues,3,3) && strs(q.answers,1,10);
    case "vise":    return strs(q.answers,2,2) && (q.correct===0 || q.correct===1) && (q.vals===undefined || strs(q.vals,2,2));
    case "asocijacija": return strs(q.answers,1,10) && Array.isArray(q.cols) && q.cols.length===4 && q.cols.every(c => c && strs(c.clues,4,4) && strs(c.answers,1,10));
    case undefined: case "abc": { const n = anyCat ? 2 : 3;
      return strs(q.answers,n,anyCat ? 4 : 3) && Number.isInteger(q.correct) && q.correct>=0 && q.correct<q.answers.length; }
    default: return false;
  }
}

const HEX = /^#[0-9a-f]{3,6}$/i;
function validFlag(f){
  if(!f || !Array.isArray(f.stripes) || f.stripes.length<1 || f.stripes.length>5 || !f.stripes.every(c => HEX.test(c))) return false;
  if(f.dir && f.dir!=="h" && f.dir!=="v") return false;
  if(f.circle && !(HEX.test(f.circle.c) && Number.isFinite(f.circle.r))) return false;
  if(f.cross && !HEX.test(f.cross)) return false;
  if(f.cross2 && !HEX.test(f.cross2)) return false;
  return true;
}
// Usporedba upisanog odgovora: zanemaruje velika/mala slova, kvačice, interpunkciju i jednu tipfelericu.
function norm(s){
  return String(s).toLowerCase().replace(/đ/g,"d").normalize("NFD").replace(/[̀-ͯ]/g,"")
    .replace(/[₀-₉]/g,c=>String(c.charCodeAt(0)-0x2080)).replace(/[^a-z0-9]+/g," ").trim()
    .replace(/\b(dr|doctor)\b/g,"doktor").replace(/\bsv\b/g,"sveti").replace(/\bst\b/g,"saint");
}
function dist(a,b){
  if(Math.abs(a.length-b.length)>1) return 2;
  const d = Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i?(j?0:i):j));
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++){
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
function matches(input, accepted){
  const x = norm(input); if(!x) return false;
  return accepted.some(a => { const y = norm(a); return x===y || (y.length>=5 && !/^\d+$/.test(y) && dist(x,y)<=1); });
}

// since = ISO vrijeme: preuzmi samo pitanja izmijenjena ili dodana nakon toga (inače sva).
async function loadRemote(since){
  const url = from => API + "/rest/v1/questions?select=id,category,data,updated_at&status=eq.approved" + (since ? "&updated_at=gt." + encodeURIComponent(since) : "") + "&order=id&offset=" + from + "&limit=1000";
  const get = async (from, count) => {
    const res = await fetch(url(from), {headers: Object.assign({apikey: CFG.anonKey}, count ? {Prefer: "count=exact"} : {}), referrerPolicy:"no-referrer", cache:"no-store"});
    if(!res.ok) throw new Error("Supabase HTTP " + res.status);
    return {rows: await res.json(), total: count ? +((res.headers.get("Content-Range") || "").split("/")[1]) : 0};
  };
  const first = await get(0, true), pages = [first.rows];
  if(first.total > 1000){                       // ostale stranice preuzmi istodobno
    const froms = []; for(let f = 1000; f < first.total && f < 50000; f += 1000) froms.push(f);
    (await Promise.all(froms.map(f => get(f)))).forEach(p => pages.push(p.rows));
  } else if(!first.total && first.rows.length === 1000){   // bez ukupnog broja: stranicu po stranicu
    for(let f = 1000; f < 50000; f += 1000){ const p = await get(f); pages.push(p.rows); if(p.rows.length < 1000) break; }
  }
  const out = [];
  let last = since || "";
  pages.flat().forEach(r => {
    if(r && r.data && typeof r.data==="object") out.push(Object.assign({}, r.data, {category: r.category, _id: String(r.id)}));
    if(r && r.updated_at && r.updated_at > last) last = r.updated_at;
  });
  out.last = last;   // vrijeme zadnje izmjene među preuzetim pitanjima
  return out;
}
// Spajanje promjena u spremljenu kopiju: izmijenjena pitanja zamijene stara (po id-u), nova se dodaju.
function mergeRows(rows, delta){
  const at = new Map(rows.map((q, i) => [q._id, i])), out = rows.slice();
  delta.forEach(q => { const i = at.get(q._id); if(i === undefined) out.push(q); else out[i] = q; });
  return out;
}
// Spremljena kopija pitanja u pregledniku: početna se otvara odmah, a svježa pitanja stižu u pozadini.
const DATA_CACHE = "kvizona-data";
async function loadCached(){
  try{
    if(!window.caches) return null;
    const r = await caches.match("pitanja-db.json", {cacheName: DATA_CACHE}) || await caches.match("pitanja.json", {ignoreSearch: true});
    if(!r) return null;
    const rows = await r.json();
    return Array.isArray(rows) && rows.length ? rows : null;
  }catch(e){ return null; }
}
// Mali upit: broj pitanja i vrijeme zadnje izmjene. Sva pitanja preuzimaju se samo kad se nešto promijenilo (i barem jednom dnevno).
const META_KEY = "kvizona_qmeta";
async function remoteMeta(){
  const res = await fetch(API + "/rest/v1/questions?select=updated_at&status=eq.approved&order=updated_at.desc.nullslast&limit=1",
    {headers: {apikey: CFG.anonKey, Prefer: "count=exact"}, referrerPolicy: "no-referrer", cache: "no-store"});
  if(!res.ok) throw new Error("Supabase HTTP " + res.status);
  const rows = await res.json(), total = (res.headers.get("Content-Range") || "").split("/")[1] || "";
  if(!total) throw new Error("bez broja pitanja");
  return total + "|" + (rows[0] && rows[0].updated_at || "");
}
function readMeta(){ try{ return JSON.parse(localStorage.getItem(META_KEY)) || {}; }catch(e){ return {}; } }
function writeMeta(m, sync, full){
  const o = readMeta();
  try{ localStorage.setItem(META_KEY, JSON.stringify({m, t: Date.now(), sync: sync || o.sync || "", full: full ? Date.now() : (o.full || 0)})); }catch(e){}
}
async function saveCached(rows){
  try{ if(window.caches) await (await caches.open(DATA_CACHE)).put("pitanja-db.json", new Response(JSON.stringify(rows), {headers: {"Content-Type": "application/json"}})); }catch(e){}
}
async function loadLocal(){
  const res = await fetch("pitanja.json",{cache:"no-cache"});
  if(!res.ok) throw new Error("HTTP "+res.status);
  return res.json();
}
async function rpc(name, body){
  const res = await fetch(API + "/rest/v1/rpc/" + name, {method:"POST", referrerPolicy:"no-referrer", cache:"no-store",
    headers:{apikey: CFG.anonKey, "Content-Type":"application/json"}, body: JSON.stringify(body)});
  const text = await res.text(); let data = null; try{ data = text ? JSON.parse(text) : null; }catch{}
  if(!res.ok){ const e = new Error(String(data && data.message || "HTTP " + res.status)); e.status = res.status; throw e; }
  return data;
}
function usePool(rows){
  Object.keys(POOL).forEach(k => delete POOL[k]);
  rows.filter(valid).forEach(q=>(POOL[q.category] ||= []).push(q));
  REV_INDEX = null; buildMenu(); drawMaturaBtn(); drawReviewBtn(); drawDaily(); drawStreak(); drawBadgeBtn(); drawRecent();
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
      if(REMOTE){ meta = await remoteMeta().catch(() => null); fresh = await getAll(); }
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
function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text!=null) e.textContent = text; return e; }
const NEW_CATS = {automoto: "Novo", f1: "Novo", nogomet: "Novo"};
const HARD_CATS = new Set(["automoto","hp","tolkien","domace","marvel","starwars","pokemon","ww2","disney","got","mozgalice"]);
const GROUP_COL = {opce:"#1e2a5e", znanost:"#0f766e", zabava:"#7c3aed", sportfan:"#c2410c", fan:"#9d174d", hr:"#c8102e", jezici:"#0369a1", kraj:"#15803d", blagdani:"#b45309", zivot:"#a16207", skola:"#2563eb", ostalo:"#6b7280"};
function tile(box,key,c){
  const n = (POOL[key]||[]).length; if(!n) return;
  const b = el("button","cat"); b.type = "button"; b.dataset.key = key;
  b.append(el("i",null,c.i), el("b",null,c.n));   // broj pitanja prikazuje se samo u Maturi
  const pl = progLine(key); if(pl) b.append(el("small","prog", pl));
  if(NEW_CATS[key]) b.append(el("em","ctag new", NEW_CATS[key]));
  else if(HARD_CATS.has(key)) b.append(el("em","ctag hard","Teško"));
  b.addEventListener("click",()=>start(key)); box.appendChild(b);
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
  const k = lastKey + (lastKey === "matura" && lastSubj ? ":" + lastSubj : "");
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
  return ALLC[c] ? ALLC[c].i + " " + ALLC[c].n : null;
}
// hrvatski oblik uz broj: 1 partiju, 2 partije, 5 partija (11–14 uvijek treći oblik)
const hrN = (n, one, few, many) => { const t = n % 100, u = n % 10; return t >= 11 && t <= 14 ? many : u === 1 ? one : u >= 2 && u <= 4 ? few : many; };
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

// Državna matura: zaseban ulaz s izborom predmeta (polje "subj" u pitanju).
const SUBJ = [
  {k:"mat", n:"Matematika", i:"📐", ob:1}, {k:"hrv", n:"Hrvatski jezik", i:"📖", ob:1}, {k:"eng", n:"Engleski jezik", i:"🇬🇧", ob:1},
  {k:"pov", n:"Povijest", i:"🏛️"}, {k:"geo", n:"Geografija", i:"🌍"}, {k:"bio", n:"Biologija", i:"🧬"}, {k:"kem", n:"Kemija", i:"⚗️"},
  {k:"fiz", n:"Fizika", i:"🔭"}, {k:"fil", n:"Filozofija, psihologija i sociologija", i:"🤔"}, {k:"pol", n:"Politika i gospodarstvo", i:"🏛"},
  {k:"umj", n:"Likovna i glazbena umjetnost", i:"🎨"}, {k:"lat", n:"Latinski jezik", i:"📜"}
];
const MIN_SUBJ = 8;
// Vježba bez štoperice za Maturu (uključena dok je igrač ne isključi; izbor se pamti).
const noTimerNow = () => lastKey==="matura" && !isDaily && !duelVs && !isEvent && store("kvizona_notimer") !== false;
$("matNoTimer").addEventListener("change", e => store("kvizona_notimer", e.target.checked));
function drawMaturaBtn(){
  const n = (POOL.matura||[]).length;
  $("maturaBtn").classList.toggle("hidden", !n);
  if(n) $("maturaSub").textContent = "Vježbaj po predmetima · " + n + " " + hrN(n, "pitanje", "pitanja", "pitanja") + " iz matematike, hrvatskog, engleskog i izbornih predmeta";
}
function openMatura(){
  const all = POOL.matura || [];
  $("matNoTimer").checked = store("kvizona_notimer") !== false;
  [["matObv", 1], ["matIzb", 0]].forEach(([id, ob]) => {
    const box = $(id); box.replaceChildren();
    SUBJ.filter(s => !!s.ob === !!ob).forEach(s => {
      const n = all.filter(q => q.subj===s.k).length; if(n < MIN_SUBJ) return;
      const b = el("button", "cat matcat"); b.type = "button";
      b.append(el("i", null, s.i), el("b", null, s.n), el("small", "cnt", n + " " + hrN(n, "pitanje", "pitanja", "pitanja")));
      const pl = progLine("matura:" + s.k); if(pl) b.append(el("small", "prog", pl));
      const hasRaz = all.some(q => q.subj===s.k && q.raz);
      b.addEventListener("click", () => hasRaz ? openRazine(s) : start("matura", s.k)); box.append(b);
    });
  });
  $("matSubj").classList.remove("hidden"); $("matLvl").classList.add("hidden");
  show("matura");
}
// Predmeti s dvije razine ispita (npr. matematika): izbor osnovne, više ili obiju.
const RAZ_N = {osn: "Osnovna razina", vis: "Viša razina"};
function openRazine(s){
  const qs = (POOL.matura || []).filter(q => q.subj===s.k), box = $("matLvlBox"); box.replaceChildren();
  $("matLvlTitle").textContent = s.i + " " + s.n + ": izaberi razinu";
  [["osn","🟢","Osnovna razina"],["vis","🔴","Viša razina"],[null,"🎯","Obje razine"]].forEach(([r, ic, nm]) => {
    const n = r ? qs.filter(q => q.raz===r).length : qs.length; if(!n) return;
    const b = el("button", "cat matcat"); b.type = "button";
    b.append(el("i", null, ic), el("b", null, nm), el("small", "cnt", n + " " + hrN(n, "pitanje", "pitanja", "pitanja")));
    b.addEventListener("click", () => start("matura", s.k, r)); box.append(b);
  });
  $("matSubj").classList.add("hidden"); $("matLvl").classList.remove("hidden"); window.scrollTo(0, 0);
}
$("matLvlBack").addEventListener("click", () => { $("matSubj").classList.remove("hidden"); $("matLvl").classList.add("hidden"); });
$("maturaBtn").addEventListener("click", openMatura);
$("matMix").addEventListener("click", () => start("matura"));
// Početna stranica: kategorije su u sklopivim skupinama (window.KVIZONA_GROUPS u categories.js).
function groupState(){ return Object.fromEntries([...$("groups").children].map(d => [d.dataset.id, d.open])); }
function buildMenu(){
  const wrap = $("groups"); wrap.replaceChildren();
  const groups = (window.KVIZONA_GROUPS || []).map(g => Object.assign({}, g));
  const placed = new Set(groups.flatMap(g => g.cats));
  const rest = Object.keys(ALLC).filter(k => !placed.has(k) && k !== "matura");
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
function show(id){if(id==="home" && window.__swNew){ location.reload(); return; }clearInterval(timer);if(id!=="game") SRV = null;["home","game","end","account","evt","week","badges","duel","blitz","word","karta","matura","napredak","turnir"].forEach(s=>$(s).classList.toggle("hidden",s!==id));window.scrollTo(0,0);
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
  const base = {srv:true, type:q.type, cat:q.cat, q:q.question, e:"", label:q.label || "", srvTime:q.time};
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
  SRV = {mode: opts.mode, play: r.play, n: r.n, onDone: opts.onDone, grid: [], last: null};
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
    vd.replaceChildren(el("span","vic","⚠"), el("span", null, /igra_nema_pokusaja/.test(e.message) ? "Pokušaj je završen ili je vrijeme isteklo." : "Veza sa serverom je prekinuta. Pokušaj ponovno."));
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
    case "spoji":   return Object.assign(base,{pairs:q.pairs, left:shuffle(q.pairs.map(p=>p[0]), rnd), right:shuffle(q.pairs.map(p=>p[1]), rnd), done:0, miss:0});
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
  keys.forEach(k => { const b = el("button","rbtn"); b.type = "button"; b.append(el("span","ri",ALLC[k].i), el("span",null,ALLC[k].n)); b.addEventListener("click", () => k==="matura" ? openMatura() : start(k)); row.append(b); });
  box.append(row);
}
function drawDaily(){
  const done = store("kvizona_daily"), b = $("dailyBtn");
  const played = done && done.date===today();
  b.replaceChildren(el("span","dtxt"), el("em","dgo", played ? "📤 Podijeli" : "▶ Igraj"));
  b.firstChild.append(el("b",null,"📅 Dnevni izazov · " + pretty(today())),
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
const isHard = q => (q.label || "").startsWith("🧠") || HARD_TYPES.has(q.type || "abc");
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
  else {const c = ALLC[key]; set = POOL[key]||[]; size = ROUND_MAX; curName = c.i + " " + c.n;}
  if(level() !== "mix") curName += " · " + LEVELS[level()];
  if(!set.length) return;
  lastKey = key;
  if(key!=="mix" && key!=="review" && !isEvent){ const r = (store("kvizona_recent") || []).filter(k => k!==key); r.unshift(key); store("kvizona_recent", r.slice(0,3)); }
  run = pickLevel(set,size).map(q=>prep(q));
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
function clockSvg(h, m){
  const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg");
  const add = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k,v]) => e.setAttribute(k, v)); if(text) e.textContent = text; s.append(e); return e; };
  s.setAttribute("viewBox", "0 0 200 200"); s.setAttribute("class", "clock"); s.setAttribute("role", "img"); s.setAttribute("aria-label", "Sat");
  add("circle", {cx:100, cy:100, r:94, fill:"#fff", stroke:"#1e2a5e", "stroke-width":6});
  for(let i = 0; i < 60; i++){
    const a = i * Math.PI / 30, big = i % 5 === 0, r1 = big ? 78 : 84;
    add("line", {x1:100 + r1*Math.sin(a), y1:100 - r1*Math.cos(a), x2:100 + 89*Math.sin(a), y2:100 - 89*Math.cos(a), stroke:"#1e2a5e", "stroke-width": big ? 3 : 1});
  }
  for(let n = 1; n <= 12; n++){
    const a = n * Math.PI / 6;
    add("text", {x:100 + 64*Math.sin(a), y:100 - 64*Math.cos(a) + 7, "text-anchor":"middle", "font-size":20, "font-weight":700, fill:"#1e2a5e", "font-family":"system-ui,sans-serif"}, String(n));
  }
  const hand = (deg, len, w, col) => { const a = deg * Math.PI / 180; add("line", {x1:100, y1:100, x2:100 + len*Math.sin(a), y2:100 - len*Math.cos(a), stroke:col, "stroke-width":w, "stroke-linecap":"round"}); };
  hand(((h % 12) + m/60) * 30, 42, 8, "#1e2a5e");
  hand(m * 6, 66, 5, "#c8102e");
  add("circle", {cx:100, cy:100, r:6, fill:"#c8102e"});
  return s;
}
const SVGNS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs, text){ const e = document.createElementNS(SVGNS, tag); Object.entries(attrs).forEach(([k,v]) => e.setAttribute(k, v)); if(text) e.textContent = text; return e; }
function flagSvg(f){
  const W = 300, H = Math.round(W * (f.ratio || 2/3)), s = svgEl("svg", {viewBox:"0 0 "+W+" "+H, class:"flag", role:"img", "aria-label":"Zastava"});
  const n = f.stripes.length;
  f.stripes.forEach((c, i) => s.append(f.dir === "v"
    ? svgEl("rect", {x: i*W/n, y:0, width: W/n + 0.5, height: H, fill: c})
    : svgEl("rect", {x:0, y: i*H/n, width: W, height: H/n + 0.5, fill: c})));
  if(f.cross){ const cx = W*0.36, t = H*0.2;
    s.append(svgEl("rect", {x: cx - t/2, y:0, width:t, height:H, fill:f.cross}), svgEl("rect", {x:0, y: H/2 - t/2, width:W, height:t, fill:f.cross}));
    if(f.cross2){ const t2 = t*0.5; s.append(svgEl("rect", {x: cx - t2/2, y:0, width:t2, height:H, fill:f.cross2}), svgEl("rect", {x:0, y: H/2 - t2/2, width:W, height:t2, fill:f.cross2})); } }
  if(f.circle) s.append(svgEl("circle", {cx: W*(f.circle.x || 0.5), cy: H/2, r: H*f.circle.r, fill: f.circle.c}));
  s.append(svgEl("rect", {x:0.5, y:0.5, width:W-1, height:H-1, fill:"none", stroke:"#0002"}));
  return s;
}
// Skica Hrvatske: stvarni položaji gradova (geografske koordinate), Zagreb označen kao orijentir.
const MAP_CITIES = [["Zagreb",45.81,15.98],["Split",43.51,16.44],["Rijeka",45.33,14.44],["Osijek",45.55,18.69],["Zadar",44.12,15.23],["Dubrovnik",42.65,18.09],["Pula",44.87,13.85],["Varaždin",46.30,16.34],["Slavonski Brod",45.16,18.02],["Gospić",44.55,15.37],["Šibenik",43.73,15.90],["Karlovac",45.49,15.55],["Vukovar",45.35,19.00],["Čakovec",46.38,16.43],["Sisak",45.47,16.37],["Bjelovar",45.90,16.84],["Koprivnica",46.16,16.83],["Požega",45.34,17.68],["Makarska",43.30,17.02],["Poreč",45.23,13.59],["Knin",44.04,16.20]];
const MAP_LABELS = ["Zagreb","Split","Rijeka","Osijek","Zadar","Dubrovnik","Pula","Varaždin","Vukovar","Gospić"];
function mapSvg(mark, answers){
  const W = 360, H = 300, k = 62, cosl = Math.cos(44.5*Math.PI/180);
  const px = lon => 12 + (lon - 13.5) * k * cosl, py = lat => 16 + (46.5 - lat) * k;
  const hide = new Set(answers || []);
  const s = svgEl("svg", {viewBox:"0 0 "+W+" "+H, class:"map", role:"img", "aria-label":"Karta Hrvatske s označenim mjestom"});
  s.append(svgEl("rect", {x:0, y:0, width:W, height:H, rx:14, fill:"#eef4fa"}));
  s.append(svgEl("text", {x:30, y:H-30, "font-size":13, fill:"#7a96b3", "font-style":"italic", "font-family":"system-ui,sans-serif"}, "Jadransko more"));
  MAP_CITIES.forEach(([n, la, lo]) => {
    const x = px(lo), y = py(la), cap = n === "Zagreb";
    s.append(cap ? svgEl("rect", {x:x-4.5, y:y-4.5, width:9, height:9, fill:"#1e2a5e"}) : svgEl("circle", {cx:x, cy:y, r:3.5, fill:"#8f9bb5"}));
    if(MAP_LABELS.includes(n) && !hide.has(n) && Math.hypot(x - px(mark[1]), y - py(mark[0])) > 6)
      s.append(svgEl("text", {x: x + (lo > 18.3 ? -6 : 6), y: y + 4, "text-anchor": lo > 18.3 ? "end" : "start", "font-size": cap ? 12.5 : 11, "font-weight": cap ? 700 : 500, fill: cap ? "#1e2a5e" : "#5b6078", "font-family":"system-ui,sans-serif"}, n));
  });
  const mx = px(mark[1]), my = py(mark[0]);
  s.append(svgEl("circle", {cx:mx, cy:my, r:14, fill:"#c8102e", opacity:0.18, class:"pulse"}), svgEl("circle", {cx:mx, cy:my, r:7, fill:"#c8102e", stroke:"#fff", "stroke-width":2}));
  s.append(svgEl("text", {x:W-24, y:28, "font-size":13, "font-weight":700, fill:"#1e2a5e", "font-family":"system-ui,sans-serif"}, "S"), svgEl("path", {d:"M"+(W-20)+" 34 l-6 14 h12 z", fill:"#1e2a5e"}));
  return s;
}
// Sve zastave su u jednoj slici (zastave.png), 16 u retku, polje 128×96.
const FLAG_CODES = "ad,ae,af,ag,al,am,ao,ar,at,au,az,ba,bb,bd,be,bf,bg,bh,bi,bj,bn,bo,br,bs,bt,bw,by,bz,ca,cd,cf,cg,ch,ci,cl,cm,cn,co,cr,cu,cv,cy,cz,de,dj,dk,dm,do,dz,ec,ee,eg,er,es,et,fi,fj,fm,fr,ga,gb,gd,ge,gh,gm,gn,gq,gr,gt,gw,gy,hn,hr,ht,hu,id,ie,il,in,iq,ir,is,it,jm,jo,jp,ke,kg,kh,ki,km,kn,kp,kr,kw,kz,la,lb,lc,li,lk,lr,ls,lt,lu,lv,ly,ma,mc,md,me,mg,mh,mk,ml,mm,mn,mr,mt,mu,mv,mw,mx,my,mz,na,ne,ng,ni,nl,no,np,nr,nz,om,pa,pe,pg,ph,pk,pl,ps,pt,pw,py,qa,ro,rs,ru,rw,sa,sb,sc,sd,se,sg,si,sk,sl,sm,sn,so,sr,ss,st,sv,sy,sz,td,tg,th,tj,tl,tm,tn,to,tr,tt,tv,tw,tz,ua,ug,us,uy,uz,va,vc,ve,vn,vu,ws,xk,ye,za,zm,zw".split(",");
function flagSprite(code){
  const i = FLAG_CODES.indexOf(code), d = el("div","flagsprite");
  d.setAttribute("role","img"); d.setAttribute("aria-label","Zastava");
  if(i < 0) return d;
  const k = 1.6;
  d.style.backgroundSize = (16*128*k) + "px auto";
  d.style.backgroundPosition = (-(i%16)*128*k) + "px " + (-Math.floor(i/16)*96*k) + "px";
  return d;
}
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
      if(!matches(v, c.answers)) return false; solveCol(cur, ci); return true; }));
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
    if(matches(v, cur.accept)){ const pts = asocPts(cur); revealAsoc(cur); settle(cur, true, pts, v, "Točno! +" + pts + " bodova. "); return true; }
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
  left = limit; tick(); clearInterval(timer); drawJokers(cur);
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
  bar.style.backgroundColor = "hsl(" + Math.round(fr > .5 ? 145 - (1-fr)*2*105 : 40*fr*2) + " " + (fr > .5 ? 55 : 75) + "% " + (fr > .5 ? 38 : 47) + "%)";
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
function finish(note, cur){
  drawReport(cur); $("jokers").classList.add("hidden");
  $("score").textContent = "Bodovi: " + score;
  const res = cur.res || {ok:false, pts:0};
  trackReview(cur, res.ok);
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
// ---------- zvukovi i vibracija (bez datoteka, Web Audio) ----------
const Snd = (() => {
  let ctx = null, on = store("kvizona_sound"); if(on === null || on === undefined) on = true;
  const ready = () => { if(!on || document.hidden) return null; try{ ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if(ctx.state === "suspended") ctx.resume(); }catch(e){ return null; } return ctx; };
  function tone(f, t0, dur, type, vol, f2){
    const c = ready(); if(!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .18, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  const buzz = ms => { if(on && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };
  return {
    get on(){ return on; },
    toggle(){ on = !on; store("kvizona_sound", on); if(on) tone(880, 0, .12, "sine", .12); return on; },
    ok(){ tone(660, 0, .13, "sine", .16); tone(990, .1, .2, "sine", .16); buzz(25); },
    bad(){ tone(240, 0, .32, "triangle", .2, 140); buzz([60, 40, 60]); },
    tick(){ tone(1100, 0, .05, "square", .035); },
    end(good){ (good ? [523, 659, 784, 1047] : [440, 392]).forEach((f, i) => tone(f, i*.12, .22, "sine", .14)); }
  };
})();
function drawSnd(){ const b = $("sndBtn"); if(!b) return; b.textContent = Snd.on ? "🔊" : "🔇"; b.setAttribute("aria-label", Snd.on ? "Isključi zvuk" : "Uključi zvuk"); b.setAttribute("aria-pressed", String(Snd.on)); }
$("sndBtn").addEventListener("click", () => { Snd.toggle(); drawSnd(); });
$("jk50").addEventListener("click", useHalf);
$("levelBox").addEventListener("click", e => { const b = e.target.closest("button[data-l]"); if(!b) return; store("kvizona_level", b.dataset.l); drawLevel(); });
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
  const ok = matches(value, cur.accept);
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
  try{ const q = await rpcA("sq_next", {p: SRV.play}); idx = q.i; run[idx] = fromPublic(q); render(); }
  catch(e){ const vd = $("verdict"); vd.className = "verdict bad"; vd.replaceChildren(el("span","vic","⚠"), el("span", null, "Veza sa serverom je prekinuta. Pokušaj ponovno.")); }
  finally{ nb.disabled = false; }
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
// Kartica rezultata kao slika (1080×1350) za Instagram, WhatsApp…
function cardImage(c){
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), serif = "Georgia, 'Times New Roman', serif", sans = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1e2a5e"); bg.addColorStop(1, "#2c3d85"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for(let x = 0, k = 0; x < W; x += 40, k++) for(let y = 0; y < 2; y++){ g.fillStyle = (k + y) % 2 ? "#ffffff" : "#c8102e"; g.fillRect(x, y*40, 40, 40); }
  g.textAlign = "center"; g.fillStyle = "#ffffff";
  g.font = "800 64px " + serif; g.fillText("Kvizona", W/2, 190);
  g.font = "500 40px " + sans; g.fillStyle = "#c9cfe8"; g.fillText(c.title.length > 34 ? c.title.slice(0, 33) + "…" : c.title, W/2, 255);
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(90, 310, W - 180, 700, 40); g.fill();
  g.font = "150px " + sans; g.fillText(c.rank[0], W/2, 490);
  g.fillStyle = "#1b2140"; g.font = "800 84px " + serif; g.fillText(c.rank[1], W/2, 600);
  g.fillStyle = "#c8102e"; g.font = "800 120px " + sans; g.fillText(c.score + " / " + c.max, W/2, 740);
  const n = c.grid.length, sz = Math.min(64, Math.floor((W - 260) / n) - 10), gap = 10, gw = n*sz + (n-1)*gap;
  c.grid.forEach((v, i) => { g.fillStyle = ["#d64545", "#e0a800", "#2e8b57"][v]; g.beginPath(); g.roundRect(W/2 - gw/2 + i*(sz+gap), 810, sz, sz, 12); g.fill(); });
  g.fillStyle = "#4a4f68"; g.font = "500 38px " + sans;
  g.fillText("Točnih: " + c.correct + "/" + c.total + (c.best >= 2 ? "   ·   🔥 " + c.best + " zaredom" : ""), W/2, 950);
  g.fillStyle = "#ffffff"; g.font = "700 50px " + serif; g.fillText("Možeš li bolje?", W/2, 1120);
  g.font = "600 44px " + sans; g.fillStyle = "#ffd36b"; g.fillText(location.host + location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""), W/2, 1195);
  ["#c8102e", "#ffffff", "#1e2a5e"].forEach((col, i) => { g.fillStyle = col; g.fillRect(i*W/3, H - 24, W/3 + 1, 24); });
  return new Promise(res => cv.toBlob(res, "image/png"));
}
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
// ---------- blagdanski izgled (1.–26. prosinca) ----------
(() => {
  const d = new Date();
  if(!(d.getMonth() === 11 && d.getDate() <= 26)) return;
  document.body.classList.add("xmas");
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const snow = el("div","snow"); snow.setAttribute("aria-hidden","true");
  for(let i = 0; i < 10; i++){
    const f = el("span", null, i % 3 ? "•" : "❄");
    f.style.left = (Math.random()*100) + "%";
    f.style.animationDuration = (9 + Math.random()*10) + "s";
    f.style.animationDelay = (-Math.random()*18) + "s";
    f.style.fontSize = (i % 3 ? 6 + Math.random()*6 : 10 + Math.random()*8) + "px";
    f.style.opacity = (0.35 + Math.random()*0.4).toFixed(2);
    snow.append(f);
  }
  document.body.append(snow);
})();

// ---------- značke ----------
const STATS_KEY = "kvizona_stats";
const BADGES = [
  ["prvi","🌱","Prvi korak","Odigraj prvi krug.", s => s.rounds >= 1],
  ["r10","🎯","Zagrijan","Odigraj 10 krugova.", s => s.rounds >= 10],
  ["r50","🏃","Kvizaš","Odigraj 50 krugova.", s => s.rounds >= 50],
  ["r200","🏛️","Živa enciklopedija","Odigraj 200 krugova.", s => s.rounds >= 200],
  ["sav1","💯","Savršenstvo","Odgovori točno na sva pitanja u krugu.", s => s.perfect >= 1],
  ["sav5","👑","Nepogrešivi","Imaj 5 savršenih krugova.", s => s.perfect >= 5],
  ["niz3","🔥","Na plamenu","Igraj 3 dana zaredom.", s => s.streak >= 3],
  ["niz7","☀️","Tjedan bez pauze","Igraj 7 dana zaredom.", s => s.streak >= 7],
  ["niz30","🌙","Mjesec dana","Igraj 30 dana zaredom.", s => s.streak >= 30],
  ["dnevni10","📅","Dnevni ritual","Odigraj 10 dnevnih izazova.", s => s.daily >= 10],
  ["istra","🧭","Istraživač","Odigraj 10 različitih kategorija.", s => Object.keys(s.cats).length >= 10],
  ["skola","🎒","Đak generacije","Odigraj sve školske razrede.", s => Object.keys(SCHOOL).every(k => s.cats[k])],
  ["fan","🔮","Pravi fan","Imaj savršen krug u fan kategoriji.", s => Object.keys(FAN).some(k => s.fanPerfect[k])],
  ["dvoboj","⚔️","Pobjednik dvoboja","Pobijedi prijatelja u dvoboju.", s => s.duelWins >= 1],
  ["blagdan","🎄","Blagdanski duh","Odigraj tematski kviz.", s => Object.keys(THEME).some(k => s.cats[k])],
  ["kraj","🗺️","Lokalpatriot","Odigraj kviz o nekom kraju.", s => Object.keys(LOCAL).some(k => s.cats[k])],
  ["turnir","🏆","Turnirski borac","Odigraj tjedni turnir.", s => (s.tour || 0) >= 1],
  ["postolje","🥇","Na postolju","Budi među prva tri na tjednom turniru.", s => !!s.podium]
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
    box.append(d);
  });
  show("badges");
}
function endExtras(max){
  const s = loadStats(), correct = run.filter(r => r.res && r.res.ok).length;
  s.rounds++;
  if(lastKey !== "mix" && lastKey !== "review" && !isDaily) s.cats[lastKey] = true;
  if(isDaily) s.daily++;
  if(correct === run.length){ s.perfect++; if(FAN[lastKey] && !isDaily) s.fanPerfect[lastKey] = true; }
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

// ---------- tjedna ljestvica ----------
async function openWeek(){
  show("week");
  const ol = $("weekList"); ol.replaceChildren(el("li","empty","Učitavam…")); $("weekNote").textContent = "";
  try{
    const rows = await rpc("weekly_daily_board", {});
    const me = window.KvizonaAccount && window.KvizonaAccount.nick ? window.KvizonaAccount.nick() : "";
    ol.replaceChildren();
    if(!rows || !rows.length){ ol.append(el("li","empty","Ovaj tjedan još nitko nije odigrao dnevni izazov. Budi prvi!")); }
    else rows.forEach((r, i) => {
      const li = el("li", r.nickname === me ? "me" : null);
      li.append(el("span","lbr", ["🥇","🥈","🥉"][i] || (i+1) + "."), el("span","lbn", r.nickname), el("span","lbs", r.points + " b · " + r.played + "×"));
      ol.append(li);
    });
    $("weekNote").textContent = me ? "Tvoji dnevni izazovi automatski ulaze na ljestvicu." : "Prijavi se (👤 Prijava) da i tvoji dnevni izazovi uđu na ljestvicu.";
  }catch(e){ ol.replaceChildren(el("li","empty","Ljestvica se trenutačno ne može učitati.")); }
}
$("weekBtn").addEventListener("click", openWeek);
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
// Tjedni turnir javlja odigrani pokušaj i mjesto na postolju (za značke).
function tourBadge(kind){
  const s = loadStats();
  if(kind === "played") s.tour = (s.tour || 0) + 1; else if(kind === "podium") s.podium = true;
  evalBadges(s); store(STATS_KEY, s); drawBadgeBtn();
}
window.KvizonaGames = {pool: () => POOL, sets: [CATS, FAN, THEME, LOCAL], show, today, share, el, store, tourBadge, dailyDone, localDaily: startDaily, playServer, rpcA};
load();
})();
