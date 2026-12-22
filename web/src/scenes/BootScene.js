import { GAME_W, GAME_H } from '../config.js';
import { loadCommonArt, makeCommonAnims } from '../art.js';
import { makePlaceholders } from '../placeholders.js';
import { State } from '../state.js';
import { TINT, TXT } from '../ui/theme.js';
import { drawBar } from '../ui/widgets.js';
import { nightBackdrop } from '../ui/backdrops.js';

// Chargement des images communes, puis l'intro (première fois) ou la carte des mondes.
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    nightBackdrop(this, GAME_W, GAME_H);
    const bar = this.add.graphics();
    const txt = this.add.text(GAME_W / 2, GAME_H / 2 - 70, 'Chargement…', TXT.title(56)).setOrigin(0.5);
    this.load.on('progress', (v) => { bar.clear(); drawBar(bar, GAME_W / 2 - 400, GAME_H / 2, 800, 34, v, TINT.cyan); });
    this.load.once('complete', () => txt.setText('C\'est parti !'));
    loadCommonArt(this);
  }

  create() {
    makeCommonAnims(this);
    makePlaceholders(this);
    this.scene.start(State.d.introSeen ? 'Map' : 'Intro');
  }
}
