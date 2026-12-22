// Objets dessinés sur canvas dans le style du jeu (contour foncé, bois chaud, lueurs) :
// planche, grand tronc, panneau de chantier, coque du bateau volant, bouclier du boss,
// socle des cristaux, boules d'attaque, coup de hache, halos, ombre des héros, engrenage…
import { canvasTex, roundRect, seeded } from './canvas.js';
import { UI } from './theme.js';

const INK = '#2a1740';

function wood(ctx, x, y, w, h, r, light = '#e3ad6e', dark = '#a2693a') {
  roundRect(ctx, x, y, w, h, r);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, light); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fill();
}
function grain(ctx, x, y, w, h, n = 2) {
  ctx.save();
  ctx.strokeStyle = 'rgba(110,64,30,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const yy = y + h * (0.42 + i * 0.26), a = x + w * (0.1 + i * 0.22), b = x + w * (0.55 + i * 0.2);
    ctx.beginPath(); ctx.moveTo(a, yy); ctx.quadraticCurveTo((a + b) / 2, yy + 3, Math.min(b, x + w - 10), yy); ctx.stroke();
  }
  ctx.restore();
}
function nail(ctx, x, y, r = 4) {
  ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#e6e9f5'; ctx.fill();
  ctx.beginPath(); ctx.arc(x - 1, y - 1, r * 0.4, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
}

// Planche posée par les joueurs. Le dessus (là où on marche) est à PLANK_TOP px du haut de l'image.
export const PLANK_TOP = 7;
export function plankKey(scene, w) {
  return canvasTex(scene, `prop_plank_${w}`, w + 14, 52, (ctx) => {
    const x = 7, y = PLANK_TOP, h = 30;
    // deux petites cales en dessous
    ctx.fillStyle = INK;
    [x + w * 0.22, x + w * 0.78].forEach(cx => { ctx.beginPath(); ctx.moveTo(cx - 20, y + h - 2); ctx.lineTo(cx + 20, y + h - 2); ctx.lineTo(cx, y + h + 14); ctx.closePath(); ctx.fill(); });
    ctx.fillStyle = '#7c4d2a';
    [x + w * 0.22, x + w * 0.78].forEach(cx => { ctx.beginPath(); ctx.moveTo(cx - 13, y + h - 2); ctx.lineTo(cx + 13, y + h - 2); ctx.lineTo(cx, y + h + 8); ctx.closePath(); ctx.fill(); });
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 11); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, x, y, w, h, 8);
    ctx.save(); roundRect(ctx, x, y, w, h, 8); ctx.clip();
    ctx.fillStyle = 'rgba(255,240,200,.55)'; ctx.fillRect(x, y, w, 5);
    ctx.fillStyle = 'rgba(60,30,10,.22)'; ctx.fillRect(x, y + h - 7, w, 7);
    ctx.restore();
    grain(ctx, x, y, w, h, 2);
    nail(ctx, x + 14, y + h / 2); nail(ctx, x + w - 14, y + h / 2);
  });
}

// Grand tronc (le mât du bateau) : trop lourd pour un seul héros.
export function logKey(scene, len) {
  return canvasTex(scene, `prop_log_${len}`, len + 16, 64, (ctx) => {
    const x = 8, y = 10, h = 42;
    roundRect(ctx, x - 4, y - 4, len + 8, h + 8, 24); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, x, y, len, h, 20, '#b98350', '#6e4627');
    ctx.save(); roundRect(ctx, x, y, len, h, 20); ctx.clip();
    ctx.fillStyle = 'rgba(255,225,170,.35)'; ctx.fillRect(x, y + 3, len, 7);
    ctx.strokeStyle = 'rgba(70,40,18,.6)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = x + 30 + i * (len - 90) / 6, yy = y + 14 + (i % 3) * 9;
      ctx.beginPath(); ctx.moveTo(a, yy); ctx.quadraticCurveTo(a + 22, yy + 4, a + 44, yy); ctx.stroke();
    }
    ctx.restore();
    // bout coupé (cernes)
    ctx.beginPath(); ctx.ellipse(x + len - 13, y + h / 2, 13, h / 2, 0, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + len - 13, y + h / 2, 10, h / 2 - 4, 0, 0, Math.PI * 2); ctx.fillStyle = '#f0cf9c'; ctx.fill();
    ctx.strokeStyle = '#b98350'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(x + len - 13, y + h / 2, 5, h / 2 - 11, 0, 0, Math.PI * 2); ctx.stroke();
    // deux poignées de corde
    for (const cx of [x + 52, x + len - 70]) {
      ctx.fillStyle = INK; ctx.fillRect(cx - 9, y - 4, 18, h + 8);
      ctx.fillStyle = '#e8c88e'; ctx.fillRect(cx - 5, y - 1, 10, h + 2);
      ctx.fillStyle = 'rgba(120,80,40,.6)'; for (let k = 0; k < 5; k++) ctx.fillRect(cx - 5, y + 4 + k * 8, 10, 2);
    }
  });
}

// Panneau de chantier : poteau et planche ronde où l'on affiche l'image de ce qu'on construit.
export function boardKey(scene) {
  return canvasTex(scene, 'prop_board', 170, 230, (ctx) => {
    // poteau
    roundRect(ctx, 73, 96, 24, 132, 7); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, 77, 98, 16, 128, 5, '#a8713f', '#6e4627');
    // planche
    roundRect(ctx, 8, 6, 154, 122, 26); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, 14, 12, 142, 110, 20, '#f0c486', '#b97c45');
    ctx.save(); roundRect(ctx, 14, 12, 142, 110, 20); ctx.clip();
    ctx.fillStyle = 'rgba(255,245,215,.5)'; ctx.fillRect(14, 12, 142, 7);
    ctx.fillStyle = 'rgba(60,30,10,.2)'; ctx.fillRect(14, 110, 142, 12);
    ctx.restore();
    // creux plus sombre derrière l'image
    roundRect(ctx, 30, 24, 110, 86, 16); ctx.fillStyle = 'rgba(70,38,16,.38)'; ctx.fill();
    nail(ctx, 26, 24, 3.5); nail(ctx, 144, 24, 3.5); nail(ctx, 26, 110, 3.5); nail(ctx, 144, 110, 3.5);
  });
}

// Coque du bateau volant. Le pont (là où on marche) est à HULL_DECK px du haut de l'image.
export const HULL_DECK = 44;
export function hullKey(scene, w) {
  return canvasTex(scene, `prop_hull_${w}`, w + 20, 190, (ctx) => {
    const x0 = 10, y0 = HULL_DECK, x1 = x0 + w;
    const shape = (g) => {
      ctx.beginPath();
      ctx.moveTo(x0 - g, y0 - 26 - g);                                   // poupe relevée
      ctx.lineTo(x0 + 44, y0 - g);
      ctx.lineTo(x1 - 70, y0 - g);
      ctx.quadraticCurveTo(x1 - 16, y0 - 6 - g, x1 + g, y0 - 34 - g);   // proue relevée
      ctx.quadraticCurveTo(x1 - 6 + g, y0 + 78, x1 - 96, y0 + 104 + g);
      ctx.lineTo(x0 + 78, y0 + 108 + g);
      ctx.quadraticCurveTo(x0 + 6 - g, y0 + 84, x0 - g, y0 - 26 - g);
      ctx.closePath();
    };
    shape(6); ctx.fillStyle = INK; ctx.fill();
    shape(0);
    const g = ctx.createLinearGradient(0, y0 - 30, 0, y0 + 110);
    g.addColorStop(0, '#d79a5c'); g.addColorStop(1, '#7c4d2a');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); shape(0); ctx.clip();
    // bordés
    ctx.strokeStyle = 'rgba(70,38,16,.55)'; ctx.lineWidth = 3;
    for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x0 - 10, y0 + i * 22); ctx.quadraticCurveTo((x0 + x1) / 2, y0 + i * 22 + 8, x1 + 10, y0 + i * 22 - 12); ctx.stroke(); }
    // liseré doré sous le pont
    ctx.strokeStyle = '#ffd968'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x0 - 4, y0 - 16); ctx.lineTo(x0 + 46, y0 + 9); ctx.lineTo(x1 - 70, y0 + 9); ctx.quadraticCurveTo(x1 - 20, y0 + 4, x1 + 4, y0 - 22); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,200,.3)'; ctx.fillRect(x0, y0, w, 5);
    ctx.restore();
    // hublots lumineux
    for (const hx of [x0 + 110, x0 + w / 2, x1 - 120]) {
      ctx.beginPath(); ctx.arc(hx, y0 + 52, 19, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(hx, y0 + 52, 14, 0, Math.PI * 2); ctx.fillStyle = '#ffd968'; ctx.fill();
      const rg = ctx.createRadialGradient(hx - 3, y0 + 48, 1, hx, y0 + 52, 11);
      rg.addColorStop(0, '#eafffb'); rg.addColorStop(1, '#3fc9c4');
      ctx.beginPath(); ctx.arc(hx, y0 + 52, 10, 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();
    }
    // pont : planches claires
    roundRect(ctx, x0 + 40, y0 - 5, w - 108, 12, 5); ctx.fillStyle = INK; ctx.fill();
    roundRect(ctx, x0 + 43, y0 - 2, w - 114, 6, 3); ctx.fillStyle = '#f0c486'; ctx.fill();
  });
}

// Bouclier du boss : bulle lumineuse (blanche, à teinter).
export function bubbleKey(scene) {
  return canvasTex(scene, 'prop_bubble', 520, 520, (ctx) => {
    const c = 260, R = 246;
    const rg = ctx.createRadialGradient(c, c, R * 0.55, c, c, R);
    rg.addColorStop(0, 'rgba(255,255,255,0)'); rg.addColorStop(0.78, 'rgba(255,255,255,.16)'); rg.addColorStop(0.97, 'rgba(255,255,255,.62)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(c, c, R, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(c, c, R - 6, 0, Math.PI * 2); ctx.stroke();
    // alvéoles discrètes
    ctx.save(); ctx.beginPath(); ctx.arc(c, c, R - 8, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 2;
    const s = 46;
    for (let row = -1; row < 14; row++) for (let col = -1; col < 13; col++) {
      const hx = col * s * 0.87 * 2 + (row % 2 ? s * 0.87 : 0), hy = row * s * 0.75;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; ctx.lineTo(hx + Math.cos(a) * s / 2 * 1.0, hy + Math.sin(a) * s / 2 * 1.0); }
      ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
    // reflets
    ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath(); ctx.arc(c, c, R - 34, Math.PI * 1.12, Math.PI * 1.36); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath(); ctx.arc(c, c, R - 34, Math.PI * 1.41, Math.PI * 1.47); ctx.stroke();
  });
}

// Socle en pierre des cristaux du boss.
export function pedestalKey(scene) {
  return canvasTex(scene, 'prop_pedestal', 140, 70, (ctx) => {
    const stone = (x, y, w, h, r, a, b) => {
      roundRect(ctx, x - 4, y - 4, w + 8, h + 8, r + 3); ctx.fillStyle = INK; ctx.fill();
      roundRect(ctx, x, y, w, h, r);
      const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b);
      ctx.fillStyle = g; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(x + 8, y + 3, w - 16, 3);
    };
    stone(14, 36, 112, 28, 9, '#a79ad8', '#5d4f96');
    stone(30, 10, 80, 30, 9, '#c0b4ec', '#7566b4');
    ctx.fillStyle = '#62f3e4'; ctx.globalAlpha = 0.85;
    for (const x of [44, 70, 96]) { ctx.beginPath(); ctx.moveTo(x, 19); ctx.lineTo(x + 5, 25); ctx.lineTo(x, 31); ctx.lineTo(x - 5, 25); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
}

// Boule d'attaque lumineuse (blanche, à teinter) et sa traînée.
export function orbKey(scene) {
  return canvasTex(scene, 'prop_orb', 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.28, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  });
}
export function coreKey(scene) {
  return canvasTex(scene, 'prop_core', 64, 64, (ctx) => {
    ctx.beginPath(); ctx.arc(32, 32, 26, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    const g = ctx.createRadialGradient(26, 24, 2, 32, 32, 22);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(1, '#cfcfe6');
    ctx.beginPath(); ctx.arc(32, 32, 21, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  });
}

// Vague au sol (blanche, à teinter) : une crête qui avance.
export function waveKey(scene) {
  // Onde de choc : un croissant de lumière bombé vers l'avant (elle avance vers la droite), suivi d'un écho plus pâle.
  return canvasTex(scene, 'prop_wave2', 230, 250, (ctx) => {
    const crescent = (ox, alpha, sc) => {
      ctx.save();
      ctx.translate(ox, 125); ctx.scale(sc, sc); ctx.translate(0, -125);
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(70, 125, 112, -1.25, 1.25);
      ctx.arc(-80, 125, 213.6, 0.521, -0.521, true);
      ctx.closePath();
      const g = ctx.createLinearGradient(112, 0, 184, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,1)');
      ctx.fillStyle = g; ctx.fill();
      ctx.shadowColor = '#fff'; ctx.shadowBlur = 18;
      ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.arc(70, 125, 110, -1.12, 1.12); ctx.stroke();
      ctx.restore();
    };
    crescent(-58, 0.28, 0.72);
    crescent(-26, 0.5, 0.86);
    crescent(34, 1, 1);
  });
}

// Coup de hache : croissant lumineux.
export function slashKey(scene) {
  return canvasTex(scene, 'prop_slash', 220, 260, (ctx) => {
    ctx.save();
    ctx.shadowColor = 'rgba(150,245,255,.9)'; ctx.shadowBlur = 18;
    const g = ctx.createLinearGradient(40, 0, 200, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(210,250,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(60, 22);
    ctx.quadraticCurveTo(236, 130, 60, 238);
    ctx.quadraticCurveTo(168, 130, 60, 22);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  });
}

// Ombre douce sous les héros (carte du monde).
export function shadowKey(scene) {
  return canvasTex(scene, 'prop_shadow', 160, 60, (ctx) => {
    const g = ctx.createRadialGradient(80, 30, 4, 80, 30, 76);
    g.addColorStop(0, 'rgba(20,10,42,.55)'); g.addColorStop(1, 'rgba(20,10,42,0)');
    ctx.save(); ctx.scale(1, 0.38); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(80, 78, 76, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
}

// Éclat de bois (caisse cassée, coup de marteau).
export function chipKey(scene) {
  return canvasTex(scene, 'prop_chip', 28, 14, (ctx) => {
    roundRect(ctx, 0, 0, 28, 14, 4); ctx.fillStyle = INK; ctx.fill();
    roundRect(ctx, 3, 3, 22, 8, 2); ctx.fillStyle = '#d9a066'; ctx.fill();
  });
}

// Petit rond (blanc, à teinter) : montre quel héros est prêt à porter le tronc.
export function dotKey(scene) {
  return canvasTex(scene, 'prop_dot', 36, 36, (ctx) => {
    ctx.beginPath(); ctx.arc(18, 18, 15, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(18, 18, 10.5, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
  });
}

// Colonne de lumière douce (blanche, à teinter) : annonce l'endroit où une attaque va tomber.
export function beamKey(scene) {
  return canvasTex(scene, 'prop_beam', 128, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 128, 256);
  });
}

// Étal du marchand ambulant, en deux images : le fond (poteaux, toit rayé) et le comptoir devant le marchand.
export function stallBackKey(scene) {
  return canvasTex(scene, 'prop_stall_back', 340, 330, (ctx) => {
    // poteaux
    for (const x of [34, 286]) {
      roundRect(ctx, x - 4, 70, 28, 256, 8); ctx.fillStyle = INK; ctx.fill();
      wood(ctx, x, 74, 20, 248, 6, '#b98350', '#6e4627');
    }
    // fond de tissu sombre derrière le marchand
    roundRect(ctx, 50, 96, 240, 200, 10); ctx.fillStyle = 'rgba(42,23,64,.55)'; ctx.fill();
    // toit rayé à festons
    const stripes = 6, sw = 300 / stripes, top = 14, h = 78;
    ctx.save();
    ctx.beginPath(); ctx.moveTo(14, top + 18); ctx.quadraticCurveTo(170, top - 14, 326, top + 18); ctx.lineTo(326, top + h);
    for (let i = stripes - 1; i >= 0; i--) ctx.arc(20 + sw * i + sw / 2, top + h, sw / 2, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = INK; ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
    ctx.clip();
    for (let i = 0; i < stripes; i++) {
      const g = ctx.createLinearGradient(0, top, 0, top + h + sw / 2);
      if (i % 2) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e6dcff'); } else { g.addColorStop(0, '#ff8fca'); g.addColorStop(1, '#e05aa6'); }
      ctx.fillStyle = g; ctx.fillRect(20 + sw * i, 0, sw + 1, 140);
    }
    ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, top, 340, 16);
    ctx.fillStyle = 'rgba(42,23,64,.18)'; ctx.fillRect(0, top + h - 6, 340, 40);
    ctx.restore();
  });
}
export function stallFrontKey(scene) {
  return canvasTex(scene, 'prop_stall_front', 340, 120, (ctx) => {
    roundRect(ctx, 8, 8, 324, 108, 16); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, 14, 14, 312, 96, 11, '#e3ad6e', '#9b6335');
    ctx.save(); roundRect(ctx, 14, 14, 312, 96, 11); ctx.clip();
    ctx.fillStyle = 'rgba(255,240,200,.5)'; ctx.fillRect(14, 14, 312, 8);
    ctx.strokeStyle = 'rgba(90,50,22,.5)'; ctx.lineWidth = 3;
    for (const x of [92, 170, 248]) { ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, 110); ctx.stroke(); }
    ctx.restore();
    // rebord du comptoir
    roundRect(ctx, 0, 0, 340, 30, 12); ctx.fillStyle = INK; ctx.fill();
    wood(ctx, 5, 5, 330, 20, 8, '#f6d39b', '#c98f52');
    nail(ctx, 30, 62); nail(ctx, 310, 62);
  });
}

// Petite horloge dorée (128 px, comme les icônes peintes), pour le temps mis dans un monde.
export function clockKey(scene) {
  return canvasTex(scene, 'prop_clock', 128, 128, (ctx) => {
    const c = 64;
    ctx.save(); ctx.shadowColor = 'rgba(20,10,42,.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    ctx.beginPath(); ctx.arc(c, c + 2, 52, 0, Math.PI * 2); ctx.fillStyle = '#140a2a'; ctx.fill(); ctx.restore();
    const rim = ctx.createLinearGradient(0, 12, 0, 116); rim.addColorStop(0, '#fff1a8'); rim.addColorStop(1, '#e0962a');
    ctx.beginPath(); ctx.arc(c, c, 49, 0, Math.PI * 2); ctx.fillStyle = rim; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#140a2a'; ctx.stroke();
    const face = ctx.createRadialGradient(c - 10, c - 14, 4, c, c, 40); face.addColorStop(0, '#ffffff'); face.addColorStop(1, '#d9ccff');
    ctx.beginPath(); ctx.arc(c, c, 37, 0, Math.PI * 2); ctx.fillStyle = face; ctx.fill();
    ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#140a2a';
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.arc(c + Math.cos(a) * 29, c + Math.sin(a) * 29, 3.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.lineCap = 'round'; ctx.strokeStyle = '#140a2a';
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c, c - 24); ctx.stroke();
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + 17, c + 9); ctx.stroke();
    ctx.beginPath(); ctx.arc(c, c, 5.5, 0, Math.PI * 2); ctx.fillStyle = '#e271c0'; ctx.fill();
  });
}

// Petite bouffée de nuage (blanche, douce) : la traînée des nuages des héros sur la carte.
export function puffKey(scene) {
  return canvasTex(scene, 'prop_puff', 72, 72, (ctx) => {
    const blob = (x, y, r) => {
      const g = ctx.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(240,234,255,.85)'); g.addColorStop(1, 'rgba(214,200,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    };
    blob(26, 40, 22); blob(44, 32, 24); blob(50, 46, 18);
  });
}

// Étincelle à quatre branches (blanche, à teinter).
export function twinkleKey(scene) {
  return canvasTex(scene, 'prop_twinkle', 40, 40, (ctx) => {
    const c = 20;
    const g = ctx.createRadialGradient(c, c, 0, c, c, 18);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c, 2); ctx.quadraticCurveTo(c + 3, c - 3, 38, c); ctx.quadraticCurveTo(c + 3, c + 3, c, 38);
    ctx.quadraticCurveTo(c - 3, c + 3, 2, c); ctx.quadraticCurveTo(c - 3, c - 3, c, 2);
    ctx.fill();
  });
}

// Halo rond flou (blanc, à teinter)
export function glowKey(scene) {
  return canvasTex(scene, 'ui_glow', 360, 360, (ctx) => {
    const g = ctx.createRadialGradient(180, 180, 60, 180, 180, 180);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.55, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 360);
  });
}

// Engrenage doré sur pastille violette : le bouton des paramètres.
export function gearKey(scene) {
  return canvasTex(scene, 'ui_gear2', 124, 124, (ctx) => {
    const c = 62;
    // pastille violette, comme les médaillons du jeu
    ctx.save(); ctx.shadowColor = 'rgba(203,184,255,.9)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(c, c, 46, 0, Math.PI * 2);
    const bg = ctx.createRadialGradient(c, c - 16, 4, c, c, 46); bg.addColorStop(0, '#6a48c0'); bg.addColorStop(1, '#1d1045');
    ctx.fillStyle = bg; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(c, c, 46, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(c, c, 39.5, 0, Math.PI * 2); ctx.lineWidth = 3.5; ctx.strokeStyle = UI.lilac; ctx.stroke();
    // la roue dentée
    ctx.translate(c, c);
    const teeth = 8, r0 = 18, r1 = 27;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      [[r0, -0.27], [r1, -0.16], [r1, 0.16], [r0, 0.27]].forEach(([r, da]) => ctx.lineTo(Math.cos(a + da) * r, Math.sin(a + da) * r));
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -27, 0, 27); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#bfa9ff');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 3.5; ctx.lineJoin = 'round'; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fillStyle = '#2a1760'; ctx.fill(); ctx.stroke();
  });
}

// Masse de nuages doux : cache les mondes encore fermés de la carte.
export function veilKey(scene) {
  if (scene.textures.exists('nuages_voile')) return 'nuages_voile';
  return canvasTex(scene, 'ui_veil', 900, 700, (ctx, w, h) => {
    const rnd = seeded(3);
    ctx.filter = 'blur(6px)';
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      const x = w / 2 + Math.cos(a) * r * w * 0.33, y = h / 2 + Math.sin(a) * r * h * 0.3;
      const rad = 70 + rnd() * 80;
      const g = ctx.createRadialGradient(x, y - rad * 0.3, rad * 0.1, x, y, rad);
      g.addColorStop(0, '#f2ecff'); g.addColorStop(0.7, '#b9aee0'); g.addColorStop(1, 'rgba(140,125,190,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
    }
  });
}
