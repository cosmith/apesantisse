// Les éléments de l'interface : panneaux, plaques, boutons, étiquettes, touches de clavier.
// Leurs images en pâte à modeler viennent de clay.js, qui les met à la taille voulue.
import { GAME_W, GAME_H, TITLE_FONT } from '../config.js';
import { UI, TINT, TXT } from './theme.js';
import { clayKey } from './clay.js';
import { title } from './clayText.js';
import { Bar } from './bar.js';

export { title, Bar };

// Rétrécit un texte ou un titre trop large pour sa place (un prénom peut avoir 12 lettres).
export const fit = (o, max) => (o.width > max ? o.setScale(max / o.width) : o);

// Un panneau centré en (x, y). piece : « panneau », avec ses étoiles aux coins, ou un « cartouche », plus simple.
export const panel = (scene, x, y, w, h, piece = 'panneau') => scene.add.image(x, y, clayKey(scene, piece, w, h));

// Le voile qui assombrit le jeu derrière un panneau.
export const veil = (scene, alpha = 0.72) => scene.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, TINT.night, alpha);

// Une plaque ronde aux deux bouts, derrière un nom ou une aide. color : la couleur de son rouleau (eau, or, lilas, rose, vert, ferme, garcon, fille).
export const plate = (scene, x, y, w, h, color = 'eau') => scene.add.image(x, y, clayKey(scene, 'plaque_' + color, w, h));

// Bouton de couleur (or, eau, rose ou lilas) avec texte, survol et clic.
export function button(scene, x, y, label, onClick, { size = 34, h = 84, w = Math.max(220, Math.round(label.length * size * 0.55 + 90)), kind = 'or' } = {}) {
  const c = scene.add.container(x, y);
  const img = scene.add.image(0, 0, clayKey(scene, 'bouton_' + kind, w, h));
  const txt = scene.add.text(0, 0, label, { fontFamily: TITLE_FONT, fontSize: size + 'px', fontStyle: '700', color: UI.ink }).setOrigin(0.5);
  c.add([img, txt]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => scene.tweens.add({ targets: c, scale: 1.06, duration: 120 }));
  c.on('pointerout', () => scene.tweens.add({ targets: c, scale: 1, duration: 120 }));
  c.on('pointerdown', () => { scene.tweens.add({ targets: c, scale: 0.95, duration: 70, yoyo: true }); onClick && onClick(); });
  c.label = txt;
  return c;
}

// Pendant un chargement : la nuit étoilée, un titre et une barre qui avance, retirés dès que tout est là.
export function loadingBar(scene, text) {
  const night = scene.add.image(GAME_W / 2, GAME_H / 2, 'fond_chargement').setDisplaySize(GAME_W, GAME_H);
  const name = title(scene, GAME_W / 2, GAME_H / 2 - 70, text, 76);
  const bar = new Bar(scene, GAME_W / 2 - 400, GAME_H / 2 + 20, 800, 34, { paste: 'boudin_eau', trough: true }).set(0);
  const draw = (v) => bar.set(v);
  scene.load.on('progress', draw);
  scene.load.once('complete', () => { scene.load.off('progress', draw); bar.destroy(); name.destroy(); night.destroy(); });
}

// Prénom d'un héros : petite plaque bordée de sa couleur, texte blanc (lisible sur tous les décors).
export function nameTag(scene, name, hero) {
  const t = scene.add.text(0, 0, name, { fontFamily: TITLE_FONT, fontSize: '24px', fontStyle: '700', color: UI.white }).setOrigin(0.5);
  const w = Math.max(74, Math.ceil(t.width) + 38);
  const c = scene.add.container(0, 0, [plate(scene, 0, 0, w, 40, hero), t]);
  c.boxW = w;   // pas « w » : setPosition le remet à zéro
  return c;
}

// Touche de clavier
const KEY_H = 62;
function keycap(scene, x, y, label) {
  const w = Math.max(KEY_H, label.length * 18 + 34);
  const c = scene.add.container(x, y);
  c.add([scene.add.image(w / 2, 0, clayKey(scene, 'touche', w, KEY_H)), scene.add.text(w / 2, -4, label, { fontFamily: TITLE_FONT, fontSize: '28px', fontStyle: '700', color: UI.ink }).setOrigin(0.5)]);
  c.boxW = w;
  return c;
}

// Une ligne de touches, chacune suivie de sa légende : [['A', 'D', 'marcher'], ['W', 'sauter']].
// « + » et « ou » s'écrivent en clair. Rend les objets créés et la largeur de la ligne.
export function keyLine(scene, x, y, items, o = {}) {
  const size = o.size || 24, col = o.color || UI.lilac, gap = o.gap ?? 20, sc = o.keyScale || 1;
  const objs = [];
  let cx = x;
  for (const k of items) {
    const label = k[k.length - 1];
    for (const cap of k.slice(0, -1)) {
      if (cap === '+' || cap === 'ou') {
        const t = scene.add.text(cx + 2, y + 6 * sc, cap, TXT.label(size, UI.white)).setOrigin(0, 0.5);
        objs.push(t); cx += t.width + 10; continue;
      }
      const c = keycap(scene, cx, y + 8 * sc, cap).setScale(sc);
      objs.push(c); cx += (c.boxW + 10) * sc + 4;
    }
    if (label) {
      const t = scene.add.text(cx + 6, y + 6 * sc, label, TXT.label(size, col)).setOrigin(0, 0.5);
      objs.push(t); cx += t.width + 6;
    }
    cx += gap;
  }
  const width = cx - gap - x;
  if (o.center) objs.forEach(ob => { ob.x -= width / 2; });
  return { objs, width };
}

// Légende d'une image du récit : un cartouche à la hauteur du texte, qui grandit vers le haut ; son bas reste à « bottom ».
export function caption(scene, text, bottom) {
  const h = Math.max(120, Math.ceil(text.height) + 62), y = bottom - h / 2;
  text.y = y;
  return panel(scene, GAME_W / 2, y, GAME_W - 240, h, 'cartouche_eau');
}
