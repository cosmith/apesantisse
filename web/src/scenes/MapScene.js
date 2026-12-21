import { GAME_W, GAME_H, HEROES } from '../config.js';
import { UNIVERSES } from '../universes.js';
import { State } from '../state.js';
import { openMarket } from '../ui/market.js';
import { music } from '../music.js';
import { icon } from '../art.js';
import { UI, TXT, title, button, pillKey, starryBlue, canvasTex, glowKey, panel, nameTag, keyLine } from '../ui/theme.js';
import { CloudRider } from '../entities/CloudRider.js';
import { mid } from '../ui/typo.js';
import { CONTROLS } from '../config.js';
import { makeCommonAnims } from '../art.js';
import { WORLD_W, WORLD_H, PLACES, START, px, UNLOCKS, openedBy, BRIDGES, ISLAND_SCALE, ISLAND_ORIGIN_Y, landOf } from '../worldmap.js';

// La carte du monde vue du ciel : les deux héros y voyagent, chacun sur son petit nuage,
// jusqu'aux 10 mondes, au marché et à l'atelier. On commence par le Ciel, puis on choisit l'ordre qu'on veut.
// La Ville (où se cache Gravélius) s'ouvre quand les 9 autres cristaux sont trouvés.
const SIDE = 85;   // écart de chaque héros autour d'un point d'arrivée (les deux nuages tiennent côte à côte)
// jusqu'où les nuages peuvent aller sur la carte, et sur quelle distance ils freinent avant le bord
const EDGE = { x0: 150, x1: WORLD_W - 150, y0: 300, y1: WORLD_H - 110, soft: 160 };

export class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }

  // la scène est réutilisée : on remet ses drapeaux à zéro à chaque visite
  init(data) { this.openWithMarket = !!(data && data.market); this.leaving = false; this.marketOpen = false; this.settings = null; this.near = null; }

  isOpen(u) {
    const done = State.d.done;
    if (u.id === 'ciel' || done.includes(u.id)) return true;
    if (u.final) return UNIVERSES.filter(x => !x.final).every(x => done.includes(x.id));
    return done.some(id => (UNLOCKS[id] || []).includes(u.id));
  }

  // Phrase pour un monde fermé : quel monde gagner pour l'ouvrir.
  lockText(u) {
    if (u.final) return 'Il faut d\'abord les 9 autres cristaux';
    const names = openedBy(u.id).map(id => UNIVERSES.find(v => v.id === id).name);
    return `Gagnez d'abord ${names.map(mid).join(' ou ')}`;
  }


  place(id) { return PLACES.find(p => p.id === id); }

  // Village de départ et passerelles entre les îles ouvertes
  drawIslandsExtras() {
    const v = px(START);
    const vil = this.add.image(v.x, v.y, 'ile_village').setOrigin(0.5, ISLAND_ORIGIN_Y).setScale(ISLAND_SCALE).setDepth(2);
    this.tweens.add({ targets: vil, y: v.y - 10, duration: 3000, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const at = (id) => id === 'village' ? { ...v, open: true } : this.spots.find(sp => sp.p.id === id);
    for (const [a, b] of BRIDGES) {
      const A = at(a), B = at(b);
      if (!A || !B || !A.open || !B.open) continue;
      const dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy);
      const len = Math.max(160, dist - 420);
      const br = this.add.image((A.x + B.x) / 2, (A.y + B.y) / 2 + 40, 'passerelle').setDepth(1.5);
      br.setRotation(Math.atan2(dy, dx));
      if (Math.abs(br.rotation) > Math.PI / 2) br.setFlipY(true);
      br.setDisplaySize(len, 120);
    }
  }

  // Masse de nuages doux (en attendant l'image dédiée nuages_voile)
  veilKey() {
    if (this.textures.exists('nuages_voile')) return 'nuages_voile';
    return canvasTex(this, 'ui_veil', 900, 700, (ctx, w, h) => {
      let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      ctx.filter = 'blur(6px)';
      for (let i = 0; i < 70; i++) {
        const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
        const x = w / 2 + Math.cos(a) * r * w * 0.33, y = h / 2 + Math.sin(a) * r * h * 0.3;
        const rad = 70 + rnd() * 80;
        const g = ctx.createRadialGradient(x, y - rad * 0.3, rad * 0.1, x, y, rad);
        g.addColorStop(0, '#f2ecff'); g.addColorStop(0.7, '#b9aee0'); g.addColorStop(1, 'rgba(140,125,190,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  create() {
    const d = State.d;
    makeCommonAnims(this);
    // les nuages restent entiers à l'écran : le bord de la carte est un vrai mur pour leur zone de 90 x 60
    this.physics.world.setBounds(EDGE.x0 - 45, EDGE.y0 - 30, EDGE.x1 - EDGE.x0 + 90, EDGE.y1 - EDGE.y0 + 60);
    this.physics.world.gravity.y = 0;
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);

    // fond : la carte en morceaux (îles séparées) si on l'a, sinon la grande carte peinte, sinon un ciel étoilé
    this.pieces = this.textures.exists('carte_fond') && PLACES.every(p => this.textures.exists('ile_' + p.id));
    if (this.pieces) this.add.image(0, 0, 'carte_fond').setOrigin(0).setDisplaySize(WORLD_W, WORLD_H);
    else if (this.textures.exists('carte_monde')) this.add.image(0, 0, 'carte_monde').setOrigin(0).setDisplaySize(WORLD_W, WORLD_H);
    else starryBlue(this, WORLD_W, WORLD_H).setPosition(WORLD_W / 2, WORLD_H / 2).setDisplaySize(WORLD_W, WORLD_H);

    // les lieux : halo, étiquette du nom et de l'état
    this.spots = PLACES.map(p => {
      const { x, y } = px(p);
      const u = UNIVERSES.find(v => v.id === p.id);
      const shop = !u;
      const open = shop || this.isOpen(u), done = u && d.done.includes(u.id);
      const glow = this.add.image(x, y, glowKey(this)).setScale(2.2).setTint(done ? 0x6df0a0 : open ? 0x62f3e4 : 0x3a2a6a).setAlpha(open ? 0.28 : 0.12).setBlendMode(Phaser.BlendModes.ADD).setDepth(1);
      const name = shop ? p.name : u.name;
      const status = shop ? (p.id === 'marche' ? 'Acheter' : 'Fabriquer') : done ? 'Cristal trouvé !' : !open ? (u.final ? 'Après les 9 autres' : 'Fermé') : u.final ? 'Gravélius !' : 'À explorer';
      const stCol = shop ? UI.lilac : done ? UI.green : open ? UI.gold : UI.lilac;
      const ly = y + p.label;
      const lab = this.add.container(x, ly).setDepth(12);   // au-dessus des héros : le nom reste lisible
      const nt = this.add.text(0, 0, name, TXT.label(40, open ? UI.white : UI.lilac)).setOrigin(0.5);
      const lw = Math.ceil(Math.max(220, nt.width + 50) / 10) * 10;
      lab.add(this.add.image(0, 0, pillKey(this, lw, 62, open ? (done ? UI.green : UI.gold) : '#7a68b0')));
      lab.add(nt);
      lab.add(this.add.image(0, 52, pillKey(this, 230, 38, stCol)));
      lab.add(this.add.text(0, 52, status, TXT.label(20, stCol)).setOrigin(0.5));
      if (!open && this.textures.exists('icones2')) lab.add(this.add.image(-lw / 2 - 2, -4, 'icones2', 12).setScale(0.5));
      if (done && !this.pieces) {
        const ic = this.add.image(x + 120, y - 120, 'icones2', u.crystal).setScale(0.7).setDepth(6);
        this.tweens.add({ targets: ic, y: y - 140, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      if (this.pieces) {
        const isl = this.add.image(x, y, 'ile_' + p.id).setOrigin(0.5, ISLAND_ORIGIN_Y).setScale(ISLAND_SCALE).setDepth(2);
        if (!open) isl.setTint(0x7a72a8);
        this.tweens.add({ targets: isl, y: y - 10, duration: 2600 + Math.random() * 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        if (done && this.textures.exists('drapeau_cristal')) {
          const fl = this.add.image(x + 170, y + 40, 'drapeau_cristal').setOrigin(0.5, 1).setScale(0.55).setDepth(4);
          this.tweens.add({ targets: fl, angle: 3, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
        }
      }
      // monde encore fermé : caché sous un voile de nuages
      if (!open) {
        const veil = this.add.image(x, y + 40, this.veilKey()).setDepth(3).setAlpha(this.pieces ? 0.82 : 0.88).setScale(this.pieces ? 0.62 : 1);
        this.tweens.add({ targets: veil, x: x + 18, duration: 3000 + Math.random() * 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      }
      // un clic sur le lieu y emmène les héros
      const hit = this.add.zone(x, y, 420, 380).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => { if (!this.settings) this.walkTo = { x, y: y + 40 }; });
      return { p, u, x, y, open, done, shop, glow, lab };
    });

    if (this.pieces) this.drawIslandsExtras();

    // le dessus des îles ouvertes : c'est là que l'ombre des nuages se pose
    const v0 = px(START);
    this.lands = [landOf('village', v0.x, v0.y), ...this.spots.filter(sp => sp.open).map(sp => landOf(sp.p.id, sp.x, sp.y))].filter(Boolean);

    // les deux héros, chacun sur son petit nuage, au dernier lieu visité (sinon au village)
    const from = this.place(d.lastPlace) ? px(this.place(d.lastPlace)) : px(START);
    const off = d.lastPlace && this.place(d.lastPlace) ? 100 : 0;
    this.heroes = HEROES.map((h, i) => {
      // ce qui se déplace est une zone invisible ; ce qu'on voit, c'est l'enfant sur son nuage
      const s = this.add.zone(from.x + (i ? SIDE : -SIDE), from.y + off, 90, 60);
      this.physics.add.existing(s);
      s.body.setAllowGravity(false).setCollideWorldBounds(true);
      s.heroId = h.id; s.vx = 0; s.vy = 0;
      s.keys = this.input.keyboard.addKeys(CONTROLS[i]);
      s.rider = new CloudRider(this, h, s.x, s.y, i ? -1 : 1);
      s.nameTag = nameTag(this, d.names[i], h.css).setDepth(13);
      s.tagLift = 0;
      return s;
    });
    this.camTarget = this.add.zone(from.x, from.y, 2, 2);
    cam.startFollow(this.camTarget, true, 0.08, 0.08);
    cam.centerOn(from.x, from.y);

    // invite « entrer » au-dessus du lieu le plus proche
    this.prompt = this.add.container(0, 0).setDepth(30).setVisible(false);
    this.tweens.add({ targets: this.prompt, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // bandeau d'équipe (fixe à l'écran) : il prend la largeur de ce qu'il contient
    const cx = GAME_W / 2, barY = 60;
    const ui = [], parts = [];
    const who = this.add.text(0, barY, `${d.names[0]} et ${d.names[1]}`, TXT.label(28, UI.white)).setOrigin(0, 0.5);
    parts.push(who);
    let bx = who.width + 44;
    const chip = (ic, txt, color) => {
      const [t, f] = icon(this, ic);
      const tx = this.add.text(bx + 46, barY, txt, TXT.label(28, color)).setOrigin(0, 0.5);
      parts.push(this.add.image(bx + 20, barY, t, f).setScale(0.32), tx);
      bx += 46 + tx.width + 36;
    };
    chip('crystal', `${d.done.length} / 10`, UI.cyan);
    chip('star', `Niveau ${d.level}`, UI.white);
    chip('coin', `${d.gold}`, UI.gold);
    chip('wood', `${d.wood || 0}`, '#f3cf9a');
    chip('nail', `${d.nails || 0}`, '#dfe6ff');
    const total = bx - 36;
    ui.push(this.add.image(cx, barY, pillKey(this, Math.ceil((total + 96) / 20) * 20, 72, UI.gold)));
    parts.forEach(o => { o.x += cx - total / 2; });
    // aide en bas de l'écran, avec les touches dessinées
    const hint = keyLine(this, cx, GAME_H - 50, [['Tab', 'ou', 'Entrée', 'entrer dans un lieu'], ['Échap', 'paramètres']], { center: true, keyScale: 0.62, size: 22, color: UI.white, gap: 36 });
    ui.push(this.add.image(cx, GAME_H - 46, pillKey(this, Math.ceil((hint.width + 80) / 20) * 20, 60, UI.lilac)));
    ui.forEach(o => o.setScrollFactor(0).setDepth(40));
    [...parts, ...hint.objs].forEach(o => o.setScrollFactor(0).setDepth(41));
    this.gearButton();

    const kb = this.input.keyboard;
    kb.on('keydown', (e) => {
      if (this.marketOpen) return;
      const k = e.code;
      if (this.settings) { if (k === 'Escape') this.closeSettings(); return; }
      if (k === 'Tab' || k === 'Enter' || k === 'NumpadEnter' || k === 'Space') this.enter();
      else if (k === 'KeyB') this.market(undefined, 'market');
      else if (k === 'KeyC') this.market(undefined, 'atelier');
      else if (k === 'Escape') this.openSettings();
    });
    kb.addCapture(['TAB', 'SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    music.play({ root: 62, scale: [0, 2, 4, 7, 9], tempo: 90, wave: 'triangle' });
    this.events.once('shutdown', () => music.stop());
    cam.fadeIn(400);
    if (this.openWithMarket) this.time.delayedCall(300, () => this.market('Le marché, entre deux mondes'));
  }

  // Au-dessus d'une île ouverte (et pas du vide) ?
  overLand(x, y) {
    for (const L of this.lands) {
      const dx = (x - L.x) / L.rx, dy = (y - L.y) / L.ry;
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }

  update(time, delta) {
    if (!this.heroes) return;
    const busy = this.settings || this.marketOpen || this.leaving;
    const SPEED = 520, MAX_DX = 1500, MAX_DY = 800;
    const dt = Math.min(delta || 16, 100), ease = 1 - Math.exp(-dt / 1000 * 8);
    let arrived = 0;
    const [a, b] = this.heroes;
    for (const s of this.heroes) {
      let vx = 0, vy = 0, slow = 1, guided = false;
      if (!busy) {
        const K = s.keys;
        vx = (K.right.isDown ? 1 : 0) - (K.left.isDown ? 1 : 0);
        vy = (K.down.isDown ? 1 : 0) - (K.up.isDown ? 1 : 0);
        if (vx || vy) this.walkTo = null;
        else if (this.walkTo) {
          // un clic sur un lieu : les nuages y vont et ralentissent en arrivant
          const c = s.body.center;   // la place du nuage après le pas de physique de cette image
          const dx = this.walkTo.x + (s === a ? -SIDE : SIDE) - c.x, dy = this.walkTo.y - c.y, dist = Math.hypot(dx, dy);
          if (dist > 4) {
            // jamais plus vite que ce qu'il reste à faire pendant cette image : pas de dépassement, même si le jeu rame
            const cap = dist / (Math.max(delta || 16, 1) / 1000 * SPEED) * 0.85;
            vx = dx / dist; vy = dy / dist; guided = dist < 150 || cap < 1;
            slow = Math.min(1, dist / 150 + 0.03, cap);
          } else { arrived++; s.vx = s.vy = 0; }
        }
      }
      const n = Math.hypot(vx, vy) || 1;
      vx = vx / n * SPEED * slow; vy = vy / n * SPEED * slow;
      // les deux héros restent assez proches pour être à l'écran ensemble
      const o = s === a ? b : a;
      if ((s.x - o.x) * vx > 0 && Math.abs(s.x - o.x) > MAX_DX) vx = 0;
      if ((s.y - o.y) * vy > 0 && Math.abs(s.y - o.y) > MAX_DY) vy = 0;
      // au bord de la carte, le nuage freine sur les derniers pas, puis s'arrête
      const brake = (d) => Phaser.Math.Clamp(d / EDGE.soft, 0, 1);
      if (vx < 0) vx *= brake(s.x - EDGE.x0); else if (vx > 0) vx *= brake(EDGE.x1 - s.x);
      if (vy < 0) vy *= brake(s.y - EDGE.y0); else if (vy > 0) vy *= brake(EDGE.y1 - s.y);
      // un nuage glisse : il prend et perd sa vitesse en douceur
      // (à l'arrivée d'un trajet guidé, la vitesse suit la distance : pas de dépassement)
      if (guided) { s.vx = vx; s.vy = vy; } else { s.vx += (vx - s.vx) * ease; s.vy += (vy - s.vy) * ease; }
      if (Math.abs(vx) < 1 && Math.abs(s.vx) < 3) s.vx = 0;
      if (Math.abs(vy) < 1 && Math.abs(s.vy) < 3) s.vy = 0;
      // contre le mur, il ne pousse plus
      if ((s.x <= EDGE.x0 && s.vx < 0) || (s.x >= EDGE.x1 && s.vx > 0)) s.vx = 0;
      if ((s.y <= EDGE.y0 && s.vy < 0) || (s.y >= EDGE.y1 && s.vy > 0)) s.vy = 0;
      s.body.setVelocity(s.vx, s.vy);
      s.rider.update(s.x, s.y, s.vx, s.vy, dt, this.overLand(s.x, s.y + 78));
      s.nameTag.setPosition(s.x, s.y - 146 - s.tagLift);
    }
    // le trajet guidé s'arrête quand les deux nuages sont arrivés (ou au bout de 12 secondes)
    if (this.walkTo) {
      this.walkTo.t = (this.walkTo.t || 0) + dt;
      // arrivés : les deux enfants se tournent l'un vers l'autre
      if (arrived === 2) { a.rider.face = 1; b.rider.face = -1; }
      if (arrived === 2 || this.walkTo.t > 12000) this.walkTo = null;
    }
    // deux prénoms qui se chevauchent : celui du deuxième héros monte d'un cran
    const clash = Math.abs(a.x - b.x) < (a.nameTag.boxW + b.nameTag.boxW) / 2 + 8 && Math.abs(a.y - b.y) < 40;
    b.tagLift = Phaser.Math.Linear(b.tagLift, clash ? 42 : 0, 0.25);
    this.camTarget.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2);

    // lieu le plus proche d'un des deux héros
    let best = null, bd = 330;
    for (const sp of this.spots) {
      for (const h of this.heroes) {
        const dd = Math.hypot(h.x - sp.x, h.y - sp.y);
        if (dd < bd) { bd = dd; best = sp; }
      }
    }
    if (best !== this.near) {
      if (this.near) this.near.glow.setAlpha(this.near.open ? 0.28 : 0.12);
      this.near = best;
      if (best) {
        best.glow.setAlpha(best.open ? 0.6 : 0.2);
        this.setPrompt(best);
        this.prompt.setPosition(best.x, best.y - 196).setVisible(true);
      } else this.prompt.setVisible(false);
    }
    // l'invite reste sous le bandeau du haut
    if (this.near) this.prompt.y = Math.max(this.near.y - 196, this.cameras.main.scrollY + 150);
  }

  // L'invite au-dessus d'un lieu : les touches dessinées, ou le cadenas et ce qu'il faut gagner d'abord.
  setPrompt(sp) {
    const c = this.prompt;
    c.removeAll(true);
    const even = (w) => Math.ceil(w / 20) * 20;
    if (!sp.open) {
      const t = this.add.text(24, -2, this.lockText(sp.u), TXT.label(28, UI.white)).setOrigin(0.5);
      c.add(this.add.image(0, 0, pillKey(this, even(t.width + 130), 70, UI.lilac)));
      if (this.textures.exists('icones2')) c.add(this.add.image(-t.width / 2 - 6, -4, 'icones2', 12).setScale(0.36));
      c.add(t);
      return;
    }
    const verb = sp.shop ? (sp.p.id === 'marche' ? 'acheter' : 'fabriquer') : sp.done ? 'rejouer' : 'entrer';
    const kl = keyLine(this, 0, -6, [['Tab', 'ou', 'Entrée', verb]], { center: true, keyScale: 0.72, size: 28, color: UI.white });
    c.add(this.add.image(0, 0, pillKey(this, even(kl.width + 70), 76, UI.cyan)));
    c.add(kl.objs);
  }

  enter() {
    const sp = this.near;
    if (!sp || this.marketOpen || this.leaving || this.settings) return;
    if (!sp.open) { this.cameras.main.shake(150, 0.004); return; }
    State.d.lastPlace = sp.p.id;
    if (sp.shop) return this.market(undefined, sp.p.id === 'marche' ? 'market' : 'atelier');
    State.save();
    this.leaving = true;
    // les deux nuages plongent vers le monde choisi
    this.heroes.forEach((h, i) => { h.vx = h.vy = 0; h.body.setVelocity(0, 0); h.rider.dive(sp.x + (i ? 40 : -40), sp.y + 20); });
    this.tweens.add({ targets: this.heroes.map(h => h.nameTag), alpha: 0, duration: 200 });
    this.cameras.main.fadeOut(400);
    this.time.delayedCall(420, () => this.scene.start('Level', { uid: sp.u.id }));
  }

  // Bouton engrenage (en haut à droite) qui ouvre l'écran des paramètres.
  gearButton() {
    const key = canvasTex(this, 'ui_gear2', 124, 124, (ctx) => {
      const c = 62;
      // pastille violette, comme les médaillons du jeu
      ctx.save(); ctx.shadowColor = 'rgba(203,184,255,.9)'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(c, c, 46, 0, Math.PI * 2);
      const bg = ctx.createRadialGradient(c, c - 16, 4, c, c, 46); bg.addColorStop(0, '#6a48c0'); bg.addColorStop(1, '#1d1045');
      ctx.fillStyle = bg; ctx.fill(); ctx.restore();
      ctx.beginPath(); ctx.arc(c, c, 46, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke();
      ctx.beginPath(); ctx.arc(c, c, 39.5, 0, Math.PI * 2); ctx.lineWidth = 3.5; ctx.strokeStyle = UI.lilac; ctx.stroke();
      // la roue dentée
      ctx.translate(c, c);
      const teeth = 8, r0 = 18, r1 = 27;
      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        [[r0, -0.27], [r1, -0.16], [r1, 0.16], [r0, 0.27]].forEach(([r, da]) => ctx.lineTo(Math.cos(a + da) * r, Math.sin(a + da) * r));
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(0, -27, 0, 27); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bfa9ff');
      ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = UI.ink; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fillStyle = '#2a1760'; ctx.fill(); ctx.stroke();
    });
    const b = this.add.image(GAME_W - 76, 70, key).setDepth(45).setScrollFactor(0).setInteractive({ useHandCursor: true });
    b.on('pointerover', () => this.tweens.add({ targets: b, scale: 1.1, angle: 45, duration: 220, ease: 'Sine.Out' }));
    b.on('pointerout', () => this.tweens.add({ targets: b, scale: 1, angle: 0, duration: 220, ease: 'Sine.Out' }));
    b.on('pointerdown', () => this.openSettings());
  }

  openSettings() {
    if (this.settings || this.marketOpen || this.leaving) return;
    const cx = GAME_W / 2, cy = GAME_H / 2, o = [];
    const D = 100;
    const shade = this.add.rectangle(cx, cy, GAME_W, GAME_H, 0x05061e, 0.72).setDepth(D).setInteractive();
    o.push(shade, panel(this, cx, cy, 1420, 840, { accent: UI.cyan, radius: 60 }).setDepth(D + 1));
    o.push(title(this, cx, cy - 318, 'Paramètres', 76).setDepth(D + 2));
    const col1 = cx - 310, col2 = cx + 310, bo = { size: 30, h: 76, w: 580 };
    const mb = button(this, col1, cy - 200, `Musique : ${music.muted ? 'coupée' : 'allumée'}`, () => { music.toggle(); this.closeSettings(); this.openSettings(); }, { ...bo, kind: 'cyan' }).setDepth(D + 2);
    const fb = button(this, col2, cy - 200, document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran', () => {
      const el = document.documentElement;
      try { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {}); } catch (e) { /* refusé */ }
      this.time.delayedCall(350, () => { if (this.settings) { this.closeSettings(); this.openSettings(); } });
    }, { ...bo, kind: 'cyan' }).setDepth(D + 2);
    const ib = button(this, col1, cy - 104, 'Revoir l\'histoire', () => { this.closeSettings(); this.scene.start('Intro'); }, { ...bo, kind: 'lilac' }).setDepth(D + 2);
    const nb = button(this, col2, cy - 104, 'Prénoms ou nouvelle partie', () => { this.closeSettings(); this.registry.get('onQuit')(); }, { ...bo, kind: 'pink' }).setDepth(D + 2);
    o.push(mb, fb, ib, nb);
    // les touches, dessinées comme sur le clavier
    o.push(this.add.text(cx, cy - 12, 'Les touches', TXT.title(38, UI.gold)).setOrigin(0.5).setDepth(D + 2));
    const n = State.d.names, x0 = cx - 610;
    const rows = [
      [n[0], HEROES[0].css, [['A', 'D', 'marcher'], ['W', 'sauter'], ['S', 'descendre'], ['Tab', 'hache'], ['Q', 'tirer']]],
      [n[1], HEROES[1].css, [['←', '→', 'marcher'], ['↑', 'sauter'], ['↓', 'descendre'], ['Entrée', 'hache'], ['Maj dr.', 'tirer']]],
    ];
    const put = (kl) => kl.objs.forEach(k => o.push(k.setDepth(D + 2)));
    rows.forEach(([who, col, keys], i) => {
      const y = cy + 58 + i * 74;
      o.push(this.add.text(x0, y + 4, who, TXT.label(28, col)).setOrigin(0, 0.5).setDepth(D + 2));
      put(keyLine(this, x0 + 222, y, keys, { keyScale: 0.72, size: 22, gap: 16 }));
    });
    put(keyLine(this, x0, cy + 206, [['S', '+', 'Tab', 'ou', '↓', '+', 'Entrée', 'poser une planche'], ['M', 'musique'], ['Échap', 'pause']], { keyScale: 0.72, size: 22, gap: 30 }));
    o.push(button(this, cx, cy + 322, 'Fermer (Échap)', () => this.closeSettings(), { size: 32, h: 78 }).setDepth(D + 2));
    o.forEach(x => x.setScrollFactor && x.setScrollFactor(0));
    this.settings = o;
  }

  closeSettings() {
    if (!this.settings) return;
    this.settings.forEach(x => x.destroy());
    this.settings = null;
  }

  market(title, mode = 'market') {
    if (this.marketOpen || this.settings) return;
    this.marketOpen = true;
    this.input.keyboard.enabled = false;
    openMarket({ title, mode, onClose: () => {
      this.marketOpen = false;
      this.input.keyboard.enabled = true;
      this.scene.restart({});
    } });
  }
}

export { HEROES };
