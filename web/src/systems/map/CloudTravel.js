import { HEROES, CONTROLS } from '../../config.js';
import { State } from '../../state.js';
import { CloudRider } from '../../entities/CloudRider.js';
import { nameTag } from '../../ui/widgets.js';
import { WORLD_W, WORLD_H, PLACES, START, px } from '../../worldmap.js';

const SPEED = 520;
const SIDE = 85;                       // écart de chaque héros autour d'un point d'arrivée (les deux nuages tiennent côte à côte)
const MAX_DX = 1500, MAX_DY = 800;     // les deux héros restent assez proches pour être à l'écran ensemble
const TRIP_MAX = 12000;                // un trajet guidé ne dure jamais plus longtemps (ms)
// jusqu'où les nuages peuvent aller sur la carte, et sur quelle distance ils freinent avant le bord
const EDGE = { x0: 150, x1: WORLD_W - 150, y0: 300, y1: WORLD_H - 110, soft: 160 };

const axis = (more, less) => (more.isDown ? 1 : 0) - (less.isDown ? 1 : 0);
// freine quand on s'approche du bord : 1 loin du bord, 0 dessus
const brake = (v, pos, min, max) => v < 0 ? v * Phaser.Math.Clamp((pos - min) / EDGE.soft, 0, 1) : v > 0 ? v * Phaser.Math.Clamp((max - pos) / EDGE.soft, 0, 1) : v;
// contre le mur, on ne pousse plus
const stopped = (v, pos, min, max) => (pos <= min && v < 0) || (pos >= max && v > 0);

// Le voyage des deux héros sur la carte, chacun sur son petit nuage : au clavier, ou guidés par un clic sur un lieu.
// Ce qui se déplace est une zone invisible ; ce qu'on voit, c'est l'enfant sur son nuage (rider).
export class CloudTravel {
  // overLand(x, y) : survole-t-on une île ouverte ?
  constructor(scene, overLand) {
    this.scene = scene; this.overLand = overLand;
    this.goal = null;   // où va le trajet guidé, et depuis combien de temps
    const world = scene.physics.world, cam = scene.cameras.main;
    // les nuages restent entiers à l'écran : le bord de la carte est un vrai mur pour leur zone de 90 x 60
    world.setBounds(EDGE.x0 - 45, EDGE.y0 - 30, EDGE.x1 - EDGE.x0 + 90, EDGE.y1 - EDGE.y0 + 60);
    world.gravity.y = 0;
    // départ au dernier lieu visité, sinon au village
    const last = PLACES.find(p => p.id === State.d.lastPlace), from = px(last || START);
    this.heroes = HEROES.map((h, i) => this.addHero(h, i, from.x + (i ? SIDE : -SIDE), from.y + (last ? 100 : 0)));
    this.eye = scene.add.zone(from.x, from.y, 2, 2);   // la caméra suit ce point, entre les deux héros
    cam.startFollow(this.eye, true, 0.08, 0.08);
    cam.centerOn(from.x, from.y);
  }

  addHero(h, i, x, y) {
    const sc = this.scene, s = sc.add.zone(x, y, 90, 60);
    sc.physics.add.existing(s);
    s.body.setAllowGravity(false).setCollideWorldBounds(true);
    s.heroId = h.id; s.vx = 0; s.vy = 0;
    s.keys = sc.input.keyboard.addKeys(CONTROLS[i]);
    s.rider = new CloudRider(sc, h, x, y, i ? -1 : 1);
    s.nameTag = nameTag(sc, State.d.names[i], h.css).setDepth(13);
    s.tagLift = 0;
    return s;
  }

  // Emmène les deux nuages au point (x, y), l'un à gauche et l'autre à droite.
  goTo(x, y) { this.goal = { x, y, t: 0 }; }

  update(delta, busy) {
    const dt = Math.min(delta || 16, 100), [a, b] = this.heroes;
    let arrived = 0;
    for (const s of this.heroes) {
      const wish = busy ? { x: 0, y: 0, pace: 1 } : this.wish(s, delta);
      if (wish.arrived) arrived++;
      this.steer(s, s === a ? b : a, wish, dt);
      s.rider.update(s.x, s.y, s.vx, s.vy, dt, this.overLand(s.x, s.y + 78));
      s.nameTag.setPosition(s.x, s.y - 146 - s.tagLift);
    }
    if (this.goal) {
      this.goal.t += dt;
      // arrivés : les deux enfants se tournent l'un vers l'autre
      if (arrived === 2) { a.rider.face = 1; b.rider.face = -1; }
      if (arrived === 2 || this.goal.t > TRIP_MAX) this.goal = null;
    }
    // deux prénoms qui se chevauchent : celui du deuxième héros monte d'un cran
    const clash = Math.abs(a.x - b.x) < (a.nameTag.boxW + b.nameTag.boxW) / 2 + 8 && Math.abs(a.y - b.y) < 40;
    b.tagLift = Phaser.Math.Linear(b.tagLift, clash ? 42 : 0, 0.25);
    this.eye.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2);
  }

  // Ce que veut ce héros : une direction (x, y) et une allure de 0 à 1. Une touche annule le trajet guidé.
  wish(s, delta) {
    const x = axis(s.keys.right, s.keys.left), y = axis(s.keys.down, s.keys.up);
    if (x || y) { this.goal = null; return { x, y, pace: 1 }; }
    if (!this.goal) return { x, y, pace: 1 };
    const c = s.body.center;   // la place du nuage après le pas de physique de cette image
    const dx = this.goal.x + (s === this.heroes[0] ? -SIDE : SIDE) - c.x, dy = this.goal.y - c.y, dist = Math.hypot(dx, dy);
    if (dist <= 4) { s.vx = s.vy = 0; return { x: 0, y: 0, pace: 1, arrived: true }; }
    // jamais plus vite que ce qu'il reste à faire pendant cette image : pas de dépassement, même si le jeu rame
    const cap = dist / (Math.max(delta || 16, 1) / 1000 * SPEED) * 0.85;
    return { x: dx / dist, y: dy / dist, pace: Math.min(1, dist / 150 + 0.03, cap), guided: dist < 150 || cap < 1 };
  }

  // Un nuage glisse : il prend et perd sa vitesse en douceur, et freine au bord de la carte.
  steer(s, other, wish, dt) {
    const n = Math.hypot(wish.x, wish.y) || 1, ease = 1 - Math.exp(-dt / 1000 * 8);
    let vx = wish.x / n * SPEED * wish.pace, vy = wish.y / n * SPEED * wish.pace;
    const dx = s.x - other.x, dy = s.y - other.y;
    if (dx * vx > 0 && Math.abs(dx) > MAX_DX) vx = 0;
    if (dy * vy > 0 && Math.abs(dy) > MAX_DY) vy = 0;
    vx = brake(vx, s.x, EDGE.x0, EDGE.x1);
    vy = brake(vy, s.y, EDGE.y0, EDGE.y1);
    // à l'arrivée d'un trajet guidé, la vitesse suit la distance : pas de dépassement
    if (wish.guided) { s.vx = vx; s.vy = vy; } else { s.vx += (vx - s.vx) * ease; s.vy += (vy - s.vy) * ease; }
    if ((Math.abs(vx) < 1 && Math.abs(s.vx) < 3) || stopped(s.vx, s.x, EDGE.x0, EDGE.x1)) s.vx = 0;
    if ((Math.abs(vy) < 1 && Math.abs(s.vy) < 3) || stopped(s.vy, s.y, EDGE.y0, EDGE.y1)) s.vy = 0;
    s.body.setVelocity(s.vx, s.vy);
  }

  // Les deux nuages plongent vers le lieu choisi.
  dive(x, y) {
    this.heroes.forEach((h, i) => { h.vx = h.vy = 0; h.body.setVelocity(0, 0); h.rider.dive(x + (i ? 40 : -40), y + 20); });
    this.scene.tweens.add({ targets: this.heroes.map(h => h.nameTag), alpha: 0, duration: 200 });
  }
}
