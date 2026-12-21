import { GAME_W, GAME_H, HEROES } from '../config.js';
import { UNIVERSES } from '../universes.js';
import { State } from '../state.js';
import { openMarket } from '../ui/market.js';
import { music } from '../music.js';
import { icon } from '../art.js';
import { UI, TXT, title, button, pillKey, starryBlue, canvasTex, glowKey, panel } from '../ui/theme.js';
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
    return `Gagnez d'abord ${names.join(' ou ')}`;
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
      const lab = this.add.container(x, ly).setDepth(5);
      const nt = this.add.text(0, 0, name, TXT.label(40, open ? UI.white : UI.lilac)).setOrigin(0.5);
      lab.add(this.add.image(0, 0, pillKey(this, Math.max(220, nt.width + 50), 62, open ? (done ? UI.green : UI.gold) : '#7a68b0')));
      lab.add(nt);
      lab.add(this.add.image(0, 52, pillKey(this, 230, 38, stCol)));
      lab.add(this.add.text(0, 52, status, TXT.label(20, stCol)).setOrigin(0.5));
      if (!open) lab.add(this.add.text(-Math.max(220, nt.width + 50) / 2 - 10, 0, '🔒', { fontSize: '44px' }).setOrigin(0.5));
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
      s.nameTag = this.add.text(0, 0, d.names[i], TXT.label(24, h.css)).setOrigin(0.5);
      return s;
    });
    this.camTarget = this.add.zone(from.x, from.y, 2, 2);
    cam.startFollow(this.camTarget, true, 0.08, 0.08);
    cam.centerOn(from.x, from.y);

    // invite « entrer » au-dessus du lieu le plus proche
    this.prompt = this.add.container(0, 0).setDepth(30).setVisible(false);
    this.promptBg = this.add.image(0, 0, pillKey(this, 520, 64, UI.cyan));
    this.promptTxt = this.add.text(0, 0, '', TXT.label(28, UI.white)).setOrigin(0.5);
    this.prompt.add([this.promptBg, this.promptTxt]);
    this.tweens.add({ targets: this.prompt, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // bandeau d'équipe (fixe à l'écran)
    const cx = GAME_W / 2;
    const ui = [];
    ui.push(this.add.image(cx, 60, pillKey(this, 1000, 72, UI.gold)));
    const chip = (x, ic, txt, color) => {
      const [t, f] = icon(this, ic);
      ui.push(this.add.image(x, 60, t, f).setScale(0.32));
      ui.push(this.add.text(x + 30, 60, txt, TXT.label(28, color)).setOrigin(0, 0.5));
    };
    ui.push(this.add.text(cx - 470, 60, `${d.names[0]} et ${d.names[1]}`, TXT.label(28, UI.white)).setOrigin(0, 0.5));
    chip(cx - 60, 'crystal', `${d.done.length} / 10`, UI.cyan);
    chip(cx + 130, 'star', `Niveau ${d.level}`, UI.white);
    chip(cx + 330, 'coin', `${d.gold}`, UI.gold);
    ui.push(this.add.text(cx, GAME_H - 30, 'Marchez jusqu\'à un lieu, puis Tab ou Entrée pour y entrer', TXT.label(24, UI.lilac)).setOrigin(0.5));
    ui.forEach(o => o.setScrollFactor(0).setDepth(40));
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
      s.nameTag.setPosition(s.x, s.y - 100).setDepth(11);
    }
    if (this.walkTo && Math.hypot(a.x - this.walkTo.x + 70, a.y - this.walkTo.y) < 30) this.walkTo = null;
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
        const txt = !best.open ? this.lockText(best.u) : best.shop ? `Tab ou Entrée : ${best.p.id === 'marche' ? 'acheter' : 'fabriquer'}` : `Tab ou Entrée : entrer`;
        this.promptTxt.setText(txt);
        this.promptBg.setTexture(pillKey(this, Math.max(360, this.promptTxt.width + 60), 64, best.open ? UI.cyan : UI.lilac));
        this.prompt.setPosition(best.x, best.y - 170).setVisible(true);
      } else this.prompt.setVisible(false);
    }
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
    const key = canvasTex(this, 'ui_gear', 110, 110, (ctx) => {
      const c = 55;
      ctx.beginPath(); ctx.arc(c, c, 50, 0, Math.PI * 2); ctx.fillStyle = UI.ink; ctx.fill();
      ctx.beginPath(); ctx.arc(c, c, 44, 0, Math.PI * 2);
      const g = ctx.createLinearGradient(0, 10, 0, 100); g.addColorStop(0, '#e7dcff'); g.addColorStop(1, '#9a83e6');
      ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = UI.ink; ctx.beginPath();
      const teeth = 8;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2, r = i % 2 ? 22 : 31;
        const a1 = a - Math.PI / (teeth * 2) * 0.6, a2 = a + Math.PI / (teeth * 2) * 0.6;
        ctx.lineTo(c + Math.cos(a1) * r, c + Math.sin(a1) * r); ctx.lineTo(c + Math.cos(a2) * r, c + Math.sin(a2) * r);
      }
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(c, c, 9, 0, Math.PI * 2); ctx.fillStyle = '#c8b8f5'; ctx.fill();
    });
    const b = this.add.image(GAME_W - 70, 70, key).setDepth(45).setScrollFactor(0).setInteractive({ useHandCursor: true });
    b.on('pointerover', () => b.setScale(1.08)).on('pointerout', () => b.setScale(1));
    b.on('pointerdown', () => this.openSettings());
  }

  openSettings() {
    if (this.settings || this.marketOpen || this.leaving) return;
    const cx = GAME_W / 2, cy = GAME_H / 2, o = [];
    const D = 100;
    const shade = this.add.rectangle(cx, cy, GAME_W, GAME_H, 0x05061e, 0.72).setDepth(D).setInteractive();
    o.push(shade, panel(this, cx, cy, 1240, 820).setDepth(D + 1));
    o.push(title(this, cx, cy - 330, 'Paramètres', 64).setDepth(D + 2));
    const musicLabel = () => `Musique : ${music.muted ? 'non' : 'oui'} (M)`;
    const col1 = cx - 300, col2 = cx + 300;
    const mb = button(this, col1, cy - 200, musicLabel(), () => { music.toggle(); this.closeSettings(); this.openSettings(); }, { size: 30, kind: 'cyan', h: 76, w: 520 }).setDepth(D + 2);
    const fb = button(this, col2, cy - 200, 'Plein écran', () => {
      const el = document.documentElement;
      try { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {}); } catch (e) { /* refusé */ }
    }, { size: 30, kind: 'cyan', h: 76, w: 520 }).setDepth(D + 2);
    const ib = button(this, col1, cy - 100, 'Revoir l\'intro', () => { this.closeSettings(); this.scene.start('Intro'); }, { size: 30, kind: 'lilac', h: 76, w: 520 }).setDepth(D + 2);
    const nb = button(this, col2, cy - 100, 'Prénoms / nouvelle partie', () => { this.closeSettings(); this.registry.get('onQuit')(); }, { size: 30, kind: 'pink', h: 76, w: 520 }).setDepth(D + 2);
    o.push(mb, fb, ib, nb);
    o.push(this.add.text(cx, cy + 0, 'Les touches', TXT.title(38, UI.gold)).setOrigin(0.5).setDepth(D + 2));
    const n = State.d.names;
    const keys = [
      [`${n[0]} (le garçon)`, 'A D : marcher · W : sauter · S : descendre\nTab : hache · Q : tirer'],
      [`${n[1]} (la fille)`, '← → : marcher · ↑ : sauter · ↓ : descendre\nEntrée : hache · Maj droite : tirer'],
    ];
    keys.forEach(([who, txt], i) => {
      const x = i ? col2 : col1;
      o.push(this.add.text(x, cy + 70, who, TXT.title(30, i ? '#ffb46b' : '#8fc4ff')).setOrigin(0.5).setDepth(D + 2));
      o.push(this.add.text(x, cy + 140, txt, { ...TXT.body(24, UI.cream || '#fff7e6'), align: 'center', lineSpacing: 8 }).setOrigin(0.5).setDepth(D + 2));
    });
    o.push(this.add.text(cx, cy + 230, 'Échap : pause en jeu · M : musique · la partie est sauvegardée toute seule', TXT.label(22, UI.lilac)).setOrigin(0.5).setDepth(D + 2));
    o.push(button(this, cx, cy + 320, 'Fermer (Échap)', () => this.closeSettings(), { size: 32, h: 78 }).setDepth(D + 2));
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
