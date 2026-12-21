import { GAME_W } from '../config.js';
import { icon, iconRef } from '../art.js';
import { State } from '../state.js';
import { UI, TXT, panelKey, pillKey, ringKey, drawBar } from '../ui/theme.js';

// Affichage fixe à l'écran : PV des deux joueurs, or, bois, clous, cristaux, niveau, potion de vol, vie du boss.
export class Hud {
  constructor(scene, players) {
    this.scene = scene;
    this.players = players;
    const fix = (o) => o.setScrollFactor(0).setDepth(150);
    this.fix = fix;
    const hasPortraits = scene.textures.exists('portraits');

    // panneaux des joueurs (derrière), dessin des barres (devant)
    this.panels = players.map((p, i) => {
      const left = i === 0, s = left ? 1 : -1;
      const accent = p.color.css;
      const px = left ? 250 : GAME_W - 250;
      fix(scene.add.image(px, 92, panelKey(scene, 440, 132, { accent, radius: 40, crystals: false, alpha: 0.9, top: '#3a2378', bottom: '#1b0e40' })));
      const rx = left ? 92 : GAME_W - 92;
      fix(scene.add.image(rx, 92, ringKey(scene, 132, accent)));
      let portrait = null;
      if (hasPortraits) {
        portrait = fix(scene.add.image(rx, 96, 'portraits', 0).setScale(0.3));
        portrait.base = p.color.id === 'fille' ? 4 : 0;   // ligne du haut : garçon, ligne du bas : fille
      }
      const tx = rx + s * 86;
      const name = fix(scene.add.text(tx, 56, p.playerName, TXT.label(34, accent)).setOrigin(left ? 0 : 1, 0.5));
      const hp = fix(scene.add.text(left ? tx + 290 : tx - 290, 58, '', TXT.label(22)).setOrigin(left ? 1 : 0, 0.5));
      const [ht, hf] = icon(scene, 'heart');
      fix(scene.add.image(tx + s * 10, 104, ht, hf).setScale(0.3).setDepth(152));
      // réserve de potions et arme à distance, sous le panneau
      const [pt, pf] = icon(scene, 'life');
      const pillX = left ? 200 : GAME_W - 200;
      fix(scene.add.image(pillX, 182, pillKey(scene, 190, 52, accent)));
      const potIcon = fix(scene.add.image(pillX - 60, 180, pt, pf).setScale(0.26));
      const pot = fix(scene.add.text(pillX - 32, 182, '', TXT.label(24)).setOrigin(0, 0.5));
      let ranged = null;
      if (p.rangedWeapon) {
        const [rt, rf] = iconRef(scene, p.rangedWeapon.icon);
        ranged = fix(scene.add.image(pillX + 58, 180, rt, rf).setScale(0.3));
      }
      return { p, left, tx, name, hp, portrait, pot, potIcon, ranged };
    });

    // capsule centrale : or, bois, clous, cristaux + niveau
    const cx = GAME_W / 2;
    fix(scene.add.image(cx, 74, panelKey(scene, 800, 112, { accent: UI.gold, radius: 46, crystals: false, alpha: 0.9, top: '#3a2378', bottom: '#1b0e40' })));
    const ic = (n, x, sc) => { const [t, f] = icon(scene, n); return fix(scene.add.image(x, 56, t, f).setScale(sc)); };
    ic('coin', cx - 340, 0.36);
    this.gold = fix(scene.add.text(cx - 310, 56, '0', TXT.label(34, UI.gold)).setOrigin(0, 0.5));
    ic('wood', cx - 168, 0.42);
    this.wood = fix(scene.add.text(cx - 134, 56, '0', TXT.label(34, '#ffcf9a')).setOrigin(0, 0.5));
    ic('nail', cx - 14, 0.4);
    this.nails = fix(scene.add.text(cx + 14, 56, '0', TXT.label(34, '#dfe6ff')).setOrigin(0, 0.5));
    ic('crystal', cx + 150, 0.36);
    this.crystal = fix(scene.add.text(cx + 180, 56, '0 / 10', TXT.label(34, UI.cyan)).setOrigin(0, 0.5));
    this.levelText = fix(scene.add.text(cx - 340, 104, '', TXT.label(20, UI.white)).setOrigin(0, 0.5).setDepth(152));
    this.flyText = fix(scene.add.text(cx, 172, 'Potion de vol', TXT.label(24, UI.cyan)).setOrigin(0.5).setVisible(false).setDepth(152));
    // barre du boss : plaque avec le nom
    this.bossPanel = fix(scene.add.image(cx, 236, panelKey(scene, 820, 92, { accent: UI.pink, radius: 40, crystals: false, alpha: 0.92, top: '#4a1f6e', bottom: '#220d3c' })).setVisible(false));
    this.bossText = fix(scene.add.text(cx, 214, '', TXT.label(28, UI.white)).setOrigin(0.5).setVisible(false).setDepth(152));

    this.g = fix(scene.add.graphics()).setDepth(151);
  }

  // Petit sursaut du compteur quand on ramasse quelque chose.
  bump(kind) {
    const t = this[kind];
    if (!t || this.scene.tweens.isTweening(t)) return;
    this.scene.tweens.add({ targets: t, scale: { from: 1.3, to: 1 }, duration: 180, ease: 'Quad.Out' });
  }

  update(time) {
    const sc = this.scene, g = this.g, d = State.d;
    g.clear();
    for (const pn of this.panels) {
      const p = pn.p, w = 270, h = 28;
      const x = pn.left ? pn.tx + 30 : pn.tx - 30 - w, y = 90;
      const r = p.hp / p.maxHp;
      const low = r <= 0.3;
      drawBar(g, x, y, w, h, r, low ? (Math.floor(time / 220) % 2 ? 0xff6a8a : 0xff9aaa) : 0x6df0a0, { dir: pn.left ? 1 : -1, segments: 5 });
      pn.hp.setText(`${p.hp} / ${p.maxHp}`);
      pn.pot.setText(`x ${p.potions}`);
      pn.potIcon.setAlpha(p.potions ? 1 : 0.35); pn.pot.setAlpha(p.potions ? 1 : 0.35);
      if (pn.portrait) {
        // 0 content, 1 surpris (vient d'être touché), 2 en colère (frappe), 3 triste (peu de PV)
        let e = 0;
        if (time < p.invulnUntil) e = 1;
        else if (low) e = 3;
        else if (time - p.lastSwing < 400) e = 2;
        pn.portrait.setFrame(pn.portrait.base + e);
      }
    }
    this.gold.setText(String(sc.gold));
    this.wood.setText(String(sc.wood));
    this.nails.setText(String(sc.nails));
    // (le cristal du niveau est déjà compté dans la partie dès qu'on le ramasse)
    this.crystal.setText(`${d.done.length} / 10`);

    // niveau d'expérience de l'équipe
    const cx = GAME_W / 2;
    this.levelText.setText(`Niv. ${d.level}`);
    drawBar(g, cx - 250, 98, 590, 14, d.xp / State.xpNeeded(), 0xffd968);

    const flyLeft = Math.max(...this.players.map(p => p.flyUntil - time));
    this.flyText.setVisible(flyLeft > 0);
    if (flyLeft > 0) {
      const fw = 380;
      drawBar(g, cx - fw / 2, 192, fw, 18, flyLeft / sc.flyDuration, flyLeft < 2500 && Math.floor(time / 150) % 2 ? 0xff6a8a : 0x62f3e4);
    }

    const boss = sc.boss;
    const showBoss = !!(boss && sc.arenaLocked && boss.state !== 'dead');
    this.bossText.setVisible(showBoss); this.bossPanel.setVisible(showBoss);
    if (showBoss) {
      // collée sous le bandeau du haut (plus bas seulement si la jauge de vol est affichée) : elle ne cache pas le boss
      const bw = 720, by = flyLeft > 0 ? 250 : 194;
      this.bossPanel.y = by; this.bossText.y = by - 22;
      drawBar(g, cx - bw / 2, by + 4, bw, 26, boss.hp / boss.maxHp, boss.vulnerable ? 0xff9ad8 : 0xffc23f, { segments: 10 });
      const n = boss.bossName.charAt(0).toUpperCase() + boss.bossName.slice(1);
      this.bossText.setText(boss.vulnerable ? `${n} : bouclier cassé, frappez !` : n);
      this.bossText.setColor(boss.vulnerable ? UI.pink : UI.white);
    }
  }
}
