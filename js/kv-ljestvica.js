"use strict";
// KVIZONA · tjedna ljestvica dnevnog izazova.
(() => {
const $ = id => document.getElementById(id);
const A = () => window.KV.app;   // dijelovi iz app.js (POOL, start, show…), dostupni kad se app.js učita
const {el, rpc} = window.KV;
async function openWeek(){
  A().show("week");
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
window.KV = Object.assign(window.KV || {}, {openWeek});
})();
