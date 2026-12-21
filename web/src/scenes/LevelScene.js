import { GAME_W, GAME_H, TUNING as T, CONTROLS, SHOOT_CODES, FONT, OUTLINE, HEROES } from '../config.js';
import { createAllTextures, platformTexture, PLATFORM_TOP } from '../assets.js';
import { sfx } from '../sfx.js';
import { music } from '../music.js';
import { Player } from '../entities/Player.js';
import { Monster, goldFor } from '../entities/Monster.js';
import { Boss } from '../entities/Boss.js';
import { Loot } from '../systems/Loot.js';
import { Tree, BuildSign, Lever, CrystalSwitch, Stall } from '../systems/Interactables.js';
import { Dialog } from '../systems/Dialog.js';
import { Hud } from '../systems/Hud.js';
import { loadUniverseArt, universeArt, makeMonsterAnims, makeCommonAnims, PLATFORM_LINE, icon } from '../art.js';
import { byId } from '../universes.js';
import { State } from '../state.js';
import { SKY1 } from '../levels/sky1.js';
import { generateLevel } from '../levels/generator.js';
import { openMarket } from '../ui/market.js';
import { UI, TXT, panel, pillKey, button, title, keycap, lightRays, sparkles } from '../ui/theme.js';

// Le niveau du ciel est fait à la main ; il a l'ancienne forme (un seul pont, un seul levier) : on la met à jour.
function normalize(L) {
  return {
    ...L,
    bridges: L.bridges || (L.bridge ? [L.bridge] : []),
    levers: L.levers || (L.lever ? [{ ...L.lever, stairs: L.stairs || [] }] : []),
    flyPotions: L.flyPotions || (L.flyPotion ? [L.flyPotion] : []),
    boats: L.boats || [], shops: L.shops || [], decor: L.decor || [], movers: L.movers || [], solids: L.solids || [],
  };
}

// Scène d'un niveau : un univers, ses plateformes, ses monstres, son boss et son cristal.
export class LevelScene extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) {
    this.setup = data;                      // { uid }
    this.U = byId(data.uid);
    const done = State.d.done.filter(id => id !== this.U.id).length;
    this.difficulty = done;
    this.L = normalize(this.U.id === 'ciel' ? SKY1 : generateLevel(this.U, { index: done, shop: done % 3 === 2 }));
  }

  preload() {
    loadUniverseArt(this, this.U.art);
  }

  // or et bois : communs aux deux joueurs et gardés dans la partie
  get gold() { return State.d.gold; }
  set gold(v) { State.d.gold = v; }
  get wood() { return State.d.wood; }
  set wood(v) { State.d.wood = v; }

  create() {
    const L = this.L, U = this.U;
    createAllTextures(this, HEROES);
    makeCommonAnims(this);
    this.A = universeArt(this, U.art);
    makeMonsterAnims(this, this.A.monsters);
    this.hasArt = (k) => !!k && this.textures.exists(k);

    this.kills = 0;
    this.crystalTaken = false;
    this.startTime = this.time.now;
    this.arenaLocked = false;
    this.finished = false;
    this.paused = false;
    // la scène est réutilisée d'un monde à l'autre : on remet ces drapeaux à zéro
    this.leaving = false;
    this.victoryShown = false;
    this.pauseUi = null;
    this.talksDone = new Set();
    this.flyDuration = T.flyDuration * (State.has('volLong') ? 1.6 : 1);
    this.magnetRadius = State.has('aimant') ? 420 : 170;

    this.physics.world.setBounds(0, 0, L.width, GAME_H);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.cameras.main.setBounds(0, 0, L.width, GAME_H);

    this.drawBackground();
    this.buildPlatforms();

    this.loot = new Loot(this);
    this.interactables = [];
    this.projectiles = [];
    this.buildInteractables();
    this.spawnPlayers();
    this.spawnMonsters();
    this.buildArena();
    this.placeLoot();
    this.setupColliders();

    this.dialog = new Dialog(this);
    this.hud = new Hud(this, this.players);

    this.camTarget = this.add.zone(this.players[0].x, GAME_H / 2, 2, 2);
    this.cameras.main.startFollow(this.camTarget, true, 0.09, 0.09);
    this.cameras.main.fadeIn(500);

    this.fx = this.add.graphics().setDepth(30);
    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-SPACE', () => { if (this.paused) this.quitToMap(); });
    this.input.keyboard.on('keydown', (e) => {
      this.players.forEach((p, i) => { if (SHOOT_CODES[i].includes(e.code)) p.shootQueued = true; });
    });
    this.input.keyboard.addCapture(['SPACE', 'TAB']);
    this.lastRegen = 0;

    music.play(U.music);
    this.events.once('shutdown', () => music.stop());
    if (location.hash.includes('debug')) this.physics.world.createDebugGraphic();
  }

  // ---------------------------------------------------------------- décor
  drawBackground() {
    if (this.A.bg) return this.drawImageBackground(this.A.bg);
    const U = this.U, L = this.L;
    const key = 'sky_' + U.id;
    if (!this.textures.exists(key)) {
      const c = this.textures.createCanvas(key, GAME_W, GAME_H);
      const ctx = c.getContext();
      const grd = ctx.createLinearGradient(0, 0, 0, GAME_H);
      grd.addColorStop(0, U.sky[0]); grd.addColorStop(0.5, U.sky[1]); grd.addColorStop(1, U.sky[2]);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      c.refresh();
    }
    this.add.image(0, 0, key).setOrigin(0).setScrollFactor(0).setDepth(-100);
    const rnd = new Phaser.Math.RandomDataGenerator([U.id]);
    const layer = (factor, color, alpha, y0, y1, size, depth) => {
      const g = this.add.graphics().setScrollFactor(factor).setDepth(depth);
      const width = GAME_W + L.width * factor;
      for (let x = -200; x < width; x += rnd.between(380, 620)) {
        const y = rnd.between(y0, y1), s = size * rnd.realInRange(0.7, 1.3);
        g.fillStyle(color, alpha);
        g.fillCircle(x, y, s); g.fillCircle(x + s, y - s * 0.4, s * 1.1); g.fillCircle(x + s * 2.1, y, s * 0.9);
        g.fillRoundedRect(x - s * 0.5, y, s * 3.2, s * 0.8, s * 0.4);
      }
    };
    layer(0.15, U.cloudTop, 0.18, 250, 700, 90, -80);
    layer(0.35, U.cloud, 0.22, 400, 900, 70, -70);
  }

  // Décor peint en plusieurs couches qui défilent à des vitesses différentes (effet de profondeur).
  drawImageBackground(keys) {
    const factors = [0, 0.08, 0.2, 0.4];
    this.skyLayers = keys.map((k, i) => {
      const src = this.textures.get(k).getSourceImage();
      const scale = GAME_H / src.height;
      const t = this.add.tileSprite(0, 0, GAME_W, GAME_H, k).setOrigin(0).setScrollFactor(0).setDepth(-100 + i);
      t.setTileScale(scale, scale);
      t.factor = factors[i];
      t.scaleUsed = scale;
      return t;
    });
  }

  buildPlatforms() {
    const L = this.L, A = this.A;
    this.platforms = this.physics.add.staticGroup();
    this.solids = this.physics.add.staticGroup();
    this.movers = [];

    L.platforms.forEach(p => this.addPlatform(p));
    for (const m of L.movers) this.addMover(m);
    for (const s of L.solids) {
      const z0 = this.add.zone(s.x + s.w / 2, s.y + s.h / 2, s.w, s.h);
      this.solids.add(z0);
      if (A.grand) { this.cloudCliff(s); continue; }
      const g = this.add.graphics().setDepth(7);
      g.fillStyle(OUTLINE).fillRoundedRect(s.x - 6, s.y - 6, s.w + 12, s.h + 12, 40);
      g.fillStyle(this.U.cloud).fillRoundedRect(s.x, s.y, s.w, s.h, 36);
      g.fillStyle(this.U.cloudTop).fillRoundedRect(s.x + 10, s.y + 10, s.w - 20, s.h * 0.4, 30);
    }
  }

  // Rocher qui bouge (ou bateau volant) : le corps physique est un mince trait sur son dessus.
  addMover(m, hidden = false) {
    const A = this.A;
    let img;
    const artKey = m.t === 'boat' ? null : A.rocher;
    if (artKey) {
      const tex = this.textures.get(artKey).getSourceImage();
      const sc = (m.w * 1.25) / tex.width, top = (PLATFORM_LINE[artKey] ?? 0.12) * tex.height;
      img = this.physics.add.image(m.x + m.w / 2, m.y - top * sc + tex.height * sc / 2, artKey).setScale(sc).setDepth(8);
      img.body.setAllowGravity(false).setImmovable(true);
      img.body.setSize(m.w / sc, 30 / sc).setOffset((tex.width - m.w / sc) / 2, top);
    } else {
      const key = platformTexture(this, m.t, m.w, this.U);
      img = this.physics.add.image(m.x + m.w / 2, m.y - PLATFORM_TOP + 60, key).setDepth(8);
      img.body.setAllowGravity(false).setImmovable(true);
      img.body.setSize(m.w, 30).setOffset(0, PLATFORM_TOP);
    }
    img.body.checkCollision.down = img.body.checkCollision.left = img.body.checkCollision.right = false;
    img.start = { x: img.x, y: img.y };
    img.cfg = m;
    img.t0 = 0;
    if (m.t === 'boat') {
      // voile et mât du bateau volant (icône agrandie, ou dessin simple)
      const [bt, bf] = icon(this, 'boat');
      img.sail = this.add.image(img.x, img.y - 70, bt, bf).setScale(2.6).setDepth(7);
    }
    if (hidden) { img.setAlpha(0); img.body.enable = false; if (img.sail) img.sail.setAlpha(0); img.waiting = true; }
    this.movers.push(img);
    return img;
  }

  // ---- plateformes peintes (vraies images)
  // Un nuage de largeur w : plusieurs images de nuages qui se chevauchent.
  cloudArt(x, y, w) {
    const A = this.A;
    const c = this.add.container(0, 0).setDepth(8);
    const rnd = new Phaser.Math.RandomDataGenerator([String(x + y)]);
    if (w <= 260 && A.petit) {
      const t = this.textures.get(A.petit).getSourceImage();
      const sc = (w + 70) / t.width;
      c.add(this.add.image(x + w / 2, y, A.petit).setOrigin(0.5, PLATFORM_LINE[A.petit] ?? 0.1).setScale(sc));
      return c;
    }
    const keys = [A.grand, A.moyen].filter(Boolean);
    const n = Math.max(1, Math.round(w / 300)), step = w / n;
    for (let i = 0; i < n; i++) {
      const key = rnd.pick(keys);
      const t = this.textures.get(key).getSourceImage();
      const sc = Phaser.Math.Clamp((step * 1.4) / t.width, 0.7, 1.5);
      c.add(this.add.image(x + step * (i + 0.5), y, key).setOrigin(0.5, PLATFORM_LINE[key] ?? 0.1).setScale(sc).setFlipX(rnd.frac() < 0.5));
    }
    return c;
  }

  rockArt(x, y, w) {
    const k = this.A.rocher;
    const t = this.textures.get(k).getSourceImage();
    const c = this.add.container(0, 0).setDepth(8);
    c.add(this.add.image(x + w / 2, y, k).setOrigin(0.5, PLATFORM_LINE[k] ?? 0.12).setScale((w * 1.25) / t.width));
    return c;
  }

  // La falaise de la courte échelle : un gros tas de nuages.
  cloudCliff(s) {
    const A = this.A;
    const c = this.add.container(0, 0).setDepth(7);
    const rows = Math.ceil(Math.min(s.h, 700) / 110);
    const keys = [A.grand, A.moyen || A.grand];
    for (let r = rows - 1; r >= 0; r--) {
      const n = Math.max(2, Math.round(s.w / 230));
      for (let i = 0; i < n; i++) {
        const key = keys[(i + r) % 2];
        const t = this.textures.get(key).getSourceImage();
        const im = this.add.image(s.x + (s.w / n) * (i + 0.5), s.y + r * 110, key).setOrigin(0.5, PLATFORM_LINE[key] ?? 0.1).setScale(Math.min(0.95, 600 / t.width));
        if (r > 0) im.setTint(0xd9d0f5);
        c.add(im);
      }
    }
    return c;
  }

  decorArt() {
    for (const d of this.L.decor) {
      const key = d.key || this.A.decor[(d.i || 0) % Math.max(1, this.A.decor.length)];
      if (!this.hasArt(key)) continue;
      const im = this.add.image(d.x, d.y, key).setOrigin(0.5, d.o ?? 0.5).setScale(d.s ?? 1).setDepth(d.front ? 9 : 4);
      if (im.displayHeight > 360) im.setScale(im.scale * 360 / im.displayHeight);
      if (d.float) {
        this.tweens.add({ targets: im, y: d.y - 25, angle: { from: -6, to: 6 }, duration: 2200 + (d.x % 900), yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
    }
  }

  // Ajoute un nuage / rocher / passerelle où l'on peut sauter à travers par dessous.
  addPlatform(p, hidden = false) {
    let img;
    if (p.t === 'invisible') img = this.add.container(0, 0);
    else if (p.t === 'cloud' && this.A.grand) img = this.cloudArt(p.x, p.y, p.w);
    else if (p.t === 'rock' && this.A.rocher) img = this.rockArt(p.x, p.y, p.w);
    else img = this.add.image(p.x, p.y - PLATFORM_TOP, platformTexture(this, p.t, p.w, this.U)).setOrigin(0).setDepth(8);
    const z = this.add.zone(p.x + p.w / 2, p.y + 15, p.w, 30);
    this.platforms.add(z);
    const b = z.body;
    b.checkCollision.down = b.checkCollision.left = b.checkCollision.right = false;
    if (hidden) { img.setAlpha(0); b.enable = false; }
    return { img, zone: z };
  }

  revealPlatform(pf, delay = 0) {
    this.tweens.add({ targets: pf.img, alpha: 1, delay, duration: 350, onStart: () => { pf.zone.body.enable = true; sfx.build(); } });
  }

  // --------------------------------------------------------- interactions
  buildInteractables() {
    const L = this.L, A = this.A;
    for (const t of L.trees) this.interactables.push(new Tree(this, t.x, t.y));

    // Passerelles à construire : planche par planche.
    for (const br of L.bridges) {
      const planks = [];
      const n = Math.round(br.w / 100);
      const art = A.passerelle;
      for (let i = 0; i < n; i++) planks.push(this.addPlatform({ t: art ? 'invisible' : 'bridge', x: br.x + i * (br.w / n), y: br.y, w: Math.ceil(br.w / n) }, true));
      let bridgeImg = null;
      if (art) {
        const t = this.textures.get(art).getSourceImage();
        const sc = (br.w + 40) / t.width;
        bridgeImg = this.add.image(br.x - 20, br.y, art).setOrigin(0, PLATFORM_LINE[art] ?? 0.35).setScale(sc).setDepth(8);
        bridgeImg.setCrop(0, 0, 0, t.height);
        if (A.pg && A.pd) {
          this.add.image(br.x - 30, br.y + 20, A.pg).setOrigin(0.5, 0.8).setScale(0.8).setDepth(7);
          this.add.image(br.x + br.w + 30, br.y + 20, A.pd).setOrigin(0.5, 0.8).setScale(0.8).setDepth(7);
        }
      }
      this.interactables.push(new BuildSign(this, br.signX, br.y, 'Passerelle', br.cost, () => {
        planks.forEach((pf, i) => this.revealPlatform(pf, i * 180));
        if (bridgeImg) {
          const tw = bridgeImg.frame.realWidth, th = bridgeImg.frame.realHeight;
          this.tweens.addCounter({ from: 0, to: tw, duration: n * 180 + 300, onUpdate: (c) => bridgeImg.setCrop(0, 0, c.getValue(), th) });
        }
        this.say(`Bravo ! Une belle passerelle toute neuve. Vous pouvez passer !`);
      }));
    }

    // Bateaux volants à construire.
    for (const bo of L.boats) {
      const boat = this.addMover({ t: 'boat', x: bo.x0, y: bo.y, w: bo.w, dx: bo.x1 - bo.x0, dy: 0, ms: 12000, boat: true }, true);
      this.interactables.push(new BuildSign(this, bo.signX, bo.y, 'Bateau volant', bo.cost, () => {
        boat.waiting = false;
        boat.t0 = this.time.now;
        boat.body.enable = true;
        this.tweens.add({ targets: [boat, boat.sail], alpha: 1, duration: 600 });
        sfx.build();
        this.playFx('sparkle', boat.x, boat.y - 40, 1.2);
        this.say('Un bateau volant ! Montez à bord tous les deux, il traverse le grand vide.');
      }));
    }

    // Courte échelle : levier en haut de la falaise.
    for (const lv of L.levers) {
      const stairs = lv.stairs.map(s => this.addPlatform(s, true));
      this.interactables.push(new Lever(this, lv.x, lv.y, () => {
        stairs.forEach((pf, i) => this.revealPlatform(pf, i * 250));
        this.say(`Des marches ! Maintenant tout le monde peut monter. Bien joué l'équipe !`);
      }));
    }

    for (const sh of L.shops) this.interactables.push(new Stall(this, sh.x, sh.y, () => this.openShop()));
    this.decorArt();
  }

  spawnPlayers() {
    this.players = HEROES.map((h, i) => new Player(this, this.L.spawn[i].x, this.L.spawn[i].y, {
      index: i, name: State.d.names[i], color: h, texture: 'hero_' + h.id, keys: CONTROLS[i], shoot: SHOOT_CODES[i],
    }));
  }

  spawnMonsters() {
    this.monsters = [];
    this.walkers = [];
    for (const m of this.L.monsters) this.addMonster(m);
  }

  addMonster(data) {
    const m = new Monster(this, data);
    this.monsters.push(m);
    if (!m.kind.flying) this.walkers.push(m);
    return m;
  }

  placeLoot() {
    const L = this.L;
    for (const [x, y] of L.wood) this.loot.spawn('wood', x, y);
    for (const c of L.coins) for (let i = 0; i < c.n; i++) this.loot.spawn('coin', c.x + i * 55, c.y);
    for (const [x, y] of L.lifePotions) this.loot.spawn('life', x, y);
    for (const f of L.flyPotions) if (!f.back) this.loot.spawn('fly', f.x, f.y, { label: 'Potion de vol', home: f });
  }

  buildArena() {
    const A = this.L.arena, U = this.U;
    const b = U.boss;
    this.boss = new Boss(this, {
      ...A.boss, id: U.id, name: b.name, attacks: b.attacks, color: b.color, bodyColor: U.rock,
      sheet: b.sheet || this.A.boss, final: !!b.final,
    }, A);
    this.switches = A.switches.map(s => new CrystalSwitch(this, s.x, s.y, () => this.checkSwitches()));
    this.switches.forEach(s => this.interactables.push(s));
    // murs invisibles fermés quand le combat commence
    this.arenaWalls = [A.x0 - 20, A.x1 + 20].map(x => {
      const z = this.add.zone(x, GAME_H / 2, 40, GAME_H * 2);
      this.solids.add(z);
      z.body.enable = false;
      return z;
    });
  }

  setupColliders() {
    const ph = this.physics;
    ph.add.collider(this.players, this.platforms);
    ph.add.collider(this.players, this.solids);
    ph.add.collider(this.players, this.movers);
    ph.add.collider(this.walkers, this.platforms);
    ph.add.collider(this.walkers, this.solids);
    ph.add.overlap(this.players, this.monsters, (p, m) => { if (m.active && p.hurt(m.damage, m.x)) m.attackUntil = this.time.now + 450; });
    ph.add.overlap(this.players, this.boss, (p, b) => { if (b.state === 'shield') p.hurt(5, b.x); });
  }

  // Coup de hache : touche monstres, boss, arbres, panneaux, leviers, cristaux devant le joueur.
  playerAction(p) {
    const r = p.reach;
    const both = State.has('tourbillon');
    const zone = both
      ? new Phaser.Geom.Rectangle(p.x - r + 10, p.y - 110, r * 2 - 20, 190)
      : new Phaser.Geom.Rectangle(p.facing > 0 ? p.x - 10 : p.x - r + 10, p.y - 110, r, 190);
    const hit = (obj) => Phaser.Geom.Intersects.RectangleToRectangle(zone, obj.getBounds());
    this.slash(p, both);
    for (const m of [...this.monsters]) {
      if (m.active && hit(m)) { this.playFx('hit', m.x, m.y, 0.6); m.takeHit(p.damage, p.x); sfx.hit(); }
    }
    if (this.boss.state !== 'dead' && this.boss.state !== 'sleep' && hit(this.boss)) {
      if (this.boss.takeHit(p.damage)) { sfx.hit(); this.playFx('hit', p.x + p.facing * 90, p.y - 30, 0.8); }
    }
    for (const it of this.interactables) if (it.active && hit(it)) it.onHit(p);
  }

  slash(p, both) {
    const g = this.add.graphics().setDepth(25);
    g.lineStyle(10, 0xffffff, 0.8);
    const cx = p.x + p.facing * 30, cy = p.y - 10;
    const arc = (f) => { g.beginPath(); if (f > 0) g.arc(cx, cy, 95, -1.4, 0.9); else g.arc(cx, cy, 95, Math.PI - 0.9, Math.PI + 1.4); g.strokePath(); };
    arc(p.facing); if (both) arc(-p.facing);
    this.tweens.add({ targets: g, alpha: 0, duration: 160, onComplete: () => g.destroy() });
  }

  // Tir à distance (arc, baguette, lance-pierre, boomerang).
  shoot(p, w) {
    const key = { arrow: 'arrow', star: 'star', boomerang: 'boomerang', stone: 'stone' }[w.shot] || 'arrow';
    let s;
    if (key === 'arrow') { const [t, f] = icon(this, 'arrow'); s = this.add.image(p.x + p.facing * 50, p.y - 20, t, f).setScale(0.45).setAngle(p.facing > 0 ? 45 : -135); }
    else if (key === 'star') { const [t, f] = icon(this, 'star'); s = this.add.image(p.x + p.facing * 50, p.y - 20, t, f).setScale(0.35); }
    else if (key === 'boomerang') { s = this.add.image(p.x + p.facing * 50, p.y - 20, 'icones', 36).setScale(0.4); }
    else { s = this.add.image(p.x + p.facing * 50, p.y - 20, 'spark').setTint(0x8a7a6a).setScale(1.2); }
    s.setDepth(24);
    s.vx = p.facing * (key === 'boomerang' ? 900 : 1150);
    s.born = this.time.now;
    s.life = key === 'boomerang' ? 1100 : 700;
    s.kind = key; s.dmg = w.dmg; s.pierce = !!w.pierce; s.owner = p; s.hitSet = new Set();
    if (key === 'star') this.tweens.add({ targets: s, angle: 360, duration: 500, repeat: -1 });
    if (key === 'boomerang') this.tweens.add({ targets: s, angle: 360 * p.facing, duration: 300, repeat: -1 });
    this.projectiles.push(s);
    sfx.swing();
  }

  updateProjectiles(time, dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const s = this.projectiles[i];
      const age = time - s.born;
      if (s.kind === 'boomerang' && age > s.life / 2) s.vx -= Math.sign(s.vx || 1) * 0;  // demi-tour plus bas
      let vx = s.vx;
      if (s.kind === 'boomerang') vx = s.vx * Math.cos(Math.PI * age / s.life);
      s.x += vx * dt;
      if (s.kind === 'boomerang') s.y += ((s.owner.y - 20) - s.y) * 0.05;
      let gone = age > s.life;
      const b = s.getBounds();
      for (const m of [...this.monsters]) {
        if (!m.active || s.hitSet.has(m) || !Phaser.Geom.Intersects.RectangleToRectangle(b, m.getBounds())) continue;
        s.hitSet.add(m);
        this.playFx('hit', m.x, m.y, 0.5);
        m.takeHit(s.dmg, s.x - Math.sign(vx) * 50, 0.6); sfx.hit();
        if (!s.pierce && s.kind !== 'boomerang') { gone = true; break; }
      }
      const boss = this.boss;
      if (!gone && boss.state !== 'dead' && boss.state !== 'sleep' && !s.hitSet.has(boss) && Phaser.Geom.Intersects.RectangleToRectangle(b, boss.getBounds())) {
        s.hitSet.add(boss);
        boss.takeHit(s.dmg);
        if (!s.pierce) gone = true;
      }
      for (const sw of this.switches) {
        if (!s.hitSet.has(sw) && Phaser.Geom.Intersects.RectangleToRectangle(b, sw.getBounds())) { s.hitSet.add(sw); sw.onHit(); gone = gone || !s.pierce; }
      }
      if (gone) { s.destroy(); this.projectiles.splice(i, 1); }
    }
  }

  // --------------------------------------------------------- évènements
  onMonsterKilled(m, silent) {
    this.kills++;
    State.d.kills = (State.d.kills || 0) + 1;
    this.monsters.splice(this.monsters.indexOf(m), 1);
    const wi = this.walkers.indexOf(m);
    if (wi >= 0) this.walkers.splice(wi, 1);
    if (silent) return;
    this.playFx('puff', m.x, m.y, 0.8, 0xd7ccff);
    this.loot.spawnBurst('coin', m.x, m.y, goldFor(m.maxHp), 80);
    this.gainXp(m.maxHp, m.x, m.y);
  }

  gainXp(n, x, y) {
    const up = State.addXp(n);
    this.floatText(x, y - 110, `+${n} XP`, '#ffe27a', 24);
    if (up) {
      sfx.win();
      this.players.forEach(p => { p.refreshStats(); p.hp = p.maxHp; this.playFx('sparkle', p.x, p.y, 0.9); });
      this.floatText((this.players[0].x + this.players[1].x) / 2, 300, `Niveau ${State.d.level} ! +5 PV pour chacun`, '#ffe27a', 48);
    }
  }

  onPlayerKo(p) {
    this.floatText(p.x, p.y - 140, 'Aïe ! Vite, les potions !', '#ffffff');
    if (p.koPotionsLeft > 0) return;
    p.koPotionsLeft = T.koPotions;
    for (let i = 0; i < T.koPotions; i++) {
      const a = Math.PI + (i / (T.koPotions - 1)) * Math.PI;
      this.loot.spawn('life', p.x + Math.cos(a) * 150, p.y - 20 + Math.sin(a) * 110, { from: { x: p.x, y: p.y }, delay: T.stunMs, owner: p });
    }
  }

  startFlight(x, y, home) {
    const until = this.time.now + this.flyDuration;
    this.players.forEach(p => { p.flyUntil = until; this.playFx('magic', p.x, p.y, 0.8, 0x9ffcf2); });
    sfx.potion();
    this.floatText(x, y - 60, 'On vole !', '#9ffcf2');
    // la potion revient, au cas où il faudrait recommencer
    if (!home) return;
    this.time.delayedCall(this.flyDuration + 500, () => {
      if (!this.loot.items.some(s => s.kind === 'fly' && s.opts.home === home)) this.loot.spawn('fly', home.x, home.y, { label: 'Potion de vol', home });
    });
  }

  // Marchand ambulant : le jeu s'arrête pendant les achats.
  openShop() {
    if (this.paused) return;
    this.paused = true;
    this.physics.pause(); this.tweens.pauseAll(); this.time.paused = true;
    this.input.keyboard.enabled = false;
    openMarket({ title: 'Le marchand ambulant', onClose: () => {
      this.input.keyboard.enabled = true;
      this.input.keyboard.resetKeys();
      this.players.forEach(p => p.refreshStats());
      this.physics.resume(); this.tweens.resumeAll(); this.time.paused = false;
      this.paused = false;
    } });
  }

  checkSwitches() {
    if (this.switches.every(s => s.lit) && this.boss.breakShield(this.time.now)) {
      this.switches.forEach(s => s.reset());
      this.say(`Le bouclier est cassé ! Vite, frappez ${this.boss.bossName} !`, 3500);
    } else if (this.boss.state === 'shield' && this.switches.some(s => s.lit)) {
      this.floatText(this.switches.find(s => s.lit).sprite.x, this.L.arena.switches[0].y - 170, "L'autre cristal, vite !", '#9ffcf2');
    }
  }

  onBossShieldBack() {
    this.say('Le bouclier est revenu ! Frappez encore les deux cristaux ensemble.', 3200);
  }

  // --------------------------------------------------------- attaques des boss
  bossAttack(boss, kind) {
    if (kind === 'rain') return this.bossRain(boss);
    if (kind === 'wave') return this.bossWave(boss);
    return this.bossStrike(boss);
  }

  // Un éclair (ou glaçon, comète…) qui tombe là où un joueur se tient.
  bossStrike(boss) {
    const color = boss.cfg.color;
    const target = Phaser.Utils.Array.GetRandom(this.players);
    const x = target.x, floor = this.L.arena.floorY;
    const warn = this.add.graphics().setDepth(9);
    warn.fillStyle(color, 0.35).fillEllipse(x, floor, 170, 40);
    warn.fillStyle(color, 0.12).fillRect(x - 60, 0, 120, floor);
    this.tweens.add({ targets: warn, alpha: { from: 0.4, to: 1 }, yoyo: true, repeat: 2, duration: 150 });
    this.time.delayedCall(1200, () => {
      warn.destroy();
      if (this.finished) return;
      const g = this.add.graphics().setDepth(26);
      const pts = [];
      for (let y = boss.y + 80, i = 0; y < floor; y += 70, i++) pts.push({ x: x + (i % 2 ? 30 : -30), y });
      pts.push({ x, y: floor });
      g.lineStyle(26, color, 0.5); g.strokePoints([{ x: boss.x, y: boss.y + 80 }, ...pts]);
      g.lineStyle(10, 0xffffff, 1); g.strokePoints([{ x: boss.x, y: boss.y + 80 }, ...pts]);
      this.tweens.add({ targets: g, alpha: 0, duration: 300, onComplete: () => g.destroy() });
      sfx.zap();
      for (const p of this.players) if (Math.abs(p.x - x) < 80) p.hurt(5, x);
    });
  }

  // Une pluie de boules (feu, rochers, bonbons…) : on voit où elles vont tomber.
  bossRain(boss) {
    const A = this.L.arena, color = boss.cfg.color;
    const spots = this.players.map(p => p.x);
    for (let i = 0; i < 3; i++) spots.push(Phaser.Math.Between(A.x0 + 150, A.x1 - 150));
    spots.forEach((x, i) => {
      const y = this.groundBelow(x);
      const warn = this.add.graphics().setDepth(9);
      warn.fillStyle(color, 0.4).fillEllipse(x, y, 130, 30);
      this.time.delayedCall(900 + i * 120, () => {
        warn.destroy();
        if (this.finished) return;
        const ball = this.add.circle(x, this.cameras.main.scrollY - 40, 30, color).setStrokeStyle(6, OUTLINE).setDepth(26);
        this.tweens.add({ targets: ball, y, duration: 420, ease: 'Quad.In', onComplete: () => {
          ball.destroy();
          this.burst(x, y - 10, color, 8);
          for (const p of this.players) if (Math.abs(p.x - x) < 75 && Math.abs(p.y - y) < 160) p.hurt(5, x);
        } });
      });
    });
    sfx.zap();
  }

  groundBelow(x) {
    const A = this.L.arena;
    for (const p of this.L.platforms) if (p.t === 'rock' && x >= p.x && x <= p.x + p.w && p.y < A.floorY && p.x >= A.x0) return p.y;
    return A.floorY;
  }

  // Une vague au sol qui part du boss vers les deux côtés : il faut sauter par-dessus !
  bossWave(boss) {
    const A = this.L.arena, color = boss.cfg.color;
    this.floatText(boss.x, A.floorY - 260, 'Sautez !', '#ffffff', 44);
    this.time.delayedCall(700, () => {
      if (this.finished) return;
      [-1, 1].forEach(dir => {
        const w = this.add.ellipse(boss.x, A.floorY - 25, 90, 70, color, 0.85).setStrokeStyle(6, OUTLINE).setDepth(26);
        w.dir = dir;
        this.tweens.add({
          targets: w, x: dir > 0 ? A.x1 + 60 : A.x0 - 60, duration: Math.abs((dir > 0 ? A.x1 : A.x0) - boss.x) / 0.55,
          onUpdate: () => {
            for (const p of this.players) if (Math.abs(p.x - w.x) < 60 && p.body.bottom > A.floorY - 60) p.hurt(5, w.x - dir * 50);
          },
          onComplete: () => w.destroy(),
        });
      });
      sfx.zap();
    });
  }

  bossSummon(boss) {
    const A = this.L.arena, U = this.U;
    if (this.monsters.length >= 3) return;
    const walkers = U.monsters.map((m, i) => ({ m, i })).filter(o => !o.m.flying);
    const pick = walkers.length ? walkers : U.monsters.map((m, i) => ({ m, i }));
    [A.x0 + 450, A.x1 - 450].forEach(x => {
      const o = Phaser.Utils.Array.GetRandom(pick);
      const m = this.addMonster({ type: `${U.id}:${o.i}`, x, y: A.floorY - (o.m.flying ? 260 : 80), range: 220 });
      this.burst(m.x, m.y, 0xd7ccff, 10);
    });
    this.say(`${cap(boss.bossName)} appelle ses monstres !`, 2500);
  }

  onBossDefeated(boss) {
    sfx.win();
    this.cameras.main.shake(500, 0.01);
    this.burst(boss.x, boss.y, 0xffe27a, 40);
    this.loot.spawnBurst('coin', boss.x, boss.y, goldFor(boss.maxHp), 220);
    this.gainXp(boss.maxHp, boss.x, boss.y);
    this.tweens.add({ targets: boss.shield, alpha: 0, duration: 400 });
    this.time.delayedCall(1600, () => this.tweens.add({ targets: boss, alpha: 0, scale: 0.3, duration: 900, onComplete: () => boss.setVisible(false) }));
    boss.body.enable = false;
    this.monsters.slice().forEach(m => m.die(true));
    const c = this.loot.spawn('crystal', boss.x, boss.y, { delay: 1200 });
    this.tweens.add({ targets: c, y: this.L.arena.floorY - 110, duration: 1200, ease: 'Sine.Out', onComplete: () => { c.baseY = c.y; } });
    this.say(`Vous avez battu ${boss.bossName} ! Attrapez le cristal de gravité !`, 5000);
  }

  onCrystal() {
    this.crystalTaken = true;
    this.finished = true;
    State.finish(this.U.id);
    sfx.win();
    this.time.delayedCall(800, () => this.showVictory());
  }

  showVictory() {
    const [a, b] = this.players.map(p => p.playerName);
    const n = State.d.done.length;
    const secs = Math.round((this.time.now - this.startTime) / 1000);
    const D = 300, cx = GAME_W / 2;
    const fix = (o) => o.setScrollFactor(0).setDepth(D);
    fix(this.add.rectangle(0, 0, GAME_W, GAME_H, 0x120830, 0.8).setOrigin(0));
    fix(panel(this, cx, 560, 1240, 820, { accent: UI.gold, radius: 60 }));
    fix(lightRays(this, cx, 250, 330));
    const sheet = this.textures.exists('icones2') ? 'icones2' : 'ico_crystal';
    const cr = fix(this.add.image(cx, 250, sheet, sheet === 'icones2' ? this.U.crystal : undefined).setScale(0.2));
    this.tweens.add({ targets: cr, scale: 1.6, duration: 700, ease: 'Back.Out' });
    this.tweens.add({ targets: cr, y: 235, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 700 });
    sparkles(this, 30, { x: cx - 600, y: 150, w: 1200, h: 800 }, D + 1).forEach(s => s.setScrollFactor(0));
    fix(title(this, cx, 420, `Bravo ${a} et ${b} !`, 84));
    fix(this.add.text(cx, 500, `Cristal de gravité récupéré : ${this.U.name} (${n} / 10)`, TXT.label(40, UI.cyan)).setOrigin(0.5));
    const pw = this.U.power;
    if (pw) {
      fix(this.add.image(cx, 600, pillKey(this, 1040, 84, UI.pink)));
      fix(this.add.text(cx, 600, `Nouveau pouvoir : ${pw.name} ! ${pw.text}`, { ...TXT.label(30, UI.white), wordWrap: { width: 1000 } }).setOrigin(0.5));
    }
    // trois pastilles de résultats
    const stats = [['coin', `${this.gold}`, 'pièces'], ['star', `${this.kills}`, 'monstres'], ['heart', `${Math.floor(secs / 60)} min ${secs % 60}`, 'temps']];
    stats.forEach(([ic, val, lab], i) => {
      const x = cx - 380 + i * 380;
      fix(this.add.image(x, 720, pillKey(this, 330, 96, UI.gold)));
      const [t, f] = icon(this, ic);
      fix(this.add.image(x - 115, 720, t, f).setScale(0.42));
      fix(this.add.text(x - 70, 704, val, TXT.label(36, UI.gold)).setOrigin(0, 0.5));
      fix(this.add.text(x - 70, 742, lab, TXT.label(20, UI.lilac)).setOrigin(0, 0.5));
    });
    const go = () => {
      if (this.leaving) return; this.leaving = true;
      this.cameras.main.fadeOut(400);
      this.time.delayedCall(420, () => this.scene.start(n >= 10 ? 'Ending' : 'Map', { market: n < 10 }));
    };
    const btn = fix(button(this, cx, 860, n >= 10 ? 'La fin de l\'histoire ! (Entrée)' : 'Au marché ! (Entrée)', go, { size: 36 }));
    this.tweens.add({ targets: btn, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.victoryShown = true;
    this.input.keyboard.once('keydown-ENTER', go);
  }

  quitToMap() {
    State.save();
    this.scene.start('Map');
  }

  togglePause() {
    if (this.victoryShown || this.input.keyboard.enabled === false) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.pause(); this.tweens.pauseAll(); this.time.paused = true;
      const fix = (o) => o.setScrollFactor(0).setDepth(400);
      const cx = GAME_W / 2;
      const [a, b] = this.players.map(p => p.playerName);
      const ui = [
        fix(this.add.rectangle(0, 0, GAME_W, GAME_H, 0x120830, 0.72).setOrigin(0)),
        fix(panel(this, cx, 540, 1420, 760, { accent: UI.cyan, radius: 60 })),
        fix(title(this, cx, 240, 'Pause', 96)),
      ];
      // une ligne de touches par joueur
      const rows = [
        [a, this.players[0].color.css, [['A', 'D', 'marcher'], ['W', 'sauter'], ['S', 'descendre'], ['Tab', 'hache'], ['Q', 'tirer']]],
        [b, this.players[1].color.css, [['←', '→', 'marcher'], ['↑', 'sauter'], ['↓', 'descendre'], ['Entrée', 'hache'], ['Maj dr.', 'tirer']]],
      ];
      rows.forEach(([name, col, keys], r) => {
        const y = 390 + r * 170;
        ui.push(fix(this.add.text(cx - 620, y - 52, name, TXT.label(34, col)).setOrigin(0, 0.5)));
        let x = cx - 620;
        for (const k of keys) {
          const label = k[k.length - 1];
          for (const cap of k.slice(0, -1)) { const c = fix(keycap(this, x, y + 10, cap)); ui.push(c); x += c.w + 4; }
          const t = fix(this.add.text(x + 6, y + 6, label, TXT.label(24, UI.lilac)).setOrigin(0, 0.5));
          ui.push(t); x += t.width + 26;
        }
      });
      const m = fix(keycap(this, cx - 620, 680, 'M')); ui.push(m);
      ui.push(fix(this.add.text(cx - 620 + m.w + 10, 676, 'couper ou remettre la musique', TXT.label(24, UI.lilac)).setOrigin(0, 0.5)));
      ui.push(fix(button(this, cx - 250, 830, 'Reprendre (Échap)', () => this.togglePause(), { size: 32 })));
      ui.push(fix(button(this, cx + 270, 830, 'Carte (Espace)', () => this.quitToMap(), { size: 32, kind: 'lilac' })));
      this.pauseUi = ui;
    } else {
      this.physics.resume(); this.tweens.resumeAll(); this.time.paused = false;
      this.pauseUi.forEach(o => o.destroy());
    }
  }

  // --------------------------------------------------------- utilitaires
  say(text, ms) {
    const [a, b] = this.players.map(p => p.playerName);
    this.dialog.say(text.replaceAll('{p1}', a).replaceAll('{p2}', b), ms);
  }

  floatText(x, y, text, color, size = 34) {
    const t = this.add.text(x, y, text, TXT.label(size, color)).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1100, ease: 'Sine.Out', onComplete: () => t.destroy() });
  }

  // Effet animé de la planche « effets » (hit, puff, sparkle, magic), sinon petites étincelles.
  playFx(name, x, y, scale = 0.8, tint = 0xffffff) {
    if (!this.anims.exists('fx_' + name)) return this.burst(x, y, tint, 10);
    const s = this.add.sprite(x, y, 'effets').setScale(scale).setDepth(45);
    s.play('fx_' + name);
    s.once('animationcomplete', () => s.destroy());
  }

  burst(x, y, tint, n) {
    for (let i = 0; i < n; i++) {
      const s = this.add.image(x, y, 'spark').setTint(tint).setDepth(40).setScale(Phaser.Math.FloatBetween(0.6, 1.4));
      const a = Math.random() * Math.PI * 2, d = Phaser.Math.Between(60, 200);
      this.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.2, duration: Phaser.Math.Between(400, 800), onComplete: () => s.destroy() });
    }
  }

  // --------------------------------------------------------- boucle
  update(time, delta) {
    if (this.paused) return;
    const [p1, p2] = this.players;

    // rochers mobiles et bateaux volants
    for (const m of this.movers) {
      const c = m.cfg;
      if (m.waiting) continue;
      const k = c.boat ? -Math.cos((time - m.t0) / c.ms * Math.PI * 2) : Math.sin(time / c.ms * Math.PI * 2);
      const tx = m.start.x + c.dx * (k + 1) / 2, ty = m.start.y + c.dy * (k + 1) / 2;
      m.body.setVelocity((tx - m.x) * 10, (ty - m.y) * 10);
      if (m.sail) m.sail.setPosition(m.x, m.y - 70);
    }

    this.players.forEach(p => p.update(time));
    this.monsters.slice().forEach(m => {
      m.update(time);
      if (m.active && m.y > T.fallY + 200) m.die(true);
    });
    this.boss.update(time);
    this.switches.forEach(s => s.update(time));
    this.loot.update(time, this.players);
    this.updateProjectiles(time, delta / 1000);

    this.standOnFriends(p1, p2);
    this.standOnFriends(p2, p1);
    this.keepTogether(p1, p2);

    // pouvoir « Bulle de soin » : les PV remontent tout seuls
    if (State.has('regen') && time - this.lastRegen > 3000) {
      this.lastRegen = time;
      this.players.forEach(p => { if (p.hp > 0) p.heal(1); });
    }

    // pas de chute dans le vide : Plume rattrape le joueur
    for (const p of this.players) {
      if (p.y > T.fallY) {
        const o = p === p1 ? p2 : p1;
        const spot = o.body.blocked.down && !o.flying ? { x: o.x, y: o.y - 160 } : p.lastSafe;
        p.teleport(spot.x, spot.y);
        this.playFx('puff', spot.x, spot.y, 0.8);
        this.floatText(spot.x, spot.y - 110, 'Hop ! Plume te rattrape', '#ffffff');
      }
    }

    // caméra au milieu des deux joueurs
    this.camTarget.setPosition((p1.x + p2.x) / 2, GAME_H / 2);
    if (this.skyLayers) for (const t of this.skyLayers) t.tilePositionX = this.cameras.main.scrollX * t.factor / t.scaleUsed;

    // dialogues déclenchés par la position
    const front = Math.max(p1.x, p2.x);
    for (const t of this.L.talks) {
      if (!this.talksDone.has(t) && front >= t.x) { this.talksDone.add(t); this.say(t.text); }
    }

    // combat de boss : on ferme l'arène quand les deux joueurs sont dedans
    const A = this.L.arena;
    if (!this.arenaLocked && p1.x > A.lockX && p2.x > A.lockX) {
      this.arenaLocked = true;
      this.arenaWalls.forEach(z => { z.body.enable = true; });
      this.cameras.main.setBounds(A.x0 - 40, 0, A.x1 - A.x0 + 80, GAME_H);
      this.boss.wake(time);
      music.play({ ...this.U.music, tempo: this.U.music.tempo + 30 });
      this.say(A.final
        ? 'Gravélius : « Vous ne me prendrez jamais le dernier cristal ! » Chacun va vers un cristal, et frappez-les en même temps !'
        : `${cap(this.boss.bossName)} se réveille ! Chacun va vers un cristal, et frappez-les en même temps !`, 4500);
    }

    this.hud.update(time);
  }

  // Courte échelle : un joueur peut se tenir debout sur la tête de l'autre.
  standOnFriends(a, b) {
    const ab = a.body, bb = b.body;
    a.friendBelow = null;
    if (a.flying || b.flying) return;
    const overlapX = Math.min(ab.right, bb.right) - Math.max(ab.left, bb.left);
    if (overlapX > 24 && ab.velocity.y >= 0 && ab.bottom >= bb.top - 6 && ab.bottom <= bb.top + 28) {
      ab.y = bb.top - ab.height;
      ab.velocity.y = 0;
      a.friendBelow = b;
      b.carryingUntil = this.time.now + 120;
    }
  }

  // Les deux joueurs ne peuvent pas trop s'éloigner : le plus en avant est retenu.
  keepTogether(p1, p2) {
    const dx = p2.x - p1.x;
    if (Math.abs(dx) <= T.leash) return;
    const [left, right] = dx > 0 ? [p1, p2] : [p2, p1];
    const excess = Math.abs(dx) - T.leash;
    if (right.body.velocity.x > 0 || !(left.body.velocity.x < 0)) {
      right.body.x -= excess; if (right.body.velocity.x > 0) right.body.velocity.x = 0;
    } else {
      left.body.x += excess; left.body.velocity.x = 0;
    }
    if (!this._leashMsg || this.time.now - this._leashMsg > 6000) {
      this._leashMsg = this.time.now;
      this.say('Restez ensemble ! On ne peut pas trop s\'éloigner l\'un de l\'autre.', 2500);
    }
  }
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
