import { byId } from '../../universes.js';
import { addIcon } from '../../icons.js';
import { UI, TXT } from '../../ui/theme.js';
import { pillKey, keyLine } from '../../ui/widgets.js';
import { mid } from '../../ui/typo.js';
import { openedBy } from '../../worldmap.js';

const ABOVE = 196;   // hauteur de l'invite au-dessus du lieu
const even = (w) => Math.ceil(w / 20) * 20;

// Phrase pour un monde fermé : quel monde gagner pour l'ouvrir.
const lockText = (u) => u.final
  ? 'Il faut d\'abord les 9 autres cristaux'
  : `Gagnez d'abord ${openedBy(u.id).map(id => mid(byId(id).name)).join(' ou ')}`;

// L'invite au-dessus du lieu le plus proche : les touches pour entrer, ou le cadenas et ce qu'il faut gagner d'abord.
export class EntryPrompt {
  constructor(scene) {
    this.scene = scene; this.spot = null;
    this.box = scene.add.container(0, 0).setDepth(30).setVisible(false);
    scene.tweens.add({ targets: this.box, scale: 1.06, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  }

  // spot : le lieu à annoncer, ou rien pour cacher l'invite.
  show(spot) {
    this.spot = spot;
    this.box.setVisible(!!spot);
    if (!spot) return;
    this.box.removeAll(true);
    if (spot.open) this.drawKeys(spot); else this.drawLock(spot);
    this.box.setPosition(spot.x, spot.y - ABOVE);
  }

  drawKeys(spot) {
    const sc = this.scene, verb = spot.p.shop ? spot.p.shop.verb : spot.done ? 'rejouer' : 'entrer';
    const keys = keyLine(sc, 0, -6, [['Tab', 'ou', 'Entrée', verb]], { center: true, keyScale: 0.72, size: 28, color: UI.white });
    this.box.add(sc.add.image(0, 0, pillKey(sc, even(keys.width + 70), 76, UI.cyan)));
    this.box.add(keys.objs);
  }

  drawLock(spot) {
    const sc = this.scene, t = sc.add.text(24, -2, lockText(spot.u), TXT.label(28, UI.white)).setOrigin(0.5);
    this.box.add(sc.add.image(0, 0, pillKey(sc, even(t.width + 130), 70, UI.lilac)));
    this.box.add(addIcon(sc, -t.width / 2 - 6, -4, 'padlock').setScale(0.36));
    this.box.add(t);
  }

  // L'invite reste sous le bandeau du haut.
  update() {
    if (this.spot) this.box.y = Math.max(this.spot.y - ABOVE, this.scene.cameras.main.scrollY + 150);
  }
}
