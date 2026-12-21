import { GAME_W, GAME_H, HEROES } from '../config.js';
import { UNIVERSES } from '../universes.js';
import { State } from '../state.js';
import { openMarket } from '../ui/market.js';
import { music } from '../music.js';
import { icon } from '../art.js';
import { UI, TXT, title, button, pillKey, starryBlue, canvasTex, glowKey, panel, nameTag, keyLine } from '../ui/theme.js';
import { shadowKey } from '../ui/props.js';
import { mid } from '../ui/typo.js';
import { CONTROLS } from '../config.js';
import { makeCommonAnims } from '../art.js';
import { WORLD_W, WORLD_H, PLACES, START, px, UNLOCKS, openedBy, BRIDGES, ISLAND_SCALE, ISLAND_ORIGIN_Y } from '../worldmap.js';

// La carte du monde vue du ciel : les deux héros s'y promènent jusqu'aux 10 mondes,
// au marché et à l'atelier. On commence par le Ciel, puis on choisit l'ordre qu'on veut.
// La Ville (où se cache Gravélius) s'ouvre quand les 9 autres cristaux sont trouvés.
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
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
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
      hit.on('pointerdown', () => { if (!this.settings) this.walkTo = { x, y: y + 60 }; });
      return { p, u, x, y, open, done, shop, glow, lab };
    });

    if (this.pieces) this.drawIslandsExtras();

    // les deux héros, au dernier lieu visité (sinon au village)
    const from = this.place(d.lastPlace) ? px(this.place(d.lastPlace)) : px(START);
    const off = d.lastPlace && this.place(d.lastPlace) ? 120 : 0;
    this.heroes = HEROES.map((h, i) => {
      const s = this.physics.add.sprite(from.x + (i ? 70 : -70), from.y + off, 'hero_' + h.id, 18).setScale(0.62);
      s.body.setAllowGravity(false).setCollideWorldBounds(true).setSize(90, 60).setOffset(83, 170);
      s.heroId = h.id;
      s.keys = this.input.keyboard.addKeys(CONTROLS[i]);
      s.shadow = this.add.image(s.x, s.y + 66, shadowKey(this)).setScale(0.78);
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

  update() {
    if (!this.heroes) return;
    const busy = this.settings || this.marketOpen || this.leaving;
    const SPEED = 520, MAX_DX = 1500, MAX_DY = 800;
    const [a, b] = this.heroes;
    for (const s of this.heroes) {
      let vx = 0, vy = 0;
      if (!busy) {
        const K = s.keys;
        vx = (K.right.isDown ? 1 : 0) - (K.left.isDown ? 1 : 0);
        vy = (K.down.isDown ? 1 : 0) - (K.up.isDown ? 1 : 0);
        if (vx || vy) this.walkTo = null;
        else if (this.walkTo) {
          const dx = this.walkTo.x + (s === a ? -70 : 70) - s.x, dy = this.walkTo.y - s.y, dist = Math.hypot(dx, dy);
          if (dist > 20) { vx = dx / dist; vy = dy / dist; }
        }
      }
      const n = Math.hypot(vx, vy) || 1;
      vx = vx / n * SPEED; vy = vy / n * SPEED;
      // les deux héros restent assez proches pour être à l'écran ensemble
      const o = s === a ? b : a;
      if ((s.x - o.x) * vx > 0 && Math.abs(s.x - o.x) > MAX_DX) vx = 0;
      if ((s.y - o.y) * vy > 0 && Math.abs(s.y - o.y) > MAX_DY) vy = 0;
      s.setVelocity(vx, vy);
      if (vx) s.setFlipX(vx < 0);
      const k = 'hero_' + s.heroId;
      const anim = vx || vy ? k + '_walk' : k + '_idle';
      if (this.anims.exists(anim) && s.anims.currentAnim?.key !== anim) s.anims.play(anim, true);
      s.setDepth(10 + s.y / WORLD_H);
      s.shadow.setPosition(s.x, s.y + 66).setDepth(s.depth - 0.0005);
      s.nameTag.setPosition(s.x, s.y - 104 - s.tagLift);
    }
    if (this.walkTo && Math.hypot(a.x - this.walkTo.x + 70, a.y - this.walkTo.y) < 30) this.walkTo = null;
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
    this.heroes.forEach(h => h.setVelocity(0, 0));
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
