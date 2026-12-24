// Réglages généraux du jeu Apesantisse.
// Tout ce qui se règle (vitesses, PV, dégâts…) est ici, pour pouvoir équilibrer sans fouiller le code.

export const GAME_W = 1920;
export const GAME_H = 1080;

// Taille des héros à l'écran : 134 pixels de haut, pour 227,7 sur leur planche. Celle des monstres et des boss est dans creatures3d.js.
export const HERO_SCALE = 134 / 227.7;
export const BOSS_SCALE = 0.8;   // le bouclier des boss, et leur forme provisoire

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
  potionHeal: 20,       // potion de vie trouvée dans un niveau
  bagPotions: 5,        // potions du marché : combien on peut en garder, et ce qu'elles rendent
  bagPotionHeal: 25,
  koPotions: 5,
  axeCooldown: 340,
  axeReach: 160,
  fallY: 1150,          // en dessous : Plume rattrape le joueur
  switchWindowMs: 4000, // temps pour frapper les 2 cristaux du boss
  bossStunMs: 9000,
};

// Ce que coûtent les constructions, en bois et en clous.
export const COSTS = {
  plank:  { wood: 2 },
  bridge: { wood: 6 },
  spring: { wood: 3, nails: 2 },
  boat:   { wood: 8 },
  fire:   { wood: 3 },
};
export const PLANK_MAX = 12;   // planches posées en même temps par les joueurs

// Les deux héros : couleur de leurs textes, étiquettes et panneaux.
export const HEROES = [
  { id: 'garcon', hex: 0x4a7dff, css: '#4a7dff' },
  { id: 'fille', hex: 0xff9a2e, css: '#ff9a2e' },
];

// Touches : clavier QWERTY.
export const CONTROLS = [
  { left: 'A', right: 'D', up: 'W', down: 'S', action: 'TAB' },
  { left: 'LEFT', right: 'RIGHT', up: 'UP', down: 'DOWN', action: 'ENTER' },
];

// Tir avec l'arc ou la baguette (codes de touches : Q pour le joueur 1, Maj droite ou / pour le joueur 2).
export const SHOOT_CODES = [['KeyQ'], ['ShiftRight', 'Slash']];
// Les mêmes touches, telles qu'on les montre aux joueurs (pause, paramètres).
export const KEY_HELP = [
  [['A', 'D', 'marcher'], ['W', 'sauter'], ['S', 'descendre'], ['Tab', 'hache'], ['Q', 'tirer']],
  [['←', '→', 'marcher'], ['↑', 'sauter'], ['↓', 'descendre'], ['Entrée', 'hache'], ['Maj dr.', 'tirer']],
];
export const PLANK_KEYS = ['S', '+', 'Tab', 'ou', '↓', '+', 'Entrée'];

export const OUTLINE = 0x2a1740;   // contours foncés (style dessin main)
export const FONT = '"JeuTexte", "Trebuchet MS", sans-serif';
export const TITLE_FONT = '"JeuTitre", "Trebuchet MS", sans-serif';   // titres, boutons, chiffres
