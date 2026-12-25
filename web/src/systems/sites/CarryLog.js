import { HEROES } from '../../config.js';
import { sfx } from '../../sfx.js';
import { UI, TINT, TXT } from '../../ui/theme.js';
import { plate } from '../../ui/widgets.js';
import { bead } from '../../ui/decor.js';
import { floatText, playFx } from '../effects.js';

const OFF = 0x5a4a8c;   // la bille d'un héros qui n'est pas encore là

// Grand tronc : trop lourd pour un seul héros. Quand les deux sont à côté, ils le soulèvent ensemble.
// Dans ce monde tout flotte : si on le lâche, il reste en l'air, et Plume le rapporte s'il est abandonné.
export class CarryLog {
  // inZone(x) : le tronc est-il arrivé ? onDeliver() : appelé une fois quand il l'est.
  constructor(scene, x, y, onDeliver, inZone) {
    this.scene = scene; this.onDeliver = onDeliver; this.inZone = inZone;
    this.home = { x, y: y - 30 };
    this.sprite = scene.add.image(x, this.home.y, 'tronc').setDepth(19);
    this.state = 'idle';
    this.droppedAt = 0; this.lockUntil = 0; this.away = false; this.t0 = Math.random() * 6;
    this.tag = scene.add.container(x, this.home.y - 62).setDepth(19);
    this.tag.add(plate(scene, 0, 0, 236, 54));
    this.tag.add(scene.add.text(0, 0, 'À deux !', TXT.label(24, UI.white)).setOrigin(0.5));
    this.dots = HEROES.map((h, i) => { const d = bead(scene, i ? 88 : -88, 0, OFF).setScale(0.75); this.tag.add(d); d.color = TINT[h.id]; return d; });
  }

  near(p) {
    const s = this.sprite;
    return !p.flying && !p.stunned && p.hp > 0 && Math.abs(p.x - s.x) < 215 && Math.abs(p.y - 20 - s.y) < 190;
  }

  update(time, [a, b]) {
    if (this.state === 'idle') this.rest(time, a, b);
    else if (this.state === 'carried') this.carry(time, a, b);
  }

  // Posé en l'air : il attend les deux héros. Chaque point de sa plaque s'allume quand un héros est prêt.
  rest(time, a, b) {
    const sc = this.scene, s = this.sprite, ready = [this.near(a), this.near(b)];
    this.dots.forEach((d, i) => d.setTint(ready[i] ? d.color : OFF));
    if (!sc.tweens.isTweening(s)) s.y += Math.sin(time / 420 + this.t0) * 0.25;
    this.tag.setPosition(s.x, s.y - 62);
    if (ready[0] && ready[1] && time > this.lockUntil) {
      this.state = 'carried';
      this.tag.setVisible(false);
      sfx.lift();
      floatText(sc, s.x, s.y - 80, 'Ho hisse !', UI.gold, 36);
      if (!this.told) { this.told = true; sc.say('Bravo ! Restez bien côte à côte pour porter le tronc jusqu\'au bateau.', 3800); }
    } else if (this.away && time - this.droppedAt > 7000) {
      // abandonné loin de sa place : Plume le rapporte
      this.away = false;
      playFx(sc, 'puff', s.x, s.y, 0.7);
      sc.tweens.add({ targets: s, x: this.home.x, y: this.home.y, angle: 0, duration: 900, ease: 'Sine.InOut' });
    }
  }

  // Porté : au-dessus des têtes, entre les deux héros, penché si l'un est plus haut que l'autre.
  carry(time, a, b) {
    const s = this.sprite;
    // (la hauteur ne compte que si les deux sont posés : un petit saut ne fait pas lâcher le tronc)
    const apart = Math.abs(a.x - b.x) > 350 || (a.grounded && b.grounded && Math.abs(a.y - b.y) > 250);
    if (apart || a.flying || b.flying || a.stunned || b.stunned) return this.drop(time);
    const [l, r] = a.x <= b.x ? [a, b] : [b, a];
    const tx = (a.x + b.x) / 2, ty = (a.y + b.y) / 2 - 100;
    s.x += (tx - s.x) * 0.4; s.y += (ty - s.y) * 0.4;
    const ang = Phaser.Math.Clamp(Math.atan2(r.y - l.y, Math.max(60, r.x - l.x)), -0.6, 0.6);
    s.rotation += (ang - s.rotation) * 0.3;
    for (const p of [a, b]) { p.speedMul = 0.78; p.carryLogUntil = time + 120; }
    if (!this.inZone(s.x)) return;
    this.state = 'done';
    this.tag.destroy();
    this.onDeliver();
  }

  drop(time) {
    const s = this.sprite;
    this.state = 'idle';
    this.droppedAt = time; this.away = true; this.lockUntil = time + 500;
    this.tag.setVisible(true);
    floatText(this.scene, s.x, s.y - 70, 'Oups ! Restez ensemble', UI.white, 30);
    sfx.nope();
  }
}
