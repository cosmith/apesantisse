import { TUNING as T, FONT } from '../config.js';
import { sfx } from '../sfx.js';
import { treePlaceholder } from '../assets.js';
import { icon } from '../art.js';

// Tout ce qu'on peut frapper avec la hache en dehors des monstres.
// Chaque objet a getBounds() et onHit(joueur).

export class Tree {
  constructor(scene, x, y) {
    this.scene = scene;
    const A = scene.A;
    this.art = !!A.arbre;
    this.sprite = this.art
      ? scene.add.image(x, y + 10, A.arbre).setOrigin(0.5, A.origin.arbre).setScale(0.95).setDepth(5)
      : scene.add.image(x, y, treePlaceholder(scene, scene.U)).setOrigin(0.5, 1).setScale(0.9).setDepth(5);
    if (this.art && this.sprite.displayHeight > 420) this.sprite.setScale(0.95 * 420 / this.sprite.displayHeight);
    this.hits = 0;
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite, A = sc.A;
    this.hits++;
    sfx.chop();
    sc.tweens.add({ targets: s, angle: { from: -6, to: 0 }, duration: 160, ease: 'Sine.Out' });
    sc.playFx('hit', s.x, s.y - 100, 0.5);
    if (this.hits >= 2) {
      this.active = false;
      sc.loot.spawnBurst('wood', s.x, s.y - 140, 2, 80);
      sc.tweens.add({ targets: s, alpha: 0, angle: 80, duration: 400, onComplete: () => {
        if (this.art && A.souche) s.setTexture(A.souche).setOrigin(0.5, A.origin.souche).setScale(0.55).setAngle(0).setAlpha(1);
        else if (this.art) s.setVisible(false);
        else s.setTexture('stump').setAngle(0).setAlpha(1);
      } });
    }
  }
}

// Panneau de construction : passerelle, bateau volant…
export class BuildSign {
  constructor(scene, x, y, label, cost, onBuild) {
    this.scene = scene;
    this.cost = cost;
    this.label = label;
    this.onBuild = onBuild;
    this.sprite = scene.add.image(x, y, 'sign').setOrigin(0.5, 1).setScale(0.9).setDepth(6);
    this.text = scene.add.text(x, y - 150, `${label}\n${cost} bois`, {
      fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#ffffff', align: 'center', stroke: '#2a1740', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(6);
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene;
    if (sc.wood < this.cost) {
      sc.say(`Il manque du bois : vous en avez ${sc.wood} sur ${this.cost}. Coupez des arbres et ramassez les bûches qui flottent !`);
      return;
    }
    sc.wood -= this.cost;
    this.active = false;
    this.text.setText('Construit !');
    sc.tweens.add({ targets: this.text, alpha: 0, delay: 1200, duration: 600 });
    this.onBuild();
  }
}

export class Lever {
  constructor(scene, x, y, onPull) {
    this.scene = scene;
    this.sprite = scene.add.image(x, y, 'lever_off').setOrigin(0.5, 1).setScale(0.8).setDepth(6);
    this.onPull = onPull;
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit(p) {
    this.active = false;
    this.sprite.setTexture('lever_on');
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
    const g = scene.add.graphics().setDepth(5);
    g.fillStyle(0x2a1740).fillRoundedRect(x - 130, y - 210, 260, 34, 14);
    for (let i = 0; i < 5; i++) g.fillStyle(i % 2 ? 0xffffff : 0xff6fb5).fillRoundedRect(x - 124 + i * 50, y - 206, 48, 26, 10);
    g.fillStyle(0x8a5a3a).fillRect(x - 116, y - 180, 14, 180).fillRect(x + 102, y - 180, 14, 180);
    g.fillStyle(0x2a1740).fillRoundedRect(x - 128, y - 80, 256, 80, 12);
    g.fillStyle(0xd9a066).fillRoundedRect(x - 122, y - 74, 244, 68, 10);
    const [t, f] = icon(scene, 'sack');
    scene.add.image(x - 50, y - 105, t, f).setScale(0.55).setDepth(6);
    const [t2, f2] = icon(scene, 'coin');
    scene.add.image(x + 50, y - 100, t2, f2).setScale(0.4).setDepth(6);
    this.text = scene.add.text(x, y - 250, 'Marchand', {
      fontFamily: FONT, fontSize: '28px', fontStyle: 'bold', color: '#ffe27a', stroke: '#2a1740', strokeThickness: 7,
    }).setOrigin(0.5).setDepth(6);
    this.zone = new Phaser.Geom.Rectangle(x - 130, y - 220, 260, 220);
    this.active = true;
  }
  getBounds() { return this.zone; }
  onHit() { this.onOpen(); }
}

// Cristal du boss : reste allumé un court moment après un coup.
export class CrystalSwitch {
  constructor(scene, x, y, onLit) {
    this.scene = scene;
    this.sprite = scene.add.image(x, y, 'switch_off').setOrigin(0.5, 1).setScale(0.9).setDepth(6);
    this.litUntil = 0;
    this.onLit = onLit;
    this.active = true;
    this.ring = scene.add.graphics().setDepth(7);
  }
  get lit() { return this.scene.time.now < this.litUntil; }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    this.litUntil = this.scene.time.now + T.switchWindowMs;
    sfx.lever();
    this.onLit();
  }
  reset() { this.litUntil = 0; }
  update(time) {
    this.sprite.setTexture(this.lit ? 'switch_on' : 'switch_off');
    this.ring.clear();
    if (this.lit) {
      const left = (this.litUntil - time) / T.switchWindowMs;
      this.ring.lineStyle(8, 0x9ffcf2, 0.9);
      this.ring.beginPath();
      this.ring.arc(this.sprite.x, this.sprite.y - 60, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
      this.ring.strokePath();
    }
  }
}
