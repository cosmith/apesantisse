import { GAME_W, GAME_H } from '../config.js';
import { UI, TXT } from '../ui/theme.js';
import { panel, plate } from '../ui/widgets.js';
import { clayKey, clayImage } from '../ui/clay.js';
import { COLS, MOODS, talkTime, talkerCell } from '../ui/talker.js';

// L'humeur de Plume, d'après ce qu'elle dit : la première ligne qui convient.
const MOOD_OF = [
  [MOODS.happy, /bravo|bien joué|cassé|battu|est prête|est en place|montez à bord|marchez dessus|bon feu/i],
  [MOODS.sorry, /attention|danger|oh non|piquent|est juste là|est revenu|appelle ses monstres|restez ensemble/i],
  [MOODS.search, /^oh|regardez|trop haut|grand vide|une caisse|une potion|ambulant/i],
];
const moodOf = (text) => (MOOD_OF.find(([, words]) => words.test(text)) || [MOODS.hello])[0];

const W = GAME_W - 560, MIN_H = 196, BOTTOM = GAME_H - 18;   // la bulle : sa largeur, sa plus petite hauteur, le bas de l'écran

// Bulle de dialogue en bas de l'écran : Plume, le petit nuage guide, parle aux joueurs.
export class Dialog {
  constructor(scene) {
    this.scene = scene;
    this.queue = [];
    this.current = null;
    const left = GAME_W / 2 - W / 2 + 20, nameX = left + 120;
    const fix = (o, depth) => o.setScrollFactor(0).setDepth(depth).setAlpha(0);
    this.box = fix(panel(scene, GAME_W / 2 + 40, 0, W, MIN_H, 'cartouche_eau'), 200);
    this.ring = fix(clayImage(scene, left, 0, 'anneau_eau'), 201);
    this.icon = fix(scene.add.image(left, 0, 'plume_ui').setScale(0.9), 202);
    this.tag = fix(plate(scene, nameX + 70, 0, 170, 54), 201);
    this.name = fix(scene.add.text(nameX + 70, 0, 'Plume', TXT.label(28, UI.cyan)).setOrigin(0.5), 202);
    this.text = fix(scene.add.text(nameX, 0, '', { ...TXT.body(34, UI.white, W - 230), align: 'left' }), 202);
    this.parts = [this.box, this.ring, this.icon, this.tag, this.name, this.text];
    this.layout(MIN_H);
  }

  // Place tout pour une bulle de hauteur h (2, 3 ou 4 lignes), posée en bas de l'écran.
  layout(h) {
    const y = BOTTOM - h / 2, top = BOTTOM - h;
    this.box.setTexture(clayKey(this.scene, 'cartouche_eau', W, h)).y = y;
    this.ring.y = y - 10;
    this.baseY = y - 8;
    this.icon.y = this.baseY;
    this.tag.y = top + 2; this.name.y = top + 2;
    this.text.y = top + 52;
  }

  // Plume bouge la bouche le temps de sa phrase, puis attend en clignant des yeux.
  update(time) {
    if (!this.current) return;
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

  // Plus rien à dire : la bulle se referme.
  hush() {
    this.queue.length = 0;
    this.timer?.remove();
    this.next();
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
    this.layout(Math.max(MIN_H, Math.ceil(this.text.height) + 96));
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
