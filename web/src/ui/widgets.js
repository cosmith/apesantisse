// Kit d'interface : panneaux arrondis à contour foncé et liseré lumineux, petits cristaux,
// boutons dorés, barres brillantes, touches de clavier.
// Tout est dessiné sur des canvas (dégradés, halos) puis réutilisé comme texture.
import { GAME_W, GAME_H, TITLE_FONT } from '../config.js';
import { UI, TINT, TXT } from './theme.js';
import { canvasTex, roundRect } from './canvas.js';

// petit cristal (losange facetté) qui brille
function drawCrystal(ctx, x, y, s, color) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = s * 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.62, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.62, y); ctx.closePath();
  const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, '#3a2a8a');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(2, s * 0.18); ctx.strokeStyle = UI.ink; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.moveTo(x - s * 0.62, y); ctx.lineTo(x + s * 0.62, y);
  ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.stroke();
  ctx.restore();
}

// Panneau : halo coloré, contour foncé, fond dégradé violet, liseré lumineux, cristaux aux coins.
// opts : accent, top, bottom, radius, crystals, alpha, glow
export function panelKey(scene, w, h, o = {}) {
  const accent = o.accent || UI.cyan;
  const r = o.radius ?? 36, pad = o.glow === false ? 8 : 26;
  const key = `ui_panel_${w}x${h}_${accent}_${o.top || ''}_${o.bottom || ''}_${r}_${o.crystals !== false}_${o.alpha ?? 1}_${o.glow !== false}`;
  return canvasTex(scene, key, w + pad * 2, h + pad * 2, (ctx) => {
    const x = pad, y = pad;
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.glow !== false) {
      ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 26;
      roundRect(ctx, x, y, w, h, r); ctx.fillStyle = UI.ink; ctx.fill(); ctx.restore();
    }
    // corps
    roundRect(ctx, x, y, w, h, r);
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, o.top || '#43288a'); g.addColorStop(1, o.bottom || '#1d1045');
    ctx.fillStyle = g; ctx.fill();
    // lueur douce en haut
    ctx.save(); roundRect(ctx, x, y, w, h, r); ctx.clip();
    const rg = ctx.createRadialGradient(x + w / 2, y - h * 0.2, 10, x + w / 2, y, Math.max(w, h) * 0.75);
    rg.addColorStop(0, 'rgba(160,240,255,.22)'); rg.addColorStop(1, 'rgba(160,240,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
    // petites étincelles
    for (let i = 0; i < Math.round(w * h / 9000); i++) {
      const sx = x + ((i * 97.3) % w), sy = y + ((i * 53.7 + 31) % h), sr = 1 + (i % 3) * 0.6;
      ctx.fillStyle = `rgba(200,250,255,${0.12 + (i % 4) * 0.06})`;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // contour foncé puis liseré lumineux
    roundRect(ctx, x, y, w, h, r); ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke();
    roundRect(ctx, x + 7, y + 7, w - 14, h - 14, Math.max(4, r - 7));
    ctx.lineWidth = 3; ctx.strokeStyle = accent; ctx.globalAlpha = (o.alpha ?? 1) * 0.85; ctx.stroke();
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.crystals !== false && w > 140 && h > 90) {
      const s = Math.min(18, h / 7);
      [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]].forEach(([cx, cy]) => drawCrystal(ctx, cx, cy, s, accent));
    }
  });
}

// Ajoute un panneau centré en (x, y). Grand panneau : le cadre dessiné (cristaux aux coins), découpé en 9.
export function panel(scene, x, y, w, h, o = {}) {
  if (!o.canvas && w >= 200 && h >= 170 && scene.textures.exists('cadre')) {
    const ns = scene.add.nineslice(x, y, 'cadre', undefined, w, h, 78, 78, 78, 78);
    if (o.alpha !== undefined) ns.setAlpha(o.alpha);
    return ns;
  }
  return scene.add.image(x, y, panelKey(scene, w, h, o));
}

const BUTTON_COLORS = { gold: ['#fff1a8', '#f2ae3a'], cyan: ['#b6fff5', '#3fc9c4'], pink: ['#ffd0f0', '#e271c0'], lilac: ['#e7dcff', '#9a83e6'] };

// Bouton doré (ou autre couleur) avec texte, survol et clic.
export function button(scene, x, y, label, onClick, o = {}) {
  const w = o.w || Math.max(220, label.length * (o.size || 34) * 0.55 + 90), h = o.h || 84;
  const colors = BUTTON_COLORS[o.kind || 'gold'];
  const key = `ui_btn_${w}x${h}_${colors.join('')}`;
  canvasTex(scene, key, w + 30, h + 30, (ctx) => {
    const X = 15, Y = 12;
    // ombre portée (relief)
    roundRect(ctx, X, Y + 8, w, h - 4, h / 2); ctx.fillStyle = UI.ink; ctx.fill();
    roundRect(ctx, X, Y, w, h - 4, h / 2);
    const g = ctx.createLinearGradient(0, Y, 0, Y + h);
    g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = UI.ink; ctx.stroke();
    // reflet brillant
    ctx.save(); roundRect(ctx, X + 14, Y + 8, w - 28, (h - 4) * 0.38, h / 4); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill(); ctx.restore();
  });
  const c = scene.add.container(x, y);
  const img = scene.add.image(0, 0, key);
  const txt = scene.add.text(0, -4, label, { fontFamily: TITLE_FONT, fontSize: (o.size || 34) + 'px', fontStyle: '700', color: UI.ink }).setOrigin(0.5);
  c.add([img, txt]);
  c.setSize(w, h);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerover', () => scene.tweens.add({ targets: c, scale: 1.06, duration: 120 }));
  c.on('pointerout', () => scene.tweens.add({ targets: c, scale: 1, duration: 120 }));
  c.on('pointerdown', () => { scene.tweens.add({ targets: c, scale: 0.95, duration: 70, yoyo: true }); onClick && onClick(); });
  c.label = txt;
  return c;
}

// Pastille d'information : icône + texte dans une petite capsule sombre.
export function pillKey(scene, w, h, accent = UI.cyan) {
  const key = `ui_pill_${w}x${h}_${accent}`;
  return canvasTex(scene, key, w + 20, h + 20, (ctx) => {
    const X = 10, Y = 10;
    ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 12;
    roundRect(ctx, X, Y, w, h, h / 2); ctx.fillStyle = 'rgba(20,10,42,.82)'; ctx.fill(); ctx.restore();
    roundRect(ctx, X, Y, w, h, h / 2); ctx.lineWidth = 5; ctx.strokeStyle = UI.ink; ctx.stroke();
    roundRect(ctx, X + 5, Y + 5, w - 10, h - 10, (h - 10) / 2); ctx.lineWidth = 2; ctx.strokeStyle = accent; ctx.globalAlpha = 0.7; ctx.stroke();
  });
}

// Anneau de portrait (cercle sombre, contour, liseré de la couleur du joueur).
export function ringKey(scene, d, accent) {
  const key = `ui_ring_${d}_${accent}`;
  return canvasTex(scene, key, d + 40, d + 40, (ctx) => {
    const c = d / 2 + 20;
    ctx.save(); ctx.shadowColor = accent; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(c, c, d / 2, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(c, c - d * 0.2, 4, c, c, d / 2);
    g.addColorStop(0, '#5a3aa8'); g.addColorStop(1, '#1d1045');
    ctx.fillStyle = g; ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.arc(c, c, d / 2, 0, Math.PI * 2); ctx.lineWidth = 7; ctx.strokeStyle = UI.ink; ctx.stroke();
    ctx.beginPath(); ctx.arc(c, c, d / 2 - 7, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = accent; ctx.stroke();
  });
}

// Barre de vie / d'expérience dessinée dans un Graphics (à appeler chaque image).
// dir : 1 remplit depuis la gauche, -1 depuis la droite.
export function drawBar(g, x, y, w, h, ratio, color, o = {}) {
  const r = h / 2;
  g.fillStyle(TINT.ink, 0.95).fillRoundedRect(x - 5, y - 5, w + 10, h + 10, r + 5);
  g.fillStyle(o.back ?? 0x2e1b5c, 1).fillRoundedRect(x, y, w, h, r);
  const fw = Math.max(0, Math.min(1, ratio)) * w;
  if (fw > 1) {
    const fx = o.dir === -1 ? x + w - fw : x;
    const rr = Math.min(r, fw / 2);
    g.fillStyle(color, 1).fillRoundedRect(fx, y, fw, h, rr);
    g.fillStyle(0xffffff, 0.35).fillRoundedRect(fx + Math.min(6, fw / 4), y + 3, Math.max(0, fw - Math.min(12, fw / 2)), h * 0.3, Math.min(rr, h * 0.15));
    g.fillStyle(0x000000, 0.18).fillRect(fx + rr, y + h * 0.72, Math.max(0, fw - rr * 2), h * 0.28 - 1);
  }
  if (o.segments) {
    g.fillStyle(TINT.ink, 0.35);
    for (let i = 1; i < o.segments; i++) g.fillRect(x + (w * i) / o.segments - 1, y + 3, 2, h - 6);
  }
}

// Pendant un chargement : un titre et une barre qui avance, retirés dès que tout est là.
export function loadingBar(scene, title) {
  const bar = scene.add.graphics(), txt = scene.add.text(GAME_W / 2, GAME_H / 2 - 70, title, TXT.title(56)).setOrigin(0.5);
  const draw = (v) => { bar.clear(); drawBar(bar, GAME_W / 2 - 400, GAME_H / 2, 800, 34, v, TINT.cyan); };
  draw(0);
  scene.load.on('progress', draw);
  scene.load.once('complete', () => { scene.load.off('progress', draw); bar.destroy(); txt.destroy(); });
}

// Prénom d'un héros : petite plaque sombre bordée de sa couleur, texte blanc (lisible sur tous les décors).
export function nameTag(scene, name, color) {
  const t = scene.add.text(0, -1, name, { fontFamily: TITLE_FONT, fontSize: '24px', fontStyle: '700', color: UI.white }).setOrigin(0.5);
  const w = Math.max(70, Math.ceil(t.width) + 30), h = 36, css = color;
  const key = canvasTex(scene, `ui_tag_${w}_${css}`, w + 8, h + 8, (ctx) => {
    roundRect(ctx, 4, 4, w, h, h / 2); ctx.fillStyle = 'rgba(20,10,42,.9)'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = UI.ink; ctx.stroke();
    roundRect(ctx, 6.5, 6.5, w - 5, h - 5, (h - 5) / 2); ctx.lineWidth = 2.5; ctx.strokeStyle = css; ctx.stroke();
  });
  const c = scene.add.container(0, 0, [scene.add.image(0, 0, key), t]);
  c.boxW = w;   // pas « w » : setPosition le remet à zéro
  return c;
}

// Titre doré avec halo lumineux
export function title(scene, x, y, text, size = 80, color = UI.gold) {
  const t = scene.add.text(x, y, text, TXT.title(size, color)).setOrigin(0.5);
  // marge autour du texte : sans elle, le halo est coupé net au bord des lettres
  t.setPadding(44, 34, 44, 38);
  t.setShadow(0, 0, 'rgba(98,243,228,.75)', 22, true, false);
  return t;
}

// Touche de clavier dessinée
function keycap(scene, x, y, label, o = {}) {
  const w = Math.max(62, label.length * 18 + 34), h = 62;
  const key = `ui_key_${w}`;
  canvasTex(scene, key, w + 10, h + 14, (ctx) => {
    roundRect(ctx, 5, 10, w, h - 6, 14); ctx.fillStyle = '#9b86e8'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = UI.ink; ctx.stroke();
    roundRect(ctx, 5, 3, w, h - 10, 14); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = UI.ink; ctx.stroke();
  });
  const c = scene.add.container(x, y);
  c.add([scene.add.image(0, 0, key).setOrigin(0, 0.5), scene.add.text(w / 2 + 5, -6, label, { fontFamily: TITLE_FONT, fontSize: '28px', fontStyle: '700', color: UI.ink }).setOrigin(0.5)]);
  c.boxW = w + 10;
  return c;
}

// Une ligne de touches dessinées, chacune suivie de sa légende : [['A', 'D', 'marcher'], ['W', 'sauter']].
// « + » et « ou » s'écrivent en clair. Rend les objets créés et la largeur de la ligne.
export function keyLine(scene, x, y, items, o = {}) {
  const size = o.size || 24, col = o.color || UI.lilac, gap = o.gap ?? 20, sc = o.keyScale || 1;
  const objs = [];
  let cx = x;
  for (const k of items) {
    const label = k[k.length - 1];
    for (const cap of k.slice(0, -1)) {
      if (cap === '+' || cap === 'ou') {
        const t = scene.add.text(cx + 2, y + 6 * sc, cap, TXT.label(size, UI.white)).setOrigin(0, 0.5);
        objs.push(t); cx += t.width + 10; continue;
      }
      const c = keycap(scene, cx, y + 10 * sc, cap).setScale(sc);
      objs.push(c); cx += c.boxW * sc + 4;
    }
    if (label) {
      const t = scene.add.text(cx + 6, y + 6 * sc, label, TXT.label(size, col)).setOrigin(0, 0.5);
      objs.push(t); cx += t.width + 6;
    }
    cx += gap;
  }
  const width = cx - gap - x;
  if (o.center) objs.forEach(ob => { ob.x -= width / 2; });
  return { objs, width };
}

// Boîte de récit dessinée dans un Graphics : fond sombre, contour foncé et liseré lumineux.
export function drawBox(g, x, y, w, h, { radius = 40, alpha = 0.78, line = TINT.cyan, lineAlpha = 0.85 } = {}) {
  g.fillStyle(TINT.ink, alpha).fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(7, TINT.ink, 1).strokeRoundedRect(x, y, w, h, radius);
  g.lineStyle(3, line, lineAlpha).strokeRoundedRect(x + 8, y + 8, w - 16, h - 16, radius - 7);
}
// Légende d'une image du récit : la boîte grandit vers le haut, son bas reste à la hauteur « bottom ».
export function drawCaption(g, text, bottom) {
  const h = text.height + 50, y = bottom - h;
  text.y = y + h / 2;
  drawBox(g, 120, y, GAME_W - 240, h);
}
