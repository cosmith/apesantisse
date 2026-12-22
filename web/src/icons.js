// Les icônes peintes : deux planches de cases carrées, 8 par ligne.
// Une icône se désigne par son nom ('coin') ou par sa planche et sa case (['i2', 34], comme dans items.js).
export const ICON_SIZE = 128;
export const ICON_SHEETS = {
  i1: { key: 'icones', file: 'assets/objets/icones_1.webp', rows: 8 },
  i2: { key: 'icones2', file: 'assets/objets/icones_2.webp', rows: 6 },
};

const ICONS = {
  coin: ['i1', 0], wood: ['i1', 2], plank: ['i1', 3], nail: ['i1', 4], crystal: ['i1', 7], life: ['i1', 8], fly: ['i1', 9],
  heart: ['i1', 14], star: ['i1', 15], hammer: ['i1', 20], arrow: ['i1', 27], boomerang: ['i1', 36],
  bridge: ['i2', 0], boat: ['i2', 2], sail: ['i2', 3], propeller: ['i2', 4], spring: ['i2', 6], lever: ['i2', 8],
  crate: ['i2', 9], chest: ['i2', 11], padlock: ['i2', 12], sack: ['i2', 23], allCrystals: ['i2', 34], lantern: ['i2', 40], campfire: ['i2', 43],
};
// Formes de placeholders.js, si les planches manquent (sinon : le cristal).
const FALLBACK = { coin: 'ico_coin', wood: 'ico_wood', life: 'ico_potion_vie', fly: 'ico_potion_vol', heart: 'ico_heart' };

export const iconRef = (what) => (typeof what === 'string' ? ICONS[what] : what);

// Texture et case d'une icône, pour Phaser.
function icon(scene, what) {
  const [sheet, frame] = iconRef(what), { key } = ICON_SHEETS[sheet];
  return scene.textures.exists(key) ? [key, frame] : [FALLBACK[what] || 'ico_crystal', undefined];
}
export const addIcon = (scene, x, y, what) => scene.add.image(x, y, ...icon(scene, what));
