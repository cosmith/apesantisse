// Les lumières et les ombres douces : de simples dégradés sans bord, blancs et à teinter (sauf l'ombre).
import { canvasTex } from './canvas.js';

// Halo rond
export function glowKey(scene) {
  return canvasTex(scene, 'lueur', 360, 360, (ctx) => {
    const g = ctx.createRadialGradient(180, 180, 60, 180, 180, 180);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.55, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 360, 360);
  });
}

// Colonne de lumière : annonce l'endroit où une attaque va tomber.
export function beamKey(scene) {
  return canvasTex(scene, 'lueur_colonne', 128, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
    ctx.globalCompositeOperation = 'destination-in';
    const v = ctx.createLinearGradient(0, 0, 0, 256);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 128, 256);
  });
}

// Ombre au sol, sous les nuages des héros sur la carte
export function shadowKey(scene) {
  return canvasTex(scene, 'ombre', 160, 60, (ctx) => {
    const g = ctx.createRadialGradient(80, 78, 4, 80, 78, 76);
    g.addColorStop(0, 'rgba(20,10,42,.55)'); g.addColorStop(1, 'rgba(20,10,42,0)');
    ctx.scale(1, 0.38); ctx.fillStyle = g; ctx.fillRect(0, 0, 160, 158);
  });
}
