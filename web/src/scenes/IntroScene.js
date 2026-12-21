import { GAME_W, GAME_H, FONT } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { UI, TXT, pillKey } from '../ui/theme.js';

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
    this.add.image(GAME_W - 250, 56, pillKey(this, 440, 60, UI.cyan)).setDepth(11);
    this.hint = this.add.text(GAME_W - 250, 56, 'Entrée : suite · Échap : passer', TXT.label(24, UI.white)).setOrigin(0.5).setDepth(12);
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
      const h = this.caption.height + 50;
      const y0 = GAME_H - 120 - h / 2;
      this.box.fillStyle(0x140a2a, 0.78).fillRoundedRect(120, y0, GAME_W - 240, h, 40);
      this.box.lineStyle(7, 0x140a2a, 1).strokeRoundedRect(120, y0, GAME_W - 240, h, 40);
      this.box.lineStyle(3, 0x62f3e4, 0.85).strokeRoundedRect(128, y0 + 8, GAME_W - 256, h - 16, 33);
    }
    this.caption.setAlpha(0);
    this.tweens.add({ targets: this.caption, alpha: 1, duration: 500, delay: 300 });
    if (i === this.texts.length - 1) this.showTitle();
    else this.timer = this.time.delayedCall(Math.max(6000, text.length * 75), () => this.next());
  }

  showTitle() {
    this.hint.setText('Entrée : commencer l\'aventure');
    const t = this.textures.exists('logo')
      ? this.add.image(GAME_W / 2, 210, 'logo').setDepth(12)
      : this.add.text(GAME_W / 2, 210, 'Apesantisse', TXT.title(170)).setOrigin(0.5).setDepth(12);
    const s1 = t.scale;
    t.setScale(s1 * 0.6).setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, scale: s1, duration: 900, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: 225, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: 900 });
    const sub = this.add.text(GAME_W / 2, 440, 'À vous de jouer : rapportez les 10 cristaux de gravité !', TXT.label(48, UI.white)).setOrigin(0.5).setDepth(12).setAlpha(0);
    this.tweens.add({ targets: sub, alpha: 1, delay: 700, duration: 700 });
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
