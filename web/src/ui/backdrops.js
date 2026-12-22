// Décors des écrans hors niveau : nuit étoilée, ciel de la carte, rayons de lumière, étincelles.
import { canvasTex, seeded } from './canvas.js';

// Rayons de lumière tournants derrière un objet (victoire, cristal) : faisceaux doux qui s'estompent.
export function lightRays(scene, x, y, radius, color = 0xfff2a8) {
  const key = canvasTex(scene, 'ui_rays', 512, 512, (ctx) => {
    const c = 256;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, half = Math.PI / (i % 2 ? 30 : 19);
      const g = ctx.createRadialGradient(c, c, 20, c, c, 250);
      g.addColorStop(0, `rgba(255,255,255,${i % 2 ? 0.5 : 0.75})`); g.addColorStop(0.6, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(c, c); ctx.arc(c, c, 250, a - half, a + half); ctx.closePath(); ctx.fill();
    }
    const rg = ctx.createRadialGradient(c, c, 0, c, c, 150);
    rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, 512, 512);
  });
  const g = scene.add.image(x, y, key).setTint(color).setScale(radius / 250).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD);
  scene.tweens.add({ targets: g, angle: 360, duration: 26000, repeat: -1 });
  return g;
}

// Étincelles qui flottent (décor d'écran)
export function sparkles(scene, n, area, depth = 0) {
  const key = canvasTex(scene, 'ui_spark', 24, 24, (ctx) => {
    const g = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(160,250,240,.8)'); g.addColorStop(1, 'rgba(160,250,240,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 24, 24);
  });
  const list = [];
  for (let i = 0; i < n; i++) {
    const s = scene.add.image(area.x + Math.random() * area.w, area.y + Math.random() * area.h, key).setDepth(depth).setScale(0.4 + Math.random() * 0.9).setAlpha(0);
    scene.tweens.add({ targets: s, alpha: { from: 0, to: 0.9 }, y: s.y - 40 - Math.random() * 60, duration: 2000 + Math.random() * 2500, yoyo: true, repeat: -1, delay: Math.random() * 3000, ease: 'Sine.InOut' });
    list.push(s);
  }
  return list;
}

// Fond d'écran nuit étoilée violette (pour les écrans hors niveau)
export function nightBackdrop(scene, W, H) {
  canvasTex(scene, 'ui_night', 960, 540, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#120934'); g.addColorStop(0.55, '#2b1666'); g.addColorStop(1, '#155a6e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.6})`;
      ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h * 0.8, Math.random() * 1.4 + 0.3, 0, Math.PI * 2); ctx.fill();
    }
    const rg = ctx.createRadialGradient(w / 2, h * 1.1, 10, w / 2, h * 1.1, h);
    rg.addColorStop(0, 'rgba(98,243,228,.35)'); rg.addColorStop(1, 'rgba(98,243,228,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  });
  return scene.add.image(W / 2, H / 2, 'ui_night').setDisplaySize(W, H);
}

// Fond étoilé bleu, calme, pour la carte des mondes (lisible derrière les médaillons)
export function starryBlue(scene, W, H) {
  canvasTex(scene, 'ui_starry', 1920, 1080, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#050b2e'); g.addColorStop(0.5, '#0b1d5c'); g.addColorStop(1, '#0a2a6e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const neb = [[0.2, 0.3, 420, '70,120,255'], [0.8, 0.25, 380, '90,160,255'], [0.55, 0.8, 520, '60,200,255'], [0.1, 0.85, 300, '120,110,255']];
    for (const [x, y, r, c] of neb) {
      const rg = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r);
      rg.addColorStop(0, `rgba(${c},.22)`); rg.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    }
    const rnd = seeded(7);
    for (let i = 0; i < 700; i++) {
      const r = rnd() < 0.92 ? rnd() * 1.3 + 0.4 : rnd() * 1.6 + 1.6;
      ctx.fillStyle = `rgba(${rnd() < 0.3 ? '190,215,255' : '255,255,255'},${0.35 + rnd() * 0.6})`;
      ctx.beginPath(); ctx.arc(rnd() * w, rnd() * h, r, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w, y = rnd() * h, l = 8 + rnd() * 10;
      ctx.strokeStyle = 'rgba(220,235,255,.75)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.moveTo(x, y - l); ctx.lineTo(x, y + l); ctx.stroke();
    }
  });
  return scene.add.image(W / 2, H / 2, 'ui_starry').setDisplaySize(W, H);
}
