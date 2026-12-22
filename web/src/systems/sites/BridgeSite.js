import { COSTS } from '../../config.js';
import { addPiece } from '../../art.js';
import { BuildSite } from './BuildSite.js';

// Passerelle : chaque planche posée ouvre un bout de chemin où l'on peut déjà marcher.
export class BridgeSite extends BuildSite {
  // planks : morceaux de sol cachés (terrain.addPlatform(…, true)) ; art : image peinte de la passerelle (ou null)
  constructor(scene, br, planks, art) {
    super(scene, { signX: br.signX, y: br.y, icon: 'bridge', ...COSTS.bridge, doneText: 'Passerelle construite !' });
    this.br = br; this.planks = planks; this.open = 0;
    const { poteauGauche, poteauDroit } = scene.A;
    if (art) {
      const add = (depth) => scene.add.image(br.x - 20, br.y, art.key).setOrigin(0, art.line).setScale((br.w + 40) / art.width).setDepth(depth);
      this.ghost(add(7.5));
      this.img = this.rollUp(add(8));
      if (poteauGauche && poteauDroit) {
        addPiece(scene, br.x - 30, br.y + 20, poteauGauche).setScale(0.8).setDepth(7);
        addPiece(scene, br.x + br.w + 30, br.y + 20, poteauDroit).setScale(0.8).setDepth(7);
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
    if (this.img) this.unroll(this.img, k);
  }
  built() {
    if (this.img) this.showWhole(this.img);
    this.planks.forEach(pf => { pf.zone.body.enable = true; });
    this.scene.say('Bravo ! Une belle passerelle toute neuve. Vous pouvez passer !');
  }
}
