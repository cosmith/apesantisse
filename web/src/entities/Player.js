import { TUNING as T, HERO_SCALE } from '../config.js';
import { sfx } from '../sfx.js';
import { State } from '../state.js';
import { item } from '../items.js';
import { addIcon } from '../icons.js';
import { UI, TINT } from '../ui/theme.js';
import { clayImage } from '../ui/clay.js';
import { HERO_ANIMS, HERO_CELL } from '../heroAnims.js';
import { nameTag } from '../ui/widgets.js';
import { floatText, playFx } from '../systems/effects.js';

// Le corps physique d'un héros, en pixels d'écran, et la hauteur de son point (x, y) au-dessus de ses pieds.
const BODY_W = 57.6, BODY_H = 110.4, HIP = 64.8;
const FEET = 262.5;   // ses pieds dans une case de sa planche

// Un héros (joueur 1 = le garçon, joueur 2 = la fille).
// Ses forces viennent de la partie (State) : niveau, équipement, pouvoirs gagnés sur les boss.
export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.index = opts.index;
    this.playerName = opts.name;
    this.color = opts.color;

    this.setScale(HERO_SCALE).setDepth(20);
    this.sheet = opts.texture;            // ses planches d'images : voir heroAnims.js
    const w = BODY_W / HERO_SCALE, h = BODY_H / HERO_SCALE;
    this.setOrigin(0.5, (FEET - HIP / HERO_SCALE) / HERO_CELL);
    this.body.setSize(w, h).setOffset((HERO_CELL - w) / 2, FEET - h);
    this.setCollideWorldBounds(true);
    this.body.maxVelocity.y = 1300;

    this.keys = scene.input.keyboard.addKeys(opts.keys);
    this.shootCodes = opts.shoot;          // touches de tir (codes clavier)
    this.shootQueued = false;
    this.refreshStats();
    this.hp = this.maxHp;
    this.facing = 1;
    this.invulnUntil = 0;
    this.stunUntil = 0;
    this.knockUntil = 0;
    this.lastSwing = -9999;
    this.lastShot = -9999;
    this.flyUntil = 0;
    this.lastSafe = { x, y };
    this.friendBelow = null;
    this.koPotionsLeft = 0;
    this.airJumps = 0;
    this.specialUntil = 0;
    this.tilt = 0;
    this.landedAt = null;                 // quand il a touché le sol (null : il est en l'air)
    this.moverUntil = 0;                  // il est posé sur un rocher qui bouge ou un bateau (voir setupColliders)
    this.lastDir = 1;                     // la dernière direction appuyée
    this.walkFrom = 0;                    // reposé par Plume : il attend un peu avant de repartir
    this.airFrom = 0; this.fallSpeed = 0;
    this.forgetKeys();

    this.tag = nameTag(scene, this.playerName, opts.color.id).setPosition(x, y).setDepth(22);
    this.lastPlank = -9999;
    this.speedMul = 1;
    this.stars = [0, 1, 2].map(() => clayImage(scene, x, y, 'etoile').setTint(TINT.gold).setDepth(23).setVisible(false));   // elles tournent au-dessus de sa tête quand il est assommé
    // petit habit (chapeau, couronne…) affiché à côté du prénom
    const outfit = State.d.players[this.index].outfit;
    this.badge = outfit ? addIcon(scene, x, y, item(outfit).icon).setScale(0.34).setDepth(22) : null;
  }

  // Recalcule les forces depuis la partie (après un niveau gagné, un achat…).
  refreshStats() {
    const i = this.index;
    this.maxHp = State.maxHp(i);
    this.damage = State.meleeDamage(i);
    this.reach = State.reach(i);
    this.armor = Math.min(0.7, State.armor(i));
    this.speed = State.speed(i);
    this.jump = T.jumpSpeed * (State.has('superSaut') ? 1.12 : 1);
    this.rangedWeapon = State.ranged(i);
    if (this.hp > this.maxHp) this.hp = this.maxHp;
  }

  get potions() { return State.d.players[this.index].potions; }
  set potions(v) { State.d.players[this.index].potions = v; }

  get flying() { return this.scene.time.now < this.flyUntil; }
  // Phaser met aussi touching.down quand il traverse un monstre : seul compte le contact avec ce qui porte.
  get grounded() { const b = this.body; return b.blocked.down || (b.touching.down && this.scene.time.now < this.moverUntil) || !!this.friendBelow; }
  get stunned() { return this.scene.time.now < this.stunUntil; }

  // Oublie les appuis gardés en mémoire (saut et hache), et le bord qu'il vient de quitter.
  forgetKeys() { this.jumpAsked = this.swingAsked = this.lastGround = -9999; }

  // Marche : la dernière touche appuyée gagne si les deux directions sont tenues.
  walkDir(time, k, edge) {
    if (edge.left) this.lastDir = -1;
    if (edge.right) this.lastDir = 1;
    if (edge.left || edge.right) this.walkFrom = 0;
    if (time < this.walkFrom) return 0;
    if (k.left.isDown && k.right.isDown) return this.lastDir;
    return k.left.isDown ? -1 : k.right.isDown ? 1 : 0;
  }

  // Le bruit et la poussière d'un vrai atterrissage (pas les petites secousses d'un rocher qui bouge).
  feelLanding(time) {
    if (this.grounded) {
      if (this.fallSpeed > 500 && time - this.airFrom > T.landMs) {
        sfx.land();
        playFx(this.scene, 'puff', this.x, this.body.bottom - 8, 0.35);
      }
      this.airFrom = time; this.fallSpeed = 0;
    } else this.fallSpeed = this.flying ? 0 : this.body.velocity.y;
  }

  update(time) {
    const k = this.keys, body = this.body, edge = {};
    // JustDown ne rate pas les appuis très courts (un appui rapide entre deux images)
    for (const n in k) edge[n] = Phaser.Input.Keyboard.JustDown(k[n]);
    const shoot = this.shootQueued; this.shootQueued = false;

    this.feelLanding(time);
    if (this.grounded) { this.airJumps = 0; this.lastGround = time; }
    if (edge.up) this.jumpAsked = time;
    if (this.stunned) {
      this.forgetKeys();
      body.setVelocityX(body.velocity.x * 0.9);
    } else {
      if (time > this.knockUntil) {
        // ralenti quand on porte quelque chose de lourd à deux (remis à 1 chaque image)
        const speed = this.speed * this.speedMul;
        const vx = this.walkDir(time, k, edge) * speed;
        body.setVelocityX(vx);
        if (vx) this.facing = Math.sign(vx);
      }
      if (this.flying) {
        body.setAllowGravity(false);
        let vy = 0;
        if (k.up.isDown) vy -= T.flySpeed;
        if (k.down.isDown) vy += T.flySpeed;
        if (this.y < T.flyTop) vy = Math.max(0, vy);
        this.forgetKeys();
        if (time > this.knockUntil) body.setVelocityY(vy);
      } else {
        body.setAllowGravity(true);
        const boosted = time < (this.boostUntil || 0);   // lancé par un tremplin
        const lateJump = time - this.lastGround < T.coyoteMs && time > this.knockUntil && !boosted;
        if (time - this.jumpAsked < T.jumpBufferMs && (this.grounded || lateJump)) {
          this.jumpAsked = this.lastGround = -9999;
          body.setVelocityY(-this.jump);
          this.friendBelow = null;
          sfx.jump();
        } else if (edge.up && State.has('doubleSaut') && this.airJumps < 1) {
          // double saut (pouvoir du Ciel)
          this.airJumps++;
          this.jumpAsked = -9999;
          body.setVelocityY(-this.jump * 0.85);
          playFx(this.scene, 'puff', this.x, this.y + 60, 0.4);
          sfx.jump();
        }
        // (pas de saut raccourci pendant l'élan d'un tremplin)
        if (!k.up.isDown && body.velocity.y < -T.jumpCut && time > this.knockUntil && !boosted) body.setVelocityY(-T.jumpCut);
      }
      const plank = edge.action && k.down.isDown && !this.flying;
      if (edge.action) this.swingAsked = plank ? -9999 : time;
      if (plank) {
        // bas + hache : poser une planche
        if (time - this.lastPlank > 320) { this.lastPlank = time; this.scene.terrain.placePlank(this); }
      } else if (time - this.swingAsked < T.axeBufferMs && time - this.lastSwing > T.axeCooldown) {
        this.swingAsked = -9999;
        this.lastSwing = time;
        sfx.swing();
        this.scene.combat.strike(this);
      }
      if (shoot && this.rangedWeapon && time - this.lastShot > 450) {
        this.lastShot = time;
        this.playSpecial(this.rangedWeapon.shot === 'star' ? 'wand' : 'bow');
        this.scene.combat.shoot(this, this.rangedWeapon);
      } else if (shoot && !this.rangedWeapon && time - this.lastShot > 3000) {
        this.lastShot = time;
        sfx.nope();
        floatText(this.scene, this.x, this.y - 130, 'Pas d\'arme à distance (voir le marché)', UI.white, 24);
      }
    }

    // potion de vie achetée au marché : bue toute seule quand il reste peu de PV
    // (après le recul, pour qu'on voie le coup, puis la potion)
    if (this.potions > 0 && this.hp > 0 && this.hp <= this.maxHp * 0.3 && !this.stunned && time > this.knockUntil + 150) {
      this.potions--;
      this.heal(T.bagPotionHeal);
      sfx.potion();
      this.playSpecial('drink');
      floatText(this.scene, this.x, this.y - 120, `+${T.bagPotionHeal} PV (potion)`, UI.heal);
    }

    this.speedMul = 1;
    // dernier endroit sûr (jamais tout au bord, ni un bateau, un rocher qui bouge ou une planche posée : ils peuvent ne plus être là)
    if (body.blocked.down && !this.flying && time > (this.unsafeUntil || 0) && [-60, 60].every(d => this.scene.terrain.groundAt(this.x + d, body.bottom))) this.lastSafe = { x: this.x, y: this.y - 10 };
    this.updateLook(time);
  }

  updateLook(time) {
    this.setFlipX(this.facing < 0);
    // Pas de changement d'échelle ici : cela changerait la taille du corps physique
    // et ferait passer le héros à travers les nuages.
    const moving = Math.abs(this.body.velocity.x) > 10 && this.grounded;
    // en vol, il se penche en douceur vers le haut ou vers le bas
    this.tilt += ((this.flying ? this.facing * (this.body.velocity.y / T.flySpeed) * 12 : 0) - this.tilt) * 0.14;
    this.setAngle(!this.stunned && (this.flying || Math.abs(this.tilt) > 0.5) ? this.tilt : 0);
    this.updateAnim(time, moving);
    this.setAlpha(time < this.invulnUntil && !this.stunned ? (Math.floor(time / 170) % 2 ? 0.65 : 1) : 1);

    const tagY = this.y - 82;
    // les deux étiquettes ne se recouvrent jamais : quand les héros sont collés, la seconde monte d'un cran
    const mate = this.scene.players && this.scene.players[1 - this.index];
    const crowd = this.index === 1 && mate && mate.tag && Math.abs(mate.x - this.x) < (mate.tag.boxW + this.tag.boxW) / 2 + 8 && Math.abs(mate.y - this.y) < 60;
    this.tagLift = (this.tagLift || 0) + ((crowd ? 44 : 0) - (this.tagLift || 0)) * 0.25;
    this.tag.setPosition(this.x, tagY - 20 - this.tagLift);
    if (this.badge) this.badge.setPosition(this.x + this.tag.boxW / 2 + 22, tagY - 22 - this.tagLift);
    this.stars.forEach((s, i) => {
      const a = time / 260 + i * Math.PI * 2 / 3;
      s.setVisible(this.stunned).setPosition(this.x + Math.cos(a) * 38, tagY - 56 + Math.sin(a) * 11).setScale(0.6 + Math.sin(a) * 0.12);
    });
  }

  // Geste court : 'drink' (potion), 'lever' (levier), 'bow' (arc), 'wand' (baguette).
  playSpecial(name) {
    const [, , count, fps] = HERO_ANIMS[name];
    this.specialUntil = this.scene.time.now + 1000 * count / fps;
    this.anims.play(this.sheet + '_' + name);
  }

  // Choisit l'animation selon ce que fait le héros.
  updateAnim(time, moving) {
    const play = (name) => {
      const key = this.sheet + '_' + name;
      if (this.anims.currentAnim?.key === key && this.anims.isPlaying) return;
      this.anims.play(key);
      if (this.index && ['idle', 'fly', 'stunned'].includes(name)) this.anims.setProgress(0.45);   // les deux héros ne respirent pas ensemble
    };
    // un geste joué une seule fois, qui commence à l'instant at
    const once = (name, at) => {
      if (this.lastOnce === name + at) return;
      this.lastOnce = name + at; this.specialUntil = 0;
      this.anims.play(this.sheet + '_' + name);
    };
    const jump = (i) => {
      const [, start, count] = HERO_ANIMS.jump;
      this.anims.stop();
      this.setTexture(this.sheet, start + Phaser.Math.Clamp(Math.floor(i), 0, count - 1));
    };
    if (this.stunned) return play('stunned');
    if (time < this.knockUntil + 150) return once('hurt', this.knockUntil);
    if (time - this.lastSwing < 333) return once('axe', this.lastSwing);
    if (time < this.specialUntil) return;
    if (this.flying || !this.grounded) this.landedAt = null;
    if (this.flying) return play('fly');
    // en l'air, la vitesse verticale choisit l'image ; à l'arrivée, il plie les genoux s'il ne court pas
    if (!this.grounded) return jump(Math.min(15, (this.body.velocity.y + T.jumpSpeed) / 110.5 + 0.5));
    this.landedAt ??= time;
    // les bras levés : son ami est debout sur sa tête, ou ils portent le tronc à deux
    if (time < Math.max(this.carryingUntil || 0, this.carryLogUntil || 0)) return play(moving ? 'carryRun' : 'carry');
    if (moving) return play('run');
    if (time - this.landedAt < 295 && time > 1000) return jump(16 + (time - this.landedAt) / 73.7);
    play('idle');
  }

  // Renvoie true si le coup a porté.
  hurt(dmg, fromX) {
    const now = this.scene.time.now;
    if (now < this.invulnUntil) return false;
    this.invulnUntil = now + T.invulnMs * (State.has('peau') ? 1.3 : 1);
    this.knockUntil = now + 220;
    const dir = Math.sign(this.x - fromX) || -this.facing;
    this.body.setVelocity(dir * 380, this.flying ? -150 : -420);
    sfx.hurt();
    if (this.hp <= 0) return true;
    dmg = Math.max(1, Math.round(dmg * (1 - this.armor)));
    this.hp = Math.max(0, this.hp - dmg);
    floatText(this.scene, this.x, this.y - 100, `-${dmg}`, UI.hurt);
    this.scene.cameras.main.shake(120, 0.004);
    if (this.hp === 0) {
      this.stunUntil = now + T.stunMs;
      this.invulnUntil = now + T.stunMs + 1500;
      this.scene.onPlayerKo(this);
    }
    return true;
  }

  heal(n) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    return this.hp - before;
  }

  teleport(x, y) {
    this.body.reset(x, y);
    this.forgetKeys();
    this.invulnUntil = this.scene.time.now + 1200;
  }
}
