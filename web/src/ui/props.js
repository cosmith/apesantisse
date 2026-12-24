// Objets et effets dessinés sur canvas : bouclier du boss, boules d'attaque, coup de hache,
// halos, ombre des héros, copeaux, horloge, engrenage…
import { canvasTex, roundRect, seeded } from './canvas.js';
import { UI } from './theme.js';

const INK = '#2a1740';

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
