import { TUNING as T, SHEETS } from '../config.js';
import { sfx } from '../sfx.js';
import { bossPlaceholder } from '../assets.js';
import { bubbleKey } from '../ui/props.js';

// Un boss. Il est protégé par un bouclier qui ne tombe que si les deux joueurs
// frappent chacun un cristal en même temps. Ensuite, on peut le frapper un moment.
// cfg : { x, y, hp, name, sheet, attacks: ['strike' | 'rain' | 'wave'], color, final }
// Planche (3x2 cases de 512) : 0 attente, 1 bras levés (appel), 2 attaque, 3 cœur qui brille, 4 aïe, 5 KO.
export class Boss extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, cfg, arena) {
    const art = !!cfg.sheet && scene.textures.exists(cfg.sheet);
    const key = art ? cfg.sheet : bossPlaceholder(scene, 'boss_ph_' + (cfg.id || 'x'), cfg.bodyColor || 0x7d74c4, cfg.color);
    super(scene, cfg.x, cfg.y, key, art ? 0 : undefined);
    this.art = art;
    this.cfg = cfg;
    this.bossName = cfg.name;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.setScale(SHEETS.boss.scale).setDepth(14);
    this.body.setSize(270, 330).setOffset(121, 90);
    this.poseUntil = 0;
    this.pose = 0;
    this.arena = arena;
    this.homeY = cfg.y;
    this.maxHp = cfg.hp;
    this.hp = cfg.hp;
    this.state = 'sleep';
    this.nextAttack = 0;
    this.nextSummon = 0;
    this.stunUntil = 0;
    this.attackIndex = 0;
    this.shieldScale = SHEETS.boss.scale * 1.1;
    this.shield = scene.add.image(cfg.x, cfg.y, bubbleKey(scene)).setDepth(15).setScale(this.shieldScale).setTint(cfg.color || 0xffffff);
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
      const xs = (a.switches || []).map(s => s.x).sort((p, q) => p - q);
      const lo = xs.length > 1 ? xs[0] + 240 : a.x0 + 700, hi = xs.length > 1 ? xs[xs.length - 1] - 240 : a.x1 - 700;
      const cx = (lo + hi) / 2, half = Math.max(120, (hi - lo) / 2);
      tx = cx + Math.sin(time / (this.cfg.final ? 1700 : 2300)) * half;
      ty = this.homeY + Math.sin(time / 700) * 35;
      if (time > this.nextAttack) {
        const list = this.cfg.attacks;
        const kind = list[this.attackIndex++ % list.length];
        this.setPose(2, 700);
        this.scene.bossAttack(this, kind);
        const base = this.cfg.final ? 3000 : 3600;
        this.nextAttack = time + base - (1 - this.hp / this.maxHp) * 900;
      }
      if (time > this.nextSummon) {
        this.setPose(1, 1000);
        this.scene.bossSummon(this);
        this.nextSummon = time + (this.cfg.final ? 15000 : 20000);
      }
    } else if (this.state === 'stunned') {
      ty = a.floorY - 200;
      this.setAngle(Math.sin(time / 120) * 6);
      if (time > this.stunUntil) this.raiseShield();
    } else if (this.state === 'dead') {
      b.setVelocity(0, 0);
      if (this.art) this.setFrame(5);
      return;
    }
    b.setVelocity((tx - this.x) * 2.5, (ty - this.y) * 2.5);
    if (this.art) {
      let f = time < this.poseUntil ? this.pose : (Math.floor(time / 900) % 3 === 2 ? 3 : 0);
      if (this.state === 'stunned') f = 4;
      this.setFrame(f);
      // les images regardent vers la gauche : on retourne le boss vers les joueurs
      const avg = this.scene.players.reduce((s, p) => s + p.x, 0) / 2;
      this.setFlipX(avg > this.x + 40);
    }
    this.shield.setPosition(this.x, this.y);
    this.shield.setVisible(this.state === 'shield' || this.state === 'sleep');
    this.shield.setAlpha(0.8 + Math.sin(time / 240) * 0.18).setScale(this.shieldScale * (1 + Math.sin(time / 520) * 0.02));
  }

  setPose(f, ms) { this.pose = f; this.poseUntil = this.scene.time.now + ms; }

  breakShield(time) {
    if (this.state !== 'shield') return false;
    this.state = 'stunned';
    this.stunUntil = time + T.bossStunMs;
    sfx.shield();
    this.scene.playFx('magic', this.x, this.y, 1.8, 0x9ffcf2);
    this.scene.cameras.main.flash(200, 160, 255, 245);
    return true;
  }

  raiseShield() {
    this.state = 'shield';
    this.setAngle(0);
    this.nextAttack = this.scene.time.now + 1500;
    this.scene.onBossShieldBack();
  }

  takeHit(dmg) {
    if (!this.vulnerable) {
      this.scene.floatText(this.x, this.y - 180, 'Bouclier !', '#9ffcf2');
      return false;
    }
    this.hp = Math.max(0, this.hp - dmg);
    this.setAlpha(0.4);
    this.scene.time.delayedCall(100, () => this.active && this.setAlpha(1));
    this.scene.floatText(this.x, this.y - 180, `-${dmg}`, '#ffe27a');
    if (this.hp <= 0) {
      this.state = 'dead';
      this.scene.onBossDefeated(this);
    }
    return true;
  }
}
