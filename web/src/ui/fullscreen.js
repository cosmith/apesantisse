// Entre dans le plein écran ou en sort (le navigateur peut refuser : tant pis).
export const isFullscreen = () => !!document.fullscreenElement;
export function toggleFullscreen() {
  try {
    (isFullscreen() ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
  } catch (e) { /* refusé */ }
}
