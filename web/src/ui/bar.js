import { canvasTex } from './canvas.js';
import { clayKey, clayMargin } from './clay.js';

// Le bout arrondi d'un boudin, dont le bord intérieur s'efface : il se pose n'importe où sur le boudin sans qu'on voie de coupure.
// side : 1 pour le bout de droite, -1 pour celui de gauche.
function endKey(scene, paste, w, h, side) {
  const m = clayMargin(paste, h);
  return canvasTex(scene, `bout_${paste}_${w}x${h}_${side}`, h + m, h + 2 * m, (ctx, W, H) => {
    const whole = scene.textures.get(clayKey(scene, paste, w, h)).getSourceImage();
    ctx.drawImage(whole, side > 0 ? W - whole.width : 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const g = ctx.createLinearGradient(side > 0 ? 0 : W, 0, side > 0 ? h * 0.4 : W - h * 0.4, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  });
}

// Une barre de vie, d'expérience ou de chargement : un boudin de pâte, coupé à la bonne longueur.
// x, y : le coin en haut à gauche. dir : 1, il part de la gauche ; -1, il part de la droite. trough : dessine aussi son creux.
export class Bar {
  constructor(scene, x, y, w, h, { paste, dir = 1, trough = false }) {
    Object.assign(this, { scene, x, y, w, h, dir });
    const image = () => scene.add.image(0, 0, '__DEFAULT');
    this.parts = [];
    if (trough) { const k = h / 34; this.parts.push(scene.add.image(x + w / 2, y + h / 2, clayKey(scene, 'auge_libre', Math.round(w + 10 * k), Math.round(44 * k)))); }
    this.body = image().setPosition(x + w / 2, y + h / 2);
    this.end = image().setOrigin(dir > 0 ? 1 : 0, 0.5);
    this.crumb = image().setOrigin(dir > 0 ? 0 : 1, 0.5);   // presque vide : il ne reste qu'une petite boule
    this.parts.push(this.body, this.end, this.crumb);
    this.setPaste(paste);
    this.set(1);
  }
  // Applique un réglage à toutes ses images : bar.each(o => o.setDepth(3)).
  each(fn) { this.parts.forEach(fn); return this; }
  setPaste(paste) {
    if (this.paste === paste) return this;
    const { scene, w, h, dir } = this;
    this.paste = paste; this.m = clayMargin(paste, h);
    this.body.setTexture(clayKey(scene, paste, w, h));
    this.end.setTexture(endKey(scene, paste, w, h, dir));
    this.crumb.setTexture(clayKey(scene, paste, h, h));
    this.ratio = undefined;
    return this;
  }
  set(ratio, visible = true) {
    if (ratio === this.ratio && visible === this.visible) return this;
    this.ratio = ratio; this.visible = visible;
    const { x, y, w, h, m, dir } = this, len = Math.min(1, Math.max(0, ratio)) * w, mid = y + h / 2;
    const full = len >= w, tiny = len < h;
    this.body.setVisible(visible && !tiny);
    this.end.setVisible(visible && !tiny && !full);
    this.crumb.setVisible(visible && tiny && len > 1);
    const start = dir > 0 ? x : x + w, stop = start + dir * len;
    if (full) this.body.setCrop();
    else {
      const seen = m + Math.max(0, len - h * 0.55);
      this.body.setCrop(dir > 0 ? 0 : this.body.width - seen, 0, seen, this.body.height);
    }
    this.end.setPosition(stop + dir * m, mid);
    this.crumb.setPosition(start - dir * m * len / h, mid).setScale(len / h, 1);
    return this;
  }
  // Déplace la barre : (x, y), son coin en haut à gauche.
  moveTo(x, y) {
    if (x === this.x && y === this.y) return this;
    this.x = x; this.y = y;
    this.body.setPosition(x + this.w / 2, y + this.h / 2);
    const r = this.ratio; this.ratio = undefined;
    return this.set(r, this.visible);
  }
  destroy() { this.parts.forEach(o => o.destroy()); }
}
