// Des lettres en pâte à modeler, pour les titres : posées une par une, un peu de travers, puis gonflées
// et éclairées d'en haut à gauche, comme les pièces de l'interface. Rend un canvas, à poser dans le jeu ou dans une page.
import { TITLE_FONT } from '../config.js';

const LIGHT = [-0.4, -0.6, 0.69], SHADOW = 'rgba(28,12,62,.5)';
const rgb = (css) => [1, 3, 5].map(i => parseInt(css.slice(i, i + 2), 16));

// Flou par moyennes glissantes (le filtre des canvas n'existe pas partout).
function blur(a, w, h, r) {
  let from = a, to = new Float32Array(a.length);
  const pass = (n, m, stepIn, stepOut) => {
    for (let j = 0; j < m; j++) {
      let sum = 0;
      const at = (i) => from[j * stepOut + Math.min(n - 1, Math.max(0, i)) * stepIn];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { to[j * stepOut + i * stepIn] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    [from, to] = [to, from === a ? new Float32Array(a.length) : from];
  };
  for (let k = 0; k < 3; k++) { pass(w, h, 1, w); pass(h, w, w, 1); }
  return from;
}

// À combien de pixels du bord se trouve chaque point (0 en dehors des lettres).
function depths(px, w, h) {
  const d = new Float32Array(w * h), D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = px[i * 4 + 3] > 127 ? 1e6 : 0;
  const sweep = (y, x, s) => {
    const i = y * w + x;
    if (d[i]) d[i] = Math.min(d[i], d[i - s] + 1, d[i - s * w] + 1, d[i - s * w - 1] + D, d[i - s * w + 1] + D);
  };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) sweep(y, x, 1);
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) sweep(y, x, -1);
  return d;
}

function clayLetters(text, size, color) {
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d', { willReadFrequently: true });
  const font = `800 ${size}px ${TITLE_FONT}`, pad = Math.ceil(size * 0.32), gap = size * 0.055;
  c.font = font;
  const chars = [...text], widths = chars.map(ch => c.measureText(ch).width + gap);
  const w = canvas.width = Math.ceil(widths.reduce((a, b) => a + b, 0)) + 2 * pad, h = canvas.height = Math.ceil(size * 1.25) + 2 * pad;
  Object.assign(c, { font, textAlign: 'center', textBaseline: 'middle', lineJoin: 'round', lineWidth: size * 0.085, fillStyle: '#fff', strokeStyle: '#fff' });
  let x0 = pad;
  chars.forEach((ch, i) => {
    c.save();
    c.translate(x0 + widths[i] / 2, h / 2 + size * 0.016 * Math.sin(i * 2.4 + 1));
    c.rotate(0.034 * Math.sin(i * 1.7 + text.length));
    c.fillText(ch, 0, 0); c.strokeText(ch, 0, 0);
    c.restore();
    x0 += widths[i];
  });
  const image = c.getImageData(0, 0, w, h), px = image.data;

  // l'épaisseur de la pâte : un profil rond, comme un boudin, puis un peu de lissage et de bosses
  const R = size * 0.095, round = depths(px, w, h).map(d => { const t = 1 - Math.min(1, d / R); return R * Math.sqrt(1 - t * t); });
  const thick = blur(round, w, h, Math.max(1, Math.round(size * 0.02)));
  const bump = (x, y) => Math.sin(x * 7.1 / size + 1.3 * Math.sin(y * 6.3 / size)) * Math.sin(y * 8.7 / size + 0.8 + 1.1 * Math.sin(x * 4.9 / size));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) thick[i] += size * 0.012 * bump(x, y);
  const base = rgb(color);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!px[i * 4 + 3]) continue;
      const nx = (thick[i - 1] - thick[i + 1]) / 2, ny = (thick[i - w] - thick[i + w]) / 2, n = 1 / Math.hypot(nx, ny, 1);
      const lit = Math.max(0, (nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) * n), shine = 14 * Math.pow(Math.max(0, (nx * -0.23 + ny * -0.35 + 0.91) * n), 24);
      const s = 0.62 + 0.52 * lit, deep = Math.max(0, 1 - s);   // deep : dans l'ombre, la couleur se réchauffe au lieu de noircir
      for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.min(255, base[k] * s * (1 - deep * [0.05, 0.35, 0.4][k]) + shine);
    }
  }
  c.clearRect(0, 0, w, h);
  const letters = document.createElement('canvas'); letters.width = w; letters.height = h;
  letters.getContext('2d').putImageData(image, 0, 0);
  // l'ombre des lettres sur ce qu'il y a derrière
  c.shadowColor = SHADOW; c.shadowBlur = size * 0.1; c.shadowOffsetY = size * 0.07;
  c.drawImage(letters, 0, 0);
  return canvas;
}

// Un titre dans le jeu, centré en (x, y).
export function title(scene, x, y, text, size = 80, color = '#f6bb45') {
  const key = `titre_${size}_${color}_${text}`;
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, clayLetters(text, size, color));
  return scene.add.image(x, y, key);
}

// Un titre dans une page : remplace le texte de « el » par les mêmes lettres en pâte, à la taille et à la couleur de son style.
// La police doit déjà être chargée. Les lettres sont faites deux fois plus grandes, pour rester nettes sur tous les écrans.
const headings = new Map();
export function clayHeading(el) {
  const text = el.textContent, { fontSize, color } = getComputedStyle(el), size = parseFloat(fontSize), key = `${size} ${color} ${text}`;
  if (!headings.has(key)) {
    const css = '#' + color.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');
    const c = clayLetters(text, size * 2, css);
    c.className = 'pate'; c.style.width = c.width / 2 + 'px'; c.style.setProperty('--deb', Math.ceil(size * 0.64) / 2 + 'px');
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', text);
    headings.set(key, c);
  }
  el.replaceChildren(headings.get(key));
}
