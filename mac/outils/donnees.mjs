#!/usr/bin/env node
// Recopie les données du jeu web (univers, créatures, objets, pièces de l'interface, carte, musiques, tailles des images)
// dans mac/jeu/donnees.blood. À relancer quand ces données changent : node mac/outils/donnees.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), WEB = join(RACINE, 'web');
const lire = (f) => import(pathToFileURL(join(WEB, 'src', f)));
const { UNIVERSES } = await lire('universes.js');
const { CREATURES3D } = await lire('creatures3d.js');
const { ITEMS, RECIPES, TOOLS } = await lire('items.js');
const { CLAY_PIECES } = await lire('ui/clayPieces.js');
const { PLACES, openedBy } = await lire('worldmap.js');
const { TRACKS } = await lire('tracks.js');

const s = (t) => '"' + String(t ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\$/g, '\\$').replace(/\n/g, '\\n') + '"';
const f = (n) => { const t = String(n); return /[.e]/.test(t) ? t : t + '.0'; };
const hex = (n) => '0x' + n.toString(16).padStart(6, '0');

// ---------- images
function taille(file) {
  const b = readFileSync(file), type = b.toString('ascii', 12, 16);
  if (type === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
  if (type === 'VP8L') { const v = b.readUInt32LE(21); return [1 + (v & 0x3fff), 1 + ((v >>> 14) & 0x3fff)]; }
  return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
}
const COMMUN = 0, INTRO = 20, ACCUEIL = 21, UN = 1;   // UN + rang de l'univers
const CASES = {
  hero_garcon: [280], heroB_garcon: [280], hero_fille: [280], heroB_fille: [280], carte_hero_garcon: [432, 384], carte_hero_fille: [432, 384],
  effets: [256], portraits: [256], icones: [128], icones2: [128], plume_ui: [192], marchand: [200], accueil_garcon: [256], accueil_fille: [256],
  chantier_plans: [400, 304], chantier_nuage: [360, 280], chantier_outils: [160], helice: [104],
};
const NOMS = {
  'heros/heros_garcon_A': 'hero_garcon', 'heros/heros_garcon_B': 'heroB_garcon', 'heros/heros_fille_A': 'hero_fille', 'heros/heros_fille_B': 'heroB_fille',
  'heros/heros_portraits': 'portraits', 'ui/carte/heros_carte_garcon': 'carte_hero_garcon', 'ui/carte/heros_carte_fille': 'carte_hero_fille',
  'objets/icones_1': 'icones', 'objets/icones_2': 'icones2', 'ui/titre_logo': 'logo', 'ui/marchand_etal': 'marchand', 'ui/marchand': 'marchand_grand',
  'ui/plume': 'plume_grand', 'ui/plume_parle': 'plume_ui',
};
const images = [];
function dossier(d) {
  for (const e of readdirSync(join(WEB, 'assets', d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const chemin = d ? `${d}/${e.name}` : e.name;
    if (e.isDirectory()) { dossier(chemin); continue; }
    if (!e.name.endsWith('.webp')) continue;
    const court = chemin.slice(0, -5), base = e.name.slice(0, -5);
    const nom = NOMS[court] ?? (court.startsWith('ui/pate/') ? 'pate_' + base : court.startsWith('monstres/') ? 'm_' + base : base);
    const uid = UNIVERSES.findIndex(u => nom.startsWith('fond_' + u.id + '_') || (court.startsWith('decors/plateformes/') && nom.startsWith(u.id + '_')) || Object.entries(CREATURES3D).some(([k, c]) => k.startsWith(u.id + ':') && c.sheets[0].endsWith(e.name) && nom.startsWith('m_')));
    const groupe = uid >= 0 ? UN + uid : nom.startsWith('intro_') ? INTRO : nom === 'splash' ? ACCUEIL : COMMUN;
    const [w, h] = taille(join(WEB, 'assets', chemin)), [cw, ch = cw] = CASES[nom] ?? [w, h];
    images.push({ nom, chemin, w, h, cw, ch, groupe });
  }
}
dossier('');
const doubles = images.filter((a, i) => images.findIndex(b => b.nom === a.nom) !== i);
if (doubles.length) throw new Error('noms en double : ' + doubles.map(d => d.nom));
const rang = (nom) => { const i = images.findIndex(m => m.nom === nom); if (i < 0) throw new Error('image inconnue : ' + nom); return i; };
for (const n of ['accueil_garcon', 'accueil_fille', 'marchand_grand', 'plume_grand']) images[rang(n)].groupe = n.startsWith('accueil') ? ACCUEIL : COMMUN;
for (const m of images) {   // les planches des créatures
  const c = Object.values(CREATURES3D).find(k => m.nom === 'm_' + k.id);
  if (c) [m.cw, m.ch] = c.cell;
}
images[rang('marchand_grand')].cw = images[rang('marchand_grand')].w / 9; images[rang('marchand_grand')].ch = images[rang('marchand_grand')].h / 8;
images[rang('plume_grand')].cw = images[rang('plume_grand')].w / 9; images[rang('plume_grand')].ch = images[rang('plume_grand')].h / 8;

// ---------- univers (les lignes de marche et les décors viennent d'art.js, qui ne les exporte pas)
const art = readFileSync(join(WEB, 'src/art.js'), 'utf8');
const ART = new Function('return ' + art.match(/const UNIVERSE_ART = (\{[\s\S]*?\n\});/)[1])();
const ATT = { strike: '.Eclair', rain: '.Pluie', wave: '.Vague' };

const out = ['// Écrit par mac/outils/donnees.mjs : ne pas modifier à la main.', 'namespace jeu', ''];
out.push('pub fn images() -> Vec<Fiche> {', '    [');
images.forEach(m => out.push(`        Fiche { nom: ${s(m.nom)}, fichier: ${s(m.chemin)}, w: ${m.w}, h: ${m.h}, cw: ${m.cw}, ch: ${m.ch}, groupe: ${m.groupe} }`));
out.push('    ]', '}', '');

out.push('pub fn univers() -> Vec<Univers> {', '    [');
for (const u of UNIVERSES) {
  const p = u.power, a = ART[u.id];
  out.push(`        Univers {
            id: ${s(u.id)}, nom: ${s(u.name)}, cristal: ${u.crystal}, dernier: ${!!u.final}, route: ${s(u.route)}
            especes: [${u.monsters.map(m => `Espece { nom: ${s(m.name)}, pv: ${f(m.hp)}, degats: ${f(m.damage)}, vitesse: ${f(m.speed)}, vole: ${m.flying} }`).join(', ')}]
            boss: ${s(u.boss.name)}, couleur: ${hex(u.boss.color)}, attaques: [${u.boss.attacks.map(k => ATT[k]).join(', ')}]
            pouvoir: ${s(p?.id)}, pouvoir_nom: ${s(p?.name)}, pouvoir_texte: ${s(p?.text)}
            lignes: [${a.walk.map(f).join(', ')}], decor: [${(a.decor || ['deco_1', 'deco_2', 'deco_3']).map(n => s(u.id + '_' + n)).join(', ')}]
        }`);
}
out.push('    ]', '}', '');

// Créatures : quatre monstres puis le boss, univers par univers.
const anims = (c) => (c.anims.move ? ['move', 'attack', 'ko'] : ['idle', 'summon', 'attack', 'stunned', 'dead']).map(n => c.anims[n].slice(1));
const cr = UNIVERSES.flatMap(u => [0, 1, 2, 3, 'boss'].map(k => CREATURES3D[`${u.id}:${k}`]));
out.push(`pub const CREATURES: [Creature; ${cr.length}] = [`);
cr.forEach((c, i) => {
  const a = anims(c); while (a.length < 5) a.push([0, 1, 1, 0]);
  out.push(`    Creature { image: ${rang('m_' + c.id)}, w: ${f(c.cell[0])}, h: ${f(c.cell[1])}, echelle: ${f(c.scale)}, ax: ${f(c.anchor[0])}, ay: ${f(c.anchor[1])}, corps: [${c.body.map(f).join(', ')}], vole: ${c.flies}, haut: ${f(c.top)}, bas: ${f(c.bottom)}, anims: [${a.map(q => `[${q.join(', ')}]`).join(', ')}] }${i < cr.length - 1 ? ',' : ''}`);
});
out.push(']', '');

const PLACE = { melee: '.Melee', ranged: '.Distance', armor: '.Armure', helmet: '.Casque', outfit: '.Habit', potion: '.Potion', nails: '.Clous', tool: '.Outil' };
const TIR = { arrow: '.Fleche', star: '.Etoile', boomerang: '.Boomerang', stone: '.Caillou' };
out.push('pub fn objets() -> Vec<Objet> {', '    [');
for (const [genre, liste] of [['.Vente', ITEMS], ['.Atelier', RECIPES], ['.Atelier', TOOLS]]) for (const o of liste) {
  const x = [`id: ${s(o.id)}`, `nom: ${s(o.name)}`, `place: ${PLACE[o.slot]}`, `prix: ${o.price}`, `icone: ${(o.icon[0] === 'i2' ? 1000 : 0) + o.icon[1]}`, `mots: ${s(o.tags)}`, `genre: ${genre}`];
  if (o.dmg) x.push(`degats: ${f(o.dmg)}`);
  if (o.reach) x.push(`portee: ${f(o.reach)}`);
  if (o.shot) x.push(`tir: ${TIR[o.shot]}`);
  if (o.pierce) x.push('perce: true');
  if (o.armor) x.push(`armure: ${f(o.armor)}`);
  if (o.hp) x.push(`pv: ${f(o.hp)}`);
  if (o.speed) x.push(`vitesse: ${f(o.speed)}`);
  if (o.n) x.push(`n: ${o.n}`);
  if (o.wood) x.push(`bois: ${o.wood}`);
  if (o.nails) x.push(`clous: ${o.nails}`);
  if (o.hidden) x.push('cache: true');
  if (o.text) x.push(`texte: ${s(o.text)}`);
  out.push(`        Objet { ${x.join(', ')} }`);
}
out.push('    ]', '}', '');

out.push('pub fn pieces() -> Vec<Piece> {', '    [');
// Celles qui ne servaient que dans les pages (accueil, marché) : mesures relevées dans leurs feuilles de style.
const joueur = { w: 640, h: 108, m: 25, endX: 46, endY: 46 }, fiche = { w: 304, h: 236, m: 25, endX: 46, endY: 46 };
const champ = { w: 460, h: 76, m: 21, endX: 41 }, courte = { w: 220, h: 100, m: 21, endX: 70 }, grand = { w: 860, h: 506, m: 34 };
const PAGES = {
  bouton_gris: { w: 700, h: 100, m: 27, endX: 66 }, bouton_court_eau: { w: 220, h: 100, m: 27, endX: 66 }, plaque_courte_eau: courte, plaque_courte_or: courte,
  champ_eau: champ, champ_garcon: champ, champ_fille: champ, fiche_roule: fiche, fiche_eau: fiche, joueur_ferme: joueur, joueur_garcon: joueur, joueur_fille: joueur,
  bandeau_or: { w: 1332, h: 132, m: 31, endX: 46, endY: 46 }, panneau_question: { w: 1000, h: 380, m: 34 }, panneau_garcon: grand, panneau_fille: grand,
  panneau_marche: { w: 1790, h: 1016, m: 34 }, bulle: { w: 300, h: 200, m: 25, endX: 40, endY: 50 }, ascenseur: { w: 88, h: 248, m: 0, endX: 30, endY: 45 },
  case: { w: 70, h: 70, m: 0 }, medaillon: { w: 102, h: 102, m: 0 }, loupe: { w: 66, h: 66, m: 0 },
};
for (const [n, p] of Object.entries({ ...CLAY_PIECES, ...PAGES })) out.push(`        Piece { nom: ${s(n)}, image: ${rang('pate_' + n)}, w: ${p.w}, h: ${p.h}, m: ${p.m}, bout_x: ${p.endX ?? 0}, bout_y: ${p.endY ?? 0} }`);
out.push('    ]', '}', '');

const land = readFileSync(join(WEB, 'src/worldmap.js'), 'utf8');
const LAND = new Function('return ' + land.match(/const LAND = (\{[\s\S]*?\n\});/)[1])();
out.push('pub fn lieux() -> Vec<Lieu> {', '    [');
for (const p of PLACES) {
  const x = [`id: ${s(p.id)}`, `x: ${f(p.x)}`, `y: ${f(p.y)}`, `etiquette: ${f(p.label)}`, `ile: ${rang('ile_' + p.id)}`, `dessus: [${LAND[p.id].map(f).join(', ')}]`,
    `univers: ${UNIVERSES.findIndex(u => u.id === p.id)}`, `ouvert_par: [${openedBy(p.id).map(id => UNIVERSES.findIndex(u => u.id === id)).join(', ')}]`];
  if (p.shop) x.push(`nom: ${s(p.name)}`, `statut: ${s(p.shop.status)}`, `verbe: ${s(p.shop.verb)}`, `atelier: ${p.shop.mode === 'atelier'}`);
  out.push(`        Lieu { ${x.join(', ')} }`);
}
out.push('    ]', '}', '');
const lieu = (id) => PLACES.findIndex(p => p.id === id);   // -1 : le village
out.push(`pub const DESSUS_VILLAGE: [f64; 4] = [${LAND.village.map(f).join(', ')}]`);
// Une image par passerelle, modelée entre ses deux îles (voir mac/outils/passerelles.json) : sa place est celle du milieu de l'image.
const PONTS = JSON.parse(readFileSync(join(RACINE, 'mac/outils/passerelles.json'), 'utf8'));
out.push(`pub const PASSERELLES: [Passerelle; ${PONTS.length}] = [`);
PONTS.forEach((p, i) => out.push(`    Passerelle { image: ${rang('pont_' + p.image)}, a: ${lieu(p.entre[0])}, b: ${lieu(p.entre[1])}, x: ${f(p.x)}, y: ${f(p.y)}, derriere: ${!!p.derriere} }${i < PONTS.length - 1 ? ',' : ''}`));
out.push(']', '');

out.push('pub fn morceaux() -> Vec<Morceau> {', '    [');
for (const [n, t] of Object.entries(TRACKS)) out.push(`        Morceau { nom: ${s(n)}, secondes: ${f(t.seconds)}, danger: ${t.danger} }`);
out.push('    ]', '}');
writeFileSync(join(RACINE, 'mac/jeu/donnees.blood'), out.join('\n') + '\n');
console.log(images.length, 'images,', cr.length, 'créatures');
