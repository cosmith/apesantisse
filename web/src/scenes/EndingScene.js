import { GAME_W, GAME_H } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { addIcon } from '../icons.js';
import { UNIVERSES } from '../universes.js';
import { UI, TXT } from '../ui/theme.js';
import { button, caption, plate } from '../ui/widgets.js';
import { watchImages, askIfMissing } from '../ui/missing.js';

// La fin de l'histoire : les 10 cristaux rendent la pesanteur au monde.
export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  preload() {
    watchImages(this);
    if (!this.textures.exists('intro_1')) this.load.image('intro_1', 'assets/intro/intro_1.webp');
  }

  create() {
    if (askIfMissing(this)) return;
    const d = State.d, [a, b] = d.names;
    const lines = [
      'Les 10 cristaux de gravité se mettent à briller tous ensemble…',
      'La pesanteur revient ! Les maisons, les arbres et même la vache redescendent tout doucement.',
      'Gravélius, tout penaud, promet de ne plus jamais voler la pesanteur. Il deviendra même jardinier !',
      `Merci ${a} et ${b} ! Vous êtes les héros des 10 mondes.`,
    ];
    this.add.image(GAME_W / 2, GAME_H / 2, 'intro_1').setDisplaySize(GAME_W, GAME_H).setAlpha(0.95);
    // les cristaux tournent en cercle dans le ciel, puis descendent se rejoindre entre les deux héros
    const crystals = UNIVERSES.map(u => addIcon(this, GAME_W / 2, 160, ['i2', u.crystal]).setScale(0.8));
    this.tweens.addCounter({ from: 0, to: 1, duration: 8000, onUpdate: (c) => {
      const v = c.getValue(), r = 440 * (1 - v * 0.85), y = 150 + 180 * v * v;
      crystals.forEach((s, i) => { const ang = i / 10 * Math.PI * 2 + v * 8; s.setPosition(GAME_W / 2 + Math.cos(ang) * r, y + Math.sin(ang) * r * 0.22); });
    }, onComplete: () => {
      crystals.forEach(s => s.destroy());
      const big = addIcon(this, GAME_W / 2, 330, 'allCrystals').setScale(0.3);
      this.tweens.add({ targets: big, scale: 2, duration: 900, ease: 'Back.Out' });
      this.cameras.main.flash(500, 255, 240, 200);
    } });
    let box = null;
    const txt = this.add.text(GAME_W / 2, GAME_H - 150, '', { ...TXT.label(44, UI.white), wordWrap: { width: GAME_W - 340 } }).setOrigin(0.5).setDepth(2);
    let i = 0;
    const show = () => {
      if (box) box.destroy();
      txt.setText(lines[i]);
      box = caption(this, txt, GAME_H - 60).setDepth(1);
    };
    show();
    this.time.addEvent({ delay: 4500, repeat: lines.length - 2, callback: () => { i++; show(); } });
    this.time.delayedCall(4500 * lines.length, () => {
      const score = this.add.text(GAME_W / 2, 66, `Monstres vaincus : ${d.kills || 0}   ·   Niveau ${d.level}   ·   ${d.gold} pièces d'or`, TXT.label(32, UI.gold)).setOrigin(0.5).setDepth(2);
      plate(this, GAME_W / 2, 66, Math.ceil(score.width) + 90, 72, 'or').setDepth(1);
      button(this, GAME_W / 2, 158, 'Retour à la carte (Entrée)', () => this.scene.start('Map'), { size: 34 });
      this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Map'));
    });
    music.play({ root: 64, scale: [0, 2, 4, 5, 7, 9, 11], tempo: 100, wave: 'triangle' });
    this.events.once('shutdown', () => music.stop());
  }
}
