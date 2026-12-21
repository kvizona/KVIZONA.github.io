"use strict";
(() => {
const CFG = window.KVIZONA || {};
const API = String(CFG.url || "").replace(/\/$/, "");
const ALL = Object.assign({}, window.KVIZONA_CATS, window.KVIZONA_SCHOOL, window.KVIZONA_FAN, window.KVIZONA_THEME, window.KVIZONA_LOCAL);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STATUSES = ["approved","draft","rejected"];
const REASONS = {netocno:"Netočan odgovor", nejasno:"Nejasno pitanje", pravopis:"Pravopisna greška", drugo:"Nešto drugo"};
const TYPES = {abc:"A/B/C", upis:"Upisivanje", istina:"Točno ili netočno", uljez:"Uljez", tragovi:"Pet tragova",
  slike:"🖼️ Slikovno", prebroji:"🔢 Prebroji", sat:"🕒 Sat", redom:"👆 Poredaj", spoji:"🔗 Spoji parove", zastava:"🏳️ Zastava", karta:"📍 Karta", asocijacija:"🧠 Asocijacija", procjena:"🎯 Procjena", veza:"🔗 Što povezuje", vise:"⚖️ Više ili manje"};
const RICH = ["slike","prebroji","sat","redom","spoji","zastava","karta","asocijacija","procjena","veza","vise"];
const $ = id => document.getElementById(id);
let token = null, editingId = null;

const el = (tag, cls, text) => { const e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; };
const msg = (node, text, ok) => { node.textContent = text; node.className = ok ? "okmsg" : "err"; };
const qkey = q => {
  const base = q.question + "|" + (q.clues || q.answers || (q.type === "redom" ? q.items : (q.pairs || []).flat())).join("|");
  const x = q.show || (q.type === "prebroji" ? JSON.stringify(q.items) : q.type === "sat" ? q.h + ":" + q.m : q.type === "asocijacija" ? JSON.stringify(q.cols) : q.type === "procjena" ? String(q.answer) : "");
  return (x ? base + "|" + x : base).trim().toLowerCase();
};

if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(API) || String(CFG.anonKey || "").length < 20){
  $("noCfg").classList.remove("hidden"); $("login").classList.add("hidden");
}

async function api(path, opts){
  opts = opts || {};
  const headers = Object.assign({apikey: CFG.anonKey, "Content-Type": "application/json"}, opts.headers || {});
  if(token) headers.Authorization = "Bearer " + token;
  const res = await fetch(API + path, Object.assign({}, opts, {headers, referrerPolicy: "no-referrer", cache: "no-store"}));
  if(res.status === 401 && token){ logout("Prijava je istekla. Prijavi se ponovno."); throw new Error("401"); }
  const text = await res.text();
  if(!res.ok){ let m = text; try{ const j = JSON.parse(text); m = j.message || j.msg || j.error_description || j.error || text; }catch{} throw new Error(m || ("HTTP " + res.status)); }
  return text ? JSON.parse(text) : null;
}
const quiet = ex => ex.message !== "401";

// ---------- prijava ----------
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("loginErr"); err.classList.add("hidden");
  try{
    token = null;
    const r = await api("/auth/v1/token?grant_type=password", {method: "POST", body: JSON.stringify({email: $("email").value.trim(), password: $("pass").value})});
    token = r.access_token; $("pass").value = "";
    const me = await api("/rest/v1/admins?select=user_id");
    if(!Array.isArray(me) || !me.length){ token = null; throw new Error("Ovaj račun nema administratorska prava. Pokreni 2-admin.sql sa svojom e-adresom."); }
    $("login").classList.add("hidden"); $("panel").classList.remove("hidden");
    loadReports();
  }catch(ex){
    token = null; err.classList.remove("hidden");
    err.textContent = /invalid/i.test(ex.message) ? "Pogrešan e-mail ili lozinka." : ex.message;
  }
});
function logout(why){
  token = null; editingId = null;
  $("panel").classList.add("hidden"); $("login").classList.remove("hidden");
  if(why){ $("loginErr").textContent = why; $("loginErr").classList.remove("hidden"); }
}
$("logout").addEventListener("click", () => logout());

// ---------- kartice ----------
function tab(name){
  [...$("tabs").children].forEach(b => b.classList.toggle("on", b.dataset.t === name));
  ["prijave","pitanja","novo","uvoz","sumnjivo","greske","sigurnost","skoro"].forEach(t => $("t-" + t).classList.toggle("hidden", t !== name));
  window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b) return;
  if(b.dataset.t === "novo" && !editingId) resetForm();
  tab(b.dataset.t);
  if(b.dataset.t === "prijave") loadReports();
  if(b.dataset.t === "greske") loadErrors();
  if(b.dataset.t === "sumnjivo") loadSus();
  if(b.dataset.t === "sigurnost") loadSec();
  if(b.dataset.t === "skoro") loadNear();
});

// ---------- sigurnosna kopija svih pitanja (preuzimanje JSON datoteke) ----------
$("qExport").addEventListener("click", async () => {
  const info = $("qExportInfo"), btn = $("qExport"); btn.disabled = true;
  try{
    const all = [];
    for(let from = 0; ; from += 1000){
      info.textContent = "Preuzimam… " + all.length;
      const rows = await api("/rest/v1/questions?select=id,category,status,data,source,created_at,updated_at&order=id", {headers: {Range: from + "-" + (from + 999)}});
      all.push(...rows);
      if(rows.length < 1000) break;
    }
    const day = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify({izvoz: day, broj: all.length, pitanja: all}, null, 1)], {type: "application/json"});
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kvizona-pitanja-" + day + ".json";
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    info.textContent = "✓ Preuzeto " + all.length + " pitanja. Spremi datoteku na sigurno mjesto (npr. Google Drive).";
  }catch(ex){ if(quiet(ex)) info.textContent = "Nije uspjelo: " + ex.message; }
  btn.disabled = false;
});

// ---------- sumnjivo brzi savršeni rezultati ----------
async function loadSus(){
  const list = $("susList"); list.replaceChildren(); $("susInfo").textContent = "Učitavam…";
  try{
    const rows = await api("/rest/v1/rpc/suspicious_plays", {method: "POST", body: "{}"});
    $("susInfo").textContent = rows.length ? rows.length + " sumnjivih igara" : "Nema sumnjivih igara. 👍";
    const nm = {turnir: "🏆 Turnir", dnevni: "📅 Dnevni", event: "🎉 Događaj"};
    rows.forEach(r => {
      const it = el("div", "item");
      it.append(el("small", null, new Date(r.started_at).toLocaleString("hr-HR") + " · " + (nm[r.mode] || r.mode) + " · " + r.ref));
      it.append(el("p", "qtitle", (r.nickname || "?") + " — " + r.correct + "/" + r.n + " točno, " + r.score + " bodova, prosječno " + r.avg_s + " s po pitanju"));
      list.append(it);
    });
  }catch(ex){ if(quiet(ex)) $("susInfo").textContent = "Ne može se učitati: " + ex.message + " (je li pokrenut SQL 26?)"; }
}

// ---------- sigurnosni zapisi sa servera (SQL 48) ----------
const SEC_N = {ulaz_neuspjeh: "🔑 Pogrešan kod sobe", ulaz_ograniceno: "⛔ Previše pokušaja ulaska", blef_izbacen: "🎭 Izbačen igrač (Blef)",
  tudi_izvjestaj: "📊 Tuđi izvještaj nastavnika", racun_obrisan: "🗑️ Obrisan račun"};
async function loadSec(){
  const list = $("secList"), sum = $("secSum"); list.replaceChildren(); sum.replaceChildren(); $("secInfo").textContent = "Učitavam…";
  try{
    const rows = await api("/rest/v1/security_events?select=*&order=at.desc&limit=300");
    $("secInfo").textContent = rows.length ? "Zadnjih " + rows.length + " zapisa (najviše 300)." : "Nema sigurnosnih zapisa. 👍";
    const day = Date.now() - 864e5, cnt = {};
    rows.filter(r => new Date(r.at) > day).forEach(r => { cnt[r.kind] = (cnt[r.kind] || 0) + 1; });
    Object.entries(cnt).forEach(([k, n]) => sum.append(el("p", "qtitle", (SEC_N[k] || k) + ": " + n + " u zadnja 24 sata")));
    rows.forEach(r => {
      const it = el("div", "item");
      it.append(el("small", null, new Date(r.at).toLocaleString("hr-HR") + (r.user_id ? " · prijavljeni igrač " + String(r.user_id).slice(0, 8) : " · neprijavljen")));
      it.append(el("p", "qtitle", (SEC_N[r.kind] || r.kind) + (r.ref ? " · " + r.ref : "") + (r.detail ? " · " + r.detail : "")));
      list.append(it);
    });
  }catch(ex){ if(quiet(ex)) $("secInfo").textContent = "Zapisi se ne mogu učitati: " + ex.message + " (je li pokrenut SQL 48?)"; }
}

// ---------- upisi „skoro točno” (SQL 65) ----------
async function loadNear(){
  const list = $("nearList"); list.replaceChildren(); $("nearInfo").textContent = "Učitavam…";
  try{
    const rows = await api("/rest/v1/near_misses?select=*&order=at.desc&limit=300");
    $("nearInfo").textContent = rows.length ? "Zadnjih " + rows.length + " zapisa (najviše 300)." : "Nema zapisa. 👍";
    rows.forEach(r => {
      const it = el("div", "item");
      it.append(el("small", null, new Date(r.at).toLocaleString("hr-HR") + (r.category ? " · " + catName(r.category) : "")));
      it.append(el("p", "qtitle", r.question || "?"));
      it.append(el("p", "rvsmall", "Upis: „" + r.upis + "” · Točno: „" + (r.answer || "?") + "”"));
      const row = el("div", "row mt10"), del = el("button", "danger", "Obriši"); del.type = "button";
      del.addEventListener("click", async () => { try{ await api("/rest/v1/near_misses?id=eq." + r.id, {method: "DELETE", headers: {Prefer: "return=minimal"}}); loadNear(); }catch(ex){ quiet(ex); } });
      row.append(del); it.append(row); list.append(it);
    });
  }catch(ex){ if(quiet(ex)) $("nearInfo").textContent = "Zapisi se ne mogu učitati: " + ex.message + " (je li pokrenut SQL 65?)"; }
}

// ---------- greške u aplikaciji (vlastita dojava grešaka) ----------
async function loadErrors(){
  const list = $("errList"); list.replaceChildren(); $("errInfo").textContent = "Učitavam…";
  try{
    const rows = await api("/rest/v1/client_errors?select=*&order=last_at.desc&limit=200");
    const total = rows.reduce((n, r) => n + r.count, 0);
    $("errCount").textContent = rows.length ? "(" + rows.length + ")" : "";
    $("errInfo").textContent = rows.length ? rows.length + " različitih grešaka, ukupno " + total + " puta" : "Nema zabilježenih grešaka. 🎉";
    $("errClear").classList.toggle("hidden", !rows.length);
    rows.forEach(r => {
      const it = el("div", "item");
      it.append(el("small", null, new Date(r.last_at).toLocaleString("hr-HR") + " · " + r.count + "× · ekran: " + (r.screen || "?") + " · " + (r.ver || "?")));
      it.append(el("p", "qtitle", "🐞 " + r.msg));
      it.append(el("p", "rvsmall", (r.src ? "Mjesto: " + r.src + " · " : "") + (r.ua || "")));
      const row = el("div", "row mt10"), del = el("button", "danger", "Obriši"); del.type = "button";
      del.addEventListener("click", async () => { try{ await api("/rest/v1/client_errors?id=eq." + r.id, {method: "DELETE", headers: {Prefer: "return=minimal"}}); loadErrors(); }catch(ex){ quiet(ex); } });
      row.append(del); it.append(row); list.append(it);
    });
  }catch(ex){ if(quiet(ex)) $("errInfo").textContent = "Greške se ne mogu učitati: " + ex.message + " (je li pokrenut SQL 25?)"; }
}
$("errClear").addEventListener("click", async () => {
  const b = $("errClear");
  if(!b.dataset.sure){ b.dataset.sure = "1"; b.textContent = "Sigurno obrisati sve?"; return; }
  b.dataset.sure = ""; b.textContent = "Obriši sve zapise";
  try{ await api("/rest/v1/client_errors?id=gt.0", {method: "DELETE", headers: {Prefer: "return=minimal"}}); loadErrors(); }catch(ex){ quiet(ex); }
});

// ---------- kategorije u izbornicima ----------
Object.keys(ALL).forEach(k => {
  $("fCat").append(new Option(ALL[k].i + " " + ALL[k].n, k));
  $("qCat").append(new Option(ALL[k].i + " " + ALL[k].n, k));
});
const catName = k => ALL[k] ? ALL[k].i + " " + ALL[k].n : k;

// ---------- sažetak pitanja ----------
function summary(d){
  const box = el("div");
  if(d.label) box.append(el("small", null, d.label));
  if(d.type === "tragovi"){ const ol = el("ol"); (d.clues || []).forEach(c => ol.append(el("li", null, c))); box.append(ol); }
  if(d.type === "istina"){ box.append(el("p", "rvsmall", "Odgovor: " + (d.correct ? "Točno" : "Netočno"))); }
  else if(d.type === "redom"){ box.append(el("p", "rvsmall", "Redoslijed: " + (d.items || []).join(" → "))); }
  else if(d.type === "spoji"){ box.append(el("p", "rvsmall", "Parovi: " + (d.pairs || []).map(p => p.join(" = ")).join(", "))); }
  else if(d.type === "procjena"){ box.append(el("p", "rvsmall", "Točno: " + d.answer + " " + (d.unit || "") + " (raspon " + d.min + "–" + d.max + ")")); }
  else if(d.type === "veza"){ box.append(el("p", "rvsmall", "Riječi: " + (d.clues || []).join(", ") + " → " + (d.answers || []).join(", "))); }
  else if(d.type === "asocijacija"){ (d.cols || []).forEach((c, i) => box.append(el("p", "rvsmall", "ABCD"[i] + ": " + (c.clues || []).join(" · ") + " → " + (c.answers || [])[0]))); box.append(el("p", "rvsmall", "Konačno: " + (d.answers || []).join(", "))); }
  else if(d.type === "upis" || d.type === "tragovi"){ box.append(el("p", "rvsmall", "Prihvaća se: " + (d.answers || []).join(", "))); }
  else { const ol = el("ol"); ol.type = "A"; (d.answers || []).forEach((a,i) => ol.append(el("li", i === d.correct ? "right" : "", a))); box.append(ol); }
  if(d.show) box.append(el("p", "rvsmall", "Prikaz: " + d.show + (d.sjena ? " (sjena)" : "")));
  if(d.items && d.type === "prebroji") box.append(el("p", "rvsmall", "Sličice: " + d.items.map(x => x[0] + "×" + x[1]).join(", ")));
  if(d.type === "sat") box.append(el("p", "rvsmall", "Sat pokazuje: " + d.h + ":" + String(d.m).padStart(2, "0")));
  if(d.explanation) box.append(el("p", "rvsmall", "ℹ️ " + d.explanation));
  return box;
}

// ---------- prijave ----------
async function loadReports(){
  const list = $("repList"); list.replaceChildren(); $("repInfo").textContent = "Učitavam…";
  try{
    const solved = $("showSolved").checked;
    const rows = await api("/rest/v1/reports?select=*&order=created_at.desc&limit=300" + (solved ? "" : "&status=eq.novo"));
    const open = rows.filter(r => r.status === "novo").length;
    $("repCount").textContent = open ? "(" + open + ")" : "";
    $("repInfo").textContent = rows.length ? rows.length + " prijava" : "Nema novih prijava. 🎉";
    rows.forEach(r => list.append(reportItem(r)));
  }catch(ex){ if(quiet(ex)) $("repInfo").textContent = "Prijave se ne mogu učitati: " + ex.message; }
}
$("showSolved").addEventListener("change", loadReports);
function reportItem(r){
  const it = el("div", "item" + (r.status === "rijeseno" ? " faded" : ""));
  it.append(el("small", null, catName(r.category) + " · " + new Date(r.created_at).toLocaleString("hr-HR") + (r.status === "rijeseno" ? " · ✅ riješeno" : "")));
  it.append(el("p", "qtitle", "⚠️ " + (REASONS[r.reason] || r.reason) + (r.comment ? ": „" + r.comment + "“" : "")));
  it.append(el("p", "rvq", r.question));
  if(r.snapshot && typeof r.snapshot === "object") it.append(summary(r.snapshot));
  const row = el("div", "row mt10");
  const btn = (t, cls, fn) => { const b = el("button", cls || "", t); b.type = "button"; b.addEventListener("click", () => fn(b)); row.append(b); };
  if(r.snapshot) btn("✎ Uredi pitanje", "good", () => openFromReport(r));
  if(r.status === "novo") btn("✓ Riješeno", "", () => setReport(r.id, "rijeseno"));
  btn("Obriši", "danger", b => { if(b.dataset.sure) delReport(r.id); else { b.dataset.sure = "1"; b.textContent = "Sigurno obrisati?"; } });
  it.append(row);
  return it;
}
async function setReport(id, status){
  if(!UUID.test(id)) return;
  try{ await api("/rest/v1/reports?id=eq." + id, {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({status})}); loadReports(); }
  catch(ex){ if(quiet(ex)) $("repInfo").textContent = "Promjena nije uspjela: " + ex.message; }
}
async function delReport(id){
  if(!UUID.test(id)) return;
  try{ await api("/rest/v1/reports?id=eq." + id, {method: "DELETE", headers: {Prefer: "return=minimal"}}); loadReports(); }
  catch(ex){ if(quiet(ex)) $("repInfo").textContent = "Brisanje nije uspjelo: " + ex.message; }
}
async function openFromReport(r){
  try{
    const rows = await api("/rest/v1/questions?select=*&category=eq." + encodeURIComponent(r.category) + "&data->>question=eq." + encodeURIComponent(r.snapshot.question) + "&limit=20");
    const want = qkey(r.snapshot);
    const hit = rows.find(q => qkey(q.data) === want) || rows[0];
    if(!hit){ $("repInfo").textContent = "Pitanje više nije u bazi (možda je već promijenjeno ili obrisano)."; return; }
    fillForm(hit); tab("novo");
  }catch(ex){ if(quiet(ex)) $("repInfo").textContent = "Pitanje se ne može otvoriti: " + ex.message; }
}

// ---------- pretraga pitanja ----------
async function searchQ(){
  const list = $("qList"); list.replaceChildren(); $("qInfo").textContent = "Tražim…";
  let path = "/rest/v1/questions?select=*&order=updated_at.desc&limit=50";
  const term = $("qSearch").value.trim().replace(/[*,()]/g, " ");
  if(term) path += "&data->>question=ilike." + encodeURIComponent("*" + term + "*");
  if(ALL[$("qCat").value]) path += "&category=eq." + $("qCat").value;
  if(STATUSES.includes($("qStatus").value)) path += "&status=eq." + $("qStatus").value;
  try{
    const rows = await api(path);
    $("qInfo").textContent = rows.length ? "Prikazano " + rows.length + (rows.length === 50 ? " (najnovijih 50 – suzi pretragu)" : "") : "Nema rezultata.";
    rows.forEach(q => list.append(qItem(q)));
  }catch(ex){ if(quiet(ex)) $("qInfo").textContent = "Pretraga nije uspjela: " + ex.message; }
}
$("qGo").addEventListener("click", searchQ);
$("qSearch").addEventListener("keydown", e => { if(e.key === "Enter") searchQ(); });
function qItem(q){
  const d = q.data || {};
  const it = el("div", "item" + (q.status !== "approved" ? " faded" : ""));
  it.append(el("small", null, catName(q.category) + " · " + (TYPES[d.type || "abc"] || d.type) + " · " + ({approved:"odobreno", draft:"nacrt", rejected:"odbijeno"}[q.status] || q.status)));
  it.append(el("p", "qtitle", d.question || "(bez teksta)"));
  it.append(summary(d));
  const row = el("div", "row mt10");
  const btn = (t, cls, fn) => { const b = el("button", cls || "", t); b.type = "button"; b.addEventListener("click", () => fn(b)); row.append(b); };
  btn("✎ Uredi", "good", () => { fillForm(q); tab("novo"); });
  btn("Obriši", "danger", async b => {
    if(!b.dataset.sure){ b.dataset.sure = "1"; b.textContent = "Sigurno obrisati?"; return; }
    if(!UUID.test(q.id)) return;
    try{ await api("/rest/v1/questions?id=eq." + q.id, {method: "DELETE", headers: {Prefer: "return=minimal"}}); it.remove(); }
    catch(ex){ if(quiet(ex)) $("qInfo").textContent = "Brisanje nije uspjelo: " + ex.message; }
  });
  it.append(row);
  return it;
}

// ---------- obrazac za pitanje ----------
function check(q, cat){
  if(!ALL[cat]) return "nepoznata kategorija";
  if(typeof q.question !== "string" || q.question.trim().length < 3 || q.question.length > 400) return "pitanje mora imati 3–400 znakova";
  const strs = (a, min, max) => Array.isArray(a) && a.length >= min && a.length <= max && a.every(x => typeof x === "string" && x.trim() && x.length <= 200);
  switch(q.type){
    case "upis": return strs(q.answers, 1, 10) ? null : "upiši 1–10 prihvatljivih odgovora, svaki u svom retku";
    case "istina": return typeof q.correct === "boolean" ? null : "odaberi je li tvrdnja točna ili netočna";
    case "uljez":
      if(!strs(q.answers, 4, 4)) return "uljez treba točno 4 pojma, svaki u svom retku";
      if(new Set(q.answers.map(a => a.trim().toLowerCase())).size !== 4) return "pojmovi se ponavljaju";
      return Number.isInteger(q.correct) && q.correct >= 0 && q.correct <= 3 ? null : "redni broj uljeza mora biti 1–4";
    case "tragovi":
      if(!strs(q.clues, 3, 6)) return "upiši 3–6 tragova, svaki u svom retku";
      return strs(q.answers, 1, 10) ? null : "upiši 1–10 prihvatljivih odgovora, svaki u svom retku";
    case undefined:
      if(!strs(q.answers, 3, 4)) return "trebaju 3 ili 4 odgovora, svaki u svom retku";
      if(new Set(q.answers.map(a => a.trim().toLowerCase())).size !== q.answers.length) return "odgovori se ponavljaju";
      return Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.answers.length ? null : "redni broj točnog odgovora mora biti 1–" + q.answers.length;
    case "slike": case "prebroji": case "sat": case "zastava": case "karta":
      if(!strs(q.answers, 2, 4)) return "trebaju 2–4 ponuđena odgovora (answers)";
      if(!(Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.answers.length)) return "correct mora biti redni broj od 0";
      if(q.type === "zastava" && !(q.img && /^[a-z]{2}$/.test(q.img)) && !(q.flag && Array.isArray(q.flag.stripes) && q.flag.stripes.length >= 1 && q.flag.stripes.length <= 5 && q.flag.stripes.every(c => /^#[0-9a-f]{3,6}$/i.test(c)))) return "flag treba stripes, npr. {\"stripes\":[\"#f00\",\"#fff\"],\"dir\":\"h\"}";
      if(q.type === "karta" && !(Array.isArray(q.mark) && q.mark.length === 2 && q.mark.every(Number.isFinite))) return "mark treba [geografska širina, dužina], npr. [45.81, 15.98]";
      if(q.type === "sat" && !(Number.isInteger(q.h) && q.h >= 1 && q.h <= 12 && Number.isInteger(q.m) && q.m >= 0 && q.m < 60)) return "sat treba h (1–12) i m (0–59)";
      if(q.type === "prebroji" && !(Array.isArray(q.items) && q.items.length >= 1 && q.items.length <= 4 && q.items.every(x => Array.isArray(x) && typeof x[0] === "string" && Number.isInteger(x[1]) && x[1] >= 1 && x[1] <= 15))) return "items mora biti npr. [[\"🍎\",5],[\"🍐\",3]]";
      return null;
    case "procjena":
      if(![q.min, q.max, q.answer].every(Number.isFinite) || q.min >= q.max) return "procjena treba brojeve min, max i answer (min < max)";
      if(q.answer < q.min || q.answer > q.max) return "answer mora biti između min i max";
      return q.step === undefined || q.step > 0 ? null : "step mora biti pozitivan broj";
    case "veza": return strs(q.clues, 3, 3) && strs(q.answers, 1, 10) ? null : "veza treba točno 3 riječi (clues) i 1–10 prihvatljivih odgovora (answers)";
    case "vise":
      if(!strs(q.answers, 2, 2)) return "više ili manje treba točno 2 ponuđena odgovora";
      if(q.vals !== undefined && !strs(q.vals, 2, 2)) return "vals treba 2 vrijednosti";
      return q.correct === 0 || q.correct === 1 ? null : "correct mora biti 0 ili 1";
    case "asocijacija":
      if(!strs(q.answers, 1, 10)) return "answers treba 1–10 oblika konačnog rješenja";
      return Array.isArray(q.cols) && q.cols.length === 4 && q.cols.every(c => c && strs(c.clues, 4, 4) && strs(c.answers, 1, 10)) ? null : "cols treba 4 stupca, svaki s 4 traga (clues) i rješenjima (answers)";
    case "redom": return strs(q.items, 3, 5) ? null : "items treba 3–5 stavki u točnom redoslijedu";
    case "spoji": return Array.isArray(q.pairs) && q.pairs.length >= 2 && q.pairs.length <= 4 && q.pairs.every(p => strs(p, 2, 2)) ? null : "pairs treba 2–4 para, npr. [[\"🐶\",\"pas\"]]";
    default: return "nepoznata vrsta pitanja";
  }
}
function setType(){
  const t = $("fType").value;
  $("boxJson").classList.toggle("hidden", t !== "json");
  $("boxClues").classList.toggle("hidden", t !== "tragovi");
  $("boxAns").classList.toggle("hidden", t === "istina" || t === "json");
  $("boxCorrect").classList.toggle("hidden", !(t === "abc" || t === "uljez"));
  if(t === "json") $("boxTruth").classList.add("hidden");
  $("boxTruth").classList.toggle("hidden", t !== "istina");
  $("lQ").textContent = t === "istina" ? "Tvrdnja" : t === "tragovi" ? "Pitanje (npr. „Tko sam ja?“)" : t === "uljez" ? "Pitanje (npr. „Koji pojam ne pripada ostalima?“)" : "Pitanje";
  $("lAns").textContent = t === "abc" ? "Tri odgovora, svaki u svom retku" : t === "uljez" ? "Četiri pojma, svaki u svom retku" : "Prihvatljivi odgovori, svaki u svom retku (prvi se prikazuje kao točan)";
  $("lCorrect").textContent = t === "uljez" ? "Redni broj uljeza (1–4)" : "Redni broj točnog odgovora (1–3)";
  $("fCorrect").max = t === "uljez" ? 4 : 3;
}
$("fType").addEventListener("change", setType);
const lines = s => s.split("\n").map(x => x.trim()).filter(Boolean);
function readForm(){
  const t = $("fType").value;
  if(t === "json"){
    let d; try{ d = JSON.parse($("fJson").value); }catch{ d = {}; }
    if(!d || typeof d !== "object" || Array.isArray(d)) d = {};
    delete d.category; d.question = $("fQ").value.trim();
    delete d.explanation; delete d.label;
    if($("fE").value.trim()) d.explanation = $("fE").value.trim();
    if($("fLabel").value.trim()) d.label = $("fLabel").value.trim();
    return d;
  }
  const d = {question: $("fQ").value.trim()};
  if(t !== "abc") d.type = t;
  if(t === "istina") d.correct = $("fTruth").value === "true";
  else d.answers = lines($("fAns").value);
  if(t === "abc" || t === "uljez") d.correct = parseInt($("fCorrect").value, 10) - 1;
  if(t === "tragovi") d.clues = lines($("fClues").value);
  if($("fE").value.trim()) d.explanation = $("fE").value.trim();
  if($("fLabel").value.trim()) d.label = $("fLabel").value.trim();
  return d;
}
function resetForm(){
  editingId = null; $("edForm").reset(); $("fType").value = "abc"; setType();
  $("edTitle").textContent = "Novo pitanje"; $("edSave").textContent = "Spremi pitanje";
  $("edCancel").classList.add("hidden"); $("edMsg").className = "hidden";
}
function fillForm(q){
  const d = q.data || {};
  editingId = q.id;
  $("fCat").value = q.category; $("fStatus").value = q.status;
  const rich = RICH.includes(d.type);
  $("fType").value = rich ? "json" : d.type || "abc"; setType();
  if(rich){ const j = Object.assign({}, d); delete j.question; delete j.explanation; delete j.label; $("fJson").value = JSON.stringify(j, null, 1); }
  $("fQ").value = d.question || "";
  $("fAns").value = (d.answers || []).join("\n");
  $("fClues").value = (d.clues || []).join("\n");
  $("fCorrect").value = Number.isInteger(d.correct) ? d.correct + 1 : 1;
  $("fTruth").value = d.correct === true ? "true" : "false";
  $("fE").value = d.explanation || ""; $("fLabel").value = d.label || "";
  $("edTitle").textContent = "Uredi pitanje"; $("edSave").textContent = "Spremi izmjene";
  $("edCancel").classList.remove("hidden"); $("edMsg").className = "hidden";
}
$("edCancel").addEventListener("click", () => { resetForm(); tab("pitanja"); });
$("edForm").addEventListener("submit", async e => {
  e.preventDefault();
  const m = $("edMsg"), d = readForm(), cat = $("fCat").value, status = $("fStatus").value;
  const bad = check(d, cat); if(bad) return msg(m, "Greška: " + bad + ".");
  if(!STATUSES.includes(status)) return;
  try{
    if(editingId){
      if(!UUID.test(editingId)) throw new Error("neispravan ID");
      await api("/rest/v1/questions?id=eq." + editingId, {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({category: cat, status, data: d})});
      msg(m, "Izmjene su spremljene.", true);
    } else {
      await api("/rest/v1/questions", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({category: cat, status, data: d, source: "admin"})});
      const keep = cat; resetForm(); $("fCat").value = keep;
      msg($("edMsg"), status === "approved" ? "Spremljeno i odmah u igri." : "Spremljeno.", true);
    }
  }catch(ex){ if(quiet(ex)) msg(m, "Spremanje nije uspjelo: " + ex.message); }
});

// ---------- uvoz / izvoz ----------
let impData = null;
$("impFile").addEventListener("change", async () => {
  const m = $("impMsg"); impData = null; $("impBtn").disabled = true;
  const f = $("impFile").files[0]; if(!f) return;
  try{
    const arr = JSON.parse(await f.text());
    if(!Array.isArray(arr)) throw new Error("datoteka mora počinjati s [");
    const ok = [], errs = [];
    arr.forEach((q, i) => {
      const cat = q && q.category; const d = Object.assign({}, q); delete d.category;
      const b = check(d, cat); if(b) errs.push("#" + (i + 1) + ": " + b); else ok.push({category: cat, data: d});
    });
    impData = ok;
    msg(m, "Ispravnih pitanja: " + ok.length + (errs.length ? ". Preskočit će se neispravnih: " + errs.length + " (" + errs.slice(0, 3).join("; ") + ")" : "."), !errs.length);
    $("impBtn").disabled = !ok.length;
  }catch(ex){ msg(m, "Datoteka nije ispravna: " + ex.message); }
});
async function fetchAll(select, filter){
  const out = [];
  for(let from = 0; from < 100000; from += 1000){
    const page = await api("/rest/v1/questions?select=" + select + (filter || "") + "&order=id&offset=" + from + "&limit=1000");
    out.push(...page); if(page.length < 1000) break;
  }
  return out;
}
$("impBtn").addEventListener("click", async () => {
  const m = $("impMsg"); if(!impData) return;
  $("impBtn").disabled = true;
  try{
    msg(m, "Provjeravam što je već u bazi…", true);
    const have = new Set((await fetchAll("category,data")).map(r => r.category + "#" + qkey(r.data)));
    const todo = impData.filter(q => !have.has(q.category + "#" + qkey(q.data)));
    let done = 0;
    for(let i = 0; i < todo.length; i += 200){
      const batch = todo.slice(i, i + 200).map(q => ({category: q.category, status: "approved", data: q.data, source: "pitanja.json"}));
      await api("/rest/v1/questions", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify(batch)});
      done += batch.length; msg(m, "Uvezeno " + done + " / " + todo.length + "…", true);
    }
    msg(m, "Gotovo! Uvezeno novih pitanja: " + done + ". Već postojećih (preskočeno): " + (impData.length - todo.length) + ".", true);
  }catch(ex){ if(quiet(ex)) msg(m, "Uvoz je prekinut: " + ex.message); }
  $("impBtn").disabled = false;
});
$("expBtn").addEventListener("click", async () => {
  const m = $("expMsg");
  try{
    msg(m, "Preuzimam pitanja…", true);
    const rows = await fetchAll("category,data", "&status=eq.approved");
    const text = "[\n" + rows.map(r => "  " + JSON.stringify(Object.assign({category: r.category}, r.data))).join(",\n") + "\n]\n";
    const a = el("a"); a.href = URL.createObjectURL(new Blob([text], {type: "application/json"})); a.download = "pitanja.json";
    document.body.append(a); a.click(); a.remove();
    msg(m, "Preuzeto " + rows.length + " pitanja.", true);
  }catch(ex){ if(quiet(ex)) msg(m, "Izvoz nije uspio: " + ex.message); }
});

setType();
})();
