import { GAME_W, GAME_H, FONT } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { UI, TXT, pillKey, keyLine, button } from '../ui/theme.js';

// Le petit dessin animé du début : 6 images qui racontent l'histoire.
// Entrée, Espace ou clic : image suivante. Échap : passer l'intro.
export const INTRO = [
  'Avant, dans le pays des Collines Rondes, tout tenait bien par terre.',
  'Mais un soir, Gravélius le Flottant, un magicien très grognon, arriva sur la colline…',
  '« La pesanteur, c\'est nul ! » cria-t-il. Et d\'un coup de bâton, il vola la pesanteur. Tout se mit à flotter !',
  'Puis il cacha les 10 cristaux de gravité dans 10 mondes : le Ciel, les Volcans, l\'Espace, Sous la Terre, la Mer, la Glace, la Jungle, le Château hanté, le Monde des Bonbons… et la Ville.',
  'Plume, le petit nuage, vint chercher deux héros très courageux : {p1} et {p2} !',
  '',
];

export class IntroScene extends Phaser.Scene {
  constructor() { super('Intro'); }

  preload() {
    for (let i = 1; i <= 6; i++) if (!this.textures.exists('intro_' + i)) this.load.image('intro_' + i, `assets/intro/intro_${i}.webp`);
  }

  create() {
    this.index = -1;
    this.done = false;
    this.timer = null;
    this.images = [];
    const [a, b] = State.d.names;
    this.box = this.add.graphics().setDepth(10);
    this.caption = this.add.text(GAME_W / 2, GAME_H - 120, '', {
      ...TXT.label(42, UI.white), wordWrap: { width: GAME_W - 340 }, lineSpacing: 2,
    }).setOrigin(0.5).setDepth(11);
    // en haut à droite : les touches ; en haut à gauche : où on en est dans l'histoire
    const kl = keyLine(this, 0, 0, [['Entrée', 'suite'], ['Échap', 'passer']], { keyScale: 0.62, size: 22, color: UI.white, gap: 26 });
    const hw = Math.ceil((kl.width + 64) / 20) * 20, hx = GAME_W - 40 - hw / 2;
    this.hint = [this.add.image(hx, 56, pillKey(this, hw, 60, UI.cyan)).setDepth(11)];
    kl.objs.forEach(o => { o.x += hx - kl.width / 2; o.y += 52; o.setDepth(12); this.hint.push(o); });
    this.add.image(40 + 130, 56, pillKey(this, 260, 60, UI.lilac)).setDepth(11);
    this.dots = this.add.graphics().setDepth(12);
    this.texts = INTRO.map(t => t.replaceAll('{p1}', a).replaceAll('{p2}', b));
    music.play({ root: 60, scale: [0, 2, 4, 7, 9], tempo: 76, wave: 'sine' });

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
    if (this.timer) this.timer.remove();
    const key = 'intro_' + (i + 1);
    const img = this.textures.exists(key)
      ? this.add.image(GAME_W / 2, GAME_H / 2, key).setDisplaySize(GAME_W, GAME_H)
      : this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, [0x3a6a4a, 0x2a1a5a, 0x6a3aa8, 0x1a1a4a, 0x4a3a8a, 0x8a6ac8][i]);
    img.setAlpha(0).setDepth(i);
    const s = img.scaleX || 1;
    this.tweens.add({ targets: img, alpha: 1, duration: 700 });
    // léger zoom, comme une caméra qui avance
    this.tweens.add({ targets: img, scaleX: s * 1.07, scaleY: (img.scaleY || 1) * 1.07, duration: 9000, ease: 'Sine.Out' });
    if (i === 2) this.tweens.add({ targets: img, angle: { from: -1.5, to: 1.5 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.images.push(img);
    if (this.images.length > 2) this.images.shift().destroy();

    const text = this.texts[i];
    this.box.clear();
    this.caption.setText(text);
    if (text) {
      // la boîte grandit vers le haut : son bas reste à la même place, loin du bord de l'écran
      const h = this.caption.height + 50;
      const y0 = GAME_H - 44 - h;
      this.caption.y = y0 + h / 2;
      this.box.fillStyle(0x140a2a, 0.78).fillRoundedRect(120, y0, GAME_W - 240, h, 40);
      this.box.lineStyle(7, 0x140a2a, 1).strokeRoundedRect(120, y0, GAME_W - 240, h, 40);
      this.box.lineStyle(3, 0x62f3e4, 0.85).strokeRoundedRect(128, y0 + 8, GAME_W - 256, h - 16, 33);
    }
    this.caption.setAlpha(0); this.box.setAlpha(0);
    this.tweens.add({ targets: [this.caption, this.box], alpha: 1, duration: 500, delay: 300 });
    // les six petits points : passés, en cours, à venir
    this.dots.clear();
    for (let k = 0; k < this.texts.length; k++) {
      const x = 40 + 130 + (k - (this.texts.length - 1) / 2) * 36;
      this.dots.fillStyle(0x140a2a, 1).fillCircle(x, 56, k === i ? 13 : 9);
      this.dots.fillStyle(k === i ? 0xffd968 : k < i ? 0x62f3e4 : 0x6a5aa0, 1).fillCircle(x, 56, k === i ? 10 : 6);
    }
    if (i === this.texts.length - 1) this.showTitle();
    else this.timer = this.time.delayedCall(Math.max(6000, text.length * 75), () => this.next());
  }

  // Dernière image : le titre en haut, et à droite (dans les nuages) l'appel à jouer.
  showTitle() {
    this.hint.forEach(o => o.setVisible(false));
    const [a, b] = State.d.names;
    const t = this.textures.exists('logo')
      ? this.add.image(GAME_W / 2, 196, 'logo').setDepth(12).setScale(0.8)
      : this.add.text(GAME_W / 2, 196, 'Apesantisse', TXT.title(150)).setOrigin(0.5).setDepth(12);
    const s1 = t.scale;
    t.setScale(s1 * 0.6).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: s1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: 210, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });
    const cx = 1540, W = 640;
    const head = this.add.text(cx, 0, `À vous de jouer,\n${a} et ${b} !`, { ...TXT.label(42, UI.gold), wordWrap: { width: W - 80 }, lineSpacing: 2 }).setOrigin(0.5).setDepth(12);
    const sub = this.add.text(cx, 0, 'Rapportez les 10 cristaux\nde gravité !', { ...TXT.label(34, UI.white), lineSpacing: 2 }).setOrigin(0.5).setDepth(12);
    const h = Math.ceil(head.height + sub.height) + 204, y0 = 690 - h / 2;
    head.y = y0 + 38 + head.height / 2;
    sub.y = head.y + head.height / 2 + 14 + sub.height / 2;
    const box = this.add.graphics().setDepth(11);
    box.fillStyle(0x140a2a, 0.8).fillRoundedRect(cx - W / 2, y0, W, h, 44);
    box.lineStyle(7, 0x140a2a, 1).strokeRoundedRect(cx - W / 2, y0, W, h, 44);
    box.lineStyle(3, 0xffd968, 0.9).strokeRoundedRect(cx - W / 2 + 8, y0 + 8, W - 16, h - 16, 37);
    const go = button(this, cx, y0 + h - 76, 'C\'est parti ! (Entrée)', () => this.finish(), { size: 36, w: 480 }).setDepth(12);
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
    this.time.delayedCall(520, () => { music.stop(); this.scene.start('Map'); });
  }
}
