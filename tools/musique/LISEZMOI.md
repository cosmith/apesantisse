# La musique du jeu

Les notes sont écrites à la main dans les partitions, et jouées avec de vrais instruments enregistrés par un petit échantillonneur en Python.

- `ciel.py`, `mondes.py` : les dix mondes. `boss.py` : les dix combats. `scenes.py` : la carte, le village, le magicien, la fin, la fanfare.
- `moteur.py` : les accords, les accompagnements, la boucle sans couture et le mélange. `ROLE` donne le volume visé de chaque rôle (mélodie, basse, tambours…).
- `samp.py`, `orch.py` : l'échantillonneur et la liste des instruments.
- `export.py` : fait les mp3 de `web/assets/musique/` et écrit `web/src/tracks.js`.
- `voir.py` : une image du son et des chiffres, pour vérifier un morceau.

Une mélodie s'écrit `D4:.5 A4:.5 D5:1 r:2 | …` (note:durée en temps, `r` pour un silence, `!` pour un accent, `|` entre les mesures). Le programme refuse une mesure trop longue ou trop courte, et signale les notes tenues hors de l'accord et celles trop loin des notes enregistrées.

## Refaire les morceaux

```bash
pip install numpy scipy soundfile soxr pyloudnorm opencv-python-headless
git clone --depth 1 -b SFZ https://github.com/sgossner/VSCO-2-CE ~/banques/VSCO-2-CE
git clone --depth 1 https://github.com/sgossner/VCSL ~/banques/VCSL
bash tout.sh && python3 export.py ../../web
```

Il faut aussi `ffmpeg`. `BANQUES=/autre/dossier` change l'endroit des banques (11 Go en tout).

## Les banques de sons

VSCO 2 Community Edition et VCSL (Versilian), toutes les deux en CC0 1.0 : domaine public, sans mention obligatoire.
