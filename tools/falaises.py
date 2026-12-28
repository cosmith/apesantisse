"""Détoure les falaises de Gemini (fond vert) et les met à la taille du jeu.
   python3 tools/falaises.py          lit assets/objets/falaises/<monde>.jpeg, écrit web/assets/decors/plateformes/<monde>_falaise.webp
La masse fait 1080 de large, le dessus où l'on marche est à 60 du haut (FALAISE_L et FALAISE_LIGNE dans mac/jeu/terrain.blood).
Ensuite : node mac/outils/donnees.mjs"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
LARGE, LIGNE, MARGE = 1080, 60, 90
HAUT = LIGNE + 1300      # 890 dans le jeu : plus bas que l'écran, même pour la plus haute falaise
# où l'on marche, dans l'image d'origine : de combien de pixels sous le haut de la matière (en part de la largeur)
MARCHE = {'ciel': .02, 'volcans': .02, 'sous_terre': .02, 'glace': .02, 'chateau': .02, 'ville': .02}

def detourer(im):
    a = np.asarray(im.convert('RGB')).astype(float)
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    vert = np.clip((G - np.maximum(R, B)) / 255, 0, 1)
    al = np.clip((1 - vert - .12) / .8, 0, 1)
    lab, n = nd.label(al > .5)
    gros = lab == 1 + np.argmax(nd.sum(al > .5, lab, range(1, n + 1)))      # la masse seule, sans poussière autour
    gros = nd.binary_fill_holes(gros)
    dedans = nd.binary_erosion(gros, iterations=4, border_value=1)
    al = np.where(dedans, 1, al * nd.binary_dilation(gros, iterations=2))
    c = (a - (1 - al[..., None]) * np.array([0, 255, 0])) / np.maximum(al, .02)[..., None]
    c[..., 1] = np.minimum(c[..., 1], np.maximum(c[..., 0], c[..., 2]))      # sans reflet vert
    return np.dstack([np.clip(c, 0, 255), al * 255]).astype('uint8')

for m in sys.argv[1:] or MARCHE:
    p = detourer(Image.open(f'{RACINE}/assets/objets/falaises/{m}.jpeg'))
    plein = p[..., 3] > 128
    ys, xs = np.where(plein)
    l = np.array([(r.argmax(), len(r) - r[::-1].argmax()) for r in plein[ys.min():] if r.any()])
    x0, x1 = np.percentile(l[:, 0], 25), np.percentile(l[:, 1], 75)
    e = LARGE / (x1 - x0)
    marche = np.median([c.argmax() for c in plein[:, int(x0 + (x1 - x0) * .1):int(x1 - (x1 - x0) * .1)].T]) + MARCHE[m] * (x1 - x0)
    # le cadre voulu, ramené dans l'image d'origine ; une seule échelle pour les deux sens
    boite = (x0 - MARGE / e, marche - LIGNE / e, x1 + MARGE / e, marche + (HAUT - LIGNE) / e)
    bas = min(HAUT, int(LIGNE + (p.shape[0] - marche) * e) - 2)
    im = Image.fromarray(p, 'RGBA').convert('RGBa').transform((LARGE + 2 * MARGE, HAUT), Image.AFFINE, (1 / e, 0, boite[0], 0, 1 / e, boite[1]), Image.BICUBIC).convert('RGBA').crop((0, 0, LARGE + 2 * MARGE, bas))
    im.save(f'{RACINE}/web/assets/decors/plateformes/{m}_falaise.webp', quality=90, method=6)
    print(m, im.size, 'échelle %.2f' % e, 'dans le jeu : descend de %d' % ((bas - LIGNE) * 740 / LARGE))
