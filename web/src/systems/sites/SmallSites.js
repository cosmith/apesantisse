import { COSTS } from '../../config.js';
import { sfx } from '../../sfx.js';
import { addIcon, ICON_SIZE } from '../../icons.js';
import { UI, TINT } from '../../ui/theme.js';
import { glowKey } from '../../ui/props.js';
import { floatText, playFx } from '../effects.js';
import { BuildSite } from './BuildSite.js';

// Petit chantier : l'objet est une grande icône, qui apparaît de bas en haut à mesure qu'on pose les pièces.
// at : { x, y (sol), signX }.
class SmallSite extends BuildSite {
  constructor(scene, at, icon, scale, o) {
    super(scene, { signX: at.signX, y: at.y, icon, ...o });
    this.at = at;
    const add = (depth) => addIcon(scene, at.x, at.y + 14, icon).setOrigin(0.5, 0.92).setScale(scale).setDepth(depth);
    this.ghost(add(6.4));
    this.object = add(6.5);
    this.piece();
    this.refreshTag();
  }
  center() { return { x: this.at.x, y: this.at.y - 70 }; }
  zone() { const x0 = this.at.signX - 80; return new Phaser.Geom.Rectangle(x0, this.at.y - 190, this.at.x + 80 - x0, 200); }
  piece() { const k = this.got / this.need; this.object.setCrop(0, ICON_SIZE * (1 - k), ICON_SIZE, ICON_SIZE * k); }
  built() { this.object.setCrop(); }
}

// Tremplin : on marche dessus et on saute très haut.
export class SpringSite extends SmallSite {
  constructor(scene, sp) {
    super(scene, sp, 'spring', 1.3, { ...COSTS.spring, doneText: 'Tremplin construit !' });
    this.cool = [0, 0];
  }
  spot(i) { return { x: this.at.x + (i % 2 ? 26 : -26), y: this.at.y - 26 - i * 9 }; }
  built() {
    super.built();
    this.scene.say('Un tremplin ! Marchez dessus pour sauter très haut.', 3500);
  }
  update(time, delta, players) {
    if (!this.done) return;
    const { x, y } = this.at, sc = this.scene, pad = this.object;
    for (const p of players) {
      if (p.flying || p.stunned || time < this.cool[p.index]) continue;
      const feet = p.body.bottom;
      if (Math.abs(p.x - x) > 66 || feet < y - 100 || feet > y + 8 || p.body.velocity.y < 0) continue;
      this.cool[p.index] = time + 500;
      p.body.setVelocityY(-1290);
      p.boostUntil = time + 900;
      p.friendBelow = null;
      sfx.spring();
      playFx(sc, 'puff', x, y - 30, 0.6);
      sc.tweens.add({ targets: pad, scaleY: 0.9, duration: 70, yoyo: true, ease: 'Quad.Out', onComplete: () => sc.tweens.add({ targets: pad, scaleY: { from: 1.55, to: 1.3 }, duration: 260, ease: 'Bounce.Out' }) });
    }
  }
}

// Feu de camp : rend des PV aux héros qui restent à côté.
export class FireSite extends SmallSite {
  constructor(scene, f) {
    super(scene, f, 'campfire', 1.1, { ...COSTS.fire, doneText: 'Feu de camp allumé !' });
    this.lastHeal = 0; this.lastEmber = 0;
    this.glow = scene.add.image(f.x, f.y - 50, glowKey(scene)).setTint(0xffa040).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1).setAlpha(0).setDepth(6.3);
  }
  spot(i) { return { x: this.at.x + (i - 1) * 26, y: this.at.y - 24 }; }
  built() {
    super.built();
    const sc = this.scene;
    sfx.fire();
    sc.tweens.add({ targets: this.glow, alpha: { from: 0.3, to: 0.55 }, scale: { from: 1.05, to: 1.25 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    sc.tweens.add({ targets: this.object, scaleX: 1.14, scaleY: 1.06, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    sc.say('Un bon feu de camp ! Restez à côté : il vous rend des PV.', 3800);
  }
  update(time, delta, players) {
    if (!this.done) return;
    const { x, y } = this.at;
    if (time - this.lastEmber > 260) { this.lastEmber = time; this.ember(x, y - 70); }
    if (time - this.lastHeal < 1000) return;
    this.lastHeal = time;
    for (const p of players) {
      if (p.hp <= 0 || p.hp >= p.maxHp || Math.abs(p.x - x) > 240 || Math.abs(p.y - y) > 220) continue;
      const got = p.heal(2);
      if (got > 0) floatText(this.scene, p.x, p.y - 110, `+${got} PV`, UI.heal, 24);
    }
  }
  // Une braise qui s'envole.
  ember(x, y) {
    const sc = this.scene;
    const e = sc.add.image(x + (Math.random() - 0.5) * 50, y, 'spark').setTint(Math.random() < 0.5 ? TINT.gold : 0xff8a3a).setScale(0.5 + Math.random() * 0.5).setDepth(6.6).setBlendMode(Phaser.BlendModes.ADD);
    sc.tweens.add({ targets: e, y: e.y - 110 - Math.random() * 70, x: e.x + (Math.random() - 0.5) * 60, alpha: 0, duration: 900 + Math.random() * 500, onComplete: () => e.destroy() });
  }
}
