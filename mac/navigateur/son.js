// Le son dans le navigateur : la musique en deux couches (la base et le danger) et les petites notes des bruitages.
// Les mêmes réglages que mac/pont/son.c.
const VOL_MUSIQUE = 0.5, VOL_BRUITS = 2.2;
const DEBORD = 0.5;            // chaque fichier déborde d'une demi-seconde de chaque côté de la boucle
const GARDES = 6;              // fichiers gardés en mémoire
const FORMES = ['sine', 'square', 'triangle', 'sawtooth'];

let ctx = null, filtre, calme, sortie, bruits;
let muet = false, danger = 0, etouffe = false;
let voulu = -1, fondu = 0.8, joue = null;
const morceaux = [];
const lus = new Map();         // fichier → promesse de son décodé

function glisse(param, but, s) {
  param.cancelScheduledValues(ctx.currentTime);
  param.setTargetAtTime(but, ctx.currentTime, Math.max(0.01, s / 3));
}
function lit(fichier) {
  let p = lus.get(fichier);
  if (p) lus.delete(fichier);
  else {
    p = fetch(`assets/musique/${fichier}.mp3`)
      .then(r => { if (!r.ok) throw new Error(`${fichier} : ${r.status}`); return r.arrayBuffer(); })
      .then(d => ctx.decodeAudioData(d));
    p.catch(() => lus.delete(fichier));      // pas de réseau : on réessaiera la prochaine fois
  }
  lus.set(fichier, p);
  while (lus.size > GARDES) lus.delete(lus.keys().next().value);
  return p;
}
function efface(m, s) {
  glisse(m.gain.gain, 0, s);
  for (const x of m.sources) x.stop(ctx.currentTime + s * 2);
  setTimeout(() => m.gain.disconnect(), s * 2000 + 200);
}
function couche(m, son, vers) {
  const s = ctx.createBufferSource(), L = morceaux[m.k].secondes;
  s.buffer = son; s.loop = true; s.loopStart = DEBORD; s.loopEnd = DEBORD + L;
  s.connect(vers);
  const quand = Math.max(m.debut, ctx.currentTime + 0.03);
  s.start(quand, DEBORD + (quand - m.debut) % L);
  m.sources.push(s);
}
async function lance(k, s) {
  let base;
  try { base = await lit(morceaux[k].nom + '_base'); } catch { return; }      // sans musique, le jeu continue
  if (voulu !== k || joue?.k === k) return;
  const m = { k, gain: ctx.createGain(), danger: ctx.createGain(), sources: [], debut: ctx.currentTime + 0.05 };
  m.gain.connect(filtre); m.danger.connect(m.gain);
  m.gain.gain.value = 0; m.danger.gain.value = danger;
  if (joue) efface(joue, s);
  joue = m;
  couche(m, base, m.gain);
  glisse(m.gain.gain, 1, Math.min(s, 0.5));
  if (!morceaux[k].danger) return;
  try { const d = await lit(morceaux[k].nom + '_danger'); if (joue === m) couche(m, d, m.danger); } catch { /* la base suffit */ }
}

// Le navigateur n'accepte de jouer du son qu'après une touche ou un clic.
export function reveille() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  filtre = new BiquadFilterNode(ctx, { type: 'lowpass', frequency: etouffe ? 700 : 20000 });
  calme = new GainNode(ctx, { gain: etouffe ? 0.5 : 1 });
  sortie = new GainNode(ctx, { gain: muet ? 0 : VOL_MUSIQUE });
  bruits = new GainNode(ctx, { gain: VOL_BRUITS });
  filtre.connect(calme).connect(sortie).connect(ctx.destination);
  bruits.connect(ctx.destination);
  ctx.resume();
  if (voulu >= 0) lance(voulu, fondu);
}
document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });

function met_etouffe(oui) {
  etouffe = oui;
  if (ctx) { glisse(filtre.frequency, oui ? 700 : 20000, 0.3); glisse(calme.gain, oui ? 0.5 : 1, 0.3); }
}
export const son = {
  ap_note(f, d, forme, vol, gliss, retard) {
    if (!ctx) return;
    const t = ctx.currentTime + retard, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = FORMES[forme];
    o.frequency.setValueAtTime(f, t);
    if (gliss) o.frequency.exponentialRampToValueAtTime(Math.max(40, f + gliss), t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(bruits);
    o.start(t); o.stop(t + d + 0.02);
  },
  ap_musique(k, s) {
    met_etouffe(false);
    if (voulu === k) return;
    voulu = k; fondu = s; danger = 0;
    if (ctx) { if (joue) glisse(joue.danger.gain, 0, 0.1); lance(k, s); }
  },
  ap_silence(s) { voulu = -1; if (joue) { efface(joue, s); joue = null; } },
  ap_danger(v) {
    if (v === danger) return;
    const monte = v > danger;
    danger = v;
    if (joue) glisse(joue.danger.gain, v, monte ? 0.5 : 2.5);
  },
  ap_etouffe(oui) { met_etouffe(!!oui); },
  ap_prepare(k) {
    if (!ctx) return;
    lit(morceaux[k].nom + '_base').catch(() => {});
    if (morceaux[k].danger) lit(morceaux[k].nom + '_danger').catch(() => {});
  },
  async ap_fanfare(k) {
    if (!ctx) return;
    let b;
    try { b = await lit(morceaux[k].nom + '_base'); } catch { return; }
    const s = ctx.createBufferSource(), L = morceaux[k].secondes, dessous = joue;
    s.buffer = b;
    s.connect(sortie);
    s.start(ctx.currentTime + 0.02, DEBORD, L);
    if (dessous) {
      glisse(dessous.gain.gain, 0, 0.15);
      setTimeout(() => { if (joue === dessous) glisse(dessous.gain.gain, 1, 2.5); }, L * 600);
    }
  },
  ap_muet(oui) { muet = !!oui; if (ctx) glisse(sortie.gain, muet ? 0 : VOL_MUSIQUE, 0.2); },
};
export const ajoute_morceau = (nom, secondes, a_danger) => morceaux.push({ nom, secondes, danger: a_danger }) - 1;
export const etat_du_son = () => ({ contexte: ctx?.state, voulu: morceaux[voulu]?.nom, joue: joue && morceaux[joue.k].nom, couches: joue?.sources.length ?? 0, danger, muet });
