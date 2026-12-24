import { GAME_W, GAME_H, TUNING } from './config.js';
import { State } from './state.js';
import { BootScene } from './scenes/BootScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { MapScene } from './scenes/MapScene.js';
import { LevelScene } from './scenes/LevelScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { initAudio } from './sfx.js';
import { music } from './music.js';
import { patchPhaserText } from './ui/typo.js';
import { clayFile } from './ui/clay.js';
import { clayHeading } from './ui/clayText.js';
import { toggleFullscreen } from './ui/fullscreen.js';

// typographie française dans tous les textes du jeu (pas de « ! » seul en début de ligne)
patchPhaserText();

// Écran d'accueil (HTML) : prénoms, continuer ou nouvelle partie, puis le jeu Phaser.
const $ = (id) => document.getElementById(id);
const menu = $('menu');
let game = null;

function refreshMenu() {
  const has = State.load();
  $('continue').hidden = !has;
  if (has) {
    const d = State.d;
    $('name1').value = d.names[0];
    $('name2').value = d.names[1];
    $('continue').textContent = `Continuer (${d.done.length} ${d.done.length > 1 ? 'cristaux' : 'cristal'} sur 10)`;
    $('start-btn').textContent = 'Nouvelle partie';
  } else {
    $('start-btn').textContent = 'Jouer !';
  }
}
refreshMenu();

// Les titres de l'accueil et des questions, en lettres de pâte dès que la police est là.
document.fonts.load('800 40px "JeuTitre"').then(() => document.querySelectorAll('.p h2, .ask-box h2').forEach(clayHeading), () => { /* police de secours */ });
new Image().src = clayFile('panneau_question');   // prêt d'avance : la question sur les images qui manquent s'affiche même sans connexion

const names = () => [$('name1').value.trim() || 'Joueur 1', $('name2').value.trim() || 'Joueur 2'];

// Question « on recommence ? » dans la page (pas de fenêtre du navigateur).
function askNewGame() {
  return new Promise((resolve) => {
    const box = $('ask');
    const done = (v) => {
      box.hidden = true;
      $('ask-yes').onclick = $('ask-no').onclick = null;
      document.removeEventListener('keydown', onKey, true);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); done(false); } };
    $('ask-yes').onclick = () => done(true);
    $('ask-no').onclick = () => done(false);
    document.addEventListener('keydown', onKey, true);
    box.hidden = false;
    $('ask-no').focus();
  });
}

let asking = false;
$('start').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (asking) return;
  const [n1, n2] = names();
  if (State.hasSave() && State.d && State.d.done.length > 0) {
    asking = true;
    const yes = await askNewGame();
    asking = false;
    if (!yes) { $('start-btn').focus(); return; }
  }
  State.newGame(n1, n2);
  launch();
});
$('continue').addEventListener('click', () => {
  State.load();
  const [n1, n2] = names();
  State.rename(n1, n2);
  launch();
});

// Écran titre : s'il y a une sauvegarde, Entrée reprend directement la partie.
window.__continueGame = () => { if (!State.load()) return false; launch(); return true; };

let launching = false;
async function launch() {
  if (game || launching) return;
  launching = true;
  initAudio();
  try { await Promise.all([document.fonts.load('700 40px "JeuTitre"'), document.fonts.load('500 40px "JeuTexte"')]); } catch (e) { /* police de secours */ }
  document.activeElement && document.activeElement.blur();
  $('game').hidden = false;   // sous l'écran d'accueil, qui reste affiché jusqu'à la première image du jeu
  launching = false;
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: GAME_H,
    backgroundColor: '#1c0e3e',
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: TUNING.gravity }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, IntroScene, MapScene, LevelScene, EndingScene],
  });
  game.registry.set('onQuit', backToMenu);
  window.__game = game;
  // pas d'écran vide entre l'accueil et le jeu : on ne retire l'accueil qu'une fois la première image dessinée
  const g = game;
  let shown = false;
  const reveal = () => {
    if (shown || game !== g) return;
    shown = true;
    menu.hidden = true;
    $('splash').hidden = true;
    $('fs').hidden = true;   // le plein écran est dans les paramètres
  };
  g.events.once('postrender', reveal);
  setTimeout(reveal, 2500);
  setTimeout(() => { const c = document.querySelector('#game canvas'); c && c.focus && c.focus(); }, 300);
}

function backToMenu() {
  music.stop();
  const g = game; game = null;
  if (g) setTimeout(() => g.destroy(true), 0);
  $('game').hidden = true;
  $('fs').hidden = false;
  menu.hidden = false;
  refreshMenu();
}

$('fs').addEventListener('click', toggleFullscreen);
