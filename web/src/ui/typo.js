// Typographie française : les espaces devant ! ? : ; » (et après «) ne doivent jamais
// passer à la ligne, ni séparer un nombre de son unité (« 6 bois », « 25 PV »).
const NB = '\u00a0';

export function fr(s) {
  if (typeof s !== 'string' || s.indexOf(' ') < 0) return s;
  return s
    .replace(/ ([!?:;»])/g, NB + '$1')
    .replace(/« /g, '«' + NB)
    .replace(/(\d) (%|PV|XP|bois|clous?|pièces?|min|cristaux|cristal)(?![a-zà-ÿ])/g, '$1' + NB + '$2');
}

// Tous les textes du jeu (Phaser) passent par fr() sans y penser.
export function patchPhaserText() {
  const proto = Phaser.GameObjects.Text.prototype;
  if (proto.__fr) return;
  const orig = proto.setText;
  proto.setText = function (v) {
    return orig.call(this, Array.isArray(v) ? v.map(fr) : fr(v));
  };
  proto.__fr = true;
}

// Nom d'un monde au milieu d'une phrase : « Le Ciel » devient « le Ciel ».
export const mid = (name) => name.replace(/^(Le|La|Les|L')(?=[ A-ZÀ-Ý])/, (a) => a.toLowerCase());
// Une majuscule au début d'une phrase : « le Roi Taupe » devient « Le Roi Taupe ».
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
