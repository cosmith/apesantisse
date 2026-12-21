// Tout ce qu'on peut acheter au marché ou fabriquer à l'atelier.
// icon : [planche, case]. i1 = icones_1 (8x8), i2 = icones_2 (8x6).
// slot : où l'objet se range (melee = arme de corps à corps, ranged = arme à distance, armor, helmet, outfit, potion, nails, tool).
// tags : mots que la barre de recherche reconnaît (sans accents).

const I = (id, name, slot, price, icon, o = {}) => ({ id, name, slot, price, icon, tags: '', ...o });

export const ITEMS = [
  // armes de corps à corps
  I('hache', 'Hache', 'melee', 0, ['i1', 16], { dmg: 10, hidden: true, tags: 'hache' }),
  I('hache_fer', 'Hache en fer', 'melee', 40, ['i1', 17], { dmg: 14, tags: 'hache arme fer' }),
  I('massue', 'Massue à pointes', 'melee', 60, ['i1', 35], { dmg: 16, tags: 'massue baton arme' }),
  I('hache_or', 'Hache en or', 'melee', 110, ['i1', 18], { dmg: 19, tags: 'hache or arme' }),
  I('hache_cristal', 'Hache de cristal', 'melee', 200, ['i1', 19], { dmg: 25, tags: 'hache cristal arme magique' }),
  I('lance', 'Lance', 'melee', 80, ['i1', 37], { dmg: 17, reach: 210, tags: 'lance pique arme' }),
  // armes à distance
  I('arc', 'Arc', 'ranged', 50, ['i1', 25], { dmg: 9, shot: 'arrow', tags: 'arc fleche arme distance tirer' }),
  I('arbalete', 'Arbalète', 'ranged', 90, ['i1', 38], { dmg: 13, shot: 'arrow', tags: 'arbalete arc fleche arme distance tirer' }),
  I('arc_magique', 'Arc magique', 'ranged', 150, ['i1', 26], { dmg: 16, shot: 'arrow', pierce: true, tags: 'arc magique fleche arme distance tirer' }),
  I('baguette_etoile', 'Baguette étoile', 'ranged', 70, ['i1', 30], { dmg: 11, shot: 'star', pierce: true, tags: 'baguette magie magique etoile sort distance' }),
  I('baguette_cristal', 'Baguette de cristal', 'ranged', 170, ['i1', 31], { dmg: 18, shot: 'star', pierce: true, tags: 'baguette magie magique cristal sort distance' }),
  I('boomerang', 'Boomerang', 'ranged', 45, ['i1', 36], { dmg: 10, shot: 'boomerang', tags: 'boomerang distance lancer' }),
  // armures (moins de dégâts)
  I('gilet', 'Gilet en cuir', 'armor', 30, ['i1', 48], { armor: 0.15, tags: 'gilet cuir armure habit veste protection' }),
  I('armure_fer', 'Armure en fer', 'armor', 80, ['i1', 49], { armor: 0.3, tags: 'armure fer protection' }),
  I('armure_or', 'Armure en or', 'armor', 140, ['i1', 50], { armor: 0.4, tags: 'armure or protection' }),
  I('armure_cristal', 'Armure de cristal', 'armor', 220, ['i1', 55], { armor: 0.5, tags: 'armure cristal protection magique' }),
  I('manteau', 'Manteau de fourrure', 'armor', 50, ['i1', 53], { armor: 0.2, tags: 'manteau fourrure habit chaud froid glace armure' }),
  I('combinaison', 'Combinaison de cosmonaute', 'armor', 120, ['i1', 52], { armor: 0.35, tags: 'combinaison cosmonaute astronaute espace habit armure' }),
  // casques (plus de PV)
  I('bonnet', 'Bonnet chaud', 'helmet', 15, ['i1', 40], { hp: 5, tags: 'bonnet chapeau casque habit' }),
  I('casque_cuir', 'Casque en cuir', 'helmet', 35, ['i1', 41], { hp: 10, tags: 'casque cuir' }),
  I('casque_fer', 'Casque en fer', 'helmet', 70, ['i1', 42], { hp: 15, tags: 'casque fer' }),
  I('casque_or', 'Casque en or', 'helmet', 120, ['i1', 43], { hp: 20, tags: 'casque or' }),
  I('casque_chevalier', 'Casque de chevalier', 'helmet', 160, ['i1', 45], { hp: 25, tags: 'casque chevalier heaume' }),
  I('casque_cosmo', 'Casque de cosmonaute', 'helmet', 100, ['i1', 46], { hp: 18, tags: 'casque cosmonaute astronaute espace' }),
  I('scaphandre', 'Casque de scaphandrier', 'helmet', 100, ['i1', 47], { hp: 18, tags: 'casque scaphandre plongee mer' }),
  // habits (pour être beau)
  I('cape', 'Cape de héros', 'outfit', 25, ['i1', 51], { tags: 'cape habit vetement super heros' }),
  I('chapeau_magicien', 'Chapeau de magicien', 'outfit', 25, ['i1', 44], { tags: 'chapeau magicien habit' }),
  I('chapeau_pirate', 'Chapeau de pirate', 'outfit', 25, ['i1', 62], { tags: 'chapeau pirate habit' }),
  I('couronne', 'Couronne', 'outfit', 60, ['i1', 63], { tags: 'couronne roi reine princesse habit' }),
  I('echarpe', 'Écharpe', 'outfit', 15, ['i1', 59], { tags: 'echarpe habit vetement' }),
  I('lunettes', 'Lunettes d\'aviateur', 'outfit', 20, ['i1', 61], { tags: 'lunettes habit' }),
  I('bottes_ailees', 'Bottes ailées', 'outfit', 90, ['i1', 57], { speed: 0.12, tags: 'bottes chaussures ailees habit vitesse' }),
  I('baskets', 'Baskets', 'outfit', 20, ['i1', 56], { speed: 0.05, tags: 'baskets chaussures habit' }),
  // potions et matériel
  I('potion', 'Potion de vie', 'potion', 15, ['i1', 8], { tags: 'potion vie soin sante coeur' }),
  I('clous', 'Boîte de 5 clous', 'nails', 10, ['i1', 5], { n: 5, tags: 'clous clou boite fabriquer construire' }),
];

// Atelier : objets en bois (moins puissants que les vrais).
export const RECIPES = [
  I('epee_bois', 'Épée en bois', 'melee', 0, ['i1', 32], { dmg: 12, wood: 4, nails: 2, tags: 'epee bois' }),
  I('lance_pierre', 'Lance-pierre', 'ranged', 0, ['i1', 34], { dmg: 6, shot: 'stone', wood: 3, nails: 1, tags: 'lance pierre' }),
  I('arc_bois', 'Arc en bois', 'ranged', 0, ['i1', 24], { dmg: 7, shot: 'arrow', wood: 5, nails: 3, tags: 'arc bois' }),
  I('bouclier_bois', 'Bouclier en bois', 'armor', 0, ['i1', 33], { armor: 0.12, wood: 4, nails: 2, tags: 'bouclier bois' }),
  I('baguette_bois', 'Baguette en bois', 'ranged', 0, ['i1', 29], { dmg: 7, shot: 'star', wood: 3, nails: 2, tags: 'baguette bois' }),
];

// Outils de l'équipe : fabriqués une fois, ils servent aux deux joueurs pour construire.
export const TOOLS = [
  I('marteau', 'Marteau', 'tool', 0, ['i1', 20], { wood: 3, nails: 3, text: 'Chaque coup pose 2 planches au lieu d\'une.', tags: 'marteau outil construire' }),
  I('scie', 'Scie', 'tool', 0, ['i1', 21], { wood: 2, nails: 3, text: 'Un arbre tombe en un seul coup et donne 3 bûches.', tags: 'scie outil bois arbre' }),
  I('sac', 'Sac à clous', 'tool', 0, ['i1', 60], { wood: 3, nails: 2, text: 'Chaque caisse donne 2 clous de plus.', tags: 'sac clous outil' }),
];

export const ALL_ITEMS = [...ITEMS, ...RECIPES, ...TOOLS];
export const item = (id) => ALL_ITEMS.find(i => i.id === id);

export const SLOT_NAMES = { melee: 'Arme', ranged: 'Arme à distance', armor: 'Armure', helmet: 'Casque', outfit: 'Habit', potion: 'Potion', nails: 'Clous', tool: 'Outil pour construire' };

// Recherche tolérante : sans accents, sans majuscules, mots partiels.
export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').trim();
export function search(list, q) {
  const words = norm(q).split(/\s+/).filter(w => w.length > 1).map(w => w.replace(/s$/, ''));
  if (!words.length) return list;
  return list.filter(it => {
    const hay = norm(it.name + ' ' + it.tags + ' ' + (SLOT_NAMES[it.slot] || ''));
    return words.some(w => hay.includes(w));
  });
}
