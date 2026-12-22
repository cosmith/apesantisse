import { TUNING as T, HERO_SCALE } from '../config.js';
import { sfx } from '../sfx.js';
import { State } from '../state.js';
import { item } from '../items.js';
import { addIcon } from '../icons.js';
import { UI } from '../ui/theme.js';
import { nameTag } from '../ui/widgets.js';
import { floatText, playFx } from '../systems/effects.js';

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
    // vraie planche d'images (24 cases) ou image provisoire (1 case)
    this.sheet = opts.texture;
    this.sheetB = opts.texture.replace('hero_', 'heroB_');
    this.animated = scene.anims.exists(this.sheet + '_walk');
    if (this.animated) this.body.setSize(96, 184).setOffset(80, 52);   // pieds à 20 px du bas de la case
    else this.body.setSize(110, 205).setOffset(73, 40);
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

    this.axe = scene.add.image(x, y, 'axe').setOrigin(0.3, 0.92).setScale(0.6).setDepth(21).setVisible(!this.animated);
    this.tag = nameTag(scene, this.playerName, opts.color.css).setPosition(x, y).setDepth(22);
    this.lastPlank = -9999;
    this.speedMul = 1;
    this.stars = scene.add.text(x, y, '✦ ✧ ✦', { fontSize: '26px', color: UI.xp }).setOrigin(0.5).setDepth(23).setVisible(false);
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
  get grounded() { return this.body.blocked.down || this.body.touching.down || !!this.friendBelow; }
  get stunned() { return this.scene.time.now < this.stunUntil; }

  update(time) {
    const k = this.keys, body = this.body, edge = {};
    // JustDown ne rate pas les appuis très courts (un appui rapide entre deux images)
    for (const n in k) edge[n] = Phaser.Input.Keyboard.JustDown(k[n]);
    const shoot = this.shootQueued; this.shootQueued = false;

    if (this.grounded) this.airJumps = 0;
    if (this.stunned) {
      body.setVelocityX(body.velocity.x * 0.9);
    } else {
      if (time > this.knockUntil) {
        // ralenti quand on porte quelque chose de lourd à deux (remis à 1 chaque image)
        const speed = this.speed * this.speedMul;
        let vx = 0;
        if (k.left.isDown) vx -= speed;
        if (k.right.isDown) vx += speed;
        body.setVelocityX(vx);
        if (vx) this.facing = Math.sign(vx);
      }
      if (this.flying) {
        body.setAllowGravity(false);
        let vy = 0;
        if (k.up.isDown) vy -= T.flySpeed;
        if (k.down.isDown) vy += T.flySpeed;
        if (time > this.knockUntil) body.setVelocityY(vy);
      } else {
        body.setAllowGravity(true);
        if (edge.up && this.grounded) {
          body.setVelocityY(-this.jump);
          this.friendBelow = null;
          sfx.jump();
        } else if (edge.up && State.has('doubleSaut') && this.airJumps < 1) {
          // double saut (pouvoir du Ciel)
          this.airJumps++;
          body.setVelocityY(-this.jump * 0.85);
          playFx(this.scene, 'puff', this.x, this.y + 60, 0.4);
          sfx.jump();
        }
        // (pas de saut raccourci pendant l'élan d'un tremplin)
        if (!k.up.isDown && body.velocity.y < -T.jumpCut && time > this.knockUntil && time > (this.boostUntil || 0)) body.setVelocityY(-T.jumpCut);
      }
      if (edge.action && k.down.isDown && !this.flying) {
        // bas + hache : poser une planche
        if (time - this.lastPlank > 320) { this.lastPlank = time; this.scene.terrain.placePlank(this); }
      } else if (edge.action && time - this.lastSwing > T.axeCooldown) {
        this.lastSwing = time;
        sfx.swing();
        this.scene.combat.strike(this);
      }
      if (shoot && this.rangedWeapon && time - this.lastShot > 450) {
        this.lastShot = time;
        this.playSpecial(this.rangedWeapon.shot === 'star' ? 'wand' : 'bow', 260);
        this.scene.combat.shoot(this, this.rangedWeapon);
      } else if (shoot && !this.rangedWeapon && time - this.lastShot > 3000) {
        this.lastShot = time;
        floatText(this.scene, this.x, this.y - 130, 'Pas d\'arme à distance (voir le marché)', UI.white, 24);
      }
    }

    // potion de vie achetée au marché : bue toute seule quand il reste peu de PV
    if (this.potions > 0 && this.hp > 0 && this.hp <= this.maxHp * 0.3 && !this.stunned) {
      this.potions--;
      this.heal(T.bagPotionHeal);
      sfx.potion();
      this.playSpecial('drink', 450);
      floatText(this.scene, this.x, this.y - 120, `+${T.bagPotionHeal} PV (potion)`, UI.heal);
    }

    this.speedMul = 1;
    // dernier endroit sûr (jamais un bateau, un rocher qui bouge ou une planche posée : ils peuvent ne plus être là)
    if (body.blocked.down && !this.flying && time > (this.unsafeUntil || 0)) this.lastSafe = { x: this.x, y: this.y - 10 };
    this.updateLook(time);
  }

  updateLook(time) {
    this.setFlipX(this.facing < 0);
    // Pas de changement d'échelle ici : cela changerait la taille du corps physique
    // et ferait passer le héros à travers les nuages. On le fait juste se dandiner.
    const moving = Math.abs(this.body.velocity.x) > 10 && this.grounded;
    const wobble = moving && !this.animated ? Math.sin(time / 70) * 5 : 0;
    this.setAngle(this.stunned ? Math.sin(time / 90) * 12 : (this.flying ? this.facing * 8 : wobble));
    if (this.animated) this.updateAnim(time, moving);
    this.setAlpha(time < this.invulnUntil && !this.stunned ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);

    const tagY = this.y - (this.animated ? 82 : 78);
    // les deux étiquettes ne se recouvrent jamais : quand les héros sont collés, la seconde monte d'un cran
    const mate = this.scene.players && this.scene.players[1 - this.index];
    const crowd = this.index === 1 && mate && mate.tag && Math.abs(mate.x - this.x) < (mate.tag.boxW + this.tag.boxW) / 2 + 8 && Math.abs(mate.y - this.y) < 60;
    this.tagLift = (this.tagLift || 0) + ((crowd ? 44 : 0) - (this.tagLift || 0)) * 0.25;
    this.tag.setPosition(this.x, tagY - 20 - this.tagLift);
    if (this.badge) this.badge.setPosition(this.x + this.tag.boxW / 2 + 22, tagY - 22 - this.tagLift);
    this.stars.setVisible(this.stunned).setPosition(this.x, tagY - 50);
    if (this.animated) return;
    // Hache (images provisoires) : posée sur l'épaule, ou en train de frapper.
    const swingT = (time - this.lastSwing) / 170;
    const f = this.facing;
    this.axe.setPosition(this.x + f * 26, this.y + 18);
    this.axe.setFlipX(f < 0);
    this.axe.setOrigin(f > 0 ? 0.3 : 0.7, 0.92);
    const ang = swingT < 1 ? -50 + swingT * 170 : 25;
    this.axe.setAngle(f * ang);
    this.axe.setAlpha(this.alpha);
  }

  // Animation spéciale courte (planche B) : 'drink' (potion), 'lever' (levier), 'bow' (arc), 'wand' (baguette).
  playSpecial(name, ms) {
    const key = this.sheetB + '_' + name;
    if (!this.animated || !this.scene.anims.exists(key)) return;
    this.specialUntil = this.scene.time.now + ms;
    this.anims.play(key);
  }

  // Choisit l'animation selon ce que fait le héros.
  // Planche A : marche, saut, hache, attente, blessure. Planche B : vol, potion, arc, baguette, levier, courte échelle.
  updateAnim(time, moving) {
    const k = this.sheet, kb = this.sheetB, vy = this.body.velocity.y;
    const hasB = this.scene.textures.exists(kb);
    const play = (key) => { if (this.anims.currentAnim?.key !== key || !this.anims.isPlaying) this.anims.play(key, true); };
    const still = (tex, f) => { this.anims.stop(); this.setTexture(tex, f); };
    if (this.stunned || time < this.knockUntil + 150) return play(k + '_hurt');
    if (time - this.lastSwing < 300) {
      if (this._swingAt !== this.lastSwing) { this._swingAt = this.lastSwing; this.anims.play(k + '_axe'); }
      return;
    }
    if (time < (this.specialUntil || 0)) return;
    if (this.flying) return hasB ? play(kb + '_fly') : still(k, 8);
    if (!this.grounded) return still(k, vy < -350 ? 7 : vy < 150 ? 8 : 10);
    if (hasB && time < (this.carryingUntil || 0) && !moving) return still(kb, 22);   // courte échelle
    if (hasB && time < (this.carryLogUntil || 0) && !moving) return still(kb, 23);    // porte le tronc à deux
    if (moving) return play(k + '_walk');
    play(k + '_idle');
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
    this.invulnUntil = this.scene.time.now + 1200;
  }
}
