import { GAME_W, GAME_H } from '../config.js';

// Vitesse de défilement de chaque couche du décor peint, du ciel (immobile) au premier plan.
const SPEEDS = [0, 0.08, 0.2, 0.4];
// Les couches dépassent un peu de l'écran : quand la caméra tremble, on ne voit pas ce qu'il y a derrière leur bord.
const OVER_X = 20, OVER_Y = 11;

// Le fond d'un niveau. layers : images peintes, une par couche (null = ciel dessiné aux couleurs de l'univers).
export class Backdrop {
  constructor(scene, U, layers, levelWidth) {
    this.layers = [];
    if (layers) this.paint(scene, layers); else this.draw(scene, U, levelWidth);
  }

  // Couches qui défilent à des vitesses différentes : effet de profondeur.
  paint(scene, layers) {
    const w = GAME_W + 2 * OVER_X, h = GAME_H + 2 * OVER_Y;
    this.layers = layers.map((key, i) => {
      const zoom = h / scene.textures.get(key).getSourceImage().height;
      const image = scene.add.tileSprite(-OVER_X, -OVER_Y, w, h, key).setOrigin(0).setScrollFactor(0).setDepth(-100 + i);
      image.setTileScale(zoom, zoom);
      return { image, zoom, speed: SPEEDS[i] };
    });
  }

  draw(scene, U, levelWidth) {
    const key = 'sky_' + U.id;
    if (!scene.textures.exists(key)) {
      const c = scene.textures.createCanvas(key, GAME_W, GAME_H);
      const ctx = c.getContext();
      const grd = ctx.createLinearGradient(0, 0, 0, GAME_H);
      grd.addColorStop(0, U.sky[0]); grd.addColorStop(0.5, U.sky[1]); grd.addColorStop(1, U.sky[2]);
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      c.refresh();
    }
    scene.add.image(0, 0, key).setOrigin(0).setScrollFactor(0).setDepth(-100);
    const rnd = new Phaser.Math.RandomDataGenerator([U.id]);
    const clouds = (factor, color, alpha, y0, y1, size, depth) => {
      const g = scene.add.graphics().setScrollFactor(factor).setDepth(depth);
      const width = GAME_W + levelWidth * factor;
      for (let x = -200; x < width; x += rnd.between(380, 620)) {
        const y = rnd.between(y0, y1), s = size * rnd.realInRange(0.7, 1.3);
        g.fillStyle(color, alpha);
        g.fillCircle(x, y, s); g.fillCircle(x + s, y - s * 0.4, s * 1.1); g.fillCircle(x + s * 2.1, y, s * 0.9);
        g.fillRoundedRect(x - s * 0.5, y, s * 3.2, s * 0.8, s * 0.4);
      }
    };
    clouds(0.15, U.cloudTop, 0.18, 250, 700, 90, -80);
    clouds(0.35, U.cloud, 0.22, 400, 900, 70, -70);
  }

  update(scrollX) {
    for (const { image, zoom, speed } of this.layers) image.tilePositionX = scrollX * speed / zoom;
  }
}
