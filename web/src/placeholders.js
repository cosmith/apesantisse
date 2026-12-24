// Formes simples dessinées par le code, pour quand une vraie image manque (voir art.js).
// Une texture déjà chargée n'est jamais redessinée. Cases de 256 px pour les personnages, 128 px pour les objets.
import { OUTLINE as OUT, HEROES } from './config.js';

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

// ---------- Héros (regarde vers la droite) ----------
function heroTexture(scene, color) {
  return tex(scene, 'hero_' + color.id, 256, 256, (g) => {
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

// ---------- Objets ----------
function itemTextures(scene) {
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
  tex(scene, 'stump', 256, 256, (g) => {
    rrectO(g, 106, 216, 44, 40, 8, 0x8a5a3a);
    g.fillStyle(0xe2b27a); g.fillEllipse(128, 216, 44, 14);
  });
  const lever = (key, on) => tex(scene, key, 128, 128, (g) => {
    g.lineStyle(16, OUT); g.lineBetween(64, 100, on ? 104 : 24, 34);
    g.lineStyle(9, 0xbfc6d8); g.lineBetween(64, 100, on ? 104 : 24, 34);
    circleO(g, on ? 104 : 24, 34, 12, on ? 0x4fd88a : 0xff5a5a, 5);
    rrectO(g, 30, 96, 68, 26, 8, 0x7a6a9e, 5);
  });
  lever('lever_off', false); lever('lever_on', true);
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

// ---------- Bateau, tronc, planche, panneau, étal et socle : à la taille de leurs images ----------
function propTextures(scene) {
  const WOOD = 0xb07b48, DARK = 0x8a5a3a;
  const boxes = (key, w, h, list) => tex(scene, key, w, h, (g) => list.forEach(box => rrectO(g, ...box)));
  boxes('coque', 392, 156, [[6, 66, 380, 84, 40, WOOD]]);
  boxes('coque_avant', 392, 156, [[6, 66, 380, 84, 40, WOOD]]);
  boxes('voile', 212, 234, [[24, 20, 164, 194, 12, 0xf1e6cc], [4, 24, 204, 14, 6, DARK], [4, 200, 204, 14, 6, DARK]]);
  boxes('helice', 104, 104, [[42, 4, 20, 96, 10, 0xd9a24a], [4, 42, 96, 20, 10, 0xd9a24a]]);
  boxes('tronc', 338, 58, [[6, 6, 326, 46, 22, DARK]]);
  boxes('planche', 196, 51, [[6, 9, 184, 30, 10, WOOD]]);
  boxes('panneau', 160, 170, [[72, 96, 16, 68, 6, DARK], [6, 14, 148, 88, 20, WOOD]]);
  boxes('etal', 340, 330, [[30, 80, 20, 244, 6, DARK], [290, 80, 20, 244, 6, DARK], [6, 6, 328, 76, 24, 0xff8fca]]);
  boxes('comptoir', 340, 131, [[16, 20, 308, 105, 12, WOOD], [6, 6, 328, 24, 10, 0xe2b27a]]);
  boxes('socle', 128, 73, [[6, 38, 116, 29, 10, 0x7a6a9e], [24, 8, 80, 30, 10, 0xa79ad8]]);
}

// ---------- Plateformes : dessinées à la largeur voulue ----------
// Le dessus de la plateforme est à 20 px du haut de l'image.
export const PLATFORM_TOP = 20;

export function platformTexture(scene, type, w, U) {
  return tex(scene, `plat_${U.id}_${type}_${w}`, w, 120, (g) => {
    if (type === 'cloud') {
      const bumps = [];
      for (let x = 30; x < w - 20; x += 64) bumps.push([x, 34, 26 + ((x * 7) % 11)]);
      g.fillStyle(OUT);
      g.fillRoundedRect(0, 16, w, 76, 36);
      bumps.forEach(([x, y, r]) => g.fillCircle(x, y, r + 6));
      g.fillStyle(U.cloud); g.fillRoundedRect(6, 22, w - 12, 64, 30);
      g.fillStyle(U.cloudTop);
      g.fillRoundedRect(6, 22, w - 12, 42, 22);
      bumps.forEach(([x, y, r]) => g.fillCircle(x, y, r));
      g.fillStyle(0xffffff, 0.6);
      bumps.forEach(([x, y, r]) => g.fillCircle(x - r * 0.3, y - r * 0.35, r * 0.35));
    } else if (type === 'rock') {
      g.fillStyle(OUT); g.fillRoundedRect(0, 14, w, 58, 22);
      g.fillTriangle(16, 60, w - 16, 60, w / 2, 116);
      g.fillStyle(darken(U.rock, 0.8)); g.fillTriangle(26, 60, w - 26, 60, w / 2, 106);
      g.fillStyle(U.rock); g.fillRoundedRect(6, 20, w - 12, 46, 18);
      g.fillStyle(U.glow); g.fillRoundedRect(10, 20, w - 20, 10, 5);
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
    }
  });
}

// ---------- Monstres, boss et arbres aux couleurs d'un univers ----------
const lighten = (c, f = 0.35) => {
  const r = (c >> 16) & 255, gg = (c >> 8) & 255, b = c & 255;
  return ((r + (255 - r) * f) << 16) | ((gg + (255 - gg) * f) << 8) | (b + (255 - b) * f);
};

// Monstre : blob (marche), flyer (vole), big (gros costaud).
export function monsterPlaceholder(scene, { key, shape, color }) {
  return tex(scene, 'mon_' + key.replace(':', '_'), 256, 256, (g) => {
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

// Boss : un gros personnage rond avec une couronne, aux couleurs de son univers.
export function bossPlaceholder(scene, U) {
  const color = U.rock, accent = U.boss.color;
  return tex(scene, 'boss_ph_' + U.id, 512, 512, (g) => {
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

export function treePlaceholder(scene, U) {
  return tex(scene, 'tree_' + U.id, 256, 256, (g) => {
    rrectO(g, 108, 140, 40, 112, 10, 0x8a5a3a);
    circleO(g, 128, 100, 70, darken(U.glow, 0.6));
    g.fillStyle(U.glow, 0.9); g.fillCircle(104, 80, 26); g.fillCircle(152, 108, 18);
  });
}

// Formes communes à toutes les scènes, dessinées une fois au démarrage.
export function makePlaceholders(scene) {
  HEROES.forEach(h => heroTexture(scene, h));
  itemTextures(scene);
  propTextures(scene);
}
