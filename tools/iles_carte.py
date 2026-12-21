"""Découpe les planches d'îles de la carte en un PNG transparent par lieu (assets/ui/carte/).
Entrées : assets/ui/brut/iles_A_grille.png (4x3 cases de 640) et iles_B_grille.png (2x1 cases de 640).
Chaque île est recadrée puis mise à LARGEUR px de large (taille sur carte_monde 3840x2160).
"""
import os
import numpy as np
from PIL import Image

R = os.path.join(os.path.dirname(__file__), "..", "assets", "ui")
OUT = os.path.join(R, "carte")
os.makedirs(OUT, exist_ok=True)
A = ["ile_ciel", "ile_volcans", "ile_espace", "ile_sous_terre", "ile_mer", "ile_glace", "ile_jungle",
     "ile_chateau", "ile_marche", "ile_atelier", "ile_village", "passerelle"]
B = ["ile_bonbons", "ile_ville"]
C = 640
LARGEUR = {"passerelle": 600}


def recadre(im):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 10)
    return im.crop((max(xs.min() - 6, 0), max(ys.min() - 6, 0), xs.max() + 7, ys.max() + 7))


def decoupe(src, noms, cols):
    im = Image.open(os.path.join(R, "brut", src)).convert("RGBA")
    for k, nom in enumerate(noms):
        x, y = (k % cols) * C, (k // cols) * C
        c = recadre(im.crop((x, y, x + C, y + C)))
        w = LARGEUR.get(nom, 850)
        c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
        c.save(os.path.join(OUT, nom + ".png"))
        print(nom, c.size)


decoupe("iles_A_grille.png", A, 4)
decoupe("iles_B_grille.png", B, 2)
