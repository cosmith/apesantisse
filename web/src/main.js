import { GAME_W, GAME_H, TUNING } from './config.js';
import { State } from './state.js';
import { BootScene } from './scenes/BootScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { MapScene } from './scenes/MapScene.js';
import { LevelScene } from './scenes/LevelScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { initAudio } from './sfx.js';
import { music } from './music.js';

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

const names = () => [$('name1').value.trim() || 'Joueur 1', $('name2').value.trim() || 'Joueur 2'];

$('start').addEventListener('submit', (e) => {
  e.preventDefault();
  const [n1, n2] = names();
  if (State.hasSave() && State.d && State.d.done.length > 0 && !confirm('Recommencer une nouvelle partie ? Les cristaux déjà gagnés seront perdus.')) return;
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

async function launch() {
  initAudio();
  try { await Promise.all([document.fonts.load('700 40px "JeuTitre"'), document.fonts.load('500 40px "JeuTexte"')]); } catch (e) { /* police de secours */ }
  document.activeElement && document.activeElement.blur();
  menu.hidden = true;
  $('fs').hidden = true;   // le plein écran est dans les paramètres
  $('game').hidden = false;
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: GAME_H,
    backgroundColor: '#24145a',
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: TUNING.gravity }, debug: false } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [BootScene, IntroScene, MapScene, LevelScene, EndingScene],
  });
  game.registry.set('onQuit', backToMenu);
  window.__game = game;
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

$('fs').addEventListener('click', () => {
  const el = document.documentElement;
  try { (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {}); } catch (e) { /* refusé */ }
});
