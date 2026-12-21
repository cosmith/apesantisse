import { GAME_W, GAME_H } from '../config.js';
import { UI, TXT, panel, pillKey, ringKey } from '../ui/theme.js';

// Bulle de dialogue en bas de l'écran : Plume, le petit nuage guide, parle aux joueurs.
export class Dialog {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.current = null;
    const y = GAME_H - 110, w = GAME_W - 560;
    const fix = (o) => o.setScrollFactor(0).setDepth(200);
    this.box = fix(panel(scene, GAME_W / 2 + 40, y, w, 196, { accent: UI.cyan, radius: 44 }));
    this.ring = fix(scene.add.image(GAME_W / 2 - w / 2 + 20, y - 10, ringKey(scene, 170, UI.cyan))).setDepth(201);
    const portrait = scene.textures.exists('plume_ui') ? 'plume_ui' : 'plume';
    this.icon = fix(scene.add.image(this.ring.x, y - 8, portrait)).setDepth(202);
    this.icon.setScale(portrait === 'plume_ui' ? 0.66 : 1.15);
    const nameX = this.ring.x + 120;
    this.tag = fix(scene.add.image(nameX + 70, y - 96, pillKey(scene, 160, 50, UI.cyan))).setDepth(201);
    this.name = fix(scene.add.text(nameX + 70, y - 86, 'Plume', TXT.label(28, UI.cyan)).setOrigin(0.5)).setDepth(202);
    this.name.y = y - 96;
    this.text = fix(scene.add.text(nameX, y - 44, '', {
      ...TXT.body(34, UI.white, w - 330), align: 'left',
    })).setDepth(202);
    this.parts = [this.box, this.ring, this.icon, this.tag, this.name, this.text];
    this.parts.forEach(p => p.setAlpha(0));
    this.baseY = this.icon.y;
  }

  say(text, ms, mood = 0) {
    const dur = ms ?? Math.max(3800, text.length * 55);
    if (this.current && this.current.text === text) return;
    if (this.queue.some(q => q.text === text)) return;
    // pas de longue file d'attente : on garde seulement les messages les plus récents
    while (this.queue.length >= 2) this.queue.shift();
    this.queue.push({ text, dur, mood });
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
    if (this.icon.texture.key === 'plume_ui') this.icon.setFrame(item.mood || (/attention|vite|danger|aïe|bouclier est revenu/i.test(item.text) ? 2 : /bravo|super|génial|cassé/i.test(item.text) ? 3 : 0));
    this.scene.tweens.add({ targets: this.parts, alpha: 1, duration: 200 });
    this.icon.y = this.baseY;
    this.scene.tweens.add({ targets: this.icon, y: this.baseY - 12, yoyo: true, duration: 300, repeat: 1 });
    // plus court si d'autres messages attendent
    const dur = this.queue.length ? Math.min(item.dur, 3500) : item.dur;
    if (this.timer) this.timer.remove();
    this.timer = this.scene.time.delayedCall(dur, () => this.next());
  }
}
