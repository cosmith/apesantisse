// Petits effets d'un niveau : textes qui s'envolent, billes, éclats de bois.
import { UI, TXT } from '../ui/theme.js';
import { clayImage } from '../ui/clay.js';
import { bead } from '../ui/decor.js';

export function floatText(scene, x, y, text, color = UI.white, size = 34) {
  const t = scene.add.text(x, y, text, TXT.label(size, color)).setOrigin(0.5).setDepth(60);
  scene.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1100, ease: 'Sine.Out', onComplete: () => t.destroy() });
}

// Effet animé de la planche « effets » : hit, puff, sparkle ou magic.
export function playFx(scene, name, x, y, scale = 0.8) {
  const s = scene.add.sprite(x, y, 'effets').setScale(scale).setDepth(45);
  s.play('fx_' + name);
  s.once('animationcomplete', () => s.destroy());
}

// Un éclair blanc sur ce qui vient d'être touché.
export function flash(sprite, ms = 70) {
  sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
  sprite.scene.time.delayedCall(ms, () => sprite.active && sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
}

// n billes qui partent dans tous les sens.
export function burst(scene, x, y, tint, n) {
  for (let i = 0; i < n; i++) {
    const s = bead(scene, x, y, tint).setDepth(40).setScale(Phaser.Math.FloatBetween(0.4, 0.8));
    const a = Math.random() * Math.PI * 2, d = Phaser.Math.Between(60, 200);
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.12, duration: Phaser.Math.Between(400, 800), onComplete: () => s.destroy() });
  }
}

// Éclats de bois qui volent.
export function chips(scene, x, y, n = 5) {
  for (let i = 0; i < n; i++) {
    const s = clayImage(scene, x, y, 'eclat').setDepth(41).setAngle(Math.random() * 360).setScale(0.7 + Math.random() * 0.6);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 60 + Math.random() * 90;
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 50, angle: s.angle + 300, alpha: 0, duration: 450 + Math.random() * 250, ease: 'Quad.Out', onComplete: () => s.destroy() });
  }
}
