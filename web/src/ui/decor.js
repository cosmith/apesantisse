// Petits décors en pâte : billes, rayons derrière un trésor, étoiles qui scintillent.
import { clayImage } from './clay.js';
import { TINT } from './theme.js';

// Une bille à la couleur voulue : éclat, braise, caillou, point d'une ligne…
export const bead = (scene, x, y, tint) => clayImage(scene, x, y, 'point_blanc').setTint(tint);

// Une couronne de rayons qui se balance derrière un objet (le cristal de la victoire).
export function rays(scene, x, y) {
  const r = clayImage(scene, x, y, 'rayons').setAngle(-7);
  scene.tweens.add({ targets: r, angle: 7, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  return r;
}

// n étoiles qui apparaissent et disparaissent dans une zone { x, y, w, h }.
export function sparkles(scene, n, area, depth = 0) {
  return Array.from({ length: n }, () => {
    const y = area.y + Math.random() * area.h, big = 0.3 + Math.random() * 0.6;
    const s = clayImage(scene, area.x + Math.random() * area.w, y, 'etoile').setTint(Phaser.Utils.Array.GetRandom([TINT.white, TINT.gold, TINT.cyan])).setDepth(depth).setScale(0);
    scene.tweens.add({ targets: s, scale: big, angle: 40, y: y - 40 - Math.random() * 60, duration: 1500 + Math.random() * 1500, yoyo: true, repeat: -1, delay: Math.random() * 3000, ease: 'Sine.InOut' });
    return s;
  });
}
