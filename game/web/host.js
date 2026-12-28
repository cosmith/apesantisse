// Runs the game (game.wasm, written in Blood) in the page. No rule of the game here: this folder only gives it
// pictures, letters, sound, input and storage, through the host_* functions that native/ gives it on a Mac.
import { canvas, gl, hideMessage, showMessage } from './page.js';
import { textAt, useMemoryOf, wordsAt } from './memory.js';
import { textureHost } from './textures.js';
import { glyphHost, loadFonts } from './glyphs.js';
import { drawHost, openDrawing } from './draw.js';
import { inputHost, restartClock, setTyping } from './input.js';
import { storageHost } from './storage.js';
import { audioHost } from './audio.js';

async function loadGame() {
  const response = await fetch('game.wasm');
  if (!response.ok) throw new Error('game.wasm: ' + response.status);
  const env = { ...textureHost, ...glyphHost, ...drawHost, ...inputHost, ...storageHost, ...audioHost };
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), { env });
  useMemoryOf(instance.exports);
  instance.exports.__wasm_call_ctors?.();
  return instance.exports;
}
// What Blood says about the error that stopped the game.
function trapReport(game) {
  const [kind, , message, length] = wordsAt(game.__blood_last_trap_ptr(), 4);
  return `kind ${kind}, ${length ? textAt(message, length) : message}`;
}

async function main() {
  if (!gl) { showMessage('Ce navigateur ne peut pas afficher le jeu. Essayez avec une version récente de Chrome, Safari ou Firefox.'); return; }
  canvas.addEventListener('webglcontextlost', () => showMessage('L’image s’est arrêtée. Rechargez la page : la partie est gardée.'));
  openDrawing();
  await loadFonts();
  const game = await loadGame();
  const session = game.game_open();
  window.addEventListener('pagehide', () => game.game_save(session));
  hideMessage();
  restartClock();

  const playFrame = () => {
    try { setTyping(!!game.game_frame(session)); } catch (error) {
      console.error(error, trapReport(game));
      showMessage('Le jeu s’est arrêté. Rechargez la page : la partie est gardée.');
      return;
    }
    requestAnimationFrame(playFrame);
  };
  requestAnimationFrame(playFrame);
}
main().catch((error) => {
  console.error(error);
  showMessage('Le jeu n’a pas pu se charger. Vérifiez la connexion, puis rechargez la page.');
});
