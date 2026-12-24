// Une image n'a pas pu être chargée (connexion coupée) : on le dit, et on propose de réessayer.
// Le jeu ne dessine jamais de forme à la place d'une image.
const lost = new WeakMap();   // scène -> nombre d'images qui manquent

// À appeler avant de charger des images.
export function watchImages(scene) {
  lost.set(scene, 0);
  scene.load.on('loaderror', () => lost.set(scene, lost.get(scene) + 1));
}

// À appeler quand le chargement est fini. S'il manque des images, renvoie true et affiche la question ;
// « Réessayer » relance la scène, qui ne charge que ce qui manque.
export function askIfMissing(scene) {
  if (!lost.get(scene)) return false;
  const box = document.getElementById('missing'), go = document.getElementById('missing-go');
  go.onclick = () => { box.hidden = true; scene.scene.restart(); };
  box.hidden = false;
  go.focus();
  return true;
}
