// Fabrique un niveau d'environ 10 minutes pour un univers, en enchaînant des « morceaux »
// (sauts, passerelle à construire, tremplin et trésor, courte échelle, zone de vol, bateau volant, feu de camp, monstres…).
// L'ordre des morceaux est propre à chaque univers (route, dans universes.js).
// Le même univers donne toujours le même niveau (graine = nom de l'univers), sauf la hauteur des falaises, qui suit les pouvoirs.
// Le résultat a la même forme que levels/sky1.js.
import { COSTS } from '../config.js';
import { State } from '../state.js';
import { cap, mid } from '../ui/typo.js';

// idx : nombre d'univers déjà finis (difficulté). withShop : un marchand ambulant en chemin.
export function generateLevel(U, idx, withShop) {
  const rnd = new Phaser.Math.RandomDataGenerator([U.id + '-apesantisse']);
  const rnd2 = new Phaser.Math.RandomDataGenerator([U.id + '-chantiers']);   // tirages à part pour les caisses
  const types = (flying) => U.monsters.filter(m => m.flying === flying).map(m => `${U.id}:${m.row}`);
  const walkers = types(false), flyers = types(true);
  const anyWalker = () => rnd.pick(walkers.length ? walkers : flyers);
  const anyFlyer = () => rnd.pick(flyers.length ? flyers : walkers);
  const extra = Math.min(3, Math.floor(idx / 3));   // plus de monstres dans les derniers univers

  const L = {
    width: 0, spawn: [{ x: 160, y: 700 }, { x: 320, y: 700 }],
    platforms: [], decor: [], movers: [], solids: [], levers: [], bridges: [], boats: [], shops: [],
    trees: [], wood: [], coins: [], lifePotions: [], flyPotions: [], monsters: [], talks: [],
    crates: [], springs: [], fires: [], chests: [], duos: [],
  };
  let x = 0, y = 820;
  const plat = (t, px, py, w) => L.platforms.push({ t, x: px, y: py, w });
  const coins = (px, py, n) => L.coins.push({ x: px, y: py, n });
  const mon = (type, px, py, range) => L.monsters.push({ type, x: px, y: py, range });
  // monstre volant ; s'il n'y en a pas dans cet univers, un monstre qui marche sur la plateforme (groundY)
  const monAir = (px, py, groundY, range = 160) => {
    if (flyers.length) mon(anyFlyer(), px, py, range);
    else if (groundY != null) mon(anyWalker(), px, groundY - 60, Math.min(range, 120));
  };
  const deco = (px, py, o = {}) => L.decor.push({ i: rnd.between(0, 2), x: px, y: py, s: rnd.realInRange(0.45, 0.6), o: 0.95, ...o });
  const talk = (px, text) => L.talks.push({ x: px, text });
  // une explication complète dans le premier univers après le Ciel, puis quelques mots seulement
  const teach = (px, long, short) => talk(px, idx > 1 ? short : long);
  const clampY = (v) => Phaser.Math.Clamp(v, 560, 860);

  // ---------- les morceaux
  const start = () => {
    plat('cloud', 0, 820, 1500);
    deco(450, 830, { s: 0.6 });
    L.trees.push({ x: 1150, y: 820 });
    L.wood.push([700, 600], [1350, 700]);
    coins(560, 700, 4);
    plat('rock', 650, 640, 170);
    coins(670, 570, 3);
    // « dans la Jungle », « dans l'Espace », mais « sous la Terre »
    const where = U.name.startsWith('Sous ') ? 's' + U.name.slice(1) : `dans ${mid(U.name)}`;
    talk(0, `Bienvenue ${where}, {p1} et {p2} ! Ici aussi, tout flotte. Le cristal de gravité est gardé par ${U.boss.name}.`);
    L.crates.push({ x: 1390, y: 820 });
    talk(700, `Coupez les arbres pour avoir du bois, et cassez les caisses : il y a des clous dedans. On en aura besoin pour construire !`);
    // des pièces que seul le double saut attrape
    if (State.has('doubleSaut')) {
      coins(1000, 300, 5);
      if (idx === 1) talk(930, 'Des pièces tout là-haut ! Sautez, puis sautez encore en l\'air !');
    }
    x = 1500; y = 820;
  };

  const hops = () => {
    const n = rnd.between(3, 5);
    for (let i = 0; i < n; i++) {
      x += rnd.between(170, 260);
      y = clampY(y + rnd.between(-150, 130));
      const w = rnd.between(220, 380);
      plat(rnd.frac() < 0.35 ? 'rock' : 'cloud', x, y, w);
      coins(x + 40, y - 90, Math.floor(w / 80));
      if (rnd.frac() < 0.3) L.wood.push([x + w / 2, y - 160]);
      if (i === 1 && rnd.frac() < 0.7) monAir(x + w / 2, y - 220, w > 260 ? y : null);
      x += w;
    }
  };

  // treasure : un tremplin à construire, et un coffre sur une île trop haute pour y sauter sans lui
  const field = (fight = false, treasure = false) => {
    x += rnd.between(160, 240);
    y = clampY(y + rnd.between(-100, 100));
    if (treasure) y = Math.max(y, 790);
    const w = rnd.between(1100, 1400);
    plat('cloud', x, y, w);
    if (treasure) {
      const sx = x + w - 420;
      L.springs.push({ x: sx, y, signX: sx - 140 });
      plat('rock', sx - 115, y - 490, 230);
      L.chests.push({ x: sx, y: y - 490, coins: 12 });
      teach(x + 150, `Regardez ce plan : un tremplin ! Avec ${COSTS.spring.wood} bois et ${COSTS.spring.nails} clous, il vous enverra jusqu'au trésor, tout là-haut.`, 'Un tremplin à construire, et un trésor tout là-haut !');
    }
    if (!fight && rnd2.frac() < 0.8) L.crates.push({ x: treasure ? x + w - 180 : x + 430, y });
    if (fight && rnd2.frac() < 0.5) L.crates.push({ x: x + w - 260, y });
    const nm = (fight ? 3 : 1) + extra + (fight ? 0 : rnd.between(0, 1));
    for (let i = 0; i < nm; i++) {
      const mx = x + 250 + (i + 0.5) * (w - 400) / nm;
      if (rnd.frac() < 0.7) mon(anyWalker(), mx, y - 60, 150); else monAir(mx, y - 260, y, 150);
    }
    if (!fight) {
      L.trees.push({ x: x + 200, y }, { x: x + w - (treasure ? 720 : 220), y });
      L.wood.push([x + w / 2, y - 200]);
    } else {
      L.lifePotions.push([x + w - 120, y - 70]);
      L.wood.push([x + 300, y - 190], [x + w - 400, y - 190]);
    }
    plat('rock', x + w * 0.45, y - 200, 180);
    coins(x + w * 0.45 + 20, y - 270, 3);
    coins(x + 120, y - 90, 4);
    if (rnd.frac() < 0.6) deco(x + w * 0.75, y + 10);
    x += w;
  };

  const bridge = () => {
    // un dernier nuage avec un arbre, pour ne jamais devoir repartir loin chercher du bois
    x += 150;
    plat('cloud', x, y, 520);
    L.trees.push({ x: x + 170, y });
    x += 520;
    L.bridges.push({ x, y, w: 600, signX: x - 70 });
    teach(x - 450, `Oh, il manque un bout de chemin ! Frappez le chantier avec la hache : chaque coup pose une planche. Il faut ${COSTS.bridge.wood} bois.`, 'Oh, un bout de chemin à construire !');
    x += 600;
    plat('cloud', x, y, 700);
    coins(x + 100, y - 90, 5);
    mon(anyWalker(), x + 450, y - 60, 140);
    x += 700;
  };

  const mover = () => {
    const gap = 760;
    y = clampY(y);
    const vertical = rnd.frac() < 0.5;
    if (vertical) L.movers.push({ t: 'rock', x: x + 280, y: y + 40, w: 200, dx: 0, dy: -200, ms: 2800 });
    else L.movers.push({ t: 'rock', x: x + 130, y, w: 200, dx: 300, dy: 0, ms: 3600 });
    coins(x + 300, y - 260, 4);
    x += gap;
    plat('cloud', x, y, 500);
    x += 500;
  };

  // Trop haute pour un héros seul, même avec les pouvoirs qui font sauter plus haut.
  const cliff = () => {
    const h = !State.has('doubleSaut') ? 340 : State.has('superSaut') ? 590 : 500;
    x += 150;
    if (h > 340) y = 860;
    plat('cloud', x, y, 900);
    teach(x + 100, `Ce gros bloc est trop haut pour sauter seul… Faites la courte échelle : l'un monte sur la tête de l'autre, puis saute ! Là-haut, un levier fera apparaître des marches.`, 'Trop haut pour sauter seul… Vite, la courte échelle !');
    const cx = x + 900, top = y - h;
    L.solids.push({ x: cx, y: top, w: 700, h: 1100 - top });
    L.levers.push({ x: cx + 300, y: top, stairs: [{ t: 'cloud', x: cx - 320, y: y - h / 3, w: 170 }, { t: 'cloud', x: cx - 170, y: y - h * 2 / 3, w: 170 }] });
    mon(anyWalker(), x + 450, y - 60, 160);
    coins(cx + 120, top - 90, 5);
    L.chests.push({ x: cx + 560, y: top, coins: 8 });
    x = cx + 700; y = top;
  };

  const fly = () => {
    x += 160;
    y = clampY(y);
    plat('cloud', x, y, 600);
    L.flyPotions.push({ x: x + 420, y: y - 80 });
    teach(x, `Une potion de vol ! Touchez-la : vous volerez tous les deux un petit moment. Haut et bas pour monter et descendre.`, 'Une potion de vol ! Allez, on s\'envole !');
    x += 600;
    const gap = 2000;
    for (let i = 0; i < 9; i++) coins(x + 150 + i * 210, 420 + Math.sin(i / 1.4) * 180, 2);
    for (let i = 0; i < 2 + extra; i++) monAir(x + 450 + i * 650, 380 + (i % 2) * 260, null, 200);
    L.decor.push({ i: 0, x: x + 1000, y: 320, s: 0.5, float: true }, { i: 2, x: x + 1600, y: 700, s: 0.45, float: true });
    plat('rock', x + 950, 760, 180);   // petite île pour se poser si la potion s'arrête, et son trésor
    L.chests.push({ x: x + 1040, y: 760, coins: 8 });
    x += gap;
    y = 760;
    plat('cloud', x, y, 800);
    L.flyPotions.push({ x: x + 200, y: y - 80, back: true });
    x += 800;
  };

  const boat = () => {
    x += 120;
    y = clampY(y);
    plat('cloud', x, y, 900);
    L.trees.push({ x: x + 110, y }, { x: x + 590, y }, { x: x + 720, y });
    L.crates.push({ x: x + 480, y });
    const gap = 1700;
    // le mât : un grand tronc posé sur le quai, à porter à deux jusqu'au chantier
    L.boats.push({ signX: x + 830, y, x0: x + 900, x1: x + 900 + gap - 380, w: 380, mast: { x: x + 330, y } });
    teach(x, `Un grand vide… Construisons un bateau volant ! Du bois pour la coque, et ce grand tronc pour le mât : il faut le porter à deux.`, 'Un grand vide… Au travail, on construit un bateau volant !');
    for (let i = 0; i < 3; i++) coins(x + 1150 + i * 420, y - 130, 4);
    monAir(x + 900 + gap / 2, y - 250, null, 180);
    x += 900 + gap;
    plat('cloud', x, y, 600);
    coins(x + 100, y - 90, 5);
    x += 600;
  };

  // deux cristaux à frapper ensemble : un pont de nuages apparaît au-dessus d'un trou trop large pour le double saut
  const duo = () => {
    const gap = 1400;
    x += 150;
    y = clampY(y);
    plat('cloud', x, y, 1000);
    const steps = [0, 1, 2, 3, 4].map(i => ({ t: 'cloud', x: x + 1060 + i * 260, y: y - (i % 2 ? 40 : 0), w: 200 }));
    L.duos.push({ switches: [{ x: x + 120, y }, { x: x + 880, y }], steps });
    talk(x + 40, 'Deux cristaux ! Chacun le sien, et frappez-les en même temps !');
    x += 1000 + gap;
    plat('cloud', x, y, 600);
    coins(x + 100, y - 90, 5);
    x += 600;
  };

  const shop = () => {
    x += 180;
    plat('cloud', x, y, 900);
    L.shops.push({ x: x + 450, y });
    talk(x, `Un marchand ambulant ! Frappez son étal avec la hache pour acheter des choses.`);
    x += 900;
  };

  const rest = () => {
    x += 180;
    y = 760;
    plat('cloud', x, y, 1000);
    L.lifePotions.push([x + 200, y - 70], [x + 300, y - 70], [x + 400, y - 70]);
    L.fires.push({ x: x + 700, y, signX: x + 560 });
    deco(x + 900, y + 10, { s: 0.5 });
    talk(x, U.final
      ? `Attention… Gravélius le Flottant, le magicien qui a volé la pesanteur, nous attend ! C'est le dernier combat. Prenez les potions de vie !`
      : `${cap(U.boss.name)} est juste là… Allumez le feu de camp pour vous soigner. Son bouclier tombe si vous frappez les DEUX cristaux presque en même temps !`);
    x += 1000;
  };

  const arena = () => {
    const x0 = x + 120;
    plat('cloud', x0, 860, 2100);
    plat('rock', x0 + 350, 650, 250);
    plat('rock', x0 + 1500, 650, 250);
    L.arena = {
      x0, x1: x0 + 2100, lockX: x0 + 280, floorY: 860,
      boss: { x: x0 + 1050, y: 420, hp: U.final ? 240 : 100 + idx * 15 },
      switches: [{ x: x0 + 475, y: 650 }, { x: x0 + 1625, y: 650 }],
    };
    L.width = x0 + 2100;
  };

  // ---------- le plan du niveau
  const pieces = { hops, bridge, mover, cliff, fly, boat, duo, champ: () => field(), tresor: () => field(false, true), combat: () => field(true) };
  start();
  U.route.split(' ').forEach(name => pieces[name]());
  if (withShop) shop();
  hops(); field(true); rest(); arena();
  return L;
}
