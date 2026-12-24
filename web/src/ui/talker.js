// Un personnage qui parle aux joueurs (Plume, le marchand) : la case de sa planche à montrer à chaque instant.
// La planche a 9 colonnes et 8 lignes. Ligne 2h : l'humeur h attend ; ligne 2h + 1 : elle parle.
// Colonnes 0 à 7 : la boucle ; colonne 8 : sa première image, les yeux fermés.
export const COLS = 9, ROWS = 8;
export const MOODS = { hello: 0, search: 1, sorry: 2, happy: 3 };
const LOOP = 8, IDLE_FPS = 8, TALK_FPS = 11;

// Combien de secondes il faut pour dire cette phrase.
export const talkTime = (text) => Math.min(6, 0.4 + text.length * 0.042);

// t : secondes depuis le début de la phrase ; talk : combien de temps il parle. Ensuite il attend, et cligne des yeux toutes les trois secondes.
export function talkerCell(mood, t, talk) {
  if (t < talk) return { row: mood * 2 + 1, col: Math.floor(t * TALK_FPS) % LOOP };
  const i = Math.floor((t - talk) * IDLE_FPS), turn = Math.floor(i / LOOP);
  return { row: mood * 2, col: i % LOOP === 0 && turn % 3 === 1 ? LOOP : i % LOOP };
}
