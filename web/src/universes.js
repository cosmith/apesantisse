// Les 10 univers d'Apesantisse. Chaque univers a ses couleurs, ses monstres, son boss et un pouvoir.
// art : préfixe des images (fond_<art>_1..4, plateformes <art>_*, monstres_<art>, boss_<art>).
// Si une image manque, le jeu dessine des formes simples avec les couleurs de l'univers.

// Monstres : row = ligne de la planche monstres_<art> (4 cases de mouvement, attaque, KO).
// shape = forme provisoire (blob, flyer, big). facesLeft = l'image regarde vers la gauche.
const M = (name, row, o) => ({ name, row, hp: 10, damage: 5, speed: 80, flying: false, shape: 'blob', ...o });

export const UNIVERSES = [
  {
    id: 'ciel', name: 'Le Ciel', art: 'ciel', crystal: 24,
    sky: ['#24145a', '#5a3a9e', '#3fb6c6'], cloud: 0xcfc4f7, cloudTop: 0xf3efff, rock: 0x8a79b8, glow: 0x5ef0e0, bgShape: 'clouds',
    monsters: [
      M('Chauve-souris', 0, { hp: 20, damage: 6, speed: 100, flying: true, shape: 'flyer', color: 0x8a55c8 }),
      M('Nuage grognon', 1, { hp: 10, damage: 5, speed: 80, facesLeft: true, color: 0x8e92c9, body: [170, 120, 43, 75] }),
      M('Perroquet pirate', 2, { hp: 30, damage: 8, speed: 95, flying: true, shape: 'flyer', facesLeft: true, color: 0x4fd88a }),
      M('Ballon croqueur', 3, { hp: 40, damage: 10, speed: 55, shape: 'big', color: 0x6b6aa8, body: [130, 150, 63, 25] }),
    ],
    boss: { name: 'le Géant des Tempêtes', attacks: ['strike', 'rain'], color: 0xffe14d, word: 'éclairs' },
    power: { id: 'doubleSaut', name: 'Double saut', text: 'Appuyez deux fois sur saut pour sauter encore en l\'air !' },
    music: { root: 60, scale: [0, 2, 4, 7, 9], tempo: 100, wave: 'triangle' },
  },
  {
    id: 'volcans', name: 'Les Volcans', art: 'volcans', crystal: 25,
    sky: ['#2a0d12', '#7a2a1a', '#e2692a'], cloud: 0xd9a27a, cloudTop: 0xffd8a8, rock: 0x5a3a3a, glow: 0xff8a3a, bgShape: 'volcano',
    monsters: [
      M('Gluant de lave', 0, { hp: 20, damage: 6, speed: 70, color: 0xff7a2a }),
      M('Salamandre', 1, { hp: 25, damage: 7, speed: 110, facesLeft: true, color: 0xd9632a }),
      M('Rocher roulant', 2, { hp: 45, damage: 10, speed: 60, shape: 'big', color: 0x4a3a3a }),
      M('Chauve-souris de cendre', 3, { hp: 20, damage: 6, speed: 105, flying: true, shape: 'flyer', color: 0x3a3030 }),
    ],
    boss: { name: 'le Dragon de Lave', attacks: ['rain', 'wave'], color: 0xff7a2a, word: 'boules de feu' },
    power: { id: 'hacheFeu', name: 'Hache de feu', text: 'Vos coups de hache font plus mal (+5).' },
    music: { root: 57, scale: [0, 3, 5, 7, 10], tempo: 118, wave: 'sawtooth' },
  },
  {
    id: 'espace', name: "L'Espace", art: 'espace', crystal: 26,
    sky: ['#05051a', '#1a1050', '#3a2a8a'], cloud: 0x8a7ad8, cloudTop: 0xc9c0ff, rock: 0x4a4a62, glow: 0x7af0ff, bgShape: 'planet',
    monsters: [
      M('Petit martien', 0, { hp: 20, damage: 6, speed: 85, color: 0x8a7ae0 }),
      M('Astéroïde cornu', 1, { hp: 35, damage: 8, speed: 70, flying: true, shape: 'flyer', color: 0x4a4a62 }),
      M('Robot sonde', 2, { hp: 30, damage: 7, speed: 90, flying: true, shape: 'flyer', color: 0xd9a84a }),
      M('Méduse étoilée', 3, { hp: 25, damage: 6, speed: 60, flying: true, shape: 'flyer', color: 0x7ae0e0 }),
    ],
    boss: { name: 'la Pieuvre Cosmique', attacks: ['strike', 'rain'], color: 0x9ffcf2, word: 'comètes' },
    power: { id: 'superSaut', name: 'Super saut', text: 'Vous sautez plus haut qu\'avant !' },
    music: { root: 62, scale: [0, 2, 5, 7, 11], tempo: 84, wave: 'sine' },
  },
  {
    id: 'sous_terre', name: 'Sous la Terre', art: 'sous_terre', crystal: 27,
    sky: ['#120d0a', '#3a2a1a', '#5a7a4a'], cloud: 0xb8a878, cloudTop: 0xe8dca8, rock: 0x6a5a4a, glow: 0x5ef0a0, bgShape: 'stalactite',
    monsters: [
      M('Taupe mineuse', 0, { hp: 25, damage: 7, speed: 85, facesLeft: true, color: 0x7a5a3a }),
      M('Ver de terre', 1, { hp: 20, damage: 6, speed: 60, facesLeft: true, color: 0xe08a6a }),
      M('Araignée de cristal', 2, { hp: 30, damage: 8, speed: 110, color: 0x5a4a3a }),
      M('Champignon cracheur', 3, { hp: 35, damage: 8, speed: 50, shape: 'big', color: 0xc8b86a }),
    ],
    boss: { name: 'le Roi Taupe', attacks: ['wave', 'rain'], color: 0xb8a878, word: 'rochers' },
    power: { id: 'aimant', name: 'Aimant à trésors', text: 'L\'or et le bois viennent à vous de beaucoup plus loin.' },
    music: { root: 55, scale: [0, 2, 3, 7, 8], tempo: 92, wave: 'square' },
  },
  {
    id: 'mer', name: 'La Mer', art: 'mer', crystal: 28,
    sky: ['#0a2a4a', '#1a6a9a', '#7ad8e0'], cloud: 0xf0d8b0, cloudTop: 0xfff0d8, rock: 0x7ab8d8, glow: 0x9ffcf2, bgShape: 'wave',
    monsters: [
      M('Crabe grognon', 0, { hp: 25, damage: 7, speed: 90, color: 0xe0603a }),
      M('Poisson-globe', 1, { hp: 30, damage: 8, speed: 70, flying: true, shape: 'flyer', color: 0xf0c060 }),
      M('Anguille électrique', 2, { hp: 25, damage: 8, speed: 110, flying: true, shape: 'flyer', facesLeft: true, color: 0x3a9aa0 }),
      M('Méduse', 3, { hp: 20, damage: 6, speed: 60, flying: true, shape: 'flyer', color: 0x8ae0f0 }),
    ],
    boss: { name: 'la Pieuvre des Bulles', attacks: ['wave', 'strike'], color: 0x9ffcf2, word: 'jets d\'eau' },
    power: { id: 'regen', name: 'Bulle de soin', text: 'Vos PV remontent tout seuls, petit à petit.' },
    music: { root: 64, scale: [0, 2, 4, 7, 9], tempo: 96, wave: 'sine' },
  },
  {
    id: 'glace', name: 'La Glace', art: 'glace', crystal: 29,
    sky: ['#0a1a3a', '#3a6aa8', '#c8ecff'], cloud: 0xd8f0ff, cloudTop: 0xffffff, rock: 0x8ac8e8, glow: 0xb8f4ff, bgShape: 'iceberg',
    monsters: [
      M('Bonhomme de neige', 0, { hp: 25, damage: 7, speed: 70, color: 0xf0f4ff }),
      M('Pingouin glisseur', 1, { hp: 25, damage: 7, speed: 120, facesLeft: true, color: 0x2a3a5a }),
      M('Loup des neiges', 2, { hp: 35, damage: 9, speed: 110, facesLeft: true, color: 0xd8e8f8 }),
      M('Flocon grognon', 3, { hp: 20, damage: 6, speed: 90, flying: true, shape: 'flyer', color: 0xb8f4ff }),
    ],
    boss: { name: 'le Yéti des Neiges', attacks: ['strike', 'wave'], color: 0xb8f4ff, word: 'glaçons' },
    power: { id: 'vitesse', name: 'Pas glissés', text: 'Vous courez plus vite !' },
    music: { root: 67, scale: [0, 2, 4, 7, 11], tempo: 88, wave: 'triangle' },
  },
  {
    id: 'jungle', name: 'La Jungle', art: 'jungle', crystal: 30,
    sky: ['#0a2a1a', '#1a6a3a', '#8ad86a'], cloud: 0xb8e0a0, cloudTop: 0xe8ffd8, rock: 0x6a8a4a, glow: 0xd8ff6a, bgShape: 'tree',
    monsters: [
      M('Singe voleur', 0, { hp: 25, damage: 7, speed: 110, facesLeft: true, color: 0x9a6a3a }),
      M('Plante gloutonne', 1, { hp: 40, damage: 9, speed: 40, facesLeft: true, shape: 'big', color: 0x4aa83a }),
      M('Serpent', 2, { hp: 25, damage: 8, speed: 80, facesLeft: true, color: 0x5ab84a }),
      M('Scarabée cornu', 3, { hp: 40, damage: 9, speed: 70, facesLeft: true, color: 0x6a5a2a }),
    ],
    boss: { name: 'la Reine Tournesol', attacks: ['wave', 'rain'], color: 0xd8ff6a, word: 'graines' },
    power: { id: 'volLong', name: 'Ailes de colibri', text: 'Les potions de vol durent plus longtemps.' },
    music: { root: 59, scale: [0, 2, 4, 7, 9], tempo: 124, wave: 'square' },
  },
  {
    id: 'chateau', name: 'Le Château hanté', art: 'chateau', crystal: 31,
    sky: ['#0d0a1a', '#2a1a4a', '#5a4a7a'], cloud: 0x8a80a8, cloudTop: 0xc0b8e0, rock: 0x5a5470, glow: 0xa0ffd0, bgShape: 'tower',
    monsters: [
      M('Petit fantôme', 0, { hp: 20, damage: 6, speed: 80, flying: true, shape: 'flyer', color: 0xf0f0ff }),
      M('Armure hantée', 1, { hp: 40, damage: 9, speed: 65, color: 0x8a8a9a }),
      M('Chandelier', 2, { hp: 30, damage: 8, speed: 60, color: 0xd8b84a }),
      M('Livre croqueur', 3, { hp: 25, damage: 7, speed: 95, facesLeft: true, color: 0x8a5a3a }),
    ],
    boss: { name: 'le Comte Fantôme', attacks: ['strike', 'rain'], color: 0xa0ffd0, word: 'flammes vertes' },
    power: { id: 'peau', name: 'Peau de fantôme', text: 'Les monstres vous font moins mal.' },
    music: { root: 53, scale: [0, 1, 5, 7, 8], tempo: 80, wave: 'triangle' },
  },
  {
    id: 'bonbons', name: 'Le Monde des Bonbons', art: 'bonbons', crystal: 32,
    sky: ['#4a1a4a', '#c85aa8', '#ffc8e8'], cloud: 0xffc8e0, cloudTop: 0xffffff, rock: 0xff8ac8, glow: 0xfff06a, bgShape: 'candy',
    monsters: [
      M('Ourson gélifié', 0, { hp: 25, damage: 7, speed: 85, facesLeft: true, color: 0xff5a7a }),
      M('Sucette sauteuse', 1, { hp: 25, damage: 7, speed: 100, color: 0xff8ac8 }),
      M('Guimauve molle', 2, { hp: 35, damage: 8, speed: 55, facesLeft: true, color: 0xffd8f0 }),
      M('Soldat biscuit', 3, { hp: 35, damage: 9, speed: 80, facesLeft: true, color: 0xc88a5a }),
    ],
    boss: { name: 'la Reine Gâteau', attacks: ['rain', 'wave'], color: 0xff8ac8, word: 'bonbons' },
    power: { id: 'tourbillon', name: 'Coup tourbillon', text: 'Votre hache frappe devant ET derrière vous.' },
    music: { root: 65, scale: [0, 2, 4, 5, 7, 9], tempo: 130, wave: 'square' },
  },
  {
    id: 'ville', name: 'La Ville', final: true, art: 'ville', crystal: 33,
    sky: ['#1a1a3a', '#4a4a8a', '#f0a86a'], cloud: 0xc8c8d8, cloudTop: 0xf0f0ff, rock: 0x7a7a8a, glow: 0xffe27a, bgShape: 'building',
    monsters: [
      M('Pigeon voleur', 0, { hp: 20, damage: 6, speed: 105, flying: true, shape: 'flyer', facesLeft: true, color: 0x8a8a9a }),
      M('Poubelle grognon', 1, { hp: 45, damage: 10, speed: 50, shape: 'big', color: 0x5a8a5a }),
      M('Taxi fou', 2, { hp: 35, damage: 10, speed: 150, facesLeft: true, color: 0xf0c020 }),
      M('Robot balayeur', 3, { hp: 30, damage: 8, speed: 80, color: 0x8a9aa8 }),
    ],
    boss: { name: 'Gravélius le Flottant', sheet: 'boss_magicien', attacks: ['strike', 'rain', 'wave'], color: 0xc8a0ff, word: 'sortilèges', final: true },
    power: null,
    music: { root: 60, scale: [0, 3, 5, 7, 10], tempo: 112, wave: 'sawtooth' },
  },
];

export const byId = (id) => UNIVERSES.find(u => u.id === id);

// La Ville est le dernier univers : Gravélius le Flottant, le magicien qui a volé la pesanteur, s'y cache.
// Elle s'ouvre quand les 9 autres cristaux sont trouvés.

// Monstre : clé « univers:ligne ». Les anciens noms du niveau du ciel restent valables.
export const MONSTER_ALIASES = { chauveorage: 'ciel:0', piquenuage: 'ciel:1', perroquet: 'ciel:2', grognuage: 'ciel:3' };

export function monsterType(key) {
  const k = MONSTER_ALIASES[key] || key;
  const [uid, row] = k.split(':');
  const u = byId(uid);
  return { ...u.monsters[+row], key: k, universe: u };
}
