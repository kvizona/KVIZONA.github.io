"use strict";
// KVIZONA · Način voditelja: nastavnik ili voditelj prikazuje pitanja na projektoru, ekipe odgovaraju bez mobitela.
// Sve radi na uređaju voditelja (bez servera i bez prijave). Rješenje se otkriva tek na klik voditelja.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if(cls) e.className = cls; if(txt != null) e.textContent = txt; return e; };
const shuffle = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEY = "kvizona_voditelj";
const read = () => { try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch{ return {}; } };
const save = v => { try{ localStorage.setItem(KEY, JSON.stringify(v)); }catch{} };
// vrste pitanja koje se dobro vide na projektoru (bez slika i dodirivanja)
const OK_TYPES = new Set(["abc", "istina", "uljez", "upis", "tragovi", "vise", "veza", "procjena", "spoji", "redom"]);
const TIME = {abc: 20, istina: 15, uljez: 25, upis: 30, tragovi: 60, vise: 20, veza: 40, procjena: 30, spoji: 60, redom: 45};
const HINT = {abc: "Odaberite točan odgovor", istina: "Točno ili netočno?", uljez: "Koji pojam ne pripada ostalima?", upis: "Napišite odgovor na papir",
  tragovi: "Pet tragova: tko prvi pogodi?", vise: "Koji ima najviše?", veza: "Što povezuje ove pojmove?", procjena: "Procijenite broj",
  spoji: "Spojite parove", redom: "Poredajte redom"};
const LET = "ABCDEFGH";
// desni stupac bez ijednog para u istom retku kao lijevi (lijevi je u izvornom redoslijedu)
const spojiRight = pairs => { const n = pairs.length, R = shuffle([...Array(n).keys()]);
  if(n > 1) for(let i = 0; i < n; i++) if(R[i] === i){ const j = (i + 1) % n; [R[i], R[j]] = [R[j], R[i]]; }
  return R.map(i => pairs[i][1]); };
const ALLC = Object.assign({}, window.KVIZONA_CATS, window.KVIZONA_FAN || {}, window.KVIZONA_THEME || {}, window.KVIZONA_LOCAL || {});
const PTS = 10;
// ključ za „već prikazano”: kod tragova i veza tekst pitanja nije dovoljan, pa se dodaje prvi trag
const vk = q => q.question + (q.clues ? "|" + q.clues[0] : "");
const SEEN = "kvizona_voditelj_vidjeno";
const readSeen = () => { try{ return new Set(JSON.parse(localStorage.getItem(SEEN)) || []); }catch{ return new Set(); } };
const saveSeen = seen => { try{ localStorage.setItem(SEEN, JSON.stringify([...seen].slice(-3000))); }catch{} };

let G = null, timer = null;   // G = {teams:[{n,s}], rounds:[{n,opis,bod,fin,qs}], r, i, open, got:Set, vecer, ver}
const pool = () => (window.KV && window.KV.app && window.KV.app.POOL) || {};
const usable = q => OK_TYPES.has(q.type || "abc");
function catsWithQs(){
  const P = pool(), out = [];
  const mixN = Object.keys(window.KVIZONA_CATS).reduce((n, k) => n + (P[k] || []).filter(usable).length, 0);
  out.push({k: "mix", t: "🎲 Miks iz svih kategorija", n: mixN});
  Object.keys(ALLC).forEach(k => { const n = (P[k] || []).filter(usable).length; if(n >= 10) out.push({k, t: ALLC[k].i + " " + ALLC[k].n, n}); });
  return out;
}

// ---------- priprema ----------
function teamRow(name, boxId = "vTeams", addId = "vAdd"){
  const row = el("div", "vteam"), inp = el("input"); inp.type = "text"; inp.maxLength = 20; inp.value = name; inp.setAttribute("aria-label", "Ime ekipe");
  const x = el("button", "ghost small", "✕"); x.type = "button"; x.setAttribute("aria-label", "Ukloni ekipu");
  x.addEventListener("click", () => { if($(boxId).children.length > 2){ row.remove(); drawAdd(boxId, addId); } });
  row.append(inp, x); return row;
}
function drawAdd(boxId = "vTeams", addId = "vAdd"){ $(addId).classList.toggle("hidden", $(boxId).children.length >= 8); }
function readTeams(boxId){
  const names = [...$(boxId).querySelectorAll("input")].map(i => i.value.trim().replace(/\s+/g, " ")).filter(Boolean);
  if(names.length < 2) return "Upiši barem dvije ekipe.";
  if(new Set(names.map(n => n.toLowerCase())).size !== names.length) return "Svaka ekipa mora imati drugačije ime.";
  return names;
}
function setup(){
  stop(); G = null;
  const s = read(), box = $("vTeams"); box.replaceChildren();
  (s.teams && s.teams.length >= 2 ? s.teams : ["Ekipa 1", "Ekipa 2", "Ekipa 3"]).slice(0, 8).forEach(n => box.append(teamRow(n)));
  drawAdd();
  const sel = $("vCat"); sel.replaceChildren();
  catsWithQs().forEach(c => { const o = el("option", null, c.t); o.value = c.k; sel.append(o); });
  if(s.cat && [...sel.options].some(o => o.value === s.cat)) sel.value = s.cat;
  $("vNum").value = String(s.num || 15);
  $("vMsg").textContent = "";
  part("vSet"); document.documentElement.classList.remove("vodon");
  window.KV.app.show("voditelj");
}
function begin(){
  const names = readTeams("vTeams");
  if(typeof names === "string"){ $("vMsg").textContent = names; return; }
  const cat = $("vCat").value, num = +$("vNum").value || 15, P = pool();
  const set = (cat === "mix" ? Object.keys(window.KVIZONA_CATS).flatMap(k => P[k] || []) : P[cat] || []).filter(usable);
  if(set.length < 5){ $("vMsg").textContent = "U ovoj kategoriji nema dovoljno pitanja."; return; }
  save(Object.assign(read(), {teams: names, cat, num}));
  // isto pitanje ne ponavlja se dok se ne odigraju sva iz kategorije (pamti se na ovom uređaju)
  const seen = readSeen();
  let fresh = set.filter(q => !seen.has(vk(q)));
  if(fresh.length < num){ seen.clear(); fresh = set; }
  const qs = shuffle(fresh).slice(0, num);
  qs.forEach(q => seen.add(vk(q)));
  saveSeen(seen);
  G = {teams: names.map(n => ({n, s: 0})), rounds: [{n: null, bod: PTS, qs}], r: 0, i: 0, cat};
  document.documentElement.classList.add("vodon");
  part("vPlay"); question();
}

// ---------- kvizaške večeri ----------
const VEC = () => window.KV.veceri || [];
// božićna sezona (npr. 1. 12. – 6. 1., preko Nove godine): tada je zadana božićna verzija
const inSeason = () => { const z = window.KV.veceriSezona; if(!z) return false;
  const d = new Date(), x = (d.getMonth() + 1) * 100 + d.getDate(), a = z.od[0] * 100 + z.od[1], b = z.do[0] * 100 + z.do[1];
  return a <= b ? x >= a && x <= b : x >= a || x <= b; };
const ordered = () => VEC();
// runde večeri za odabranu verziju i uzrast ("@" = kategorija uzrasta, subj po uzrastu)
const rundeOf = (v, boz, uz) => ((boz && v.bozic) || v.runde).map(rd => Object.assign({}, rd, {
  kat: rd.kat.map(k => k === "@" ? uz : k),
  subj: rd.subj ? (Array.isArray(rd.subj) ? rd.subj : rd.subj[uz] || null) : null,
  dop: rd.dop && rd.dop[uz] ? rd.dop[uz] : []}));
const brP = n => n + (n % 10 === 1 && n % 100 !== 11 ? " pitanje" : " pitanja");
// pitanja za rundu: kategorije, vrste i težina runde; prvo neprikazana, zatim dopuna bilo koje težine; nikad dvaput u istoj večeri
function pickRound(rd, ver, used, seen){
  const P = pool(), H = window.KV.app.isHard, n = rd.broj[ver], vrste = rd.vrste ? new Set(rd.vrste) : OK_TYPES;
  const from = kat => [...new Set(kat.flatMap(k => P[k] || []))].filter(q => vrste.has(q.type || "abc") && !used.has(vk(q)) && (!rd.subj || rd.subj.includes(q.subj)));
  const base = from(rd.kat);
  const okT = q => rd.tez === "lako" ? !H(q) : rd.tez === "tesko" ? H(q) : true;
  const order = arr => shuffle(arr.filter(q => !seen.has(vk(q)))).concat(shuffle(arr.filter(q => seen.has(vk(q)))));
  let out = order(base.filter(okT)).slice(0, n);
  if(out.length < n) out = out.concat(order(base.filter(q => !out.includes(q))).slice(0, n - out.length));
  // premalo pitanja u uzrastu: dopuna iz susjednog uzrasta (npr. hrvatski za 7.–8. iz 5.–6.)
  if(out.length < n && rd.dop && rd.dop.length) out = out.concat(order(from(rd.dop).filter(okT)).concat(order(from(rd.dop).filter(q => !okT(q)))).slice(0, n - out.length));
  out.forEach(q => used.add(vk(q)));
  return out;
}
let VV = null;   // odabrana večer na ekranu postavki: {v, ver, boz, uz}
function vecerList(){
  stop(); G = null; document.documentElement.classList.remove("vodon");
  const box = $("vvList"); box.replaceChildren();
  ordered().forEach(v => {
    const b = el("button", "vvcard"); b.type = "button";
    const h = el("b", null, v.i + " " + v.n); if(v.bozic && inSeason()) h.append(el("span", "vvtag", "❄ Ima božićnu verziju"));
    b.append(h, el("span", "vvopis", v.opis),
      el("small", null, "Kratka " + v.min.kratka + " min · puna " + v.min.puna + " min · " + v.runde.length + " rundi · " + v.ekipe + " ekipa · " + v.tezina));
    b.dataset.id = v.id;
    b.addEventListener("click", () => vecerSet(v)); box.append(b);
  });
  $("vvList").classList.remove("hidden"); $("vvSet").classList.add("hidden");
  part("vVecer"); window.KV.app.show("voditelj"); window.scrollTo(0, 0);
}
function vecerSet(v){
  const s = read(), uz = v.uzrast ? (v.uzrast.some(u => u.k === s.uz) ? s.uz : v.uzrast[0].k) : null;
  VV = {v, ver: s.ver === "kratka" ? "kratka" : "puna", boz: !!v.bozic && inSeason(), uz};
  $("vvBod").checked = !!s.bodVid;
  $("vvName").textContent = v.i + " " + v.n;
  const box = $("vvTeams"); box.replaceChildren();
  (s.teams && s.teams.length >= 2 ? s.teams : ["Ekipa 1", "Ekipa 2", "Ekipa 3"]).slice(0, 8).forEach(n => box.append(teamRow(n, "vvTeams", "vvAdd")));
  drawAdd("vvTeams", "vvAdd"); $("vvMsg").textContent = "";
  drawVer();
  $("vvList").classList.add("hidden"); $("vvSet").classList.remove("hidden"); window.scrollTo(0, 0);
}
function drawVer(){
  const mark = (box, on) => box.querySelectorAll("button").forEach(b => { const x = on(b); b.classList.toggle("on", x); b.setAttribute("aria-pressed", String(x)); });
  mark($("vvVer"), b => b.dataset.v === VV.ver);
  $("vvBoz").classList.toggle("hidden", !VV.v.bozic);
  mark($("vvBoz"), b => (b.dataset.b === "1") === VV.boz);
  const uz = $("vvUz"); uz.classList.toggle("hidden", !VV.v.uzrast);
  if(VV.v.uzrast && uz.children.length !== VV.v.uzrast.length){ uz.replaceChildren(); VV.v.uzrast.forEach(u => { const b = el("button", null, u.n); b.type = "button"; b.dataset.u = u.k; uz.append(b); }); }
  mark(uz, b => b.dataset.u === VV.uz);
  const ol = $("vvRunde"); ol.replaceChildren();
  rundeOf(VV.v, VV.boz, VV.uz).forEach(rd => { const li = el("li", rd.fin ? "fin" : null); li.append(el("b", null, rd.n), el("span", null, brP(rd.broj[VV.ver]) + " · " + rd.bod + " bodova")); ol.append(li); });
  $("vvMin").textContent = "Otprilike " + VV.v.min[VV.ver] + " minuta.";
}
function beginVecer(v, ver, names, boz, uz, bodVid){
  const used = new Set(), seen = readSeen();
  const rounds = rundeOf(v, boz, uz).map(rd => ({n: rd.n, opis: rd.opis, bod: rd.bod, fin: !!rd.fin, qs: pickRound(rd, ver, used, seen)})).filter(r => r.qs.length);
  if(!rounds.length){ $("vvMsg").textContent = "Za ovu večer nema dovoljno pitanja."; return; }
  rounds.forEach(r => r.qs.forEach(q => seen.add(vk(q)))); saveSeen(seen);
  // skriveni bodovi: tijekom pitanja ukupni bodovi se ne vide, poredak samo na ekranu runde (prije finala ne), na kraju od zadnjeg prema prvom
  G = {teams: names.map(n => ({n, s: 0})), rounds, r: 0, i: 0, vecer: v.id, ver, boz: !!boz, uz, bodVid: !!bodVid, skriveno: !bodVid};
  document.documentElement.classList.add("vodon");
  roundScreen();
}
function startVecer(){
  const names = readTeams("vvTeams");
  if(typeof names === "string"){ $("vvMsg").textContent = names; return; }
  const bodVid = $("vvBod").checked;
  save(Object.assign(read(), {teams: names, vecer: VV.v.id, ver: VV.ver, bodVid}, VV.uz ? {uz: VV.uz} : {}));
  beginVecer(VV.v, VV.ver, names, VV.boz, VV.uz, bodVid);
}
function roundScreen(){
  stop(); const R = G.rounds[G.r];
  part("vRound");
  $("vRound").classList.toggle("fin", R.fin);
  $("vRound").classList.toggle("bz", !!G.boz);
  $("vrNum").textContent = (G.boz ? "❄ " : "") + "Runda " + (G.r + 1) + " od " + G.rounds.length;
  $("vrTitle").textContent = R.fin ? "Finale · " + R.bod + " bodova po pitanju" : R.n;
  $("vrOpis").textContent = R.opis || "";
  $("vrMeta").textContent = brP(R.qs.length) + " · " + R.bod + " bodova";
  scores($("vrScores"));
  $("vrScores").classList.toggle("hidden", !!(G.skriveno && R.fin));
  if(G.skriveno && R.fin) $("vrMeta").textContent += " · poredak se otkriva na kraju";
  $("vrGo").focus();
}
function roundGo(){ if(!G || $("vRound").classList.contains("hidden")) return; part("vPlay"); question(); }

// ---------- pitanje ----------
function part(id){ ["vSet", "vVecer", "vRound", "vPlay", "vEnd"].forEach(p => $(p).classList.toggle("hidden", p !== id)); }
const RD = () => G.rounds[G.r];
const QS = () => RD().qs;
function stop(){ clearInterval(timer); timer = null; }
function question(){
  const q = QS()[G.i], t = q.type || "abc";
  G.open = false; G.got = new Set(); G.clue = 1;
  G.opts = (t === "abc" || t === "uljez") ? shuffle(q.answers.map((a, k) => ({a, ok: k === q.correct}))) :
           t === "vise" ? q.answers.map((a, k) => ({a, ok: k === q.correct, v: q.vals ? q.vals[k] : ""})) : null;
  G.mixed = t === "redom" ? shuffle(q.items) : t === "spoji" ? spojiRight(q.pairs) : null;
  const c = ALLC[q.category];
  $("vInfo").textContent = G.vecer ? (RD().fin ? "Finale" : "Runda " + (G.r + 1) + "/" + G.rounds.length + " · " + RD().n) + " · pitanje " + (G.i + 1) + "/" + QS().length
    : "Pitanje " + (G.i + 1) + " / " + QS().length + (c ? " · " + c.i + " " + c.n : "");
  $("vWhoTxt").textContent = "Koje su ekipe točno odgovorile? (+" + RD().bod + " bodova)";
  $("vPlay").classList.toggle("fin", !!RD().fin);
  $("vPlay").classList.toggle("bz", !!G.boz);
  $("vHint").textContent = HINT[t] || "";
  $("vQ").textContent = q.question;
  $("vReveal").classList.remove("hidden"); $("vNext").classList.add("hidden");
  $("vExpl").classList.add("hidden"); $("vWho").classList.add("hidden");
  $("vClue").classList.toggle("hidden", t !== "tragovi");
  body(); scores();
  // štoperica je samo podsjetnik: rješenje se ne otkriva samo
  stop(); G.left = TIME[t] || 20; tick(); timer = setInterval(tick, 1000);
}
function tick(){
  if($("voditelj").classList.contains("hidden")){ stop(); return; }
  const tm = $("vTime");
  tm.textContent = G.left > 0 ? G.left + " s" : "⏰ Vrijeme!";
  tm.classList.toggle("late", G.left <= 5);
  if(G.left <= 0) stop(); else G.left--;
}
function body(){
  const q = QS()[G.i], t = q.type || "abc", box = $("vBody"), open = G.open; box.replaceChildren(); box.className = "vbody";
  if(G.opts){
    box.classList.add("vopts");
    G.opts.forEach((o, k) => {
      const d = el("div", "vopt" + (open ? (o.ok ? " ok" : " dim") : ""));
      d.append(el("b", "vlet", LET[k]), el("span", null, o.a));
      if(open && o.v) d.append(el("small", "vval", o.v));
      box.append(d);
    });
  } else if(t === "istina"){
    box.classList.add("vopts", "vtf");
    [["Točno", true], ["Netočno", false]].forEach(([a, v]) => box.append(el("div", "vopt" + (open ? (q.correct === v ? " ok" : " dim") : ""), a)));
  } else if(t === "tragovi"){
    const ol = el("ol", "vclues"); (open ? q.clues : q.clues.slice(0, G.clue)).forEach(c => ol.append(el("li", null, c))); box.append(ol);
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "veza"){
    const w = el("div", "vwords"); q.clues.forEach(c => w.append(el("span", null, c))); box.append(w);
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "upis"){
    if(open) box.append(el("div", "vans", "✔ " + q.answers[0]));
  } else if(t === "procjena"){
    box.append(el("p", "vsmall", "Raspon: " + q.min + " – " + q.max + (q.unit ? " " + q.unit : "")));
    if(open) box.append(el("div", "vans", "✔ " + q.answer + (q.unit ? " " + q.unit : "")), el("p", "vsmall", "Bodove dobiva ekipa s najbližom procjenom."));
  } else if(t === "redom"){
    const ol = el(open ? "ol" : "ul", "vlist"); (open ? q.items : G.mixed).forEach(c => ol.append(el("li", null, c))); box.append(ol);
  } else if(t === "spoji"){
    const g = el("div", "vpairs");
    if(open) q.pairs.forEach(p => g.append(el("div", "vpair", p[0] + "  =  " + p[1])));
    else { const L = el("ol", "vlist"), R = el("ol", "vlist vabc"); q.pairs.forEach(p => L.append(el("li", null, p[0]))); G.mixed.forEach(c => R.append(el("li", null, c))); g.append(L, R); }
    box.append(g);
  }
}
function reveal(){
  if(!G || G.open) return;
  G.open = true; stop(); $("vTime").textContent = "";
  body();
  const q = QS()[G.i];
  $("vExpl").textContent = q.explanation || ""; $("vExpl").classList.toggle("hidden", !q.explanation);
  $("vReveal").classList.add("hidden"); $("vClue").classList.add("hidden");
  const lastQ = G.i + 1 >= QS().length, lastR = G.r + 1 >= G.rounds.length;
  $("vNext").textContent = lastQ && lastR ? "🏁 Konačni rezultat" : lastQ ? (G.rounds[G.r + 1].fin ? "Dalje: finale →" : "Dalje: runda " + (G.r + 2) + " →") : "Sljedeće pitanje →";
  $("vNext").classList.remove("hidden");
  who();
}
function who(){
  const box = $("vWhoBtns"); box.replaceChildren();
  G.teams.forEach((tm, k) => {
    const b = el("button", "vwho" + (G.got.has(k) ? " on" : ""), (G.got.has(k) ? "✔ " : "") + tm.n); b.type = "button"; b.setAttribute("aria-pressed", String(G.got.has(k)));
    b.addEventListener("click", () => { const p = RD().bod; if(G.got.has(k)){ G.got.delete(k); tm.s -= p; } else { G.got.add(k); tm.s += p; } who(); scores(); });
    box.append(b);
  });
  $("vWho").classList.remove("hidden");
}
function scores(box = $("vScores")){
  box.replaceChildren();
  if(box.id === "vScores") box.classList.toggle("hidden", !!G.skriveno);
  const top = Math.max(...G.teams.map(t => t.s));
  G.teams.forEach(t => { const d = el("div", "vsc" + (t.s > 0 && t.s === top ? " lead" : "")); d.append(el("span", null, t.n), el("b", null, String(t.s))); box.append(d); });
}
function next(){
  if(!G || !G.open) return;
  G.i++;
  if(G.i < QS().length) return question();
  G.i = 0; G.r++;
  if(G.r >= G.rounds.length){ G.done = true; return end(); }
  roundScreen();
}
function end(){
  stop(); part("vEnd");
  const r = G.teams.slice().sort((a, b) => b.s - a.s), box = $("vRank"); box.replaceChildren();
  let rk = 0, prev = null;
  const odZadnjeg = !!G.skriveno;   // napetost: voditelj otkriva mjesta od zadnjeg prema prvom
  r.forEach((t, k) => { if(t.s !== prev){ rk = k + 1; prev = t.s; } const li = el("li", "vrk" + (rk === 1 ? " win" : "") + (odZadnjeg ? " skriven" : ""));
    li.append(el("span", "vmed", ["🥇", "🥈", "🥉"][rk - 1] || rk + "."), el("span", null, t.n), el("b", null, t.s + " b")); box.append(li); });
  const best = r.filter(t => t.s === r[0].s);
  if(G.done && window.KV.app.badge) window.KV.app.badge(s => { s.vod = (s.vod || 0) + 1; });   // značka samo za kviz odigran do kraja
  G.win = r[0].s === 0 ? "Ovaj put nitko nije osvojio bodove." : best.length > 1 ? "Neriješeno! Pobjednici: " + best.map(t => t.n).join(", ") : "🎉 Pobjednik: " + r[0].n + "!";
  if(odZadnjeg){ endBtns(false); $("vWin").textContent = ""; $("vRankNext").classList.remove("hidden"); rankNext(); $("vRankNext").focus(); }
  else { $("vRankNext").classList.add("hidden"); endBtns(true); }
}
// otkriva sljedeće mjesto odozdo; kad je otkriveno i prvo mjesto, pokaže pobjednika i gumbe
function rankNext(){
  const hid = [...$("vRank").querySelectorAll(".vrk.skriven")];
  if(hid.length) hid[hid.length - 1].classList.remove("skriven");
  const left = hid.length - 1;
  $("vRankNext").textContent = left === 1 ? "Otkrij pobjednika" : "Otkrij sljedeće mjesto";
  if(left <= 0){ $("vRankNext").classList.add("hidden"); endBtns(true); }
}
function endBtns(on){
  ["vSame", "vOther"].forEach(id => $(id).classList.toggle("hidden", !on || !G.vecer)); $("vAgain").classList.toggle("hidden", !on || !!G.vecer);
  $("vWin").textContent = on ? G.win : "";
}

// ---------- tipkovnica i cijeli zaslon ----------
document.addEventListener("keydown", e => {
  if(!G || $("voditelj").classList.contains("hidden")) return;
  if(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if(!$("vRound").classList.contains("hidden")){ if(e.key === "Enter" && e.target !== $("vrGo")){ e.preventDefault(); roundGo(); } return; }
  if($("vPlay").classList.contains("hidden")) return;
  if(e.target && e.target.tagName === "BUTTON" && e.target.closest("#vWho")) return;   // razmaknica na gumbu ekipe označava ekipu
  if(e.key === " "){ e.preventDefault(); if(!G.open) reveal(); }
  else if(e.key === "Enter" || e.key === "ArrowRight"){ e.preventDefault(); if(G.open) next(); else if((QS()[G.i].type) === "tragovi") moreClue(); }
});
function moreClue(){ const q = QS()[G.i]; if(G.clue < q.clues.length){ G.clue++; body(); } if(G.clue >= q.clues.length) $("vClue").classList.add("hidden"); }
function full(){
  const d = document;
  if(d.fullscreenElement){ d.exitFullscreen && d.exitFullscreen(); }
  else if(d.documentElement.requestFullscreen){ d.documentElement.requestFullscreen().catch(() => {}); }
}

document.addEventListener("DOMContentLoaded", () => {
  if(!$("voditelj")) return;
  $("vodBtn").addEventListener("click", setup);
  $("vAdd").addEventListener("click", () => { const n = $("vTeams").children.length; if(n < 8){ $("vTeams").append(teamRow("Ekipa " + (n + 1))); drawAdd(); } });
  $("vStart").addEventListener("click", begin);
  $("vReveal").addEventListener("click", reveal);
  $("vNext").addEventListener("click", next);
  $("vClue").addEventListener("click", moreClue);
  $("vFull").addEventListener("click", full);
  $("vStop").addEventListener("click", () => { if(G) end(); });
  $("vAgain").addEventListener("click", () => { document.documentElement.classList.remove("vodon"); setup(); });
  $("vecBtn").addEventListener("click", vecerList);
  $("vvAdd").addEventListener("click", () => { const n = $("vvTeams").children.length; if(n < 8){ $("vvTeams").append(teamRow("Ekipa " + (n + 1), "vvTeams", "vvAdd")); drawAdd("vvTeams", "vvAdd"); } });
  $("vvVer").addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if(b && VV){ VV.ver = b.dataset.v; drawVer(); } });
  $("vvBoz").addEventListener("click", e => { const b = e.target.closest("button[data-b]"); if(b && VV){ VV.boz = b.dataset.b === "1"; drawVer(); } });
  $("vvUz").addEventListener("click", e => { const b = e.target.closest("button[data-u]"); if(b && VV){ VV.uz = b.dataset.u; drawVer(); } });
  $("vvGo").addEventListener("click", startVecer);
  $("vRankNext").addEventListener("click", rankNext);
  $("vvBack").addEventListener("click", vecerList);
  $("vrGo").addEventListener("click", roundGo);
  $("vSame").addEventListener("click", () => { const v = VEC().find(x => x.id === G.vecer), names = G.teams.map(t => t.n); beginVecer(v, G.ver, names, G.boz, G.uz, G.bodVid); });
  $("vOther").addEventListener("click", vecerList);
  $("voditelj").querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => { stop(); G = null; document.documentElement.classList.remove("vodon"); if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); }));
});
})();
