import { SHEETS, TUNING as T, FONT } from '../config.js';
import { sfx } from '../sfx.js';
import { icon } from '../art.js';

// Objets à ramasser : or, bois, potions, cristal.
// Rien ne tombe (pas de pesanteur !) : tout flotte doucement sur place.
const KINDS = {
  coin:   { scale: 0.32, magnet: true },
  wood:   { scale: 0.5,  magnet: true },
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
    const [tex, frame] = icon(this.scene, kind);
    const s = this.scene.add.image(x, y, tex, frame).setScale(k.scale).setDepth(12);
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
      s.label = this.scene.add.text(x, y - 60, opts.label, {
        fontFamily: FONT, fontSize: '24px', fontStyle: 'bold', color: '#ffffff', stroke: '#2a1740', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(12);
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
      if (k.magnet && bd < (this.scene.magnetRadius || 170)) {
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
        sc.gold += 1; sfx.coin(); return true;
      case 'wood':
        sc.wood += 1; sfx.wood(); sc.floatText(s.x, s.y - 30, '+1 bois', '#e2b27a'); return true;
      case 'life': {
        const got = p.heal(T.potionHeal);
        if (got <= 0) return false;  // PV déjà pleins : on laisse la potion
        if (s.opts.owner) s.opts.owner.koPotionsLeft--;
        sfx.potion(); sc.floatText(p.x, p.y - 100, `+${got} PV`, '#7dff9b');
        sc.playFx('sparkle', p.x, p.y, 0.6); if (p.playSpecial) p.playSpecial('drink', 450); return true;
      }
      case 'fly':
        if (p.playSpecial) p.playSpecial('drink', 450);
        sc.startFlight(s.x, s.y, s.opts.home); return true;
      case 'crystal':
        sc.playFx('magic', s.x, s.y, 1.4); sc.onCrystal(); return true;
    }
    return false;
  }
}
