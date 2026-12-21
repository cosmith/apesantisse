import { GAME_W, GAME_H, FONT } from '../config.js';
import { loadCommonArt, makeCommonAnims } from '../art.js';
import { State } from '../state.js';
import { TXT, drawBar, nightBackdrop } from '../ui/theme.js';

// Chargement des images communes, puis l'intro (première fois) ou la carte des mondes.
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    nightBackdrop(this, GAME_W, GAME_H);
    const bar = this.add.graphics();
    const txt = this.add.text(GAME_W / 2, GAME_H / 2 - 70, 'Chargement…', TXT.title(56)).setOrigin(0.5);
    this.load.on('progress', (v) => { bar.clear(); drawBar(bar, GAME_W / 2 - 400, GAME_H / 2, 800, 34, v, 0x62f3e4); });
    this.load.once('complete', () => txt.setText('C\'est parti !'));
    loadCommonArt(this);
    this.load.image('carte_mondes', 'assets/intro/intro_4.webp');
    this.load.image('cadre', 'assets/ui/cadre_panneau.webp');
    this.load.image('logo', 'assets/ui/titre_logo.webp');
    this.load.image('fond_carte', 'assets/ui/fond_carte.webp');
    this.load.image('carte_monde', 'assets/ui/carte_monde.webp');
    // carte en morceaux : fond, une image par île, passerelle, voile de nuages, drapeau
    for (const n of ['carte_fond', 'passerelle', 'nuages_voile', 'drapeau_cristal', 'ile_village', 'ile_marche', 'ile_atelier',
      'ile_ciel', 'ile_volcans', 'ile_espace', 'ile_glace', 'ile_sous_terre', 'ile_mer', 'ile_jungle', 'ile_chateau', 'ile_bonbons', 'ile_ville']) {
      this.load.image(n, `assets/ui/carte/${n}.webp`);
    }
    // les héros sur leur petit nuage, pour la carte du monde : 4 x 2 cases de 432 x 384
    for (const id of ['garcon', 'fille']) this.load.spritesheet('carte_hero_' + id, `assets/ui/carte/heros_carte_${id}.webp`, { frameWidth: 432, frameHeight: 384 });
    this.load.spritesheet('medaillons', 'assets/ui/medaillons_mondes.webp', { frameWidth: 320, frameHeight: 320 });
    this.load.spritesheet('plume_ui', 'assets/ui/plume.webp', { frameWidth: 256, frameHeight: 256 });
    this.load.spritesheet('marchand', 'assets/ui/marchand.webp', { frameWidth: 320, frameHeight: 320 });
    for (const u of ['ciel', 'volcans', 'espace', 'sous_terre', 'mer', 'glace', 'jungle', 'chateau', 'bonbons', 'ville']) this.load.image('vignette_' + u, `assets/ui/vignette_${u}.webp`);
  }

  create() {
    makeCommonAnims(this);
    const start = this.registry.get('startScene');
    if (start) return this.scene.start(start);
    this.scene.start(State.d.introSeen ? 'Map' : 'Intro');
  }
}
