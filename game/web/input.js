// Keyboard, mouse, and the pace of the game.
import { canvas, typingField } from './page.js';
import { floatsAt } from './memory.js';
import { updateViewport, viewport } from './viewport.js';
import { setGlyphDensity } from './glyphs.js';
import { advanceTextures } from './textures.js';
import { audioState, wakeAudio } from './audio.js';

// Places in the array that host_begin_frame fills. The Mac host (native/host.h) and platform/ use the same ones.
const INPUT = {
  DOWN: 0, PRESSED: 20, REPEATED: 40,
  MOUSE_X: 60, MOUSE_Y: 61, CLICKED: 62, HELD: 63, WHEEL: 64,
  TYPED_COUNT: 65, TYPED: 66,
  LOADED: 82, FULLSCREEN: 83, CLOSE: 84,
  TEST_LEVEL: 85, TEST_X: 86, TEST_Y: 87,
  OVERSCAN: 88, SIZE: 128,
};
// In the order of the KEY_* constants of the game.
const KEYS = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Tab', 'KeyQ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'ShiftRight', 'Slash',
  'Escape', 'Space', 'KeyB', 'KeyC', 'KeyM', 'Backspace', 'Delete'];
const MAX_TYPED = 16, MAX_STEPS_PER_FRAME = 4;

const down = new Set();
const mouse = { x: -1, y: -1, held: false };
// What has happened since the game last played a step.
const nothing = () => ({ pressed: new Set(), repeated: new Set(), clicked: false, wheel: 0, typed: [] });
let pending = nothing();
let isTyping = false;

// With ?test in the address, scripts can set testHooks.level = 1 (enter the first world), testHooks.moveTo = [x, y] (put
// the heroes there) and read testHooks.audio().
const testHooks = new URLSearchParams(location.search).has('test') ? (window.testHooks = { audio: audioState }) : null;

const keyOf = (event) => KEYS.indexOf(event.code === 'NumpadEnter' ? 'Enter' : event.code);
window.addEventListener('keydown', (event) => {
  wakeAudio();
  if (event.metaKey || event.ctrlKey || event.isComposing) return;
  const key = keyOf(event);
  if (key < 0) return;
  if (!event.repeat) { pending.pressed.add(key); down.add(key); }
  pending.repeated.add(key);
  // while typing, letters go to the text field; otherwise the browser gets nothing (Tab, arrows, space…)
  const isLetter = event.key.length === 1 || event.key === 'Dead';
  if (!isTyping || !isLetter) event.preventDefault();
});
window.addEventListener('keyup', (event) => {
  down.delete(keyOf(event));
  if (event.key === 'Meta') down.clear();      // macOS does not report keys released while Command is down
});
window.addEventListener('blur', () => { down.clear(); mouse.held = false; });

function moveMouse(event) { mouse.x = event.clientX; mouse.y = event.clientY; }
window.addEventListener('pointermove', moveMouse);
window.addEventListener('pointerdown', (event) => {
  wakeAudio();
  moveMouse(event);
  if (event.button === 0) { pending.clicked = true; mouse.held = true; }
  event.preventDefault();
});
window.addEventListener('pointerup', () => { mouse.held = false; });
window.addEventListener('mousedown', (event) => event.preventDefault());       // keeps the focus where it is
window.addEventListener('wheel', (event) => {
  const lines = event.deltaY / (event.deltaMode ? 3 : 100);
  pending.wheel -= Math.max(-3, Math.min(3, lines));
  event.preventDefault();
}, { passive: false });

function takeTypedText() {
  for (const letter of typingField.value) if (pending.typed.length < MAX_TYPED) pending.typed.push(letter.codePointAt(0));
  typingField.value = '';
}
typingField.addEventListener('input', (event) => { if (!event.isComposing) takeTypedText(); });
typingField.addEventListener('compositionend', takeTypedText);
// Sends the keyboard to the hidden text field while the players write a name or a search.
export function setTyping(on) {
  if (on !== isTyping) { isTyping = on; typingField.value = ''; }
  const target = on ? typingField : canvas;
  if (document.activeElement !== target) target.focus({ preventScroll: true });
}

// How many steps of 1/60 s to play now.
let last = performance.now() / 1000, late = 0;
function stepsToPlay() {
  const now = performance.now() / 1000, dt = now - last;
  last = now;
  // a 60 Hz screen gives exactly one step each time; elsewhere, catch up
  if (Math.abs(dt - 1 / 60) < 0.003) { late = 0; return 1; }
  late += dt;
  const steps = Math.floor(late * 60);
  late -= steps / 60;
  if (steps <= MAX_STEPS_PER_FRAME) return steps;
  late = 0;
  return MAX_STEPS_PER_FRAME;
}
export function restartClock() { last = performance.now() / 1000; }

function writeCurrentState(out, loaded) {
  const box = canvas.getBoundingClientRect(), ratio = canvas.width / box.width;
  KEYS.forEach((_, i) => { out[INPUT.DOWN + i] = down.has(i) ? 1 : 0; });
  out[INPUT.MOUSE_X] = ((mouse.x - box.left) * ratio - viewport.marginX) / viewport.scale;
  out[INPUT.MOUSE_Y] = ((mouse.y - box.top) * ratio - viewport.marginY) / viewport.scale;
  out[INPUT.HELD] = mouse.held ? 1 : 0;
  out[INPUT.LOADED] = loaded;
  out[INPUT.FULLSCREEN] = document.fullscreenElement ? 1 : 0;
  out[INPUT.CLOSE] = 0;
  out[INPUT.OVERSCAN] = viewport.overscan;
}
function writePending(out) {
  KEYS.forEach((_, i) => {
    out[INPUT.PRESSED + i] = pending.pressed.has(i) ? 1 : 0;
    out[INPUT.REPEATED + i] = pending.repeated.has(i) ? 1 : 0;
  });
  out[INPUT.CLICKED] = pending.clicked ? 1 : 0;
  out[INPUT.WHEEL] = pending.wheel;
  out[INPUT.TYPED_COUNT] = pending.typed.length;
  out.set(pending.typed, INPUT.TYPED);
  pending = nothing();
  out[INPUT.TEST_LEVEL] = testHooks?.level ?? 0;
  [out[INPUT.TEST_X], out[INPUT.TEST_Y]] = testHooks?.moveTo ?? [0, 0];
  if (testHooks) testHooks.level = testHooks.moveTo = undefined;
}

export const inputHost = {
  // Starts a frame: gives the players' input and moves picture loading forward. Returns how many steps of 1/60 s to play.
  host_begin_frame(address) {
    updateViewport();
    setGlyphDensity(viewport.scale);
    const loaded = advanceTextures(), steps = stepsToPlay();
    const out = floatsAt(address, INPUT.SIZE);
    writeCurrentState(out, loaded);
    if (steps > 0) writePending(out);          // otherwise it waits: a key pressed between two steps is not lost
    return steps;
  },
  host_set_hand_cursor(hand) { canvas.style.cursor = hand ? 'pointer' : 'default'; },
  host_toggle_fullscreen() {
    if (document.fullscreenElement) { document.exitFullscreen(); return; }
    // the game uses Escape: hold it for the game where the browser allows it
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape']).catch(() => {}), () => {});
  },
};
