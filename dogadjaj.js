"use strict";
// KVIZONA · organizator kviza za događaj
(() => {
const CFG = window.KVIZONA || {};
const API = String(CFG.url || "").replace(/\/$/, "");
const ALL = Object.assign({}, window.KVIZONA_CATS, window.KVIZONA_SCHOOL, window.KVIZONA_FAN, window.KVIZONA_THEME, window.KVIZONA_LOCAL);
const KEY = "kvizona_sesija";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; };
const msg = (node, text, ok) => { node.textContent = text; node.className = ok ? "okmsg" : "err"; };
const btn = (cls, text, fn) => { const b = el("button", cls, text); b.type = "button"; b.addEventListener("click", fn); return b; };

// ---------- sesija (ista kao na početnoj stranici) ----------
let S = null;
try{ S = JSON.parse(localStorage.getItem(KEY) || "null"); }catch{ S = null; }
function save(){ try{ S ? localStorage.setItem(KEY, JSON.stringify(S)) : localStorage.removeItem(KEY); }catch{} }
function setSession(r){
  if(!r || !r.access_token || !r.user || !UUID.test(r.user.id)) return false;
  S = {access: r.access_token, refresh: r.refresh_token, exp: r.expires_at || Math.floor(Date.now()/1000) + (r.expires_in || 3600), id: r.user.id, email: r.user.email || ""};
  save(); return true;
}
async function call(path, opts, auth){
  opts = opts || {};
  const headers = Object.assign({apikey: CFG.anonKey, "Content-Type": "application/json"}, opts.headers || {});
  if(auth){
    if(!S) throw new Error("Nisi prijavljen.");
    if(S.exp - Date.now()/1000 < 60) await refresh();
    headers.Authorization = "Bearer " + S.access;
  }
  const res = await fetch(API + path, Object.assign({}, opts, {headers, referrerPolicy: "no-referrer", cache: "no-store"}));
  const text = await res.text();
  let data = null; try{ data = text ? JSON.parse(text) : null; }catch{ data = text; }
  if(!res.ok){
    if(res.status === 401 && auth){ S = null; save(); view("login"); }
    const m = data && (data.msg || data.message || data.error_description || data.error) || ("HTTP " + res.status);
    const e = new Error(String(m)); e.status = res.status; throw e;
  }
  return data;
}
async function refresh(){
  try{
    const r = await call("/auth/v1/token?grant_type=refresh_token", {method: "POST", body: JSON.stringify({refresh_token: S.refresh})});
    if(!setSession(r)) throw new Error("bad");
  }catch(e){ S = null; save(); view("login"); throw new Error("Prijava je istekla. Prijavi se ponovno."); }
}
function human(e){
  const m = String(e && e.message || e);
  if(/invalid login|invalid_credentials/i.test(m)) return "Pogrešan e-mail ili lozinka.";
  if(/rate limit|too many/i.test(m)) return "Previše pokušaja. Pričekaj malo.";
  if(/Failed to fetch|NetworkError/i.test(m)) return "Nema veze s poslužiteljem. Provjeri internet.";
  return m;
}

// ---------- ekrani ----------
let boardTimer = null, current = null;
function view(name){
  clearInterval(boardTimer);
  ["login","list","edit","share","board"].forEach(v => $("v" + v[0].toUpperCase() + v.slice(1)).classList.toggle("hidden", v !== name));
  window.scrollTo(0, 0);
}
const linkFor = code => location.origin + location.pathname.replace(/dogadjaj\.html$/, "") + "?k=" + code;
const dateHr = s => new Date(s).toLocaleDateString("hr-HR");

$("loginF").addEventListener("submit", async e => {
  e.preventDefault(); const m = $("loginMsg"); msg(m, "Prijavljujem…", true);
  try{
    const r = await call("/auth/v1/token?grant_type=password", {method: "POST", body: JSON.stringify({email: $("lEmail").value.trim(), password: $("lPass").value})});
    if(!setSession(r)) throw new Error("Prijava nije uspjela.");
    $("lPass").value = ""; m.className = "hidden"; openList();
  }catch(ex){ msg(m, human(ex)); }
});
$("logoutBtn").addEventListener("click", async () => {
  try{ await call("/auth/v1/logout", {method: "POST"}, true); }catch{}
  S = null; save(); view("login");
});

// ---------- popis kvizova ----------
let events = [];
async function openList(){
  view("list");
  const box = $("list"); box.replaceChildren(el("p","sub","Učitavam…")); $("listMsg").className = "hidden";
  try{
    events = await call("/rest/v1/events?select=id,code,title,questions,max_players,expires_at,event_results(count)&order=created_at.desc", {}, true);
    box.replaceChildren();
    if(!events.length){ box.append(el("p","sub","Još nemaš nijedan kviz. Klikni „Novi kviz“ i složi prvi!")); return; }
    events.forEach(ev => {
      const players = ev.event_results && ev.event_results[0] ? ev.event_results[0].count : 0;
      const expired = new Date(ev.expires_at) < new Date();
      const c = el("div","card evcard" + (expired ? " expired" : ""));
      c.append(el("b", null, ev.title),
        el("p","sub", "Kod " + ev.code + " · " + ev.questions.length + " pitanja · " + players + "/" + ev.max_players + " igrača · " +
          (expired ? "istekao " : "vrijedi do ") + dateHr(ev.expires_at)));
      const row = el("div","row");
      row.append(btn("ghost small","📱 Link i QR", () => openShare(ev)), btn("ghost small","🏆 Ljestvica", () => openBoard(ev)),
        btn("ghost small","✏️ Uredi", () => openEdit(ev)));
      const del = btn("ghost small danger","🗑️ Obriši", async () => {
        if(!del.dataset.sure){ del.dataset.sure = "1"; del.textContent = "Klikni ponovno za brisanje"; return; }
        try{ await call("/rest/v1/events?id=eq." + ev.id, {method: "DELETE"}, true); openList(); }
        catch(ex){ msg($("listMsg"), "Brisanje nije uspjelo: " + human(ex)); }
      });
      row.append(del); c.append(row); box.append(c);
    });
  }catch(ex){ box.replaceChildren(el("p","err", human(ex))); }
}
$("newBtn").addEventListener("click", () => openEdit(null));

// ---------- uređivanje ----------
let Q = [];
const TYPES = {abc: "A/B/C/D", istina: "Točno ili netočno", upis: "Upiši odgovor", uljez: "Uljez (iz Kvizone)", tragovi: "Pet tragova (iz Kvizone)",
  slike: "Slikovno (iz Kvizone)", prebroji: "Prebroji (iz Kvizone)", sat: "Sat (iz Kvizone)", redom: "Poredaj (iz Kvizone)", spoji: "Spoji parove (iz Kvizone)", zastava: "Zastava (iz Kvizone)", karta: "Karta (iz Kvizone)", asocijacija: "Asocijacija (iz Kvizone)", procjena: "Procjena (iz Kvizone)", veza: "Što povezuje (iz Kvizone)", vise: "Više ili manje (iz Kvizone)"};
const EDITABLE = ["abc", "istina", "upis"];
const typeOf = q => q.type || "abc";
function blank(t){
  if(t === "istina") return {type: "istina", question: "", correct: true, explanation: ""};
  if(t === "upis") return {type: "upis", question: "", answers: [""], explanation: ""};
  return {question: "", answers: ["", "", "", ""], correct: 0, explanation: ""};
}
function openEdit(ev){
  current = ev;
  $("editTitle").textContent = ev ? "Uredi kviz" : "Novi kviz";
  $("fTitle").value = ev ? ev.title : "";
  $("fMax").value = ev ? ev.max_players : 50;
  Q = ev ? JSON.parse(JSON.stringify(ev.questions)) : [blank("abc")];
  Q.forEach(q => { if(typeOf(q) === "abc") while(q.answers.length < 4) q.answers.push(""); });
  $("saveMsg").className = "hidden"; $("impMsg").className = "hidden";
  $("tplBox").open = !ev; $("tplMsg").className = "hidden";
  drawQ(); view("edit");
}
function input(value, ph, max, onInput){
  const i = el("input"); i.value = value || ""; i.placeholder = ph; i.maxLength = max;
  i.addEventListener("input", () => onInput(i.value)); return i;
}
function drawQ(){
  const box = $("qList"); box.replaceChildren();
  $("qCount").textContent = "(" + Q.length + "/50)";
  Q.forEach((q, i) => {
    const t = typeOf(q), c = el("div","qedit");
    const head = el("div","qhead");
    head.append(el("b", null, (i+1) + ". " + (TYPES[t] || t)));
    const tools = el("span","qtools");
    tools.append(btn("mini","↑", () => { if(i){ [Q[i-1], Q[i]] = [Q[i], Q[i-1]]; drawQ(); } }),
      btn("mini","↓", () => { if(i < Q.length-1){ [Q[i+1], Q[i]] = [Q[i], Q[i+1]]; drawQ(); } }),
      btn("mini danger","✕", () => { Q.splice(i, 1); drawQ(); }));
    head.append(tools); c.append(head);
    if(!EDITABLE.includes(t)){
      c.append(el("p", null, q.question + (q.show ? "  " + q.show : "")));
      const info = t === "redom" ? q.items.join(" → ") : t === "spoji" ? q.pairs.map(p => p.join(" = ")).join(", ") :
        t === "tragovi" ? "Odgovor: " + q.answers[0] : t === "sat" ? "Sat: " + q.h + ":" + String(q.m).padStart(2, "0") + " · " + q.answers[q.correct] :
        (q.answers || []).join(" · ");
      c.append(el("p","sub", info));
      box.append(c); return;
    }
    c.append(input(q.question, "Pitanje", 300, v => q.question = v));
    if(t === "abc"){
      const g = el("div","answers");
      q.answers.forEach((a, k) => {
        const r = el("label","ans" + (q.correct === k ? " right" : ""));
        const radio = el("input"); radio.type = "radio"; radio.name = "c" + i; radio.checked = q.correct === k;
        radio.setAttribute("aria-label", "Točan odgovor " + "ABCD"[k]);
        radio.addEventListener("change", () => { q.correct = k; drawQ(); });
        r.append(radio, input(a, "Odgovor " + "ABCD"[k] + (k > 1 ? " (po želji)" : ""), 120, v => q.answers[k] = v));
        g.append(r);
      });
      c.append(g, el("p","hint","Označi kružić uz točan odgovor. C i D možeš ostaviti prazne."));
    } else if(t === "istina"){
      const s = el("select");
      [["true","✅ Točno"],["false","❌ Netočno"]].forEach(([v, txt]) => { const o = el("option", null, txt); o.value = v; s.append(o); });
      s.value = String(q.correct); s.addEventListener("change", () => q.correct = s.value === "true");
      c.append(s);
    } else {
      c.append(input(q.answers.join(", "), "Točan odgovor (više mogućih odvoji zarezom)", 200,
        v => q.answers = v.split(",").map(x => x.trim()).filter(Boolean)));
      c.append(el("p","hint","Velika/mala slova, kvačice i jedna tipfelerica se ne broje kao greška."));
    }
    c.append(input(q.explanation, "Objašnjenje nakon odgovora (po želji)", 300, v => q.explanation = v));
    box.append(c);
  });
}
document.querySelectorAll("[data-add]").forEach(b => b.addEventListener("click", () => {
  if(Q.length >= 50) return msg($("saveMsg"), "Najviše 50 pitanja.");
  Q.push(blank(b.dataset.add)); drawQ();
  const last = $("qList").lastElementChild; if(last){ last.scrollIntoView({behavior: "smooth", block: "center"}); const i = last.querySelector("input"); if(i) i.focus({preventScroll: true}); }
}));

// gotova pitanja iz Kvizone
Object.keys(ALL).forEach(k => { const o = el("option", null, ALL[k].i + " " + ALL[k].n); o.value = k; $("impCat").append(o); });
const poolCache = {};
$("impBtn").addEventListener("click", async () => {
  const cat = $("impCat").value, n = +$("impN").value, m = $("impMsg");
  if(Q.length + n > 50) return msg(m, "Kviz može imati najviše 50 pitanja.");
  msg(m, "Dohvaćam pitanja…", true);
  try{
    if(!poolCache[cat]) poolCache[cat] = await call("/rest/v1/questions?select=data&status=eq.approved&category=eq." + encodeURIComponent(cat) + "&limit=1000");
    const have = new Set(Q.map(q => q.question));
    const pool = poolCache[cat].map(r => r.data).filter(d => d && d.question && !have.has(d.question));
    const r = new Uint32Array(pool.length); crypto.getRandomValues(r);
    for(let i = pool.length-1; i > 0; i--){ const j = r[i] % (i+1); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const picked = pool.slice(0, n).map(d => { const q = JSON.parse(JSON.stringify(d)); delete q.category; delete q.label; return q; });
    if(Q.length === 1 && !Q[0].question.trim()) Q = [];
    Q.push(...picked); drawQ();
    msg(m, "Dodano " + picked.length + " pitanja. Možeš ih urediti ili obrisati.", true);
  }catch(ex){ msg(m, human(ex)); }
});

// ---------- predlošci za prigode ----------
const TPL = window.KVIZONA_TEMPLATES || {};
const LIKES = ["nogomet","f1","sport","kosarka","rukomet","film","glazba","domglazba","povijest","geografija","hrvatska","hrana","gastro","zivotinje","svemir","tech","igre","crtici","cinjenice","mozgalice","zenski","majstori","hp","marvel","starwars","disney","s12","s34","s56","s78","ss12","ss34"];
let tplKey = null, tplV = {}, tplCats = new Set();
const HARD_T = new Set(["asocijacija","procjena","tragovi","upis","veza","spoji","redom"]);
const hardQ = d => (d.label || "").startsWith("🧠") || HARD_T.has(d.type || "abc");
function drawTplChips(){
  const box = $("tplChips"); box.replaceChildren();
  Object.entries(TPL).forEach(([k, t]) => {
    const b = btn("chip" + (k === tplKey ? " on" : ""), t.i + " " + t.n, () => pickTpl(k));
    b.setAttribute("aria-pressed", String(k === tplKey)); box.append(b);
  });
}
function pickTpl(k){
  tplKey = k; tplV = {g: ""}; tplCats = new Set(TPL[k].cats.filter(c => ALL[c]));
  drawTplChips(); drawTplForm(); $("tplForm").classList.remove("hidden"); $("tplMsg").className = "hidden";
}
function drawTplForm(){
  const t = TPL[tplKey], box = $("tplFields"); box.replaceChildren();
  if(t.gender){
    const lab = el("label", null, "Slavljenik je"), s = el("select");
    [["", "muško"], ["a", "žensko"]].forEach(([v, txt]) => { const o = el("option", null, txt); o.value = v; s.append(o); });
    s.value = tplV.g || ""; s.addEventListener("change", () => tplV.g = s.value);
    box.append(lab, s);
  }
  const names = t.fields.filter(f => f.t === "text" && f.req).map(f => f.k);
  const whoSelects = [];
  const fillWho = () => whoSelects.forEach(([s, k]) => {
    const cur = tplV[k] || ""; s.replaceChildren();
    [["", "— ne znam / preskoči —"], ["a", tplV[names[0]] || "Prva osoba"], ["b", tplV[names[1]] || "Druga osoba"]].forEach(([v, txt]) => { const o = el("option", null, txt); o.value = v; s.append(o); });
    s.value = cur;
  });
  t.fields.forEach(f => {
    const id = "tf_" + f.k; box.append(Object.assign(el("label", null, f.l + (f.req ? " *" : "")), {htmlFor: id}));
    if(f.t === "who"){
      const s = el("select"); s.id = id; s.addEventListener("change", () => tplV[f.k] = s.value);
      whoSelects.push([s, f.k]); box.append(s); return;
    }
    const i = input(tplV[f.k], f.ph, 80, v => { tplV[f.k] = v.trim(); if(names.includes(f.k)) fillWho(); });
    i.id = id; if(f.t !== "text"){ i.inputMode = "numeric"; i.maxLength = 6; }
    box.append(i);
  });
  fillWho();
  const cats = $("tplCats"); cats.replaceChildren();
  LIKES.filter(c => ALL[c]).forEach(c => {
    const b = btn("chip" + (tplCats.has(c) ? " on" : ""), ALL[c].i + " " + ALL[c].n, () => {
      tplCats.has(c) ? tplCats.delete(c) : tplCats.add(c);
      b.classList.toggle("on", tplCats.has(c)); b.setAttribute("aria-pressed", String(tplCats.has(c)));
    });
    b.setAttribute("aria-pressed", String(tplCats.has(c))); cats.append(b);
  });
}
async function catPool(cat){
  if(!poolCache[cat]) poolCache[cat] = await call("/rest/v1/questions?select=data&status=eq.approved&category=eq." + encodeURIComponent(cat) + "&limit=1000");
  return poolCache[cat].map(r => r.data).filter(d => d && d.question);
}
function shuffled(a){ const r = new Uint32Array(a.length); crypto.getRandomValues(r); for(let i = a.length-1; i > 0; i--){ const j = r[i] % (i+1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
$("tplGo").addEventListener("click", async () => {
  const t = TPL[tplKey], m = $("tplMsg"); if(!t) return;
  const miss = t.fields.find(f => f.req && !n(tplV[f.k]));
  if(miss) return msg(m, "Upiši: " + f2(miss.l) + ".");
  const v = Object.assign({}, tplV); t.fields.forEach(f => { if(f.t === "text") v[f.k] = n(v[f.k]); });
  const personal = t.q(v).filter(Boolean);
  const want = +$("tplN").value, lvl = $("tplLvl").value, cats = [...tplCats];
  if(Q.filter(q => n(q.question)).length + personal.length + want > 50) return msg(m, "Kviz može imati najviše 50 pitanja. Smanji broj općih pitanja ili obriši neka postojeća.");
  msg(m, "Slažem pitanja…", true);
  try{
    const general = [];
    if(want && cats.length){
      const have = new Set(Q.map(q => q.question));
      const pools = await Promise.all(cats.map(async c => shuffled((await catPool(c)).filter(d => !have.has(d.question)))
        .sort((a, b) => lvl === "mix" ? 0 : (lvl === "hard" ? hardQ(b) - hardQ(a) : hardQ(a) - hardQ(b)))));
      for(let i = 0; general.length < want && pools.some(p => p.length); i++){
        const p = pools[i % pools.length]; if(!p.length) continue;
        const d = p.shift(); if(have.has(d.question)) continue; have.add(d.question);
        const q = JSON.parse(JSON.stringify(d)); delete q.category; delete q.label; general.push(q);
      }
    }
    if(Q.length === 1 && !n(Q[0].question)) Q = [];
    // osobna i opća pitanja naizmjence, da kviz bude zanimljiviji
    const mixed = []; let a = 0, b = 0;
    while(a < personal.length || b < general.length){
      if(a < personal.length) mixed.push(personal[a++]);
      if(b < general.length) mixed.push(general[b++]);
      if(b < general.length && general.length > personal.length) mixed.push(general[b++]);
    }
    Q.push(...mixed.map(q => { if(typeOf(q) === "abc") while(q.answers.length < 4) q.answers.push(""); return q; }));
    if(!n($("fTitle").value)){ const who = v[t.fields[0].k]; $("fTitle").value = (t.n + " · " + who).slice(0, 60); }
    drawQ();
    msg(m, "Dodana pitanja – osobna: " + personal.length + ", opća: " + general.length + ". Pregledaj ih ispod pa spremi kviz.", true);
    $("qList").scrollIntoView({behavior: "smooth", block: "start"});
  }catch(ex){ msg(m, human(ex)); }
});
const n = s => String(s || "").trim();
const f2 = s => s.charAt(0).toLowerCase() + s.slice(1);
drawTplChips();

function clean(){
  const out = [];
  for(let i = 0; i < Q.length; i++){
    const q = Q[i], t = typeOf(q), n = "Pitanje " + (i+1) + ": ";
    const question = String(q.question || "").trim();
    if(question.length < 3) throw new Error(n + "upiši tekst pitanja.");
    const o = {question};
    if(t !== "abc") o.type = t;
    const ex = String(q.explanation || "").trim(); if(ex) o.explanation = ex;
    if(t === "abc"){
      const filled = q.answers.map((a, k) => ({a: String(a).trim(), k})).filter(x => x.a);
      if(filled.length < 2) throw new Error(n + "upiši barem 2 odgovora.");
      const ci = filled.findIndex(x => x.k === q.correct);
      if(ci < 0) throw new Error(n + "točan odgovor ne smije biti prazan.");
      o.answers = filled.map(x => x.a); o.correct = ci;
    } else if(t === "istina"){ o.correct = !!q.correct; }
    else if(t === "upis"){
      if(!q.answers.length) throw new Error(n + "upiši točan odgovor.");
      o.answers = q.answers.slice(0, 10);
    } else { const copy = JSON.parse(JSON.stringify(q)); delete copy.explanation; Object.assign(o, copy, {question}); }
    out.push(o);
  }
  return out;
}
$("saveBtn").addEventListener("click", async () => {
  const m = $("saveMsg"), title = $("fTitle").value.trim().replace(/\s+/g, " ");
  const max = Math.round(+$("fMax").value);
  try{
    if(title.length < 3) throw new Error("Upiši naziv kviza (najmanje 3 znaka).");
    if(/[<>]/.test(title)) throw new Error("Naziv ne smije sadržavati < i >.");
    if(!(max >= 2 && max <= 50)) throw new Error("Broj igrača mora biti između 2 i 50.");
    if(!Q.length) throw new Error("Dodaj barem jedno pitanje.");
    const questions = clean();
    msg(m, "Spremam…", true);
    const body = JSON.stringify({title, questions, max_players: max});
    const r = current
      ? await call("/rest/v1/events?id=eq." + current.id + "&select=id,code,title,questions,max_players,expires_at", {method: "PATCH", headers: {Prefer: "return=representation"}, body}, true)
      : await call("/rest/v1/events?select=id,code,title,questions,max_players,expires_at", {method: "POST", headers: {Prefer: "return=representation"}, body}, true);
    if(!r || !r[0]) throw new Error("Spremanje nije uspjelo.");
    openShare(r[0]);
  }catch(ex){ msg(m, human(ex)); }
});
$("editBack").addEventListener("click", openList);

// ---------- link i QR ----------
function openShare(ev){
  current = ev;
  const link = linkFor(ev.code);
  $("shTitle").textContent = ev.title;
  $("shCode").textContent = "Kod: " + ev.code;
  $("shLink").value = link; $("tryLink").href = link;
  $("copyMsg").className = "hidden";
  try{ $("qrBox").replaceChildren(window.KvizonaQR.svg(link)); }catch{ $("qrBox").replaceChildren(el("p","sub","QR kod nije moguće napraviti, koristi link.")); }
  view("share");
}
$("copyBtn").addEventListener("click", async () => {
  try{ await navigator.clipboard.writeText($("shLink").value); msg($("copyMsg"), "Link je kopiran!", true); }
  catch{ $("shLink").select(); msg($("copyMsg"), "Označio sam link, kopiraj ga ručno.", true); }
});
$("toBoard").addEventListener("click", () => openBoard(current));
$("shareBack").addEventListener("click", openList);

// ---------- ljestvica uživo ----------
async function loadBoard(ev){
  const ol = $("bList");
  try{
    const rows = await call("/rest/v1/event_results?select=id,name,score,correct,total&event_id=eq." + ev.id + "&order=score.desc,created_at.asc", {}, true);
    $("bInfo").textContent = rows.length + "/" + ev.max_players + " igrača · kod " + ev.code;
    ol.replaceChildren();
    if(!rows.length){ ol.append(el("li","empty","Čekamo prve igrače…")); return; }
    rows.forEach((r, i) => {
      const li = el("li");
      const x = btn("mini danger","✕", async () => {
        if(!x.dataset.sure){ x.dataset.sure = "1"; x.textContent = "Ukloni?"; return; }
        try{ await call("/rest/v1/event_results?id=eq." + r.id, {method: "DELETE"}, true); loadBoard(ev); }catch{}
      });
      li.append(el("span","lbr", ["🥇","🥈","🥉"][i] || (i+1) + "."), el("span","lbn", r.name), el("span","lbs", r.score + " b · " + r.correct + "/" + r.total), x);
      ol.append(li);
    });
  }catch(ex){ $("bInfo").textContent = human(ex); }
}
function openBoard(ev){
  current = ev;
  $("bTitle").textContent = "🏆 " + ev.title;
  $("bList").replaceChildren(); view("board");
  loadBoard(ev); boardTimer = setInterval(() => { if(!document.hidden) loadBoard(ev); }, 10000);
}
$("fsBtn").addEventListener("click", () => {
  const c = $("ev");
  if(document.fullscreenElement) document.exitFullscreen(); else if(c.requestFullscreen) c.requestFullscreen().catch(() => {});
});
$("boardBack").addEventListener("click", openList);

// ---------- start ----------
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(API)){ view("login"); msg($("loginMsg"), "Baza nije povezana (config.js)."); }
else if(S) openList(); else view("login");
})();
