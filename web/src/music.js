// La musique : des morceaux enregistrés (assets/musique/), un par monde, par boss et par écran.
// Un morceau a une ou deux couches de même durée, jouées ensemble : la base, et le danger (tambours, cuivres, cordes piquées),
// qu'on fait monter quand des monstres approchent ou que le bouclier d'un boss casse. M coupe ou remet la musique.
import { audioCtx } from './sfx.js';
import { TRACKS } from './tracks.js';

const VOLUME = 0.5;       // la musique reste sous les bruitages
const KEEP = 6;            // fichiers gardés en mémoire (chacun pèse une trentaine de Mo une fois décodé) : un monde, son boss et la fanfare en font 5

// Chaque fichier déborde de PAD secondes de chaque côté de la boucle : le petit silence que le mp3 ajoute
// au début ne s'entend donc jamais, et la boucle n'a pas de couture.
const PAD = 0.5;

let muted = false;
try { muted = localStorage.getItem('apesantisse-muet') === '1'; } catch (e) { /* rien */ }

let out = null, filter = null, hush = null;   // sortie commune ; le filtre et hush étouffent le son pendant la pause
let wanted = null;               // le morceau demandé, même s'il n'est pas encore chargé
let playing = null;              // { id, gain, danger, sources, startedAt }
let danger = 0;
const buffers = new Map();       // fichier → promesse de son décodé

function output(ctx) {
  if (out) return out;
  out = ctx.createGain();
  out.gain.value = muted ? 0 : VOLUME;
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 20000;
  hush = ctx.createGain();
  filter.connect(hush).connect(out).connect(ctx.destination);
  return out;
}

// Une valeur qui glisse, sans clic, même si un autre glissement est en cours.
function slide(param, value, seconds) {
  const ctx = audioCtx(), t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setTargetAtTime(value, t, Math.max(0.01, seconds / 3));
}

function load(file) {
  let p = buffers.get(file);
  if (p) buffers.delete(file);   // remis à la fin : le plus ancien part en premier
  else {
    p = fetch(`assets/musique/${file}.mp3`)
      .then(r => { if (!r.ok) throw new Error(`${file} : ${r.status}`); return r.arrayBuffer(); })
      .then(data => new Promise((ok, ko) => audioCtx().decodeAudioData(data, ok, ko)));
    p.catch(() => buffers.delete(file));   // pas de réseau : on réessaiera la prochaine fois
  }
  buffers.set(file, p);
  while (buffers.size > KEEP) buffers.delete(buffers.keys().next().value);
  return p;
}

function fadeOut(track, seconds) {
  slide(track.gain.gain, 0, seconds);
  const at = audioCtx().currentTime + seconds * 2;
  track.sources.forEach(s => s.stop(at));
  setTimeout(() => { track.gain.disconnect(); }, seconds * 2000 + 200);
}

// Lance une couche en boucle, calée sur l'heure de départ du morceau.
function startLayer(track, buffer, dest) {
  const ctx = audioCtx(), L = TRACKS[track.id].seconds, s = ctx.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  s.loopStart = PAD;
  s.loopEnd = PAD + L;
  s.connect(dest);
  const at = Math.max(track.startedAt, ctx.currentTime + 0.03);
  s.start(at, PAD + (at - track.startedAt) % L);
  track.sources.push(s);
}

async function begin(id, fade) {
  const ctx = audioCtx();
  let base;
  try { base = await load(id + '_base'); } catch (e) { return; }   // sans musique, le jeu continue
  if (wanted !== id) return;           // on a changé d'écran entre-temps
  const track = { id, gain: ctx.createGain(), danger: ctx.createGain(), sources: [], startedAt: ctx.currentTime + 0.05 };
  output(ctx);
  track.gain.connect(filter);
  track.danger.connect(track.gain);
  track.danger.gain.value = danger;
  track.gain.gain.value = 0;
  if (playing) fadeOut(playing, fade);
  playing = track;
  startLayer(track, base, track.gain);
  slide(track.gain.gain, 1, Math.min(fade, 0.5));
  if (!TRACKS[id].danger) return;
  try {
    const layer = await load(id + '_danger');
    if (playing === track) startLayer(track, layer, track.danger);
  } catch (e) { /* la base suffit */ }
}

export const music = {
  // Joue un morceau en boucle ; l'ancien s'efface en fondu. Le même morceau continue sans repartir du début.
  play(id, { fade = 0.8 } = {}) {
    if (audioCtx() && filter) this.muffle(false);
    if (wanted === id) return;
    wanted = id;
    danger = 0;
    if (audioCtx()) begin(id, fade);
  },
  stop(fade = 0.6) {
    wanted = null;
    if (playing) { fadeOut(playing, fade); playing = null; }
  },
  // De 0 (tout va bien) à 1 (en plein combat).
  setDanger(k) {
    if (k === danger) return;
    const up = k > danger;
    danger = k;
    if (playing) slide(playing.danger.gain, k, up ? 0.5 : 2.5);
  },
  // Pendant la pause, la musique continue tout bas, comme derrière une porte.
  muffle(on) {
    if (!filter) return;
    slide(filter.frequency, on ? 700 : 20000, 0.3);
    slide(hush.gain, on ? 0.5 : 1, 0.3);
  },
  // Prépare des morceaux dont on aura besoin bientôt.
  preload(ids) {
    if (!audioCtx()) return;
    ids.forEach(id => {
      load(id + '_base').catch(() => {});
      if (TRACKS[id].danger) load(id + '_danger').catch(() => {});
    });
  },
  // Joue une fanfare une seule fois ; la musique du moment se fait toute petite, puis revient.
  // Renvoie false si on ne l'entendra pas.
  async fanfare(id) {
    const ctx = audioCtx();
    if (!ctx || muted) return false;
    let buffer;
    try { buffer = await load(id + '_base'); } catch (e) { return false; }
    const s = ctx.createBufferSource(), L = TRACKS[id].seconds, under = playing;
    s.buffer = buffer;
    s.connect(output(ctx));
    s.start(ctx.currentTime + 0.02, PAD, L);
    if (under) {
      slide(under.gain.gain, 0, 0.15);
      setTimeout(() => { if (playing === under) slide(under.gain.gain, 1, 2.5); }, L * 600);
    }
    return true;
  },
  get muted() { return muted; },
  toggle() {
    muted = !muted;
    try { localStorage.setItem('apesantisse-muet', muted ? '1' : '0'); } catch (e) { /* rien */ }
    if (out) slide(out.gain, muted ? 0 : VOLUME, 0.2);
    return muted;
  },
  // Pour les essais : ce qui joue en ce moment.
  get state() { return { wanted, playing: playing?.id ?? null, layers: playing?.sources.length ?? 0, danger }; },
};

window.addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !(e.target instanceof HTMLInputElement)) music.toggle(); });
// Onglet caché : le jeu s'arrête, la musique aussi.
document.addEventListener('visibilitychange', () => {
  const ctx = audioCtx();
  if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
});
