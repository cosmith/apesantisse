// Les attaques des boss. Chacune est annoncée au sol avant de frapper : on a le temps de s'écarter (ou de sauter).
// Quel boss fait quoi, et dans quel ordre : universes.js (attacks).
import { sfx } from '../sfx.js';
import { UI } from '../ui/theme.js';
import { clayImage } from '../ui/clay.js';
import { bead } from '../ui/decor.js';
import { beamKey } from '../ui/lights.js';
import { floatText, playFx, burst } from './effects.js';

const ADD = Phaser.BlendModes.ADD, DAMAGE = 5;
const WARN = 0xfff27a;   // les annonces ont toujours la même couleur : celle du boss peut se perdre dans le décor
const RING = 220, BOLT = 640;   // largeur de l'anneau qui annonce une attaque, longueur d'un éclair (images « cible » et « eclair_… »)

// Annonce au sol : un anneau (et une colonne de lumière) là où l'attaque va tomber.
function warnSpot(sc, x, y, w, column = false) {
  const parts = [clayImage(sc, x, y + 4, 'cible').setTint(WARN).setScale(w * 1.25 / RING, Math.min(1, w * 1.25 / RING)).setDepth(9)];
  if (column) parts.push(sc.add.image(x, y, beamKey(sc)).setOrigin(0.5, 1).setTint(WARN).setBlendMode(ADD).setDisplaySize(w, y + 40).setAlpha(0.3).setDepth(9));
  parts.forEach(o => sc.tweens.add({ targets: o, alpha: o.alpha * 0.45, duration: 190, yoyo: true, repeat: -1 }));
  return { destroy: () => parts.forEach(o => { sc.tweens.killTweensOf(o); o.destroy(); }) };
}

// Annonce, puis frappe après un délai (sauf si le combat est fini entre-temps).
function announce(sc, warn, delay, strike) {
  sc.time.delayedCall(delay, () => { warn.destroy(); if (!sc.finished) strike(); });
}

// Un éclair en zigzag, qui change de forme un court instant.
function lightning(sc, x0, y0, x1, y1, color) {
  const bolt = clayImage(sc, (x0 + x1) / 2, (y0 + y1) / 2, 'eclair_1').setTint(color).setDepth(26);
  bolt.setRotation(Math.atan2(x0 - x1, y1 - y0)).setScale(Math.hypot(x1 - x0, y1 - y0) / BOLT);
  let shape = 0;
  sc.time.addEvent({ delay: 55, repeat: 3, callback: () => {
    if (!bolt.scene) return;
    shape++;
    bolt.setTexture('pate_eclair_' + (shape % 2 + 1)).setFlipX(shape % 4 > 1);
  } });
  sc.tweens.add({ targets: bolt, alpha: 0, delay: 210, duration: 200, onComplete: () => bolt.destroy() });
  const column = sc.add.image(x1, y1, beamKey(sc)).setOrigin(0.5, 1).setTint(color).setBlendMode(ADD).setDisplaySize(240, y1 + 40).setAlpha(0.8).setDepth(25);
  sc.tweens.add({ targets: column, alpha: 0, duration: 380, onComplete: () => column.destroy() });
  playFx(sc, 'hit', x1, y1 - 40, 0.9);
  burst(sc, x1, y1 - 20, color, 8);
  sc.cameras.main.shake(140, 0.006);
}

// Un éclair (ou glaçon, comète…) qui tombe là où un joueur se tient.
function strike(sc, boss) {
  const { x } = Phaser.Utils.Array.GetRandom(sc.players), floor = boss.arena.floorY;
  announce(sc, warnSpot(sc, x, floor, 170, true), 1200, () => {
    lightning(sc, boss.x, boss.y + 80, x, floor, boss.color);
    sfx.zap();
    for (const p of sc.players) if (Math.abs(p.x - x) < 80) p.hurt(DAMAGE, x);
  });
}

// Une pluie de boules (feu, rochers, bonbons…) sur les joueurs et ailleurs.
function rain(sc, boss) {
  const { x0, x1 } = boss.arena;
  const spots = sc.players.map(p => p.x);
  for (let i = 0; i < 3; i++) spots.push(Phaser.Math.Between(x0 + 150, x1 - 150));
  spots.forEach((x, i) => {
    const y = groundBelow(sc, boss.arena, x);
    announce(sc, warnSpot(sc, x, y, 130), 900 + i * 120, () => fallingOrb(sc, x, y, boss.color));
  });
  sfx.zap();
}
// Une boule qui tombe, sa traînée derrière elle, et éclate au sol.
function fallingOrb(sc, x, y, color) {
  const ball = clayImage(sc, x, sc.cameras.main.scrollY - 60, 'boule').setTint(color).setDepth(26);
  sc.tweens.add({ targets: ball, scaleX: 0.94, duration: 90, yoyo: true, repeat: -1 });
  sc.tweens.add({ targets: ball, y: y - 22, duration: 430, ease: 'Quad.In', onComplete: () => {
    ball.destroy();
    sfx.boom();
    burst(sc, x, y - 10, color, 8);
    playFx(sc, 'hit', x, y - 30, 0.7);
    const ring = clayImage(sc, x, y + 4, 'cible').setTint(color).setScale(0.4).setDepth(9);
    sc.tweens.add({ targets: ring, scale: 1.3, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
    for (const p of sc.players) if (Math.abs(p.x - x) < 75 && Math.abs(p.y - y) < 160) p.hurt(DAMAGE, x);
  } });
}
// Le dessus du rocher de l'arène qui est en x, sinon le sol.
function groundBelow(sc, arena, x) {
  const rock = sc.L.platforms.find(p => p.t === 'rock' && x >= p.x && x <= p.x + p.w && p.y < arena.floorY && p.x >= arena.x0);
  return rock ? rock.y : arena.floorY;
}

// Une vague au sol qui part du boss vers les deux côtés : il faut sauter par-dessus !
function wave(sc, boss) {
  const { floorY } = boss.arena;
  floatText(sc, boss.x, floorY - 260, 'Sautez !', UI.white, 48);
  announce(sc, warnSpot(sc, boss.x, floorY, 260), 700, () => {
    rollingWave(sc, boss, -1);
    rollingWave(sc, boss, 1);
    sfx.zap();
  });
}
function rollingWave(sc, boss, dir) {
  const { x0, x1, floorY } = boss.arena, color = boss.color;
  const w = clayImage(sc, boss.x, floorY + 14, 'vague').setTint(color).setOrigin(dir > 0 ? 0.74 : 0.26, 1).setFlipX(dir < 0).setScale(0.9).setDepth(26);
  sc.tweens.add({ targets: w, scaleY: 1.06, scaleX: 0.84, duration: 150, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  let lastDust = 0;
  sc.tweens.add({
    targets: w, x: dir > 0 ? x1 + 60 : x0 - 60, duration: Math.abs((dir > 0 ? x1 : x0) - boss.x) / 0.55,
    onUpdate: () => {
      for (const p of sc.players) if (Math.abs(p.x - w.x) < 60 && p.body.bottom > floorY - 60) p.hurt(DAMAGE, w.x - dir * 50);
      if (sc.time.now - lastDust <= 90) return;
      lastDust = sc.time.now;
      playFx(sc, 'puff', w.x - dir * 70, floorY - 22, 0.42);
      const d = bead(sc, w.x - dir * 30, floorY - 30 - Math.random() * 120, color).setScale(0.6).setDepth(25);
      sc.tweens.add({ targets: d, x: d.x - dir * 70, y: d.y - 30, alpha: 0, scale: 0.12, duration: 420, onComplete: () => d.destroy() });
    },
    onComplete: () => { sc.tweens.killTweensOf(w); w.destroy(); },
  });
}

export const ATTACKS = { strike, rain, wave };
