import { TUNING as T } from '../config.js';
import { sfx } from '../sfx.js';
import { treePlaceholder } from '../placeholders.js';
import { addPiece } from '../art.js';
import { addIcon, ICON_SHEETS } from '../icons.js';
import { State } from '../state.js';
import { UI, TINT, TXT } from '../ui/theme.js';
import { pillKey } from '../ui/widgets.js';
import { glowKey, pedestalKey, stallBackKey, stallFrontKey } from '../ui/props.js';
import { floatText, playFx, chips } from './effects.js';

// Tout ce qu'on peut frapper avec la hache en dehors des monstres et des chantiers (ceux-ci sont dans sites/).
// Chaque objet a getBounds() et onHit(joueur).

// Arbre : deux coups de hache (un seul avec la scie) et il donne des bûches. Il repousse un peu plus tard.
export class Tree {
  constructor(scene, x, y) {
    this.scene = scene;
    const A = scene.A;
    this.art = !!A.arbre;
    this.sprite = this.art
      ? addPiece(scene, x, y + 10, A.arbre).setScale(0.95).setDepth(5)
      : scene.add.image(x, y, treePlaceholder(scene, scene.U)).setOrigin(0.5, 1).setScale(0.9).setDepth(5);
    if (this.art && this.sprite.displayHeight > 420) this.sprite.setScale(0.95 * 420 / this.sprite.displayHeight);
    this.look = { key: this.sprite.texture.key, originY: this.sprite.originY, scale: this.sprite.scale };
    this.hits = 0;
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite, A = sc.A, saw = State.tool('scie');
    this.hits++;
    sfx.chop();
    sc.tweens.add({ targets: s, angle: { from: -6, to: 0 }, duration: 160, ease: 'Sine.Out' });
    playFx(sc, 'hit', s.x, s.y - 100, 0.5);
    chips(sc, s.x, s.y - 90, 4);
    if (this.hits < (saw ? 1 : 2)) return;
    this.active = false;
    sc.loot.spawnBurst('wood', s.x, s.y - 140, saw ? 3 : 2, 80);
    sc.tweens.add({ targets: s, alpha: 0, angle: 80, duration: 400, onComplete: () => {
      if (this.art && A.souche) s.setTexture(A.souche.key).setOrigin(0.5, A.souche.line).setScale(0.55).setAngle(0).setAlpha(1);
      else if (this.art) s.setVisible(false);
      else s.setTexture('stump').setAngle(0).setAlpha(1);
    } });
    sc.time.delayedCall(24000, () => this.regrow());
  }
  // L'arbre repousse : on ne peut jamais manquer de bois pour finir un chantier.
  regrow() {
    const sc = this.scene, s = this.sprite, k = this.look;
    if (!s.scene) return;
    s.setVisible(true).setTexture(k.key).setOrigin(0.5, k.originY).setAngle(0).setAlpha(1).setScale(k.scale * 0.2);
    sc.tweens.add({ targets: s, scale: k.scale, duration: 700, ease: 'Back.Out' });
    playFx(sc, 'sparkle', s.x, s.y - 120, 0.7);
    this.hits = 0;
    this.active = true;
  }
}

// Levier (en haut de la courte échelle).
export class Lever {
  constructor(scene, x, y, onPull) {
    this.scene = scene;
    this.painted = scene.textures.exists(ICON_SHEETS.i2.key);
    this.sprite = this.painted
      ? addIcon(scene, x, y + 12, 'lever').setOrigin(0.5, 0.86).setScale(0.95).setDepth(6)
      : scene.add.image(x, y, 'lever_off').setOrigin(0.5, 1).setScale(0.8).setDepth(6);
    this.glow = scene.add.image(x, y - 50, glowKey(scene)).setTint(TINT.cyan).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55).setAlpha(0.3).setDepth(5.9);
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
    this.glow.setTint(TINT.green).setAlpha(0.7);
    sc.tweens.add({ targets: this.glow, alpha: 0, scale: 1.4, duration: 700 });
    p.playSpecial('lever');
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
      // il salue derrière son comptoir, et cligne des yeux une boucle sur trois
      const loop = [0, 1, 2, 3, 4, 5, 6, 7], frames = [...loop, ...loop, 8, ...loop.slice(1)];
      if (!scene.anims.exists('marchand_idle')) scene.anims.create({ key: 'marchand_idle', frames: scene.anims.generateFrameNumbers('marchand', { frames }), frameRate: 8, repeat: -1 });
      scene.add.sprite(x, y - 154, 'marchand', 0).setDepth(4.9).play('marchand_idle');
    }
    scene.add.image(x, y + 6, stallFrontKey(scene)).setOrigin(0.5, 1).setDepth(5);
    addIcon(scene, x - 96, y - 130, 'sack').setScale(0.5).setDepth(5.1);
    addIcon(scene, x + 96, y - 132, 'life').setScale(0.42).setDepth(5.1);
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
    this.glow = scene.add.image(x, y - 108, glowKey(scene)).setTint(TINT.cyan).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0).setDepth(6.1);
    this.sprite = addIcon(scene, x, y - 50, 'crystal').setOrigin(0.5, 1).setScale(0.92).setDepth(6.2);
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
    playFx(sc, 'sparkle', this.x, this.y - 110, 0.7);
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
    this.ring.lineStyle(14, TINT.ink, 0.9).beginPath().arc(this.x, this.y - 108, 80, a0, a1).strokePath();
    this.ring.lineStyle(7, left < 0.3 ? TINT.missing : TINT.magic, 1).beginPath().arc(this.x, this.y - 108, 80, a0, a1).strokePath();
  }
}

// Caisse : deux coups de hache, et elle lâche des clous (et un peu d'or). Une nouvelle caisse arrive plus tard.
export class Crate {
  constructor(scene, x, y) {
    this.scene = scene;
    const key = [scene.U.id + '_caisse', 'caisse'].find(k => scene.textures.exists(k)), painted = !!key;   // celle de ce monde, sinon celle du ciel
    this.sprite = (painted ? scene.add.image(x, y + 8, key) : addIcon(scene, x, y + 8, 'crate')).setOrigin(0.5, 0.95).setScale(painted ? 0.52 : 0.85).setDepth(6);
    this.base = this.sprite.scale;
    this.hits = 0; this.active = true; this.fresh = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite;
    this.hits++;
    sfx.crate();
    chips(sc, s.x, s.y - 50, 4);
    sc.tweens.add({ targets: s, angle: { from: this.hits % 2 ? -7 : 7, to: 0 }, scale: { from: this.base * 1.08, to: this.base }, duration: 180, ease: 'Sine.Out' });
    if (this.hits < 2) return;
    this.active = false;
    chips(sc, s.x, s.y - 50, 8);
    playFx(sc, 'puff', s.x, s.y - 50, 0.7);
    sc.loot.spawnBurst('nail', s.x, s.y - 90, State.tool('sac') ? 4 : 2, 100);
    sc.loot.spawnBurst('coin', s.x, s.y - 40, this.fresh ? 2 : 1, 60);
    s.setVisible(false);
    // tout flotte : une autre caisse finit par arriver
    sc.time.delayedCall(40000, () => {
      if (!s.scene) return;
      this.hits = 0; this.fresh = false; this.active = true;
      s.setVisible(true).setAngle(0).setAlpha(0).setScale(this.base);
      sc.tweens.add({ targets: s, alpha: 1, y: { from: s.y - 120, to: s.y }, duration: 700, ease: 'Bounce.Out' });
    });
  }
}

// Coffre au trésor : un coup de hache et il s'ouvre.
export class Chest {
  constructor(scene, x, y, coins) {
    this.scene = scene; this.coins = coins;
    this.glow = scene.add.image(x, y - 50, glowKey(scene)).setTint(TINT.gold).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0.35).setDepth(5.9);
    scene.tweens.add({ targets: this.glow, alpha: 0.6, scale: 0.85, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.sprite = addIcon(scene, x, y + 10, 'chest').setOrigin(0.5, 0.9).setScale(0.95).setDepth(6);
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite;
    this.active = false;
    sfx.done();
    playFx(sc, 'sparkle', s.x, s.y - 60, 1.2);
    floatText(sc, s.x, s.y - 170, 'Un trésor !', UI.gold, 40);
    sc.loot.spawnBurst('coin', s.x, s.y - 70, this.coins, 150);
    sc.loot.spawnBurst('nail', s.x, s.y - 120, 3, 110);
    sc.loot.spawn('life', s.x, s.y - 190, { from: { x: s.x, y: s.y - 60 }, delay: 500 });
    sc.tweens.add({ targets: s, y: s.y - 30, scale: 1.15, duration: 160, yoyo: true, ease: 'Quad.Out' });
    sc.tweens.add({ targets: [s, this.glow], alpha: 0, delay: 900, duration: 500, onComplete: () => { s.destroy(); this.glow.destroy(); } });
  }
}
