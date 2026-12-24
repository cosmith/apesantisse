import { byId } from '../../universes.js';
import { State } from '../../state.js';
import { addIcon } from '../../icons.js';
import { UI, TINT, TXT } from '../../ui/theme.js';
import { plate } from '../../ui/widgets.js';
import { glowKey } from '../../ui/lights.js';
import { WORLD_W, WORLD_H, PLACES, START, px, isOpen, BRIDGES, ISLAND_SCALE, ISLAND_ORIGIN_Y, landOf } from '../../worldmap.js';

const NEAR = 330;   // à cette distance d'un lieu, on peut y entrer

// Ce qu'on lit sous le nom d'un lieu, sa couleur et celle de sa plaque.
function statusOf({ p, u, open, done }) {
  if (p.shop) return [p.shop.status, UI.lilac, 'lilas'];
  if (done) return ['Cristal trouvé !', UI.green, 'vert'];
  if (!open) return [u.final ? 'Après les 9 autres' : 'Fermé', UI.lilac, 'ferme'];
  return [u.final ? 'Gravélius !' : 'À explorer', UI.gold, 'or'];
}

// Le décor de la carte : le fond, les îles et leurs étiquettes, les passerelles, les voiles de nuages.
// Chaque lieu (spot) : p = sa ligne dans PLACES, u = son univers (rien pour le marché et l'atelier),
// x et y sur la carte, open, done, et sa lueur.
export class Islands {
  // onPick(x, y) : un clic sur un lieu, avec le point où les nuages doivent aller.
  constructor(scene, onPick) {
    this.scene = scene; this.onPick = onPick;
    scene.add.image(0, 0, 'carte_fond').setOrigin(0).setDisplaySize(WORLD_W, WORLD_H);
    this.spots = PLACES.map(p => this.addPlace(p));
    this.addVillage();
    this.addBridges();
    // le dessus des îles ouvertes : c'est là que l'ombre des nuages se pose
    const v = px(START);
    this.lands = [landOf('village', v.x, v.y), ...this.spots.filter(sp => sp.open).map(sp => landOf(sp.p.id, sp.x, sp.y))].filter(Boolean);
  }

  addPlace(p) {
    const sc = this.scene, { x, y } = px(p), u = byId(p.id), won = State.d.done;
    const open = !u || isOpen(u, won), done = !!u && won.includes(u.id);
    const spot = { p, u, x, y, open, done };
    spot.glow = sc.add.image(x, y, glowKey(sc)).setScale(2.2).setTint(done ? TINT.green : open ? TINT.cyan : 0x3a2a6a).setBlendMode(Phaser.BlendModes.ADD).setDepth(1);
    this.light(spot, false);
    this.addLabel(spot);
    this.addIsland(spot);
    // monde encore fermé : caché sous un voile de nuages
    if (!open) {
      const veil = sc.add.image(x, y + 40, 'nuages_voile').setDepth(3).setAlpha(0.82).setScale(0.62);
      this.sway(veil, { x: x + 18, duration: 3000 + Math.random() * 1500 });
    }
    sc.add.zone(x, y, 420, 380).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.onPick(x, y + 40));
    return spot;
  }

  // Le nom du lieu et son état, au-dessus des héros pour rester lisibles
  addLabel(spot) {
    const sc = this.scene, { p, u, open, done } = spot, [status, color, paste] = statusOf(spot);
    const box = sc.add.container(spot.x, spot.y + p.label).setDepth(12);
    const name = sc.add.text(0, 0, u ? u.name : p.name, TXT.label(40, open ? UI.white : UI.lilac)).setOrigin(0.5);
    const w = Math.ceil(Math.max(230, name.width + 64) / 10) * 10;
    box.add(plate(sc, 0, 56, 236, 44, paste));
    box.add(sc.add.text(0, 56, status, TXT.label(20, color)).setOrigin(0.5));
    box.add(plate(sc, 0, 0, w, 68, done ? 'vert' : open ? 'or' : 'ferme'));
    box.add(name);
    if (!open) box.add(addIcon(sc, -w / 2 - 2, -4, 'padlock').setScale(0.5));
  }

  // L'île du lieu, avec un drapeau quand son cristal est trouvé
  addIsland({ p, x, y, open, done }) {
    const sc = this.scene;
    const isle = this.floating('ile_' + p.id, x, y, 2600 + Math.random() * 1200);
    if (!open) isle.setTint(0x7a72a8);
    if (done) {
      const flag = sc.add.image(x + 170, y + 40, 'drapeau_cristal').setOrigin(0.5, 1).setScale(0.55).setDepth(4);
      this.sway(flag, { angle: 3, duration: 1200 });
    }
  }

  // Le village de départ, au centre
  addVillage() {
    const { x, y } = px(START);
    this.floating('ile_village', x, y, 3000);
  }

  // Une passerelle entre deux îles ouvertes
  addBridges() {
    const at = (id) => id === 'village' ? { ...px(START), open: true } : this.spots.find(sp => sp.p.id === id);
    for (const [a, b] of BRIDGES) {
      const A = at(a), B = at(b);
      if (!A.open || !B.open) continue;
      const dx = B.x - A.x, dy = B.y - A.y;
      const br = this.scene.add.image((A.x + B.x) / 2, (A.y + B.y) / 2 + 40, 'passerelle').setDepth(1.5).setRotation(Math.atan2(dy, dx));
      if (Math.abs(br.rotation) > Math.PI / 2) br.setFlipY(true);
      br.setDisplaySize(Math.max(160, Math.hypot(dx, dy) - 420), 120);
    }
  }

  // une île qui monte et descend doucement
  floating(key, x, y, duration) {
    const isle = this.scene.add.image(x, y, key).setOrigin(0.5, ISLAND_ORIGIN_Y).setScale(ISLAND_SCALE).setDepth(2);
    this.sway(isle, { y: y - 10, duration });
    return isle;
  }
  sway(target, move) { this.scene.tweens.add({ targets: target, ...move, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); }

  // La lueur d'un lieu, plus vive quand un héros est à côté
  light({ glow, open }, near) { glow.setAlpha(near ? (open ? 0.6 : 0.2) : (open ? 0.28 : 0.12)); }

  // Le lieu le plus proche d'un des héros (rien s'ils sont tous loin)
  nearest(heroes) {
    let best = null, dist = NEAR;
    for (const sp of this.spots) {
      for (const h of heroes) {
        const d = Math.hypot(h.x - sp.x, h.y - sp.y);
        if (d < dist) { dist = d; best = sp; }
      }
    }
    return best;
  }

  // Au-dessus d'une île ouverte (et pas du vide) ?
  overLand(x, y) {
    return this.lands.some(L => {
      const dx = (x - L.x) / L.rx, dy = (y - L.y) / L.ry;
      return dx * dx + dy * dy < 1;
    });
  }
}
