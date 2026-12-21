import { TUNING as T } from '../config.js';
import { sfx } from '../sfx.js';
import { treePlaceholder } from '../assets.js';
import { icon } from '../art.js';
import { State } from '../state.js';
import { UI, TXT, pillKey, glowKey } from '../ui/theme.js';
import { pedestalKey, stallBackKey, stallFrontKey } from '../ui/props.js';
import { chips } from './Build.js';

// Tout ce qu'on peut frapper avec la hache en dehors des monstres et des chantiers.
// Chaque objet a getBounds() et onHit(joueur).

// Arbre : deux coups de hache (un seul avec la scie) et il donne des bûches. Il repousse un peu plus tard.
export class Tree {
  constructor(scene, x, y) {
    this.scene = scene;
    const A = scene.A;
    this.art = !!A.arbre;
    this.sprite = this.art
      ? scene.add.image(x, y + 10, A.arbre).setOrigin(0.5, A.origin.arbre).setScale(0.95).setDepth(5)
      : scene.add.image(x, y, treePlaceholder(scene, scene.U)).setOrigin(0.5, 1).setScale(0.9).setDepth(5);
    if (this.art && this.sprite.displayHeight > 420) this.sprite.setScale(0.95 * 420 / this.sprite.displayHeight);
    this.look = { key: this.sprite.texture.key, ox: 0.5, oy: this.sprite.originY, scale: this.sprite.scale };
    this.hits = 0;
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite, A = sc.A, saw = State.tool('scie');
    this.hits++;
    sfx.chop();
    sc.tweens.add({ targets: s, angle: { from: -6, to: 0 }, duration: 160, ease: 'Sine.Out' });
    sc.playFx('hit', s.x, s.y - 100, 0.5);
    chips(sc, s.x, s.y - 90, 4);
    if (this.hits < (saw ? 1 : 2)) return;
    this.active = false;
    sc.loot.spawnBurst('wood', s.x, s.y - 140, saw ? 3 : 2, 80);
    sc.tweens.add({ targets: s, alpha: 0, angle: 80, duration: 400, onComplete: () => {
      if (this.art && A.souche) s.setTexture(A.souche).setOrigin(0.5, A.origin.souche).setScale(0.55).setAngle(0).setAlpha(1);
      else if (this.art) s.setVisible(false);
      else s.setTexture('stump').setAngle(0).setAlpha(1);
    } });
    sc.time.delayedCall(24000, () => this.regrow());
  }
  // L'arbre repousse : on ne peut jamais manquer de bois pour finir un chantier.
  regrow() {
    const sc = this.scene, s = this.sprite, k = this.look;
    if (!s.scene) return;
    s.setVisible(true).setTexture(k.key).setOrigin(k.ox, k.oy).setAngle(0).setAlpha(1).setScale(k.scale * 0.2);
    sc.tweens.add({ targets: s, scale: k.scale, duration: 700, ease: 'Back.Out' });
    sc.playFx('sparkle', s.x, s.y - 120, 0.7);
    this.hits = 0;
    this.active = true;
  }
}

// Levier (en haut de la courte échelle).
export class Lever {
  constructor(scene, x, y, onPull) {
    this.scene = scene;
    const [t, f] = icon(scene, 'lever');
    this.painted = t === 'icones2';
    this.sprite = this.painted
      ? scene.add.image(x, y + 12, t, f).setOrigin(0.5, 0.86).setScale(0.95).setDepth(6)
      : scene.add.image(x, y, 'lever_off').setOrigin(0.5, 1).setScale(0.8).setDepth(6);
    this.glow = scene.add.image(x, y - 50, glowKey(scene)).setTint(0x62f3e4).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setAlpha(0.3).setDepth(5.9);
    scene.tweens.add({ targets: this.glow, alpha: 0.55, scale: 0.68, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.onPull = onPull;
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit(p) {
    const sc = this.scene;
    this.active = false;
    if (this.painted) {
      sc.tweens.add({ targets: this.sprite, scaleX: -0.95, duration: 160, ease: 'Back.Out' });
    } else this.sprite.setTexture('lever_on');
    sc.tweens.killTweensOf(this.glow);
    this.glow.setTint(0x6df0a0).setAlpha(0.7);
    sc.tweens.add({ targets: this.glow, alpha: 0, scale: 1.4, duration: 700 });
    if (p && p.playSpecial) p.playSpecial('lever', 450);
    sfx.lever();
    this.onPull();
  }
}

// Étal du marchand ambulant (au milieu de certains niveaux).
export class Stall {
  constructor(scene, x, y, onOpen) {
    this.scene = scene;
    this.onOpen = onOpen;
    scene.add.image(x, y + 6, stallBackKey(scene)).setOrigin(0.5, 1).setDepth(4.8);
    if (scene.textures.exists('marchand')) {
      const m = scene.add.image(x, y - 150, 'marchand', 0).setScale(0.62).setDepth(4.9);
      scene.tweens.add({ targets: m, y: y - 158, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    }
    scene.add.image(x, y + 6, stallFrontKey(scene)).setOrigin(0.5, 1).setDepth(5);
    const [t, f] = icon(scene, 'sack');
    scene.add.image(x - 96, y - 130, t, f).setScale(0.5).setDepth(5.1);
    const [t2, f2] = icon(scene, 'life');
    scene.add.image(x + 96, y - 132, t2, f2).setScale(0.42).setDepth(5.1);
    const tag = scene.add.container(x, y - 352).setDepth(6);
    tag.add(scene.add.image(0, 0, pillKey(scene, 230, 52, UI.gold)));
    tag.add(scene.add.text(0, 0, 'Marchand', TXT.label(28, UI.gold)).setOrigin(0.5));
    scene.tweens.add({ targets: tag, y: y - 360, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.zone = new Phaser.Geom.Rectangle(x - 150, y - 300, 300, 300);
    this.active = true;
  }
  getBounds() { return this.zone; }
  onHit() { this.onOpen(); }
}

// Cristal du boss : reste allumé un court moment après un coup.
export class CrystalSwitch {
  constructor(scene, x, y, onLit) {
    this.scene = scene;
    this.x = x; this.y = y;
    this.base = scene.add.image(x, y + 8, pedestalKey(scene)).setOrigin(0.5, 1).setDepth(6);
    this.glow = scene.add.image(x, y - 108, glowKey(scene)).setTint(0x62f3e4).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0).setDepth(6.1);
    const [t, f] = icon(scene, 'crystal');
    this.sprite = scene.add.image(x, y - 50, t, f).setOrigin(0.5, 1).setScale(0.92).setDepth(6.2);
    this.zone = new Phaser.Geom.Rectangle(x - 62, y - 170, 124, 170);
    this.litUntil = 0;
    this.wasLit = false;
    this.onLit = onLit;
    this.active = true;
    this.ring = scene.add.graphics().setDepth(7);
  }
  get lit() { return this.scene.time.now < this.litUntil; }
  getBounds() { return this.zone; }
  onHit() {
    const sc = this.scene;
    this.litUntil = sc.time.now + T.switchWindowMs;
    sfx.lever();
    sc.playFx('sparkle', this.x, this.y - 110, 0.7);
    sc.tweens.add({ targets: this.sprite, scale: { from: 1.15, to: 0.92 }, duration: 220, ease: 'Back.Out' });
    this.onLit();
  }
  reset() { this.litUntil = 0; }
  update(time) {
    const lit = this.lit;
    // éteint : sombre et immobile. Allumé : brillant, avec un halo et un anneau qui se vide.
    this.sprite.setTint(lit ? 0xffffff : 0x7a70b0);
    this.sprite.y = this.y - 50 + (lit ? Math.sin(time / 130) * 5 : Math.sin(time / 600 + this.x) * 3);
    this.glow.setAlpha(lit ? 0.6 + Math.sin(time / 110) * 0.2 : 0.12);
    this.ring.clear();
    if (!lit) return;
    const left = (this.litUntil - time) / T.switchWindowMs;
    const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * left;
    this.ring.lineStyle(14, UI.inkN, 0.9).beginPath().arc(this.x, this.y - 108, 80, a0, a1).strokePath();
    this.ring.lineStyle(7, left < 0.3 ? 0xff9aaa : 0x9ffcf2, 1).beginPath().arc(this.x, this.y - 108, 80, a0, a1).strokePath();
  }
}
