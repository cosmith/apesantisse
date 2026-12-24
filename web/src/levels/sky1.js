// Le niveau du Ciel, fait à la main : on y apprend tout (hache, bois, clous, construction, courte échelle, vol, bateau).
// Un niveau = des données. Pour en créer un autre, copier ce fichier et changer les nombres.
// Coordonnées en pixels, écran = 1920 x 1080. « y » d'une plateforme = son dessus.
import { COSTS } from '../config.js';

export const SKY1 = {
  width: 13400,
  spawn: [{ x: 160, y: 700 }, { x: 320, y: 700 }],

  // Nuages et rochers flottants sur lesquels on marche (on peut sauter à travers par dessous).
  platforms: [
    { t: 'cloud', x: 0, y: 820, w: 1500 },
    { t: 'rock', x: 600, y: 630, w: 170 },
    { t: 'rock', x: 880, y: 480, w: 170 },
    { t: 'cloud', x: 1650, y: 760, w: 500 },
    { t: 'cloud', x: 2560, y: 640, w: 450 },
    { t: 'cloud', x: 3100, y: 820, w: 700 },
    { t: 'cloud', x: 4400, y: 820, w: 1200 },
    { t: 'rock', x: 4760, y: 610, w: 170 },
    { t: 'rock', x: 4480, y: 330, w: 230 },      // l'île au trésor : trop haute sans le tremplin
    { t: 'cloud', x: 8000, y: 760, w: 900 },     // le chantier du bateau volant
    { t: 'cloud', x: 10400, y: 760, w: 900 },    // un peu de repos avant le boss
    { t: 'cloud', x: 11300, y: 860, w: 2100 },
    { t: 'rock', x: 11650, y: 650, w: 250 },
    { t: 'rock', x: 12800, y: 650, w: 250 },
  ],

  // Décor sans collision (key = image de decors/plateformes). o = point d'accroche vertical.
  decor: [
    { key: 'ciel_maison', x: 420, y: 835, s: 0.85, o: 0.95 },
    { key: 'ciel_chaise', x: 6750, y: 330, s: 0.6, float: true },
    { key: 'ciel_caisse', x: 7250, y: 760, s: 0.55, float: true },
    { key: 'ciel_chaise', x: 7900, y: 520, s: 0.5, float: true },
    { key: 'ciel_maison', x: 11140, y: 775, s: 0.7, o: 0.95 },
  ],

  // Rochers qui montent et descendent tout seuls.
  movers: [
    { t: 'rock', x: 2230, y: 700, w: 190, dx: 0, dy: -160, ms: 2600 },
  ],

  // Gros nuage solide (on ne passe pas à travers) : la falaise de la courte échelle.
  solids: [
    { x: 5600, y: 480, w: 700, h: 640 },
  ],

  // Courte échelle : le levier en haut fait apparaître des marches.
  levers: [{
    x: 5850, y: 480,
    stairs: [{ t: 'cloud', x: 5280, y: 710, w: 170 }, { t: 'cloud', x: 5430, y: 600, w: 170 }],
  }],

  // ----- construction
  // signX : où est planté le panneau du chantier. Ce que coûte chaque chantier est dans config.js (COSTS).
  // Trou à combler avec une passerelle.
  bridges: [{ x: 3800, y: 820, w: 600, signX: 3735 }],
  // Tremplin : il envoie jusqu'à l'île au trésor.
  springs: [{ x: 4595, y: 820, signX: 4460 }],
  chests: [{ x: 4595, y: 330, coins: 12 }],
  // Bateau volant : du bois pour la coque, et le mât (un grand tronc) à porter à deux.
  boats: [{ signX: 8830, y: 760, x0: 8900, x1: 10020, w: 380, mast: { x: 8330, y: 760 } }],
  // Feu de camp : il soigne avant le boss.
  fires: [{ x: 11010, y: 760, signX: 10870 }],
  // Caisses à casser : des clous dedans.
  crates: [{ x: 1400, y: 820 }, { x: 3190, y: 820 }, { x: 5170, y: 820 }, { x: 8660, y: 760 }],

  trees: [
    { x: 1150, y: 820 }, { x: 1950, y: 760 }, { x: 2800, y: 640 }, { x: 3560, y: 820 }, { x: 4990, y: 820 },
    { x: 8110, y: 760 }, { x: 8560, y: 760 }, { x: 8730, y: 760 },
  ],
  wood: [[700, 570], [1380, 740], [2320, 430], [3000, 540], [3300, 740], [7150, 520], [7650, 400]],
  coins: [
    { x: 620, y: 560, n: 3 }, { x: 900, y: 410, n: 3 }, { x: 1750, y: 660, n: 5 },
    { x: 2620, y: 560, n: 4 }, { x: 4780, y: 540, n: 3 }, { x: 5700, y: 400, n: 5 },
    { x: 6500, y: 420, n: 6 }, { x: 6900, y: 600, n: 6 }, { x: 7300, y: 350, n: 6 }, { x: 7700, y: 560, n: 5 },
    { x: 9200, y: 640, n: 5 }, { x: 9700, y: 610, n: 5 },
  ],
  lifePotions: [[10540, 690], [10640, 690], [10740, 690]],
  flyPotions: [{ x: 6190, y: 405 }],
  shops: [],

  monsters: [
    { type: 'ciel:1', x: 1770, y: 700, range: 90 },
    { type: 'ciel:1', x: 2040, y: 700, range: 90 },
    { type: 'ciel:0', x: 2450, y: 420, range: 150 },
    { type: 'ciel:1', x: 2780, y: 580, range: 150 },
    { type: 'ciel:1', x: 3330, y: 760, range: 170 },
    { type: 'ciel:1', x: 4880, y: 760, range: 120 },
    { type: 'ciel:2', x: 5050, y: 520, range: 180 },
    { type: 'ciel:3', x: 5300, y: 720, range: 200 },
    { type: 'ciel:1', x: 6000, y: 420, range: 170 },
    { type: 'ciel:0', x: 6900, y: 420, range: 220 },
    { type: 'ciel:2', x: 7500, y: 640, range: 220 },
    { type: 'ciel:0', x: 9650, y: 520, range: 200 },
  ],

  // Ce que dit Plume quand un joueur arrive à « x ». {p1} et {p2} = prénoms.
  talks: [
    { x: 0, text: "Bonjour {p1} et {p2} ! Je suis Plume, le petit nuage. Le méchant magicien a volé la pesanteur : tout flotte dans le ciel !" },
    { x: 300, text: "Pour marcher : A et D (ou les flèches). Pour sauter : W (ou flèche du haut). Pas de peur : si vous tombez, je vous rattrape !" },
    { x: 850, text: "Votre hache sert à tout ! Frappez avec Tab (ou Entrée). Coupez cet arbre pour ramasser du bois." },
    { x: 1230, text: "Une caisse ! Cassez-la avec la hache : il y a des clous dedans. Avec du bois et des clous, on construit plein de choses." },
    { x: 1560, text: "Les monstres-nuages piquent ! Chaque monstre vaincu lâche de l'or. Plus il est costaud, plus il donne d'or." },
    { x: 2600, text: `Une astuce : S + Tab (ou bas + Entrée) pose une planche là où vous êtes. Elle coûte ${COSTS.plank.wood} bois, et elle flotte !` },
    { x: 3350, text: "Oh non, il manque un bout de chemin ! Frappez le chantier avec la hache : chaque coup pose une planche. À deux, ça va plus vite !" },
    { x: 4420, text: `Regardez ce plan : un tremplin ! Avec ${COSTS.spring.wood} bois et ${COSTS.spring.nails} clous, il vous enverra jusqu'au trésor, tout là-haut.` },
    { x: 5200, text: "Ce nuage est trop haut pour sauter seul… Faites la courte échelle : l'un monte sur la tête de l'autre, puis saute ! Là-haut, un levier fera apparaître des marches." },
    { x: 5950, text: "Une potion de vol ! Touchez-la : vous volerez tous les deux un petit moment. W et S (ou haut et bas) pour monter et descendre." },
    { x: 8050, text: "Un grand vide… Construisons un bateau volant ! Du bois pour la coque, et ce grand tronc pour le mât : il faut le porter à deux." },
    { x: 10450, text: "Le Géant des Tempêtes est juste là… Allumez un feu de camp pour vous soigner. Son bouclier tombe si vous frappez les DEUX cristaux presque en même temps !" },
  ],

  arena: {
    x0: 11300, x1: 13400, lockX: 11580, floorY: 860,
    boss: { x: 12350, y: 420, hp: 100 },
    switches: [{ x: 11775, y: 650 }, { x: 12925, y: 650 }],
  },
};
