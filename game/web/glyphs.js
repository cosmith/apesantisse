// Letters: drawn by the browser at the exact size they have on screen, and kept in large textures.
import { gl } from './page.js';
import { bytesAt, intsAt } from './memory.js';
import { uploadTexture } from './textures.js';

const WEIGHTS = [500, 700, 800], HEAVIEST = 800, PAGE_SIZE = 2048;
const pen = new OffscreenCanvas(512, 512).getContext('2d', { willReadFrequently: true });
const glyphs = new Map();      // null: nothing to draw (a space)
let pages = [], penX = 1, penY = 1, rowH = 0;
let density = 0;               // canvas pixels per game pixel

export const loadFonts = () => Promise.all(WEIGHTS.map(async (weight) => {
  document.fonts.add(await new FontFace('game' + weight, `url(fonts/game_${weight}.ttf)`).load());
}));

// Letters are made for one density: when the canvas changes size, they are all made again.
export function setGlyphDensity(pixelsPerUnit) {
  if (Math.abs(pixelsPerUnit - density) <= 0.001) return;
  density = pixelsPerUnit;
  for (const page of pages) gl.deleteTexture(page);
  pages = [];
  glyphs.clear();
  penX = penY = 1;
  rowH = 0;
}

// The coverage of a letter thickened by `grow` pixels on each side. x, y: its top left corner, from its baseline.
function render(weight, code, size, grow) {
  const text = String.fromCodePoint(code), font = `${size}px game${weight}`;
  pen.font = font;
  const box = pen.measureText(text), padding = Math.ceil(grow) + 1;
  const x = Math.floor(-box.actualBoundingBoxLeft) - padding, y = Math.floor(-box.actualBoundingBoxAscent) - padding;
  const w = Math.ceil(box.actualBoundingBoxRight) + padding - x, h = Math.ceil(box.actualBoundingBoxDescent) + padding - y;
  if (!(w > 0 && h > 0)) return null;
  if (pen.canvas.width < w || pen.canvas.height < h) {
    pen.canvas.width = Math.max(pen.canvas.width, w);
    pen.canvas.height = Math.max(pen.canvas.height, h);
  }
  pen.clearRect(0, 0, w, h);
  pen.font = font;             // resizing the canvas forgets it
  pen.fillStyle = pen.strokeStyle = '#fff';
  pen.lineJoin = 'round';
  pen.lineWidth = 2 * grow;
  pen.fillText(text, -x, -y);
  if (grow > 0) pen.strokeText(text, -x, -y);
  const rgba = pen.getImageData(0, 0, w, h).data;
  const coverage = Uint8Array.from({ length: w * h }, (_, i) => rgba[i * 4 + 3]);
  return { x, y, w, h, coverage };
}

function makeRoom(w, h) {
  if (penX + w + 1 > PAGE_SIZE) { penX = 1; penY += rowH + 1; rowH = 0; }
  if (!pages.length || penY + h + 1 > PAGE_SIZE) {
    pages.push(uploadTexture(new Uint8Array(PAGE_SIZE * PAGE_SIZE * 4), PAGE_SIZE, PAGE_SIZE));
    penX = penY = 1;
    rowH = 0;
  }
  rowH = Math.max(rowH, h);
}
function rasterize(code, style, size) {
  const outline = (style >> 2) / 4;
  const image = render(WEIGHTS[style & 3], code, size / 4 * density, outline / 2 * density);
  if (!image) return null;
  const { x, y, w, h, coverage } = image;
  makeRoom(w, h);
  const rgba = new Uint8Array(w * h * 4);
  coverage.forEach((value, i) => rgba.fill(value, i * 4, i * 4 + 4));
  const texture = pages[pages.length - 1];
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, penX, penY, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
  const glyph = {
    texture,
    x0: x / density, y0: y / density, x1: (x + w) / density, y1: (y + h) / density,
    u0: penX / PAGE_SIZE, v0: penY / PAGE_SIZE, u1: (penX + w) / PAGE_SIZE, v1: (penY + h) / PAGE_SIZE,
  };
  penX += w + 1;
  return glyph;
}
// style: weight (0 to 2) + 4 x outline in quarter pixels. size: in quarter pixels.
export function findGlyph(code, style, size) {
  const key = code + ',' + style + ',' + size;
  if (!glyphs.has(key)) glyphs.set(key, rasterize(code, style, size));
  return glyphs.get(key);
}

let measured = null;
export const glyphHost = {
  // A letter in the heaviest weight, thickened: the game models its titles from it. box: width, height, left, top.
  host_measure_glyph(code, size, grow, box) {
    measured = render(HEAVIEST, code, size, grow);
    intsAt(box, 4).set(measured ? [measured.w, measured.h, measured.x, measured.y] : [0, 0, 0, 0]);
    return measured ? measured.w * measured.h : 0;
  },
  host_read_glyph_pixels(address, size) { if (measured) bytesAt(address, size).set(measured.coverage); },
};
