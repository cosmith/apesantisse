// Petits bruitages synthétisés (en attendant de vrais sons).
let ctx = null, out = null;
const VOLUME = 2.2;   // pour rester devant la musique

export function initAudio() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (!out) { out = ctx.createGain(); out.gain.value = VOLUME; out.connect(ctx.destination); }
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
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Des pièces ramassées à la suite montent la gamme (en demi-tons), et ne sonnent jamais toutes en même temps.
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
let coinAt = -9, coinStep = 0;
function coinSound() {
  if (!ctx) return;
  const now = ctx.currentTime, wait = Math.max(0, coinAt + 0.06 - now);
  if (wait > 0.5) return;   // un gros trésor : pas de longue file de sons
  coinStep = now - coinAt > 0.8 ? 0 : Math.min(coinStep + 1, SCALE.length - 1);
  coinAt = now + wait;
  const k = 2 ** (SCALE[coinStep] / 12);
  tone(784 * k, 0.06, 'square', 0.03, 0, wait);
  tone(1047 * k, 0.1, 'square', 0.03, 0, wait + 0.05);
}

export const sfx = {
  jump:   () => tone(380, 0.15, 'sine', 0.05, 320),
  swing:  () => tone(220, 0.08, 'triangle', 0.04, -120),
  hit:    () => tone(160, 0.12, 'sawtooth', 0.05, -80),
  hurt:   () => tone(330, 0.25, 'sawtooth', 0.05, -220),
  coin:   coinSound,
  wood:   () => tone(520, 0.08, 'triangle', 0.06),
  chop:   () => tone(120, 0.1, 'square', 0.05, -40),
  potion: () => { tone(600, 0.12, 'sine', 0.05, 400); tone(900, 0.15, 'sine', 0.04, 500, 0.1); },
  build:  () => tone(300, 0.09, 'square', 0.04, 120),
  // coup de marteau : de plus en plus aigu quand le chantier avance (k de 0 à 1)
  hammer: (k = 0) => { tone(150, 0.05, 'square', 0.05, -40); tone(330 + k * 330, 0.09, 'triangle', 0.06, 60, 0.03); },
  done:   () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.05, 0, i * 0.09)),
  combo:  () => { tone(784, 0.08, 'sine', 0.05); tone(1175, 0.14, 'sine', 0.05, 0, 0.07); },
  nope:   () => { tone(180, 0.09, 'square', 0.04, -30); tone(140, 0.14, 'square', 0.04, -30, 0.1); },
  crate:  () => { tone(110, 0.12, 'sawtooth', 0.06, -50); tone(240, 0.07, 'square', 0.04, -100, 0.03); },
  nail:   () => tone(1480, 0.07, 'triangle', 0.035, 300),
  spring: () => tone(240, 0.28, 'sine', 0.06, 700),
  plank:  () => { tone(260, 0.06, 'square', 0.04, 60); tone(390, 0.09, 'triangle', 0.05, 80, 0.05); },
  lift:   () => tone(200, 0.2, 'triangle', 0.05, 180),
  fire:   () => tone(420, 0.3, 'sine', 0.04, 260),
  horn:   () => { tone(196, 0.35, 'triangle', 0.06, 0); tone(294, 0.45, 'triangle', 0.05, 0, 0.12); },
  lever:  () => { tone(200, 0.1, 'square', 0.05); tone(400, 0.15, 'square', 0.05, 0, 0.1); },
  zap:    () => tone(90, 0.35, 'sawtooth', 0.07, 500),
  shield: () => { tone(1200, 0.3, 'sine', 0.05, -900); },
  land:   () => tone(150, 0.07, 'sine', 0.035, -60),
  pop:    () => { tone(420, 0.12, 'triangle', 0.05, 260); tone(700, 0.16, 'triangle', 0.045, 400, 0.08); },   // monstre vaincu
  clank:  () => tone(1250, 0.09, 'triangle', 0.045, -350),   // coup sur le bouclier du boss
  boom:   () => tone(110, 0.16, 'sine', 0.07, -50),
  warn:   () => { tone(520, 0.1, 'sine', 0.04); tone(520, 0.1, 'sine', 0.04, 0, 0.18); },
  roar:   () => { tone(85, 0.7, 'sawtooth', 0.06, 45); tone(127, 0.7, 'triangle', 0.05, 60, 0.05); },
  plume:  () => tone(500, 0.2, 'sine', 0.045, 350),
  win:    () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'square', 0.04, 0, i * 0.14)),
};
