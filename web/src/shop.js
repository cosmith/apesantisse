// Les règles du marché et de l'atelier : ce que chacun peut acheter, fabriquer ou mettre, et ce que ça change dans la partie.
import { State } from './state.js';
import { ITEMS, RECIPES, TOOLS, SLOT_NAMES, search } from './items.js';
import { TUNING } from './config.js';

const forSale = ITEMS.filter(it => !it.hidden);
const isCrafted = (it) => it.slot === 'tool' || RECIPES.includes(it);

// Rayons du marché et de l'atelier : id, nom, et ce qu'on y trouve.
const bySlot = (...slots) => forSale.filter(it => slots.includes(it.slot));
export const SHELVES = {
  market: [
    { id: 'all', name: 'Tout', items: forSale }, { id: 'melee', name: 'Armes', items: bySlot('melee') }, { id: 'ranged', name: 'À distance', items: bySlot('ranged') },
    { id: 'armor', name: 'Armures', items: bySlot('armor') }, { id: 'helmet', name: 'Casques', items: bySlot('helmet') }, { id: 'outfit', name: 'Habits', items: bySlot('outfit') },
    { id: 'potion', name: 'Potions, clous', items: bySlot('potion', 'nails') },
  ],
  atelier: [
    { id: 'all', name: 'Tout', items: [...TOOLS, ...RECIPES] }, { id: 'tool', name: 'Outils', items: TOOLS }, { id: 'wood', name: 'Objets en bois', items: RECIPES },
  ],
};
export const find = (query) => search(forSale, query);
export const slotName = (it) => it.slot === 'tool' ? 'Outil d\'équipe' : SLOT_NAMES[it.slot];

// Ce que fait un objet, en une phrase.
export function effect(it) {
  if (it.text) return it.text;
  if (it.dmg) return `Dégâts ${it.dmg}${it.pierce ? ', traverse les monstres' : ''}${it.reach ? ', longue portée' : ''}`;
  if (it.armor) return `Protège de ${Math.round(it.armor * 100)} % des coups`;
  if (it.hp) return `+${it.hp} PV max`;
  if (it.speed) return `Pour être beau, et +${Math.round(it.speed * 100)} % de vitesse`;
  if (it.slot === 'outfit') return 'Pour être beau ou belle !';
  if (it.slot === 'potion') return `Bue toute seule quand il reste peu de PV (+${TUNING.bagPotionHeal} PV). ${TUNING.bagPotions} au plus.`;
  if (it.slot === 'nails') return 'Pour construire dans les niveaux et fabriquer à l\'atelier';
  return '';
}

// Une visite : l'or est commun, mais chacun ne peut en dépenser que la moitié.
export class Visit {
  constructor() {
    const half = Math.floor(State.d.gold / 2);
    this.budget = [half, half];
  }

  // Ce que le joueur i (0 ou 1) peut faire de cet objet, et s'il en a les moyens (ok) :
  // 'craft' fabriquer, 'buy' acheter, 'wear' s'équiper ; sinon 'worn' déjà équipé, 'bag' outil déjà fait, 'full' sac de potions plein.
  offer(it, i) {
    const d = State.d, p = d.players[i];
    if (it.slot === 'tool' && State.tool(it.id)) return { action: 'bag', ok: false };
    if (p.owned.includes(it.id)) return p[it.slot] === it.id ? { action: 'worn', ok: false } : { action: 'wear', ok: true };
    if (isCrafted(it)) return { action: 'craft', ok: d.wood >= it.wood && d.nails >= it.nails };
    if (it.slot === 'potion' && p.potions >= TUNING.bagPotions) return { action: 'full', ok: false };
    return { action: 'buy', ok: this.budget[i] >= it.price };
  }

  // Le joueur i achète, fabrique ou met l'objet. Renvoie ce qui a été fait, ou null si c'est impossible.
  take(it, i) {
    const d = State.d, p = d.players[i], { action, ok } = this.offer(it, i);
    if (!ok) return null;
    if (action === 'craft') { d.wood -= it.wood; d.nails -= it.nails; }
    if (action === 'buy') { this.budget[i] -= it.price; d.gold -= it.price; }
    if (it.slot === 'tool') d.tools.push(it.id);
    else if (it.slot === 'potion') p.potions += 1;
    else if (it.slot === 'nails') d.nails += it.n;
    else {
      if (action !== 'wear') p.owned.push(it.id);
      p[it.slot] = it.id;   // un objet neuf est mis tout de suite
    }
    State.save();
    return action;
  }
}
