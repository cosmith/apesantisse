import { GAME_H } from '../config.js';
import { sfx } from '../sfx.js';
import { music } from '../music.js';
import { Boss } from '../entities/Boss.js';
import { goldFor } from '../entities/Monster.js';
import { UI, TINT } from '../ui/theme.js';
import { cap } from '../ui/typo.js';
import { CrystalSwitch } from './Interactables.js';
import { ATTACKS } from './bossAttacks.js';
import { floatText, burst } from './effects.js';

// Le combat de la fin du niveau : l'arène se ferme derrière les deux héros, ils frappent les deux cristaux ensemble
// pour casser le bouclier, puis le boss. Vaincu, il lâche le cristal de gravité.
export class BossFight {
  constructor(scene, arena) {
    this.scene = scene; this.arena = arena;
    this.started = false;
    this.boss = new Boss(scene, scene.U, scene.A.boss, arena);
    this.switches = arena.switches.map(s => new CrystalSwitch(scene, s.x, s.y, () => this.onSwitch()));
    // murs invisibles, fermés quand le combat commence
    this.walls = [arena.x0 - 20, arena.x1 + 20].map(x => {
      const z = scene.add.zone(x, GAME_H / 2, 40, GAME_H * 2);
      scene.terrain.solids.add(z);
      z.body.enable = false;
      return z;
    });
  }

  update(time) {
    this.boss.update(time);
    this.switches.forEach(s => s.update(time));
  }

  // Le combat commence quand les deux joueurs sont dans l'arène.
  startIfReady(time) {
    const sc = this.scene, A = this.arena;
    if (this.started || !sc.players.every(p => p.x > A.lockX)) return;
    this.started = true;
    this.walls.forEach(z => { z.body.enable = true; });
    sc.cameras.main.setBounds(A.x0 - 40, 0, A.x1 - A.x0 + 80, GAME_H);
    this.boss.wake(time);
    music.play({ ...sc.U.music, tempo: sc.U.music.tempo + 30 });
    sc.say(this.boss.final
      ? 'Gravélius : « Vous ne me prendrez jamais le dernier cristal ! » Chacun va vers un cristal, et frappez-les en même temps !'
      : `${cap(this.boss.bossName)} se réveille ! Chacun va vers un cristal, et frappez-les en même temps !`, 4500);
  }

  // Un des deux cristaux vient d'être frappé.
  onSwitch() {
    const sc = this.scene, boss = this.boss, lit = this.switches.filter(s => s.lit);
    if (lit.length === this.switches.length && boss.breakShield(sc.time.now)) {
      this.switches.forEach(s => s.reset());
      sc.say(`Le bouclier est cassé ! Vite, frappez ${boss.bossName} !`, 3500);
    } else if (boss.state === 'shield' && lit.length) {
      floatText(sc, lit[0].x, lit[0].y - 170, "L'autre cristal, vite !", UI.magic);
    }
  }

  // ----- appelés par le boss
  onShieldBack() {
    this.scene.say('Le bouclier est revenu ! Frappez encore les deux cristaux ensemble.', 3200);
  }

  attack(kind) { ATTACKS[kind](this.scene, this.boss); }

  // Appelle deux monstres du monde (ceux qui marchent, de préférence), sauf s'il y en a déjà trois.
  summon() {
    const sc = this.scene, A = this.arena, all = sc.U.monsters;
    if (sc.monsters.length >= 3) return;
    const walkers = all.filter(m => !m.flying);
    [A.x0 + 450, A.x1 - 450].forEach(x => {
      const kind = Phaser.Utils.Array.GetRandom(walkers.length ? walkers : all);
      const m = sc.addMonster({ type: `${sc.U.id}:${kind.row}`, x, y: A.floorY - (kind.flying ? 260 : 80), range: 220 });
      burst(sc, m.x, m.y, 0xd7ccff, 10);
    });
    sc.say(`${cap(this.boss.bossName)} appelle ses monstres !`, 2500);
  }

  onDefeated() {
    const sc = this.scene, boss = this.boss;
    sfx.win();
    sc.cameras.main.shake(500, 0.01);
    burst(sc, boss.x, boss.y, TINT.xp, 40);
    sc.loot.spawnBurst('coin', boss.x, boss.y, goldFor(boss.maxHp), 220);
    sc.gainXp(boss.maxHp, boss.x, boss.y);
    sc.tweens.add({ targets: boss.shield, alpha: 0, duration: 400 });
    sc.time.delayedCall(1600, () => sc.tweens.add({ targets: boss, alpha: 0, scale: 0.3, duration: 900, onComplete: () => boss.setVisible(false) }));
    boss.body.enable = false;
    [...sc.monsters].forEach(m => m.die(true));
    const c = sc.loot.spawn('crystal', boss.x, boss.y, { delay: 1200 });
    sc.tweens.add({ targets: c, y: this.arena.floorY - 110, duration: 1200, ease: 'Sine.Out', onComplete: () => { c.baseY = c.y; } });
    sc.say(`Vous avez battu ${boss.bossName} ! Attrapez le cristal de gravité !`, 5000);
  }
}
