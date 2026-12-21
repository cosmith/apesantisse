// La partie en cours : prénoms, or commun, expérience, cristaux, pouvoirs, équipement de chacun.
// Sauvegardée automatiquement dans le navigateur (localStorage).
import { item } from './items.js';
import { byId } from './universes.js';
import { TUNING as T } from './config.js';

const KEY = 'apesantisse-partie';

const freshPlayer = (name) => ({ name, melee: 'hache', ranged: null, armor: null, helmet: null, outfit: null, owned: ['hache'], potions: 0 });

export const State = {
  d: null,

  newGame(n1, n2) {
    this.d = { v: 1, names: [n1, n2], gold: 0, wood: 0, nails: 0, xp: 0, level: 1, done: [], powers: [], tools: [],
      players: [freshPlayer(n1), freshPlayer(n2)], introSeen: false, kills: 0 };
    this.save();
  },
  load() {
    try { this.d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { this.d = null; }
    // parties commencées avant l'atelier d'outils : on ajoute ce qui manque
    if (this.d) { this.d.tools = this.d.tools || []; this.d.nails = this.d.nails || 0; this.d.wood = this.d.wood || 0; }
    return !!this.d;
  },
  hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* stockage refusé */ } },
  rename(n1, n2) { this.d.names = [n1, n2]; this.d.players[0].name = n1; this.d.players[1].name = n2; this.save(); },

  // ----- progression
  xpNeeded(level = this.d.level) { return 60 + (level - 1) * 45; },
  // Ajoute de l'expérience. Renvoie le nombre de niveaux gagnés.
  addXp(n) {
    const d = this.d; let up = 0;
    d.xp += n;
    while (d.xp >= this.xpNeeded()) { d.xp -= this.xpNeeded(); d.level++; up++; }
    return up;
  },
  has(power) { return this.d.powers.includes(power); },
  // outil fabriqué à l'atelier (marteau, scie, sac à clous) : il sert aux deux joueurs
  tool(id) { return (this.d.tools || []).includes(id); },
  // Univers fini : on garde le cristal et le pouvoir.
  finish(uid) {
    const d = this.d;
    if (!d.done.includes(uid)) d.done.push(uid);
    const p = byId(uid).power;
    if (p && !d.powers.includes(p.id)) d.powers.push(p.id);
    this.save();
  },
  get finalNext() { return this.d.done.length >= 9; },

  // ----- caractéristiques d'un joueur (0 ou 1)
  maxHp(i) {
    const p = this.d.players[i];
    return T.maxHp + (this.d.level - 1) * 5 + (p.helmet ? item(p.helmet).hp : 0);
  },
  meleeDamage(i) {
    return item(this.d.players[i].melee).dmg + (this.has('hacheFeu') ? 5 : 0) + (this.has('force') ? 4 : 0);
  },
  reach(i) { return item(this.d.players[i].melee).reach || T.axeReach; },
  ranged(i) { const r = this.d.players[i].ranged; return r ? item(r) : null; },
  armor(i) {
    const p = this.d.players[i];
    return (p.armor ? item(p.armor).armor : 0) + (this.has('peau') ? 0.15 : 0);
  },
  speed(i) {
    const p = this.d.players[i];
    return T.runSpeed * (1 + (this.has('vitesse') ? 0.15 : 0) + (p.outfit ? (item(p.outfit).speed || 0) : 0));
  },
};
