// Les monstres. Leur liste est dans universes.js (4 par univers).
// Avec la planche d'images de l'univers : vraie animation. Sinon : forme provisoire aux couleurs du monstre.
import { monsterType } from '../universes.js';
import { monsterPlaceholder } from '../assets.js';

// Corps physique avec la vraie image (case 256) : [largeur, hauteur, décalage x, décalage y].
// Les pieds des monstres dessinés sont vers 200 px du haut de la case ; ceux des formes provisoires vers 230 px.
const BODY_WALK = [150, 110, 53, 90];
const BODY_FLY = [140, 120, 58, 60];
const BODY_BIG = [160, 140, 48, 60];

// Plus le monstre a de PV, plus il donne d'or.
export const goldFor = (maxHp) => Math.ceil(maxHp / 5);

export class Monster extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, data) {
    const t = monsterType(data.type);
    const sheet = 'monstres_' + t.universe.art;
    const art = scene.textures.exists(sheet);
    const phKey = `mon_${t.key.replace(':', '_')}`;
    if (!art) monsterPlaceholder(scene, phKey, t.shape, t.color);
    super(scene, data.x, data.y, art ? sheet : phKey, art ? t.row * 6 : undefined);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.kind = t;
    const level = scene.difficulty || 0;
    this.maxHp = Math.round(t.hp * (1 + level * 0.12));
    this.hp = this.maxHp;
    this.damage = t.damage + Math.floor(level / 2);
    this.art = art;
    this.sheet = sheet;
    const scale = t.shape === 'big' ? 0.78 : 0.6;
    let b = t.flying ? BODY_FLY : t.shape === 'big' ? BODY_BIG : BODY_WALK;
    if (art && t.body) b = t.body;
    this.setScale(scale).setDepth(15);
    this.body.setSize(b[0], b[1]).setOffset(b[2], b[3] + (art || t.flying ? 0 : 30));
    if (art) {
      this.play(`${sheet}_${t.row}`);
      this.anims.setProgress(Math.random());
    }
    this.attackUntil = 0;
    this.home = { x: data.x, y: data.y };
    this.range = data.range ?? 150;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.phase = Math.random() * 6;
    this.hitUntil = 0;
    if (t.flying) this.body.setAllowGravity(false);
    this.bar = scene.add.graphics().setDepth(16);
  }

  update(time) {
    if (!this.active) return;
    const t = this.kind, b = this.body;
    if (time >= this.hitUntil) {
      if (t.flying) {
        const tx = this.home.x + Math.sin(time / 1000 * (t.speed / 90) + this.phase) * this.range;
        const ty = this.home.y + Math.sin(time / 380 + this.phase) * 45;
        b.setVelocity((tx - this.x) * 3, (ty - this.y) * 3);
      } else {
        if (this.x > this.home.x + this.range) this.dir = -1;
        if (this.x < this.home.x - this.range) this.dir = 1;
        b.setVelocityX(this.dir * t.speed);
      }
    } else if (t.flying) {
      b.velocity.scale(0.92);
    }
    // les images regardent vers la droite (ou vers la gauche si facesLeft) ; les formes provisoires vers la droite
    if (Math.abs(b.velocity.x) > 5) this.setFlipX(this.art && t.facesLeft ? b.velocity.x > 0 : b.velocity.x < 0);
    this.setAngle(Math.sin(time / 160 + this.phase) * (this.art ? 3 : 5));
    if (this.art) {
      if (time < this.attackUntil) { this.anims.pause(); this.setFrame(t.row * 6 + 4); }
      else if (this.anims.isPaused) this.anims.resume();
    }

    this.bar.clear();
    if (this.hp < this.maxHp) {
      const w = 90, x = this.x - w / 2, y = this.y - this.displayHeight * 0.42;
      this.bar.fillStyle(0x2a1740).fillRoundedRect(x - 3, y - 3, w + 6, 16, 6);
      this.bar.fillStyle(0xff5a7a).fillRoundedRect(x, y, w * (this.hp / this.maxHp), 10, 4);
    }
  }

  takeHit(dmg, fromX, push = 1) {
    this.hp -= dmg;
    this.hitUntil = this.scene.time.now + 260;
    const dir = Math.sign(this.x - fromX) || 1;
    this.body.setVelocity(dir * 380 * push, this.kind.flying ? -120 : -320);
    this.setAlpha(0.35);
    this.scene.time.delayedCall(120, () => this.active && this.setAlpha(1));
    this.scene.floatText(this.x, this.y - 70, `-${dmg}`, '#ffe27a', 26);
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }

  die(silent = false) {
    if (this.art) {
      // image « KO » qui s'envole et disparaît
      const ko = this.scene.add.image(this.x, this.y, this.sheet, this.kind.row * 6 + 5).setScale(this.scaleX).setDepth(15).setFlipX(this.flipX);
      this.scene.tweens.add({ targets: ko, y: this.y - 90, alpha: 0, angle: 25, duration: 700, onComplete: () => ko.destroy() });
    }
    this.scene.onMonsterKilled(this, silent);
    this.bar.destroy();
    this.destroy();
  }

  preDestroy() {
    if (this.bar && this.bar.active) this.bar.destroy();
    super.preDestroy && super.preDestroy();
  }
}
