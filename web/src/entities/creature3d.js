// Ce que les monstres et les boss en 3D ont en commun : leurs feuilles, leurs animations, leur taille et leur corps physique.
// Leurs fiches sont dans creatures3d.js. À l'écran, le point (x, y) d'une créature est le milieu de son corps.
import { CREATURES3D } from '../creatures3d.js';

const sheetKey = (c, i = 0) => `creature_${c.id}_${i}`;
export const animKey = (c, name) => `creature_${c.id}_${name}`;

const creaturesOf = (uid) => Object.keys(CREATURES3D).filter(k => k.startsWith(uid + ':')).map(k => CREATURES3D[k]);
// Pour art.js : les feuilles à charger pour un univers, et les animations à créer.
export const creatureSheets = (uid) => creaturesOf(uid).flatMap(c => c.sheets.map((file, i) => [sheetKey(c, i), file, ...c.cell]));
export const creatureAnims = (uid) => creaturesOf(uid).flatMap(c => Object.entries(c.anims).map(([name, [sheet, start, count, fps, loop]]) =>
  [animKey(c, name), sheetKey(c, sheet), start, start + count - 1, fps, loop ? -1 : 0]));

// La fiche d'une créature ('ciel:0', 'ciel:boss'), ou null si ses images ne sont pas là : elle prend alors sa forme provisoire.
export function creature3d(scene, key) {
  const c = CREATURES3D[key];
  if (!c || !c.sheets.every((_, i) => scene.textures.exists(sheetKey(c, i)))) return null;
  const [left, top, width, h] = c.body, height = c.flies ? h : -top;   // le corps de ce qui marche descend jusqu'au sol
  return { ...c, texture: sheetKey(c), box: { left, top, width, height }, middle: top + height / 2 };
}

// Tourne la créature : l'image est retournée autour de son ancre, et le corps physique avec elle.
export function turn(sprite, c, toLeft) {
  const [w, h] = c.cell, ax = toLeft ? w - c.anchor[0] * w : c.anchor[0] * w, ay = c.anchor[1] * h, { left, top, width, height } = c.box;
  sprite.setFlipX(toLeft).setOrigin(ax / w, (ay + c.middle) / h);
  if (sprite.body) sprite.body.setSize(width, height, false).setOffset(toLeft ? ax - left - width : ax + left, ay + top);
}

// Hauteurs à l'écran, comptées depuis (x, y) : le haut du dessin, et le point le plus bas quand la créature est assommée.
export const topOf = (c) => (c.top - c.middle) * c.scale;
export const bottomOf = (c) => ((c.flies ? c.bottom : 0) - c.middle) * c.scale;
