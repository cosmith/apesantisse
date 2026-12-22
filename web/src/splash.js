// L'image d'accueil : Entrée reprend la partie sauvegardée, sinon montre l'écran des prénoms (main.js).
// Script classique, pas un module : il répond tout de suite, sans attendre les fichiers du jeu.
(function () {
  function fit() { document.documentElement.style.setProperty('--s', Math.min(window.innerWidth / 1920, window.innerHeight / 1080)); }
  fit(); window.addEventListener('resize', fit);
  var sp = document.getElementById('splash'), menu = document.getElementById('menu');
  var hasSave = false;
  try { var d = JSON.parse(localStorage.getItem('apesantisse-partie') || 'null'); hasSave = !!(d && d.names); } catch (e) {}
  var nb = document.getElementById('splash-new');
  nb.hidden = !hasSave;
  if (hasSave) document.getElementById('splash-go').textContent = 'Appuie sur Entrée pour continuer';
  function close() { sp.hidden = true; document.removeEventListener('keydown', onKey); }
  function showMenu() {
    close(); menu.hidden = false;
    var n = document.getElementById('name1'); if (n) n.focus();
  }
  var started = false;
  function go() {
    if (sp.hidden || started) return;
    // reprise directe : l'image d'accueil reste affichée jusqu'à ce que le jeu soit prêt
    if (hasSave && window.__continueGame && window.__continueGame()) {
      started = true; document.removeEventListener('keydown', onKey);
      document.getElementById('splash-go').textContent = 'C\u2019est parti\u00a0!'; nb.hidden = true;
      return;
    }
    showMenu();
  }
  nb.addEventListener('click', function (e) { e.stopPropagation(); showMenu(); });
  function onKey(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }
  sp.addEventListener('click', go);
  document.addEventListener('keydown', onKey);
  // Si une nouvelle version recharge la page pendant qu'on tape les prénoms, on les remet.
  var hot = window.claude && window.claude.hot;
  var domReady = false;   // le script du jeu (module) a fini de remplir l'accueil
  document.addEventListener('DOMContentLoaded', function () { domReady = true; });
  if (hot && hot.snapshot && hot.ready) {
    try {
      hot.snapshot(function () {
        return { menu: !menu.hidden, n1: document.getElementById('name1').value, n2: document.getElementById('name2').value };
      });
      hot.ready(function (d) {
        if (!d || !d.menu) return;
        var put = function () {
          if (started || !menu.hidden && sp.hidden) return;
          showMenu();
          if (typeof d.n1 === 'string') document.getElementById('name1').value = d.n1.slice(0, 12);
          if (typeof d.n2 === 'string') document.getElementById('name2').value = d.n2.slice(0, 12);
        };
        if (domReady) put(); else document.addEventListener('DOMContentLoaded', put);
      });
    } catch (e) { /* pas grave : l'accueil normal s'affiche */ }
  }
})();
