// Les vraies images du jeu (générées pour Apesantisse) et comment les découper.
// Si une image manque, le jeu utilise les formes provisoires de placeholders.js.
import { HEROES } from './config.js';
import { ICON_SHEETS, ICON_SIZE } from './icons.js';
import { PLACES } from './worldmap.js';

// ---------- Images communes, chargées une fois au démarrage
// Planches : clé, fichier, largeur et hauteur d'une case (carrée si une seule valeur).
const COMMON_SHEETS = [
  ...HEROES.flatMap(({ id }) => [
    ['hero_' + id, `assets/heros/heros_${id}_A.webp`, 256],
    ['heroB_' + id, `assets/heros/heros_${id}_B.webp`, 256],
    ['carte_hero_' + id, `assets/ui/carte/heros_carte_${id}.webp`, 432, 384],   // sur son petit nuage, pour la carte du monde
  ]),
  ['effets', 'assets/objets/effets.webp', 256],
  ['portraits', 'assets/heros/heros_portraits.webp', 256],
  ['boss_magicien', 'assets/monstres/boss_magicien.webp', 512],
  ...Object.values(ICON_SHEETS).map(s => [s.key, s.file, ICON_SIZE]),
  ['plume_ui', 'assets/ui/plume.webp', 256],
  ['marchand', 'assets/ui/marchand.webp', 320],
];
const COMMON_IMAGES = [
  ['caisse', 'assets/decors/plateformes/ciel_caisse.webp'],   // la caisse à casser : il y en a dans tous les mondes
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
// posts : l'univers a des poteaux de passerelle. decor : ses trois images de décor, si ce n'est pas deco_1, deco_2 et deco_3.
const UNIVERSE_ART = {
  ciel:       { walk: [0.10, 0.08, 0.10, 0.15, 0.39], tree: 0.64, stump: 0.55, posts: true, decor: ['maison', 'caisse', 'chaise'] },
  volcans:    { walk: [0.092, 0.06, 0.105, 0.10, 0.39], tree: 0.75, stump: 0.55, posts: true },
  espace:     { walk: [0.085, 0.109, 0.192, 0.152, 0.40], tree: 0.85, stump: 0.6, posts: true },
  sous_terre: { walk: [0.206, 0.177, 0.238, 0.10, 0.30], tree: 0.72, stump: 0.55, posts: true },
  mer:        { walk: [0.254, 0.204, 0.21, 0.08, 0.42], tree: 0.75, stump: 0.55, posts: true },
  glace:      { walk: [0.225, 0.252, 0.329, 0.05, 0.43], tree: 0.9, stump: 0.5 },
  jungle:     { walk: [0.224, 0.164, 0.24, 0.10, 0.34], tree: 0.8, stump: 0.7 },
  chateau:    { walk: [0.321, 0.263, 0.302, 0.302, 0.40], tree: 0.85, stump: 0.7 },
  bonbons:    { walk: [0.157, 0.168, 0.193, 0.10, 0.22], tree: 0.85, stump: 0.6 },
  ville:      { walk: [0.153, 0.188, 0.254, 0.254, 0.30], tree: 0.92, stump: 0.85 },
};
const PIECES = ['nuage_grand', 'nuage_moyen', 'nuage_petit', 'rocher', 'passerelle', 'arbre', 'souche'];
const POSTS = ['poteau_gauche', 'poteau_droit'];
const backgroundKeys = (uid) => [1, 2, 3, 4].map(i => `fond_${uid}_${i}`);
const decorKeys = (uid) => (UNIVERSE_ART[uid].decor || ['deco_1', 'deco_2', 'deco_3']).map(n => `${uid}_${n}`);
const bossKey = (U) => U.boss.sheet || 'boss_' + U.id;

export function loadUniverseArt(scene, U) {
  const uid = U.id, roles = UNIVERSE_ART[uid].posts ? [...PIECES, ...POSTS] : PIECES;
  for (const k of backgroundKeys(uid)) loadImage(scene, k, `assets/decors/${k}.webp`);
  loadSheet(scene, 'monstres_' + uid, `assets/monstres/monstres_${uid}.webp`, 256);
  loadSheet(scene, bossKey(U), `assets/monstres/${bossKey(U)}.webp`, 512);
  for (const k of [...roles.map(r => `${uid}_${r}`), ...decorKeys(uid)]) loadImage(scene, k, `assets/decors/plateformes/${k}.webp`);
}

// Ce qui est disponible pour un univers (null = formes provisoires).
// Une pièce : { key, width, height, line }, où line est la hauteur (de 0 à 1) qu'on pose sur le point voulu du niveau.
export function universeArt(scene, U) {
  const uid = U.id, { walk, tree, stump } = UNIVERSE_ART[uid];
  const has = (k) => scene.textures.exists(k), orNull = (k) => (has(k) ? k : null);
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
    poteauGauche: piece('poteau_gauche', 0.8), poteauDroit: piece('poteau_droit', 0.8),
    arbre: piece('arbre', tree), souche: piece('souche', stump),
    decor: decorKeys(uid).filter(has),
    boss: orNull(bossKey(U)),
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
    const a = 'hero_' + id, b = 'heroB_' + id;
    makeAnim(scene, a + '_walk', a, 0, 5, 12, -1);
    makeAnim(scene, a + '_axe', a, 12, 17, 22);
    makeAnim(scene, a + '_idle', a, 18, 21, 4, -1);
    makeAnim(scene, a + '_hurt', a, 22, 23, 6, -1);
    makeAnim(scene, b + '_fly', b, 0, 5, 10, -1);
    makeAnim(scene, b + '_drink', b, 6, 11, 12);
    makeAnim(scene, b + '_bow', b, 12, 14, 14);
    makeAnim(scene, b + '_wand', b, 15, 17, 14);
    makeAnim(scene, b + '_lever', b, 18, 20, 12);
  }
}

// Monstres d'un univers : une ligne de 6 cases chacun, dont 4 de mouvement.
export function makeMonsterAnims(scene, uid) {
  const sheet = 'monstres_' + uid;
  for (let row = 0; row < 4; row++) makeAnim(scene, `${sheet}_${row}`, sheet, row * 6, row * 6 + 3, 8, -1);
}
