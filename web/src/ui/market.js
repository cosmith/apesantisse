// Le marché et l'atelier (fenêtre par-dessus le jeu).
// Marché : l'or est commun, mais chacun ne peut dépenser que la moitié de l'or à chaque visite.
//          Barre de recherche : on tape ce qu'on cherche.
// Atelier : avec du bois et des clous, on fabrique des outils pour l'équipe et des objets en bois.
// La fenêtre est dessinée sur une scène de 1920 x 1080 mise à l'échelle comme le jeu :
// elle a donc exactement la même taille que le reste, sur tous les écrans.
import { State } from '../state.js';
import { ITEMS, RECIPES, TOOLS, SLOT_NAMES, search, item } from '../items.js';
import { HEROES, TUNING, COSTS } from '../config.js';
import { ICON_SHEETS, iconRef } from '../icons.js';
import { sfx } from '../sfx.js';
import { fr } from './typo.js';

const CATS = [
  { id: 'all', name: 'Tout' }, { id: 'melee', name: 'Armes' }, { id: 'ranged', name: 'À distance' },
  { id: 'armor', name: 'Armures' }, { id: 'helmet', name: 'Casques' }, { id: 'outfit', name: 'Habits' },
  { id: 'potion', name: 'Potions, clous' },
];
const ATELIER_CATS = [{ id: 'all', name: 'Tout' }, { id: 'tool', name: 'Outils' }, { id: 'wood', name: 'Objets en bois' }];
// Expressions : bonjour, cherche, content, désolé (marchand) ; Plume a un autre ordre d'images.
const MOODS = { market: [0, 1, 2, 3], atelier: [0, 1, 3, 2] };

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const T = (s) => esc(fr(s));
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;

function iconHtml(what, size = 64) {
  const [sheet, f] = iconRef(what), { file, rows } = ICON_SHEETS[sheet], cols = 8;
  return `<span class="mk-ico" style="width:${size}px;height:${size}px;background-image:url(${file});background-size:${cols * size}px ${rows * size}px;background-position:-${(f % cols) * size}px -${Math.floor(f / cols) * size}px"></span>`;
}

function effect(it) {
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

let styleDone = false;
function addStyle() {
  if (styleDone) return; styleDone = true;
  const css = document.createElement('style');
  css.textContent = `
  #market{position:fixed;inset:0;z-index:20;overflow:hidden;color:#fff;font:500 22px/1.3 "JeuTexte","Trebuchet MS",sans-serif;
    background:radial-gradient(ellipse at 50% 120%,rgba(98,243,228,.35),transparent 60%),radial-gradient(ellipse at 50% -20%,rgba(255,154,216,.25),transparent 55%),rgba(18,9,48,.93);animation:mkin .22s ease-out}
  @keyframes mkin{from{opacity:0}}
  .mk-stage{position:absolute;left:50%;top:50%;width:1920px;height:1080px;display:grid;place-items:center}
  .mk-frame{width:1790px;height:1016px;display:grid;grid-template-columns:330px minmax(0,1fr);gap:28px;
    border:58px solid transparent;border-image:url(assets/ui/cadre_panneau.webp) 78 fill / 58px stretch;filter:drop-shadow(0 0 26px rgba(98,243,228,.45))}
  .mk-side{display:flex;flex-direction:column;align-items:center;gap:14px;min-height:0}
  .mk-merchant{width:296px;height:296px;flex:none;background:no-repeat;background-size:400% 100%;animation:mkbob 2.4s ease-in-out infinite;filter:drop-shadow(0 10px 14px rgba(20,10,42,.55))}
  @keyframes mkbob{50%{transform:translateY(-8px)}}
  .mk-bubble{position:relative;background:#fff;color:#140a2a;border:5px solid #140a2a;border-radius:26px;padding:14px 18px;font-weight:700;font-size:23px;line-height:1.25;width:100%;box-shadow:0 7px 0 #140a2a}
  .mk-bubble:before{content:"";position:absolute;top:-19px;left:50%;margin-left:-15px;border:15px solid transparent;border-bottom-color:#140a2a;border-top:0}
  .mk-bubble:after{content:"";position:absolute;top:-11px;left:50%;margin-left:-10px;border:10px solid transparent;border-bottom-color:#fff;border-top:0}
  .mk-side .sp{flex:1}
  .mk-note{margin:0;font-size:20px;line-height:1.25;color:#cbb8ff;text-align:center;padding:0 6px}
  .mk-plans{flex:none;border-radius:26px;background:rgba(20,10,42,.5);box-shadow:inset 0 0 0 2px rgba(255,217,104,.45);padding:8px 14px 12px}
  .mk-plans h3{margin:0 0 6px;font:700 22px "JeuTitre",sans-serif;color:#ffd968}
  .mk-frame.at .mk-card{padding:11px 13px 13px;gap:7px}
  .mk-frame.at .mk-card .ic{width:76px;height:76px}
  .mk-frame.at .mk-grid{padding-bottom:10px;-webkit-mask-image:none;mask-image:none}
  .mk-frame.at .mk-p{min-height:92px;padding:6px 18px}
  .mk-plans .row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
  .mk-plan{display:flex;align-items:center;gap:10px;background:linear-gradient(#3a2378,#1d1045);border:4px solid #140a2a;border-radius:22px;padding:5px 10px;box-shadow:inset 0 0 0 2px rgba(203,184,255,.3)}
  .mk-plan b{display:block;font-size:21px;line-height:1.1}
  .mk-plan span{display:flex;align-items:center;gap:3px;font-size:19px;color:#e3dcff;white-space:nowrap}
  .mk-esc{margin:0;font-size:19px;font-weight:700;color:#cbb8ff;display:flex;align-items:center;gap:8px}
  .mk-esc kbd{display:inline-block;padding:3px 12px 1px;border-radius:10px;background:#fff;color:#140a2a;font:700 20px/1.3 "JeuTitre",sans-serif;border:3px solid #140a2a;box-shadow:0 4px 0 #9b86e8,0 4px 0 3px #140a2a}
  .mk-main{display:flex;flex-direction:column;gap:14px;min-height:0;min-width:0}
  #market h2{margin:0;font:700 54px "JeuTitre",sans-serif;color:#ffd968;line-height:1;text-shadow:0 4px 0 #140a2a,3px 0 0 #140a2a,-3px 0 0 #140a2a,0 -3px 0 #140a2a,0 0 22px rgba(98,243,228,.7)}
  .mk-top{display:flex;align-items:center;gap:14px;flex:none}
  .mk-top .sp{flex:1}
  .mk-res{display:flex;gap:10px}
  .mk-pill{display:inline-flex;align-items:center;gap:6px;padding:3px 18px 3px 8px;border-radius:999px;background:rgba(20,10,42,.85);border:4px solid #140a2a;box-shadow:inset 0 0 0 2px rgba(255,217,104,.7),0 0 12px rgba(255,217,104,.35);font-weight:800;font-size:27px;color:#ffd968}
  .mk-pill.bump{animation:mkbump .3s}
  @keyframes mkbump{40%{transform:scale(1.18)}}
  .mk-btn{font:700 23px "JeuTitre",sans-serif;padding:6px 20px;border-radius:999px;border:5px solid #140a2a;background:linear-gradient(#fff1a8,#f2ae3a);color:#140a2a;cursor:pointer;min-height:56px;
    box-shadow:0 6px 0 #140a2a,inset 0 4px 0 rgba(255,255,255,.55);transition:transform .1s;display:inline-flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap}
  .mk-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.03)}
  .mk-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #140a2a}
  .mk-btn:disabled{background:linear-gradient(#62549a,#3d3070);color:#cbb8ff;cursor:not-allowed;box-shadow:0 6px 0 #140a2a,inset 0 3px 0 rgba(255,255,255,.12)}
  .mk-btn:disabled .mk-ico{opacity:.75}
  .mk-btn .lack{color:#ff9aaa}
  .mk-btn.eq{background:linear-gradient(#b6fff5,#3fc9c4)}
  .mk-btn.has:disabled{background:rgba(20,10,42,.55);color:#62f3e4;box-shadow:inset 0 0 0 2px rgba(98,243,228,.55);border-color:#140a2a}
  .mk-done{width:100%;font-size:30px;min-height:70px;box-shadow:0 8px 0 #140a2a,inset 0 5px 0 rgba(255,255,255,.55),0 0 26px rgba(255,217,104,.5)}
  .mk-btn:focus-visible,.mk-chip:focus-visible,.mk-p:focus-visible,.mk-search:focus-visible{outline:4px solid #ffd968;outline-offset:3px}
  .mk-players{display:grid;grid-template-columns:1fr 1fr;gap:14px;flex:none}
  .mk-p{display:flex;align-items:center;gap:14px;background:linear-gradient(#3a2378,#1d1045);border:5px solid #140a2a;border-radius:28px;padding:10px 18px;cursor:pointer;text-align:left;color:#fff;font:inherit;
    box-shadow:inset 0 0 0 2px rgba(203,184,255,.35);opacity:.72;transition:opacity .15s,transform .1s;min-height:104px}
  .mk-p:hover{opacity:.9}
  .mk-p.on{opacity:1;box-shadow:inset 0 0 0 3px var(--c),0 0 20px var(--c)}
  .mk-p .who{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
  .mk-p b.nm{font:700 32px "JeuTitre",sans-serif;color:var(--c);line-height:1.05;text-shadow:0 2px 0 #140a2a,2px 0 0 #140a2a,-2px 0 0 #140a2a,0 -2px 0 #140a2a}
  .mk-p small{font-size:20px;color:#e3dcff;display:flex;align-items:center;gap:5px;white-space:nowrap}
  .mk-p small b{color:#ffd968;font-size:24px}
  .mk-eq{display:flex;gap:7px;align-items:center;flex:none}
  .mk-eq .slot{width:54px;height:54px;border-radius:16px;background:rgba(20,10,42,.7);border:3px solid #140a2a;box-shadow:inset 0 0 0 2px rgba(98,243,228,.4);display:grid;place-items:center}
  .mk-eq .pot{display:flex;align-items:center;font-weight:800;font-size:22px;margin-left:2px}
  .mk-row{display:flex;gap:9px;align-items:center;flex:none}
  .mk-search{font:600 23px "JeuTexte",sans-serif;padding:9px 18px 9px 54px;border-radius:999px;border:5px solid #140a2a;width:400px;max-width:none;flex:none;color:#140a2a;height:58px;text-align:left;
    background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='10' cy='10' r='6' fill='none' stroke='%23140a2a' stroke-width='3'/%3E%3Cpath d='M15 15l6 6' stroke='%23140a2a' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 16px 50%/28px;box-shadow:0 0 0 3px rgba(98,243,228,.6)}
  .mk-search::placeholder{color:#6d5fa0;opacity:1}
  .mk-chip{font:700 20px "JeuTitre",sans-serif;padding:4px 16px;border-radius:999px;border:4px solid #140a2a;background:rgba(20,10,42,.8);color:#62f3e4;cursor:pointer;height:52px;white-space:nowrap;box-shadow:inset 0 0 0 2px rgba(98,243,228,.6)}
  .mk-chip:hover{background:rgba(98,243,228,.18)}
  .mk-chip.on{background:linear-gradient(#b6fff5,#3fc9c4);color:#140a2a}
  .mk-hint{margin:0 0 0 8px;font-size:21px;color:#cbb8ff}
  .mk-grid{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;align-content:start;padding:8px 12px 46px 8px;
    scrollbar-width:auto;scrollbar-color:#62f3e4 rgba(20,10,42,.55);-webkit-mask-image:linear-gradient(#000 calc(100% - 46px),transparent);mask-image:linear-gradient(#000 calc(100% - 46px),transparent)}
  .mk-grid::-webkit-scrollbar{width:18px}
  .mk-grid::-webkit-scrollbar-track{background:rgba(20,10,42,.55);border-radius:9px}
  .mk-grid::-webkit-scrollbar-thumb{background:linear-gradient(#b6fff5,#3fc9c4);border-radius:9px;border:3px solid #140a2a}
  .mk-card{display:flex;flex-direction:column;gap:8px;background:linear-gradient(#43288a,#1d1045);border:5px solid #140a2a;border-radius:28px;padding:14px;
    box-shadow:inset 0 0 0 2px rgba(98,243,228,.5),0 0 14px rgba(98,243,228,.22)}
  .mk-card.mine{box-shadow:inset 0 0 0 3px #62f3e4,0 0 20px rgba(98,243,228,.6)}
  .mk-card .hd{display:flex;gap:12px;align-items:center}
  .mk-card .ic{width:86px;height:86px;flex:none;border-radius:22px;background:radial-gradient(circle,rgba(98,243,228,.38),rgba(20,10,42,.6) 72%);display:grid;place-items:center}
  .mk-card .n{font-weight:800;font-size:25px;line-height:1.08}
  .mk-card .t{font-size:18px;color:#cbb8ff;margin-top:2px}
  .mk-card .e{font-size:20px;line-height:1.22;color:#ebe5ff;min-height:2.44em;flex:1}
  .mk-card .mk-btn{width:100%;font-size:23px}
  .mk-ico{display:inline-block;background-repeat:no-repeat;flex:none}
  .mk-empty{grid-column:1/-1;text-align:center;font-size:26px;color:#cbb8ff;margin:60px 0}
  @media(prefers-reduced-motion:reduce){.mk-merchant,#market,.mk-pill.bump{animation:none}}
  `;
  document.head.appendChild(css);
}

// mode 'market' : on achète avec l'or. mode 'atelier' : on fabrique avec le bois et les clous.
export function openMarket({ title, onClose, mode = 'market' }) {
  addStyle();
  const d = State.d;
  if (!d.tools) d.tools = [];
  const atelierMode = mode === 'atelier';
  title = title || (atelierMode ? "L'atelier" : 'Le marché');
  const budget = [Math.floor(d.gold / 2), Math.floor(d.gold / 2)];
  let who = 0, cat = 'all', query = '', mood = 0, bump = '';
  let say = atelierMode
    ? 'Bienvenue à l\'atelier ! Avec du bois et des clous, on fabrique des outils pour construire, et des objets en bois.'
    : budget[0] > 0
      ? `Bonjour ! Chacun de vous peut dépenser ${plural(budget[0], 'pièce', 'pièces')} aujourd'hui. Tapez ce que vous cherchez !`
      : 'Bonjour ! Vous n\'avez pas encore assez de pièces. Battez des monstres pour en gagner, puis revenez me voir !';
  const root = document.createElement('div');
  root.id = 'market';
  root.innerHTML = '<div class="mk-stage"></div>';
  document.body.appendChild(root);
  const stage = root.firstChild;
  const fit = () => { stage.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
  fit();
  window.addEventListener('resize', fit);

  // Rappel de ce qu'on construit dans les mondes, sur les chantiers, à coups de hache.
  const mat = (what, n) => `${iconHtml(what, 30)}${n}`;
  const plan = (ic, name, needs) => `<div class="mk-plan">${iconHtml(ic, 54)}<div><b>${T(name)}</b><span>${needs}</span></div></div>`;
  const plans = `<div class="mk-plans"><h3>${T('À construire dans les mondes, à coups de hache')}</h3><div class="row">
    ${plan('bridge', 'Passerelle', mat('wood', 'par planche'))}
    ${plan('spring', 'Tremplin', mat('wood', COSTS.spring.wood) + ' ' + mat('nail', COSTS.spring.nails))}
    ${plan('boat', 'Bateau volant', mat('wood', COSTS.boat.wood) + ' + le mât')}
    ${plan('campfire', 'Feu de camp', mat('wood', COSTS.fire.wood))}
    ${plan('plank', 'Planche', mat('wood', COSTS.plank.wood) + ' où on veut')}
  </div></div>`;
  const cost = (n, what, have) => `${iconHtml(what, 34)}<span class="${have < n ? 'lack' : ''}">${n}</span>`;

  const card = (it, p) => {
    const tool = it.slot === 'tool', recipe = RECIPES.includes(it);
    const owned = tool ? d.tools.includes(it.id) : p.owned.includes(it.id);
    const equipped = !tool && p[it.slot] === it.id;
    let label, ok, cls = '';
    if (tool || recipe) {
      if (owned) {
        if (tool) { label = 'Dans le sac'; ok = false; cls = ' has'; }
        else { label = equipped ? 'Équipé' : 'Équiper'; ok = !equipped; cls = equipped ? ' has' : ' eq'; }
      } else {
        ok = d.wood >= it.wood && d.nails >= it.nails;
        label = `Fabriquer ${cost(it.wood, 'wood', d.wood)} ${cost(it.nails, 'nail', d.nails)}`;
      }
    } else if (it.slot === 'potion' || it.slot === 'nails') {
      ok = budget[who] >= it.price && (it.slot !== 'potion' || p.potions < TUNING.bagPotions);
      label = it.slot === 'potion' && p.potions >= TUNING.bagPotions ? `Sac plein (${TUNING.bagPotions})` : `Acheter ${cost(it.price, 'coin', budget[who])}`;
    } else if (owned) {
      ok = !equipped; label = equipped ? 'Équipé' : 'Équiper'; cls = equipped ? ' has' : ' eq';
    } else {
      ok = budget[who] >= it.price; label = `Acheter ${cost(it.price, 'coin', budget[who])}`;
    }
    const slotName = tool ? 'Outil d\'équipe' : SLOT_NAMES[it.slot];
    return `<div class="mk-card${equipped || (tool && owned) ? ' mine' : ''}"><div class="hd"><span class="ic">${iconHtml(it.icon, atelierMode ? 64 : 72)}</span><div><div class="n">${T(it.name)}</div><div class="t">${T(slotName)}</div></div></div>
      <div class="e">${T(effect(it))}</div><button class="mk-btn${cls}" data-buy="${it.id}" ${ok ? '' : 'disabled'}>${label}</button></div>`;
  };

  const render = () => {
    const p = d.players[who];
    const old = stage.querySelector('.mk-grid');
    const scroll = old ? old.scrollTop : 0;
    let list;
    if (atelierMode) list = cat === 'tool' ? TOOLS : cat === 'wood' ? RECIPES : [...TOOLS, ...RECIPES];
    else {
      list = ITEMS.filter(it => !it.hidden && (cat === 'all' || it.slot === cat || (cat === 'potion' && it.slot === 'nails')));
      if (query) list = search(cat === 'all' ? ITEMS.filter(i => !i.hidden) : list, query);
    }
    const face = MOODS[mode][mood];
    const sideImg = atelierMode ? 'assets/ui/plume.webp' : 'assets/ui/marchand.webp';
    const eq = (pl) => ['melee', 'ranged', 'armor', 'helmet', 'outfit'].map(s => `<span class="slot" title="${pl[s] ? esc(item(pl[s]).name) : esc(SLOT_NAMES[s])}">${pl[s] ? iconHtml(item(pl[s]).icon, 44) : ''}</span>`).join('')
      + (pl.potions ? `<span class="pot">${iconHtml('life', 44)}x${pl.potions}</span>` : '');
    const sub = (i) => atelierMode
      ? (i === who ? 'choisit quoi fabriquer' : 'cliquez pour changer')
      : budget[i] > 0 ? `peut dépenser ${iconHtml('coin', 30)}<b>${budget[i]}</b>` : 'n\'a plus de pièces à dépenser';
    const pill = (k, what, n) => `<span class="mk-pill${bump === k ? ' bump' : ''}">${iconHtml(what, 42)}${n}</span>`;
    const chips = (atelierMode ? ATELIER_CATS : CATS).map(c => `<button class="mk-chip ${c.id === cat ? 'on' : ''}" data-cat="${c.id}">${T(c.name)}</button>`).join('');
    stage.innerHTML = `<div class="mk-frame${atelierMode ? ' at' : ''}">
      <div class="mk-side"><div class="mk-merchant" style="background-image:url(${sideImg});background-position:${face * 100 / 3}% 0" role="img" aria-label="${atelierMode ? 'Plume' : 'Le marchand'}"></div>
        <div class="mk-bubble" aria-live="polite">${T(say)}</div><span class="sp"></span>
        <p class="mk-note">${T(atelierMode ? 'Un outil fabriqué sert à vous deux, dans tous les mondes.' : 'L\'or est à vous deux : chacun peut en dépenser la moitié à chaque visite.')}</p>
        <button class="mk-btn mk-done" data-close>Terminé !</button>
        <p class="mk-esc"><kbd>Échap</kbd> pour fermer</p></div>
      <div class="mk-main">
      <div class="mk-top"><h2>${T(title)}</h2><span class="sp"></span>
        <span class="mk-res">${atelierMode ? '' : pill('gold', 'coin', d.gold)}${pill('wood', 'wood', d.wood)}${pill('nails', 'nail', d.nails)}</span></div>
      <div class="mk-players">${d.players.map((pl, i) => `
        <button class="mk-p ${i === who ? 'on' : ''}" data-who="${i}" style="--c:${HEROES[i].css}" aria-pressed="${i === who}">
          <span class="who"><b class="nm">${esc(pl.name)}</b><small>${sub(i)}</small></span>
          <span class="mk-eq">${eq(pl)}</span></button>`).join('')}</div>
      <div class="mk-row">${atelierMode ? '' : `<input class="mk-search" placeholder="Je cherche…" value="${esc(query)}" aria-label="Recherche">`}${chips}
        ${atelierMode ? `<p class="mk-hint">${T('Il manque des clous ? Cassez des caisses, ou voyez le marchand.')}</p>` : ''}</div>
      <div class="mk-grid">${list.map(it => card(it, p)).join('') || `<p class="mk-empty">${T('Rien ici… Essayez un autre mot !')}</p>`}</div>
      ${atelierMode ? plans : ''}
      </div></div>`;
    bump = '';
    stage.querySelector('.mk-grid').scrollTop = scroll;
    const input = stage.querySelector('.mk-search');
    if (input) input.addEventListener('input', () => {
      query = input.value;
      const n = search(ITEMS.filter(i => !i.hidden), query).length;
      say = query.trim() ? (n ? `Voilà ce que j'ai pour « ${query.trim()} » !` : `Je n'ai pas de « ${query.trim()} », mais regardez mes autres trésors !`) : 'Tapez ce que vous cherchez !';
      mood = query.trim() ? (n ? 1 : 3) : 0;
      const pos = input.selectionStart;
      if (query.trim()) cat = 'all';
      render();
      const i2 = stage.querySelector('.mk-search'); i2.focus(); i2.setSelectionRange(pos, pos);
    });
  };

  const buy = (id) => {
    const it = item(id), p = d.players[who];
    const tool = it.slot === 'tool', recipe = RECIPES.includes(it);
    const owned = tool ? d.tools.includes(id) : p.owned.includes(id);
    if (tool) {
      if (owned || d.wood < it.wood || d.nails < it.nails) return;
      d.wood -= it.wood; d.nails -= it.nails; d.tools.push(id);
      say = `Et voilà : ${it.name} ! Un outil pour toute l'équipe. ${it.text}`; bump = 'wood';
    } else if (owned && it.slot !== 'potion' && it.slot !== 'nails') {
      p[it.slot] = id; say = `${p.name} s'équipe : ${it.name}.`;
    } else if (recipe) {
      if (d.wood < it.wood || d.nails < it.nails) return;
      d.wood -= it.wood; d.nails -= it.nails; p.owned.push(id); p[it.slot] = id;
      say = `Et voilà, ${it.name} pour ${p.name} ! Tout en bois, fait main.`; bump = 'wood';
    } else {
      if (budget[who] < it.price) return;
      if (it.slot === 'potion' && p.potions >= TUNING.bagPotions) return;
      budget[who] -= it.price; d.gold -= it.price;
      if (it.slot === 'potion') p.potions += 1;
      else if (it.slot === 'nails') d.nails += it.n;
      else { p.owned.push(id); p[it.slot] = id; }
      say = `Merci ${p.name} ! ${it.name}, excellent choix !`; bump = it.slot === 'nails' ? 'nails' : 'gold';
    }
    mood = 2;
    sfx.coin();
    State.save();
    render();
  };

  root.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.close !== undefined) return close();
    if (t.dataset.who !== undefined) {
      who = +t.dataset.who; mood = 0;
      const n = d.players[who].name;
      say = atelierMode ? `À toi, ${n} ! Que veux-tu fabriquer ?` : budget[who] > 0 ? `À toi, ${n} ! Tu peux dépenser ${plural(budget[who], 'pièce', 'pièces')}.` : `${n}, tu as déjà tout dépensé pour aujourd'hui !`;
      render();
    }
    if (t.dataset.cat) { cat = t.dataset.cat; query = ''; render(); }
    if (t.dataset.buy) buy(t.dataset.buy);
  });
  const onKey = (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); };
  window.addEventListener('keydown', onKey, true);
  function close() {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', fit);
    root.remove();
    State.save();
    onClose && onClose();
  }
  render();
}
