// Les 10 univers d'Apesantisse. Chaque univers a ses monstres, son boss, son cristal et un pouvoir.
// id : aussi le préfixe de ses images (voir art.js). crystal : case de son cristal sur la 2e planche d'icônes.
// route : les morceaux du niveau, dans l'ordre (voir levels/generator.js) : hops (sauts), champ (arbres et monstres),
// tresor (tremplin et coffre), combat, bridge (passerelle), mover (rocher qui bouge), cliff (courte échelle), fly (vol),
// boat (bateau volant), duo (deux cristaux à frapper ensemble). Le Ciel est fait à la main (levels/sky1.js).
// final : la Ville est le dernier univers. Gravélius le Flottant, le magicien qui a volé la pesanteur, s'y cache ;
// elle s'ouvre quand les 9 autres cristaux sont trouvés.

// Monstres : row = numéro du monstre dans son univers ; son modèle 3D est à '<id>:<row>' dans creatures3d.js, celui du boss à '<id>:boss'.
const M = (name, row, o) => ({ name, row, hp: 10, damage: 5, speed: 80, flying: false, ...o });

export const UNIVERSES = [
  {
    id: 'ciel', name: 'Le Ciel', crystal: 24,
    monsters: [
      M('Chauve-souris', 0, { hp: 20, damage: 6, speed: 100, flying: true }),
      M('Nuage grognon', 1, { hp: 10, damage: 5, speed: 80 }),
      M('Cerf-volant fou', 2, { hp: 30, damage: 8, speed: 95, flying: true }),
      M('Ballon croqueur', 3, { hp: 40, damage: 10, speed: 55 }),
    ],
    boss: { name: 'le Géant des Tempêtes', attacks: ['strike', 'rain'], color: 0xffe14d },
    power: { id: 'doubleSaut', name: 'Double saut', text: 'Appuyez deux fois sur saut pour sauter encore en l\'air !' },
    music: { root: 60, scale: [0, 2, 4, 7, 9], tempo: 100, wave: 'triangle' },
  },
  {
    id: 'volcans', name: 'Les Volcans', crystal: 25,
    route: 'tresor mover duo bridge combat fly hops cliff hops',
    monsters: [
      M('Gluant de lave', 0, { hp: 20, damage: 6, speed: 70 }),
      M('Salamandre', 1, { hp: 25, damage: 7, speed: 110 }),
      M('Rocher roulant', 2, { hp: 45, damage: 10, speed: 60 }),
      M('Chauve-souris de cendre', 3, { hp: 20, damage: 6, speed: 105, flying: true }),
    ],
    boss: { name: 'le Dragon de Lave', attacks: ['rain', 'wave'], color: 0xff7a2a },
    power: { id: 'hacheFeu', name: 'Hache de feu', text: 'Vos coups de hache font plus mal (+5).' },
    music: { root: 57, scale: [0, 3, 5, 7, 10], tempo: 118, wave: 'sawtooth' },
  },
  {
    id: 'espace', name: "L'Espace", crystal: 26,
    route: 'fly hops duo tresor mover combat fly champ mover',
    monsters: [
      M('Petit martien', 0, { hp: 20, damage: 6, speed: 85 }),
      M('Astéroïde cornu', 1, { hp: 35, damage: 8, speed: 70, flying: true }),
      M('Robot sonde', 2, { hp: 30, damage: 7, speed: 90, flying: true }),
      M('Méduse étoilée', 3, { hp: 25, damage: 6, speed: 60, flying: true }),
    ],
    boss: { name: 'la Pieuvre Cosmique', attacks: ['strike', 'rain'], color: 0x9ffcf2 },
    power: { id: 'superSaut', name: 'Super saut', text: 'Vous sautez plus haut qu\'avant !' },
    music: { root: 62, scale: [0, 2, 5, 7, 11], tempo: 84, wave: 'sine' },
  },
  {
    id: 'sous_terre', name: 'Sous la Terre', crystal: 27,
    route: 'bridge combat cliff duo tresor hops bridge champ cliff',
    monsters: [
      M('Taupe mineuse', 0, { hp: 25, damage: 7, speed: 85 }),
      M('Ver de terre', 1, { hp: 20, damage: 6, speed: 60 }),
      M('Araignée de cristal', 2, { hp: 30, damage: 8, speed: 110 }),
      M('Champignon cracheur', 3, { hp: 35, damage: 8, speed: 50 }),
    ],
    boss: { name: 'le Roi Taupe', attacks: ['wave', 'rain'], color: 0xb8a878 },
    power: { id: 'aimant', name: 'Aimant à trésors', text: 'L\'or et le bois viennent à vous de beaucoup plus loin.' },
    music: { root: 55, scale: [0, 2, 3, 7, 8], tempo: 92, wave: 'square' },
  },
  {
    id: 'mer', name: 'La Mer', crystal: 28,
    route: 'champ boat hops duo combat tresor boat fly champ',
    monsters: [
      M('Crabe grognon', 0, { hp: 25, damage: 7, speed: 90 }),
      M('Poisson-globe', 1, { hp: 30, damage: 8, speed: 70, flying: true }),
      M('Anguille électrique', 2, { hp: 25, damage: 8, speed: 110, flying: true }),
      M('Méduse', 3, { hp: 20, damage: 6, speed: 60, flying: true }),
    ],
    boss: { name: 'la Pieuvre des Bulles', attacks: ['wave', 'strike'], color: 0x9ffcf2 },
    power: { id: 'regen', name: 'Bulle de soin', text: 'Vos PV remontent tout seuls, petit à petit.' },
    music: { root: 64, scale: [0, 2, 4, 7, 9], tempo: 96, wave: 'sine' },
  },
  {
    id: 'glace', name: 'La Glace', crystal: 29,
    route: 'hops mover tresor duo mover combat cliff hops mover',
    monsters: [
      M('Bonhomme de neige', 0, { hp: 25, damage: 7, speed: 70 }),
      M('Pingouin glisseur', 1, { hp: 25, damage: 7, speed: 120 }),
      M('Loup des neiges', 2, { hp: 35, damage: 9, speed: 110 }),
      M('Flocon grognon', 3, { hp: 20, damage: 6, speed: 90, flying: true }),
    ],
    boss: { name: 'le Yéti des Neiges', attacks: ['strike', 'wave'], color: 0xb8f4ff },
    power: { id: 'vitesse', name: 'Pas glissés', text: 'Vous courez plus vite !' },
    music: { root: 67, scale: [0, 2, 4, 7, 11], tempo: 88, wave: 'triangle' },
  },
  {
    id: 'jungle', name: 'La Jungle', crystal: 30,
    route: 'hops tresor duo hops fly combat bridge champ fly',
    monsters: [
      M('Singe voleur', 0, { hp: 25, damage: 7, speed: 110 }),
      M('Plante gloutonne', 1, { hp: 40, damage: 9, speed: 40 }),
      M('Serpent', 2, { hp: 25, damage: 8, speed: 80 }),
      M('Scarabée cornu', 3, { hp: 40, damage: 9, speed: 70 }),
    ],
    boss: { name: 'la Reine Tournesol', attacks: ['wave', 'rain'], color: 0xd8ff6a },
    power: { id: 'volLong', name: 'Ailes de colibri', text: 'Les potions de vol durent plus longtemps.' },
    music: { root: 59, scale: [0, 2, 4, 7, 9], tempo: 124, wave: 'square' },
  },
  {
    id: 'chateau', name: 'Le Château hanté', crystal: 31,
    route: 'cliff duo combat tresor cliff champ mover hops boat',
    monsters: [
      M('Petit fantôme', 0, { hp: 20, damage: 6, speed: 80, flying: true }),
      M('Armure hantée', 1, { hp: 40, damage: 9, speed: 65 }),
      M('Chandelier', 2, { hp: 30, damage: 8, speed: 60 }),
      M('Livre croqueur', 3, { hp: 25, damage: 7, speed: 95 }),
    ],
    boss: { name: 'le Comte Fantôme', attacks: ['strike', 'rain'], color: 0xa0ffd0 },
    power: { id: 'peau', name: 'Peau de fantôme', text: 'Les monstres vous font moins mal.' },
    music: { root: 53, scale: [0, 1, 5, 7, 8], tempo: 80, wave: 'triangle' },
  },
  {
    id: 'bonbons', name: 'Le Monde des Bonbons', crystal: 32,
    route: 'tresor hops duo champ bridge combat fly hops boat',
    monsters: [
      M('Ourson gélifié', 0, { hp: 25, damage: 7, speed: 85 }),
      M('Sucette sauteuse', 1, { hp: 25, damage: 7, speed: 100 }),
      M('Guimauve molle', 2, { hp: 35, damage: 8, speed: 55 }),
      M('Soldat biscuit', 3, { hp: 35, damage: 9, speed: 80 }),
    ],
    boss: { name: 'la Reine Gâteau', attacks: ['rain', 'wave'], color: 0xff8ac8 },
    power: { id: 'tourbillon', name: 'Coup tourbillon', text: 'Votre hache frappe devant ET derrière vous.' },
    music: { root: 65, scale: [0, 2, 4, 5, 7, 9], tempo: 130, wave: 'square' },
  },
  {
    id: 'ville', name: 'La Ville', final: true, crystal: 33,
    route: 'mover combat duo tresor cliff fly combat bridge boat',
    monsters: [
      M('Pigeon voleur', 0, { hp: 20, damage: 6, speed: 105, flying: true }),
      M('Poubelle grognon', 1, { hp: 45, damage: 10, speed: 50 }),
      M('Taxi fou', 2, { hp: 35, damage: 10, speed: 150 }),
      M('Robot balayeur', 3, { hp: 30, damage: 8, speed: 80 }),
    ],
    boss: { name: 'Gravélius le Flottant', attacks: ['strike', 'rain', 'wave'], color: 0xc8a0ff },
    power: null,
    music: { root: 60, scale: [0, 3, 5, 7, 10], tempo: 112, wave: 'sawtooth' },
  },
];

export const byId = (id) => UNIVERSES.find(u => u.id === id);

// Monstre désigné par « univers:ligne », par exemple 'ciel:0'.
export function monsterType(key) {
  const [uid, row] = key.split(':');
  return { ...byId(uid).monsters[+row], key, uid };
}
