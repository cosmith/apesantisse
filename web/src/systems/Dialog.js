import { GAME_W, GAME_H } from '../config.js';
import { UI, TXT } from '../ui/theme.js';
import { panel, pillKey, ringKey } from '../ui/widgets.js';
import { COLS, MOODS, talkTime, talkerCell } from '../ui/talker.js';

// L'humeur de Plume, d'après ce qu'elle dit : la première ligne qui convient.
const MOOD_OF = [
  [MOODS.happy, /bravo|bien joué|cassé|battu|est prête|est en place|montez à bord|marchez dessus|bon feu/i],
  [MOODS.sorry, /attention|danger|oh non|piquent|est juste là|est revenu|appelle ses monstres|restez ensemble/i],
  [MOODS.search, /^oh|regardez|trop haut|grand vide|une caisse|une potion|ambulant/i],
];
const moodOf = (text) => (MOOD_OF.find(([, words]) => words.test(text)) || [MOODS.hello])[0];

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
    this.icon.setScale(portrait === 'plume_ui' ? 0.9 : 1.15);
    const nameX = this.ring.x + 120;
    this.tag = fix(scene.add.image(nameX + 70, 0, pillKey(scene, 160, 50, UI.cyan))).setDepth(201);
    this.name = fix(scene.add.text(nameX + 70, 0, 'Plume', TXT.label(28, UI.cyan)).setOrigin(0.5)).setDepth(202);
    this.text = fix(scene.add.text(nameX, 0, '', {
      ...TXT.body(34, UI.white, w - 330), align: 'left',
    })).setDepth(202);
    this.parts = [this.box, this.ring, this.icon, this.tag, this.name, this.text];
    this.parts.forEach(p => p.setAlpha(0));
    this.layout(196);
    this.alive = portrait === 'plume_ui';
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

  // Plume bouge la bouche le temps de sa phrase, puis attend en clignant des yeux.
  update(time) {
    if (!this.current || !this.alive) return;
    const { row, col } = talkerCell(this.mood, (time - this.since) / 1000, this.talk);
    this.icon.setFrame(row * COLS + col);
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
    this.mood = moodOf(item.text); this.since = this.scene.time.now;
    // d'abord arrêter les anciennes animations (sinon on arrêterait aussi l'apparition), puis faire apparaître la bulle
    this.scene.tweens.killTweensOf(this.parts);
    this.icon.y = this.baseY;
    this.scene.tweens.add({ targets: this.parts, alpha: 1, duration: 200 });
    this.scene.tweens.add({ targets: this.icon, y: this.baseY - 12, yoyo: true, duration: 300, repeat: 1 });
    // plus court si d'autres messages attendent
    const dur = this.queue.length ? Math.min(item.dur, 3500) : item.dur;
    this.talk = Math.min(talkTime(item.text), dur / 1000 - 0.5);
    if (this.timer) this.timer.remove();
    this.timer = this.scene.time.delayedCall(dur, () => this.next());
  }
}
