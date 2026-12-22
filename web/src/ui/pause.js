import { GAME_W, GAME_H, COSTS, KEY_HELP, PLANK_KEYS } from '../config.js';
import { UI, TXT } from './theme.js';
import { panel, button, title, keyLine } from './widgets.js';

// L'écran de pause d'un niveau, avec les touches de chaque joueur. Renvoie une fonction qui le referme.
export function openPause(scene, { onResume, onQuit }) {
  const cx = GAME_W / 2, left = cx - 620, objs = [];
  const fix = (o) => { objs.push(o.setScrollFactor(0).setDepth(400)); };
  const keys = (y, items) => keyLine(scene, left, y, items).objs.forEach(fix);
  fix(scene.add.rectangle(0, 0, GAME_W, GAME_H, 0x120830, 0.72).setOrigin(0));
  fix(panel(scene, cx, 540, 1420, 760, { accent: UI.cyan, radius: 60 }));
  fix(title(scene, cx, 254, 'Pause', 84));
  scene.players.forEach((p, i) => {
    const y = 372 + i * 146;
    fix(scene.add.text(left, y - 52, p.playerName, TXT.label(34, p.color.css)).setOrigin(0, 0.5));
    keys(y, KEY_HELP[i]);
  });
  keys(630, [[...PLANK_KEYS, `poser une planche (${COSTS.plank.wood} bois)`]]);
  keys(712, [['M', 'musique'], ['Échap', 'reprendre']]);
  fix(button(scene, cx - 250, 836, 'Reprendre (Échap)', onResume, { size: 32 }));
  fix(button(scene, cx + 270, 836, 'Carte (Espace)', onQuit, { size: 32, kind: 'lilac' }));
  return () => objs.forEach(o => o.destroy());
}
