// Les couleurs et les styles de texte de l'interface en pâte à modeler.
import { FONT, TITLE_FONT } from '../config.js';

export const UI = {
  ink: '#2b1450',                                         // texte des boutons et des touches, bord des lettres
  night: '#1c0e3e',                                       // voile derrière les panneaux
  cyan: '#8decdf', gold: '#ffd675', pink: '#ffb0dc', lilac: '#d8caff', white: '#ffffff',
  green: '#98ecb2', garcon: '#8db4ff', fille: '#ffb866',
  // textes qui s'envolent
  xp: '#ffe08a', heal: '#9cf5ae', hurt: '#ff8295', missing: '#ffb0b8', magic: '#b0f7ee', wood: '#ffcf9a', nail: '#dfe6ff',
};
// Les mêmes couleurs en nombres, comme Phaser les veut pour les teintes.
export const TINT = Object.fromEntries(Object.entries(UI).map(([name, css]) => [name, parseInt(css.slice(1), 16)]));

// Styles de texte. Les titres, eux, sont en vraies lettres de pâte (clayText.js).
export const TXT = {
  label: (size = 32, color = UI.white) => ({ fontFamily: TITLE_FONT, fontSize: size + 'px', fontStyle: '700', color, stroke: UI.ink, strokeThickness: Math.max(4, Math.round(size / 6)), align: 'center' }),
  body: (size = 32, color = UI.white, wrap) => ({ fontFamily: FONT, fontSize: size + 'px', fontStyle: '500', color, align: 'center', lineSpacing: 4, wordWrap: wrap ? { width: wrap } : undefined }),
};
