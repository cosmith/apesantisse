// Les couleurs et les styles de texte de l'interface « Féerie bioluminescente ».
import { FONT, TITLE_FONT } from '../config.js';

export const UI = {
  ink: '#140a2a',                                         // contours
  cyan: '#62f3e4', gold: '#ffd968', pink: '#ff9ad8', lilac: '#cbb8ff', white: '#ffffff',
  green: '#6df0a0', red: '#ff6a8a',
  // textes qui s'envolent
  xp: '#ffe27a', heal: '#7dff9b', hurt: '#ff6b8a', missing: '#ff9aaa', magic: '#9ffcf2', wood: '#ffcf9a', nail: '#dfe6ff',
};
// Les mêmes couleurs en nombres, comme Phaser les veut pour les dessins et les teintes.
export const TINT = Object.fromEntries(Object.entries(UI).map(([name, css]) => [name, parseInt(css.slice(1), 16)]));

// Styles de texte
export const TXT = {
  title: (size = 80, color = UI.gold) => ({ fontFamily: TITLE_FONT, fontSize: size + 'px', fontStyle: '700', color, stroke: UI.ink, strokeThickness: Math.round(size / 7), align: 'center' }),
  label: (size = 32, color = UI.white) => ({ fontFamily: TITLE_FONT, fontSize: size + 'px', fontStyle: '700', color, stroke: UI.ink, strokeThickness: Math.max(5, Math.round(size / 5)), align: 'center' }),
  body: (size = 32, color = UI.white, wrap) => ({ fontFamily: FONT, fontSize: size + 'px', fontStyle: '500', color, align: 'center', lineSpacing: 4, wordWrap: wrap ? { width: wrap } : undefined }),
};
