import { loadCommonArt, makeCommonAnims } from '../art.js';
import { State } from '../state.js';
import { loadClay } from '../ui/clay.js';
import { loadingBar } from '../ui/widgets.js';
import { watchImages, askIfMissing } from '../ui/missing.js';

// Chargement des images communes, puis l'intro (première fois) ou la carte des mondes.
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  // d'abord les pièces de l'interface : la barre de chargement en est faite
  preload() {
    watchImages(this);
    if (!this.textures.exists('fond_chargement')) this.load.image('fond_chargement', 'assets/ui/fond_chargement.webp');
    loadClay(this);
  }

  create() {
    if (askIfMissing(this)) return;
    loadingBar(this, 'Chargement…');
    loadCommonArt(this);
    this.load.once('complete', () => {
      if (askIfMissing(this)) return;
      makeCommonAnims(this);
      this.scene.start(State.d.introSeen ? 'Map' : 'Intro');
    });
    this.load.start();
  }
}
