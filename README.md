# Apesantisse

Jeu de plateforme coopératif pour enfants, à deux sur le même clavier, dans un ciel où la pesanteur a disparu.

Jouer : https://apesantisse.cosmith.fr

Le jeu se développe maintenant en Blood, dans `mac/` : une seule version pour le Mac et pour le navigateur (voir « Version Mac »).

- `mac/` : le jeu en Blood.
- `web/assets/` : les images et la musique, communes à tout.
- le reste de `web/` : le premier jeu (HTML + Phaser), remplacé en ligne par la version Blood. Il ne reçoit plus de nouveautés.
- `tools/` : scripts de préparation des images et de la musique (`falaises.py` : les falaises, à partir de `assets/objets/falaises/`).

## Organisation du code du premier jeu

Le jeu est en modules JavaScript, sans étape de construction : ce qui est dans `web/` est ce qui tourne en ligne.

- `src/main.js` : l'écran d'accueil, puis le lancement de Phaser. `src/splash.js` : l'écran titre.
- `src/scenes/` : une scène par écran (chargement, histoire, carte du monde, niveau, fin). Elles mettent en place les pièces du jeu et les font avancer.
- `src/systems/` : les pièces d'un niveau (terrain, combat, butin, boss, dialogues, bandeau du haut…).
  - `sites/` : les chantiers (passerelle, bateau volant, tremplin, feu de camp).
  - `map/` : les pièces de la carte du monde (îles, voyage sur les nuages, invite pour entrer).
- `src/entities/` : les héros, les monstres, le boss, et ce que les monstres et les boss ont en commun (`creature3d.js`).
- `src/levels/` : le plan du premier niveau, et le générateur des neuf autres.
- `src/ui/` : panneaux, boutons, couleurs, marché, pause, paramètres, écran de victoire, personnages qui parlent (`talker.js`).
  - `clay.js` : met une pièce en pâte à modeler (panneau, bouton, plaque, touche…) à la taille voulue. `clayText.js` : les titres en lettres de pâte.
  - `lights.js` : les lueurs douces et l'ombre sous les héros, les seules choses que le code dessine encore.
  - `missing.js` : si une image ne se charge pas, le jeu le dit et propose de réessayer.
- `src/art.js`, `src/icons.js` : les images et les icônes.
- `src/heroAnims.js`, `src/creatures3d.js` : les animations des héros, et une fiche par monstre et par boss (feuille d'images, taille, corps physique, animations).
- `styles/` : l'écran d'accueil et la fenêtre du marché.
- `src/music.js`, `src/tracks.js` : la musique. Un morceau par monde, par boss et par écran, avec une couche « danger » qui monte quand un monstre approche.
- `assets/musique/` : les morceaux, écrits et joués par `tools/musique/` (voir son LISEZMOI).
- `assets/` : les images. Les personnages sont modélisés en 3D, puis enregistrés en feuilles d'images animées (`heros/`, `monstres/`) : le jeu reste en 2D. Les pièces de l'interface (`ui/pate/`) sont faites de la même façon.
- `lib/phaser.min.js` : Phaser 4.2.1, **modifié pour ce jeu**. Ne pas le remplacer par la version officielle.

Ce qui se règle sans toucher au reste :

| Quoi | Où |
| --- | --- |
| Vitesses, sauts, délais d'aide aux joueurs, PV, dégâts, manches des boss, coûts des constructions, touches | `src/config.js` |
| Objets du marché et de l'atelier, prix | `src/items.js` (règles d'achat : `src/shop.js`) |
| Mondes : monstres, boss, pouvoirs, ordre des morceaux du niveau (`route`) | `src/universes.js` (leurs images : `src/creatures3d.js`) |
| Carte : place des îles, ordre d'ouverture | `src/worldmap.js` |
| La partie sauvegardée | `src/state.js` |

Pour essayer sur son ordinateur : `npx serve web`, ou n'importe quel petit serveur de fichiers (ouvrir `index.html` directement ne marche pas).

## Déployer

Chaque changement de `main` met le site à jour tout seul : `.github/workflows/site.yml` lance les essais, fabrique le jeu à partir du code, le met en ligne avec wrangler, puis vérifie que le site sert la bonne version. Si un essai échoue, le site ne change pas. Il faut deux secrets du dépôt : `CLOUDFLARE_API_TOKEN` (modèle « Edit Cloudflare Workers ») et `CLOUDFLARE_ACCOUNT_ID`. Pour relancer sans rien changer : onglet Actions, « Site », « Run workflow ».

À la main :

```bash
sh mac/navigateur/construire.sh   # ou --deja, sans wasm-ld, avec le jeu.wasm du dossier
npx wrangler deploy
```

## Version Mac

`mac/` contient le même jeu réécrit en [Blood](https://github.com/anomalyco/blood) (0.0.25), avec [raylib](https://www.raylib.com) pour la fenêtre, le clavier et le son. Il lit les images et la musique de `web/assets`.

- `mac/construire.sh` fabrique `mac/sortie/Apesantisse.app` (il faut Blood, git, cmake et les outils de développement d'Apple).
- `mac/jeu/` : toutes les règles et tous les écrans, sans rien qui dépende de l'ordinateur. `mac/bureau/` et `mac/pont/` : la fenêtre, le clavier, le son, les fichiers.
- `cd mac && blood test` lance les essais, dont un robot qui joue les dix mondes du début à la fin.
- `mac/jeu/mondes_1.blood` et `mondes_2.blood` dessinent les dix niveaux à la main, avec les pièces de `plans.blood`. `ORDRE` y fixe l'ordre des mondes, que suit la carte. Chacun apporte une nouveauté, et les suivants la reprennent :

  | Monde | Nouveauté |
  |---|---|
  | Ciel | marcher, sauter, frapper, frapper à deux |
  | Sous la Terre | double saut, courte échelle |
  | Mer | ramasser du bois et construire |
  | Volcans | geysers qui portent, feu |
  | Espace | pesanteur faible, rochers qui bougent |
  | Glace | sol qui glisse |
  | Jungle | champignons qui font rebondir, vol |
  | Château | lanternes qui montrent des marches |
  | Bonbons | biscuits qui tombent |
  | Ville | monte-charge commandé par l'autre héros, et tout le reste |

- `mac/jeu/mecaniques.blood` fait marcher ces objets. `mac/jeu/lecons.blood` montre quoi faire sans texte : touches au-dessus des héros, silhouettes qui font le geste, et une phrase de Plume après 28 secondes sans avancer.
- `mac/jeu/donnees.blood` contient les données du jeu (mondes, objets, prix, tailles des images). Il a été tiré du premier jeu par `mac/outils/donnees.mjs`.
- Une partie commencée dans le premier jeu continue dans la version web en Blood, si elle est servie à la même adresse. L'ancienne partie n'est pas modifiée.
- Pour refaire des captures : `APESANTISSE_ESSAI=fichier APESANTISSE_TAILLE=1920x1080`, un ordre par ligne (`90 photo vue.png`, `10 niveau 3`, `20 bas 10`, `22 haut 10`, `200 fin x`), le premier nombre étant l'image où il a lieu. `APESANTISSE_SILENCE=1` coupe tout le son, `APESANTISSE_PARTIES=dossier` range la partie ailleurs.
- Le même jeu tourne aussi dans le navigateur : `mac/navigateur/construire.sh` fabrique `mac/sortie/web`, un dossier à servir tel quel (il faut Blood et clang avec `wasm-ld`). Le jeu y est en WebAssembly ; `mac/navigateur/pont.js` et `son.js` donnent l'image (WebGL), le clavier, la partie gardée et le son. `mac/bureau/commun.blood` sert aux deux versions. Pour les essais, ajouter `?essai` à l'adresse : `essai.niveau = 3` entre dans un monde, `essai.va = [x, y]` pose les héros.
