import { TUNING as T } from '../config.js';
import { sfx } from '../sfx.js';
import { addIcon } from '../icons.js';
import { UI, TXT } from '../ui/theme.js';
import { floatText, playFx } from './effects.js';

// Objets à ramasser : or, bois, clous, potions, cristal.
// Rien ne tombe (pas de pesanteur !) : tout flotte doucement sur place.
const KINDS = {
  coin:   { scale: 0.32, magnet: true },
  wood:   { scale: 0.5,  magnet: true },
  nail:   { scale: 0.42, magnet: true },
  life:   { scale: 0.5,  magnet: false },
  fly:    { scale: 0.62, magnet: false },
  crystal:{ scale: 0.8,  magnet: false },
};

export class Loot {
  constructor(scene) {
    this.scene = scene;
    this.items = [];
  }

  spawn(kind, x, y, opts = {}) {
    const k = KINDS[kind];
    const s = addIcon(this.scene, x, y, kind).setScale(k.scale).setDepth(12);
    s.kind = kind;
    s.baseY = y;
    s.phase = Math.random() * 6;
    s.readyAt = this.scene.time.now + (opts.delay ?? 0);
    s.opts = opts;
    if (opts.from) {
      // part du monstre et s'envole vers sa place
      s.setPosition(opts.from.x, opts.from.y);
      this.scene.tweens.add({ targets: s, x, y, duration: 380, ease: 'Back.Out' });
    }
    if (opts.label) {
      s.label = this.scene.add.text(x, y - 60, opts.label, TXT.label(24, UI.white)).setOrigin(0.5).setDepth(12);
    }
    this.items.push(s);
    return s;
  }

  spawnBurst(kind, x, y, n, radius = 90) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.55;
      this.spawn(kind, x + Math.cos(a) * radius * (0.7 + Math.random() * 0.5), y + Math.sin(a) * radius * 0.6, { from: { x, y }, delay: 350 });
    }
  }

  update(time, players) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const s = this.items[i];
      if (!s.active) { this.items.splice(i, 1); continue; }
      const k = KINDS[s.kind];
      if (time < s.readyAt) continue;
      // trouver le joueur le plus proche
      let best = null, bd = Infinity;
      for (const p of players) {
        const d = Phaser.Math.Distance.Between(p.x, p.y, s.x, s.y);
        if (d < bd) { bd = d; best = p; }
      }
      if (k.magnet && bd < this.scene.magnetRadius) {
        s.x += (best.x - s.x) * 0.15;
        s.y += (best.y - s.y) * 0.15;
        s.baseY = s.y;
      } else if (!this.scene.tweens.isTweening(s)) {
        s.y = s.baseY + Math.sin(time / 350 + s.phase) * 8;
      }
      if (s.kind === 'coin') s.scaleX = k.scale * Math.abs(Math.cos(time / 250 + s.phase));
      if (s.label) s.label.setPosition(s.x, s.y - 60);
      if (bd < 70 && this.collect(s, best)) {
        if (s.label) s.label.destroy();
        s.destroy();
        this.items.splice(i, 1);
      }
    }
  }

  // Renvoie true si l'objet est ramassé.
  collect(s, p) {
    const sc = this.scene;
    switch (s.kind) {
      case 'coin':
        sc.gold += 1; sc.earned += 1; sfx.coin(); sc.hud.bump('gold'); return true;
      case 'wood':
        sc.wood += 1; sfx.wood(); floatText(sc, s.x, s.y - 30, '+1 bois', UI.wood, 28); sc.hud.bump('wood'); return true;
      case 'nail':
        sc.nails += 1; sfx.nail(); floatText(sc, s.x, s.y - 30, '+1 clou', UI.nail, 28); sc.hud.bump('nails'); return true;
      case 'life': {
        const got = p.heal(T.potionHeal);
        if (got <= 0) return false;  // PV déjà pleins : on laisse la potion
        if (s.opts.owner) s.opts.owner.koPotionsLeft--;
        sfx.potion(); floatText(sc, p.x, p.y - 100, `+${got} PV`, UI.heal);
        playFx(sc, 'sparkle', p.x, p.y, 0.6); p.playSpecial('drink'); return true;
      }
      case 'fly':
        p.playSpecial('drink');
        sc.startFlight(s.x, s.y, s.opts.home); return true;
      case 'crystal':
        playFx(sc, 'magic', s.x, s.y, 1.4); sc.onCrystal(); return true;
    }
  }
}
