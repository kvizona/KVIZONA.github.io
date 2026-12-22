// Kvizona service worker: datoteke aplikacije otvaraju se odmah iz spremljene kopije.
// Nova verzija (nov naziv CACHE) preuzima se u pozadini, a aplikacija se osvježi kad je igrač na početnoj.
// VAŽNO: kod svake nove verzije promijeni broj u CACHE, inače se izmjene neće pojaviti.
const CACHE = "kvizona-v136";
const CORE = ["./","index.html","style.css","app.js", "js/kv-greske.js", "js/kv-ikone.js", "js/kv-prikaz.js", "js/kv-uvod.js", "js/kv-veceri.js", "js/kv-voditelj.js", "js/kv-kaladont.js", "js/kv-lanac-podaci.js", "js/kv-lanac.js", "js/kv-hrkarta-mjesta.js", "js/kv-hrkarta.js", "js/kv-dvoboj.js", "js/kv-blef.js", "js/kv-advent.js", "js/kv-rano.js", "bg/karta-hr.webp", "fonts/Fraunces.woff", "fonts/Inter.woff", "js/kv-osnova.js", "js/kv-podaci.js", "js/kv-crtezi.js", "js/kv-zvuk.js", "js/kv-slika.js", "js/kv-matura.js", "js/kv-osnovna.js", "js/kv-ljestvica.js", "js/kv-blagdani.js","scenes.js","categories.js","config.js","account.js","dogadjaj.html","dogadjaj.js","qr.js","privatnost.html","uvjeti.html","manifest.json","icon-192.png","icon-512.png","zastave.png","games.js","rijeci.js", "rijeci-popis.js", "turnir.js", "karta-data.js", "karta.js", "predlosci.js","og.jpg"];
const CORE_URLS = new Set(CORE.map(u => new URL(u, self.location).href));
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== "kvizona-data").map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const fromNet = req => fetch(req.mode === "navigate" ? req : new Request(req, {cache: "no-cache"})).then(res => {
  if(res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return res;
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if(req.method !== "GET" || url.origin !== self.location.origin) return;
  url.search = ""; url.hash = "";
  if(CORE_URLS.has(url.href)){
    // datoteke aplikacije: odmah iz spremljene kopije, a ako je nema, s interneta
    e.respondWith(caches.open(CACHE).then(c => c.match(url.href)).then(r => r || fromNet(req)).catch(() => caches.match("index.html")));
  }else{
    // ostalo (admin, dodavanje pitanja…): najprije internet, bez veze spremljena kopija
    e.respondWith(fromNet(req).catch(() => caches.match(req, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
  }
});
