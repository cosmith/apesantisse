// Images PROVISOIRES dessinées par le code.
// Chaque texture porte le nom et la taille de case prévus pour les vraies images.
// Pour brancher une image de ChatGPT plus tard, dans une scène de chargement :
//   this.load.image('mon_piquenuage', 'images/pique-nuage.png');            // case 256x256
//   this.load.spritesheet('hero_bleu', 'images/heros-bleu.png', { frameWidth: 256, frameHeight: 256 });
// et la fonction ci-dessous ne redessinera pas une texture déjà chargée.

import { OUTLINE } from './config.js';

const OUT = OUTLINE;

function tex(scene, key, w, h, draw) {
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g, w, h);
  g.generateTexture(key, w, h);
  g.destroy();
  return key;
}

const darken = (c, f = 0.7) => {
  const r = ((c >> 16) & 255) * f, gg = ((c >> 8) & 255) * f, b = (c & 255) * f;
  return (r << 16) | (gg << 8) | b;
};

// Dessine une forme avec un contour foncé : d'abord la forme agrandie en foncé, puis la couleur.
function circleO(g, x, y, r, fill, o = 6) { g.fillStyle(OUT); g.fillCircle(x, y, r + o); g.fillStyle(fill); g.fillCircle(x, y, r); }
function rrectO(g, x, y, w, h, r, fill, o = 6) {
  g.fillStyle(OUT); g.fillRoundedRect(x - o, y - o, w + 2 * o, h + 2 * o, r + o);
  g.fillStyle(fill); g.fillRoundedRect(x, y, w, h, r);
}
function eyes(g, x1, x2, y, r, angry = false, pupil = 0x1b1030) {
  g.fillStyle(0xffffff); g.fillCircle(x1, y, r); g.fillCircle(x2, y, r);
  g.fillStyle(pupil); g.fillCircle(x1 + r * 0.3, y + r * 0.15, r * 0.55); g.fillCircle(x2 + r * 0.3, y + r * 0.15, r * 0.55);
  g.fillStyle(0xffffff); g.fillCircle(x1 + r * 0.45, y - r * 0.15, r * 0.2); g.fillCircle(x2 + r * 0.45, y - r * 0.15, r * 0.2);
  if (angry) {
    g.lineStyle(7, OUT);
    g.lineBetween(x1 - r, y - r * 1.3, x1 + r, y - r * 0.6);
    g.lineBetween(x2 - r, y - r * 0.6, x2 + r, y - r * 1.3);
  }
}

// ---------- Héros (case 256x256, regarde vers la droite) ----------
export function heroTexture(scene, color) {
  const key = 'hero_' + color.id;
  return tex(scene, key, 256, 256, (g) => {
    const c = color.hex, d = darken(c);
    rrectO(g, 98, 196, 26, 46, 12, 0x3b2a55);        // jambes
    rrectO(g, 134, 196, 26, 46, 12, 0x3b2a55);
    rrectO(g, 72, 112, 112, 100, 38, c);              // poncho
    g.fillStyle(d); g.fillRoundedRect(80, 180, 96, 24, 12);
    g.fillStyle(0xffe27a); g.fillRoundedRect(84, 110, 92, 22, 11);   // écharpe
    circleO(g, 130, 80, 50, 0xf7d6b5);               // tête
    g.fillStyle(OUT); g.fillEllipse(128, 44, 112, 56); // bonnet
    g.fillStyle(c); g.fillEllipse(128, 44, 100, 46);
    g.fillStyle(d); g.fillRect(80, 52, 96, 10);
    circleO(g, 128, 16, 13, 0xffe27a, 5);            // pompon
    eyes(g, 136, 162, 84, 10);
    g.fillStyle(0xff9fae, 0.8); g.fillCircle(124, 102, 8); g.fillCircle(172, 100, 7);
    g.lineStyle(5, OUT); g.beginPath(); g.arc(152, 102, 9, 0.3, Math.PI - 0.3); g.strokePath();
  });
}

// ---------- Monstres (cases 256x256, regardent vers la droite) ----------
function stormCloud(g, base, shade, ox = 0, oy = 0, s = 1) {
  const blobs = [[78, 150, 48], [128, 124, 62], [182, 148, 50], [110, 176, 46], [160, 178, 44]];
  g.fillStyle(OUT); blobs.forEach(([x, y, r]) => g.fillCircle(ox + x * s, oy + y * s, (r + 7) * s));
  g.fillStyle(shade); blobs.forEach(([x, y, r]) => g.fillCircle(ox + x * s, oy + y * s, r * s));
  g.fillStyle(base); blobs.forEach(([x, y, r]) => g.fillCircle(ox + (x - 4) * s, oy + (y - 8) * s, r * 0.82 * s));
}

export function monsterTextures(scene) {
  tex(scene, 'mon_piquenuage', 256, 256, (g) => {
    g.fillStyle(OUT);
    [[70, 100], [120, 66], [170, 76], [205, 118]].forEach(([x, y]) => g.fillTriangle(x - 20, y + 40, x + 20, y + 40, x, y - 14));
    g.fillStyle(0xffd34d);
    [[70, 100], [120, 66], [170, 76], [205, 118]].forEach(([x, y]) => g.fillTriangle(x - 13, y + 38, x + 13, y + 38, x, y - 4));
    stormCloud(g, 0x8e92c9, 0x5f6399);
    eyes(g, 128, 168, 148, 14, true);
    g.lineStyle(6, OUT); g.beginPath(); g.arc(150, 190, 14, Math.PI + 0.4, -0.4); g.strokePath();
  });
  tex(scene, 'mon_chauveorage', 256, 256, (g) => {
    const wing = (dir) => {
      const p = [{ x: 128, y: 110 }, { x: 128 + dir * 118, y: 70 }, { x: 128 + dir * 100, y: 120 }, { x: 128 + dir * 112, y: 150 }, { x: 128 + dir * 70, y: 140 }, { x: 128 + dir * 40, y: 160 }];
      g.fillStyle(OUT); g.fillPoints(p.map(q => ({ x: q.x + dir * 4, y: q.y + 4 })), true);
      g.fillStyle(0x6a3fa0); g.fillPoints(p, true);
    };
    wing(-1); wing(1);
    circleO(g, 128, 124, 46, 0x8a55c8);
    g.fillStyle(OUT); g.fillTriangle(96, 92, 112, 84, 98, 58); g.fillTriangle(160, 92, 144, 84, 158, 58);
    eyes(g, 114, 146, 118, 12, true, 0xffcc33);
    g.fillStyle(0xffffff); g.fillTriangle(116, 146, 124, 146, 120, 158); g.fillTriangle(134, 146, 142, 146, 138, 158);
  });
  tex(scene, 'mon_grognuage', 256, 256, (g) => {
    stormCloud(g, 0x6b6aa8, 0x45447a);
    g.fillStyle(0xfff0a0); g.fillTriangle(96, 214, 116, 214, 100, 250); g.fillTriangle(150, 214, 170, 214, 160, 246);
    eyes(g, 122, 166, 146, 16, true);
    g.fillStyle(OUT); g.fillRoundedRect(118, 182, 52, 16, 8);
    g.fillStyle(0xffffff); g.fillRect(126, 182, 8, 8); g.fillRect(152, 182, 8, 8);
  });
}

// ---------- Boss (case 512x512) ----------
export function bossTextures(scene) {
  tex(scene, 'boss_roiorage', 512, 512, (g) => {
    stormCloud(g, 0x7d74c4, 0x4c4590, 0, 40, 2);
    // couronne
    const crown = [{ x: 170, y: 150 }, { x: 190, y: 70 }, { x: 225, y: 120 }, { x: 256, y: 50 }, { x: 287, y: 120 }, { x: 322, y: 70 }, { x: 342, y: 150 }];
    g.fillStyle(OUT); g.fillPoints(crown.map(p => ({ x: p.x, y: p.y - 8 })).concat([{ x: 350, y: 160 }, { x: 162, y: 160 }]), true);
    g.fillStyle(0xffcf3f); g.fillPoints(crown.concat([{ x: 342, y: 150 }, { x: 170, y: 150 }]), true);
    g.fillStyle(0x5ef0e0); g.fillCircle(256, 118, 12); g.fillCircle(205, 128, 8); g.fillCircle(307, 128, 8);
    // yeux lumineux
    g.fillStyle(0x5ef0e0, 0.35); g.fillCircle(210, 270, 48); g.fillCircle(310, 270, 48);
    g.fillStyle(0xffffff); g.fillCircle(210, 270, 30); g.fillCircle(310, 270, 30);
    g.fillStyle(0x1fb7c9); g.fillCircle(218, 274, 16); g.fillCircle(318, 274, 16);
    g.lineStyle(12, OUT); g.lineBetween(170, 218, 240, 244); g.lineBetween(350, 218, 280, 244);
    g.lineStyle(10, OUT); g.beginPath(); g.arc(260, 370, 40, Math.PI + 0.5, -0.5); g.strokePath();
    // éclairs
    const bolt = (x) => { g.fillStyle(OUT); g.fillPoints([{ x, y: 420 }, { x: x + 30, y: 420 }, { x: x + 10, y: 460 }, { x: x + 30, y: 460 }, { x: x - 10, y: 510 }, { x: x, y: 470 }, { x: x - 18, y: 470 }], true); g.fillStyle(0xffe14d); g.fillPoints([{ x: x + 4, y: 426 }, { x: x + 22, y: 426 }, { x: x + 4, y: 464 }, { x: x + 20, y: 464 }, { x: x - 4, y: 498 }, { x: x + 4, y: 466 }, { x: x - 10, y: 466 }], true); };
    bolt(160); bolt(340);
  });
  tex(scene, 'shield', 512, 512, (g) => {
    g.fillStyle(0x5ef0e0, 0.18); g.fillCircle(256, 256, 250);
    g.lineStyle(10, 0x9ffcf2, 0.9); g.strokeCircle(256, 256, 244);
    g.lineStyle(4, 0xffffff, 0.6); g.beginPath(); g.arc(256, 256, 220, 3.6, 4.6); g.strokePath();
  });
}

// ---------- Objets et décor (cases 128x128, sauf l'arbre) ----------
export function itemTextures(scene) {
  tex(scene, 'ico_coin', 128, 128, (g) => {
    circleO(g, 64, 64, 46, 0xffc933);
    g.fillStyle(0xffe58a); g.fillCircle(58, 58, 32);
    g.fillStyle(0xe8a317); g.fillRect(56, 40, 16, 48);
  });
  tex(scene, 'ico_wood', 128, 128, (g) => {
    rrectO(g, 14, 44, 96, 44, 20, 0xa8703f);
    g.fillStyle(0x8a5530); g.fillRect(30, 56, 60, 6); g.fillRect(36, 72, 50, 5);
    circleO(g, 106, 66, 22, 0xe2b27a, 5);
    g.lineStyle(4, 0xa8703f); g.strokeCircle(106, 66, 12);
  });
  const bottle = (key, liquid, symbol) => tex(scene, key, 128, 128, (g) => {
    rrectO(g, 52, 14, 24, 26, 6, 0xc49a6c, 5);
    circleO(g, 64, 78, 40, 0xdff7ff);
    g.fillStyle(liquid); g.fillCircle(64, 84, 32);
    g.fillStyle(0xffffff, 0.7); g.fillCircle(50, 70, 9);
    symbol(g);
  });
  bottle('ico_potion_vie', 0xff4f7a, (g) => {
    g.fillStyle(0xffffff); g.fillCircle(56, 82, 10); g.fillCircle(72, 82, 10); g.fillTriangle(46, 86, 82, 86, 64, 104);
  });
  bottle('ico_potion_vol', 0x39d6e6, (g) => {
    g.fillStyle(0xffffff);
    g.fillPoints([{ x: 64, y: 90 }, { x: 40, y: 70 }, { x: 46, y: 86 }, { x: 36, y: 88 }, { x: 60, y: 100 }], true);
    g.fillPoints([{ x: 64, y: 90 }, { x: 88, y: 70 }, { x: 82, y: 86 }, { x: 92, y: 88 }, { x: 68, y: 100 }], true);
  });
  tex(scene, 'ico_crystal', 128, 128, (g) => {
    g.fillStyle(0x5ef0e0, 0.3); g.fillCircle(64, 64, 60);
    const p = [{ x: 64, y: 6 }, { x: 104, y: 52 }, { x: 64, y: 122 }, { x: 24, y: 52 }];
    g.fillStyle(OUT); g.fillPoints(p.map(q => ({ x: 64 + (q.x - 64) * 1.12, y: 64 + (q.y - 64) * 1.1 })), true);
    g.fillStyle(0x2fd4c4); g.fillPoints(p, true);
    g.fillStyle(0xb8fff6); g.fillPoints([{ x: 64, y: 14 }, { x: 92, y: 52 }, { x: 64, y: 52 }], true);
  });
  tex(scene, 'ico_heart', 128, 128, (g) => {
    g.fillStyle(OUT); g.fillCircle(44, 50, 30); g.fillCircle(84, 50, 30); g.fillTriangle(12, 62, 116, 62, 64, 120);
    g.fillStyle(0xff4f7a); g.fillCircle(44, 50, 24); g.fillCircle(84, 50, 24); g.fillTriangle(22, 60, 106, 60, 64, 110);
    g.fillStyle(0xffffff, 0.7); g.fillCircle(38, 42, 8);
  });
  tex(scene, 'axe', 128, 128, (g) => {
    g.lineStyle(18, OUT); g.lineBetween(40, 122, 70, 22);
    g.lineStyle(10, 0x9b6634); g.lineBetween(40, 122, 70, 22);
    const blade = [{ x: 58, y: 10 }, { x: 112, y: 14 }, { x: 108, y: 62 }, { x: 70, y: 48 }];
    g.fillStyle(OUT); g.fillPoints(blade.map(p => ({ x: p.x + (p.x > 80 ? 5 : -4), y: p.y + (p.y > 30 ? 5 : -5) })), true);
    g.fillStyle(0xcfd6e6); g.fillPoints(blade, true);
    g.fillStyle(0xffffff); g.fillPoints([{ x: 104, y: 18 }, { x: 110, y: 18 }, { x: 106, y: 56 }, { x: 100, y: 54 }], true);
  });
  tex(scene, 'tree', 256, 256, (g) => {
    rrectO(g, 110, 140, 36, 116, 10, 0x8a5a3a);
    const leaves = [[128, 90, 58], [80, 120, 42], [176, 120, 42], [128, 140, 44]];
    g.fillStyle(OUT); leaves.forEach(([x, y, r]) => g.fillCircle(x, y, r + 6));
    g.fillStyle(0x2a9f9a); leaves.forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(0x52d6c3); leaves.forEach(([x, y, r]) => g.fillCircle(x - 8, y - 10, r * 0.6));
    g.fillStyle(0xfff6a8); [[100, 80], [150, 100], [90, 130], [170, 135], [130, 60]].forEach(([x, y]) => g.fillCircle(x, y, 5));
  });
  tex(scene, 'stump', 256, 256, (g) => {
    rrectO(g, 106, 216, 44, 40, 8, 0x8a5a3a);
    g.fillStyle(0xe2b27a); g.fillEllipse(128, 216, 44, 14);
  });
  tex(scene, 'sign', 128, 128, (g) => {
    rrectO(g, 58, 60, 12, 66, 4, 0x8a5a3a, 5);
    rrectO(g, 14, 18, 100, 52, 10, 0xd9a066, 5);
    g.fillStyle(0x8a5a3a); g.fillRect(26, 32, 76, 6); g.fillRect(26, 48, 60, 6);
  });
  const lever = (key, on) => tex(scene, key, 128, 128, (g) => {
    g.lineStyle(16, OUT); g.lineBetween(64, 100, on ? 104 : 24, 34);
    g.lineStyle(9, 0xbfc6d8); g.lineBetween(64, 100, on ? 104 : 24, 34);
    circleO(g, on ? 104 : 24, 34, 12, on ? 0x4fd88a : 0xff5a5a, 5);
    rrectO(g, 30, 96, 68, 26, 8, 0x7a6a9e, 5);
  });
  lever('lever_off', false); lever('lever_on', true);
  const sw = (key, on) => tex(scene, key, 128, 128, (g) => {
    if (on) { g.fillStyle(0x5ef0e0, 0.35); g.fillCircle(64, 56, 60); }
    const p = [{ x: 64, y: 6 }, { x: 94, y: 50 }, { x: 64, y: 100 }, { x: 34, y: 50 }];
    g.fillStyle(OUT); g.fillPoints(p.map(q => ({ x: 64 + (q.x - 64) * 1.15, y: 53 + (q.y - 53) * 1.12 })), true);
    g.fillStyle(on ? 0x7ffff0 : 0x6b5aa8); g.fillPoints(p, true);
    g.fillStyle(0xffffff, on ? 0.9 : 0.35); g.fillPoints([{ x: 64, y: 14 }, { x: 84, y: 48 }, { x: 64, y: 48 }], true);
    rrectO(g, 34, 100, 60, 22, 6, 0x7a6a9e, 5);
  });
  sw('switch_off', false); sw('switch_on', true);
  tex(scene, 'plume', 128, 128, (g) => {
    const b = [[40, 72, 26], [64, 56, 32], [90, 70, 26], [62, 84, 28]];
    g.fillStyle(OUT); b.forEach(([x, y, r]) => g.fillCircle(x, y, r + 5));
    g.fillStyle(0xffffff); b.forEach(([x, y, r]) => g.fillCircle(x, y, r));
    g.fillStyle(OUT); g.fillCircle(54, 68, 6); g.fillCircle(76, 68, 6);
    g.fillStyle(0xff9fc0); g.fillCircle(46, 80, 6); g.fillCircle(86, 80, 6);
    g.lineStyle(4, OUT); g.beginPath(); g.arc(65, 76, 7, 0.3, Math.PI - 0.3); g.strokePath();
  });
  tex(scene, 'spark', 32, 32, (g) => {
    g.fillStyle(0xffffff); g.fillCircle(16, 16, 8);
    g.fillStyle(0xffffff, 0.4); g.fillCircle(16, 16, 15);
  });
}

// ---------- Plateformes : dessinées à la largeur voulue ----------
// Le dessus de la plateforme est à 20 px du haut de l'image.
export const PLATFORM_TOP = 20;

export function platformTexture(scene, type, w, U = null) {
  const pal = U ? { c: U.cloud, t: U.cloudTop, r: U.rock, g: U.glow, id: U.id } : { c: 0xcfc4f7, t: 0xf3efff, r: 0x8a79b8, g: 0x5ef0e0, id: 'base' };
  const key = `plat_${pal.id}_${type}_${w}`;
  return tex(scene, key, w, 120, (g) => {
    if (type === 'cloud') {
      const bumps = [];
      for (let x = 30; x < w - 20; x += 64) bumps.push([x, 34, 26 + ((x * 7) % 11)]);
      g.fillStyle(OUT);
      g.fillRoundedRect(0, 16, w, 76, 36);
      bumps.forEach(([x, y, r]) => g.fillCircle(x, y, r + 6));
      g.fillStyle(pal.c); g.fillRoundedRect(6, 22, w - 12, 64, 30);
      g.fillStyle(pal.t);
      g.fillRoundedRect(6, 22, w - 12, 42, 22);
      bumps.forEach(([x, y, r]) => g.fillCircle(x, y, r));
      g.fillStyle(0xffffff, 0.6);
      bumps.forEach(([x, y, r]) => g.fillCircle(x - r * 0.3, y - r * 0.35, r * 0.35));
    } else if (type === 'rock') {
      g.fillStyle(OUT); g.fillRoundedRect(0, 14, w, 58, 22);
      g.fillTriangle(16, 60, w - 16, 60, w / 2, 116);
      g.fillStyle(darken(pal.r, 0.8)); g.fillTriangle(26, 60, w - 26, 60, w / 2, 106);
      g.fillStyle(pal.r); g.fillRoundedRect(6, 20, w - 12, 46, 18);
      g.fillStyle(pal.g); g.fillRoundedRect(10, 20, w - 20, 10, 5);
      g.fillStyle(0xffffff, 0.7);
      for (let x = 24; x < w - 20; x += 46) g.fillCircle(x, 48, 4);
    } else if (type === 'bridge') {
      g.lineStyle(6, OUT); g.lineBetween(0, 10, w, 10);
      g.lineStyle(3, 0xd9b27a); g.lineBetween(0, 10, w, 10);
      for (let x = 0; x < w; x += 44) {
        g.fillStyle(OUT); g.fillRect(x + 2, 16, 40, 30);
        g.fillStyle(0xb07b48); g.fillRect(x + 6, 20, 32, 22);
        g.fillStyle(0x8a5a3a); g.fillRect(x + 6, 34, 32, 4);
      }
    } else if (type === 'boat') {
      g.fillStyle(OUT); g.fillRoundedRect(0, 16, w, 70, { tl: 6, tr: 6, bl: 40, br: 40 });
      g.fillStyle(0xb07b48); g.fillRoundedRect(6, 22, w - 12, 58, { tl: 4, tr: 4, bl: 34, br: 34 });
      g.fillStyle(0x8a5a3a); for (let y = 40; y < 80; y += 16) g.fillRect(10, y, w - 20, 4);
      g.fillStyle(0xffe27a); for (let x = 30; x < w - 20; x += 60) g.fillCircle(x, 50, 7);
    }
  });
}

// ---------- Formes provisoires des autres univers ----------
const lighten = (c, f = 0.35) => {
  const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
  return ((r + (255 - r) * f) << 16) | ((gg + (255 - gg) * f) << 8) | (b + (255 - b) * f);
};

// Monstre provisoire : blob (marche), flyer (vole), big (gros costaud).
export function monsterPlaceholder(scene, key, shape, color) {
  return tex(scene, key, 256, 256, (g) => {
    if (shape === 'flyer') {
      const wing = (dir) => {
        const p = [{ x: 128, y: 110 }, { x: 128 + dir * 112, y: 76 }, { x: 128 + dir * 96, y: 124 }, { x: 128 + dir * 104, y: 150 }, { x: 128 + dir * 60, y: 140 }];
        g.fillStyle(OUT); g.fillPoints(p.map(q => ({ x: q.x + dir * 4, y: q.y + 4 })), true);
        g.fillStyle(darken(color, 0.75)); g.fillPoints(p, true);
      };
      wing(-1); wing(1);
      circleO(g, 128, 124, 46, color);
      g.fillStyle(lighten(color, 0.4)); g.fillCircle(116, 108, 16);
      eyes(g, 112, 146, 120, 12, true);
    } else if (shape === 'big') {
      circleO(g, 128, 150, 86, color, 7);
      g.fillStyle(lighten(color, 0.3)); g.fillCircle(100, 118, 30);
      eyes(g, 104, 156, 134, 17, true);
      g.fillStyle(OUT); g.fillRoundedRect(92, 178, 74, 26, 12);
      g.fillStyle(0xffffff); g.fillTriangle(102, 178, 116, 178, 109, 192); g.fillTriangle(142, 178, 156, 178, 149, 192);
      rrectO(g, 84, 222, 30, 22, 10, darken(color, 0.7), 5); rrectO(g, 144, 222, 30, 22, 10, darken(color, 0.7), 5);
    } else {
      rrectO(g, 64, 96, 128, 120, 56, color, 7);
      g.fillStyle(lighten(color, 0.35)); g.fillCircle(96, 124, 20);
      g.fillStyle(OUT); g.fillTriangle(76, 104, 96, 96, 78, 66); g.fillTriangle(180, 104, 160, 96, 178, 66);
      eyes(g, 112, 152, 142, 14, true);
      g.lineStyle(6, OUT); g.beginPath(); g.arc(132, 190, 14, Math.PI + 0.4, -0.4); g.strokePath();
      rrectO(g, 80, 212, 30, 18, 8, darken(color, 0.7), 5); rrectO(g, 146, 212, 30, 18, 8, darken(color, 0.7), 5);
    }
  });
}

// Boss provisoire : un gros personnage rond avec une couronne, aux couleurs de son univers.
export function bossPlaceholder(scene, key, color, accent) {
  return tex(scene, key, 512, 512, (g) => {
    circleO(g, 256, 290, 170, color, 10);
    g.fillStyle(lighten(color, 0.3)); g.fillCircle(200, 230, 60);
    const crown = [{ x: 170, y: 150 }, { x: 190, y: 70 }, { x: 225, y: 120 }, { x: 256, y: 50 }, { x: 287, y: 120 }, { x: 322, y: 70 }, { x: 342, y: 150 }];
    g.fillStyle(OUT); g.fillPoints(crown.map(p => ({ x: p.x, y: p.y - 8 })).concat([{ x: 350, y: 160 }, { x: 162, y: 160 }]), true);
    g.fillStyle(0xffcf3f); g.fillPoints(crown.concat([{ x: 342, y: 150 }, { x: 170, y: 150 }]), true);
    g.fillStyle(accent, 0.35); g.fillCircle(206, 270, 48); g.fillCircle(306, 270, 48);
    g.fillStyle(0xffffff); g.fillCircle(206, 270, 30); g.fillCircle(306, 270, 30);
    g.fillStyle(OUT); g.fillCircle(214, 274, 16); g.fillCircle(314, 274, 16);
    g.lineStyle(12, OUT); g.lineBetween(166, 218, 236, 244); g.lineBetween(346, 218, 276, 244);
    g.lineStyle(10, OUT); g.beginPath(); g.arc(256, 372, 44, Math.PI + 0.5, -0.5); g.strokePath();
    rrectO(g, 150, 440, 70, 40, 18, darken(color, 0.7), 7); rrectO(g, 292, 440, 70, 40, 18, darken(color, 0.7), 7);
  });
}

// Arbre provisoire aux couleurs de l'univers.
export function treePlaceholder(scene, U) {
  const key = 'tree_' + U.id;
  return tex(scene, key, 256, 256, (g) => {
    rrectO(g, 108, 140, 40, 112, 10, 0x8a5a3a);
    circleO(g, 128, 100, 70, darken(U.glow, 0.6));
    g.fillStyle(U.glow, 0.9); g.fillCircle(104, 80, 26); g.fillCircle(152, 108, 18);
  });
}

export function createAllTextures(scene, colors) {
  colors.forEach(c => heroTexture(scene, c));
  monsterTextures(scene);
  bossTextures(scene);
  itemTextures(scene);
}
