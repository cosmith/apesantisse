// Niveau de test – univers du Ciel.
// Un niveau = des données. Pour en créer un autre, copier ce fichier et changer les nombres.
// Coordonnées en pixels, écran = 1920 x 1080. « y » d'une plateforme = son dessus.

export const SKY1 = {
  id: 'ciel-test',
  title: 'Le Ciel',
  width: 11000,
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
    { t: 'rock', x: 4720, y: 610, w: 170 },
    { t: 'cloud', x: 8000, y: 760, w: 900 },
    { t: 'cloud', x: 8900, y: 860, w: 2100 },
    { t: 'rock', x: 9250, y: 650, w: 250 },
    { t: 'rock', x: 10400, y: 650, w: 250 },
  ],

  // Décor sans collision (key = image de decors/plateformes_ciel). o = point d'accroche vertical.
  decor: [
    { key: 'ciel_maison', x: 420, y: 835, s: 0.85, o: 0.62 },
    { key: 'ciel_caisse', x: 3150, y: 830, s: 0.5, o: 0.95 },
    { key: 'ciel_chaise', x: 6750, y: 330, s: 0.6, float: true },
    { key: 'ciel_caisse', x: 7250, y: 760, s: 0.55, float: true },
    { key: 'ciel_chaise', x: 7900, y: 520, s: 0.5, float: true },
    { key: 'ciel_maison', x: 8450, y: 775, s: 0.7, o: 0.62 },
    { key: 'ciel_souche', x: 4520, y: 830, s: 0.5, o: 0.55 },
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
  lever: { x: 5850, y: 480 },
  stairs: [
    { t: 'cloud', x: 5280, y: 710, w: 170 },
    { t: 'cloud', x: 5430, y: 600, w: 170 },
  ],

  // Trou à combler avec une passerelle en bois.
  bridge: { x: 3800, y: 820, w: 600, cost: 6, signX: 3735 },

  trees: [{ x: 1150, y: 820 }, { x: 1950, y: 760 }, { x: 2800, y: 640 }, { x: 3560, y: 820 }, { x: 4950, y: 820 }],
  wood: [[700, 570], [1380, 740], [2320, 430], [3000, 540], [3300, 740], [7150, 520], [7650, 400]],
  coins: [
    { x: 620, y: 560, n: 3 }, { x: 900, y: 410, n: 3 }, { x: 1750, y: 660, n: 5 },
    { x: 2620, y: 560, n: 4 }, { x: 4740, y: 540, n: 3 }, { x: 5700, y: 400, n: 5 },
    { x: 6500, y: 420, n: 6 }, { x: 6900, y: 600, n: 6 }, { x: 7300, y: 350, n: 6 }, { x: 7700, y: 560, n: 5 },
  ],
  lifePotions: [[8150, 690], [8250, 690], [8350, 690]],
  flyPotion: { x: 6190, y: 405 },

  monsters: [
    { type: 'piquenuage', x: 1320, y: 760, range: 110 },
    { type: 'piquenuage', x: 1900, y: 700, range: 160 },
    { type: 'chauveorage', x: 2450, y: 420, range: 150 },
    { type: 'piquenuage', x: 2780, y: 580, range: 150 },
    { type: 'piquenuage', x: 3330, y: 760, range: 170 },
    { type: 'piquenuage', x: 4600, y: 760, range: 120 },
    { type: 'perroquet', x: 4800, y: 520, range: 200 },
    { type: 'grognuage', x: 5100, y: 720, range: 220 },
    { type: 'piquenuage', x: 6000, y: 420, range: 170 },
    { type: 'chauveorage', x: 6900, y: 420, range: 220 },
    { type: 'perroquet', x: 7500, y: 640, range: 220 },
    { type: 'grognuage', x: 8600, y: 680, range: 200 },
  ],

  // Ce que dit Plume quand un joueur arrive à « x ». {p1} et {p2} = prénoms.
  talks: [
    { x: 0, text: "Bonjour {p1} et {p2} ! Je suis Plume, le petit nuage. Le méchant magicien a volé la pesanteur : tout flotte dans le ciel !" },
    { x: 300, text: "Pour marcher : A et D (ou les flèches). Pour sauter : W (ou flèche du haut). Pas de peur : sans pesanteur, on ne tombe pas, je vous rattrape !" },
    { x: 850, text: "Votre hache sert à tout ! Frappez avec Tab (ou Entrée). Coupez cet arbre pour ramasser du bois." },
    { x: 1650, text: "Les monstres-nuages piquent ! Chaque monstre vaincu lâche de l'or. Plus il est costaud, plus il donne d'or." },
    { x: 3350, text: "Oh non, il manque un bout de chemin ! Avec 6 morceaux de bois, on construit une passerelle : frappez le panneau avec la hache." },
    { x: 5250, text: "Ce nuage est trop haut pour sauter seul… Faites la courte échelle : l'un monte sur la tête de l'autre, puis saute ! Là-haut, un levier fera apparaître des marches." },
    { x: 5950, text: "Une potion de vol ! Touchez-la : vous volerez tous les deux un petit moment. W/S ou haut/bas pour monter et descendre." },
    { x: 8050, text: "Le Géant des Tempêtes est juste là… Son bouclier ne tombe que si vous frappez les DEUX cristaux presque en même temps ! Prenez les potions de vie avant." },
  ],

  arena: {
    x0: 8900, x1: 11000, lockX: 9180, floorY: 860,
    boss: { x: 9950, y: 380, hp: 100 },
    switches: [{ x: 9375, y: 650 }, { x: 10525, y: 650 }],
  },
};
