// Les monstres. Leur liste est dans universes.js (4 par univers), leur modèle 3D dans creatures3d.js.
// Si les images d'un monstre manquent, il a une forme provisoire à ses couleurs, et il n'attaque pas.
import { monsterType } from '../universes.js';
import { monsterPlaceholder } from '../placeholders.js';
import { UI } from '../ui/theme.js';
import { floatText } from '../systems/effects.js';
import { creature3d, turn, animKey, topOf } from './creature3d.js';

// Corps physique des formes provisoires (case de 256) : [largeur, hauteur, décalage x, décalage y].
const BODY = { blob: [150, 110, 53, 120], flyer: [140, 120, 58, 60], big: [160, 140, 48, 90] };
const FEET = 43;   // les pieds de ce qui marche, sous le point de départ (en pixels d'écran)

// Attaque : il recule un peu pour prévenir (backMs), se jette sur le héros (dashMs), puis attend (restMs).
// Il attaque un héros à moins de reach pixels, et à moins de height pixels plus haut ou plus bas.
const ATTACK = { reach: 175, height: 130, backMs: 160, dashMs: 170, restMs: 1150 };

// Plus le monstre a de PV, plus il donne d'or.
export const goldFor = (maxHp) => Math.ceil(maxHp / 5);

export class Monster extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, data) {
    const t = monsterType(data.type), model = creature3d(scene, data.type);
    super(scene, data.x, data.y, model ? model.texture : monsterPlaceholder(scene, t), model ? 0 : undefined);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.kind = t;
    this.model = model;                                  // sa fiche (voir creature3d.js), ou null
    const level = scene.difficulty;
    this.maxHp = Math.round(t.hp * (1 + level * 0.12));
    this.hp = this.maxHp;
    this.damage = t.damage + Math.floor(level / 2);
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.setDepth(15);
    if (model) this.dress(model);
    else {
      const [w, h, x, y] = BODY[t.shape];
      this.setScale(t.shape === 'big' ? 0.78 : 0.6);
      this.body.setSize(w, h).setOffset(x, y);
    }
    this.home = { x: data.x, y: this.y };
    this.range = data.range;
    this.phase = Math.random() * 6;
    this.hitUntil = 0;
    if (t.flying) this.body.setAllowGravity(false);
    this.bar = scene.add.graphics().setDepth(16);
  }

  // Lui donne son modèle 3D : taille, corps physique, animations.
  dress(model) {
    this.setScale(model.scale);
    turn(this, model, this.dir < 0);
    if (!this.kind.flying) this.y += FEET - model.box.height / 2 * model.scale;
    this.attackUntil = 0;
    this.nextAttack = 0;
    this.play(animKey(model, 'move'));
    this.anims.setProgress(Math.random());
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
    } else if ((this.x - this.home.x) * Math.sign(b.velocity.x) > this.range + 60) {
      b.setVelocityX(0);                                 // un coup ne le fait pas tomber de sa plateforme
    }
    if (this.model) this.updateModel(time);
    else {
      if (Math.abs(b.velocity.x) > 5) this.setFlipX(b.velocity.x < 0);
      this.setAngle(Math.sin(time / 160 + this.phase) * 5);
    }

    this.bar.clear();
    if (this.hp < this.maxHp) {
      const w = 90, x = this.x - w / 2, y = this.y + (this.model ? topOf(this.model) - 22 : -this.displayHeight * 0.42);
      this.bar.fillStyle(0x2a1740).fillRoundedRect(x - 3, y - 3, w + 6, 16, 6);
      this.bar.fillStyle(0xff5a7a).fillRoundedRect(x, y, w * (this.hp / this.maxHp), 10, 4);
    }
  }

  // Il attaque dès qu'un héros est tout près ; sinon il bouge, tourné du côté où il va.
  updateModel(time) {
    const model = this.model, b = this.body, flying = this.kind.flying, move = animKey(model, 'move');
    const far = (p) => Math.abs(p.x - this.x);
    const target = this.scene.players.filter(p => !p.stunned && Math.abs(p.y - this.y) < 170).sort((p, q) => far(p) - far(q))[0];
    const hit = time < this.hitUntil;
    if (target && far(target) < ATTACK.reach && Math.abs(target.y - this.y) < ATTACK.height && time > this.nextAttack && !hit) {
      const [, , count, fps] = model.anims.attack;
      this.attackAt = time;
      this.attackUntil = time + 1000 * count / fps;
      this.nextAttack = this.attackUntil + ATTACK.restMs;
      this.dash = 0;
      this.play(animKey(model, 'attack'));
    } else if (time >= this.attackUntil && this.anims.currentAnim?.key !== move) this.play(move);

    const attacking = time < this.attackUntil;
    if (!attacking) this.attackLeft = undefined;
    let left = Math.abs(b.velocity.x) > 5 ? b.velocity.x < 0 : this.flipX;
    if (attacking) left = this.attackLeft ??= target ? target.x < this.x : this.flipX;   // il garde le même côté pendant toute l'attaque
    else if (flying && target && far(target) < 450) left = target.x < this.x;            // en vol, il ne tourne pas le dos au héros le plus proche
    if (hit) left = this.flipX;                                                          // touché, il recule sans se retourner
    if (left !== this.flipX) turn(this, model, left);
    if (attacking && !hit) this.lunge(time - this.attackAt, left ? -1 : 1, target ? far(target) : 100);
  }

  // Le mouvement d'une attaque, ms millisecondes après son début : un pas en arrière, puis l'élan, qui va jusqu'au héros.
  lunge(ms, side, distance) {
    const flying = this.kind.flying, { backMs, dashMs } = ATTACK;
    if (ms >= backMs && !this.dash) this.dash = Phaser.Math.Clamp((distance - 35) / dashMs * 1000, flying ? 250 : 120, flying ? 1000 : 520);
    let v = ms < backMs ? (flying ? -170 : -70) : ms < backMs + dashMs ? this.dash : 0;
    if (!flying && Math.abs(this.x + side * v * 0.05 - this.home.x) > this.range + 40) v = 0;   // au sol, il ne quitte pas sa plateforme
    this.body.setVelocityX(side * v);
  }

  // La case d'un monstre est bien plus grande que lui : on ne le touche que sur son corps.
  getBounds(out) {
    if (!this.model) return super.getBounds(out);
    const b = this.body;
    return new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);
  }

  takeHit(dmg, fromX, push = 1) {
    this.hp -= dmg;
    this.hitUntil = this.scene.time.now + 260;
    const dir = Math.sign(this.x - fromX) || 1;
    this.body.setVelocity(dir * 380 * push, this.kind.flying ? -120 : -320);
    this.setAlpha(0.35);
    this.scene.time.delayedCall(120, () => this.active && this.setAlpha(1));
    floatText(this.scene, this.x, this.y - 70, `-${dmg}`, UI.xp, 26);
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }

  die(silent = false) {
    const sc = this.scene, model = this.model;
    if (model) {
      // assommé : il monte doucement et disparaît
      const ko = sc.add.sprite(this.x, this.y, model.texture, 0).setScale(model.scale).setDepth(15);
      turn(ko, model, this.flipX);
      ko.play(animKey(model, 'ko'));
      sc.tweens.add({ targets: ko, y: this.y - 60, duration: 1500, ease: 'Sine.Out' });
      sc.tweens.add({ targets: ko, alpha: 0, delay: 1000, duration: 500, onComplete: () => ko.destroy() });
    }
    sc.onMonsterKilled(this, silent);
    this.bar.destroy();
    this.destroy();
  }

  preDestroy() {
    if (this.bar && this.bar.active) this.bar.destroy();
    super.preDestroy && super.preDestroy();
  }
}
