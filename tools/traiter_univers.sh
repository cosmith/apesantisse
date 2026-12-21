#!/bin/bash
# Range et détoure les images d'un univers téléchargées depuis Gemini.
# Usage : tools/traiter_univers.sh <univers> <fond_decor: vert|magenta> <fond_monstres: vert|magenta>
set -e
cd "$(dirname "$0")/.."
U=$1; FD=$2; FM=$3
PY=tools/.venv/bin/python
DL=~/Downloads
mkdir -p assets/decors/brut assets/monstres/brut
for n in 1 2 3 4; do
  f=$DL/fond_${U}_$n.png
  [ -f "$f" ] || continue
  mv "$f" assets/decors/brut/
  if [ $n = 1 ]; then cp assets/decors/brut/fond_${U}_1.png assets/decors/fond_${U}_1.png
  else $PY tools/planche.py assets/decors/brut/fond_${U}_$n.png assets/decors/fond_${U}_$n.png --entier --fond $FD; fi
  $PY tools/raccord.py assets/decors/fond_${U}_$n.png assets/decors/fond_${U}_$n.png
done
if [ -f $DL/plateformes_${U}.png ]; then
  mv $DL/plateformes_${U}.png assets/decors/brut/
  $PY tools/planche.py assets/decors/brut/plateformes_${U}.png assets/decors/plateformes_${U}.png --entier --fond $FD
  rm -rf assets/decors/plateformes_${U}
  $PY tools/objets.py assets/decors/plateformes_${U}.png assets/decors/plateformes_${U} ${U}
  # si Gemini a bien fait les 12 éléments demandés, on leur donne des noms clairs
  if [ $(ls assets/decors/plateformes_${U} | wc -l) -eq 12 ]; then
    NOMS=(nuage_petit nuage_moyen nuage_grand passerelle poteau_gauche poteau_droit objet_1 objet_2 objet_3 objet_4 arbre souche)
    for i in $(seq 0 11); do mv assets/decors/plateformes_${U}/${U}_$(printf %02d $((i+1))).png assets/decors/plateformes_${U}/${U}_${NOMS[$i]}.png; done
  fi
fi
if [ -f $DL/monstres_${U}.png ]; then
  mv $DL/monstres_${U}.png assets/monstres/brut/
  $PY tools/planche.py assets/monstres/brut/monstres_${U}.png assets/monstres/monstres_${U}.png --cols 6 --rows 4 --case 256 --centre --fond $FM
  mv assets/monstres/monstres_${U}_detoure.png assets/monstres/brut/
fi
if [ -f $DL/boss_${U}.png ]; then
  mv $DL/boss_${U}.png assets/monstres/brut/
  $PY tools/planche.py assets/monstres/brut/boss_${U}.png assets/monstres/boss_${U}.png --cols 3 --rows 2 --case 512 --centre --fond $FM
  mv assets/monstres/boss_${U}_detoure.png assets/monstres/brut/
fi
