// Le dessin du marché et de l'atelier : la page HTML, d'après l'état de la fenêtre (voir market.js) et les objets du rayon.
import { State } from '../state.js';
import { SLOT_NAMES, item } from '../items.js';
import { SHELVES, effect, slotName } from '../shop.js';
import { HEROES, TUNING, COSTS } from '../config.js';
import { ICON_SHEETS, iconRef } from '../icons.js';
import { fr } from './typo.js';
import { COLS, MOODS, ROWS, talkTime, talkerCell } from './talker.js';

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = (s) => esc(fr(s));

function icon(what, size = 64) {
  const [sheet, f] = iconRef(what), { file, rows } = ICON_SHEETS[sheet], cols = 8;
  return `<span class="mk-ico" style="width:${size}px;height:${size}px;background-image:url(${file});background-size:${cols * size}px ${rows * size}px;background-position:-${(f % cols) * size}px -${Math.floor(f / cols) * size}px"></span>`;
}

const LOOK = {
  market: {
    title: 'Le marché', who: 'Le marchand', img: 'assets/ui/marchand.webp', iconSize: 72,
    note: 'L\'or est à vous deux : chacun peut en dépenser la moitié à chaque visite.',
  },
  atelier: {
    title: 'L\'atelier', who: 'Plume', img: 'assets/ui/plume.webp', iconSize: 64,
    note: 'Un outil fabriqué sert à vous deux, dans tous les mondes.',
  },
};

// Rappel de ce qu'on construit dans les mondes, sur les chantiers, à coups de hache.
function plansHtml() {
  const mat = (what, n) => `${icon(what, 30)}${n}`;
  const plan = (ic, name, needs) => `<div class="mk-plan">${icon(ic, 54)}<div><b>${T(name)}</b><span>${needs}</span></div></div>`;
  return `<div class="mk-plans"><h3>${T('À construire dans les mondes, à coups de hache')}</h3><div class="row">
    ${plan('bridge', 'Passerelle', mat('wood', 'par planche'))}
    ${plan('spring', 'Tremplin', mat('wood', COSTS.spring.wood) + ' ' + mat('nail', COSTS.spring.nails))}
    ${plan('boat', 'Bateau volant', mat('wood', COSTS.boat.wood) + ' + le mât')}
    ${plan('campfire', 'Feu de camp', mat('wood', COSTS.fire.wood))}
    ${plan('plank', 'Planche', mat('wood', COSTS.plank.wood) + ' où on veut')}
  </div></div>`;
}

// Un objet du rayon, avec son bouton : acheter, fabriquer, équiper…
function cardHtml(it, v) {
  const d = State.d, { action, ok } = v.offer(it), mine = action === 'worn' || action === 'bag';
  const cost = (n, what, have) => `${icon(what, 34)}<span class="${have < n ? 'lack' : ''}">${n}</span>`;
  const label = {
    craft: () => `Fabriquer ${cost(it.wood, 'wood', d.wood)} ${cost(it.nails, 'nail', d.nails)}`,
    buy: () => `Acheter ${cost(it.price, 'coin', v.budget[v.who])}`,
    wear: () => 'Équiper', worn: () => 'Équipé', bag: () => 'Dans le sac', full: () => `Sac plein (${TUNING.bagPotions})`,
  }[action]();
  return `<div class="mk-card${mine ? ' mine' : ''}"><div class="hd"><span class="ic">${icon(it.icon, LOOK[v.mode].iconSize)}</span><div><div class="n">${T(it.name)}</div><div class="t">${T(slotName(it))}</div></div></div>
      <div class="e">${T(effect(it))}</div><button class="cap mk-btn${mine ? ' plaque' : action === 'wear' ? ' eau' : ''}" data-buy="${it.id}" ${ok ? '' : 'disabled'}>${label}</button></div>`;
}

// Un des deux joueurs : son prénom, ce qu'il peut dépenser, ce qu'il porte.
function playerHtml(p, i, v) {
  const on = i === v.who, budget = v.budget[i];
  const sub = v.mode === 'atelier' ? (on ? 'choisit quoi fabriquer' : 'cliquez pour changer')
    : budget > 0 ? `peut dépenser ${icon('coin', 30)}<b>${budget}</b>` : 'plus rien à dépenser';
  const slot = (s) => `<span class="slot" title="${esc(p[s] ? item(p[s]).name : SLOT_NAMES[s])}">${p[s] ? icon(item(p[s]).icon, 40) : ''}</span>`;
  const potions = p.potions ? `<span class="pot">${icon('life', 40)}x${p.potions}</span>` : '';
  return `
        <button class="mk-p ${HEROES[i].id}${on ? ' on' : ''}" data-who="${i}" aria-pressed="${on}">
          <span class="who"><b class="nm">${esc(p.name)}</b><small>${sub}</small></span>
          <span class="mk-eq">${['melee', 'ranged', 'armor', 'helmet', 'outfit'].map(slot).join('')}${potions}</span></button>`;
}

// Les planches des deux personnages, chargées à l'avance : la fenêtre s'ouvre avec le sien déjà là.
export const preloadTalkers = () => Object.values(LOOK).forEach(({ img }) => { new Image().src = img; });

// Où se trouve, sur sa planche, la case du personnage : t secondes après le début de sa phrase (sans t, il se tait).
const place = (v, t = talkTime(v.say)) => {
  const { row, col } = talkerCell(MOODS[v.mood], t, talkTime(v.say));
  return `${col * 100 / (COLS - 1)}% ${row * 100 / (ROWS - 1)}%`;
};
export function moveTalker(stage, v, t) {
  stage.querySelector('.mk-merchant').style.backgroundPosition = place(v, t);
}

export function marketHtml(v, items) {
  const d = State.d, atelier = v.mode === 'atelier', look = LOOK[v.mode];
  const pill = (k, what, n) => `<span class="cap court plaque or mk-pill${v.bump === k ? ' bump' : ''}">${icon(what, 42)}${n}</span>`;
  const shelves = SHELVES[v.mode].map(c => `<button class="cap court mk-chip ${c.id === v.cat ? 'eau on' : 'plaque'}" data-cat="${c.id}">${T(c.name)}</button>`).join('');
  return `<div class="mk-frame${atelier ? ' at' : ''}">
      <div class="mk-side"><div class="mk-merchant" style="background-image:url(${look.img});background-position:${place(v)}" role="img" aria-label="${look.who}"></div>
        <div class="mk-bubble" aria-live="polite">${T(v.say)}</div><span class="sp"></span>
        <p class="mk-note">${T(look.note)}</p>
        <button class="cap mk-btn mk-done" data-close>Terminé !</button>
        <p class="mk-esc"><kbd>Échap</kbd> pour fermer</p></div>
      <div class="mk-main">
      <div class="mk-top"><h2>${T(v.title || look.title)}</h2><span class="sp"></span>
        <span class="mk-res">${atelier ? '' : pill('gold', 'coin', d.gold)}${pill('wood', 'wood', d.wood)}${pill('nails', 'nail', d.nails)}</span></div>
      <div class="mk-players">${d.players.map((p, i) => playerHtml(p, i, v)).join('')}</div>
      <div class="mk-row">${atelier ? '' : `<span class="mk-find"><input class="mk-search" placeholder="Je cherche…" value="${esc(v.query)}" aria-label="Recherche"></span>`}${shelves}
        ${atelier ? `<p class="mk-hint">${T('Il manque des clous ? Cassez des caisses, ou voyez le marchand.')}</p>` : ''}</div>
      <div class="mk-grid">${items.map(it => cardHtml(it, v)).join('') || `<p class="mk-empty">${T('Rien ici… Essayez un autre mot !')}</p>`}</div>
      ${atelier ? plansHtml() : ''}
      </div></div>`;
}
