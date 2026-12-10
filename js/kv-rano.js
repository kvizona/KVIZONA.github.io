"use strict";
// KVIZONA · rano preuzimanje pitanja: zahtjevi prema bazi kreću odmah nakon config.js, dok se ostale skripte još učitavaju.
// js/kv-podaci.js kasnije preuzme već započete zahtjeve (svaki odgovor koristi se samo jednom).
(() => {
  const CFG = window.KVIZONA || {}, API = String(CFG.url || "").replace(/\/$/, "");
  if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(API) || String(CFG.anonKey || "").length < 20 || location.search.indexOf("k=") >= 0) return;
  const go = (path, count) => fetch(API + path, {headers: Object.assign({apikey: CFG.anonKey}, count ? {Prefer: "count=exact"} : {}), referrerPolicy: "no-referrer", cache: "no-store"});
  const R = window.__kvRano = {pages: {}};
  R.meta = go("/rest/v1/questions?select=updated_at&status=eq.approved&order=updated_at.desc.nullslast&limit=1", true);
  let first = true;
  try{ first = !localStorage.getItem("kvizona_qmeta"); }catch(e){}
  if(!first) return;                                   // pitanja su već spremljena: dovoljno je provjeriti ima li promjena
  for(let f = 0; f < 8000; f += 1000)
    R.pages[f] = go("/rest/v1/questions?select=id,category,data,updated_at&status=eq.approved&order=id&offset=" + f + "&limit=1000", f === 0);
  Object.values(R.pages).concat(R.meta).forEach(p => p.catch(() => {}));
})();
