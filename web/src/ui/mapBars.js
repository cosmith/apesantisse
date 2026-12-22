import { GAME_W, GAME_H } from '../config.js';
import { State } from '../state.js';
import { addIcon } from '../icons.js';
import { UI, TXT } from './theme.js';
import { pillKey, keyLine } from './widgets.js';

const even = (w) => Math.ceil(w / 20) * 20;
const behind = (o) => o.setScrollFactor(0).setDepth(40), inFront = (o) => o.setScrollFactor(0).setDepth(41);

// Bandeau d'équipe en haut de la carte : il prend la largeur de ce qu'il contient.
export function teamBar(scene) {
  const d = State.d, y = 60;
  const names = scene.add.text(0, y, `${d.names[0]} et ${d.names[1]}`, TXT.label(28, UI.white)).setOrigin(0, 0.5);
  const parts = [names];
  let x = names.width + 44;
  const chip = (icon, value, color) => {
    const t = scene.add.text(x + 46, y, value, TXT.label(28, color)).setOrigin(0, 0.5);
    parts.push(addIcon(scene, x + 20, y, icon).setScale(0.32), t);
    x += 46 + t.width + 36;
  };
  chip('crystal', `${d.done.length} / 10`, UI.cyan);
  chip('star', `Niveau ${d.level}`, UI.white);
  chip('coin', `${d.gold}`, UI.gold);
  chip('wood', `${d.wood}`, '#f3cf9a');
  chip('nail', `${d.nails}`, UI.nail);
  const width = x - 36;
  behind(scene.add.image(GAME_W / 2, y, pillKey(scene, even(width + 96), 72, UI.gold)));
  parts.forEach(o => { o.x += GAME_W / 2 - width / 2; inFront(o); });
}

// Aide en bas de l'écran, avec les touches dessinées.
export function helpBar(scene) {
  const keys = keyLine(scene, GAME_W / 2, GAME_H - 50, [['Tab', 'ou', 'Entrée', 'entrer dans un lieu'], ['Échap', 'paramètres']], { center: true, keyScale: 0.62, size: 22, color: UI.white, gap: 36 });
  behind(scene.add.image(GAME_W / 2, GAME_H - 46, pillKey(scene, even(keys.width + 80), 60, UI.lilac)));
  keys.objs.forEach(inFront);
}
