// Les monstres. Leur liste est dans universes.js (4 par univers), leur modèle 3D dans creatures3d.js.
import { monsterType } from '../universes.js';
import { UI } from '../ui/theme.js';
import { Bar } from '../ui/bar.js';
import { floatText, flash } from '../systems/effects.js';
import { creature3d, turn, animKey, topOf } from './creature3d.js';

const FEET = 43;   // les pieds de ce qui marche, sous le point de départ (en pixels d'écran)
const BAR_W = 84;  // la barre de vie

// Attaque : il recule un peu (stepMs) puis s'arrête pour prévenir (backMs en tout), se jette sur le héros (dashMs), puis attend (restMs).
// Il attaque un héros à moins de reach pixels, et à moins de height pixels plus haut ou plus bas.
const ATTACK = { reach: 175, height: 130, stepMs: 160, backMs: 350, dashMs: 170, restMs: 1150 };

// Un monstre qui vole descend vers le héros tout proche (reach pixels de côté), pour qu'on puisse le frapper.
const SWOOP = { reach: 320, below: 330, above: 45, ms: 550 };

// Plus le monstre a de PV, plus il donne d'or.
export const goldFor = (maxHp) => Math.ceil(maxHp / 5);

export class Monster extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, data) {
    const t = monsterType(data.type), model = creature3d(data.type);
    super(scene, data.x, data.y, model.texture, 0);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.kind = t;
    this.model = model;                                  // sa fiche (voir creature3d.js)
    const level = scene.difficulty;
    this.maxHp = Math.round(t.hp * (1 + level * 0.12));
    this.hp = this.maxHp;
    this.damage = t.damage + Math.floor(level / 2);
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.setDepth(15);
    this.dress(model);
    this.home = { x: data.x, y: this.y };
    this.range = data.range;
    this.phase = Math.random() * 6;
    this.hitUntil = 0;
    this.low = 0; this.lastTime = scene.time.now;      // de combien il est descendu
    if (t.flying) this.body.setAllowGravity(false);
    this.bar = null;                                     // sa barre de vie, dès qu'il est touché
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
    const t = this.kind, b = this.body, dt = Math.min(100, time - this.lastTime);
    this.lastTime = time;
    if (time >= this.hitUntil) {
      if (t.flying) {
        const tx = this.home.x + Math.sin(time / 1000 * (t.speed / 90) + this.phase) * this.range;
        const prey = this.scene.players.find(p => !p.stunned && !p.flying && Math.abs(p.x - this.x) < SWOOP.reach && p.y > this.y - 60 && p.y - this.home.y < SWOOP.below);
        this.low += ((prey ? Math.max(0, prey.y - SWOOP.above - this.home.y) : 0) - this.low) * (1 - Math.exp(-dt / SWOOP.ms));
        const ty = this.home.y + this.low + Math.sin(time / 380 + this.phase) * (prey ? 20 : 45);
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
    this.updateModel(time);
    if (this.hp >= this.maxHp) return;
    const x = this.x - BAR_W / 2, y = this.y + topOf(this.model) - 24;
    this.bar ??= new Bar(this.scene, x, y, BAR_W, 14, { paste: 'boudin_rouge', trough: true }).each(o => o.setDepth(16));
    this.bar.set(this.hp / this.maxHp).moveTo(x, y);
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
      const ms = 1000 * count / fps, whole = Math.max(ms, ATTACK.backMs + ATTACK.dashMs + 200);
      this.attackUntil = time + whole;
      this.nextAttack = this.attackUntil + ATTACK.restMs;
      this.dash = 0;
      this.play({ key: animKey(model, 'attack'), timeScale: ms / whole });
    } else if (time >= this.attackUntil && this.anims.currentAnim?.key !== move) this.play({ key: move, timeScale: 1 });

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
    const flying = this.kind.flying, { stepMs, backMs, dashMs } = ATTACK;
    if (ms >= backMs && !this.dash) this.dash = Phaser.Math.Clamp((distance - 35) / dashMs * 1000, flying ? 250 : 120, flying ? 1000 : 520);
    let v = ms < backMs ? (ms > stepMs ? 0 : flying ? -170 : -70) : ms < backMs + dashMs ? this.dash : 0;
    if (!flying && Math.abs(this.x + side * v * 0.05 - this.home.x) > this.range + 40) v = 0;   // au sol, il ne quitte pas sa plateforme
    this.body.setVelocityX(side * v);
  }

  // La case d'un monstre est bien plus grande que lui : on ne le touche que sur son corps.
  getBounds() {
    const b = this.body;
    return new Phaser.Geom.Rectangle(b.x, b.y, b.width, b.height);
  }

  takeHit(dmg, fromX, push = 1) {
    this.hp -= dmg;
    this.hitUntil = this.scene.time.now + 260;
    const dir = Math.sign(this.x - fromX) || 1;
    this.body.setVelocity(dir * 380 * push, this.kind.flying ? -120 : -320);
    flash(this);
    floatText(this.scene, this.x, this.y - 70, `-${dmg}`, UI.xp, 26);
    if (this.hp <= 0) { this.die(); return true; }
    return false;
  }

  die(silent = false) {
    const sc = this.scene, model = this.model;
    // assommé : il monte doucement et disparaît
    const ko = sc.add.sprite(this.x, this.y, model.texture, 0).setScale(model.scale).setDepth(15);
    turn(ko, model, this.flipX);
    ko.play(animKey(model, 'ko'));
    if (!silent) { flash(ko); sc.tweens.add({ targets: ko, scale: { from: model.scale * 1.25, to: model.scale }, duration: 260, ease: 'Back.Out' }); }
    sc.tweens.add({ targets: ko, y: this.y - 60, duration: 1500, ease: 'Sine.Out' });
    sc.tweens.add({ targets: ko, alpha: 0, delay: 1000, duration: 500, onComplete: () => ko.destroy() });
    sc.onMonsterKilled(this, silent);
    if (this.bar) this.bar.destroy();
    this.destroy();
  }
}
