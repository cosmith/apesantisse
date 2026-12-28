// How the 1920 x 1080 picture of the game sits in the canvas, in canvas pixels.
import { SCREEN_W, SCREEN_H, canvas } from './page.js';

const MAX_OVERSCAN = 180;
export const viewport = {
  scale: 1, marginX: 0, marginY: 0,
  overscan: 0,                 // extra picture shown above and below on screens taller than 16:9, in game pixels
};

export function updateViewport() {
  const ratio = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  let scale = Math.min(w / SCREEN_W, h / SCREEN_H);
  // within three pixels, fill the canvas rather than leave a thin black line
  if (w - SCREEN_W * scale < 6 && h - SCREEN_H * scale < 6) scale = Math.max(w / SCREEN_W, h / SCREEN_H);
  viewport.scale = scale;
  viewport.marginX = (w - SCREEN_W * scale) / 2;
  viewport.marginY = (h - SCREEN_H * scale) / 2;
  viewport.overscan = Math.min(Math.max(viewport.marginY / scale, 0), MAX_OVERSCAN);
}
