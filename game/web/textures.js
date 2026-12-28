// Pictures: fetched several at a time, then sent to the graphics card a few at each frame.
import { gl, showMessage, hideMessage } from './page.js';
import { bytesAt, cStringAt } from './memory.js';

const IDLE = 0, REQUESTED = 1, LOADING = 2, DECODED = 3, READY = 4;
const KEEP_PIXELS = 1, REPEAT = 2, SMOOTH = 4;
const MAX_DOWNLOADS = 12, UPLOAD_BYTES_PER_FRAME = 24e6;

const slots = [];              // the pictures of the game, then the bitmaps it makes itself
let downloads = 0, failures = 0;

// source: a bitmap, or bytes already multiplied by alpha.
export function uploadTexture(source, w, h, { repeats = false, smooth = false } = {}) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  if (source instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
// The texture of a slot, or null while it is not ready.
export const textureOf = (index) => slots[index].state === READY ? slots[index].texture : null;

function premultipliedPixels(bitmap) {
  const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
  for (let i = 0; i < pixels.length; i += 4) {
    const alpha = pixels[i + 3];
    if (alpha < 255) for (let k = 0; k < 3; k++) pixels[i + k] = Math.round(pixels[i + k] * alpha / 255);
  }
  return pixels;
}
async function download(slot) {
  slot.state = LOADING;
  downloads++;
  try {
    const response = await fetch('assets/' + slot.file);
    if (!response.ok) throw new Error(response.status);
    slot.bitmap = await createImageBitmap(await response.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    slot.state = slot.wanted ? DECODED : IDLE;
    if (!slot.wanted) slot.bitmap.close();
    if (failures) { failures = 0; hideMessage(); }
  } catch {
    // the connection dropped: try again, less and less often
    failures++;
    if (failures > 3) showMessage('Il manque des images : la connexion a dû se couper. Le jeu réessaie tout seul.');
    setTimeout(() => { slot.state = IDLE; }, Math.min(8000, 500 * failures));
  }
  downloads--;
}
function upload(slot) {
  const { bitmap } = slot;
  slot.texture = uploadTexture(bitmap, bitmap.width, bitmap.height, slot);
  if (slot.keepsPixels) slot.pixels = premultipliedPixels(bitmap);
  const size = bitmap.width * bitmap.height * 4;
  bitmap.close();
  slot.bitmap = null;
  slot.state = READY;
  return size;
}
// Moves loading forward. Returns the share of the wanted pictures that are ready.
export function advanceTextures() {
  let wanted = 0, ready = 0, uploaded = 0;
  for (const slot of slots) {
    if (!slot.file || !slot.wanted) continue;
    wanted++;
    if (slot.state === DECODED && uploaded < UPLOAD_BYTES_PER_FRAME) uploaded += upload(slot);
    if (slot.state === IDLE) slot.state = REQUESTED;
    if (slot.state === REQUESTED && downloads < MAX_DOWNLOADS) download(slot);
    if (slot.state === READY) ready++;
  }
  return wanted ? ready / wanted : 1;
}

export const textureHost = {
  host_register_picture(file, options) {
    return slots.push({
      file: cStringAt(file), state: IDLE, wanted: false,
      keepsPixels: !!(options & KEEP_PIXELS), repeats: !!(options & REPEAT), smooth: !!(options & SMOOTH),
    }) - 1;
  },
  host_want_picture(index, wanted) {
    const slot = slots[index];
    slot.wanted = !!wanted;
    if (wanted) return;
    if (slot.state === READY) gl.deleteTexture(slot.texture);
    if (slot.state === DECODED) slot.bitmap.close();
    if (slot.state !== LOADING) slot.state = IDLE;
    slot.pixels = slot.bitmap = slot.texture = null;
  },
  host_is_picture_ready: (index) => slots[index].state === READY ? 1 : 0,
  host_read_pixels(index, address, size) {
    const { pixels } = slots[index];
    if (pixels?.length !== size) return 0;
    bytesAt(address, size).set(pixels);
    return 1;
  },
  host_upload_bitmap(w, h, address, size) {
    const texture = uploadTexture(bytesAt(address, size).slice(), w, h, { smooth: w > 1 && h > 1 });
    return slots.push({ state: READY, texture }) - 1;
  },
};
