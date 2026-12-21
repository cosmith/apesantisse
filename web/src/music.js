// Petite musique synthétisée, différente pour chaque univers (gamme, tempo, timbre).
// M coupe ou remet la musique.
import { audioCtx } from './sfx.js';

let timer = null, step = 0, cfg = null, muted = false, nextTime = 0;
try { muted = localStorage.getItem('apesantisse-muet') === '1'; } catch (e) { /* rien */ }

const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function note(ctx, midi, t, dur, type, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq(midi);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

// Mélodie qui se répète tous les 32 temps, tirée de la gamme de l'univers.
function tick() {
  const ctx = audioCtx();
  if (!ctx || !cfg) return;
  const beat = 60 / cfg.tempo / 2;
  while (nextTime < ctx.currentTime + 0.3) {
    if (!muted) {
      const sc = cfg.scale, r = cfg.root;
      const s = step % 32;
      const seed = (s * 7 + Math.floor(step / 32) % 2 * 3) % 11;
      if (s % 2 === 0 || seed % 3 === 0) note(ctx, r + 12 + sc[(seed + Math.floor(s / 4)) % sc.length] + (s >= 16 ? 0 : 12 * (seed % 5 === 0)), nextTime, beat * 1.6, cfg.wave, 0.025);
      if (s % 4 === 0) note(ctx, r - 12 + [0, 0, 5, 7][Math.floor(s / 8)], nextTime, beat * 3.5, 'triangle', 0.04);
    }
    nextTime += beat;
    step++;
  }
}

export const music = {
  play(c) {
    const ctx = audioCtx();
    cfg = c; step = 0;
    if (!ctx) return;
    nextTime = ctx.currentTime + 0.1;
    if (!timer) timer = setInterval(tick, 100);
  },
  stop() { cfg = null; if (timer) { clearInterval(timer); timer = null; } },
  get muted() { return muted; },
  toggle() {
    muted = !muted;
    try { localStorage.setItem('apesantisse-muet', muted ? '1' : '0'); } catch (e) { /* rien */ }
    return muted;
  },
};

window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !(e.target instanceof HTMLInputElement)) music.toggle(); });
