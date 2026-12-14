"use strict";
// KVIZONA · uvod za nove igrače: tri kratka ekrana pri prvom otvaranju (može se preskočiti).
(() => {
const KEY = "kvizona_uvod", $ = id => document.getElementById(id);
const box = $("uvod"); if(!box) return;
const q = new URLSearchParams(location.search);
if(q.get("k") || q.get("d")) return;                       // kviz za događaj ili izazov prijatelja: odmah na igru
try{ if(localStorage.getItem(KEY)) return; }catch{ return; }
const slides = [...box.querySelectorAll(".uslide")], dots = $("uDots");
let i = 0;
slides.forEach((_, k) => { const d = document.createElement("span"); d.className = "udot"; dots.append(d); });
function draw(){
  slides.forEach((s, k) => s.classList.toggle("hidden", k !== i));
  [...dots.children].forEach((d, k) => d.classList.toggle("on", k === i));
  $("uNext").textContent = i === slides.length - 1 ? "Kreni igrati!" : "Dalje";
  $("uSkip").classList.toggle("hidden", i === slides.length - 1);
  $("uNext").focus({focusVisible: false});
}
function close(){ try{ localStorage.setItem(KEY, "1"); }catch{} box.classList.add("hidden"); document.body.classList.remove("modal"); }
$("uNext").addEventListener("click", () => { if(i < slides.length - 1){ i++; draw(); } else close(); });
$("uSkip").addEventListener("click", close);
box.addEventListener("keydown", e => { if(e.key === "Escape") close(); });
box.classList.remove("hidden"); document.body.classList.add("modal"); draw();
})();
