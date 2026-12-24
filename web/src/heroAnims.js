// Les animations des héros, les mêmes pour le garçon et la fille.
// Planches A et B (assets/heros/heros_<id>_A.webp et _B.webp) : 9 cases de 280 par ligne, le héros regarde vers la droite.
// [planche, première image, nombre d'images, images par seconde (0 : le jeu choisit l'image), en boucle]
export const HERO_ANIMS = {
  run: ['A', 0, 12, 30, true],
  jump: ['A', 12, 20, 0],           // 0 à 15 : du départ à la chute ; 16 à 19 : il plie les genoux en arrivant
  axe: ['A', 32, 10, 30],
  fly: ['A', 42, 12, 15, true],
  idle: ['A', 54, 12, 5, true],     // (la planche A finit par une marche lente de 16 images, qui ne sert pas encore)
  hurt: ['B', 0, 8, 20],
  drink: ['B', 8, 11, 20],
  bow: ['B', 19, 12, 30],
  wand: ['B', 31, 12, 30],
  lever: ['B', 43, 12, 27],
  stunned: ['B', 55, 12, 10, true],
  carry: ['B', 67, 8, 5, true],     // les bras levés : courte échelle, ou grand tronc porté à deux
  carryRun: ['B', 75, 12, 23, true],
};
export const HERO_CELL = 280;
