// Réglages généraux du jeu Apesantisse.
// Tout ce qui se règle (vitesses, PV, dégâts…) est ici, pour pouvoir équilibrer sans fouiller le code.

export const GAME_W = 1920;
export const GAME_H = 1080;

// Tailles des planches d'images prévues (doc « Instructions images »).
// Les images provisoires sont dessinées à ces mêmes tailles : il suffira
// de remplacer la texture du même nom par le PNG de ChatGPT.
export const SHEETS = {
  hero:    { frame: 256, scale: 0.6 },   // héros : cases 256x256, pieds à 20 px du bas
  monster: { frame: 256 },               // monstres : cases 256x256 (échelle par monstre)
  boss:    { frame: 512, scale: 0.8 },   // boss : cases 512x512
  icon:    { frame: 128, scale: 0.42 },  // objets / icônes : cases 128x128
};

export const TUNING = {
  gravity: 1500,        // « pesanteur » des bottes magiques des héros
  runSpeed: 430,
  jumpSpeed: 880,       // saut d'environ 2 héros de haut
  jumpCut: 320,         // relâcher la touche = saut plus petit
  flySpeed: 470,
  flyDuration: 10000,   // durée de la potion de vol (ms)
  maxHp: 50,
  invulnMs: 1000,       // invincibilité après un coup
  stunMs: 1200,         // étourdi quand on tombe à 0 PV
  leash: 1500,          // distance max entre les 2 joueurs (px)
  potionHeal: 20,
  koPotions: 5,
  axeDamage: 10,
  axeCooldown: 340,
  axeReach: 160,
  fallY: 1150,          // en dessous : Plume rattrape le joueur
  switchWindowMs: 4000, // temps pour frapper les 2 cristaux du boss
  bossStunMs: 9000,
};

// Les deux héros (planches 1536x1024 = 6x4 cases de 256x256).
// Ligne 1 : marche (0-5), ligne 2 : saut (6-11), ligne 3 : hache (12-17), ligne 4 : attente (18-21) et blessure (22-23).
export const HEROES = [
  { id: 'garcon', name: 'Le garçon', file: 'assets/heros/heros_garcon_A.webp', hex: 0x4a7dff, css: '#4a7dff' },
  { id: 'fille',  name: 'La fille',  file: 'assets/heros/heros_fille_A.webp',  hex: 0xff9a2e, css: '#ff9a2e' },
];

// Décor du ciel, du plus loin au plus proche (vitesse de défilement).
export const SKY_LAYERS = [
  { key: 'fond_ciel_1', file: 'assets/decors/fond_ciel_1.webp', factor: 0 },
  { key: 'fond_ciel_2', file: 'assets/decors/fond_ciel_2.webp', factor: 0.08 },
  { key: 'fond_ciel_3', file: 'assets/decors/fond_ciel_3.webp', factor: 0.2 },
  { key: 'fond_ciel_4', file: 'assets/decors/fond_ciel_4.webp', factor: 0.4 },
];

// Couleurs de secours (images provisoires).
export const PLAYER_COLORS = [
  { id: 'bleu',   name: 'Bleu',   hex: 0x4aa3ff, css: '#4aa3ff' },
  { id: 'rose',   name: 'Rose',   hex: 0xff6fb5, css: '#ff6fb5' },
  { id: 'vert',   name: 'Vert',   hex: 0x4fd88a, css: '#4fd88a' },
  { id: 'orange', name: 'Orange', hex: 0xffa53d, css: '#ffa53d' },
  { id: 'violet', name: 'Violet', hex: 0xa77bff, css: '#a77bff' },
  { id: 'rouge',  name: 'Rouge',  hex: 0xff5a5a, css: '#ff5a5a' },
];

// Touches : clavier QWERTY.
export const CONTROLS = [
  { left: 'A', right: 'D', up: 'W', down: 'S', action: 'TAB' },
  { left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', action: 'ENTER' },
];

// Tir avec l'arc ou la baguette (codes de touches : Q pour le joueur 1, Maj droite ou / pour le joueur 2).
export const SHOOT_CODES = [['KeyQ'], ['ShiftRight', 'Slash']];

export const OUTLINE = 0x2a1740;   // contours foncés (style dessin main)
export const FONT = '"JeuTexte", "Trebuchet MS", sans-serif';
export const TITLE_FONT = '"JeuTitre", "Trebuchet MS", sans-serif';   // titres, boutons, chiffres
