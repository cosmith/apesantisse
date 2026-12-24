// Carte du monde vue du ciel (image assets/ui/carte/carte_fond, 3840 x 2160).
// Position de chaque lieu en pourcentage de la largeur et de la hauteur de l'image.
// label : décalage vertical de l'étiquette du nom (en pixels de la carte).
// shop : un lieu où l'on achète ou fabrique (le mode de la fenêtre, ce qu'on lit sous son nom et sur l'invite).
import { UNIVERSES } from './universes.js';

export const WORLD_W = 3840, WORLD_H = 2160;

export const PLACES = [
  { id: 'ciel',       x: 13, y: 22, label: 210 },
  { id: 'volcans',    x: 41, y: 26, label: 250 },
  { id: 'espace',     x: 63, y: 19, label: 235 },
  { id: 'glace',      x: 87, y: 26, label: 225 },
  { id: 'sous_terre', x: 28, y: 43, label: 235 },
  { id: 'atelier',    x: 54, y: 41, label: 230, name: "L'atelier", shop: { mode: 'atelier', status: 'Fabriquer', verb: 'fabriquer' } },
  { id: 'mer',        x: 11, y: 58, label: 200 },
  { id: 'marche',     x: 40, y: 59, label: 220, name: 'Le marché', shop: { mode: 'market', status: 'Acheter', verb: 'acheter' } },
  { id: 'jungle',     x: 72, y: 48, label: 220 },
  { id: 'chateau',    x: 89, y: 63, label: 280 },
  { id: 'bonbons',    x: 73, y: 81, label: 250 },
  { id: 'ville',      x: 27, y: 76, label: 285 },
];

// Village de départ (au centre), où arrivent les héros au début.
export const START = { x: 55, y: 69 };

export const px = (p) => ({ x: p.x / 100 * WORLD_W, y: p.y / 100 * WORLD_H });

// Déblocage au fur et à mesure : gagner un monde ouvre les mondes indiqués.
// Le Ciel est ouvert dès le début ; la Ville s'ouvre avec les 9 autres cristaux.
const UNLOCKS = {
  ciel: ['sous_terre', 'volcans'],
  sous_terre: ['mer'],
  volcans: ['espace'],
  espace: ['glace'],
  glace: ['jungle'],
  jungle: ['chateau'],
  chateau: ['bonbons'],
};
// Quels mondes ouvrent celui-ci (pour dire aux joueurs où aller).
export const openedBy = (id) => Object.keys(UNLOCKS).filter(k => UNLOCKS[k].includes(id));
// Ce monde est-il ouvert, quand les mondes « done » sont gagnés ?
export function isOpen(u, done) {
  if (u.id === 'ciel' || done.includes(u.id)) return true;
  if (u.final) return UNIVERSES.every(x => x.final || done.includes(x.id));
  return done.some(id => (UNLOCKS[id] || []).includes(u.id));
}

// Passerelles dessinées entre deux îles ouvertes (le village, le marché et l'atelier sont toujours ouverts).
export const BRIDGES = [
  ['village', 'marche'], ['village', 'atelier'], ['village', 'jungle'], ['village', 'bonbons'],
  ['marche', 'sous_terre'], ['marche', 'ville'], ['atelier', 'volcans'],
  ['ciel', 'sous_terre'], ['ciel', 'volcans'], ['sous_terre', 'mer'], ['volcans', 'espace'],
  ['espace', 'glace'], ['glace', 'jungle'], ['jungle', 'chateau'], ['chateau', 'bonbons'],
];
// Taille et point d'ancrage des images d'îles (assets/ui/carte/ile_*.webp, 850 px de large).
export const ISLAND_SCALE = 0.68, ISLAND_ORIGIN_Y = 0.42;

// Le dessus de chaque île, mesuré sur son image (850 px de large) :
// [hauteur de l'image, rangée du bord du plateau, décalage du centre, demi-largeur du plateau].
// Sert à savoir si un héros survole une île (l'ombre de son nuage s'y pose) ou le vide.
const LAND = {
  atelier: [807, 447, 0, 418], bonbons: [998, 528, 0, 414], chateau: [984, 590, 1, 407], ciel: [724, 454, -1, 417],
  espace: [816, 409, 0, 416], glace: [784, 376, 0, 416], jungle: [765, 413, 1, 377], marche: [764, 399, -2, 416],
  mer: [693, 277, -1, 417], sous_terre: [820, 408, 0, 418], village: [749, 380, -2, 414], ville: [996, 603, 0, 417],
  volcans: [863, 453, 0, 416],
};
// Ellipse du dessus de l'île « id » posée en (x, y) sur la carte.
export function landOf(id, x, y) {
  const L = LAND[id];
  if (!L) return null;
  const rx = L[3] * ISLAND_SCALE * 0.94;
  return { x: x + L[2] * ISLAND_SCALE, y: y + (L[1] - ISLAND_ORIGIN_Y * L[0]) * ISLAND_SCALE, rx, ry: rx * 0.4 };
}
