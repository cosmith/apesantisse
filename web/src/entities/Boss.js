import { TUNING as T, BOSS_SCALE } from '../config.js';
import { sfx } from '../sfx.js';
import { bossPlaceholder } from '../placeholders.js';
import { UI, TINT } from '../ui/theme.js';
import { bubbleKey } from '../ui/props.js';
import { floatText, playFx } from '../systems/effects.js';
import { creature3d, turn, animKey, bottomOf } from './creature3d.js';

// Un boss. Il est protégé par un bouclier qui ne tombe que si les deux joueurs
// frappent chacun un cristal en même temps. Ensuite, on peut le frapper un moment.
// U : l'univers (son modèle 3D est dans creatures3d.js ; sans ses images, il a une forme provisoire).
// arena : { x0, x1, floorY, boss: { x, y, hp }, switches… }.
export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, U, arena) {
    const { x, y, hp } = arena.boss, model = creature3d(scene, U.id + ':boss');
    super(scene, x, y, model ? model.texture : bossPlaceholder(scene, U), model ? 0 : undefined);
    this.model = model;
    this.bossName = U.boss.name;
    this.color = U.boss.color;
    this.attacks = U.boss.attacks;     // 'strike', 'rain' ou 'wave', chacune son tour
    this.final = !!U.final;            // le dernier boss attaque plus souvent
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.setDepth(14);
    if (model) {
      this.setScale(model.scale);
      turn(this, model, true);
      this.playAnim('idle');
    } else {
      this.setScale(BOSS_SCALE);
      this.body.setSize(270, 330).setOffset(121, 90);
    }
    this.poseUntil = 0;
    this.pose = 'idle';
    this.arena = arena;
    this.homeY = y;
    this.maxHp = hp;
    this.hp = hp;
    this.state = 'sleep';
    this.nextAttack = 0;
    this.nextSummon = 0;
    this.stunUntil = 0;
    this.attackIndex = 0;
    this.shieldScale = BOSS_SCALE * 1.1;
    this.shield = scene.add.image(x, y, bubbleKey(scene)).setDepth(15).setScale(this.shieldScale).setTint(this.color);
  }

  get vulnerable() { return this.state === 'stunned'; }

  wake(time) {
    this.state = 'shield';
    this.nextAttack = time + 2200;
    this.nextSummon = time + 9000;
  }

  update(time) {
    const b = this.body, a = this.arena;
    let tx = this.x, ty = this.homeY;
    if (this.state === 'sleep') {
      ty = this.homeY + Math.sin(time / 600) * 20;
    } else if (this.state === 'shield') {
      // il va et vient entre les deux cristaux, sans jamais passer au-dessus : on n'est pas bousculé en les frappant
      const lo = a.switches[0].x + 240, hi = a.switches[1].x - 240;
      tx = (lo + hi) / 2 + Math.sin(time / (this.final ? 1700 : 2300)) * (hi - lo) / 2;
      ty = this.homeY + Math.sin(time / 700) * 35;
      if (time > this.nextAttack) {
        const kind = this.attacks[this.attackIndex++ % this.attacks.length];
        this.setPose('attack', 700);
        this.scene.fight.attack(kind);
        const base = this.final ? 3000 : 3600;
        this.nextAttack = time + base - (1 - this.hp / this.maxHp) * 900;
      }
      if (time > this.nextSummon) {
        this.setPose('summon', 1000);
        this.scene.fight.summon();
        this.nextSummon = time + (this.final ? 15000 : 20000);
      }
    } else if (this.state === 'stunned') {
      ty = a.floorY - (this.model ? bottomOf(this.model) : 200);      // il tombe jusqu'au sol
      if (!this.model) this.setAngle(Math.sin(time / 120) * 6);
      if (time > this.stunUntil) this.raiseShield();
    } else if (this.state === 'dead') {
      b.setVelocity(0, 0);
      this.playAnim('dead');
      return;
    }
    b.setVelocity((tx - this.x) * 2.5, (ty - this.y) * 2.5);
    this.playAnim(this.state === 'stunned' ? 'stunned' : time < this.poseUntil ? this.pose : 'idle');
    // il regarde vers les joueurs
    const avg = this.scene.players.reduce((s, p) => s + p.x, 0) / this.scene.players.length;
    if (this.model && Math.abs(avg - this.x) > 40 && (avg < this.x) !== this.flipX) turn(this, this.model, avg < this.x);
    this.shield.setPosition(this.x, this.y);
    this.shield.setVisible(this.state === 'shield' || this.state === 'sleep');
    this.shield.setAlpha(0.8 + Math.sin(time / 240) * 0.18).setScale(this.shieldScale * (1 + Math.sin(time / 520) * 0.02));
  }

  // Joue une animation de son modèle, sans la relancer si elle est déjà en cours.
  playAnim(name) {
    if (!this.model) return;
    const key = animKey(this.model, name);
    if (this.anims.currentAnim?.key !== key) this.play(key);
  }

  setPose(name, ms) { this.pose = name; this.poseUntil = this.scene.time.now + ms; }

  breakShield(time) {
    if (this.state !== 'shield') return false;
    this.state = 'stunned';
    this.stunUntil = time + T.bossStunMs;
    sfx.shield();
    playFx(this.scene, 'magic', this.x, this.y, 1.8, TINT.magic);
    this.scene.cameras.main.flash(200, 160, 255, 245);
    return true;
  }

  raiseShield() {
    this.state = 'shield';
    this.setAngle(0);
    this.nextAttack = this.scene.time.now + 1500;
    this.scene.fight.onShieldBack();
  }

  takeHit(dmg) {
    if (!this.vulnerable) {
      floatText(this.scene, this.x, this.y - 180, 'Bouclier !', UI.magic);
      return false;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.setAlpha(0.4);
    this.scene.time.delayedCall(100, () => this.active && this.setAlpha(1));
    floatText(this.scene, this.x, this.y - 180, `-${dmg}`, UI.xp);
    if (this.hp <= 0) {
      this.state = 'dead';
      this.scene.fight.onDefeated();
    }
    return true;
  }
}
