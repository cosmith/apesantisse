import { GAME_W } from '../config.js';
import { addIcon } from '../icons.js';
import { cap } from '../ui/typo.js';
import { State } from '../state.js';
import { UI, TXT } from '../ui/theme.js';
import { clayImage } from '../ui/clay.js';
import { Bar, plate, fit } from '../ui/widgets.js';

const PLATE_X = 266, RING_X = 92, TOP_Y = 92;   // plaque d'un joueur et son portrait, comptés depuis le bord de l'écran
const HP_W = 270, HP_H = 28;

// Affichage fixe à l'écran : PV des deux joueurs, or, bois, clous, cristaux, niveau, potion de vol, vie du boss.
// Les plaques (hud_…) sont modélisées avec le creux de leur barre : les barres se posent exactement dedans.
export class Hud {
  constructor(scene, players) {
    this.scene = scene;
    this.players = players;
    const fix = (o) => o.setScrollFactor(0).setDepth(150);
    const text = (x, y, value, style) => fix(scene.add.text(x, y, value, style)).setOrigin(0, 0.5);
    const bar = (x, y, w, h, o) => new Bar(scene, x, y, w, h, o).each(i => fix(i).setDepth(151));

    this.panels = players.map((p, i) => {
      const left = i === 0, at = (x) => (left ? x : GAME_W - x);   // le joueur 2 est en miroir, à droite
      const side = left ? 0 : 1, id = p.color.id;
      fix(clayImage(scene, at(PLATE_X), TOP_Y, 'hud_' + id));
      const portrait = fix(scene.add.image(at(RING_X), TOP_Y, 'portraits', 0).setScale(0.5));   // le bas du buste épouse l'anneau, la tête dépasse un peu en haut
      portrait.base = id === 'fille' ? 4 : 0;   // ligne du haut : garçon, ligne du bas : fille
      fit(text(at(180), 56, p.playerName, TXT.label(32, UI[id])).setOrigin(side, 0.5), 184);
      const hp = text(at(472), 58, '', TXT.label(22)).setOrigin(1 - side, 0.5);
      fix(addIcon(scene, at(186), 104, 'heart').setScale(0.3)).setDepth(152);
      const life = bar(left ? 208 : GAME_W - 208 - HP_W, TOP_Y + 12 - HP_H / 2, HP_W, HP_H, { paste: 'pv_vert', dir: left ? 1 : -1 });
      // réserve de potions et arme à distance, sous la plaque
      const pillX = at(212);
      fix(plate(scene, pillX, 186, 190, 54, id));
      const potIcon = fix(addIcon(scene, pillX - 60, 184, 'life').setScale(0.26));
      const pot = text(pillX - 32, 186, '', TXT.label(24));
      if (p.rangedWeapon) fix(addIcon(scene, pillX + 58, 184, p.rangedWeapon.icon).setScale(0.3));
      return { p, hp, life, portrait, pot, potIcon };
    });

    // au centre : or, bois, clous, cristaux, et l'expérience de l'équipe
    const cx = GAME_W / 2;
    fix(clayImage(scene, cx, 74, 'hud_centre'));
    const count = (icon, x, size, color) => { fix(addIcon(scene, x, 54, icon).setScale(size)); return text(x + 30, 54, '0', TXT.label(34, color)); };
    this.gold = count('coin', cx - 326, 0.36, UI.gold);
    this.wood = count('wood', cx - 160, 0.4, UI.wood);
    this.nails = count('nail', cx - 14, 0.4, UI.nail);
    this.crystal = count('crystal', cx + 150, 0.36, UI.cyan);
    this.levelText = text(cx - 338, 104, '', TXT.label(20)).setDepth(152);
    this.xp = bar(cx - 250, 98, 590, 14, { paste: 'xp_or' });

    this.flyText = fix(scene.add.text(cx, 166, 'Potion de vol', TXT.label(24, UI.cyan)).setOrigin(0.5)).setDepth(152);
    this.fly = bar(cx - 190, 190, 380, 18, { paste: 'boudin_eau', trough: true });
    // le boss : son nom et sa vie
    this.bossPanel = fix(clayImage(scene, cx, 236, 'hud_boss'));
    this.bossText = fix(scene.add.text(cx, 214, '', TXT.label(26)).setOrigin(0.5)).setDepth(152);
    this.bossLife = bar(cx - 360, 240, 720, 26, { paste: 'vie_ambre' });
  }

  // Petit sursaut du compteur quand on ramasse quelque chose.
  bump(kind) {
    const t = this[kind];
    if (!t || this.scene.tweens.isTweening(t)) return;
    this.scene.tweens.add({ targets: t, scale: { from: 1.3, to: 1 }, duration: 180, ease: 'Quad.Out' });
  }

  update(time) {
    const sc = this.scene, d = State.d, blink = (ms) => Math.floor(time / ms) % 2 === 1;
    for (const pn of this.panels) {
      const p = pn.p, r = p.hp / p.maxHp, low = r <= 0.3;
      pn.life.setPaste(low ? 'pv_rouge' : 'pv_vert').set(r).each(o => o.setAlpha(low && blink(220) ? 0.6 : 1));
      pn.hp.setText(`${p.hp} / ${p.maxHp}`);
      pn.pot.setText(`x ${p.potions}`);
      pn.potIcon.setAlpha(p.potions ? 1 : 0.35); pn.pot.setAlpha(p.potions ? 1 : 0.35);
      // 0 content, 1 surpris (vient d'être touché), 2 en colère (frappe), 3 triste (peu de PV)
      let e = 0;
      if (time < p.invulnUntil) e = 1;
      else if (low) e = 3;
      else if (time - p.lastSwing < 400) e = 2;
      pn.portrait.setFrame(pn.portrait.base + e);
    }
    this.gold.setText(String(sc.gold));
    this.wood.setText(String(sc.wood));
    this.nails.setText(String(sc.nails));
    // (le cristal du niveau est déjà compté dans la partie dès qu'on le ramasse)
    this.crystal.setText(`${d.done.length} / 10`);
    this.levelText.setText(`Niv. ${d.level}`);
    this.xp.set(d.xp / State.xpNeeded());

    const flyLeft = Math.max(...this.players.map(p => p.flyUntil - time)), flying = flyLeft > 0;
    this.flyText.setVisible(flying);
    this.fly.parts[0].setVisible(flying);
    this.fly.setPaste(flyLeft < 2500 && blink(150) ? 'boudin_rouge' : 'boudin_eau').set(Math.max(0, flyLeft) / sc.flyDuration, flying);

    const boss = sc.boss, showBoss = sc.fight.started && boss.state !== 'dead';
    this.bossText.setVisible(showBoss); this.bossPanel.setVisible(showBoss);
    this.bossLife.set(boss ? boss.hp / boss.maxHp : 0, showBoss);
    if (!showBoss) return;
    // collée sous le bandeau du haut (plus bas seulement si la jauge de vol est affichée) : elle ne cache pas le boss
    const y = flying ? 262 : 184, name = cap(boss.bossName);
    this.bossPanel.y = y; this.bossText.y = y - 21;
    this.bossLife.setPaste(boss.vulnerable ? 'vie_rose' : 'vie_ambre').moveTo(GAME_W / 2 - 360, y + 4);
    this.bossText.setText(boss.vulnerable ? `${name} : bouclier cassé, frappez !` : name);
    this.bossText.setColor(boss.vulnerable ? UI.pink : UI.white);
  }
}
