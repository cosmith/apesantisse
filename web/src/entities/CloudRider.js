// Un héros sur son petit nuage : c'est ainsi que les enfants voyagent sur la carte du monde
// (personne ne marche dans le vide entre les îles).
// Planche « carte_hero_<id> » : cases de 432 x 384, 7 par ligne, le centre du nuage au milieu de la case
// et le bas du nuage à 85 % de la hauteur. Le héros regarde vers la droite.
import { WORLD_H } from '../worldmap.js';
import { HERO_ANIMS } from '../heroAnims.js';
import { glowKey, shadowKey, puffKey, twinkleKey } from '../ui/props.js';

const SCALE = 0.6, FOOT = 0.85;
const REST_AFTER = 6000;   // au bout de ce temps sans bouger, l'enfant s'assoit au bord et s'endort
const ANIMS = { hover: [0, 12, 5, -1], go: [12, 3, 14, 0], fly: [15, 8, 10, -1], rest: [23, 10, 10 / 3, -1] };   // première image, nombre, images par seconde, boucle

export class CloudRider {
  constructor(scene, hero, x, y, face = 1) {
    this.scene = scene; this.hero = hero; this.face = face;
    this.key = 'carte_hero_' + hero.id;
    this.ok = scene.textures.exists(this.key);
    this.t = Math.random() * 6; this.lean = 0; this.still = 0; this.land = 0; this.trail = 0;
    this.state = ''; this.away = false;
    this.glow = scene.add.image(x, y, glowKey(scene)).setTint(hero.hex).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    this.shadow = scene.add.image(x, y, shadowKey(scene)).setAlpha(0);
    if (this.ok) {
      for (const [n, [start, count, frameRate, repeat]] of Object.entries(ANIMS)) {
        const key = this.key + '_' + n;
        if (!scene.anims.exists(key)) scene.anims.create({ key, frames: scene.anims.generateFrameNumbers(this.key, { start, end: start + count - 1 }), frameRate, repeat });
      }
      this.sprite = scene.add.sprite(x, y, this.key, 0).setOrigin(0.5, FOOT).setScale(SCALE);
    } else {
      // image de secours si la planche manque : le héros du jeu, debout
      this.sprite = scene.add.sprite(x, y, 'hero_' + hero.id, HERO_ANIMS.idle[1]).setOrigin(0.5, 0.94).setScale(0.62);
    }
    // arrivée : le nuage apparaît dans une petite bouffée
    const s = this.sprite, sc = s.scale;
    s.setScale(sc * 0.5).setAlpha(0);
    scene.tweens.add({ targets: s, scale: sc, alpha: 1, duration: 320, ease: 'Back.Out' });
    this.puffs(x, y + 50, 5);
  }

  // (x, y) : là où est le héros ; (vx, vy) : sa vitesse ; overLand : survole-t-il une île ouverte ?
  update(x, y, vx, vy, dt, overLand) {
    if (this.away) return;
    const sec = dt / 1000;
    this.t += sec;
    const moving = Math.hypot(vx, vy) > 90;
    if (Math.abs(vx) > 40) this.face = vx < 0 ? -1 : 1;
    this.still = moving ? 0 : this.still + dt;
    this.land += ((overLand ? 1 : 0) - this.land) * Math.min(1, sec * 6);
    this.lean += ((moving ? Phaser.Math.Clamp(vx / 520, -1, 1) * 0.1 : 0) - this.lean) * Math.min(1, sec * 9);
    // le nuage flotte : il monte et descend doucement
    const bob = Math.sin(this.t * 2.3) * 5 + Math.sin(this.t * 1.1 + 1) * 2;
    const base = y + 62;                       // le bas du nuage
    const depth = 10 + y / WORLD_H;
    const s = this.sprite;
    s.setPosition(x, base + bob).setFlipX(this.face < 0).setRotation(this.lean).setDepth(depth);
    if (this.ok) {
      const want = moving ? 'fly' : this.still > REST_AFTER ? 'rest' : 'hover';
      if (want !== this.state) {
        this.state = want;
        if (want === 'fly') { s.play(this.key + '_go'); s.chain(this.key + '_fly'); this.puffs(x - this.face * 40, base - 20, 3); }
        else { s.chain(); s.play(this.key + '_' + want); }
      }
    } else {
      const anim = 'hero_' + this.hero.id + '_idle';
      if (this.scene.anims.exists(anim) && s.anims.currentAnim?.key !== anim) s.anims.play(anim, true);
    }
    // l'ombre ne se pose que sur une île ; au-dessus du vide il reste la lueur du nuage
    this.shadow.setPosition(x, base + 16).setDepth(depth - 0.0006).setAlpha(this.land * 0.9).setScale(1.2 - bob * 0.008, 1);
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 3);
    this.glow.setPosition(x, base - 6 + bob).setDepth(depth - 0.0004).setScale(0.66, 0.2).setAlpha((0.3 + 0.12 * pulse) * (1 - this.land * 0.45));
    // la traînée : petites bouffées et étincelles derrière le nuage
    if (moving) {
      this.trail -= dt;
      if (this.trail <= 0) {
        this.trail = 95;
        const bx = x - this.face * (92 + Math.random() * 26) - vx * 0.03, by = base - 34 + Math.random() * 30;
        this.puff(bx, by, -vx * 0.1, -vy * 0.1 - 12, depth - 0.0002);
        if (Math.random() < 0.6) this.twinkle(bx + (Math.random() - 0.5) * 50, by + (Math.random() - 0.5) * 40, depth - 0.0001);
      }
    }
  }

  puff(x, y, dx, dy, depth) {
    const sc = this.scene, k = 0.28 + Math.random() * 0.2;
    const p = sc.add.image(x, y, puffKey(sc)).setScale(k).setAlpha(0.7).setDepth(depth ?? this.sprite.depth - 0.0002).setAngle(Math.random() * 360);
    sc.tweens.add({ targets: p, x: x + dx, y: y + dy, scale: k * 2.1, alpha: 0, duration: 520 + Math.random() * 180, ease: 'Sine.Out', onComplete: () => p.destroy() });
  }

  twinkle(x, y, depth) {
    const sc = this.scene, k = 0.3 + Math.random() * 0.35;
    const p = sc.add.image(x, y, twinkleKey(sc)).setScale(0).setTint(this.hero.hex).setBlendMode(Phaser.BlendModes.ADD).setDepth(depth);
    sc.tweens.add({ targets: p, scale: k, angle: 90, duration: 220, yoyo: true, ease: 'Sine.Out', onComplete: () => p.destroy() });
  }

  // une bouffée ronde autour du nuage (arrivée, départ)
  puffs(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.15 + 0.7 * i / Math.max(1, n - 1)) + Math.PI;   // en éventail vers le haut
      this.puff(x + Math.cos(a) * 40, y + 10 + Math.sin(a) * 10, Math.cos(a) * 46, Math.sin(a) * 30 + 26);
    }
  }

  // Le nuage plonge vers le lieu où l'on entre.
  dive(tx, ty, ms = 380) {
    this.away = true;
    const s = this.sprite, sc = this.scene;
    if (this.ok) { s.chain(); s.play(this.key + '_fly'); }
    s.setFlipX(tx < s.x).setRotation(0);
    this.puffs(s.x, s.y - 20, 4);
    sc.tweens.add({ targets: s, x: tx, y: ty, scale: s.scale * 0.35, alpha: 0, duration: ms, ease: 'Cubic.In' });
    sc.tweens.add({ targets: [this.glow, this.shadow], alpha: 0, duration: ms * 0.5 });
  }
}
