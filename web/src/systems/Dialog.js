import { GAME_W, GAME_H } from '../config.js';
import { UI, TXT } from '../ui/theme.js';
import { panel, pillKey, ringKey } from '../ui/widgets.js';

// Bulle de dialogue en bas de l'écran : Plume, le petit nuage guide, parle aux joueurs.
export class Dialog {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.current = null;
    const w = GAME_W - 560, bottom = GAME_H - 18;
    const fix = (o) => o.setScrollFactor(0).setDepth(200);
    this.w = w; this.bottom = bottom;
    this.cx = GAME_W / 2 + 40;
    // la bulle est redessinée à la bonne hauteur pour chaque texte (2, 3 ou 4 lignes)
    this.box = fix(panel(scene, this.cx, bottom - 98, w, 196, { accent: UI.cyan, radius: 44 }));
    this.ring = fix(scene.add.image(GAME_W / 2 - w / 2 + 20, 0, ringKey(scene, 170, UI.cyan))).setDepth(201);
    const portrait = scene.textures.exists('plume_ui') ? 'plume_ui' : 'plume';
    this.icon = fix(scene.add.image(this.ring.x, 0, portrait)).setDepth(202);
    this.icon.setScale(portrait === 'plume_ui' ? 0.66 : 1.15);
    const nameX = this.ring.x + 120;
    this.tag = fix(scene.add.image(nameX + 70, 0, pillKey(scene, 160, 50, UI.cyan))).setDepth(201);
    this.name = fix(scene.add.text(nameX + 70, 0, 'Plume', TXT.label(28, UI.cyan)).setOrigin(0.5)).setDepth(202);
    this.text = fix(scene.add.text(nameX, 0, '', {
      ...TXT.body(34, UI.white, w - 330), align: 'left',
    })).setDepth(202);
    this.parts = [this.box, this.ring, this.icon, this.tag, this.name, this.text];
    this.parts.forEach(p => p.setAlpha(0));
    this.layout(196);
  }

  // Place tout pour une bulle de hauteur h, posée en bas de l'écran.
  layout(h) {
    const y = this.bottom - h / 2, top = this.bottom - h;
    if (this.box.setSize && this.box.height !== h) this.box.setSize(this.w, h);
    this.box.y = y;
    this.ring.y = y - 10;
    this.baseY = y - 8;
    this.icon.y = this.baseY;
    this.tag.y = top + 2; this.name.y = top + 2;
    this.text.y = top + 52;
  }

  say(text, ms) {
    const dur = ms ?? Math.max(3800, text.length * 55);
    if (this.current && this.current.text === text) return;
    if (this.queue.some(q => q.text === text)) return;
    // pas de longue file d'attente : on garde seulement les messages les plus récents
    while (this.queue.length >= 2) this.queue.shift();
    this.queue.push({ text, dur });
    if (!this.current) this.next();
  }

  next() {
    const item = this.queue.shift();
    if (!item) {
      this.current = null;
      this.scene.tweens.add({ targets: this.parts, alpha: 0, duration: 250 });
      return;
    }
    this.current = item;
    this.text.setText(item.text);
    this.layout(Math.max(196, Math.ceil(this.text.height) + 96));
    if (this.icon.texture.key === 'plume_ui') this.icon.setFrame(/attention|vite|danger|aïe|bouclier est revenu/i.test(item.text) ? 2 : /bravo|super|génial|cassé/i.test(item.text) ? 3 : 0);
    // d'abord arrêter les anciennes animations (sinon on arrêterait aussi l'apparition), puis faire apparaître la bulle
    this.scene.tweens.killTweensOf(this.parts);
    this.icon.y = this.baseY;
    this.scene.tweens.add({ targets: this.parts, alpha: 1, duration: 200 });
    this.scene.tweens.add({ targets: this.icon, y: this.baseY - 12, yoyo: true, duration: 300, repeat: 1 });
    // plus court si d'autres messages attendent
    const dur = this.queue.length ? Math.min(item.dur, 3500) : item.dur;
    if (this.timer) this.timer.remove();
    this.timer = this.scene.time.delayedCall(dur, () => this.next());
  }
}
