import { COSTS } from '../../config.js';
import { sfx } from '../../sfx.js';
import { addIcon } from '../../icons.js';
import { UI, TINT } from '../../ui/theme.js';
import { glowKey } from '../../ui/lights.js';
import { floatText, playFx } from '../effects.js';
import { oneWay } from '../Terrain.js';
import { BuildSite } from './BuildSite.js';
import { CarryLog } from './CarryLog.js';

const HULL_DECK = 72;   // le pont, où l'on marche, à 72 px du haut de l'image de la coque : le bord avant cache les pieds
const SAIL_UP = 196;    // le milieu de la voile, au-dessus du pont

// Bateau volant : coque en bois (planche par planche), puis le mât porté à deux.
// Une fois construit, il part quand les deux héros sont à bord et revient les chercher s'ils sont restés à quai.
export class BoatSite extends BuildSite {
  constructor(scene, bo) {
    super(scene, { signX: bo.signX, y: bo.y, icon: 'boat', ...COSTS.boat, extra: [{ ic: 'sail', need: 1, scale: 0.34 }], doneText: 'Bateau volant construit !', xp: 10 });
    const w = bo.w, cx = bo.x0 + w / 2;
    this.bo = bo; this.w = w; this.mastIn = false;
    this.xs = [cx, bo.x1 + w / 2];
    this.hull = scene.physics.add.image(cx, 0, 'coque').setDepth(8.2);
    const { width, height } = this.hull, b = this.hull.body;
    this.hull.y = bo.y - HULL_DECK + height / 2;
    // le bord avant passe devant les héros : ils sont dans le bateau
    this.front = scene.physics.add.image(cx, this.hull.y, 'coque_avant').setDepth(20.5);
    this.front.body.setAllowGravity(false);
    b.setAllowGravity(false).setImmovable(true);
    b.setSize(w - 90, 30).setOffset((width - w + 90) / 2, HULL_DECK);
    oneWay(b);
    b.enable = false;
    this.hull.custom = true;
    this.rollUp(this.hull, this.front);
    scene.terrain.movers.push(this.hull);
    // le bastingage : deux murs invisibles qui suivent la coque (le côté du quai reste ouvert, voir rails)
    this.walls = [-1, 1].map(side => {
      const z = scene.add.zone(cx + side * (w / 2 - 17), bo.y - 165, 24, 330);
      scene.physics.add.existing(z);
      z.body.setAllowGravity(false).setImmovable(true);
      z.body.enable = false;
      z.custom = true;
      scene.terrain.movers.push(z);
      return z;
    });
    this.ghost(scene.add.image(cx, this.hull.y, 'coque').setDepth(8.1));
    const addMast = (depth) => scene.add.image(cx + 10, bo.y + 4, 'tronc').setOrigin(0.03, 0.5).setAngle(-90).setDepth(depth);
    this.mastGhost = this.ghost(addMast(8.3));
    this.mast = addMast(8.5).setVisible(false);
    this.ghost(scene.add.image(cx + 10, bo.y - SAIL_UP, 'voile').setDepth(8.4));
    this.sail = scene.add.image(cx + 10, bo.y - SAIL_UP, 'voile').setDepth(8.6).setVisible(false);
    this.prop = scene.add.image(cx - w / 2 + 10, bo.y + 10, 'helice').setDepth(9.1).setVisible(false);
    this.lamp = addIcon(scene, cx + w / 2 - 2, bo.y - 26, 'lantern').setScale(0.4).setDepth(20.6).setVisible(false);
    this.glow = scene.add.image(cx, bo.y + 120, glowKey(scene)).setTint(TINT.cyan).setBlendMode(Phaser.BlendModes.ADD).setScale(1.5, 0.35).setAlpha(0).setDepth(7);
    this.log = new CarryLog(scene, bo.mast.x, bo.mast.y, () => this.onMast(), (x) => Math.abs(x - (bo.signX + 150)) < 230);
    this.state = 'build'; this.dock = 0; this.target = 0; this.armed = true;
    this.aboardSince = 0; this.emptySince = 0; this.lastHint = -99999;
    this.refreshTag();
  }

  extraTag(i) { this.tag.set(i, this.mastIn ? 1 : 0); }
  extraOk() { return this.mastIn; }
  spot(i) { return { x: this.bo.x0 + (i + 0.5) * this.w / this.need, y: this.bo.y + 46 }; }
  center() { return { x: this.xs[0], y: this.bo.y - 60 }; }
  zone() {
    const x0 = this.bo.signX - 80, x1 = this.bo.x0 + this.w * 0.75;
    return new Phaser.Geom.Rectangle(x0, this.bo.y - 190, x1 - x0, 320);
  }
  piece() {
    this.unroll(this.got / this.need);
    // la coque terminée porte déjà les héros : on peut monter dessus pour dresser le mât
    if (this.gotWood >= this.needWood) this.hull.body.enable = true;
  }
  waiting() {
    const sc = this.scene, now = sc.time.now;
    if (now - this.lastWarn < 7000) return;
    this.lastWarn = now;
    this.tag.shake();
    sc.say('La coque est prête ! Il manque le mât : c\'est le grand tronc. Mettez-vous tous les deux à côté de lui pour le porter jusqu\'ici.');
  }
  onMast() {
    const sc = this.scene, s = this.log.sprite;
    this.mastIn = true;
    this.refreshTag();
    // le tronc se dresse à sa place
    sc.tweens.add({ targets: s, x: this.mast.x, y: this.bo.y - 160, rotation: -Math.PI / 2, duration: 420, ease: 'Back.Out', onComplete: () => {
      s.destroy();
      this.mast.setVisible(true);
      this.dropGhost(this.mastGhost);
      playFx(sc, 'puff', this.mast.x, this.bo.y - 20, 0.7);
      sfx.build();
      if (this.got >= this.need) this.finish();
      else sc.say('Le mât est en place ! Finissez la coque : frappez le chantier avec la hache.');
    } });
  }
  built() {
    const sc = this.scene;
    this.showWhole();
    this.hull.body.enable = true;
    this.sail.setVisible(true).setScale(1, 0.1);
    sc.tweens.add({ targets: this.sail, scaleY: 1, duration: 600, ease: 'Back.Out' });
    this.prop.setVisible(true); this.lamp.setVisible(true);
    sc.tweens.add({ targets: this.glow, alpha: 0.32, duration: 600 });
    this.state = 'docked';
    sfx.horn();
    sc.say('Un bateau volant ! Montez à bord tous les deux : il part quand tout le monde est là.');
  }

  aboard(p) {
    const b = this.hull.body, on = (q) => Math.abs(q.body.bottom - b.top) < 16;
    if (p.flying || Math.abs(p.x - this.hull.x) > this.w / 2 - 30) return false;
    // debout sur le pont, ou sur la tête de l'autre héros qui y est
    return on(p) || (!!p.friendBelow && on(p.friendBelow));
  }

  // Le bastingage : on ne tombe pas du bateau. Seul le côté collé au quai reste ouvert.
  // Les murs arrêtent les héros, même sur un ordinateur lent ; un héros surpris dans un mur
  // qui se ferme (le bateau part) est ramené sur le pont.
  rails(players) {
    const h = this.hull, b = h.body;
    const half = this.w / 2 - 58;
    const openL = this.state !== 'sailing' && this.dock === 0, openR = this.state === 'docked' && this.dock === 1;
    this.walls.forEach((z, i) => { z.body.enable = b.enable && !(i ? openR : openL); });
    if (!b.enable) return;
    for (const p of players) {
      const feet = p.body.bottom;
      if (p.flying || feet > b.top + 20 || feet < b.top - 330 || Math.abs(p.x - h.x) > half + 90) continue;
      const over = !openR && p.x > h.x + half ? p.x - (h.x + half) : !openL && p.x < h.x - half ? p.x - (h.x - half) : 0;
      if (!over) continue;
      p.body.x -= over;
      if (Math.sign(p.body.velocity.x) === Math.sign(over)) p.body.velocity.x = 0;
    }
  }

  update(time, delta, players) {
    this.rails(players);
    if (!this.done) { this.log.update(time, players); return; }
    const aboard = players.filter(p => this.aboard(p)).length;
    const mid = (players[0].x + players[1].x) / 2;
    const nearest = Math.abs(mid - this.xs[0]) <= Math.abs(mid - this.xs[1]) ? 0 : 1;   // le quai le plus proche des héros
    const vx = this.state === 'docked' ? this.waitAtDock(time, aboard, nearest) : this.cruise(time, aboard, nearest);
    [this.hull, this.front, ...this.walls].forEach(o => o.body.setVelocity(vx, 0));
    this.dress(time, delta, vx);
  }

  // À quai : il part quand les deux héros sont à bord. S'ils sont tous les deux sur l'autre quai, il va les chercher.
  waitAtDock(time, aboard, nearest) {
    const sc = this.scene, top = this.bo.y - 400;
    if (aboard < 2) this.armed = true;
    if (aboard === 2 && this.armed) {
      if (!this.aboardSince) this.aboardSince = time;
      if (time - this.aboardSince > 700) {
        this.leaveFor(1 - this.dock, time);
        sfx.horn();
        floatText(sc, this.hull.x, top, 'En route !', UI.gold, 44);
      }
    } else {
      this.aboardSince = 0;
      if (aboard === 1 && time - this.lastHint > 6000) { this.lastHint = time; floatText(sc, this.hull.x, top, 'Il part quand vous êtes deux à bord', UI.white, 30); }
    }
    if (this.waitedFor(time, aboard === 0 && nearest !== this.dock)) this.leaveFor(nearest, time);
    return 0;
  }

  // En route vers l'autre quai (demi-tour vers les héros s'il n'y a plus personne à bord). Renvoie sa vitesse.
  cruise(time, aboard, nearest) {
    if (this.waitedFor(time, aboard === 0)) { this.target = nearest; this.emptySince = 0; }
    const h = this.hull, dx = this.xs[this.target] - h.x;
    if (Math.abs(dx) >= 5) {
      const start = Math.min(1, (time - this.startedAt) / 900);
      return Math.sign(dx) * Math.min(300, Math.abs(dx) * 2.4 + 40) * Math.max(0.2, start);
    }
    [h, this.front].forEach(o => o.body.reset(this.xs[this.target], h.y));
    this.walls.forEach((z, i) => z.body.reset(h.x + (i ? 1 : -1) * (this.w / 2 - 17), z.y));
    this.state = 'docked'; this.dock = this.target; this.armed = false; this.aboardSince = 0;
    return 0;
  }

  leaveFor(dock, time) { this.target = dock; this.state = 'sailing'; this.startedAt = time; this.emptySince = 0; }

  // « alone » est-il vrai depuis plus d'une seconde et demie ?
  waitedFor(time, alone) {
    if (!alone) { this.emptySince = 0; return false; }
    if (!this.emptySince) this.emptySince = time;
    return time - this.emptySince > 1500;
  }

  // Le mât, la voile, l'hélice, la lanterne et la lueur suivent la coque.
  dress(time, delta, vx) {
    const x = this.hull.x, y = this.bo.y;
    this.mast.setPosition(x + 10, y + 4);
    this.sail.setPosition(x + 10, y - SAIL_UP).setAngle(-vx / 300 * 4 + Math.sin(time / 700) * 1.2);
    this.prop.setPosition(x - this.w / 2 + 10, y + 10);
    this.prop.angle += (vx ? 26 : 3) * delta / 16.7;
    this.lamp.setPosition(x + this.w / 2 - 2, y - 26).setAngle(Math.sin(time / 500) * 6 - vx / 300 * 8);
    this.glow.setPosition(x, y + 120).setAlpha(0.26 + Math.sin(time / 300) * 0.07 + (vx ? 0.12 : 0));
  }
}
