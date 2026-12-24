// La construction : avec le bois (et parfois des clous), les deux héros bâtissent des choses dans les niveaux.
// Un chantier montre le plan en transparence. Chaque coup de hache pose une pièce : à deux, ça va deux fois plus vite,
// et si les deux frappent presque en même temps, une pièce de plus est posée (« Ensemble ! »).
//  - passerelle (BridgeSite) : planche par planche, on peut marcher sur ce qui est déjà posé ;
//  - bateau volant (BoatSite) : la coque en bois, puis le mât, un grand tronc qu'il faut porter à deux (CarryLog) ;
//  - tremplin et feu de camp (SmallSites) : en plus, pour atteindre un trésor ou se soigner.
import { sfx } from '../../sfx.js';
import { State } from '../../state.js';
import { addIcon } from '../../icons.js';
import { UI, TXT } from '../../ui/theme.js';
import { pillKey } from '../../ui/widgets.js';
import { floatText, playFx, chips } from '../effects.js';

const GHOST = 0x3f86ff;
const fill = (o, c) => o.setTint(c).setTintMode(Phaser.TintModes.FILL);

// Un coup de marteau à l'endroit où la pièce est posée (k = avancement du chantier, de 0 à 1).
function stamp(scene, x, y, k) {
  const h = addIcon(scene, x + 30, y - 40, 'hammer').setScale(0.5).setDepth(42).setOrigin(0.25, 0.8).setAngle(-65);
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
      this.c.add(addIcon(scene, px, -1, pt.ic).setScale(pt.scale ?? 0.36));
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
    scene.add.image(o.signX, o.y + 8, 'panneau').setOrigin(0.5, 1).setDepth(6);
    addIcon(scene, o.signX, o.y - 102, o.icon).setScale(0.54).setDepth(6);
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

  // Les images de l'objet (de même taille) se déroulent de gauche à droite, à mesure que les pièces sont posées (k de 0 à 1).
  rollUp(...images) {
    this.images = images;
    this.shown = this.unrolled = 0;
    this.crop(0);
  }
  crop(w) { this.images.forEach(img => img.setCrop(0, 0, w, img.height)); }
  unroll(k) {
    const from = this.shown; this.shown = k * this.images[0].width;
    this.scene.tweens.addCounter({ from, to: this.shown, duration: 170, ease: 'Quad.Out', onUpdate: (c) => {
      const w = c.getValue();
      if (w < this.unrolled) return;   // une pièce posée juste après l'a déjà dépassé
      this.unrolled = w;
      this.crop(w);
    } });
  }
  showWhole() { this.unrolled = this.images[0].width; this.images.forEach(img => img.setCrop()); }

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
      floatText(sc, p.x, p.y - 160, 'Ensemble !', UI.gold, 38);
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
    const fly = addIcon(sc, p.x, p.y - 40, nailHit ? 'nail' : 'wood').setScale(0.4).setDepth(41);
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
    floatText(sc, this.o.signX, this.o.y - 290, wantWood ? 'Il manque du bois !' : 'Il manque des clous !', UI.missing, 30);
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
    playFx(sc, 'sparkle', c.x, c.y, 1.3);
    floatText(sc, c.x, c.y - 130, o.doneText || 'Construit !', UI.gold, 44);
    sc.gainXp(o.xp ?? 5, o.signX, o.y - 150);
    this.built();
  }
}
