"use strict";
// KVIZONA · crteži uz pitanja: sat, zastava (crtana ili iz slike) i karta Hrvatske.
(() => {
const {el} = window.KV;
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
window.KV = Object.assign(window.KV || {}, {clockSvg, svgEl, flagSvg, mapSvg, flagSprite});
})();
