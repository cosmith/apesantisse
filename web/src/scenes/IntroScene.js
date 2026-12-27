import { GAME_W, GAME_H } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { UI, TXT } from '../ui/theme.js';
import { clayImage } from '../ui/clay.js';
import { plate, panel, keyLine, button, caption } from '../ui/widgets.js';
import { watchImages, askIfMissing } from '../ui/missing.js';

// Le petit dessin animé du début : 6 images qui racontent l'histoire.
// Entrée, Espace ou clic : image suivante. Échap : passer l'intro.
const INTRO = [
  'Avant, dans le pays des Collines Rondes, tout tenait bien par terre.',
  'Mais un soir, Gravélius le Flottant, un magicien très grognon, arriva sur la colline…',
  '« La pesanteur, c\'est nul ! » cria-t-il. Et d\'un coup de bâton, il vola la pesanteur. Tout se mit à flotter !',
  'Puis il cacha les 10 cristaux de gravité dans 10 mondes : le Ciel, les Volcans, l\'Espace, Sous la Terre, la Mer, la Glace, la Jungle, le Château hanté, le Monde des Bonbons… et la Ville.',
  'Plume, le petit nuage, vint chercher deux héros très courageux : {p1} et {p2} !',
  '',
];
// La musique de chaque image : le village tranquille, le magicien, puis le départ des héros (elle continue sur la carte).
const MUSIC = ['village', 'magicien', 'magicien', 'magicien', 'carte', 'carte'];

export class IntroScene extends Phaser.Scene {
  constructor() { super('Intro'); }

  preload() {
    watchImages(this);
    for (let i = 1; i <= 6; i++) if (!this.textures.exists('intro_' + i)) this.load.image('intro_' + i, `assets/intro/intro_${i}.webp`);
  }

  create() {
    if (askIfMissing(this)) return;
    this.index = -1;
    this.done = false;
    this.timer = null;
    this.images = [];
    const [a, b] = State.d.names;
    this.box = null;       // le cartouche derrière le texte
    this.caption = this.add.text(GAME_W / 2, GAME_H - 120, '', {
      ...TXT.label(42, UI.white), wordWrap: { width: GAME_W - 340 }, lineSpacing: 2,
    }).setOrigin(0.5).setDepth(11);
    // en haut à droite : les touches ; en haut à gauche : où on en est dans l'histoire
    const kl = keyLine(this, 0, 0, [['Entrée', 'suite'], ['Échap', 'passer']], { keyScale: 0.62, size: 22, color: UI.white, gap: 26 });
    const hw = Math.ceil((kl.width + 72) / 20) * 20, hx = GAME_W - 40 - hw / 2;
    this.hint = [plate(this, hx, 60, hw, 68, 'eau').setDepth(11)];
    kl.objs.forEach(o => { o.x += hx - kl.width / 2; o.y += 55; o.setDepth(12); this.hint.push(o); });
    plate(this, 40 + 136, 60, 272, 68, 'lilas').setDepth(11);
    this.dots = INTRO.map((_, k) => clayImage(this, 176 + (k - (INTRO.length - 1) / 2) * 36, 59, 'point_encre').setDepth(12));
    this.texts = INTRO.map(t => t.replaceAll('{p1}', a).replaceAll('{p2}', b));
    music.preload(['magicien', 'carte']);

    this.input.keyboard.on('keydown-ENTER', () => this.next());
    this.input.keyboard.on('keydown-SPACE', () => this.next());
    this.input.keyboard.on('keydown-ESC', () => this.finish());
    this.input.on('pointerdown', () => this.next());
    this.next();
  }

  next() {
    if (this.index >= this.texts.length - 1) return this.finish();
    this.index++;
    const i = this.index;
    music.play(MUSIC[i], { fade: 1.2 });
    if (this.timer) this.timer.remove();
    const img = this.add.image(GAME_W / 2, GAME_H / 2, 'intro_' + (i + 1)).setDisplaySize(GAME_W, GAME_H).setAlpha(0).setDepth(i);
    this.tweens.add({ targets: img, alpha: 1, duration: 700 });
    // léger zoom, comme une caméra qui avance
    this.tweens.add({ targets: img, scaleX: img.scaleX * 1.07, scaleY: img.scaleY * 1.07, duration: 9000, ease: 'Sine.Out' });
    if (i === 2) this.tweens.add({ targets: img, angle: { from: -1.5, to: 1.5 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.images.push(img);
    if (this.images.length > 2) this.images.shift().destroy();

    const text = this.texts[i];
    if (this.box) this.box.destroy();
    this.box = null;
    this.caption.setText(text);
    if (text) {
      this.box = caption(this, this.caption, GAME_H - 44).setDepth(10).setAlpha(0);
      this.caption.setAlpha(0);
      this.tweens.add({ targets: [this.caption, this.box], alpha: 1, duration: 500, delay: 300 });
    }
    // les six petites billes : passées, en cours, à venir
    this.dots.forEach((dot, k) => dot.setTexture(k === i ? 'pate_point_or' : k < i ? 'pate_point_eau' : 'pate_point_encre').setScale(k === i ? 0.95 : 0.62));
    if (i === this.texts.length - 1) this.showTitle();
    else this.timer = this.time.delayedCall(Math.max(6000, text.length * 75), () => this.next());
  }

  // Dernière image : le titre et l'appel à jouer se posent en bas, sur les nuages,
  // pour laisser voir les visages des héros et de Plume.
  showTitle() {
    this.hint.forEach(o => o.setVisible(false));
    const [a, b] = State.d.names;
    const t = this.add.image(600, 920, 'logo').setDepth(12).setScale(0.62), s1 = t.scale;
    t.setScale(s1 * 0.6).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: s1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: 930, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });
    const cx = 1580, W = 600;
    const head = this.add.text(cx, 0, `À vous de jouer,\n${a} et ${b} !`, { ...TXT.label(42, UI.gold), wordWrap: { width: W - 80 }, lineSpacing: 2 }).setOrigin(0.5).setDepth(12);
    const sub = this.add.text(cx, 0, 'Rapportez les 10 cristaux\nde gravité !', { ...TXT.label(34, UI.white), lineSpacing: 2 }).setOrigin(0.5).setDepth(12);
    const h = Math.ceil(head.height + sub.height) + 220, y0 = GAME_H - 20 - h;
    head.y = y0 + 46 + head.height / 2;
    sub.y = head.y + head.height / 2 + 14 + sub.height / 2;
    const box = panel(this, cx, y0 + h / 2, W, h, 'cartouche_or').setDepth(11);
    const go = button(this, cx, y0 + h - 86, 'C\'est parti ! (Entrée)', () => this.finish(), { size: 36, w: 480 }).setDepth(12);
    const parts = [box, head, sub, go];
    parts.forEach(o => o.setAlpha(0));
    this.tweens.add({ targets: parts, alpha: 1, delay: 800, duration: 600 });
    this.tweens.add({ targets: go, scale: 1.05, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 1400 });
  }

  finish() {
    if (this.done) return;
    this.done = true;
    State.d.introSeen = true;
    State.save();
    this.cameras.main.fadeOut(500);
    this.time.delayedCall(520, () => { this.scene.start('Map'); });
  }
}
