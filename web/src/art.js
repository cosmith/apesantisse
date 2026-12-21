// Les vraies images du jeu (générées pour Apesantisse) et comment les découper.
// Si une image manque, le jeu utilise les formes provisoires de assets.js.

// Univers dont les images sont prêtes. Ajouter l'univers ici quand ses images arrivent.
export const ART_READY = ['ciel', 'volcans', 'espace', 'sous_terre', 'mer', 'glace', 'jungle', 'chateau', 'bonbons', 'ville'];

// Images communes, chargées une fois au démarrage.
export const COMMON = {
  sheets256: [
    { key: 'hero_garcon',  file: 'assets/heros/heros_garcon_A.webp' },
    { key: 'hero_fille',   file: 'assets/heros/heros_fille_A.webp' },
    { key: 'heroB_garcon', file: 'assets/heros/heros_garcon_B.webp' },
    { key: 'heroB_fille',  file: 'assets/heros/heros_fille_B.webp' },
    { key: 'effets',       file: 'assets/objets/effets.webp' },
    { key: 'portraits',    file: 'assets/heros/heros_portraits.webp' },   // 4x2 cases (réduites à 256)
  ],
  sheets512: [
    { key: 'boss_magicien', file: 'assets/monstres/boss_magicien.webp' }, // 3x2 cases de 512
  ],
  sheets128: [
    { key: 'icones',  file: 'assets/objets/icones_1.webp' },             // 8x8 cases de 128
    { key: 'icones2', file: 'assets/objets/icones_2.webp' },             // 8x6 cases de 128
  ],
};

// Rôles des images de plateformes et de décor d'un univers : <art>_<rôle>.webp
const ROLES = ['nuage_grand', 'nuage_moyen', 'nuage_petit', 'rocher', 'passerelle', 'poteau_gauche', 'poteau_droit', 'arbre', 'souche'];
export const DECOR = { ciel: ['ciel_maison', 'ciel_caisse', 'ciel_chaise'] };
const decorKeys = (art) => DECOR[art] || [1, 2, 3].map(i => `${art}_deco_${i}`);

// Ligne de marche de chaque image (part de la hauteur de l'image, mesurée sur les images).
export const PLATFORM_LINE = {
  ciel_nuage_grand: 0.10, ciel_nuage_moyen: 0.08, ciel_nuage_petit: 0.10, ciel_rocher: 0.15, ciel_passerelle: 0.39,
  volcans_nuage_grand: 0.092, volcans_nuage_moyen: 0.06, volcans_nuage_petit: 0.105, volcans_rocher: 0.10, volcans_passerelle: 0.39,
  espace_nuage_grand: 0.085, espace_nuage_moyen: 0.109, espace_nuage_petit: 0.192, espace_rocher: 0.152, espace_passerelle: 0.40,
  sous_terre_nuage_grand: 0.206, sous_terre_nuage_moyen: 0.177, sous_terre_nuage_petit: 0.238, sous_terre_rocher: 0.10, sous_terre_passerelle: 0.30,
  mer_nuage_grand: 0.254, mer_nuage_moyen: 0.204, mer_nuage_petit: 0.21, mer_rocher: 0.08, mer_passerelle: 0.42,
  glace_nuage_grand: 0.225, glace_nuage_moyen: 0.252, glace_nuage_petit: 0.329, glace_rocher: 0.05, glace_passerelle: 0.43,
  jungle_nuage_grand: 0.224, jungle_nuage_moyen: 0.164, jungle_nuage_petit: 0.24, jungle_rocher: 0.10, jungle_passerelle: 0.34,
  chateau_nuage_grand: 0.321, chateau_nuage_moyen: 0.263, chateau_nuage_petit: 0.302, chateau_rocher: 0.302, chateau_passerelle: 0.40,
  bonbons_nuage_grand: 0.157, bonbons_nuage_moyen: 0.168, bonbons_nuage_petit: 0.193, bonbons_rocher: 0.10, bonbons_passerelle: 0.22,
  ville_nuage_grand: 0.153, ville_nuage_moyen: 0.188, ville_nuage_petit: 0.254, ville_rocher: 0.254, ville_passerelle: 0.30,
};
// Point d'accroche vertical des arbres et souches (où sont les racines).
export const TREE_ORIGIN = {
  ciel: { arbre: 0.64, souche: 0.55 }, volcans: { arbre: 0.75, souche: 0.55 }, espace: { arbre: 0.85, souche: 0.6 },
  sous_terre: { arbre: 0.72, souche: 0.55 }, mer: { arbre: 0.75, souche: 0.55 },
  glace: { arbre: 0.9, souche: 0.5 }, jungle: { arbre: 0.8, souche: 0.7 }, chateau: { arbre: 0.85, souche: 0.7 },
  bonbons: { arbre: 0.85, souche: 0.6 }, ville: { arbre: 0.92, souche: 0.85 },
};

// Images d'un univers, à charger au début du niveau.
// Images de décor réellement présentes (certains univers n'ont pas de poteaux, ni de boss pour la ville).
const PLATFORM_FILES = new Set(["bonbons_arbre", "bonbons_deco_1", "bonbons_deco_2", "bonbons_deco_3", "bonbons_nuage_grand", "bonbons_nuage_moyen", "bonbons_nuage_petit", "bonbons_passerelle", "bonbons_rocher", "bonbons_souche", "chateau_arbre", "chateau_deco_1", "chateau_deco_2", "chateau_deco_3", "chateau_nuage_grand", "chateau_nuage_moyen", "chateau_nuage_petit", "chateau_passerelle", "chateau_rocher", "chateau_souche", "ciel_arbre", "ciel_caisse", "ciel_chaise", "ciel_maison", "ciel_nuage_grand", "ciel_nuage_moyen", "ciel_nuage_petit", "ciel_passerelle", "ciel_poteau_droit", "ciel_poteau_gauche", "ciel_rocher", "ciel_souche", "espace_arbre", "espace_deco_1", "espace_deco_2", "espace_deco_3", "espace_nuage_grand", "espace_nuage_moyen", "espace_nuage_petit", "espace_passerelle", "espace_poteau_droit", "espace_poteau_gauche", "espace_rocher", "espace_souche", "glace_arbre", "glace_deco_1", "glace_deco_2", "glace_deco_3", "glace_nuage_grand", "glace_nuage_moyen", "glace_nuage_petit", "glace_passerelle", "glace_rocher", "glace_souche", "jungle_arbre", "jungle_deco_1", "jungle_deco_2", "jungle_deco_3", "jungle_nuage_grand", "jungle_nuage_moyen", "jungle_nuage_petit", "jungle_passerelle", "jungle_rocher", "jungle_souche", "mer_arbre", "mer_deco_1", "mer_deco_2", "mer_deco_3", "mer_nuage_grand", "mer_nuage_moyen", "mer_nuage_petit", "mer_passerelle", "mer_poteau_droit", "mer_poteau_gauche", "mer_rocher", "mer_souche", "sous_terre_arbre", "sous_terre_deco_1", "sous_terre_deco_2", "sous_terre_deco_3", "sous_terre_nuage_grand", "sous_terre_nuage_moyen", "sous_terre_nuage_petit", "sous_terre_passerelle", "sous_terre_poteau_droit", "sous_terre_poteau_gauche", "sous_terre_rocher", "sous_terre_souche", "ville_arbre", "ville_deco_1", "ville_deco_2", "ville_deco_3", "ville_nuage_grand", "ville_nuage_moyen", "ville_nuage_petit", "ville_passerelle", "ville_rocher", "ville_souche", "volcans_arbre", "volcans_deco_1", "volcans_deco_2", "volcans_deco_3", "volcans_nuage_grand", "volcans_nuage_moyen", "volcans_nuage_petit", "volcans_passerelle", "volcans_poteau_droit", "volcans_poteau_gauche", "volcans_rocher", "volcans_souche"]);
const NO_BOSS_SHEET = ['ville'];

export function loadUniverseArt(scene, art) {
  if (!ART_READY.includes(art)) return;
  const L = scene.load, has = (k) => scene.textures.exists(k);
  for (let i = 1; i <= 4; i++) if (!has(`fond_${art}_${i}`)) L.image(`fond_${art}_${i}`, `assets/decors/fond_${art}_${i}.webp`);
  if (!has('monstres_' + art)) L.spritesheet('monstres_' + art, `assets/monstres/monstres_${art}.webp`, { frameWidth: 256, frameHeight: 256 });
  if (!NO_BOSS_SHEET.includes(art) && !has('boss_' + art)) L.spritesheet('boss_' + art, `assets/monstres/boss_${art}.webp`, { frameWidth: 512, frameHeight: 512 });
  for (const k of [...ROLES.map(r => `${art}_${r}`), ...decorKeys(art)]) if (PLATFORM_FILES.has(k) && !has(k)) L.image(k, `assets/decors/plateformes/${k}.webp`);
}

// Ce qui est disponible pour un univers (null = formes provisoires).
export function universeArt(scene, art) {
  const has = (k) => scene.textures.exists(k);
  const k = (r) => (has(`${art}_${r}`) ? `${art}_${r}` : null);
  return {
    bg: [1, 2, 3, 4].every(i => has(`fond_${art}_${i}`)) ? [1, 2, 3, 4].map(i => `fond_${art}_${i}`) : null,
    grand: k('nuage_grand'), moyen: k('nuage_moyen'), petit: k('nuage_petit'), rocher: k('rocher'),
    passerelle: k('passerelle'), pg: k('poteau_gauche'), pd: k('poteau_droit'), arbre: k('arbre'), souche: k('souche'),
    decor: decorKeys(art).filter(has),
    monsters: has('monstres_' + art) ? 'monstres_' + art : null,
    boss: has('boss_' + art) ? 'boss_' + art : null,
    origin: TREE_ORIGIN[art] || { arbre: 0.64, souche: 0.55 },
  };
}

// Icônes : [planche, case]. icones = icones_1 (8x8), icones2 = icones_2 (8x6).
export const ICONS = {
  coin: ['icones', 0], wood: ['icones', 2], nail: ['icones', 4], nails: ['icones', 5], crystal: ['icones', 7], life: ['icones', 8], fly: ['icones', 9],
  planks: ['icones', 3], heart: ['icones', 14], star: ['icones', 15], hammer: ['icones', 20], saw: ['icones', 21], arrow: ['icones', 27],
  bridge: ['icones2', 0], ladder: ['icones2', 1], boat: ['icones2', 2], sail: ['icones2', 3], propeller: ['icones2', 4],
  spring: ['icones2', 6], lever: ['icones2', 8], crate: ['icones2', 9], chest: ['icones2', 11], padlock: ['icones2', 12],
  sack: ['icones2', 23], magnifier: ['icones2', 21], allCrystals: ['icones2', 34], lantern: ['icones2', 40], campfire: ['icones2', 43],
};
const ICON_FALLBACK = { coin: 'ico_coin', wood: 'ico_wood', crystal: 'ico_crystal', life: 'ico_potion_vie', fly: 'ico_potion_vol', heart: 'ico_heart' };

export function icon(scene, name) {
  const [sheet, f] = ICONS[name] || [];
  if (sheet && scene.textures.exists(sheet)) return [sheet, f];
  return [ICON_FALLBACK[name] || 'ico_crystal', undefined];
}
// Icône par planche + case ('i1' / 'i2', comme dans items.js).
export function iconRef(scene, ref) {
  const sheet = ref[0] === 'i2' ? 'icones2' : 'icones';
  return scene.textures.exists(sheet) ? [sheet, ref[1]] : ['ico_crystal', undefined];
}

export function loadCommonArt(scene) {
  const L = scene.load;
  const has = (k) => scene.textures.exists(k);
  COMMON.sheets256.forEach(s => !has(s.key) && L.spritesheet(s.key, s.file, { frameWidth: 256, frameHeight: 256 }));
  COMMON.sheets512.forEach(s => !has(s.key) && L.spritesheet(s.key, s.file, { frameWidth: 512, frameHeight: 512 }));
  COMMON.sheets128.forEach(s => !has(s.key) && L.spritesheet(s.key, s.file, { frameWidth: 128, frameHeight: 128 }));
  // la caisse à casser (il y en a dans tous les mondes)
  if (!has('caisse')) L.image('caisse', 'assets/decors/plateformes/ciel_caisse.webp');
}

export function makeCommonAnims(scene) {
  const A = scene.anims, T = scene.textures;
  const f = (key, a, b) => A.generateFrameNumbers(key, { start: a, end: b });
  if (T.exists('effets')) {
    [['fx_hit', 0], ['fx_puff', 6], ['fx_sparkle', 12], ['fx_magic', 18]].forEach(([k, s]) => {
      if (!A.exists(k)) A.create({ key: k, frames: f('effets', s, s + 5), frameRate: 18, repeat: 0 });
    });
  }
  for (const id of ['garcon', 'fille']) {
    const k = 'hero_' + id;
    if (T.exists(k) && T.get(k).frameTotal > 20 && !A.exists(k + '_walk')) {
      A.create({ key: k + '_walk', frames: f(k, 0, 5), frameRate: 12, repeat: -1 });
      A.create({ key: k + '_axe', frames: f(k, 12, 17), frameRate: 22, repeat: 0 });
      A.create({ key: k + '_idle', frames: f(k, 18, 21), frameRate: 4, repeat: -1 });
      A.create({ key: k + '_hurt', frames: f(k, 22, 23), frameRate: 6, repeat: -1 });
    }
    const kb = 'heroB_' + id;
    if (!T.exists(kb) || A.exists(kb + '_fly')) continue;
    A.create({ key: kb + '_fly', frames: f(kb, 0, 5), frameRate: 10, repeat: -1 });
    A.create({ key: kb + '_drink', frames: f(kb, 6, 11), frameRate: 12, repeat: 0 });
    A.create({ key: kb + '_bow', frames: f(kb, 12, 14), frameRate: 14, repeat: 0 });
    A.create({ key: kb + '_wand', frames: f(kb, 15, 17), frameRate: 14, repeat: 0 });
    A.create({ key: kb + '_lever', frames: f(kb, 18, 20), frameRate: 12, repeat: 0 });
  }
}

// Animations des monstres d'un univers (4 cases de mouvement par ligne).
export function makeMonsterAnims(scene, sheet) {
  const A = scene.anims;
  if (!sheet || !scene.textures.exists(sheet)) return;
  for (let row = 0; row < 4; row++) {
    const k = `${sheet}_${row}`;
    if (!A.exists(k)) A.create({ key: k, frames: A.generateFrameNumbers(sheet, { start: row * 6, end: row * 6 + 3 }), frameRate: 8, repeat: -1 });
  }
}
