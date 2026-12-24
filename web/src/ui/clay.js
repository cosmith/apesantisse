// Les pièces de l'interface en pâte à modeler : panneaux, plaques, boutons, touches, barres.
// Chacune est une image modélisée en 3D, à une seule taille. Pour en obtenir une autre taille, on garde
// ses bouts intacts et on recoud des morceaux de son milieu, en fondu : rien n'est étiré.
import { canvasTex } from './canvas.js';
import { CLAY_PIECES } from './clayPieces.js';

export const clayFile = (name) => `assets/ui/pate/${name}.webp`;
const textureOf = (name) => 'pate_' + name;

export function loadClay(scene, names = Object.keys(CLAY_PIECES)) {
  names.forEach(n => { if (!scene.textures.exists(textureOf(n))) scene.load.image(textureOf(n), clayFile(n)); });
}

const FADE = 40;   // largeur du fondu entre deux morceaux, en pixels de l'image d'origine

// Les morceaux à poser le long d'un côté : « at », où commence chaque copie de l'image, et de a à b, la partie qu'on en voit.
// size : longueur voulue ; from : longueur de l'image ; end : bout à garder intact ; fade : fondu avec le morceau voisin.
function strips(size, from, end, fade) {
  if (size === from) return [{ at: 0, a: 0, b: size, fade }];
  const left = { at: 0, a: 0, b: from - end, fade }, right = { at: size - from, a: size - from + end, b: size, fade };
  const gap = size - 2 * (from - end);
  if (gap <= -fade) {   // deux morceaux suffisent : ils se rejoignent au milieu
    const f = Math.max(2, Math.min(fade, size - 2 * end));
    return [{ ...left, b: (size + f) / 2, fade: f }, { ...right, a: (size - f) / 2, fade: f }];
  }
  const room = from - 2 * end - fade, n = Math.ceil((gap + fade) / room), step = (gap + fade) / n;
  const middle = Array.from({ length: n }, (_, i) => {
    const a = left.b - fade + i * step;
    return { at: Math.round(a - end - (room - step) * ((i * 0.618) % 1)), a, b: a + step + fade, fade };
  });
  return [left, ...middle, right];
}

const spare = [];
function sheet(w, h) {
  const c = spare.pop() || document.createElement('canvas');
  c.width = Math.ceil(w); c.height = Math.ceil(h);
  return c;
}

// Pose les morceaux d'une image le long d'un axe et rend le tout sur un canvas.
function sew(source, w, h, list, along) {
  const out = sheet(w, h), o = out.getContext('2d');
  o.globalCompositeOperation = 'lighter';
  const alongX = along === 'x', last = list.length - 1;
  list.forEach(({ at, a, b, fade }, i) => {
    const bit = sheet(w, h), c = bit.getContext('2d');
    c.save(); c.beginPath();
    if (alongX) c.rect(a, 0, b - a, h); else c.rect(0, a, w, b - a);
    c.clip();
    c.drawImage(source, alongX ? at : 0, alongX ? 0 : at);
    c.restore();
    c.globalCompositeOperation = 'destination-in';
    const n = alongX ? w : h, g = alongX ? c.createLinearGradient(0, 0, n, 0) : c.createLinearGradient(0, 0, 0, n);
    const stop = (p, v) => g.addColorStop(Math.min(1, Math.max(0, p / n)), `rgba(0,0,0,${v})`);
    if (i > 0) { stop(a, 0); stop(a + fade, 1); } else stop(0, 1);
    if (i < last) { stop(b - fade, 1); stop(b, 0); } else stop(n, 1);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    o.drawImage(bit, 0, 0);
    spare.push(bit);
  });
  return out;
}

// Une pièce à la taille voulue : rend la clé de sa texture, qui déborde de « m » pixels tout autour pour l'ombre.
// Les capsules (sans endY) gardent leurs proportions : elles sont mises à la bonne hauteur, puis à la bonne longueur.
export function clayKey(scene, name, w, h) {
  const p = CLAY_PIECES[name], key = `pate_${name}_${w}x${h}`;
  if (scene.textures.exists(key)) return key;
  const k = p.endY ? 1 : h / p.h, m = clayMargin(name, h), W = Math.ceil(w) + 2 * m, H = Math.ceil(h) + 2 * m;
  return canvasTex(scene, key, W, H, (ctx) => {
    let image = scene.textures.get(textureOf(name)).getSourceImage(), sw = image.width, sh = image.height;
    if (k !== 1) {
      sw = Math.round(sw * k); sh = H;
      const small = sheet(sw, sh), c = small.getContext('2d');
      c.imageSmoothingQuality = 'high'; c.drawImage(image, 0, 0, sw, sh);
      image = small;
    }
    const row = sew(image, W, sh, strips(W, sw, Math.round((p.endX + p.m) * k), Math.round(FADE * k)), 'x');
    ctx.drawImage(p.endY ? sew(row, W, H, strips(H, sh, p.endY + p.m, FADE), 'y') : row, 0, 0);
    spare.length = 0;
  });
}

// De combien une pièce de hauteur h déborde de chaque côté.
export const clayMargin = (name, h) => { const p = CLAY_PIECES[name]; return Math.round(p.endY ? p.m : p.m * h / p.h); };

// Une pièce à sa propre taille, sans rien recoudre.
export const clayImage = (scene, x, y, name) => scene.add.image(x, y, textureOf(name));
