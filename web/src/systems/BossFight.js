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
    this.told = new Set();       // ce que Plume a déjà expliqué dans ce combat
    this.shieldFrom = 0;         // depuis quand le bouclier est là (pour rappeler quoi faire)
    this.aloneFrom = 0;
    this.boss = new Boss(scene, scene.U, arena);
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
    if (this.boss.state === 'shield' && time - this.shieldFrom > 20000) {
      this.shieldFrom = time;
      this.scene.say('Chacun va vers un cristal, et frappez-les en même temps !', 3000);
    }
  }

  // Le combat commence quand les deux joueurs sont dans l'arène.
  startIfReady(time) {
    const sc = this.scene, A = this.arena;
    if (this.started) return;
    const late = sc.players.filter(p => p.x <= A.lockX);
    if (late.length) return this.waitFor(time, late);
    this.started = true;
    this.shieldFrom = time;
    sfx.roar();
    sc.cameras.main.shake(300, 0.004);
    this.walls.forEach(z => { z.body.enable = true; });
    sc.cameras.main.setBounds(A.x0 - 40, 0, A.x1 - A.x0 + 80, GAME_H);
    this.boss.wake(time);
    music.play('boss_' + sc.U.id, { fade: 0.3 });
    sc.say(this.boss.final
      ? 'Gravélius : « Vous ne me prendrez jamais le dernier cristal ! » Chacun va vers un cristal, et frappez-les en même temps !'
      : `${cap(this.boss.bossName)} se réveille ! Chacun va vers un cristal, et frappez-les en même temps !`, 4500);
  }

  // Un héros est déjà devant le boss : Plume dit qui on attend.
  waitFor(time, late) {
    if (late.length > 1) { this.aloneFrom = time; return; }
    if (time - this.aloneFrom < 3000) return;
    this.aloneFrom = time + 5000;
    this.scene.say(`On attend ${late[0].playerName} pour commencer !`, 2500);
  }

  // Plume l'explique la première fois ; ensuite, un petit texte au-dessus du boss suffit.
  tell(id, text, ms, short) {
    if (!this.told.has(id)) { this.told.add(id); this.scene.say(text, ms); }
    else floatText(this.scene, this.boss.x, this.boss.y - 230, short, UI.gold, 44);
  }

  // Un des deux cristaux vient d'être frappé.
  onSwitch() {
    const sc = this.scene, boss = this.boss, lit = this.switches.filter(s => s.lit);
    if (lit.length === this.switches.length && boss.breakShield(sc.time.now)) {
      this.switches.forEach(s => s.reset());
      this.tell('casse', `Le bouclier est cassé ! Vite, frappez ${boss.bossName} !`, 3500, 'Vite, frappez !');
    } else if (boss.state === 'shield' && lit.length) {
      floatText(sc, lit[0].x, lit[0].y - 170, "L'autre cristal, vite !", UI.magic);
    }
  }

  // ----- appelés par le boss
  onShieldBack() {
    this.shieldFrom = this.scene.time.now;
    sfx.shield();
    this.tell('revenu', 'Le bouclier est revenu ! Frappez encore les deux cristaux ensemble.', 3200, this.boss.rounds > 1 ? 'Encore !' : 'Une dernière fois !');
  }

  // On frappe le bouclier : les deux cristaux brillent pour montrer où aller.
  onShieldHit() {
    sfx.clank();
    this.switches.forEach(s => s.hint());
  }

  attack(kind) { sfx.warn(); ATTACKS[kind](this.scene, this.boss); }

  // Appelle deux monstres du monde (ceux qui marchent, de préférence), sauf s'il y en a déjà trois.
  summon() {
    const sc = this.scene, A = this.arena, all = sc.U.monsters;
    if (sc.monsters.length >= 3) return;
    const walkers = all.filter(m => !m.flying);
    sfx.roar();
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
    music.play(sc.U.id, { fade: 1.6 });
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
