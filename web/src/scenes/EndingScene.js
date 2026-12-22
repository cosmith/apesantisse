import { GAME_W, GAME_H } from '../config.js';
import { State } from '../state.js';
import { music } from '../music.js';
import { addIcon } from '../icons.js';
import { UNIVERSES } from '../universes.js';
import { UI, TXT, button } from '../ui/theme.js';

// La fin de l'histoire : les 10 cristaux rendent la pesanteur au monde.
export class EndingScene extends Phaser.Scene {
  constructor() { super('Ending'); }

  create() {
    const d = State.d, [a, b] = d.names;
    const lines = [
      'Les 10 cristaux de gravité se mettent à briller tous ensemble…',
      'La pesanteur revient ! Les maisons, les arbres et même la vache redescendent tout doucement.',
      'Gravélius, tout penaud, promet de ne plus jamais voler la pesanteur. Il deviendra même jardinier !',
      `Merci ${a} et ${b} ! Vous êtes les héros des 10 mondes.`,
    ];
    const bg = this.textures.exists('intro_1') ? this.add.image(GAME_W / 2, GAME_H / 2, 'intro_1').setDisplaySize(GAME_W, GAME_H)
      : this.add.rectangle(GAME_W / 2, GAME_H / 2, GAME_W, GAME_H, 0x3a6a4a);
    bg.setAlpha(0.95);
    // les cristaux tournent en cercle puis se rejoignent
    const crystals = UNIVERSES.map(u => addIcon(this, GAME_W / 2, 300, ['i2', u.crystal]).setScale(0.8));
    this.tweens.addCounter({ from: 0, to: 1, duration: 8000, onUpdate: (c) => {
      const v = c.getValue(), r = 340 * (1 - v * 0.85);
      crystals.forEach((s, i) => { const ang = i / 10 * Math.PI * 2 + v * 8; s.setPosition(GAME_W / 2 + Math.cos(ang) * r, 330 + Math.sin(ang) * r * 0.45); });
    }, onComplete: () => {
      crystals.forEach(s => s.destroy());
      const big = addIcon(this, GAME_W / 2, 330, 'allCrystals').setScale(0.3);
      this.tweens.add({ targets: big, scale: 2, duration: 900, ease: 'Back.Out' });
      this.cameras.main.flash(500, 255, 240, 200);
    } });
    const box = this.add.graphics();
    const txt = this.add.text(GAME_W / 2, GAME_H - 150, '', { ...TXT.label(44, UI.white), wordWrap: { width: GAME_W - 340 } }).setOrigin(0.5).setDepth(2);
    let i = 0;
    const show = () => {
      txt.setText(lines[i]);
      const h = txt.height + 50, y0 = GAME_H - 60 - h;
      txt.y = y0 + h / 2;
      box.clear().fillStyle(0x140a2a, 0.78).fillRoundedRect(120, y0, GAME_W - 240, h, 40);
      box.lineStyle(7, 0x140a2a, 1).strokeRoundedRect(120, y0, GAME_W - 240, h, 40);
      box.lineStyle(3, 0x62f3e4, 0.85).strokeRoundedRect(128, y0 + 8, GAME_W - 256, h - 16, 33);
    };
    show();
    this.time.addEvent({ delay: 4500, repeat: lines.length - 2, callback: () => { i++; show(); } });
    this.time.delayedCall(4500 * lines.length, () => {
      this.add.text(GAME_W / 2, 600, `Monstres vaincus : ${d.kills || 0}   ·   Niveau ${d.level}   ·   ${d.gold} pièces d'or`, TXT.label(36, UI.gold)).setOrigin(0.5);
      button(this, GAME_W / 2, 700, 'Retour à la carte (Entrée)', () => this.scene.start('Map'), { size: 34 });
      this.input.keyboard.once('keydown-ENTER', () => this.scene.start('Map'));
    });
    music.play({ root: 64, scale: [0, 2, 4, 5, 7, 9, 11], tempo: 100, wave: 'triangle' });
    this.events.once('shutdown', () => music.stop());
  }

  preload() { if (!this.textures.exists('intro_1')) this.load.image('intro_1', 'assets/intro/intro_1.webp'); }
}
