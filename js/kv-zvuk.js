"use strict";
// KVIZONA · zvukovi i vibracija (bez datoteka, Web Audio).
(() => {
const {store} = window.KV;
// ---------- zvukovi i vibracija (bez datoteka, Web Audio) ----------
const Snd = (() => {
  let ctx = null, on = store("kvizona_sound"); if(on === null || on === undefined) on = true;
  const ready = () => { if(!on || document.hidden) return null; try{ ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if(ctx.state === "suspended") ctx.resume(); }catch(e){ return null; } return ctx; };
  function tone(f, t0, dur, type, vol, f2){
    const c = ready(); if(!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t); if(f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || .18, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  const buzz = ms => { if(on && navigator.vibrate) try{ navigator.vibrate(ms); }catch(e){} };
  return {
    get on(){ return on; },
    toggle(){ on = !on; store("kvizona_sound", on); if(on) tone(880, 0, .12, "sine", .12); return on; },
    ok(){ tone(660, 0, .13, "sine", .16); tone(990, .1, .2, "sine", .16); buzz(25); },
    bad(){ tone(240, 0, .32, "triangle", .2, 140); buzz([60, 40, 60]); },
    tick(){ tone(1100, 0, .05, "square", .035); },
    end(good){ (good ? [523, 659, 784, 1047] : [440, 392]).forEach((f, i) => tone(f, i*.12, .22, "sine", .14)); }
  };
})();
window.KV = Object.assign(window.KV || {}, {Snd});
})();
