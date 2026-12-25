import { sfx } from '../sfx.js';
import { GAME_W } from '../config.js';
import { State } from '../state.js';
import { addIcon } from '../icons.js';
import { UI, TXT } from './theme.js';
import { veil, panel, plate, button, title, fit } from './widgets.js';
import { clayImage } from './clay.js';
import { rays, sparkles } from './decor.js';

const D = 300;   // au-dessus de tout le niveau

// L'écran de victoire d'un niveau : le cristal, le nouveau pouvoir, les résultats, et la suite (la carte, ou la fin de l'histoire).
export function showVictory(scene) {
  const { U } = scene, [a, b] = scene.players.map(p => p.playerName);
  const found = State.d.done.length, last = found >= 10;
  const cx = GAME_W / 2;
  const fix = (o) => o.setScrollFactor(0).setDepth(D);
  scene.dialog.hush();
  fix(veil(scene, 0.8));
  fix(panel(scene, cx, 560, 1240, 820));
  fix(rays(scene, cx, 220).setScale(0.92));
  const crystal = fix(addIcon(scene, cx, 220, ['i2', U.crystal]).setScale(0.2));
  scene.tweens.add({ targets: crystal, scale: 1.6, duration: 700, ease: 'Back.Out' });
  scene.tweens.add({ targets: crystal, y: 206, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 700 });
  sparkles(scene, 30, { x: cx - 600, y: 150, w: 1200, h: 800 }, D + 1).forEach(s => s.setScrollFactor(0));
  fix(fit(title(scene, cx, 424, `Bravo ${a} et ${b} !`, 84), 1160));
  fix(scene.add.text(cx, 500, `Cristal de gravité récupéré : ${U.name} (${found} / 10)`, TXT.label(38, UI.cyan)).setOrigin(0.5));
  if (U.power) {
    // la plaque prend la hauteur du texte (une ou deux lignes)
    const text = scene.add.text(cx, 606, `Nouveau pouvoir : ${U.power.name} !\n${U.power.text}`, { ...TXT.label(28, UI.white), wordWrap: { width: 980 }, lineSpacing: 2 }).setOrigin(0.5);
    fix(plate(scene, cx, 606, 1060, Math.max(84, Math.ceil(text.height) + 26), 'rose'));
    fix(text).setDepth(D + 1);
  }

  // trois pastilles de résultats, chacune bien centrée
  const secs = Math.round((scene.time.now - scene.startTime) / 1000);
  const result = (i, addImage, value, label) => {
    const x = cx - 380 + i * 380, y = 740;
    fix(plate(scene, x, y, 330, 96, 'or'));
    const v = fix(scene.add.text(0, y - 18, value, TXT.label(36, UI.gold)).setOrigin(0, 0.5));
    const l = fix(scene.add.text(0, y + 19, label, TXT.label(20, UI.lilac)).setOrigin(0, 0.5));
    const total = 54 + 14 + Math.max(v.width, l.width), x0 = x - total / 2;
    fix(addImage(x0 + 27, y).setScale(0.42));
    v.x = l.x = x0 + 68;
    return v;
  };
  // les pièces gagnées dans ce niveau défilent, avec leur son
  const coins = result(0, (x, y) => addIcon(scene, x, y, 'coin'), `${scene.earned}`, 'pièces gagnées');
  let heard = 0;
  coins.setText('0');
  scene.tweens.addCounter({ from: 0, to: 1, delay: 700, duration: 800, onUpdate: (c) => {
    const k = c.getValue();
    coins.setText(String(Math.round(scene.earned * k)));
    if (scene.earned && Math.floor(k * 8) > heard) { heard++; sfx.coin(); }
  } });
  result(1, (x, y) => addIcon(scene, x, y, 'star'), `${scene.kills}`, 'monstres');
  result(2, (x, y) => clayImage(scene, x, y, 'horloge'), `${Math.floor(secs / 60)} min ${String(secs % 60).padStart(2, '0')}`, 'temps');

  let leaving = false;
  const go = () => {
    if (leaving) return;
    leaving = true;
    scene.cameras.main.fadeOut(400);
    scene.time.delayedCall(420, () => scene.scene.start(last ? 'Ending' : 'Map', { market: !last }));
  };
  const btn = fix(button(scene, cx, 872, last ? 'La fin de l\'histoire ! (Entrée)' : 'Au marché ! (Entrée)', go, { size: 36 }));
  scene.tweens.add({ targets: btn, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  scene.input.keyboard.once('keydown-ENTER', go);
}
