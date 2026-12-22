import { TUNING as T } from '../config.js';
import { floatText, playFx } from './effects.js';

// Ce que les deux héros font ensemble : courte échelle, rester à portée l'un de l'autre, et Plume qui rattrape ceux qui tombent.
export class Teamwork {
  constructor(scene) {
    this.scene = scene;
    this.warnedAt = -Infinity;
  }

  update(time) {
    const [p1, p2] = this.scene.players;
    this.standOnFriend(p1, p2);
    this.standOnFriend(p2, p1);
    this.keepTogether(p1, p2);
    if (p1.y > T.fallY) this.rescue(p1, p2, time);
    if (p2.y > T.fallY) this.rescue(p2, p1, time);
  }

  // Courte échelle : un joueur peut se tenir debout sur la tête de l'autre.
  standOnFriend(a, b) {
    const ab = a.body, bb = b.body;
    a.friendBelow = null;
    if (a.flying || b.flying) return;
    const overlapX = Math.min(ab.right, bb.right) - Math.max(ab.left, bb.left);
    if (overlapX > 24 && ab.velocity.y >= 0 && ab.bottom >= bb.top - 6 && ab.bottom <= bb.top + 28) {
      ab.y = bb.top - ab.height;
      ab.velocity.y = 0;
      a.friendBelow = b;
      b.carryingUntil = this.scene.time.now + 120;
    }
  }

  // Les deux joueurs ne peuvent pas trop s'éloigner : le plus en avant est retenu.
  keepTogether(p1, p2) {
    const excess = Math.abs(p2.x - p1.x) - T.leash;
    if (excess <= 0) return;
    const [left, right] = p1.x < p2.x ? [p1.body, p2.body] : [p2.body, p1.body];
    if (right.velocity.x > 0 || !(left.velocity.x < 0)) {
      right.x -= excess; if (right.velocity.x > 0) right.velocity.x = 0;
    } else {
      left.x += excess; left.velocity.x = 0;
    }
    const now = this.scene.time.now;
    if (now - this.warnedAt > 6000) {
      this.warnedAt = now;
      this.scene.say('Restez ensemble ! On ne peut pas trop s\'éloigner l\'un de l\'autre.', 2500);
    }
  }

  // Pas de chute dans le vide : Plume rattrape le héros tombé.
  rescue(p, friend, time) {
    const spot = this.rescueSpot(p, friend, time);
    p.teleport(spot.x, spot.y);
    playFx(this.scene, 'puff', spot.x, spot.y, 0.8);
    floatText(this.scene, spot.x, spot.y - 110, 'Hop ! Plume te rattrape');
  }

  // Où le reposer : à côté de l'autre s'il est sur du solide, sinon au dernier endroit sûr.
  rescueSpot(p, friend, time) {
    if (friend.grounded && !friend.flying && friend.y < T.fallY - 150) return { x: friend.x, y: friend.y - 160 };
    // deux chutes de suite : cet endroit n'est plus sûr, on prend le grand nuage le plus proche
    if (time - (p.lastRescue ?? -99999) < 3000) p.lastSafe = this.scene.terrain.nearestCloud(p.lastSafe.x, this.scene.fight.started);
    p.lastRescue = time;
    return p.lastSafe;
  }
}
