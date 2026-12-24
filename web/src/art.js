// Les vraies images du jeu (générées pour Apesantisse) et comment les découper.
// Si une image manque, le jeu utilise les formes provisoires de placeholders.js.
import { HEROES } from './config.js';
import { ICON_SHEETS, ICON_SIZE } from './icons.js';
import { PLACES } from './worldmap.js';
import { HERO_ANIMS, HERO_CELL } from './heroAnims.js';
import { creatureSheets, creatureAnims } from './entities/creature3d.js';

// ---------- Images communes, chargées une fois au démarrage
// Planches : clé, fichier, largeur et hauteur d'une case (carrée si une seule valeur).
const COMMON_SHEETS = [
  ...HEROES.flatMap(({ id }) => [
    ['hero_' + id, `assets/heros/heros_${id}_A.webp`, HERO_CELL],
    ['heroB_' + id, `assets/heros/heros_${id}_B.webp`, HERO_CELL],
    ['carte_hero_' + id, `assets/ui/carte/heros_carte_${id}.webp`, 432, 384],   // sur son petit nuage, pour la carte du monde
  ]),
  ['effets', 'assets/objets/effets.webp', 256],
  ['portraits', 'assets/heros/heros_portraits.webp', 256],
  ...Object.values(ICON_SHEETS).map(s => [s.key, s.file, ICON_SIZE]),
  ['plume_ui', 'assets/ui/plume_parle.webp', 192],              // dans la bulle de dialogue (planche expliquée dans ui/talker.js)
  ['marchand', 'assets/ui/marchand_etal.webp', 200],            // le marchand ambulant, derrière son étal
];
const COMMON_IMAGES = [
  ['caisse', 'assets/decors/plateformes/ciel_caisse.webp'],   // la caisse à casser, pour les univers qui n'ont pas la leur
  ['cadre', 'assets/ui/cadre_panneau.webp'],
  ['logo', 'assets/ui/titre_logo.webp'],
  ['carte_monde', 'assets/ui/carte_monde.webp'],              // la carte d'un seul tenant, si un des morceaux manque
  ...['carte_fond', 'passerelle', 'nuages_voile', 'drapeau_cristal', 'ile_village', ...PLACES.map(p => 'ile_' + p.id)]
    .map(k => [k, `assets/ui/carte/${k}.webp`]),
];

function loadSheet(scene, key, file, frameWidth, frameHeight = frameWidth) {
  if (!scene.textures.exists(key)) scene.load.spritesheet(key, file, { frameWidth, frameHeight });
}
function loadImage(scene, key, file) {
  if (!scene.textures.exists(key)) scene.load.image(key, file);
}

export function loadCommonArt(scene) {
  COMMON_SHEETS.forEach(s => loadSheet(scene, ...s));
  COMMON_IMAGES.forEach(s => loadImage(scene, ...s));
}

// ---------- Images d'un univers, chargées au début du niveau
// walk : ligne de marche (part de la hauteur de l'image, mesurée dessus) du grand nuage, du moyen, du petit, du rocher et de la passerelle.
// tree, stump : point d'accroche vertical de l'arbre et de la souche (où sont les racines).
// crate : l'univers a sa propre caisse à casser. decor : ses trois images de décor, si ce n'est pas deco_1, deco_2 et deco_3.
const UNIVERSE_ART = {
  ciel:       { walk: [0.089, 0.084, 0.095, 0.15, 0.62], tree: 0.97, stump: 0.95, decor: ['maison', 'caisse', 'chaise'] },
  volcans:    { walk: [0.091, 0.101, 0.099, 0.087, 0.81], tree: 0.97, stump: 0.95, crate: true },
  espace:     { walk: [0.087, 0.094, 0.094, 0.068, 0.22], tree: 0.97, stump: 0.95, crate: true },
  sous_terre: { walk: [0.058, 0.062, 0.065, 0.079, 0.5], tree: 0.97, stump: 0.95, crate: true },
  mer:        { walk: [0.071, 0.073, 0.074, 0.1, 0.33], tree: 0.97, stump: 0.95, crate: true },
  glace:      { walk: [0.061, 0.057, 0.061, 0.065, 0.19], tree: 0.97, stump: 0.95, crate: true },
  jungle:     { walk: [0.175, 0.113, 0.136, 0.115, 0.5], tree: 0.97, stump: 0.95, crate: true },
  chateau:    { walk: [0.059, 0.063, 0.06, 0.06, 0.8], tree: 0.97, stump: 0.95, crate: true },
  bonbons:    { walk: [0.059, 0.052, 0.053, 0.062, 0.25], tree: 0.97, stump: 0.95, crate: true },
  ville:      { walk: [0.153, 0.188, 0.254, 0.254, 0.30], tree: 0.92, stump: 0.85 },
};
const PIECES = ['nuage_grand', 'nuage_moyen', 'nuage_petit', 'rocher', 'passerelle', 'arbre', 'souche'];
const backgroundKeys = (uid) => [1, 2, 3, 4].map(i => `fond_${uid}_${i}`);
const decorKeys = (uid) => (UNIVERSE_ART[uid].decor || ['deco_1', 'deco_2', 'deco_3']).map(n => `${uid}_${n}`);

// Les images d'un univers prennent une centaine de Mo une fois ouvertes : en entrant dans un univers,
// on rend celles des autres, avec leurs animations. Elles sont rechargées si on y revient.
const universeKeys = new Map();   // univers -> les clés de ses images
function freeOtherUniverses(scene, uid) {
  for (const [other, keys] of universeKeys) {
    if (other === uid) continue;
    creatureAnims(other).forEach(([key]) => scene.anims.remove(key));
    keys.forEach(k => { if (scene.textures.exists(k)) scene.textures.remove(k); });
    universeKeys.delete(other);
  }
}

export function loadUniverseArt(scene, U) {
  const uid = U.id, pieces = [...PIECES.map(p => `${uid}_${p}`), ...decorKeys(uid)], sheets = creatureSheets(uid);
  if (UNIVERSE_ART[uid].crate) pieces.push(uid + '_caisse');
  freeOtherUniverses(scene, uid);
  for (const k of backgroundKeys(uid)) loadImage(scene, k, `assets/decors/${k}.webp`);
  for (const k of pieces) loadImage(scene, k, `assets/decors/plateformes/${k}.webp`);
  for (const s of sheets) loadSheet(scene, ...s);
  universeKeys.set(uid, [...backgroundKeys(uid), ...pieces, ...sheets.map(([key]) => key)]);
}

// Ce qui est disponible pour un univers (null = formes provisoires).
// Une pièce : { key, width, height, line }, où line est la hauteur (de 0 à 1) qu'on pose sur le point voulu du niveau.
export function universeArt(scene, U) {
  const uid = U.id, { walk, tree, stump } = UNIVERSE_ART[uid];
  const has = (k) => scene.textures.exists(k);
  const piece = (role, line) => {
    const key = `${uid}_${role}`;
    if (!has(key)) return null;
    const { width, height } = scene.textures.get(key).getSourceImage();
    return { key, width, height, line };
  };
  return {
    bg: backgroundKeys(uid).every(has) ? backgroundKeys(uid) : null,
    grand: piece('nuage_grand', walk[0]), moyen: piece('nuage_moyen', walk[1]), petit: piece('nuage_petit', walk[2]),
    rocher: piece('rocher', walk[3]), passerelle: piece('passerelle', walk[4]),
    arbre: piece('arbre', tree), souche: piece('souche', stump),
    decor: decorKeys(uid).filter(has),
  };
}
export const addPiece = (scene, x, y, piece) => scene.add.image(x, y, piece.key).setOrigin(0.5, piece.line);

// ---------- Animations
function makeAnim(scene, key, sheet, start, end, frameRate, repeat = 0) {
  const A = scene.anims;
  if (scene.textures.exists(sheet) && !A.exists(key)) A.create({ key, frames: A.generateFrameNumbers(sheet, { start, end }), frameRate, repeat });
}

export function makeCommonAnims(scene) {
  ['hit', 'puff', 'sparkle', 'magic'].forEach((name, row) => makeAnim(scene, 'fx_' + name, 'effets', row * 6, row * 6 + 5, 18));
  for (const { id } of HEROES) {
    for (const [name, [sheet, start, count, fps, loop]] of Object.entries(HERO_ANIMS)) {
      if (fps) makeAnim(scene, `hero_${id}_${name}`, (sheet === 'A' ? 'hero_' : 'heroB_') + id, start, start + count - 1, fps, loop ? -1 : 0);
    }
  }
}

// Les monstres et le boss d'un univers.
export function makeCreatureAnims(scene, uid) {
  creatureAnims(uid).forEach(a => makeAnim(scene, ...a));
}
