// Écrit mac/jeu/plans_tests.blood : ce que donne le générateur du jeu web, pour vérifier que celui de la version Mac fabrique les mêmes niveaux.
// Usage : node mac/outils/plans_attendus.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
class RND {
  constructor(seeds) {
    this.n = 4022871197; this.c = 1;
    this.s = [0, 1, 2].map(() => this.hash(' '));
    for (const x of seeds) for (let i = 0; i < 3; i++) { this.s[i] -= this.hash(x); this.s[i] += ~~(this.s[i] < 0); }
  }
  hash(t) {
    let n = this.n;
    for (let i = 0; i < t.length; i++) { n += t.charCodeAt(i); let h = 0.02519603282416938 * n; n = h >>> 0; h -= n; h *= n; n = h >>> 0; h -= n; n += h * 4294967296; }
    this.n = n;
    return (n >>> 0) * 2.3283064365386963e-10;
  }
  rnd() { const t = 2091639 * this.s[0] + this.c * 2.3283064365386963e-10; this.c = t | 0; this.s = [this.s[1], this.s[2], t - this.c]; return this.s[2]; }
  frac() { return this.rnd() + (this.rnd() * 0x200000 | 0) * 1.1102230246251565e-16; }
  realInRange(a, b) { return this.frac() * (b - a) + a; }
  between(a, b) { return Math.floor(this.realInRange(0, b - a + 1) + a); }
  pick(a) { return a[this.between(0, a.length - 1)]; }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
globalThis.Phaser = { Math: { RandomDataGenerator: RND, Clamp: clamp, FloatBetween: (a) => a, Between: (a) => a }, Events: {} };
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { UNIVERSES } = await import(path.join(root, 'web/src/universes.js'));
const { State } = await import(path.join(root, 'web/src/state.js'));
const { generateLevel } = await import(path.join(root, 'web/src/levels/generator.js'));

const sum = (l, f) => l.reduce((s, o) => s + f(o), 0);
const xy = (p) => (p.x ?? p[0]) + 2 * (p.y ?? p[1]);
let out = '// Écrit par mac/outils/plans_attendus.mjs : ne pas modifier à la main.\nnamespace jeu\n\n@derive(Copy) struct PlanAttendu { u: u64, rang: i32, double: bool, sup: bool, marchand: bool, v: [f64; 12] }\nconst PLANS_ATTENDUS: [PlanAttendu; 27] = [\n';
UNIVERSES.forEach((U, u) => {
  if (!u) return;
  for (const [rang, double, sup] of [[u, true, u > 2], [1, true, false], [9, true, true]]) {
    State.has = (p) => (p === 'doubleSaut' ? double : p === 'superSaut' ? sup : false);
    const shop = rang % 3 === 2, L = generateLevel(U, rang, shop);
    const v = [L.width, sum(L.platforms, p => xy(p) + 3 * p.w + (p.t === 'rock' ? 7 : 0)), sum(L.decor, d => xy(d) + 100 * d.s + 10 * d.i), sum(L.coins, p => xy(p) + p.n * 5),
      sum(L.monsters, m => xy(m) + 11 * +m.type.split(':')[1] + m.range), sum([...L.crates, ...L.trees, ...L.wood], xy), sum([...L.chests, ...L.springs, ...L.fires, ...L.lifePotions, ...L.shops], xy),
      sum(L.movers, m => xy(m) + m.dx + 3 * m.dy + m.ms), sum(L.boats, b => b.x0 + b.x1 + b.y + b.signX) + sum(L.bridges, b => xy(b) + b.signX),
      sum([...L.solids, ...L.levers], xy) + sum(L.levers, l => sum(l.stairs, xy)) + sum(L.duos, d => sum([...d.steps, ...d.switches], xy)), sum(L.talks, t => t.x + new TextEncoder().encode(t.text).length), L.arena.boss.hp + L.arena.x0];
    out += `    PlanAttendu { u: ${u}, rang: ${rang}, double: ${double}, sup: ${sup}, marchand: ${shop}, v: [${v.map(n => (Number.isInteger(n) ? n + '.0' : String(n))).join(', ')}] }\n`;
  }
});
out += `]

fn total_points(l: Vec<Point>) -> f64 {
    let s: f64 = 0.0
    for p in l { s += p.x + 2.0 * p.y }
    s
}

test "les niveaux sont ceux du jeu web" {
    let us = univers()
    for a in PLANS_ATTENDUS {
        let l = plan_de(us[a.u], a.rang, a.marchand, a.double, a.sup)
        let v: [f64; 12] = [0.0; 12]
        v[0] = l.large
        for p in l.sols { v[1] += p.x + 2.0 * p.y + 3.0 * p.w + (if p.t == .Rocher { 7.0 } else { 0.0 }) }
        for d in l.decor { v[2] += d.x + 2.0 * d.y + 100.0 * d.e + 10.0 * d.i.to_f64() }
        for p in l.pieces { v[3] += p.x + 2.0 * p.y + 5.0 * p.n.to_f64() }
        for m in l.monstres { v[4] += m.x + 2.0 * m.y + 11.0 * m.k.to_f64() + m.champ }
        v[5] = total_points(l.caisses) + total_points(l.arbres) + total_points(l.bois)
        v[6] = total_points(l.coffres) + total_points(l.vies) + total_points(l.marchands)
        for p in l.tremplins { v[6] += p.x + 2.0 * p.y }
        for p in l.feux { v[6] += p.x + 2.0 * p.y }
        for m in l.mobiles { v[7] += m.x + 2.0 * m.y + m.dx + 3.0 * m.dy + m.ms }
        for b in l.bateaux { v[8] += b.x0 + b.x1 + b.y + b.panneau }
        for b in l.ponts { v[8] += b.x + 2.0 * b.y + b.panneau }
        for s in l.falaises { v[9] += s.x + 2.0 * s.y }
        for s in l.leviers {
            v[9] += s.x + 2.0 * s.y
            for m in s.marches { v[9] += m.x + 2.0 * m.y }
        }
        for d in l.duos {
            v[9] += d.a.x + 2.0 * d.a.y + d.b.x + 2.0 * d.b.y
            for m in d.marches { v[9] += m.x + 2.0 * m.y }
        }
        for p in l.paroles { v[10] += p.x + p.s.len().to_f64() }
        v[11] = l.arene.pv + l.arene.x0
        for i in 0..12u64 { assert (v[i] - a.v[i]).abs() < 0.01 }
    }
}
`;
fs.writeFileSync(path.join(root, 'mac/jeu/plans_tests.blood'), out);
