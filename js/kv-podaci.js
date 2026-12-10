"use strict";
// KVIZONA · pitanja: preuzimanje iz baze (sva ili samo promjene), spremljena kopija i pozivi serverskih funkcija.
(() => {
const CFG = window.KVIZONA || {};
const REMOTE = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(String(CFG.url||"").replace(/\/$/,"")) && String(CFG.anonKey||"").length > 20;
const API = REMOTE ? String(CFG.url).replace(/\/$/,"") : "";
// since = ISO vrijeme: preuzmi samo pitanja izmijenjena ili dodana nakon toga (inače sva).
async function loadRemote(since){
  const url = from => API + "/rest/v1/questions?select=id,category,data,updated_at&status=eq.approved" + (since ? "&updated_at=gt." + encodeURIComponent(since) : "") + "&order=id&offset=" + from + "&limit=1000";
  const get = async (from, count) => {
    const R = window.__kvRano, pre = !since && R && R.pages[from];
    if(pre) delete R.pages[from];                       // odgovor ranog zahtjeva (js/kv-rano.js) koristi se samo jednom
    const res = await ((pre && pre.catch(() => null).then(r => r && r.ok ? r : null)) || Promise.resolve(null))
      .then(r => r || fetch(url(from), {headers: Object.assign({apikey: CFG.anonKey}, count ? {Prefer: "count=exact"} : {}), referrerPolicy:"no-referrer", cache:"no-store"}));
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
  const R = window.__kvRano, pre = R && R.meta; if(R) R.meta = null;
  const res = await ((pre && pre.catch(() => null).then(r => r && r.ok ? r : null)) || Promise.resolve(null))
    .then(r => r || fetch(API + "/rest/v1/questions?select=updated_at&status=eq.approved&order=updated_at.desc.nullslast&limit=1",
      {headers: {apikey: CFG.anonKey, Prefer: "count=exact"}, referrerPolicy: "no-referrer", cache: "no-store"}));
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
window.KV = Object.assign(window.KV || {}, {loadRemote, mergeRows, DATA_CACHE, loadCached, META_KEY, remoteMeta, readMeta, writeMeta, saveCached, loadLocal, rpc});
})();
