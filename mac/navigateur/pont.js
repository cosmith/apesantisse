// Entre le jeu (en Blood, dans jeu.wasm) et la page : l'image, les lettres, le clavier, la souris, la partie gardée.
// Aucune règle du jeu ici. Les mêmes fonctions que mac/pont/pont.c, pour le navigateur. Le son est dans son.js.
import { son, ajoute_morceau, etat_du_son, reveille } from './son.js';

const LARGE = 1920, HAUTE = 1080;
const toile = document.getElementById('jeu'), champ = document.getElementById('texte'), mot = document.getElementById('mot');
const dis = (s) => { mot.textContent = s; mot.hidden = !s; };
const gl = toile.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });

let w = null;                  // ce que donne le jeu : sa mémoire et ses fonctions
const octets = (p, n) => new Uint8Array(w.memory.buffer, p >>> 0, n);
const reels = (p, n) => new Float32Array(w.memory.buffer, p >>> 0, n);
const lis_c = (p) => { const m = new Uint8Array(w.memory.buffer); let f = p >>> 0; while (m[f]) f++; return new TextDecoder().decode(m.subarray(p >>> 0, f)); };

// ---------------------------------------------------------------- les images : lues à plusieurs, montrées quand elles sont prêtes
const RIEN = 0, DEMANDEE = 1, EN_COURS = 2, LUE = 3, PRETE = 4;
const I = [];                  // les images du jeu, puis les dessins qu'il fait lui-même
let en_cours = 0, rates = 0;

function monte(source, large, haut, repete, douce) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (source instanceof Uint8Array) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, large, haut, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  if (douce) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, douce ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
// Les couleurs d'une image, déjà multipliées par leur transparence.
function pixels_de(bitmap) {
  const c = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', { willReadFrequently: true });
  c.drawImage(bitmap, 0, 0);
  const d = c.getImageData(0, 0, bitmap.width, bitmap.height).data;
  for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a < 255) for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] * a / 255); }
  return d;
}
async function lis_image(i) {
  i.etat = EN_COURS; en_cours++;
  try {
    const r = await fetch('assets/' + i.fichier);
    if (!r.ok) throw new Error(r.status);
    i.bitmap = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
    i.etat = i.voulue ? LUE : RIEN;
    if (!i.voulue) i.bitmap.close();
    if (rates) { rates = 0; dis(''); }
  } catch {
    // la connexion s'est coupée : on réessaie, de moins en moins souvent
    rates++;
    if (rates > 3) dis('Il manque des images : la connexion a dû se couper. Le jeu réessaie tout seul.');
    setTimeout(() => { i.etat = RIEN; }, Math.min(8000, 500 * rates));
  }
  en_cours--;
}
// Donne à la carte graphique les images qui viennent d'être lues, un peu à chaque fois. Rend la part des images voulues qui sont prêtes.
function avance_images() {
  let voulues = 0, pretes = 0, donne = 0;
  for (const i of I) {
    if (!i.fichier || !i.voulue) continue;
    voulues++;
    if (i.etat === LUE && donne < 24e6) {
      i.w = i.bitmap.width; i.h = i.bitmap.height;
      i.tex = monte(i.bitmap, i.w, i.h, i.repete, i.douce);
      if (i.garde) i.px = pixels_de(i.bitmap);
      i.bitmap.close(); i.bitmap = null;
      donne += i.w * i.h * 4;
      i.etat = PRETE;
    }
    if (i.etat === RIEN) i.etat = DEMANDEE;
    if (i.etat === DEMANDEE && en_cours < 12) lis_image(i);
    if (i.etat === PRETE) pretes++;
  }
  return voulues ? pretes / voulues : 1;
}

// ---------------------------------------------------------------- les lettres
const PAGE = 2048;
const lettres = new Map();
let pages = [], px_x = 1, px_y = 1, px_h = 0, densite = 0;
const plume = new OffscreenCanvas(512, 512).getContext('2d', { willReadFrequently: true });

function vide_lettres() {
  for (const p of pages) gl.deleteTexture(p);
  pages = []; lettres.clear(); px_x = px_y = 1; px_h = 0;
}
// Une lettre épaissie de « ep » de chaque côté, en niveaux de gris. x, y : son coin, compté depuis sa ligne.
function dessine_lettre(graisse, c, taille, ep) {
  const s = String.fromCodePoint(c), police = `${taille}px jeu${graisse}`;
  plume.font = police;
  const m = plume.measureText(s), b = Math.ceil(ep) + 1;
  const x = Math.floor(-m.actualBoundingBoxLeft) - b, y = Math.floor(-m.actualBoundingBoxAscent) - b;
  const large = Math.ceil(m.actualBoundingBoxRight) + b - x, haut = Math.ceil(m.actualBoundingBoxDescent) + b - y;
  if (!(large > 0 && haut > 0)) return null;
  if (plume.canvas.width < large || plume.canvas.height < haut) {
    plume.canvas.width = Math.max(plume.canvas.width, large); plume.canvas.height = Math.max(plume.canvas.height, haut);
  }
  plume.clearRect(0, 0, large, haut);
  plume.font = police; plume.fillStyle = plume.strokeStyle = '#fff'; plume.lineJoin = 'round'; plume.lineWidth = 2 * ep;
  plume.fillText(s, -x, -y);
  if (ep > 0) plume.strokeText(s, -x, -y);
  const d = plume.getImageData(0, 0, large, haut).data, gris = new Uint8Array(large * haut);
  for (let i = 0; i < gris.length; i++) gris[i] = d[i * 4 + 3];
  return { x, y, w: large, h: haut, gris };
}
function lettre(c, sorte, taille) {
  const cle = c + ',' + sorte + ',' + taille;
  let l = lettres.get(cle);
  if (l !== undefined) return l;
  const d = dessine_lettre([500, 700, 800][sorte & 3], c, taille / 4 * densite, (sorte >> 2) / 8 * densite);
  l = null;
  if (d) {
    if (px_x + d.w + 1 > PAGE) { px_x = 1; px_y += px_h + 1; px_h = 0; }
    if (!pages.length || px_y + d.h + 1 > PAGE) { pages.push(monte(new Uint8Array(PAGE * PAGE * 4), PAGE, PAGE, false, false)); px_x = px_y = 1; px_h = 0; }
    px_h = Math.max(px_h, d.h);
    const q = new Uint8Array(d.w * d.h * 4);
    for (let i = 0; i < d.gris.length; i++) q.fill(d.gris[i], i * 4, i * 4 + 4);
    const page = pages[pages.length - 1];
    gl.bindTexture(gl.TEXTURE_2D, page);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, px_x, px_y, d.w, d.h, gl.RGBA, gl.UNSIGNED_BYTE, q);
    l = {
      page, x0: d.x / densite, y0: d.y / densite, x1: (d.x + d.w) / densite, y1: (d.y + d.h) / densite,
      u0: px_x / PAGE, v0: px_y / PAGE, u1: (px_x + d.w) / PAGE, v1: (px_y + d.h) / PAGE,
    };
    px_x += d.w + 1;
  }
  lettres.set(cle, l);
  return l;
}

// ---------------------------------------------------------------- dessiner
let zoom = 1, marge_x = 0, marge_y = 0, bord = 0;
function cadre() {
  const r = window.devicePixelRatio || 1, l = Math.max(1, Math.round(toile.clientWidth * r)), h = Math.max(1, Math.round(toile.clientHeight * r));
  if (toile.width !== l || toile.height !== h) { toile.width = l; toile.height = h; }
  zoom = Math.min(l / LARGE, h / HAUTE);
  if (l - LARGE * zoom < 6 && h - HAUTE * zoom < 6) zoom = Math.max(l / LARGE, h / HAUTE);
  marge_x = (l - LARGE * zoom) / 2; marge_y = (h - HAUTE * zoom) / 2;
  bord = Math.min(Math.max(marge_y / zoom, 0), 180);      // sur un écran plus haut que 16/9, on montre un peu plus de décor
  if (Math.abs(zoom - densite) > 0.001) { densite = zoom; vide_lettres(); }
}

const SOMMETS = `#version 300 es
layout(location=0) in vec2 lieu_; layout(location=1) in vec2 uv_; layout(location=2) in vec4 teinte_; layout(location=3) in vec2 mode_;
uniform vec4 vue; out vec2 uv; out vec4 teinte; out vec2 lieu; out vec2 mode;
void main() { uv = uv_; teinte = teinte_; lieu = lieu_; mode = mode_; gl_Position = vec4(lieu_ * vue.xy + vue.zw, 0.0, 1.0); }`;
const PIXELS = `#version 300 es
precision highp float;
in vec2 uv; in vec4 teinte; in vec2 lieu; in vec2 mode; out vec4 sortie;
uniform sampler2D image; uniform vec4 masque;
void main() {
  vec4 t = texture(image, uv);
  vec4 c = mode.x > 0.5 ? teinte * t.a : teinte * t;
  if (mode.y > 0.5) {
    if (lieu.x < masque.x || lieu.x > masque.x + masque.z) discard;
    c *= clamp(min((lieu.y - masque.y) / 12.0, (masque.y + masque.w - lieu.y) / 46.0), 0.0, 1.0);
  }
  sortie = c;
}`;
const CHAMPS = 20, PAR_POINT = 10, MAX_TRAITS = 16384;      // 65 536 points : ce qu'un rang sur 16 bits peut compter
const points = new Float32Array(MAX_TRAITS * 4 * PAR_POINT);
let ou_vue, ou_masque;

function prepare_dessin() {
  const p = gl.createProgram();
  for (const [genre, texte] of [[gl.VERTEX_SHADER, SOMMETS], [gl.FRAGMENT_SHADER, PIXELS]]) {
    const s = gl.createShader(genre);
    gl.shaderSource(s, texte); gl.compileShader(s); gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  ou_vue = gl.getUniformLocation(p, 'vue'); ou_masque = gl.getUniformLocation(p, 'masque');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, points.byteLength, gl.STREAM_DRAW);
  [[2, 0], [2, 8], [4, 16], [2, 32]].forEach(([n, de], k) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, PAR_POINT * 4, de); });
  const rangs = new Uint16Array(MAX_TRAITS * 6);
  for (let i = 0; i < MAX_TRAITS; i++) rangs.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, rangs, gl.STATIC_DRAW);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
}

const pont = {
  // Chaque trait : texture, mode (1 plein, 2 masqué, 4 lumière), matrice (6), rectangle (4), morceau de texture (4), couleur (4). Texture -1 : une lettre.
  ap_dessine(p, n, masque, fond) {
    const t = reels(p, n), lots = [];
    let nb = 0, derniere = null, o = 0;
    for (let i = 0; i + CHAMPS <= n && nb < MAX_TRAITS; i += CHAMPS) {
      let x0 = t[i + 8], y0 = t[i + 9], x1 = t[i + 10], y1 = t[i + 11], u0 = t[i + 12], v0 = t[i + 13], u1 = t[i + 14], v1 = t[i + 15], tex;
      if (t[i] < 0) {
        const l = lettre(x0, y0, x1);
        if (!l) continue;
        ({ page: tex, x0, y0, x1, y1, u0, v0, u1, v1 } = l);
      } else {
        const im = I[t[i]];
        if (im.etat !== PRETE) continue;
        tex = im.tex;
      }
      if (tex !== derniere) { lots.push({ tex, de: nb }); derniere = tex; }
      const mode = t[i + 1], al = Math.min(1, Math.max(0, t[i + 19]));
      const a = t[i + 2], b = t[i + 3], c = t[i + 4], d = t[i + 5], e = t[i + 6], f = t[i + 7];
      const r = t[i + 16] * al, v = t[i + 17] * al, bl = t[i + 18] * al, op = mode & 4 ? 0 : al, plein = mode & 1 ? 1 : 0, cache = mode & 2 ? 1 : 0;
      for (let k = 0; k < 4; k++) {
        const x = k < 2 ? x0 : x1, y = k === 0 || k === 3 ? y0 : y1;
        points[o++] = a * x + c * y + e; points[o++] = b * x + d * y + f;
        points[o++] = k < 2 ? u0 : u1; points[o++] = k === 0 || k === 3 ? v0 : v1;
        points[o++] = r; points[o++] = v; points[o++] = bl; points[o++] = op;
        points[o++] = plein; points[o++] = cache;
      }
      nb++;
    }
    const L = toile.width, H = toile.height;
    gl.viewport(0, 0, L, H);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    const bas = Math.floor(marge_y - bord * zoom);
    gl.scissor(Math.floor(marge_x), bas, Math.ceil(LARGE * zoom), Math.ceil((HAUTE + 2 * bord) * zoom) + 1);
    fond >>>= 0;
    gl.clearColor((fond >> 16 & 255) / 255, (fond >> 8 & 255) / 255, (fond & 255) / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(ou_vue, 2 * zoom / L, -2 * zoom / H, 2 * marge_x / L - 1, 1 - 2 * marge_y / H);
    gl.uniform4fv(ou_masque, reels(masque, 4));
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, points, 0, o);
    lots.forEach((l, k) => {
      gl.bindTexture(gl.TEXTURE_2D, l.tex);
      gl.drawElements(gl.TRIANGLES, ((lots[k + 1]?.de ?? nb) - l.de) * 6, gl.UNSIGNED_SHORT, l.de * 12);
    });
    if (mot.textContent === 'Chargement…') dis('');
  },

  // options : 1 garder ses pixels, 2 se répète, 4 rétrécie en douceur
  ap_image(fichier, options) { return I.push({ fichier: lis_c(fichier), etat: RIEN, voulue: false, garde: !!(options & 1), repete: !!(options & 2), douce: !!(options & 4) }) - 1; },
  ap_veut(k, oui) {
    const i = I[k];
    i.voulue = !!oui;
    if (oui) return;
    if (i.etat === PRETE) gl.deleteTexture(i.tex);
    if (i.etat === LUE) i.bitmap.close();
    if (i.etat !== EN_COURS) i.etat = RIEN;
    i.px = i.bitmap = i.tex = null;
  },
  ap_prete: (k) => I[k].etat === PRETE ? 1 : 0,
  ap_pixels(k, d, n) { if (I[k].px?.length !== n) return 0; octets(d, n).set(I[k].px); return 1; },
  ap_dessin: (large, haut, px, n) => I.push({ etat: PRETE, w: large, h: haut, tex: monte(octets(px, n).slice(), large, haut, false, large > 1 && haut > 1) }) - 1,

  // une lettre très grasse, épaissie : pour modeler les titres
  ap_lettre(c, taille, ep, infos) {
    grise = dessine_lettre(800, c, taille, ep);
    new Int32Array(w.memory.buffer, infos >>> 0, 4).set(grise ? [grise.w, grise.h, grise.x, grise.y] : [0, 0, 0, 0]);
    return grise ? grise.w * grise.h : 0;
  },
  ap_lettre_pixels(d, n) { if (grise) octets(d, n).set(grise.gris); },

  // la partie, gardée par le navigateur
  ap_ecrit(nom, d, n) { try { localStorage.setItem('apesantisse-blood-' + lis_c(nom), new TextDecoder().decode(octets(d, n))); return 1; } catch { return 0; } },
  ap_lit(nom, d, n) {
    let s = null;
    const f = lis_c(nom);
    // « ancienne.json » : la partie du premier jeu, celui en JavaScript, gardée à la même adresse
    try { s = localStorage.getItem(f === 'ancienne.json' ? 'apesantisse-partie' : 'apesantisse-blood-' + f); } catch { /* stockage refusé */ }
    if (s === null) return -1;
    const o = new TextEncoder().encode(s).subarray(0, n);
    octets(d, n).set(o);
    return o.length;
  },

  ap_morceau: (nom, secondes, danger) => ajoute_morceau(lis_c(nom), secondes, !!danger),
  ap_souris(main) { toile.style.cursor = main ? 'pointer' : 'default'; },
  ap_plein_ecran() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => navigator.keyboard?.lock?.(['Escape']).catch(() => {}), () => {});
  },

  // Prépare une image : donne les touches, avance les images. Les cases de e sont dans mac/bureau/commun.blood. Rend combien de pas de 1/60 s jouer.
  ap_debut(p) {
    cadre();
    const charge = avance_images();
    const t = performance.now() / 1000, dt = t - avant;
    avant = t;
    let pas;
    if (Math.abs(dt - 1 / 60) < 0.003) { pas = 1; retard = 0; }
    else { retard += dt; pas = Math.floor(retard * 60); retard -= pas / 60; if (pas > 4) { pas = 4; retard = 0; } }
    const e = reels(p, 128);
    for (let i = 0; i < 20; i++) e[i] = basses.has(i) ? 1 : 0;
    const r = toile.getBoundingClientRect(), k = toile.width / r.width;
    e[60] = ((souris_x - r.left) * k - marge_x) / zoom;
    e[61] = ((souris_y - r.top) * k - marge_y) / zoom;
    e[63] = tient ? 1 : 0;
    e[82] = charge;
    e[83] = document.fullscreenElement ? 1 : 0;
    e[84] = 0; e[85] = 0; e[86] = 0; e[88] = bord;
    if (!pas) return 0;
    for (let i = 0; i < 20; i++) { e[20 + i] = vient[i]; e[40 + i] = repete[i]; vient[i] = repete[i] = 0; }
    e[62] = clic; e[64] = molette; e[65] = tapees.length;
    tapees.forEach((c, i) => { e[66 + i] = c; });
    if (essai) { e[85] = essai.niveau ?? 0; [e[86], e[87]] = essai.va ?? [0, 0]; essai.niveau = essai.va = undefined; }
    clic = molette = 0; tapees = [];
    return pas;
  },
};
let grise = null, avant = 0, retard = 0;
const essai = new URLSearchParams(location.search).has('essai') ? (window.essai = { son: etat_du_son }) : null;      // pour les essais : va dans un niveau, pose les héros

// ---------------------------------------------------------------- le clavier et la souris
const TOUCHES = ['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Tab', 'KeyQ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'ShiftRight', 'Slash',
  'Escape', 'Space', 'KeyB', 'KeyC', 'KeyM', 'Backspace', 'Delete'];
const vient = new Array(20).fill(0), repete = new Array(20).fill(0), basses = new Set();
let clic = 0, molette = 0, tient = false, souris_x = -1, souris_y = -1, tapees = [], on_ecrit = false;

window.addEventListener('keydown', (ev) => {
  reveille();
  if (ev.metaKey || ev.ctrlKey || ev.isComposing) return;
  const k = TOUCHES.indexOf(ev.code === 'NumpadEnter' ? 'Enter' : ev.code);
  if (k >= 0) {
    if (!ev.repeat) { vient[k] = 1; basses.add(k); }
    repete[k] = 1;
  }
  // quand on écrit, les lettres vont dans le champ ; sinon rien ne part au navigateur (Tab, flèches, espace…)
  if (k >= 0 && (!on_ecrit || ev.key.length > 1 && ev.key !== 'Dead')) ev.preventDefault();
});
window.addEventListener('keyup', (ev) => { basses.delete(TOUCHES.indexOf(ev.code === 'NumpadEnter' ? 'Enter' : ev.code)); if (ev.key === 'Meta') basses.clear(); });
window.addEventListener('blur', () => { basses.clear(); tient = false; });
function prend_texte() {
  for (const c of champ.value) if (tapees.length < 16) tapees.push(c.codePointAt(0));
  champ.value = '';
}
champ.addEventListener('input', (ev) => { if (!ev.isComposing) prend_texte(); });
champ.addEventListener('compositionend', prend_texte);
function ecrit(oui) {
  if (oui !== on_ecrit) { on_ecrit = oui; champ.value = ''; }
  if (document.activeElement !== (oui ? champ : toile)) (oui ? champ : toile).focus({ preventScroll: true });
}
window.addEventListener('pointermove', (ev) => { souris_x = ev.clientX; souris_y = ev.clientY; });
window.addEventListener('pointerdown', (ev) => { reveille(); souris_x = ev.clientX; souris_y = ev.clientY; if (ev.button === 0) { clic = 1; tient = true; } ev.preventDefault(); });
window.addEventListener('pointerup', () => { tient = false; });
window.addEventListener('mousedown', (ev) => ev.preventDefault());
window.addEventListener('wheel', (ev) => { molette -= Math.max(-3, Math.min(3, ev.deltaY / (ev.deltaMode ? 3 : 100))); ev.preventDefault(); }, { passive: false });

// ---------------------------------------------------------------- en route
async function ouvre() {
  if (!gl) return dis('Ce navigateur ne peut pas afficher le jeu. Essayez avec une version récente de Chrome, Safari ou Firefox.');
  toile.addEventListener('webglcontextlost', () => { dis('L’image s’est arrêtée. Rechargez la page : la partie est gardée.'); });
  prepare_dessin();
  cadre();
  await Promise.all([500, 700, 800].map(async g => document.fonts.add(await new FontFace('jeu' + g, `url(polices/jeu_${g}.ttf)`).load())));
  const r = await fetch('jeu.wasm');
  if (!r.ok) throw new Error('jeu.wasm : ' + r.status);
  w = (await WebAssembly.instantiate(await r.arrayBuffer(), { env: { ...pont, ...son } })).instance.exports;
  w.__wasm_call_ctors?.();
  const page = w.page_ouvre();
  window.addEventListener('pagehide', () => w.page_garde(page));
  avant = performance.now() / 1000;
  const image = () => {
    try { ecrit(!!w.page_image(page)); } catch (er) { console.error(er, panne()); return dis('Le jeu s’est arrêté. Rechargez la page : la partie est gardée.'); }
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
}
// Où le jeu s'est arrêté, quand Blood a trouvé une erreur.
function panne() {
  const [genre, , nom, n] = new Uint32Array(w.memory.buffer, w.__blood_last_trap_ptr() >>> 0, 4);
  return `genre ${genre}, ${n ? new TextDecoder().decode(octets(nom, n)) : nom}`;
}
ouvre().catch(er => { console.error(er); dis('Le jeu n’a pas pu se charger. Vérifiez la connexion, puis rechargez la page.'); });
