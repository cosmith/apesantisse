import { GAME_W, GAME_H } from '../config.js';

// Vitesse de défilement de chaque couche du décor peint, du ciel (immobile) au premier plan.
const SPEEDS = [0, 0.08, 0.2, 0.4];
// Les couches dépassent un peu de l'écran : quand la caméra tremble, on ne voit pas ce qu'il y a derrière leur bord.
const OVER_X = 20, OVER_Y = 11;

// Le fond d'un niveau : une image par couche, qui défilent à des vitesses différentes pour donner de la profondeur.
export class Backdrop {
  constructor(scene, layers) {
    const w = GAME_W + 2 * OVER_X, h = GAME_H + 2 * OVER_Y;
    this.layers = layers.map((key, i) => {
      const zoom = h / scene.textures.get(key).getSourceImage().height;
      const image = scene.add.tileSprite(-OVER_X, -OVER_Y, w, h, key).setOrigin(0).setScrollFactor(0).setDepth(-100 + i);
      image.setTileScale(zoom, zoom);
      return { image, zoom, speed: SPEEDS[i] };
    });
  }

  update(scrollX) {
    for (const { image, zoom, speed } of this.layers) image.tilePositionX = scrollX * speed / zoom;
  }
}
