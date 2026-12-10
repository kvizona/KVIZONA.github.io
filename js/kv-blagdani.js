"use strict";
// KVIZONA · blagdanski izgled (1.–26. prosinca): snijeg na početnoj.
(() => {
const {el} = window.KV;
(() => {
  const d = new Date();
  if(!(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6))) return;   // 1. prosinca – Sveta tri kralja
  document.body.classList.add("xmas");
  if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const snow = el("div","snow"); snow.setAttribute("aria-hidden","true");
  for(let i = 0; i < 10; i++){
    const f = el("span", null, i % 3 ? "•" : "❄");
    f.style.left = (Math.random()*100) + "%";
    f.style.animationDuration = (9 + Math.random()*10) + "s";
    f.style.animationDelay = (-Math.random()*18) + "s";
    f.style.fontSize = (i % 3 ? 6 + Math.random()*6 : 10 + Math.random()*8) + "px";
    f.style.opacity = (0.35 + Math.random()*0.4).toFixed(2);
    snow.append(f);
  }
  document.body.append(snow);
})();
})();
