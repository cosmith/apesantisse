import { sfx } from '../sfx.js';
import { State } from '../state.js';
import { addIcon } from '../icons.js';
import { clayImage } from '../ui/clay.js';
import { bead } from '../ui/decor.js';
import { playFx } from './effects.js';

const overlap = Phaser.Geom.Intersects.RectangleToRectangle;

// Les coups des héros : la hache de près, et les tirs (arc, baguette, lance-pierre, boomerang).
export class Combat {
  constructor(scene) {
    this.scene = scene;
    this.shots = [];
  }

  // Peut-on toucher le boss ? (ni avant le combat, ni quand il est vaincu)
  get bossAwake() { const { state } = this.scene.boss; return state !== 'dead' && state !== 'sleep'; }

  // Coup de hache : touche monstres, boss, arbres, chantiers, leviers, cristaux… devant le héros.
  strike(p) {
    const sc = this.scene, r = p.reach, both = State.has('tourbillon');
    const zone = both
      ? new Phaser.Geom.Rectangle(p.x - r + 10, p.y - 110, r * 2 - 20, 190)
      : new Phaser.Geom.Rectangle(p.facing > 0 ? p.x - 10 : p.x - r + 10, p.y - 110, r, 190);
    const hit = (obj) => overlap(zone, obj.getBounds());
    // l'éclair part quand la lame passe devant lui (voir l'animation axe), pas pendant qu'il lève la hache
    const side = p.facing;
    sc.time.delayedCall(65, () => { this.slash(p, side); if (both) this.slash(p, -side); });
    for (const m of [...sc.monsters]) {
      if (m.active && hit(m)) { playFx(sc, 'hit', m.x, m.y, 0.6); m.takeHit(p.damage, p.x); sfx.hit(); }
    }
    if (this.bossAwake && hit(sc.boss) && sc.boss.takeHit(p.damage)) {
      sfx.hit(); playFx(sc, 'hit', p.x + p.facing * 90, p.y - 30, 0.8);
    }
    for (const it of sc.interactables) if (it.active && hit(it)) it.onHit(p);
  }

  // Le croissant du coup de hache (juste derrière le héros et sa hache), du côté « side » du héros (1 : droite, -1 : gauche).
  slash(p, side) {
    const sc = this.scene;
    const s = clayImage(sc, p.x + side * 58, p.y - 14, 'coup').setDepth(19.5).setFlipX(side < 0).setScale(0.6, 0.72);
    sc.tweens.add({ targets: s, scaleX: 0.86, scaleY: 0.9, x: s.x + side * 30, alpha: 0, duration: 200, ease: 'Quad.Out', onComplete: () => s.destroy() });
  }

  // Tir avec l'arme à distance w (w.shot : arrow, star, boomerang ou stone).
  shoot(p, w) {
    const sc = this.scene, x = p.x + p.facing * 50, y = p.y - 20, boomerang = w.shot === 'boomerang';
    let s;
    if (w.shot === 'arrow') s = addIcon(sc, x, y, 'arrow').setScale(0.45).setAngle(p.facing > 0 ? 45 : -135);
    else if (w.shot === 'star') s = addIcon(sc, x, y, 'star').setScale(0.35);
    else if (boomerang) s = addIcon(sc, x, y, 'boomerang').setScale(0.4);
    else s = bead(sc, x, y, 0xa09488).setScale(0.8);
    s.setDepth(24);
    Object.assign(s, {
      owner: p, boomerang, dmg: w.dmg, pierce: !!w.pierce, touched: new Set(),
      vx: p.facing * (boomerang ? 900 : 1150), born: sc.time.now, life: boomerang ? 1100 : 700,
    });
    if (w.shot === 'star') sc.tweens.add({ targets: s, angle: 360, duration: 500, repeat: -1 });
    if (boomerang) sc.tweens.add({ targets: s, angle: 360 * p.facing, duration: 300, repeat: -1 });
    this.shots.push(s);
    sfx.swing();
  }

  update(time, dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      if (!this.moveShot(this.shots[i], time, dt)) continue;
      this.shots[i].destroy();
      this.shots.splice(i, 1);
    }
  }

  // Avance un tir et touche ce qu'il rencontre (une seule fois chacun). Renvoie true quand il a fini sa course.
  moveShot(s, time, dt) {
    const sc = this.scene, age = time - s.born;
    // le boomerang ralentit, puis revient vers celui qui l'a lancé
    const vx = s.boomerang ? s.vx * Math.cos(Math.PI * age / s.life) : s.vx;
    s.x += vx * dt;
    if (s.boomerang) s.y += ((s.owner.y - 20) - s.y) * 0.05;
    let gone = age > s.life;
    const b = s.getBounds();
    const touches = (o) => !s.touched.has(o) && overlap(b, o.getBounds());
    for (const m of [...sc.monsters]) {
      if (!m.active || !touches(m)) continue;
      s.touched.add(m);
      playFx(sc, 'hit', m.x, m.y, 0.5);
      m.takeHit(s.dmg, s.x - Math.sign(vx) * 50, 0.6); sfx.hit();
      if (!s.pierce && !s.boomerang) { gone = true; break; }
    }
    if (!gone && this.bossAwake && touches(sc.boss)) {
      s.touched.add(sc.boss);
      if (sc.boss.takeHit(s.dmg)) { sfx.hit(); playFx(sc, 'hit', s.x, s.y, 0.7); }
      if (!s.pierce) gone = true;
    }
    for (const sw of [...sc.fight.switches, ...sc.duos]) {
      if (sw.active && touches(sw)) { s.touched.add(sw); sw.onHit(); gone = gone || !s.pierce; }
    }
    return gone;
  }
}
