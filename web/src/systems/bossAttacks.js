// Les attaques des boss. Chacune est annoncée au sol avant de frapper : on a le temps de s'écarter (ou de sauter).
// Quel boss fait quoi, et dans quel ordre : universes.js (attacks).
import { sfx } from '../sfx.js';
import { UI } from '../ui/theme.js';
import { orbKey, coreKey, waveKey, beamKey, glowKey } from '../ui/props.js';
import { floatText, playFx, burst } from './effects.js';

const ADD = Phaser.BlendModes.ADD, DAMAGE = 5;

// Annonce au sol : un halo (et une colonne de lumière) là où l'attaque va tomber.
function warnSpot(sc, x, y, color, w, column = false) {
  const parts = [sc.add.image(x, y, glowKey(sc)).setTint(color).setBlendMode(ADD).setDisplaySize(w * 1.5, 56).setAlpha(0.75).setDepth(9)];
  if (column) parts.push(sc.add.image(x, y, beamKey(sc)).setOrigin(0.5, 1).setTint(color).setBlendMode(ADD).setDisplaySize(w, y + 40).setAlpha(0.3).setDepth(9));
  parts.forEach(o => sc.tweens.add({ targets: o, alpha: o.alpha * 0.45, duration: 150, yoyo: true, repeat: -1 }));
  return { destroy: () => parts.forEach(o => { sc.tweens.killTweensOf(o); o.destroy(); }) };
}

// Annonce, puis frappe après un délai (sauf si le combat est fini entre-temps).
function announce(sc, warn, delay, strike) {
  sc.time.delayedCall(delay, () => { warn.destroy(); if (!sc.finished) strike(); });
}

// Un éclair en zigzag qui tremble un court instant.
function lightning(sc, x0, y0, x1, y1, color) {
  const between = Phaser.Math.Between;
  const g = sc.add.graphics().setDepth(26);
  const draw = () => {
    if (!g.scene) return;
    g.clear();
    const n = Math.max(4, Math.round((y1 - y0) / 80)), pts = [{ x: x0, y: y0 }];
    for (let i = 1; i < n; i++) { const t = i / n; pts.push({ x: x0 + (x1 - x0) * t + between(-36, 36), y: y0 + (y1 - y0) * t }); }
    pts.push({ x: x1, y: y1 });
    g.lineStyle(20, color, 0.6).strokePoints(pts);
    for (const q of pts) g.fillStyle(color, 0.6).fillCircle(q.x, q.y, 10);
    g.lineStyle(8, 0xffffff, 1).strokePoints(pts);
    for (const q of pts) g.fillStyle(0xffffff, 1).fillCircle(q.x, q.y, 4);
    const k = pts[Math.floor(n / 2)];
    g.lineStyle(4, 0xffffff, 0.9).strokePoints([k, { x: k.x + between(-80, 80), y: k.y + 60 }, { x: k.x + between(-130, 130), y: k.y + 125 }]);
  };
  draw();
  sc.time.addEvent({ delay: 55, repeat: 3, callback: draw });
  sc.tweens.add({ targets: g, alpha: 0, delay: 210, duration: 200, onComplete: () => g.destroy() });
  const column = sc.add.image(x1, y1, beamKey(sc)).setOrigin(0.5, 1).setTint(color).setBlendMode(ADD).setDisplaySize(240, y1 + 40).setAlpha(0.8).setDepth(25);
  const flash = sc.add.image(x1, y1 - 20, glowKey(sc)).setTint(0xffffff).setBlendMode(ADD).setScale(0.5).setDepth(27);
  sc.tweens.add({ targets: column, alpha: 0, duration: 380, onComplete: () => column.destroy() });
  sc.tweens.add({ targets: flash, alpha: 0, scale: 1.3, duration: 320, onComplete: () => flash.destroy() });
  playFx(sc, 'hit', x1, y1 - 40, 0.9, color);
  sc.cameras.main.shake(140, 0.006);
}

// Un éclair (ou glaçon, comète…) qui tombe là où un joueur se tient.
function strike(sc, boss) {
  const { x } = Phaser.Utils.Array.GetRandom(sc.players), floor = boss.arena.floorY;
  announce(sc, warnSpot(sc, x, floor, boss.color, 170, true), 1200, () => {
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
    announce(sc, warnSpot(sc, x, y, boss.color, 130), 900 + i * 120, () => fallingOrb(sc, x, y, boss.color));
  });
  sfx.zap();
}
// Une boule lumineuse qui tombe avec sa traînée et éclate au sol.
function fallingOrb(sc, x, y, color) {
  const ball = sc.add.container(x, sc.cameras.main.scrollY - 60).setDepth(26);
  ball.add(sc.add.image(0, -50, beamKey(sc)).setOrigin(0.5, 1).setTint(color).setBlendMode(ADD).setDisplaySize(70, 220).setAlpha(0.7));
  ball.add(sc.add.image(0, 0, orbKey(sc)).setTint(color).setBlendMode(ADD).setScale(1.25));
  ball.add(sc.add.image(0, 0, coreKey(sc)).setTint(color));
  ball.add(sc.add.image(-7, -8, orbKey(sc)).setScale(0.22).setAlpha(0.9));
  sc.tweens.add({ targets: ball, y: y - 22, duration: 430, ease: 'Quad.In', onComplete: () => {
    ball.destroy();
    burst(sc, x, y - 10, color, 8);
    playFx(sc, 'hit', x, y - 30, 0.7, color);
    const ring = sc.add.image(x, y, glowKey(sc)).setTint(color).setBlendMode(ADD).setDisplaySize(90, 30).setDepth(9);
    sc.tweens.add({ targets: ring, displayWidth: 300, displayHeight: 70, alpha: 0, duration: 320, onComplete: () => ring.destroy() });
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
  announce(sc, warnSpot(sc, boss.x, floorY, boss.color, 260), 700, () => {
    rollingWave(sc, boss, -1);
    rollingWave(sc, boss, 1);
    sfx.zap();
  });
}
function rollingWave(sc, boss, dir) {
  const { x0, x1, floorY } = boss.arena, color = boss.color;
  const crest = (depth) => sc.add.image(boss.x, floorY + 14, waveKey(sc)).setOrigin(dir > 0 ? 0.74 : 0.26, 1).setFlipX(dir < 0).setScale(0.9).setDepth(depth);
  const w = crest(26).setTint(color);
  const shine = crest(26.1).setBlendMode(ADD).setAlpha(0.55);
  const halo = sc.add.image(boss.x, floorY - 80, glowKey(sc)).setTint(color).setBlendMode(ADD).setScale(0.9, 1.25).setAlpha(0.5).setDepth(25.5);
  sc.tweens.add({ targets: [w, shine], scaleY: 1.06, scaleX: 0.84, duration: 150, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  let lastDust = 0;
  sc.tweens.add({
    targets: w, x: dir > 0 ? x1 + 60 : x0 - 60, duration: Math.abs((dir > 0 ? x1 : x0) - boss.x) / 0.55,
    onUpdate: () => {
      shine.x = w.x; halo.x = w.x + dir * 20;
      for (const p of sc.players) if (Math.abs(p.x - w.x) < 60 && p.body.bottom > floorY - 60) p.hurt(DAMAGE, w.x - dir * 50);
      if (sc.time.now - lastDust <= 90) return;
      lastDust = sc.time.now;
      playFx(sc, 'puff', w.x - dir * 70, floorY - 22, 0.42);
      const d = sc.add.image(w.x - dir * 30, floorY - 30 - Math.random() * 120, 'spark').setTint(color).setBlendMode(ADD).setScale(0.9).setAlpha(0.9).setDepth(25);
      sc.tweens.add({ targets: d, x: d.x - dir * 70, y: d.y - 30, alpha: 0, scale: 0.2, duration: 420, onComplete: () => d.destroy() });
    },
    onComplete: () => { const parts = [w, shine, halo]; sc.tweens.killTweensOf(parts); parts.forEach(o => o.destroy()); },
  });
}

export const ATTACKS = { strike, rain, wave };
