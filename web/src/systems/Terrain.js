import { COSTS, OUTLINE, PLANK_MAX } from '../config.js';
import { sfx } from '../sfx.js';
import { addPiece } from '../art.js';
import { platformTexture, PLATFORM_TOP } from '../placeholders.js';
import { UI } from '../ui/theme.js';
import { plankKey, PLANK_TOP } from '../ui/props.js';
import { floatText, chips } from './effects.js';

const PLANK_W = 190, PLANK_COST = COSTS.plank.wood;

// Tout flotte : on saute à travers une plateforme par dessous, et on se pose dessus.
export function oneWay(body) {
  body.checkCollision.down = body.checkCollision.left = body.checkCollision.right = false;
}

// Ce sur quoi on marche dans un niveau : nuages, rochers (certains bougent), falaises, planches posées par les joueurs.
// Le corps physique d'une plateforme est un mince trait invisible sur son dessus ; l'image est à part.
export class Terrain {
  constructor(scene, L) {
    this.scene = scene; this.L = L; this.art = scene.A;
    this.platforms = scene.physics.add.staticGroup();
    this.solids = scene.physics.add.staticGroup();   // on ne passe pas à travers
    this.movers = [];                                // rochers mobiles et bateaux (ceux-là se déplacent eux-mêmes : custom)
    this.planks = [];
    L.platforms.forEach(p => this.addPlatform(p));
    L.movers.forEach(m => this.addMover(m));
    L.solids.forEach(s => this.addCliff(s));
  }

  // Ajoute un nuage, un rocher ou un bout de passerelle. hidden : il apparaîtra plus tard (voir reveal).
  addPlatform(p, hidden = false) {
    const sc = this.scene, { grand, rocher } = this.art;
    let img;
    if (p.t === 'invisible') img = sc.add.container(0, 0);
    else if (p.t === 'cloud' && grand) img = this.cloudImage(p.x, p.y, p.w);
    else if (p.t === 'rock' && rocher) img = this.rockImage(p.x, p.y, p.w);
    else img = sc.add.image(p.x, p.y - PLATFORM_TOP, platformTexture(sc, p.t, p.w, sc.U)).setOrigin(0).setDepth(8);
    const zone = this.addGround(p.x + p.w / 2, p.y, p.w);
    if (hidden) { img.setAlpha(0); zone.body.enable = false; }
    return { img, zone };
  }
  addGround(x, y, w) {
    const zone = this.scene.add.zone(x, y + 15, w, 30);
    this.platforms.add(zone);
    oneWay(zone.body);
    return zone;
  }
  reveal(pf, delay = 0) {
    this.scene.tweens.add({ targets: pf.img, alpha: 1, delay, duration: 350, onStart: () => { pf.zone.body.enable = true; sfx.build(); } });
  }

  // Un nuage de largeur w : plusieurs images de nuages qui se chevauchent.
  cloudImage(x, y, w) {
    const sc = this.scene, { grand, moyen, petit } = this.art;
    const c = sc.add.container(0, 0).setDepth(8);
    const rnd = new Phaser.Math.RandomDataGenerator([String(x + y)]);
    if (w <= 260 && petit) {
      c.add(addPiece(sc, x + w / 2, y, petit).setScale((w + 70) / petit.width));
      return c;
    }
    const clouds = [grand, moyen].filter(Boolean);
    const n = Math.max(1, Math.round(w / 300)), step = w / n;
    for (let i = 0; i < n; i++) {
      const cloud = rnd.pick(clouds);
      const scale = Phaser.Math.Clamp((step * 1.4) / cloud.width, 0.7, 1.5);
      c.add(addPiece(sc, x + step * (i + 0.5), y, cloud).setScale(scale).setFlipX(rnd.frac() < 0.5));
    }
    return c;
  }
  rockImage(x, y, w) {
    const { rocher } = this.art;
    return this.scene.add.container(0, 0).setDepth(8)
      .add(addPiece(this.scene, x + w / 2, y, rocher).setScale((w * 1.25) / rocher.width));
  }

  // Rocher qui bouge tout seul.
  addMover(m) {
    const sc = this.scene, { rocher } = this.art;
    let img;
    if (rocher) {
      const { key, width, height, line } = rocher;
      const scale = (m.w * 1.25) / width, top = line * height;
      img = sc.physics.add.image(m.x + m.w / 2, m.y - top * scale + height * scale / 2, key).setScale(scale).setDepth(8);
      img.body.setSize(m.w / scale, 30 / scale).setOffset((width - m.w / scale) / 2, top);
    } else {
      img = sc.physics.add.image(m.x + m.w / 2, m.y - PLATFORM_TOP + 60, platformTexture(sc, m.t, m.w, sc.U)).setDepth(8);
      img.body.setSize(m.w, 30).setOffset(0, PLATFORM_TOP);
    }
    img.body.setAllowGravity(false).setImmovable(true);
    oneWay(img.body);
    img.start = { x: img.x, y: img.y };
    img.path = m;   // { dx, dy, ms } : jusqu'où il va, et en combien de temps
    this.movers.push(img);
  }

  // Falaise de la courte échelle : un gros tas de nuages, solide de tous les côtés.
  addCliff(s) {
    const sc = this.scene, { grand, moyen } = this.art;
    this.solids.add(sc.add.zone(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h));
    if (!grand) {
      const g = sc.add.graphics().setDepth(7);
      g.fillStyle(OUTLINE).fillRoundedRect(s.x - 6, s.y - 6, s.w + 12, s.h + 12, 40);
      g.fillStyle(sc.U.cloud).fillRoundedRect(s.x, s.y, s.w, s.h, 36);
      g.fillStyle(sc.U.cloudTop).fillRoundedRect(s.x + 10, s.y + 10, s.w - 20, s.h * 0.4, 30);
      return;
    }
    const pile = sc.add.container(0, 0).setDepth(7);
    const clouds = [grand, moyen || grand];
    const rows = Math.ceil(Math.min(s.h, 700) / 110), n = Math.max(2, Math.round(s.w / 230));
    for (let r = rows - 1; r >= 0; r--) {
      for (let i = 0; i < n; i++) {
        const cloud = clouds[(i + r) % 2];
        const img = addPiece(sc, s.x + (s.w / n) * (i + 0.5), s.y + r * 110, cloud).setScale(Math.min(0.95, 600 / cloud.width));
        if (r > 0) img.setTint(0xd9d0f5);
        pile.add(img);
      }
    }
  }

  // Petits décors sans collision.
  addDecor() {
    const sc = this.scene, { decor } = this.art;
    for (const d of this.L.decor) {
      const key = d.key || decor[d.i % decor.length];
      if (!sc.textures.exists(key)) continue;
      const img = sc.add.image(d.x, d.y, key).setOrigin(0.5, d.o ?? 0.5).setScale(d.s ?? 1).setDepth(4);
      if (img.displayHeight > 360) img.setScale(img.scale * 360 / img.displayHeight);
      if (d.float) {
        sc.tweens.add({ targets: img, y: d.y - 25, angle: { from: -6, to: 6 }, duration: 2200 + (d.x % 900), yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
  }

  // Bas + hache : pose une planche. Au sol, elle prolonge le chemin devant soi ; en l'air, elle se met sous les pieds
  // (dans ce monde tout flotte : la planche reste où on la pose).
  placePlank(p) {
    const sc = this.scene;
    if (sc.wood < PLANK_COST) {
      sfx.nope();
      floatText(sc, p.x, p.y - 150, `Il faut ${PLANK_COST} bois pour une planche`, UI.missing, 28);
      return;
    }
    const feet = p.body.bottom;
    const x = p.grounded ? p.x + p.facing * (PLANK_W / 2 + 30) : p.x + p.facing * 24;
    const y = p.grounded ? feet : feet + 14;
    sc.wood -= PLANK_COST;
    const img = sc.add.image(x, y - PLANK_TOP + 26, plankKey(sc, PLANK_W)).setDepth(8);
    const zone = this.addGround(x, y, PLANK_W);
    zone.isPlank = true;
    sc.tweens.add({ targets: img, scale: { from: 0.5, to: 1 }, duration: 170, ease: 'Back.Out' });
    chips(sc, x, y, 5);
    sfx.plank();
    p.playSpecial('lever', 260);
    floatText(sc, x, y - 50, `-${PLANK_COST} bois`, UI.wood, 24);
    this.planks.push({ img, zone });
    // trop de planches à la fois : la plus vieille s'en va
    if (this.planks.length > PLANK_MAX) {
      const old = this.planks.shift();
      old.zone.destroy();
      sc.tweens.add({ targets: old.img, alpha: 0, y: old.img.y + 40, duration: 400, onComplete: () => old.img.destroy() });
    }
    if (!sc.plankTold) { sc.plankTold = true; sc.say(`Une planche ! Elle flotte là où vous la posez. Chaque planche coûte ${PLANK_COST} bois.`, 3600); }
  }

  // Fait aller et venir les rochers mobiles.
  update(time) {
    for (const m of this.movers) {
      if (m.custom) continue;
      const { dx, dy, ms } = m.path, k = (Math.sin(time / ms * Math.PI * 2) + 1) / 2;
      m.body.setVelocity((m.start.x + dx * k - m.x) * 10, (m.start.y + dy * k - m.y) * 10);
    }
  }

  // Le grand nuage le plus proche de x, du bon côté du mur de l'arène (inArena) : un endroit toujours sûr.
  nearestCloud(x, inArena) {
    const { arena, platforms, spawn } = this.L;
    let best = null, bd = Infinity;
    for (const pf of platforms) {
      if (pf.t !== 'cloud' || pf.w < 300 || inArena !== (pf.x >= arena.x0 - 10)) continue;
      const cx = Phaser.Math.Clamp(x, pf.x + 90, pf.x + pf.w - 90), d = Math.abs(cx - x);
      if (d < bd) { bd = d; best = { x: cx, y: pf.y - 130 }; }
    }
    return best || { ...spawn[0] };
  }
}
