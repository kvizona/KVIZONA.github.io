"use strict";
// KVIZONA · kartica rezultata kao slika (1080×1350) za Instagram, WhatsApp…
(() => {
function cardImage(c){
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), serif = "Georgia, 'Times New Roman', serif", sans = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1e2a5e"); bg.addColorStop(1, "#2c3d85"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for(let x = 0, k = 0; x < W; x += 40, k++) for(let y = 0; y < 2; y++){ g.fillStyle = (k + y) % 2 ? "#ffffff" : "#c8102e"; g.fillRect(x, y*40, 40, 40); }
  g.textAlign = "center"; g.fillStyle = "#ffffff";
  g.font = "800 64px " + serif; g.fillText("Kvizona", W/2, 190);
  g.font = "500 40px " + sans; g.fillStyle = "#c9cfe8"; g.fillText(c.title.length > 34 ? c.title.slice(0, 33) + "…" : c.title, W/2, 255);
  g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(90, 310, W - 180, 700, 40); g.fill();
  g.font = "150px " + sans; g.fillText(c.rank[0], W/2, 490);
  g.fillStyle = "#1b2140"; g.font = "800 84px " + serif; g.fillText(c.rank[1], W/2, 600);
  g.fillStyle = "#c8102e"; g.font = "800 120px " + sans; g.fillText(c.score + " / " + c.max, W/2, 740);
  const n = c.grid.length, sz = Math.min(64, Math.floor((W - 260) / n) - 10), gap = 10, gw = n*sz + (n-1)*gap;
  c.grid.forEach((v, i) => { g.fillStyle = ["#d64545", "#e0a800", "#2e8b57"][v]; g.beginPath(); g.roundRect(W/2 - gw/2 + i*(sz+gap), 810, sz, sz, 12); g.fill(); });
  g.fillStyle = "#4a4f68"; g.font = "500 38px " + sans;
  g.fillText("Točnih: " + c.correct + "/" + c.total + (c.best >= 2 ? "   ·   🔥 " + c.best + " zaredom" : ""), W/2, 950);
  g.fillStyle = "#ffffff"; g.font = "700 50px " + serif; g.fillText("Možeš li bolje?", W/2, 1120);
  g.font = "600 44px " + sans; g.fillStyle = "#ffd36b"; g.fillText(location.host + location.pathname.replace(/index\.html$/, "").replace(/\/$/, ""), W/2, 1195);
  ["#c8102e", "#ffffff", "#1e2a5e"].forEach((col, i) => { g.fillStyle = col; g.fillRect(i*W/3, H - 24, W/3 + 1, 24); });
  return new Promise(res => cv.toBlob(res, "image/png"));
}
window.KV = Object.assign(window.KV || {}, {cardImage});
})();
