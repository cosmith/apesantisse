// Petits bruitages synthétisés (en attendant de vrais sons).
let ctx = null;

export function initAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
  } catch (e) { ctx = null; }
}

export const audioCtx = () => ctx;

function tone(freq, dur, type = 'square', vol = 0.06, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  jump:   () => tone(380, 0.15, 'sine', 0.05, 320),
  swing:  () => tone(220, 0.08, 'triangle', 0.04, -120),
  hit:    () => tone(160, 0.12, 'sawtooth', 0.05, -80),
  hurt:   () => tone(330, 0.25, 'sawtooth', 0.05, -220),
  coin:   () => { tone(988, 0.06, 'square', 0.03); tone(1319, 0.1, 'square', 0.03, 0, 0.06); },
  wood:   () => tone(520, 0.08, 'triangle', 0.06),
  chop:   () => tone(120, 0.1, 'square', 0.05, -40),
  potion: () => { tone(600, 0.12, 'sine', 0.05, 400); tone(900, 0.15, 'sine', 0.04, 500, 0.1); },
  build:  () => tone(300, 0.09, 'square', 0.04, 120),
  lever:  () => { tone(200, 0.1, 'square', 0.05); tone(400, 0.15, 'square', 0.05, 0, 0.1); },
  zap:    () => tone(90, 0.35, 'sawtooth', 0.07, 500),
  shield: () => { tone(1200, 0.3, 'sine', 0.05, -900); },
  win:    () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'square', 0.04, 0, i * 0.14)),
};
