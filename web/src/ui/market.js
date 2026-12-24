// Le marché et l'atelier (fenêtre par-dessus le jeu).
// Marché : l'or est commun, mais chacun ne peut dépenser que la moitié de l'or à chaque visite.
//          Barre de recherche : on tape ce qu'on cherche.
// Atelier : avec du bois et des clous, on fabrique des outils pour l'équipe et des objets en bois.
// Les règles sont dans shop.js, le dessin dans marketView.js ; ici, les clics, la recherche et ce que dit le marchand.
import { State } from '../state.js';
import { item } from '../items.js';
import { Visit, SHELVES, find } from '../shop.js';
import { sfx } from '../sfx.js';
import { marketHtml, moveTalker } from './marketView.js';
export { preloadTalkers } from './marketView.js';

const coins = (n) => `${n} ${n > 1 ? 'pièces' : 'pièce'}`;

// Ce que dit le marchand (ou Plume, à l'atelier).
const SAY = {
  market: {
    hello: (budget) => budget > 0
      ? `Bonjour ! Chacun de vous peut dépenser ${coins(budget)} aujourd'hui. Tapez ce que vous cherchez !`
      : 'Bonjour ! Vous n\'avez pas encore assez de pièces. Battez des monstres pour en gagner, puis revenez me voir !',
    turn: (name, budget) => budget > 0 ? `À toi, ${name} ! Tu peux dépenser ${coins(budget)}.` : `${name}, tu as déjà tout dépensé pour aujourd'hui !`,
  },
  atelier: {
    hello: () => 'Bienvenue à l\'atelier ! Avec du bois et des clous, on fabrique des outils pour construire, et des objets en bois.',
    turn: (name) => `À toi, ${name} ! Que veux-tu fabriquer ?`,
  },
  buy: (it, name) => `Merci ${name} ! ${it.name}, excellent choix !`,
  wear: (it, name) => `${name} s'équipe : ${it.name}.`,
  craft: (it, name) => it.slot === 'tool'
    ? `Et voilà : ${it.name} ! Un outil pour toute l'équipe. ${it.text}`
    : `Et voilà, ${it.name} pour ${name} ! Tout en bois, fait main.`,
  found: (q, n) => !q ? 'Tapez ce que vous cherchez !' : n ? `Voilà ce que j'ai pour « ${q} » !` : `Je n'ai pas de « ${q} », mais regardez mes autres trésors !`,
};

// mode 'market' : on achète avec l'or. mode 'atelier' : on fabrique avec le bois et les clous.
export function openMarket({ title, onClose, mode = 'market' }) {
  const visit = new Visit(), { players } = State.d;
  // who : à qui le tour (0 ou 1) ; cat : le rayon ; bump : la réserve qui vient de changer (sa pastille sursaute)
  const v = { mode, title, budget: visit.budget, offer: (it) => visit.offer(it, v.who), who: 0, cat: 'all', query: '', mood: 'hello', bump: '', say: SAY[mode].hello(visit.budget[0]) };

  const root = document.createElement('div');
  root.id = 'market';
  root.innerHTML = '<div class="mk-stage"></div>';
  document.body.appendChild(root);
  const stage = root.firstChild;
  // la fenêtre est dessinée en 1920 x 1080 puis mise à l'échelle comme le jeu : même taille que le reste, sur tous les écrans
  const fit = () => { stage.style.transform = `translate(-50%,-50%) scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
  fit();
  window.addEventListener('resize', fit);

  // le personnage parle le temps de sa phrase, puis attend en clignant des yeux ; sans animations, il garde la pose de son humeur
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let line = '', since = 0;
  function pose() {
    const now = performance.now() / 1000;
    if (v.say !== line) { line = v.say; since = now; }
    moveTalker(stage, v, now - since);
  }
  function animate() {
    if (!root.isConnected) return;
    pose();
    requestAnimationFrame(animate);
  }

  function render() {
    const scroll = stage.querySelector('.mk-grid')?.scrollTop || 0;
    const items = v.query.trim() ? find(v.query) : SHELVES[mode].find(c => c.id === v.cat).items;
    stage.innerHTML = marketHtml(v, items);
    if (!still) pose();
    v.bump = '';
    stage.querySelector('.mk-grid').scrollTop = scroll;
    stage.querySelector('.mk-search')?.addEventListener('input', onSearch);
  }

  // chaque lettre tapée redessine la fenêtre : on remet le curseur où il était
  function onSearch({ target }) {
    const pos = target.selectionStart, q = target.value.trim(), n = find(target.value).length;
    v.query = target.value;
    v.say = SAY.found(q, n);
    v.mood = !q ? 'hello' : n ? 'search' : 'sorry';
    if (q) v.cat = 'all';
    render();
    const input = stage.querySelector('.mk-search');
    input.focus(); input.setSelectionRange(pos, pos);
  }

  function take(it) {
    const done = visit.take(it, v.who);
    if (!done) return;
    v.say = SAY[done](it, players[v.who].name);
    v.bump = done === 'craft' ? 'wood' : done === 'wear' ? '' : it.slot === 'nails' ? 'nails' : 'gold';
    v.mood = 'happy';
    sfx.coin();
    render();
  }

  function onClick(e) {
    const t = e.target.closest('button');
    if (!t) return;
    const { close: shut, who, cat, buy } = t.dataset;
    if (shut !== undefined) close();
    else if (who !== undefined) {
      v.who = +who; v.mood = 'hello';
      v.say = SAY[mode].turn(players[v.who].name, visit.budget[v.who]);
      render();
    } else if (cat) { v.cat = cat; v.query = ''; render(); }
    else if (buy) take(item(buy));
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); e.stopPropagation(); };
  function close() {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', fit);
    root.remove();
    State.save();
    onClose && onClose();
  }

  root.addEventListener('click', onClick);
  window.addEventListener('keydown', onKey, true);
  render();
  if (!still) animate();
}
