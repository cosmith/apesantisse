import { COSTS } from '../../config.js';
import { BuildSite } from './BuildSite.js';

// Passerelle : chaque planche posée ouvre un bout de chemin où l'on peut déjà marcher.
export class BridgeSite extends BuildSite {
  // planks : morceaux de sol cachés (terrain.addPlatform(…, true)) ; art : l'image de la passerelle
  constructor(scene, br, planks, art) {
    super(scene, { signX: br.signX, y: br.y, icon: 'bridge', ...COSTS.bridge, doneText: 'Passerelle construite !' });
    this.br = br; this.planks = planks; this.open = 0;
    const add = (depth) => scene.add.image(br.x - 20, br.y, art.key).setOrigin(0, art.line).setScale((br.w + 40) / art.width).setDepth(depth);
    this.ghost(add(7.5));
    this.rollUp(add(8));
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
    const k = this.got / this.need, upTo = Math.floor(k * this.planks.length + 1e-6);
    for (let j = this.open; j < upTo; j++) this.planks[j].zone.body.enable = true;
    this.open = upTo;
    this.unroll(k);
  }
  built() {
    this.showWhole();
    this.planks.forEach(pf => { pf.zone.body.enable = true; });
    this.scene.say('Bravo ! Une belle passerelle toute neuve. Vous pouvez passer !');
  }
}
