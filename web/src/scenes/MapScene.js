import { State } from '../state.js';
import { music } from '../music.js';
import { openMarket, preloadTalkers } from '../ui/market.js';
import { teamBar, helpBar } from '../ui/mapBars.js';
import { gearButton, openSettings } from '../ui/settings.js';
import { Islands } from '../systems/map/Islands.js';
import { CloudTravel } from '../systems/map/CloudTravel.js';
import { EntryPrompt } from '../systems/map/EntryPrompt.js';
import { WORLD_W, WORLD_H } from '../worldmap.js';

// La carte du monde vue du ciel : les deux héros y voyagent, chacun sur son petit nuage,
// jusqu'aux 10 mondes, au marché et à l'atelier. On commence par le Ciel, puis on choisit l'ordre qu'on veut.
// La Ville (où se cache Gravélius) s'ouvre quand les 9 autres cristaux sont trouvés.
export class MapScene extends Phaser.Scene {
  constructor() { super('Map'); }

  // la scène est réutilisée : on remet ses drapeaux à zéro à chaque visite
  // settings : la fonction qui referme les paramètres, quand ils sont ouverts
  init(data) { this.openWithMarket = !!(data && data.market); this.leaving = false; this.marketOpen = false; this.settings = null; this.near = null; }

  get busy() { return !!(this.settings || this.marketOpen || this.leaving); }

  create() {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    this.islands = new Islands(this, (x, y) => { if (!this.busy) this.travel.goTo(x, y); });
    this.spots = this.islands.spots;
    this.travel = new CloudTravel(this, (x, y) => this.islands.overLand(x, y));
    this.heroes = this.travel.heroes;
    this.prompt = new EntryPrompt(this);
    teamBar(this);
    helpBar(this);
    gearButton(this, () => this.openSettings());

    const kb = this.input.keyboard;
    kb.on('keydown', (e) => this.onKey(e.code));
    kb.addCapture(['TAB', 'SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    music.play({ root: 62, scale: [0, 2, 4, 7, 9], tempo: 90, wave: 'triangle' });
    this.events.once('shutdown', () => music.stop());
    cam.fadeIn(400);
    preloadTalkers();
    if (this.openWithMarket) this.time.delayedCall(300, () => this.market('Le marché, entre deux mondes'));
  }

  onKey(k) {
    if (this.marketOpen) return;
    if (this.settings) { if (k === 'Escape') this.closeSettings(); return; }
    if (k === 'Tab' || k === 'Enter' || k === 'NumpadEnter' || k === 'Space') this.enter();
    else if (k === 'KeyB') this.market(undefined, 'market');
    else if (k === 'KeyC') this.market(undefined, 'atelier');
    else if (k === 'Escape') this.openSettings();
  }

  update(time, delta) {
    if (!this.heroes) return;
    this.travel.update(delta, this.busy);
    const near = this.islands.nearest(this.heroes);
    if (near !== this.near) {
      if (this.near) this.islands.light(this.near, false);
      if (near) this.islands.light(near, true);
      this.near = near;
      this.prompt.show(near);
    }
    this.prompt.update();
  }

  // Entre dans le lieu le plus proche : un monde, le marché ou l'atelier.
  enter() {
    const sp = this.near;
    if (!sp || this.busy) return;
    if (!sp.open) { this.cameras.main.shake(150, 0.004); return; }
    State.d.lastPlace = sp.p.id;
    if (sp.p.shop) { this.market(undefined, sp.p.shop.mode); return; }
    State.save();
    this.leaving = true;
    this.travel.dive(sp.x, sp.y);
    this.cameras.main.fadeOut(400);
    this.time.delayedCall(420, () => this.scene.start('Level', { uid: sp.u.id }));
  }

  openSettings() {
    if (this.busy) return;
    this.settings = openSettings(this, {
      onClose: () => this.closeSettings(),
      onStory: () => { this.closeSettings(); this.scene.start('Intro'); },
      onQuit: () => { this.closeSettings(); this.registry.get('onQuit')(); },
    });
  }

  closeSettings() {
    if (!this.settings) return;
    this.settings();
    this.settings = null;
  }

  market(title, mode = 'market') {
    if (this.marketOpen || this.settings) return;
    this.marketOpen = true;
    this.input.keyboard.enabled = false;
    openMarket({ title, mode, onClose: () => {
      this.marketOpen = false;
      this.input.keyboard.enabled = true;
      this.scene.restart({});
    } });
  }
}
