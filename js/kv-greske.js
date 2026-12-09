"use strict";
// KVIZONA · vlastita dojava grešaka: kad nešto pukne, kratak zapis (bez osobnih podataka) ide u tvoj Supabase.
// Učitava se odmah nakon config.js, da uhvati i greške u ostalim datotekama.
(() => {
const CFG = window.KVIZONA || {};
const API = String(CFG.url || "").replace(/\/$/, "");
if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(API) || String(CFG.anonKey || "").length < 20) return;
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;   // ne šalji s računala na kojem se razvija
const MAX = 5, sent = new Set();
let ver = "";
try{ if(window.caches) caches.keys().then(k => { ver = (k.find(n => /^kvizona-v\d+/.test(n)) || "").replace("kvizona-", ""); }).catch(() => {}); }catch{}
// Na kojem je ekranu igrač (samo naziv ekrana, ništa drugo).
const screen = () => { const s = [...document.querySelectorAll("body > main > section, body > section")].find(x => !x.classList.contains("hidden")); return s ? s.id : ""; };
// Kratak opis preglednika, bez jedinstvenih oznaka uređaja.
const ua = () => { const u = navigator.userAgent;
  const b = (u.match(/(Edg|OPR|SamsungBrowser|Firefox|CriOS|Chrome|Version)\/(\d+)/) || []).slice(1).join(" ").replace("Version", "Safari");
  const o = /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iOS" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "";
  return (b + " · " + o).trim(); };
function send(msg, src){
  msg = String(msg || "").slice(0, 300); if(!msg) return;
  if(/ResizeObserver loop|Script error\.?$/i.test(msg)) return;        // poznati bezopasni šum preglednika
  const key = msg + "|" + src; if(sent.has(key) || sent.size >= MAX) return; sent.add(key);
  try{
    fetch(API + "/rest/v1/rpc/log_client_error", {method: "POST", keepalive: true, referrerPolicy: "no-referrer",
      headers: {apikey: CFG.anonKey, Authorization: "Bearer " + CFG.anonKey, "Content-Type": "application/json"},
      body: JSON.stringify({m: msg, s: String(src || "").slice(0, 200), sc: screen(), u: ua(), v: ver})}).catch(() => {});
  }catch{}
}
const fileOf = f => { try{ const u = new URL(f, location.href); return u.origin === location.origin ? u.pathname.replace(/^.*\//, "") : null; }catch{ return null; } };
window.addEventListener("error", e => {
  if(!e || !e.message) return;
  const f = e.filename ? fileOf(e.filename) : "";
  if(f === null) return;                                                   // greške dodataka preglednika i tuđih stranica preskačemo
  send(e.message, (f || "?") + ":" + (e.lineno || 0) + ":" + (e.colno || 0));
});
window.addEventListener("unhandledrejection", e => {
  const r = e && e.reason; if(!r) return;
  const m = r.message || String(r);
  if(/Failed to fetch|NetworkError|Load failed|AbortError|aborted/i.test(m)) return;   // prekid veze nije greška aplikacije
  const at = (String(r.stack || "").match(/\/([\w.-]+\.js):(\d+):(\d+)/) || []);
  send("Promise: " + m, at[1] ? at[1] + ":" + at[2] + ":" + at[3] : "");
});
})();
