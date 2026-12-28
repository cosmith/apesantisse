#!/usr/bin/env node
// Writes game/content/pictures.blood: every picture of game/assets, measured from its file, in the order of the folders.
// Run it after adding, removing or resizing a picture. `--check` only says whether the file is up to date (for CI).
//
//   node game/scripts/pictures.mjs [--check]
//
// What a file can't tell is in pictures.json:
// - worlds: in the order of game/content/worlds.blood; for each creature sheet of the world, the size of a frame.
// - title_pictures: what the title screen loads on its own.
// - names: a picture's name in the game, when it isn't its file's.
// - frames: the size of a frame for the other sheets; one number when it is square.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME = fileURLToPath(new URL('..', import.meta.url));
const ASSETS = join(GAME, 'assets');
const OUTPUT = join(GAME, 'content', 'pictures.blood');
const manifest = JSON.parse(readFileSync(new URL('pictures.json', import.meta.url), 'utf8'));

// Pictures of the same group are loaded together.
const GROUP = { COMMON: 0, FIRST_WORLD: 1, STORY: 20, TITLE: 21 };
// These folders put a prefix before the names of their pictures.
const PREFIXES = { 'ui/pate/': 'pate_', 'monstres/': 'm_' };
// The families that the hand-written content points to: each picture gets a constant, so that a typo doesn't compile.
const WITH_CONSTANT = /^(m|pate|ile|pont)_/;

const creatureFrames = Object.assign({}, ...manifest.worlds.map((world) => world.creatures));

function listPictures(folder = '') {
  return readdirSync(join(ASSETS, folder), { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) => {
      const path = folder + entry.name;
      if (entry.isDirectory()) return listPictures(path + '/');
      return path.endsWith('.webp') ? [path] : [];
    });
}

// The three kinds of WebP files each keep their size in their own way.
function measure(path) {
  const bytes = readFileSync(join(ASSETS, path));
  const kind = bytes.toString('ascii', 12, 16);
  if (kind === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
  if (kind === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
  }
  if (kind === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
  throw new Error(`${path}: not a WebP picture`);
}

function nameOf(path) {
  const short = path.slice(0, -'.webp'.length);
  const base = short.slice(short.lastIndexOf('/') + 1);
  const folder = Object.keys(PREFIXES).find((prefix) => path.startsWith(prefix));
  return manifest.names[short] ?? (PREFIXES[folder] ?? '') + base;
}

function groupOf(path, name) {
  const world = manifest.worlds.findIndex(({ id, creatures }) =>
    name.startsWith(`fond_${id}_`)
    || (path.startsWith('decors/plateformes/') && name.startsWith(`${id}_`))
    || (path.startsWith('monstres/') && name.slice(PREFIXES['monstres/'].length) in creatures));
  if (world >= 0) return GROUP.FIRST_WORLD + world;
  if (name.startsWith('intro_')) return GROUP.STORY;
  return manifest.title_pictures.includes(name) ? GROUP.TITLE : GROUP.COMMON;
}

function describe(path) {
  const name = nameOf(path);
  const [w, h] = measure(path);
  const frame = path.startsWith('monstres/') ? creatureFrames[name.slice(PREFIXES['monstres/'].length)] : manifest.frames[name];
  if (path.startsWith('monstres/') && !frame) throw new Error(`${path}: no frame size in pictures.json`);
  const [frameW, frameH = frameW] = frame ?? [w, h];
  if (w % frameW || h % frameH) throw new Error(`${path}: ${w} x ${h} is not a whole number of ${frameW} x ${frameH} frames`);
  return { name, path, w, h, frameW, frameH, group: groupOf(path, name) };
}

function checkManifest(pictures) {
  const names = new Set();
  for (const { name, path } of pictures) {
    if (names.has(name)) throw new Error(`${path}: the name ${name} is already taken`);
    names.add(name);
  }
  const expected = [
    ...Object.keys(creatureFrames).map((id) => PREFIXES['monstres/'] + id),
    ...Object.keys(manifest.frames), ...Object.values(manifest.names), ...manifest.title_pictures,
  ];
  const missing = expected.filter((name) => !names.has(name));
  if (missing.length) throw new Error(`in pictures.json but not in game/assets: ${missing.join(', ')}`);
}

function toBlood(pictures) {
  const rows = pictures.map((p) =>
    `        Picture { name: "${p.name}", file: "${p.path}", w: ${p.w}, h: ${p.h}, frame_w: ${p.frameW}, frame_h: ${p.frameH}, group: ${p.group} }`);
  const constants = pictures.flatMap(({ name }, rank) =>
    WITH_CONSTANT.test(name) ? [`pub const PICTURE_${name.toUpperCase()}: i32 = ${rank}`] : []);
  return [
    '// Written by game/scripts/pictures.mjs: do not edit.',
    'namespace content',
    '',
    '// Pictures of the same group are loaded together. The world of rank n has the group GROUP_FIRST_WORLD + n.',
    ...Object.entries(GROUP).map(([name, value]) => `pub const GROUP_${name}: i32 = ${value}`),
    '',
    'pub fn pictures() -> Vec<Picture> {',
    '    [',
    ...rows,
    '    ]',
    '}',
    '',
    '// Ranks in `pictures()`.',
    ...constants,
    '',
  ].join('\n');
}

const pictures = listPictures().map(describe);
checkManifest(pictures);
const text = toBlood(pictures);
if (process.argv.includes('--check')) {
  if (readFileSync(OUTPUT, 'utf8') !== text) {
    console.error('game/content/pictures.blood is out of date: run node game/scripts/pictures.mjs');
    process.exit(1);
  }
} else {
  writeFileSync(OUTPUT, text);
  console.log(`${pictures.length} pictures`);
}
