"use strict";
// KVIZONA · osnovni alati: miješanje, datumi, spremanje u preglednik, provjera pitanja, usporedba odgovora.
(() => {
const ALLC = Object.assign({}, window.KVIZONA_CATS, window.KVIZONA_SCHOOL, window.KVIZONA_FAN || {}, window.KVIZONA_THEME || {}, window.KVIZONA_LOCAL || {});
function shuffle(arr, rnd){
  const a = arr.slice(), r = new Uint32Array(a.length);
  if(!rnd) crypto.getRandomValues(r);
  for(let i=a.length-1;i>0;i--){const j=rnd ? Math.floor(rnd()*(i+1)) : r[i]%(i+1);[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
// Spoji parove: oba stupca ispremiješana, a nijedan par nije u istom retku.
function spojiOrder(pairs, rnd){
  const n = pairs.length, L = shuffle([...Array(n).keys()], rnd), R = shuffle([...Array(n).keys()], rnd);
  if(n > 1) for(let i=0;i<n;i++) if(R[i] === L[i]){ const j = (i+1) % n; [R[i], R[j]] = [R[j], R[i]]; }
  return {left: L.map(i => pairs[i][0]), right: R.map(i => pairs[i][1])};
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
      return strs(q.answers,n,4) && Number.isInteger(q.correct) && q.correct>=0 && q.correct<q.answers.length; }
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
  if(Math.abs(a.length-b.length)>2) return 3;
  const d = Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i?(j?0:i):j));
  for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++){
    d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    if(i>1 && j>1 && a[i-1]===b[j-2] && a[i-2]===b[j-1]) d[i][j] = Math.min(d[i][j], d[i-2][j-2]+1);
  }
  return d[a.length][b.length];
}
// Odgovori s brojevima (matematika, godine, mjere): bez tolerancije tipfelera, ali jednako vrijede
// x² = x^2 = x2, π = pi, 0,5 = 0.5, −8 = -8, a jedinice °, €, % i razmaci se zanemaruju.
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
function normMath(s){
  return String(s).toLowerCase().replace(/đ/g,"d").normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/[−–]/g,"-").replace(/π/g,"pi").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, c => String(SUP.indexOf(c)))
    .replace(/[₀-₉]/g, c => String(c.charCodeAt(0) - 0x2080)).replace(/,/g,".")
    .replace(/[\s^°€%*·×]/g,"")
    .replace(/(^|[^0-9])\.+/g,"$1").replace(/\.+(?=[^0-9]|$)/g,"")
    .replace(/[^a-z0-9+\-\/().:=<>]/g,"");
}
// Računski odgovor s tolerancijom: u popisu odgovora oblik "~2.49" (±2 %) ili "~2.49±5%".
// Prvi broj u upisu (npr. "2,5 eV" → 2.5) smije odstupati od zadanog najviše za toliko posto.
const TOL = /^~(-?\d+(?:\.\d+)?(?:e-?\d+)?)(?:±(\d+(?:\.\d+)?)%)?$/;
function tolOk(input, a){
  const t = TOL.exec(a); if(!t) return null;
  const m = normMath(input).match(/^-?\d+(?:\.\d+)?/); if(!m) return false;
  const c = Number(t[1]), p = t[2] ? Number(t[2]) : 2;
  return Math.abs(Number(m[0]) - c) <= Math.abs(c) * p / 100 + 1e-9;
}
function matches(input, accepted){
  const x = norm(input); if(!x) return false;
  return accepted.some(a => {
    const t = tolOk(input, a); if(t !== null) return t;
    if(/\d/.test(a)) return normMath(input) === normMath(a);   // broj u odgovoru: točno podudaranje
    const y = norm(a); if(x===y) return true;
    if(y.length<5 || /^\d+$/.test(y)) return false;
    return dist(x,y) <= (y.length>=10 ? 2 : 1);   // duži odgovor: dopuštena dva tipfelera
  });
}

function el(tag, cls, text){ const e = document.createElement(tag); if(cls) e.className = cls; if(text!=null) e.textContent = text; return e; }
// hrvatski oblik uz broj: 1 partiju, 2 partije, 5 partija (11–14 uvijek treći oblik)
const hrN = (n, one, few, many) => { const t = n % 100, u = n % 10; return t >= 11 && t <= 14 ? many : u === 1 ? one : u >= 2 && u <= 4 ? few : many; };
window.KV = Object.assign(window.KV || {}, {shuffle, spojiOrder, seeded, ymd, today, yesterday, pretty, store, isStr, strs, valid, validFlag, norm, normMath, dist, matches, el, hrN});
})();
