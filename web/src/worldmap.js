// Carte du monde vue du ciel (image assets/ui/carte_monde, 3840 x 2160).
// Position de chaque lieu en pourcentage de la largeur et de la hauteur de l'image.
// label : décalage vertical de l'étiquette du nom (en pixels de la carte).
export const WORLD_W = 3840, WORLD_H = 2160;

export const PLACES = [
  { id: 'ciel',       x: 13, y: 22, label: 230 },
  { id: 'volcans',    x: 41, y: 26, label: 260 },
  { id: 'espace',     x: 63, y: 19, label: 210 },
  { id: 'glace',      x: 87, y: 26, label: 260 },
  { id: 'sous_terre', x: 28, y: 43, label: 230 },
  { id: 'atelier',    x: 54, y: 41, label: 230, name: "L'atelier" },
  { id: 'mer',        x: 11, y: 58, label: 240 },
  { id: 'marche',     x: 40, y: 59, label: 200, name: 'Le marché' },
  { id: 'jungle',     x: 72, y: 48, label: 260 },
  { id: 'chateau',    x: 89, y: 63, label: 240 },
  { id: 'bonbons',    x: 73, y: 81, label: 220 },
  { id: 'ville',      x: 27, y: 76, label: 250 },
];

// Village de départ (au centre), où arrivent les héros au début.
export const START = { x: 55, y: 69 };

export const px = (p) => ({ x: p.x / 100 * WORLD_W, y: p.y / 100 * WORLD_H });

// Déblocage au fur et à mesure : gagner un monde ouvre les mondes indiqués.
// Le Ciel est ouvert dès le début ; la Ville s'ouvre avec les 9 autres cristaux.
export const UNLOCKS = {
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

// Passerelles dessinées entre deux îles ouvertes (le village, le marché et l'atelier sont toujours ouverts).
export const BRIDGES = [
  ['village', 'marche'], ['village', 'atelier'], ['village', 'jungle'], ['village', 'bonbons'],
  ['marche', 'sous_terre'], ['marche', 'ville'], ['atelier', 'volcans'],
  ['ciel', 'sous_terre'], ['ciel', 'volcans'], ['sous_terre', 'mer'], ['volcans', 'espace'],
  ['espace', 'glace'], ['glace', 'jungle'], ['jungle', 'chateau'], ['chateau', 'bonbons'],
];
// Taille et point d'ancrage des images d'îles (assets/ui/carte/ile_*.webp, 850 px de large).
export const ISLAND_SCALE = 0.68, ISLAND_ORIGIN_Y = 0.42;
