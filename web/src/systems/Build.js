// La construction : avec le bois (et parfois des clous), les deux héros bâtissent des choses dans les niveaux.
// Un chantier montre le plan en transparence. Chaque coup de hache pose une pièce : à deux, ça va deux fois plus vite,
// et si les deux frappent presque en même temps, une pièce de plus est posée (« Ensemble ! »).
//  - passerelle : planche par planche, on peut marcher sur ce qui est déjà posé ;
//  - bateau volant : la coque en bois, puis le mât, un grand tronc qu'il faut porter à deux ;
//  - tremplin et feu de camp : petits chantiers en plus, pour atteindre un trésor ou se soigner.
// Les caisses donnent des clous, les coffres des trésors.
import { HEROES } from '../config.js';
import { sfx } from '../sfx.js';
import { State } from '../state.js';
import { icon, PLATFORM_LINE } from '../art.js';
import { UI, TXT, pillKey, glowKey } from '../ui/theme.js';
import { logKey, boardKey, hullKey, HULL_DECK, chipKey, dotKey } from '../ui/props.js';

const GHOST = 0x3f86ff;
const fill = (o, c) => o.setTint(c).setTintMode(Phaser.TintModes.FILL);

// Éclats de bois qui volent.
export function chips(scene, x, y, n = 5) {
  for (let i = 0; i < n; i++) {
    const s = scene.add.image(x, y, chipKey(scene)).setDepth(41).setAngle(Math.random() * 360).setScale(0.7 + Math.random() * 0.6);
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, d = 60 + Math.random() * 90;
    scene.tweens.add({ targets: s, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d + 50, angle: s.angle + 300, alpha: 0, duration: 450 + Math.random() * 250, ease: 'Quad.Out', onComplete: () => s.destroy() });
  }
}

// Un coup de marteau à l'endroit où la pièce est posée (k = avancement du chantier, de 0 à 1).
function stamp(scene, x, y, k) {
  const [t, f] = icon(scene, 'hammer');
  const h = scene.add.image(x + 30, y - 40, t, f).setScale(0.5).setDepth(42).setOrigin(0.25, 0.8).setAngle(-65);
  scene.tweens.add({ targets: h, angle: 12, duration: 90, ease: 'Quad.In', onComplete: () => {
    scene.tweens.add({ targets: h, alpha: 0, angle: -25, duration: 170, onComplete: () => h.destroy() });
  } });
  chips(scene, x, y - 6, 4);
  sfx.hammer(k);
}

// Petite plaque au-dessus du panneau : ce qu'il faut, et ce qui est déjà posé (« 2/6 »).
class MatTag {
  constructor(scene, x, y, parts) {
    this.scene = scene; this.parts = parts; this.x = x;
    const w = 30 + parts.length * 124;
    this.c = scene.add.container(x, y).setDepth(13);
    this.c.add(scene.add.image(0, 0, pillKey(scene, w, 58, UI.gold)));
    this.texts = parts.map((pt, i) => {
      const px = -w / 2 + 44 + i * 124;
      const [t, f] = icon(scene, pt.ic);
      this.c.add(scene.add.image(px, -1, t, f).setScale(pt.scale ?? 0.36));
      const tx = scene.add.text(px + 24, 0, '', TXT.label(26, UI.white)).setOrigin(0, 0.5);
      this.c.add(tx);
      return tx;
    });
    scene.tweens.add({ targets: this.c, y: y - 7, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }
  set(i, got) {
    const pt = this.parts[i];
    this.texts[i].setText(`${got}/${pt.need}`).setColor(got >= pt.need ? UI.green : UI.white);
  }
  shake() {
    this.c.x = this.x;
    this.scene.tweens.add({ targets: this.c, x: this.x + 9, duration: 50, yoyo: true, repeat: 3 });
  }
  finish() {
    this.scene.tweens.add({ targets: this.c, alpha: 0, scale: 1.25, delay: 500, duration: 500, onComplete: () => this.c.destroy() });
  }
}

// Un chantier. o : { signX, y (sol), icon, wood, nails, extra, doneText, xp }
export class BuildSite {
  constructor(scene, o) {
    this.scene = scene; this.o = o;
    this.needWood = o.wood || 0; this.needNails = o.nails || 0;
    this.gotWood = 0; this.gotNails = 0; this.got = 0;
    this.need = this.needWood + this.needNails;
    this.active = true; this.done = false;
    this.lastHit = [-99999, -99999]; this.lastCombo = -99999; this.lastWarn = -99999;
    this.ghosts = [];
    this.board = scene.add.image(o.signX, o.y + 8, boardKey(scene)).setOrigin(0.5, 1).setScale(0.8).setDepth(6);
    const [t, f] = icon(scene, o.icon);
    this.boardIcon = scene.add.image(o.signX, o.y - 122, t, f).setScale(0.56).setDepth(6);
    const parts = [];
    if (this.needWood) parts.push({ ic: 'wood', need: this.needWood });
    if (this.needNails) parts.push({ ic: 'nail', need: this.needNails });
    for (const e of o.extra || []) parts.push(e);
    this.tag = new MatTag(scene, o.signX, o.y - 232, parts);
  }

  // Le plan en transparence : la silhouette de l'objet en bleu de plan d'architecte, avec un liseré clair, qui respire doucement.
  ghost(img) {
    const sc = this.scene;
    img.halo = [[-3, 0], [3, 0], [0, -3], [0, 3]].map(([dx, dy]) => {
      const h = sc.add.image(img.x + dx, img.y + dy, img.texture.key, img.frame.name)
        .setOrigin(img.originX, img.originY).setScale(img.scaleX, img.scaleY).setAngle(img.angle).setDepth(img.depth - 0.02);
      return fill(h, 0xffffff).setAlpha(0.5);
    });
    fill(img, GHOST).setAlpha(0.62);
    sc.tweens.add({ targets: img, alpha: 0.4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    sc.tweens.add({ targets: img.halo, alpha: 0.26, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.ghosts.push(img);
    return img;
  }
  dropGhost(img) {
    const i = this.ghosts.indexOf(img);
    if (i >= 0) this.ghosts.splice(i, 1);
    const all = [img, ...(img.halo || [])];
    this.scene.tweens.killTweensOf(all);
    this.scene.tweens.add({ targets: all, alpha: 0, duration: 300, onComplete: () => all.forEach(o => o.destroy()) });
  }

  refreshTag() {
    let i = 0;
    if (this.needWood) this.tag.set(i++, this.gotWood);
    if (this.needNails) this.tag.set(i++, this.gotNails);
    this.extraTag(i);
  }
  extraTag() {}
  extraOk() { return true; }
  waiting() {}
  piece() {}
  built() {}
  update() {}
  getBounds() { return this.zone(); }
  zone() { return new Phaser.Geom.Rectangle(this.o.signX - 80, this.o.y - 190, 160, 200); }
  spot() { return { x: this.o.signX, y: this.o.y - 60 }; }
  center() { return { x: this.o.signX, y: this.o.y - 80 }; }

  onHit(p) {
    const sc = this.scene, now = sc.time.now;
    if (this.done) return;
    if (this.got >= this.need) return this.waiting(p);
    const together = now - this.lastHit[1 - p.index] < 450 && now - this.lastCombo > 450;
    this.lastHit[p.index] = now;
    let n = (State.tool('marteau') ? 2 : 1) + (together ? 1 : 0), placed = 0;
    while (n-- > 0 && this.placeOne(p)) placed++;
    if (!placed) return this.missing();
    if (together) {
      this.lastCombo = now;
      sc.floatText(p.x, p.y - 160, 'Ensemble !', UI.gold, 38);
      sfx.combo();
    }
    this.refreshTag();
    if (this.got < this.need) return;
    if (this.extraOk()) this.finish(); else this.waiting(p);
  }

  placeOne(p) {
    const sc = this.scene;
    let nailHit = false;
    if (this.gotWood < this.needWood) { if (sc.wood < 1) return false; sc.wood--; this.gotWood++; }
    else if (this.gotNails < this.needNails) { if (sc.nails < 1) return false; sc.nails--; this.gotNails++; nailHit = true; }
    else return false;
    const i = this.got++, at = this.spot(i);
    // la bûche (ou le clou) part des mains du héros jusqu'à sa place
    const [t, f] = icon(sc, nailHit ? 'nail' : 'wood');
    const fly = sc.add.image(p.x, p.y - 40, t, f).setScale(0.4).setDepth(41);
    sc.tweens.add({ targets: fly, x: at.x, y: at.y - 10, scale: 0.2, duration: 130, ease: 'Quad.In', onComplete: () => fly.destroy() });
    stamp(sc, at.x, at.y, this.got / this.need);
    this.piece(i, nailHit);
    return true;
  }

  missing() {
    const sc = this.scene, now = sc.time.now;
    const wantWood = this.gotWood < this.needWood;
    this.tag.shake();
    sfx.nope();
    sc.floatText(this.o.signX, this.o.y - 290, wantWood ? 'Il manque du bois !' : 'Il manque des clous !', '#ff9aaa', 30);
    if (now - this.lastWarn < 9000) return;
    this.lastWarn = now;
    const left = wantWood ? this.needWood - this.gotWood : this.needNails - this.gotNails;
    sc.say(wantWood
      ? `Il faut encore ${left} bois. Coupez des arbres avec la hache : ils repoussent !`
      : `Il faut encore ${left} ${left > 1 ? 'clous' : 'clou'}. Cassez des caisses avec la hache : il y en a dedans.`);
  }

  finish() {
    const sc = this.scene, o = this.o;
    if (this.done) return;
    this.done = true; this.active = false;
    [...this.ghosts].forEach(g => this.dropGhost(g));
    this.tag.finish();
    sfx.done();
    const c = this.center();
    sc.playFx('sparkle', c.x, c.y, 1.3);
    sc.floatText(c.x, c.y - 130, o.doneText || 'Construit !', UI.gold, 44);
    sc.gainXp(o.xp ?? 5, o.signX, o.y - 150);
    this.built();
  }
}

// Passerelle : chaque planche posée ouvre un bout de chemin où l'on peut déjà marcher.
export class BridgeSite extends BuildSite {
  // planks : morceaux de sol cachés (addPlatform(..., true)), art : image peinte de la passerelle (ou null)
  constructor(scene, br, planks, art) {
    super(scene, { signX: br.signX, y: br.y, icon: 'bridge', wood: br.cost, doneText: 'Passerelle construite !' });
    this.br = br; this.planks = planks; this.open = 0; this.shown = 0;
    const A = scene.A;
    if (art) {
      const t = scene.textures.get(art).getSourceImage();
      const mk = () => scene.add.image(br.x - 20, br.y, art).setOrigin(0, PLATFORM_LINE[art] ?? 0.35).setScale((br.w + 40) / t.width);
      this.ghost(mk().setDepth(7.5));
      this.img = mk().setDepth(8);
      this.tw = t.width; this.th = t.height;
      this.img.setCrop(0, 0, 0, this.th);
      if (A.pg && A.pd) {
        scene.add.image(br.x - 30, br.y + 20, A.pg).setOrigin(0.5, 0.8).setScale(0.8).setDepth(7);
        scene.add.image(br.x + br.w + 30, br.y + 20, A.pd).setOrigin(0.5, 0.8).setScale(0.8).setDepth(7);
      }
    } else {
      // pas d'image peinte : les planches dessinées, presque invisibles tant qu'elles ne sont pas posées
      planks.forEach(pf => pf.img.setAlpha(0.22));
    }
    this.refreshTag();
  }
  spot(i) { return { x: this.br.x + (i + 0.5) * this.br.w / this.need, y: this.br.y }; }
  center() { return { x: this.br.x + this.br.w / 2, y: this.br.y - 40 }; }
  zone() {
    const br = this.br, x0 = br.signX - 80;
    const x1 = br.x + Math.min(this.need, this.got + 1) * br.w / this.need + 50;
    return new Phaser.Geom.Rectangle(x0, br.y - 190, x1 - x0, 240);
  }
  piece() {
    const sc = this.scene, k = this.got / this.need;
    const upTo = Math.floor(k * this.planks.length + 1e-6);
    for (let j = this.open; j < upTo; j++) {
      const pf = this.planks[j];
      pf.zone.body.enable = true;
      if (!this.img) { pf.img.setAlpha(1); sc.tweens.add({ targets: pf.img, y: { from: pf.img.y - 26, to: pf.img.y }, duration: 180, ease: 'Bounce.Out' }); }
    }
    this.open = upTo;
    if (!this.img) return;
    const from = this.shown; this.shown = k * this.tw;
    sc.tweens.addCounter({ from, to: this.shown, duration: 170, ease: 'Quad.Out', onUpdate: (c) => { if (c.getValue() >= this.cropNow || !this.cropNow) { this.cropNow = c.getValue(); this.img.setCrop(0, 0, this.cropNow, this.th); } } });
  }
  built() {
    if (this.img) { this.cropNow = this.tw; this.img.setCrop(); }
    this.planks.forEach(pf => { pf.zone.body.enable = true; });
    this.scene.say('Bravo ! Une belle passerelle toute neuve. Vous pouvez passer !');
  }
}

// Grand tronc : trop lourd pour un seul héros. Quand les deux sont à côté, ils le soulèvent ensemble.
// Dans ce monde tout flotte : si on le lâche, il reste en l'air, et Plume le rapporte s'il est abandonné.
export class CarryLog {
  constructor(scene, x, y, onDeliver, inZone) {
    this.scene = scene; this.onDeliver = onDeliver; this.inZone = inZone;
    this.home = { x, y: y - 30 };
    this.sprite = scene.add.image(x, this.home.y, logKey(scene, 330)).setDepth(19);
    this.state = 'idle';
    this.droppedAt = 0; this.away = false; this.t0 = Math.random() * 6;
    this.tag = scene.add.container(x, this.home.y - 62).setDepth(19);
    this.tag.add(scene.add.image(0, 0, pillKey(scene, 228, 46, UI.cyan)));
    this.tag.add(scene.add.text(0, 0, 'À deux !', TXT.label(24, UI.white)).setOrigin(0.5));
    this.dots = HEROES.map((h, i) => { const d = scene.add.image(i ? 88 : -88, 0, dotKey(scene)).setScale(0.8); this.tag.add(d); d.hex = h.hex; return d; });
  }

  near(p) {
    const s = this.sprite;
    return !p.flying && !p.stunned && p.hp > 0 && Math.abs(p.x - s.x) < 215 && Math.abs(p.y - 20 - s.y) < 190;
  }

  update(time, players) {
    const sc = this.scene, s = this.sprite, [a, b] = players;
    if (this.state === 'done') return;
    if (this.state === 'idle') {
      const na = this.near(a), nb = this.near(b);
      this.dots[0].setTint(na ? this.dots[0].hex : 0x4a3f78);
      this.dots[1].setTint(nb ? this.dots[1].hex : 0x4a3f78);
      if (!sc.tweens.isTweening(s)) s.y += Math.sin(time / 420 + this.t0) * 0.25;
      this.tag.setPosition(s.x, s.y - 62);
      if (na && nb && time > (this.lockUntil || 0)) {
        this.state = 'carried';
        this.tag.setVisible(false);
        sfx.lift();
        sc.floatText(s.x, s.y - 80, 'Ho hisse !', UI.gold, 36);
        if (!this.told) { this.told = true; sc.say('Bravo ! Restez bien côte à côte pour porter le tronc jusqu\'au bateau.', 3800); }
      } else if (this.away && time - this.droppedAt > 7000) {
        // abandonné loin de sa place : Plume le rapporte
        this.away = false;
        sc.playFx('puff', s.x, s.y, 0.7);
        sc.tweens.add({ targets: s, x: this.home.x, y: this.home.y, angle: 0, duration: 900, ease: 'Sine.InOut' });
      }
      return;
    }
    // porté : au-dessus des têtes, entre les deux héros, penché si l'un est plus haut que l'autre
    const [l, r] = a.x <= b.x ? [a, b] : [b, a];
    const apart = Math.abs(a.x - b.x) > 350 || Math.abs(a.y - b.y) > 250;
    if (apart || a.flying || b.flying || a.stunned || b.stunned) {
      this.state = 'idle';
      this.droppedAt = time; this.away = true; this.lockUntil = time + 500;
      this.tag.setVisible(true);
      sc.floatText(s.x, s.y - 70, 'Oups ! Restez ensemble', UI.white, 30);
      sfx.nope();
      return;
    }
    const tx = (a.x + b.x) / 2, ty = (a.y + b.y) / 2 - 100;
    s.x += (tx - s.x) * 0.4; s.y += (ty - s.y) * 0.4;
    const ang = Phaser.Math.Clamp(Math.atan2(r.y - l.y, Math.max(60, r.x - l.x)), -0.6, 0.6);
    s.rotation += (ang - s.rotation) * 0.3;
    for (const p of players) { p.speedMul = 0.78; p.carryLogUntil = time + 120; }
    if (this.inZone(s.x, s.y)) {
      this.state = 'done';
      this.tag.destroy();
      this.onDeliver(this);
    }
  }
}

// Bateau volant : coque en bois (planche par planche), puis le mât porté à deux.
// Une fois construit, il part quand les deux héros sont à bord et revient les chercher s'ils sont restés à quai.
export class BoatSite extends BuildSite {
  constructor(scene, bo) {
    super(scene, { signX: bo.signX, y: bo.y, icon: 'boat', wood: bo.cost, extra: [{ ic: 'sail', need: 1, scale: 0.34 }], doneText: 'Bateau volant construit !', xp: 10 });
    const w = bo.w, cx = bo.x0 + w / 2, key = hullKey(scene, w);
    this.bo = bo; this.w = w; this.mastIn = false;
    this.xs = [cx, bo.x1 + w / 2];
    this.hull = scene.physics.add.image(cx, bo.y - HULL_DECK + 95, key).setDepth(9);
    const b = this.hull.body;
    b.setAllowGravity(false).setImmovable(true);
    b.setSize(w - 90, 30).setOffset(55, HULL_DECK);
    b.checkCollision.down = b.checkCollision.left = b.checkCollision.right = false;
    b.enable = false;
    this.hull.custom = true;
    this.hull.setCrop(0, 0, 0, 190);
    scene.movers.push(this.hull);
    // le bastingage : deux murs invisibles qui suivent la coque (le côté du quai reste ouvert, voir rails)
    this.walls = [-1, 1].map(side => {
      const z = scene.add.zone(cx + side * (w / 2 - 17), bo.y - 165, 24, 330);
      scene.physics.add.existing(z);
      z.body.setAllowGravity(false).setImmovable(true);
      z.body.enable = false;
      z.custom = true;
      scene.movers.push(z);
      return z;
    });
    this.ghost(scene.add.image(cx, this.hull.y, key).setDepth(8.9));
    const mk = (d) => scene.add.image(cx + 10, bo.y + 4, logKey(scene, 330)).setOrigin(0.03, 0.5).setAngle(-90).setDepth(d);
    this.mastGhost = this.ghost(mk(8.3));
    this.mast = mk(8.5).setVisible(false);
    const [st, sf] = icon(scene, 'sail');
    this.sailGhost = this.ghost(scene.add.image(cx + 10, bo.y - 210, st, sf).setScale(2.1).setDepth(8.4));
    this.sail = scene.add.image(cx + 10, bo.y - 210, st, sf).setScale(2.1).setDepth(8.6).setVisible(false);
    const [pt, pf] = icon(scene, 'propeller');
    this.prop = scene.add.image(cx - w / 2 + 4, bo.y + 66, pt, pf).setScale(0.72).setDepth(9.1).setVisible(false);
    const [lt, lf] = icon(scene, 'lantern');
    this.lamp = scene.add.image(cx + w / 2 - 6, bo.y - 46, lt, lf).setScale(0.4).setDepth(9.1).setVisible(false);
    this.glow = scene.add.image(cx, bo.y + 120, glowKey(scene)).setTint(0x62f3e4).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.35).setAlpha(0).setDepth(7);
    this.log = new CarryLog(scene, bo.mast.x, bo.mast.y, () => this.onMast(), (x) => Math.abs(x - (bo.signX + 150)) < 230);
    this.state = 'build'; this.dock = 0; this.target = 0; this.armed = true;
    this.aboardSince = 0; this.emptySince = 0; this.lastHint = -99999; this.vx = 0;
    this.refreshTag();
  }

  extraTag(i) { this.tag.set(i, this.mastIn ? 1 : 0); }
  extraOk() { return this.mastIn; }
  spot(i) { return { x: this.bo.x0 + (i + 0.5) * this.w / this.need, y: this.bo.y + 46 }; }
  center() { return { x: this.xs[0], y: this.bo.y - 60 }; }
  zone() {
    const x0 = this.bo.signX - 80, x1 = this.bo.x0 + this.w * 0.75;
    return new Phaser.Geom.Rectangle(x0, this.bo.y - 190, x1 - x0, 320);
  }
  piece() {
    const sc = this.scene, k = this.gotWood / this.needWood, full = this.w + 20;
    const from = this.shown || 0; this.shown = k * full;
    sc.tweens.addCounter({ from, to: this.shown, duration: 170, ease: 'Quad.Out', onUpdate: (c) => { if (!this.done && c.getValue() >= (this.cropNow || 0)) { this.cropNow = c.getValue(); this.hull.setCrop(0, 0, this.cropNow, 190); } } });
    // la coque terminée porte déjà les héros : on peut monter dessus pour dresser le mât
    if (this.gotWood >= this.needWood) this.hull.body.enable = true;
  }
  waiting() {
    const sc = this.scene, now = sc.time.now;
    if (now - this.lastWarn < 7000) return;
    this.lastWarn = now;
    this.tag.shake();
    sc.say('La coque est prête ! Il manque le mât : c\'est le grand tronc. Mettez-vous tous les deux à côté de lui pour le porter jusqu\'ici.');
  }
  onMast() {
    const sc = this.scene, s = this.log.sprite;
    this.mastIn = true;
    this.refreshTag();
    // le tronc se dresse à sa place
    sc.tweens.add({ targets: s, x: this.mast.x, y: this.bo.y - 160, rotation: -Math.PI / 2, duration: 420, ease: 'Back.Out', onComplete: () => {
      s.destroy();
      this.mast.setVisible(true);
      this.dropGhost(this.mastGhost);
      sc.playFx('puff', this.mast.x, this.bo.y - 20, 0.7);
      sfx.build();
      if (this.got >= this.need) this.finish();
      else sc.say('Le mât est en place ! Finissez la coque : frappez le chantier avec la hache.');
    } });
  }
  built() {
    const sc = this.scene;
    this.hull.setCrop();
    this.hull.body.enable = true;
    this.sail.setVisible(true).setScale(2.1, 0.2);
    sc.tweens.add({ targets: this.sail, scaleY: 2.1, duration: 600, ease: 'Back.Out' });
    this.prop.setVisible(true); this.lamp.setVisible(true);
    sc.tweens.add({ targets: this.glow, alpha: 0.32, duration: 600 });
    this.state = 'docked';
    sfx.horn();
    sc.say('Un bateau volant ! Montez à bord tous les deux : il part quand tout le monde est là.');
  }

  aboard(p) {
    const b = this.hull.body, on = (q) => Math.abs(q.body.bottom - b.top) < 16;
    if (p.flying || Math.abs(p.x - this.hull.x) > this.w / 2 - 30) return false;
    // debout sur le pont, ou sur la tête de l'autre héros qui y est
    return on(p) || (!!p.friendBelow && on(p.friendBelow));
  }

  // Le bastingage : on ne tombe pas du bateau. Seul le côté collé au quai reste ouvert.
  // Les murs arrêtent les héros, même sur un ordinateur lent ; un héros surpris dans un mur
  // qui se ferme (le bateau part) est ramené sur le pont.
  rails(players) {
    const h = this.hull, b = h.body;
    const half = this.w / 2 - 58;
    const openL = this.state !== 'sailing' && this.dock === 0, openR = this.state === 'docked' && this.dock === 1;
    this.walls.forEach((z, i) => { z.body.enable = b.enable && !(i ? openR : openL); });
    if (!b.enable) return;
    for (const p of players) {
      const feet = p.body.bottom;
      if (p.flying || feet > b.top + 20 || feet < b.top - 330 || Math.abs(p.x - h.x) > half + 90) continue;
      const over = !openR && p.x > h.x + half ? p.x - (h.x + half) : !openL && p.x < h.x - half ? p.x - (h.x - half) : 0;
      if (!over) continue;
      p.body.x -= over;
      if (Math.sign(p.body.velocity.x) === Math.sign(over)) p.body.velocity.x = 0;
    }
  }

  update(time, delta, players) {
    const sc = this.scene;
    this.rails(players);
    if (!this.done) { this.log.update(time, players); return; }
    const h = this.hull, n = players.filter(p => this.aboard(p)).length;
    const mid = (players[0].x + players[1].x) / 2;
    const nearest = Math.abs(mid - this.xs[0]) <= Math.abs(mid - this.xs[1]) ? 0 : 1;
    let vx = 0;
    if (this.state === 'docked') {
      if (n < 2) this.armed = true;
      if (n === 2 && this.armed) {
        if (!this.aboardSince) this.aboardSince = time;
        if (time - this.aboardSince > 700) {
          this.target = 1 - this.dock; this.state = 'sailing'; this.startedAt = time; this.emptySince = 0;
          sfx.horn();
          sc.floatText(h.x, this.bo.y - 400, 'En route !', UI.gold, 44);
        }
      } else {
        this.aboardSince = 0;
        if (n === 1 && time - this.lastHint > 6000) { this.lastHint = time; sc.floatText(h.x, this.bo.y - 400, 'Il part quand vous êtes deux à bord', UI.white, 30); }
      }
      // personne à bord, et les héros sont sur l'autre quai : le bateau va les chercher
      if (n === 0 && nearest !== this.dock) {
        if (!this.emptySince) this.emptySince = time;
        if (time - this.emptySince > 1500) { this.target = nearest; this.state = 'sailing'; this.startedAt = time; this.emptySince = 0; }
      } else if (this.state === 'docked') this.emptySince = 0;
    } else {
      // en route, plus personne à bord : demi-tour vers les héros
      if (n === 0) {
        if (!this.emptySince) this.emptySince = time;
        if (time - this.emptySince > 1500) { this.target = nearest; this.emptySince = 0; }
      } else this.emptySince = 0;
      const dx = this.xs[this.target] - h.x;
      if (Math.abs(dx) < 5) {
        h.body.reset(this.xs[this.target], h.y);
        this.walls.forEach((z, i) => z.body.reset(h.x + (i ? 1 : -1) * (this.w / 2 - 17), z.y));
        this.state = 'docked'; this.dock = this.target; this.armed = false; this.aboardSince = 0;
      } else {
        const ease = Math.min(1, (time - this.startedAt) / 900);
        vx = Math.sign(dx) * Math.min(300, Math.abs(dx) * 2.4 + 40) * Math.max(0.2, ease);
      }
    }
    h.body.setVelocity(vx, 0);
    this.walls.forEach(z => z.body.setVelocity(vx, 0));
    this.vx = vx;
    // le reste du bateau suit la coque
    const x = h.x, y = this.bo.y;
    this.mast.setPosition(x + 10, y + 4);
    this.sail.setPosition(x + 10, y - 210).setAngle(-vx / 300 * 4 + Math.sin(time / 700) * 1.2);
    this.prop.setPosition(x - this.w / 2 + 4, y + 66);
    this.prop.angle += (vx ? 26 : 3) * delta / 16.7;
    this.lamp.setPosition(x + this.w / 2 - 6, y - 46).setAngle(Math.sin(time / 500) * 6 - vx / 300 * 8);
    this.glow.setPosition(x, y + 120).setAlpha(0.26 + Math.sin(time / 300) * 0.07 + (vx ? 0.12 : 0));
  }
}

// Tremplin : on marche dessus et on saute très haut.
export class SpringSite extends BuildSite {
  constructor(scene, sp) {
    super(scene, { signX: sp.signX ?? sp.x - 140, y: sp.y, icon: 'spring', wood: sp.wood ?? 3, nails: sp.nails ?? 2, doneText: 'Tremplin construit !' });
    this.sp = sp; this.cool = [0, 0];
    const [t, f] = icon(scene, 'spring');
    const mk = (d) => scene.add.image(sp.x, sp.y + 14, t, f).setOrigin(0.5, 0.92).setScale(1.3).setDepth(d);
    this.ghost(mk(6.4));
    this.pad = mk(6.5);
    this.pad.setCrop(0, 128, 128, 0);
    this.refreshTag();
  }
  spot(i) { return { x: this.sp.x + (i % 2 ? 26 : -26), y: this.sp.y - 26 - i * 9 }; }
  center() { return { x: this.sp.x, y: this.sp.y - 70 }; }
  zone() { const x0 = this.o.signX - 80; return new Phaser.Geom.Rectangle(x0, this.sp.y - 190, this.sp.x + 80 - x0, 200); }
  piece() { const k = this.got / this.need; this.pad.setCrop(0, 128 * (1 - k), 128, 128 * k); }
  built() {
    this.pad.setCrop();
    this.scene.say('Un tremplin ! Marchez dessus pour sauter très haut.', 3500);
  }
  update(time, delta, players) {
    if (!this.done) return;
    const sp = this.sp, sc = this.scene;
    for (const p of players) {
      if (p.flying || p.stunned || time < this.cool[p.index]) continue;
      const feet = p.body.bottom;
      if (Math.abs(p.x - sp.x) > 66 || feet < sp.y - 100 || feet > sp.y + 8 || p.body.velocity.y < 0) continue;
      this.cool[p.index] = time + 500;
      p.body.setVelocityY(-1290);
      p.boostUntil = time + 900;
      p.friendBelow = null;
      sfx.spring();
      sc.playFx('puff', sp.x, sp.y - 30, 0.6);
      sc.tweens.add({ targets: this.pad, scaleY: 0.9, duration: 70, yoyo: true, ease: 'Quad.Out', onComplete: () => sc.tweens.add({ targets: this.pad, scaleY: { from: 1.55, to: 1.3 }, duration: 260, ease: 'Bounce.Out' }) });
    }
  }
}

// Feu de camp : rend des PV aux héros qui restent à côté.
export class FireSite extends BuildSite {
  constructor(scene, f) {
    super(scene, { signX: f.signX ?? f.x - 140, y: f.y, icon: 'campfire', wood: f.wood ?? 3, doneText: 'Feu de camp allumé !' });
    this.f = f; this.lastHeal = 0; this.lastEmber = 0;
    const [t, fr] = icon(scene, 'campfire');
    const mk = (d) => scene.add.image(f.x, f.y + 14, t, fr).setOrigin(0.5, 0.92).setScale(1.1).setDepth(d);
    this.ghost(mk(6.4));
    this.fire = mk(6.5);
    this.fire.setCrop(0, 128, 128, 0);
    this.glow = scene.add.image(f.x, f.y - 50, glowKey(scene)).setTint(0xffa040).setBlendMode(Phaser.BlendModes.ADD).setScale(1.1).setAlpha(0).setDepth(6.3);
    this.refreshTag();
  }
  spot(i) { return { x: this.f.x + (i - 1) * 26, y: this.f.y - 24 }; }
  center() { return { x: this.f.x, y: this.f.y - 70 }; }
  zone() { const x0 = this.o.signX - 80; return new Phaser.Geom.Rectangle(x0, this.f.y - 190, this.f.x + 80 - x0, 200); }
  piece() { const k = this.got / this.need; this.fire.setCrop(0, 128 * (1 - k), 128, 128 * k); }
  built() {
    const sc = this.scene;
    this.fire.setCrop();
    sfx.fire();
    sc.tweens.add({ targets: this.glow, alpha: { from: 0.3, to: 0.55 }, scale: { from: 1.05, to: 1.25 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    sc.tweens.add({ targets: this.fire, scaleX: 1.14, scaleY: 1.06, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    sc.say('Un bon feu de camp ! Restez à côté : il vous rend des PV.', 3800);
  }
  update(time, delta, players) {
    if (!this.done) return;
    const sc = this.scene, f = this.f;
    if (time - this.lastEmber > 260) {
      this.lastEmber = time;
      const e = sc.add.image(f.x + (Math.random() - 0.5) * 50, f.y - 70, 'spark').setTint(Math.random() < 0.5 ? 0xffd968 : 0xff8a3a).setScale(0.5 + Math.random() * 0.5).setDepth(6.6).setBlendMode(Phaser.BlendModes.ADD);
      sc.tweens.add({ targets: e, y: e.y - 110 - Math.random() * 70, x: e.x + (Math.random() - 0.5) * 60, alpha: 0, duration: 900 + Math.random() * 500, onComplete: () => e.destroy() });
    }
    if (time - this.lastHeal < 1000) return;
    this.lastHeal = time;
    for (const p of players) {
      if (p.hp <= 0 || p.hp >= p.maxHp || Math.abs(p.x - f.x) > 240 || Math.abs(p.y - f.y) > 220) continue;
      const got = p.heal(2);
      if (got > 0) sc.floatText(p.x, p.y - 110, `+${got} PV`, '#7dff9b', 24);
    }
  }
}

// Caisse : deux coups de hache, et elle lâche des clous (et un peu d'or). Une nouvelle caisse arrive plus tard.
export class Crate {
  constructor(scene, x, y, o = {}) {
    this.scene = scene; this.o = o; this.x = x; this.y = y;
    const painted = scene.textures.exists('caisse');
    const [t, f] = painted ? ['caisse', undefined] : icon(scene, 'crate');
    this.sprite = scene.add.image(x, y + 8, t, f).setOrigin(0.5, 0.95).setScale(painted ? 0.52 : 0.85).setDepth(6);
    this.base = this.sprite.scale;
    this.hits = 0; this.active = true; this.fresh = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite;
    this.hits++;
    sfx.crate();
    chips(sc, s.x, s.y - 50, 4);
    sc.tweens.add({ targets: s, angle: { from: this.hits % 2 ? -7 : 7, to: 0 }, scale: { from: this.base * 1.08, to: this.base }, duration: 180, ease: 'Sine.Out' });
    if (this.hits < 2) return;
    this.active = false;
    chips(sc, s.x, s.y - 50, 8);
    sc.playFx('puff', s.x, s.y - 50, 0.7);
    const nails = (this.o.nails ?? 2) + (State.tool('sac') ? 2 : 0);
    sc.loot.spawnBurst('nail', s.x, s.y - 90, nails, 100);
    sc.loot.spawnBurst('coin', s.x, s.y - 40, this.fresh ? (this.o.coins ?? 2) : 1, 60);
    s.setVisible(false);
    // tout flotte : une autre caisse finit par arriver
    sc.time.delayedCall(40000, () => {
      if (!s.scene) return;
      this.hits = 0; this.fresh = false; this.active = true;
      s.setVisible(true).setAngle(0).setAlpha(0).setScale(this.base);
      sc.tweens.add({ targets: s, alpha: 1, y: { from: s.y - 120, to: s.y }, duration: 700, ease: 'Bounce.Out' });
    });
  }
}

// Coffre au trésor : un coup de hache et il s'ouvre.
export class Chest {
  constructor(scene, x, y, o = {}) {
    this.scene = scene; this.o = o;
    const [t, f] = icon(scene, 'chest');
    this.glow = scene.add.image(x, y - 50, glowKey(scene)).setTint(0xffd968).setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0.35).setDepth(5.9);
    scene.tweens.add({ targets: this.glow, alpha: 0.6, scale: 0.85, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.sprite = scene.add.image(x, y + 10, t, f).setOrigin(0.5, 0.9).setScale(0.95).setDepth(6);
    this.active = true;
  }
  getBounds() { return this.sprite.getBounds(); }
  onHit() {
    const sc = this.scene, s = this.sprite, o = this.o;
    this.active = false;
    sfx.done();
    sc.playFx('sparkle', s.x, s.y - 60, 1.2);
    sc.floatText(s.x, s.y - 170, 'Un trésor !', UI.gold, 40);
    sc.loot.spawnBurst('coin', s.x, s.y - 70, o.coins ?? 10, 150);
    if (o.nails ?? 3) sc.loot.spawnBurst('nail', s.x, s.y - 120, o.nails ?? 3, 110);
    if (o.life !== false) sc.loot.spawn('life', s.x, s.y - 190, { from: { x: s.x, y: s.y - 60 }, delay: 500 });
    sc.tweens.add({ targets: s, y: s.y - 30, scale: 1.15, duration: 160, yoyo: true, ease: 'Quad.Out' });
    sc.tweens.add({ targets: [s, this.glow], alpha: 0, delay: 900, duration: 500, onComplete: () => { s.destroy(); this.glow.destroy(); } });
  }
}
