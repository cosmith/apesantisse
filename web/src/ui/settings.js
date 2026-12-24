import { GAME_W, GAME_H, HEROES, KEY_HELP, PLANK_KEYS } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { UI, TXT } from './theme.js';
import { veil, panel, button, title, keyLine, fit } from './widgets.js';
import { clayImage } from './clay.js';
import { isFullscreen, toggleFullscreen } from './fullscreen.js';

const DEPTH = 100;

// Bouton engrenage, en haut à droite de la carte.
export function gearButton(scene, onClick) {
  const b = clayImage(scene, GAME_W - 76, 70, 'engrenage').setDepth(45).setScrollFactor(0).setInteractive({ useHandCursor: true });
  b.on('pointerover', () => scene.tweens.add({ targets: b, scale: 1.1, angle: 45, duration: 220, ease: 'Sine.Out' }));
  b.on('pointerout', () => scene.tweens.add({ targets: b, scale: 1, angle: 0, duration: 220, ease: 'Sine.Out' }));
  b.on('pointerdown', onClick);
}

// L'écran des paramètres : musique, plein écran, histoire, prénoms, et les touches de chaque joueur.
// Renvoie une fonction qui le referme.
export function openSettings(scene, { onClose, onStory, onQuit }) {
  let objs = [];
  const close = () => { objs.forEach(o => o.destroy()); objs = []; };
  const redraw = () => { close(); draw(); };   // les boutons disent l'état du moment
  const add = (o, depth = DEPTH + 2) => { objs.push(o.setScrollFactor(0).setDepth(depth)); };
  const cx = GAME_W / 2, cy = GAME_H / 2, left = cx - 610;
  const option = (side, y, label, kind, onClick) => add(button(scene, cx + side * 310, y, label, onClick, { size: 30, h: 76, w: 580, kind }));
  const keys = (x, y, items, gap) => keyLine(scene, x, y, items, { keyScale: 0.72, size: 22, gap }).objs.forEach(o => add(o));

  function draw() {
    add(veil(scene).setInteractive(), DEPTH);
    add(panel(scene, cx, cy, 1420, 840), DEPTH + 1);
    add(title(scene, cx, cy - 318, 'Paramètres', 76));
    option(-1, cy - 200, `Musique : ${music.muted ? 'coupée' : 'allumée'}`, 'eau', () => { music.toggle(); redraw(); });
    option(1, cy - 200, isFullscreen() ? 'Quitter le plein écran' : 'Plein écran', 'eau', () => {
      toggleFullscreen();
      scene.time.delayedCall(350, () => { if (objs.length) redraw(); });
    });
    option(-1, cy - 104, 'Revoir l\'histoire', 'lilas', onStory);
    option(1, cy - 104, 'Prénoms ou nouvelle partie', 'rose', onQuit);
    // les touches, dessinées comme sur le clavier
    add(title(scene, cx, cy - 12, 'Les touches', 42));
    HEROES.forEach((h, i) => {
      const y = cy + 58 + i * 74;
      add(fit(scene.add.text(left, y + 4, State.d.names[i], TXT.label(28, UI[h.id])).setOrigin(0, 0.5), 206));
      keys(left + 222, y, KEY_HELP[i], 16);
    });
    keys(left, cy + 206, [[...PLANK_KEYS, 'poser une planche'], ['M', 'musique'], ['Échap', 'pause']], 30);
    add(button(scene, cx, cy + 322, 'Fermer (Échap)', onClose, { size: 32, h: 78 }));
  }
  draw();
  return close;
}
