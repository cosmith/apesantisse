import { GAME_H, TUNING as T, CONTROLS, SHOOT_CODES, HEROES } from '../config.js';
import { sfx } from '../sfx.js';
import { music } from '../music.js';
import { State } from '../state.js';
import { byId } from '../universes.js';
import { loadUniverseArt, universeArt, makeCreatureAnims } from '../art.js';
import { SKY1 } from '../levels/sky1.js';
import { generateLevel } from '../levels/generator.js';
import { Player } from '../entities/Player.js';
import { Monster, goldFor } from '../entities/Monster.js';
import { Backdrop } from '../systems/Backdrop.js';
import { Terrain } from '../systems/Terrain.js';
import { Loot } from '../systems/Loot.js';
import { Tree, Lever, Stall, Crate, Chest, CrystalSwitch } from '../systems/Interactables.js';
import { BridgeSite } from '../systems/sites/BridgeSite.js';
import { BoatSite } from '../systems/sites/BoatSite.js';
import { SpringSite, FireSite } from '../systems/sites/SmallSites.js';
import { Combat } from '../systems/Combat.js';
import { BossFight } from '../systems/BossFight.js';
import { Teamwork } from '../systems/Teamwork.js';
import { Dialog } from '../systems/Dialog.js';
import { Hud } from '../systems/Hud.js';
import { floatText, playFx } from '../systems/effects.js';
import { openMarket } from '../ui/market.js';
import { openPause } from '../ui/pause.js';
import { showVictory } from '../ui/victory.js';
import { UI } from '../ui/theme.js';
import { loadingBar } from '../ui/widgets.js';
import { watchImages, askIfMissing } from '../ui/missing.js';

// Scène d'un niveau : elle met tout en place, fait avancer chaque partie du jeu à chaque image,
// et décide de ce qui arrive (monstre vaincu, héros à 0 PV, vol, cristal, pause…).
// U : l'univers (universes.js). L : le plan du niveau (dossier levels). A : ses images (universeArt).
export class LevelScene extends Phaser.Scene {
  constructor() { super('Level'); }

  init(data) {
    this.U = byId(data.uid);
    const done = State.d.done.filter(id => id !== this.U.id).length;
    this.difficulty = done;
    this.L = this.U.id === 'ciel' ? SKY1 : generateLevel(this.U, done, done % 3 === 2);
  }

  preload() {
    watchImages(this);
    loadUniverseArt(this, this.U);
    if (this.load.list.size) loadingBar(this, this.U.name);
  }

  // or, bois et clous : communs aux deux joueurs et gardés dans la partie
  get gold() { return State.d.gold; }
  set gold(v) { State.d.gold = v; }
  get wood() { return State.d.wood; }
  set wood(v) { State.d.wood = v; }
  get nails() { return State.d.nails; }
  set nails(v) { State.d.nails = v; }

  create() {
    if (askIfMissing(this)) { this.paused = true; return; }
    const L = this.L, U = this.U;
    this.A = universeArt(this, U);
    makeCreatureAnims(this, U.id);

    // la scène est réutilisée d'un monde à l'autre : on remet tout à zéro
    this.kills = 0;
    this.earned = 0;             // pièces ramassées dans ce niveau
    this.startTime = this.time.now;
    this.finished = false;       // le cristal est pris
    this.victoryShown = false;
    this.paused = false;
    this.time.paused = false;    // reste coupé si on a quitté le niveau d'avant depuis la pause : plus rien de prévu n'arriverait, même pas la victoire
    this.closePause = null;
    this.lastRegen = 0;
    this.talksDone = new Set();
    this.flyDuration = T.flyDuration * (State.has('volLong') ? 1.6 : 1);
    this.magnetRadius = State.has('aimant') ? 420 : 170;

    this.physics.world.setBounds(0, 0, L.width, GAME_H);
    this.physics.world.setBoundsCollision(true, true, false, false);
    this.cameras.main.setBounds(0, 0, L.width, GAME_H);

    // l'ordre compte : à profondeur égale, ce qui est créé en dernier est dessiné devant
    this.backdrop = new Backdrop(this, this.A.bg);
    this.terrain = new Terrain(this, L);
    this.loot = new Loot(this);
    this.interactables = [];     // tout ce qui réagit à un coup de hache
    this.sites = [];             // chantiers (passerelle, bateau, tremplin, feu de camp)
    this.placeInteractables();
    this.terrain.addDecor();
    this.players = HEROES.map((h, i) => new Player(this, L.spawn[i].x, L.spawn[i].y, {
      index: i, name: State.d.names[i], color: h, texture: 'hero_' + h.id, keys: CONTROLS[i], shoot: SHOOT_CODES[i],
    }));
    this.monsters = [];
    this.walkers = [];           // ceux des monstres qui marchent
    L.monsters.forEach(m => this.addMonster(m));
    this.fight = new BossFight(this, L.arena);
    this.boss = this.fight.boss;
    this.interactables.push(...this.fight.switches);
    this.placeLoot();
    this.combat = new Combat(this);
    this.teamwork = new Teamwork(this);
    this.setupColliders();
    this.dialog = new Dialog(this);
    this.hud = new Hud(this, this.players);

    this.camTarget = this.add.zone(this.players[0].x, GAME_H / 2, 2, 2);
    this.cameras.main.startFollow(this.camTarget, true, 0.09, 0.09);
    this.cameras.main.fadeIn(500);

    const kb = this.input.keyboard;
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-SPACE', () => { if (this.paused) this.quitToMap(); });
    kb.on('keydown', (e) => {
      this.players.forEach((p, i) => { if (SHOOT_CODES[i].includes(e.code)) p.shootQueued = true; });
    });
    kb.addCapture(['SPACE', 'TAB']);

    music.play(U.id);
    music.preload(['boss_' + U.id, 'victoire']);
    this.dangerUntil = 0;
    this.events.once('shutdown', () => music.stop());
    if (location.hash.includes('debug')) this.physics.world.createDebugGraphic();
  }

  // --------------------------------------------------------- mise en place
  placeInteractables() {
    const L = this.L, terrain = this.terrain, add = (o) => { this.interactables.push(o); return o; };
    const addSite = (site) => this.sites.push(add(site));
    for (const t of L.trees) add(new Tree(this, t.x, t.y));
    for (const br of L.bridges) {
      // le chemin est en morceaux invisibles, ouverts un par un sous l'image de la passerelle
      const n = Math.round(br.w / 100), w = br.w / n;
      const planks = Array.from({ length: n }, (_, i) => terrain.addPlatform({ t: 'invisible', x: br.x + i * w, y: br.y, w: Math.ceil(w) }, true));
      addSite(new BridgeSite(this, br, planks, this.A.passerelle));
    }
    for (const bo of L.boats) addSite(new BoatSite(this, bo));
    for (const sp of L.springs) addSite(new SpringSite(this, sp));
    for (const f of L.fires) addSite(new FireSite(this, f));
    for (const c of L.crates) add(new Crate(this, c.x, c.y));
    for (const c of L.chests) add(new Chest(this, c.x, c.y, c.coins));
    // courte échelle : le levier en haut de la falaise fait apparaître des marches
    for (const lv of L.levers) {
      const stairs = lv.stairs.map(s => terrain.addPlatform(s, true));
      add(new Lever(this, lv.x, lv.y, () => {
        stairs.forEach((pf, i) => terrain.reveal(pf, i * 250));
        this.say('Des marches ! Maintenant tout le monde peut monter. Bien joué l\'équipe !');
      }));
    }
    // deux cristaux à frapper ensemble : un pont de nuages apparaît
    this.duos = [];
    for (const d of L.duos || []) {
      const steps = d.steps.map(s => terrain.addPlatform(s, true));
      const pair = d.switches.map(s => add(new CrystalSwitch(this, s.x, s.y, () => this.onDuo(pair, steps), T.duoWindowMs)));
      this.duos.push(...pair);
    }
    for (const sh of L.shops) add(new Stall(this, sh.x, sh.y, () => this.openShop()));
  }

  // Un des deux cristaux d'un pont vient d'être frappé.
  onDuo(pair, steps) {
    if (!pair.every(s => s.lit)) { floatText(this, pair.find(s => s.lit).x, pair[0].y - 220, "L'autre cristal, vite !", UI.magic); return; }
    pair.forEach(s => { s.active = false; s.reset(); playFx(this, 'magic', s.x, s.y - 100, 0.9); });
    steps.forEach((pf, i) => this.terrain.reveal(pf, i * 180));
    sfx.done();
    floatText(this, (pair[0].x + pair[1].x) / 2, pair[0].y - 260, 'Ensemble !', UI.gold, 48);
    this.gainXp(5, pair[1].x, pair[1].y - 100);
  }

  addMonster(data) {
    const m = new Monster(this, data);
    this.monsters.push(m);
    if (!m.kind.flying) this.walkers.push(m);
    return m;
  }

  placeLoot() {
    const L = this.L, loot = this.loot;
    for (const [x, y] of L.wood) loot.spawn('wood', x, y);
    for (const c of L.coins) for (let i = 0; i < c.n; i++) loot.spawn('coin', c.x + i * 55, c.y);
    for (const [x, y] of L.lifePotions) loot.spawn('life', x, y);
    for (const f of L.flyPotions) if (!f.back) this.placeFlyPotion(f);
  }
  placeFlyPotion(home) { this.loot.spawn('fly', home.x, home.y, { label: 'Potion de vol', home }); }

  // Phaser garde les listes données ici (joueurs, monstres, rochers…) : on y ajoute et on en retire, sans jamais les remplacer.
  setupColliders() {
    const ph = this.physics, { platforms, solids, movers } = this.terrain;
    // debout sur une planche posée, un rocher qui bouge ou un bateau : ce n'est pas un « dernier endroit sûr »
    const unsafe = (p) => { p.unsafeUntil = this.time.now + 250; };
    ph.add.collider(this.players, platforms, (p, z) => { if (z.isPlank) unsafe(p); });
    ph.add.collider(this.players, solids);
    ph.add.collider(this.players, movers, (p) => { unsafe(p); p.moverUntil = this.time.now + 50; });
    ph.add.collider(this.walkers, platforms);
    ph.add.collider(this.walkers, solids);
    ph.add.overlap(this.players, this.monsters, (p, m) => { if (m.active) p.hurt(m.damage, m.x); });
    ph.add.overlap(this.players, this.boss, (p, b) => { if (b.state === 'shield') p.hurt(5, b.x); });
  }

  // --------------------------------------------------------- évènements
  onMonsterKilled(m, silent) {
    this.kills++;
    State.d.kills = (State.d.kills || 0) + 1;
    Phaser.Utils.Array.Remove(this.monsters, m);
    Phaser.Utils.Array.Remove(this.walkers, m);
    if (silent) return;
    sfx.pop();
    playFx(this, 'puff', m.x, m.y, 0.8);
    this.loot.spawnBurst('coin', m.x, m.y, goldFor(m.maxHp), 80);
    this.gainXp(m.maxHp, m.x, m.y);
  }

  gainXp(n, x, y) {
    const up = State.addXp(n);
    floatText(this, x, y - 110, `+${n} XP`, UI.xp, 24);
    if (!up) return;
    sfx.win();
    this.players.forEach(p => { p.refreshStats(); p.hp = p.maxHp; playFx(this, 'sparkle', p.x, p.y, 0.9); });
    floatText(this, (this.players[0].x + this.players[1].x) / 2, 300, `Niveau ${State.d.level} ! +5 PV pour chacun`, UI.xp, 48);
  }

  // Un héros à 0 PV : des potions de vie apparaissent autour de lui.
  onPlayerKo(p) {
    floatText(this, p.x, p.y - 140, 'Aïe ! Vite, les potions !');
    this.loot.items.forEach(s => { if (s.opts.owner === p) s.destroy(); });   // celles d'avant : il en vient toujours cinq neuves
    p.koPotionsLeft = T.koPotions;
    for (let i = 0; i < T.koPotions; i++) {
      const a = Math.PI + (i / (T.koPotions - 1)) * Math.PI;
      this.loot.spawn('life', p.x + Math.cos(a) * 150, p.y - 20 + Math.sin(a) * 110, { from: { x: p.x, y: p.y }, delay: T.stunMs, owner: p });
    }
  }

  // Potion de vol : elle fait voler toute l'équipe. home : sa place dans le niveau, où elle revient plus tard.
  startFlight(x, y, home) {
    const until = this.time.now + this.flyDuration;
    this.players.forEach(p => { p.flyUntil = until; playFx(this, 'magic', p.x, p.y, 0.8); });
    sfx.potion();
    floatText(this, x, y - 60, 'On vole !', UI.magic);
    if (!home) return;
    this.time.delayedCall(this.flyDuration + 500, () => {
      if (!this.loot.items.some(s => s.kind === 'fly' && s.opts.home === home)) this.placeFlyPotion(home);
    });
  }

  onCrystal() {
    this.finished = true;
    State.finish(this.U.id);
    music.fanfare('victoire').then(ok => { if (!ok) sfx.win(); });
    this.time.delayedCall(800, () => { this.victoryShown = true; showVictory(this); });
  }

  // --------------------------------------------------------- pause
  freeze() { this.frozenAt = this.time.now; this.paused = true; this.physics.pause(); this.tweens.pauseAll(); this.time.paused = true; music.muffle(true); }
  unfreeze() {
    // l'horloge a continué : on rend le temps de vol, d'étourdissement du boss… mangé par la pause
    const ms = this.time.now - this.frozenAt;
    this.players.forEach(p => { if (p.flyUntil > this.frozenAt) p.flyUntil += ms; p.forgetKeys(); });
    this.boss.postpone(ms);
    [...this.fight.switches, ...this.duos].forEach(s => { s.litUntil += ms; });
    this.physics.resume(); this.tweens.resumeAll(); this.time.paused = false; this.paused = false;
    music.muffle(false);
  }

  togglePause() {
    const kb = this.input.keyboard;
    if (this.victoryShown || kb.enabled === false) return;
    if (this.paused) { this.unfreeze(); this.closePause(); return; }
    this.freeze();
    this.closePause = openPause(this, { onResume: () => this.togglePause(), onQuit: () => this.quitToMap() });
  }

  quitToMap() {
    State.save();
    this.scene.start('Map');
  }

  // Marchand ambulant : le jeu s'arrête pendant les achats.
  openShop() {
    if (this.paused) return;
    const kb = this.input.keyboard;
    this.freeze();
    kb.enabled = false;
    openMarket({ title: 'Le marchand ambulant', onClose: () => {
      kb.enabled = true;
      kb.resetKeys();
      this.players.forEach(p => p.refreshStats());
      this.unfreeze();
    } });
  }

  // Plume parle. {p1} et {p2} deviennent les prénoms.
  say(text, ms) {
    const [a, b] = this.players.map(p => p.playerName);
    this.dialog.say(text.replaceAll('{p1}', a).replaceAll('{p2}', b), ms);
  }

  // --------------------------------------------------------- boucle
  update(time, delta) {
    if (this.paused) return;
    const [p1, p2] = this.players;

    this.terrain.update(time);
    this.players.forEach(p => p.update(time));
    this.sites.forEach(s => s.update(time, delta, this.players));
    [...this.monsters].forEach(m => {
      m.update(time);
      if (m.active && m.y > T.fallY + 200) m.die(true);
    });
    this.duos.forEach(s => s.update(time));
    this.fight.update(time);
    this.loot.update(time, this.players);
    this.combat.update(time, delta / 1000);
    this.teamwork.update(time);
    this.dialog.update(time);

    // pouvoir « Bulle de soin » : les PV remontent tout seuls
    if (State.has('regen') && time - this.lastRegen > 3000) {
      this.lastRegen = time;
      this.players.forEach(p => { if (p.hp > 0) p.heal(1); });
    }

    // caméra au milieu des deux joueurs
    this.camTarget.setPosition((p1.x + p2.x) / 2, GAME_H / 2);
    this.backdrop.update(this.cameras.main.scrollX);

    // dialogues déclenchés par la position
    const front = Math.max(p1.x, p2.x);
    for (const t of this.L.talks) {
      if (!this.talksDone.has(t) && front >= t.x) { this.talksDone.add(t); this.say(t.text); }
    }

    this.fight.startIfReady(time);
    this.hud.update(time);
    this.updateMusic(time);
  }

  // La musique s'anime quand un monstre est tout près (et encore un peu après), et quand le boss n'a plus son bouclier.
  updateMusic(time) {
    if (this.fight.started && this.boss.state !== 'dead') {
      music.setDanger(this.boss.vulnerable ? 1 : this.boss.rounds === 1 ? 0.6 : 0);
      return;
    }
    const near = this.monsters.some(m => m.active && this.players.some(p => Math.abs(p.x - m.x) < 620 && Math.abs(p.y - m.y) < 420));
    if (near) this.dangerUntil = time + 2500;
    music.setDanger(!this.finished && time < this.dangerUntil ? 1 : 0);
  }
}
