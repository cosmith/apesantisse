// Le marché (fenêtre par-dessus le jeu). L'or est commun, mais chacun ne peut dépenser
// que la moitié de l'or à chaque visite. Barre de recherche : on tape ce qu'on cherche.
// Atelier : on fabrique des objets en bois avec du bois et des clous.
import { State } from '../state.js';
import { ITEMS, RECIPES, SLOT_NAMES, search, item } from '../items.js';
import { HEROES } from '../config.js';
import { sfx } from '../sfx.js';

const CATS = [
  { id: 'all', name: 'Tout' }, { id: 'melee', name: 'Armes' }, { id: 'ranged', name: 'Arcs et baguettes' },
  { id: 'armor', name: 'Armures' }, { id: 'helmet', name: 'Casques' }, { id: 'outfit', name: 'Habits' },
  { id: 'potion', name: 'Potions et clous' },
];
// Expressions : bonjour, cherche, content, désolé (marchand) ; Plume a un autre ordre d'images.
const MOODS = { market: [0, 1, 2, 3], atelier: [0, 1, 3, 2] };

const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function iconHtml(ref, size = 64) {
  const [sheet, f] = ref;
  const cols = 8, rows = sheet === 'i2' ? 6 : 8;
  const file = sheet === 'i2' ? 'assets/objets/icones_2.webp' : 'assets/objets/icones_1.webp';
  return `<span class="mk-ico" style="width:${size}px;height:${size}px;background-image:url(${file});background-size:${cols * size}px ${rows * size}px;background-position:-${(f % cols) * size}px -${Math.floor(f / cols) * size}px"></span>`;
}

function effect(it) {
  if (it.dmg) return `Dégâts ${it.dmg}${it.pierce ? ', traverse les monstres' : ''}${it.reach ? ', longue portée' : ''}`;
  if (it.armor) return `Protège de ${Math.round(it.armor * 100)} % des coups`;
  if (it.hp) return `+${it.hp} PV max`;
  if (it.speed) return `Pour être beau, et +${Math.round(it.speed * 100)} % de vitesse`;
  if (it.slot === 'outfit') return 'Pour être beau ou belle !';
  if (it.slot === 'potion') return 'Bue toute seule quand il reste peu de PV (+25 PV). 5 au plus.';
  if (it.slot === 'nails') return 'Pour fabriquer des objets en bois à l\'atelier';
  return '';
}

let styleDone = false;
function addStyle() {
  if (styleDone) return; styleDone = true;
  const css = document.createElement('style');
  css.textContent = `
  #market{position:fixed;inset:0;z-index:20;color:#fff;font:500 18px/1.4 "JeuTexte","Trebuchet MS",sans-serif;display:grid;place-items:center;padding:1.5vh 1.5vw;
    background:radial-gradient(ellipse at 50% 120%,rgba(98,243,228,.35),transparent 60%),radial-gradient(ellipse at 50% -20%,rgba(255,154,216,.25),transparent 55%),rgba(18,9,48,.9)}
  .mk-frame{width:min(1500px,100%);height:100%;display:grid;grid-template-columns:clamp(180px,20vw,300px) 1fr;gap:14px;
    border:clamp(34px,4vw,56px) solid transparent;border-image:url(assets/ui/cadre_panneau.webp) 78 fill / clamp(34px,4vw,56px) stretch;filter:drop-shadow(0 0 22px rgba(98,243,228,.45))}
  .mk-side{display:flex;flex-direction:column;align-items:center;gap:8px;min-height:0}
  .mk-merchant{width:100%;aspect-ratio:1;background:url(assets/ui/marchand.webp) no-repeat;background-size:400% 100%;animation:mkbob 2.4s ease-in-out infinite}
  @keyframes mkbob{50%{transform:translateY(-8px)}}
  @media(prefers-reduced-motion:reduce){.mk-merchant{animation:none}}
  .mk-bubble{position:relative;background:#fff;color:#140a2a;border:5px solid #140a2a;border-radius:24px;padding:10px 14px;font-weight:700;font-size:18px;line-height:1.25;width:100%;box-shadow:0 6px 0 #140a2a}
  .mk-bubble:before{content:"";position:absolute;top:-18px;left:50%;margin-left:-14px;border:14px solid transparent;border-bottom-color:#140a2a;border-top:0}
  .mk-bubble:after{content:"";position:absolute;top:-10px;left:50%;margin-left:-9px;border:9px solid transparent;border-bottom-color:#fff;border-top:0}
  .mk-main{display:flex;flex-direction:column;gap:10px;min-height:0}
  #market h2{margin:0;font:700 44px "JeuTitre",sans-serif;color:#ffd968;line-height:1;text-shadow:0 4px 0 #140a2a,3px 0 0 #140a2a,-3px 0 0 #140a2a,0 -3px 0 #140a2a,0 0 22px rgba(98,243,228,.7)}
  .mk-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .mk-top .sp{flex:1}
  .mk-res{display:flex;gap:8px;flex-wrap:wrap}
  .mk-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 14px 2px 6px;border-radius:999px;background:rgba(20,10,42,.85);border:4px solid #140a2a;box-shadow:inset 0 0 0 2px rgba(255,217,104,.7),0 0 12px rgba(255,217,104,.35);font-weight:800;font-size:22px;color:#ffd968}
  .mk-btn{font:700 20px "JeuTitre",sans-serif;padding:6px 24px;border-radius:999px;border:5px solid #140a2a;background:linear-gradient(#fff1a8,#f2ae3a);color:#140a2a;cursor:pointer;min-height:48px;box-shadow:0 6px 0 #140a2a,inset 0 4px 0 rgba(255,255,255,.55);transition:transform .1s}
  .mk-btn:hover:not(:disabled){transform:translateY(-2px) scale(1.03)}
  .mk-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #140a2a}
  .mk-btn:disabled{background:linear-gradient(#8f84b8,#5d5288);color:#2a2050;cursor:not-allowed;box-shadow:0 6px 0 #140a2a}
  .mk-btn.eq{background:linear-gradient(#b6fff5,#3fc9c4)}
  .mk-btn:focus-visible,.mk-chip:focus-visible,.mk-p:focus-visible,.mk-search:focus-visible{outline:4px solid #ffd968;outline-offset:3px}
  .mk-players{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .mk-p{background:linear-gradient(#3a2378,#1d1045);border:5px solid #140a2a;border-radius:24px;padding:8px 14px;cursor:pointer;text-align:left;color:#fff;font:inherit;box-shadow:inset 0 0 0 2px rgba(203,184,255,.35);opacity:.75}
  .mk-p.on{opacity:1;box-shadow:inset 0 0 0 3px var(--c),0 0 18px var(--c)}
  .mk-p b{font:700 26px "JeuTitre",sans-serif;color:var(--c);text-shadow:0 2px 0 #140a2a,2px 0 0 #140a2a,-2px 0 0 #140a2a}
  .mk-eq{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:4px;min-height:44px}
  .mk-eq .slot{width:46px;height:46px;border-radius:14px;background:rgba(20,10,42,.7);border:3px solid #140a2a;box-shadow:inset 0 0 0 2px rgba(98,243,228,.4);display:grid;place-items:center}
  .mk-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .mk-search{font:600 21px "JeuTexte",sans-serif;padding:8px 18px 8px 48px;border-radius:999px;border:5px solid #140a2a;min-width:min(400px,100%);color:#140a2a;
    background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='10' cy='10' r='6' fill='none' stroke='%23140a2a' stroke-width='3'/%3E%3Cpath d='M15 15l6 6' stroke='%23140a2a' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") no-repeat 14px 50%/24px;box-shadow:0 0 0 3px rgba(98,243,228,.6)}
  .mk-chip{font:700 16px "JeuTitre",sans-serif;padding:4px 14px;border-radius:999px;border:4px solid #140a2a;background:rgba(20,10,42,.8);color:#62f3e4;cursor:pointer;min-height:42px;box-shadow:inset 0 0 0 2px rgba(98,243,228,.6)}
  .mk-chip.on{background:linear-gradient(#b6fff5,#3fc9c4);color:#140a2a}
  .mk-grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;align-content:start;padding:6px 6px 12px;scrollbar-color:#62f3e4 transparent}
  .mk-card{background:linear-gradient(#43288a,#1d1045);border:5px solid #140a2a;border-radius:26px;padding:12px;display:grid;grid-template-columns:72px 1fr;gap:4px 10px;align-items:center;box-shadow:inset 0 0 0 2px rgba(98,243,228,.55),0 0 14px rgba(98,243,228,.25)}
  .mk-card .ic{width:72px;height:72px;border-radius:20px;background:radial-gradient(circle,rgba(98,243,228,.35),rgba(20,10,42,.6) 70%);display:grid;place-items:center}
  .mk-card .n{font-weight:800;font-size:20px;line-height:1.1}
  .mk-card .t{font-size:14px;color:#cbb8ff}
  .mk-card .e{grid-column:1/-1;font-size:15px;color:#e3dcff;min-height:2.6em}
  .mk-card .mk-btn{grid-column:1/-1;font-size:17px;padding:4px 10px;min-height:44px}
  .mk-ico{display:inline-block;background-repeat:no-repeat;flex:none}
  .mk-hint{margin:0;font-size:19px;color:#cbb8ff}
  .mk-empty{grid-column:1/-1;text-align:center;font-size:22px;color:#cbb8ff}
  @media (max-width:800px){.mk-frame{grid-template-columns:1fr}.mk-side{flex-direction:row}.mk-merchant{width:120px;flex:none}}
  `;
  document.head.appendChild(css);
}

// mode 'market' : on achète avec l'or. mode 'atelier' : on fabrique avec le bois et les clous.
export function openMarket({ title, onClose, mode = 'market' }) {
  addStyle();
  const d = State.d;
  const atelierMode = mode === 'atelier';
  title = title || (atelierMode ? "L'atelier" : 'Le marché');
  const budget = [Math.floor(d.gold / 2), Math.floor(d.gold / 2)];
  let who = 0, cat = 'all', query = '', mood = 0;
  let say = atelierMode
    ? `Bienvenue à l'atelier ! Avec du bois et des clous, on fabrique des armes. Vous avez ${d.wood} bois et ${d.nails} clous.`
    : `Bonjour ! Chacun de vous peut dépenser ${budget[0]} pièces aujourd'hui. Tapez ce que vous cherchez !`;
  const root = document.createElement('div');
  root.id = 'market';
  document.body.appendChild(root);

  const render = () => {
    const p = d.players[who];
    let list = atelierMode ? RECIPES : ITEMS.filter(it => !it.hidden && (cat === 'all' || it.slot === cat || (cat === 'potion' && it.slot === 'nails')));
    if (query && !atelierMode) list = search(cat === 'all' ? ITEMS.filter(i => !i.hidden) : list, query);
    const face = MOODS[mode][mood];
    const sideImg = atelierMode ? 'assets/ui/plume.webp' : 'assets/ui/marchand.webp';
    const eq = (pl) => ['melee', 'ranged', 'armor', 'helmet', 'outfit'].map(s => `<span class="slot" title="${pl[s] ? esc(item(pl[s]).name) : esc(SLOT_NAMES[s])}">${pl[s] ? iconHtml(item(pl[s]).icon, 38) : ''}</span>`).join('') + (pl.potions ? `${iconHtml(['i1', 8], 40)}<b style="font-size:20px;color:#fff">x${pl.potions}</b>` : '');
    root.innerHTML = `<div class="mk-frame">
      <div class="mk-side"><div class="mk-merchant" style="background-image:url(${sideImg});background-position:${face * 100 / 3}% 0" role="img" aria-label="${atelierMode ? 'Plume' : 'Le marchand'}"></div>
        <div class="mk-bubble">${esc(say)}</div></div>
      <div class="mk-main">
      <div class="mk-top"><h2>${esc(title)}</h2><span class="sp"></span>
        <span class="mk-res">${atelierMode ? '' : `<span class="mk-pill">${iconHtml(['i1', 0], 36)} ${d.gold}</span>`}<span class="mk-pill">${iconHtml(['i1', 2], 36)} ${d.wood}</span><span class="mk-pill">${iconHtml(['i1', 4], 36)} ${d.nails}</span></span>
        <button class="mk-btn" data-close>Terminé !</button></div>
      <div class="mk-players">${d.players.map((pl, i) => `
        <button class="mk-p ${i === who ? 'on' : ''}" data-who="${i}" style="--c:${HEROES[i].css}">
          <b>${esc(pl.name)}</b> ${atelierMode ? 'fabrique pour son équipement' : `peut dépenser <b style="color:#ffd968">${budget[i]}</b> pièces`}
          <div class="mk-eq">${eq(pl)}</div></button>`).join('')}</div>
      ${atelierMode ? `<p class="mk-hint">Il vous manque des clous ? Le marchand en vend.</p>` : `<div class="mk-row"><input class="mk-search" placeholder="Je cherche… (épée, arc, casque, potion, cape…)" value="${esc(query)}" aria-label="Recherche">
        ${CATS.map(c => `<button class="mk-chip ${c.id === cat ? 'on' : ''}" data-cat="${c.id}">${c.name}</button>`).join('')}</div>`}
      <div class="mk-grid">${list.map(it => card(it, p)).join('') || '<p class="mk-empty">Rien ici…</p>'}</div>
      </div></div>`;
    const input = root.querySelector('.mk-search');
    if (input) input.addEventListener('input', () => {
      query = input.value;
      const n = search(ITEMS.filter(i => !i.hidden), query).length;
      say = query.trim() ? (n ? `Voilà ce que j'ai pour « ${query.trim()} » !` : `Je n'ai pas de « ${query.trim()} », mais regardez mes autres trésors !`) : 'Tapez ce que vous cherchez !';
      mood = query.trim() ? (n ? 1 : 3) : 0;
      const pos = input.selectionStart;
      if (query.trim()) cat = 'all';
      render();
      const i2 = root.querySelector('.mk-search'); i2.focus(); i2.setSelectionRange(pos, pos);
    });
  };

  const card = (it, p) => {
    const atelier = RECIPES.includes(it);
    const owned = p.owned.includes(it.id);
    const equipped = p[it.slot] === it.id;
    let label, ok;
    if (atelier) {
      ok = !owned && d.wood >= it.wood && d.nails >= it.nails;
      label = owned ? (equipped ? 'Équipé' : 'Équiper') : `Fabriquer : ${it.wood} bois + ${it.nails} clous`;
      if (owned && !equipped) ok = true;
    } else if (it.slot === 'potion') {
      ok = budget[who] >= it.price && p.potions < 5; label = `Acheter : ${it.price} pièces`;
    } else if (it.slot === 'nails') {
      ok = budget[who] >= it.price; label = `Acheter : ${it.price} pièces`;
    } else if (owned) {
      ok = !equipped; label = equipped ? 'Équipé' : 'Équiper';
    } else {
      ok = budget[who] >= it.price; label = `Acheter : ${it.price} pièces`;
    }
    return `<div class="mk-card"><span class="ic">${iconHtml(it.icon)}</span><div><div class="n">${esc(it.name)}</div><div class="t">${SLOT_NAMES[it.slot]}</div></div>
      <div class="e">${esc(effect(it))}</div><button class="mk-btn${label.startsWith('Équip') ? ' eq' : ''}" data-buy="${it.id}" ${ok ? '' : 'disabled'}>${esc(label)}</button></div>`;
  };

  const buy = (id) => {
    const it = item(id), p = d.players[who], atelier = RECIPES.includes(it);
    const owned = p.owned.includes(id);
    if (owned && it.slot !== 'potion' && it.slot !== 'nails') { p[it.slot] = id; say = `${p.name} s'équipe : ${it.name}.`; }
    else if (atelier) {
      if (d.wood < it.wood || d.nails < it.nails) return;
      d.wood -= it.wood; d.nails -= it.nails; p.owned.push(id); p[it.slot] = id;
      say = `Et voilà, ${it.name} fabriqué par ${p.name} ! Tout en bois, fait main.`;
    } else {
      if (budget[who] < it.price) return;
      budget[who] -= it.price; d.gold -= it.price;
      if (it.slot === 'potion') p.potions = Math.min(5, p.potions + 1);
      else if (it.slot === 'nails') d.nails += it.n;
      else { p.owned.push(id); p[it.slot] = id; }
      say = `Merci ${p.name} ! ${it.name}, excellent choix !`;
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
    if (t.dataset.who !== undefined) { who = +t.dataset.who; mood = 0; say = atelierMode ? `À toi, ${d.players[who].name} ! Que veux-tu fabriquer ?` : `À toi, ${d.players[who].name} ! Tu peux dépenser ${budget[who]} pièces.`; render(); }
    if (t.dataset.cat) { cat = t.dataset.cat; query = ''; render(); }
    if (t.dataset.buy) buy(t.dataset.buy);
  });
  const onKey = (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); };
  window.addEventListener('keydown', onKey, true);
  function close() {
    window.removeEventListener('keydown', onKey, true);
    root.remove();
    State.save();
    onClose && onClose();
  }
  render();
}
