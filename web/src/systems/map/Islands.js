import { byId } from '../../universes.js';
import { State } from '../../state.js';
import { addIcon } from '../../icons.js';
import { UI, TINT, TXT } from '../../ui/theme.js';
import { pillKey } from '../../ui/widgets.js';
import { starryBlue } from '../../ui/backdrops.js';
import { glowKey, veilKey } from '../../ui/props.js';
import { WORLD_W, WORLD_H, PLACES, START, px, isOpen, BRIDGES, ISLAND_SCALE, ISLAND_ORIGIN_Y, landOf } from '../../worldmap.js';

const NEAR = 330;   // à cette distance d'un lieu, on peut y entrer

// Ce qu'on lit sous le nom d'un lieu, et sa couleur.
function statusOf({ p, u, open, done }) {
  if (p.shop) return [p.shop.status, UI.lilac];
  if (done) return ['Cristal trouvé !', UI.green];
  if (!open) return [u.final ? 'Après les 9 autres' : 'Fermé', UI.lilac];
  return [u.final ? 'Gravélius !' : 'À explorer', UI.gold];
}

// Le décor de la carte : le fond, les îles et leurs étiquettes, les passerelles, les voiles de nuages.
// Chaque lieu (spot) : p = sa ligne dans PLACES, u = son univers (rien pour le marché et l'atelier),
// x et y sur la carte, open, done, et sa lueur.
export class Islands {
  // onPick(x, y) : un clic sur un lieu, avec le point où les nuages doivent aller.
  constructor(scene, onPick) {
    this.scene = scene; this.onPick = onPick;
    // la carte en morceaux (îles séparées) si on l'a, sinon la grande carte peinte, sinon un ciel étoilé
    this.pieces = scene.textures.exists('carte_fond') && PLACES.every(p => scene.textures.exists('ile_' + p.id));
    this.addBackground();
    this.spots = PLACES.map(p => this.addPlace(p));
    if (this.pieces) { this.addVillage(); this.addBridges(); }
    // le dessus des îles ouvertes : c'est là que l'ombre des nuages se pose
    const v = px(START);
    this.lands = [landOf('village', v.x, v.y), ...this.spots.filter(sp => sp.open).map(sp => landOf(sp.p.id, sp.x, sp.y))].filter(Boolean);
  }

  addBackground() {
    const sc = this.scene, whole = this.pieces ? 'carte_fond' : 'carte_monde';
    if (sc.textures.exists(whole)) sc.add.image(0, 0, whole).setOrigin(0).setDisplaySize(WORLD_W, WORLD_H);
    else starryBlue(sc, WORLD_W, WORLD_H).setPosition(WORLD_W / 2, WORLD_H / 2).setDisplaySize(WORLD_W, WORLD_H);
  }

  addPlace(p) {
    const sc = this.scene, { x, y } = px(p), u = byId(p.id), won = State.d.done;
    const open = !u || isOpen(u, won), done = !!u && won.includes(u.id);
    const spot = { p, u, x, y, open, done };
    spot.glow = sc.add.image(x, y, glowKey(sc)).setScale(2.2).setTint(done ? TINT.green : open ? TINT.cyan : 0x3a2a6a).setBlendMode(Phaser.BlendModes.ADD).setDepth(1);
    this.light(spot, false);
    this.addLabel(spot);
    if (this.pieces) this.addIsland(spot);
    else if (done) {
      const ic = addIcon(sc, x + 120, y - 120, ['i2', u.crystal]).setScale(0.7).setDepth(6);
      this.sway(ic, { y: y - 140, duration: 1400 });
    }
    // monde encore fermé : caché sous un voile de nuages
    if (!open) {
      const veil = sc.add.image(x, y + 40, veilKey(sc)).setDepth(3).setAlpha(this.pieces ? 0.82 : 0.88).setScale(this.pieces ? 0.62 : 1);
      this.sway(veil, { x: x + 18, duration: 3000 + Math.random() * 1500 });
    }
    sc.add.zone(x, y, 420, 380).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.onPick(x, y + 40));
    return spot;
  }

  // Le nom du lieu et son état, au-dessus des héros pour rester lisibles
  addLabel(spot) {
    const sc = this.scene, { p, u, open, done } = spot, [status, color] = statusOf(spot);
    const box = sc.add.container(spot.x, spot.y + p.label).setDepth(12);
    const name = sc.add.text(0, 0, u ? u.name : p.name, TXT.label(40, open ? UI.white : UI.lilac)).setOrigin(0.5);
    const w = Math.ceil(Math.max(220, name.width + 50) / 10) * 10;
    box.add(sc.add.image(0, 0, pillKey(sc, w, 62, done ? UI.green : open ? UI.gold : '#7a68b0')));
    box.add(name);
    box.add(sc.add.image(0, 52, pillKey(sc, 230, 38, color)));
    box.add(sc.add.text(0, 52, status, TXT.label(20, color)).setOrigin(0.5));
    if (!open) box.add(addIcon(sc, -w / 2 - 2, -4, 'padlock').setScale(0.5));
  }

  // L'île du lieu, avec un drapeau quand son cristal est trouvé
  addIsland({ p, x, y, open, done }) {
    const sc = this.scene;
    const isle = this.floating('ile_' + p.id, x, y, 2600 + Math.random() * 1200);
    if (!open) isle.setTint(0x7a72a8);
    if (done && sc.textures.exists('drapeau_cristal')) {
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
