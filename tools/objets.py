"""Découpe une planche détourée (PNG transparent) en un fichier par objet.

Usage : python tools/objets.py PLANCHE.png DOSSIER_SORTIE PREFIXE [--min 3000]

Les objets sont numérotés de gauche à droite, ligne par ligne. Les petits
morceaux (paillettes, éclats) proches d'un objet sont rattachés à lui.
"""
import argparse
import os
from collections import deque
import numpy as np
from PIL import Image

F = 8  # facteur de réduction pour l'analyse


def main():
    p = argparse.ArgumentParser()
    p.add_argument("planche")
    p.add_argument("dossier")
    p.add_argument("prefixe")
    p.add_argument("--min", type=int, default=3000, help="surface minimale en pixels")
    a = p.parse_args()

    img = Image.open(a.planche).convert("RGBA")
    al = np.asarray(img)[..., 3]
    H, W = al.shape
    h, w = H // F, W // F
    small = al[: h * F, : w * F].reshape(h, F, w, F).max(axis=(1, 3)) > 40
    # dilatation de 3 cases (24 px) pour rattacher les petits morceaux
    m = small.copy()
    for _ in range(3):
        d = m.copy()
        d[1:] |= m[:-1]; d[:-1] |= m[1:]; d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
        m = d

    lab = np.zeros((h, w), int)
    n = 0
    boites = []
    for y in range(h):
        for x in range(w):
            if m[y, x] and not lab[y, x]:
                n += 1
                q = deque([(y, x)]); lab[y, x] = n
                y0 = y1 = y; x0 = x1 = x
                while q:
                    cy, cx = q.popleft()
                    y0, y1, x0, x1 = min(y0, cy), max(y1, cy), min(x0, cx), max(x1, cx)
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < h and 0 <= nx < w and m[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; q.append((ny, nx))
                boites.append((n, x0 * F, y0 * F, (x1 + 1) * F, (y1 + 1) * F))

    objets = []
    for k, x0, y0, x1, y1 in boites:
        masque = np.kron(lab == k, np.ones((F, F), bool))
        masque = np.pad(masque, ((0, H - masque.shape[0]), (0, W - masque.shape[1])))
        sub = np.asarray(img).copy()
        sub[~masque] = 0
        part = Image.fromarray(sub).crop((x0, y0, x1, y1))
        bb = part.getbbox()
        if not bb:
            continue
        part = part.crop(bb)
        if (np.asarray(part)[..., 3] > 40).sum() < a.min:
            continue
        objets.append((y0 + bb[1], x0 + bb[0], part))

    # tri en lignes : un objet commence une nouvelle ligne s'il est nettement plus bas
    objets.sort(key=lambda o: o[0])
    lignes, courante, ref = [], [], None
    for o in objets:
        if ref is not None and o[0] > ref + H * 0.12:
            lignes.append(courante); courante = []
        if not courante:
            ref = o[0]
        courante.append(o)
    if courante:
        lignes.append(courante)
    os.makedirs(a.dossier, exist_ok=True)
    i = 0
    for ligne in lignes:
        for _, _, part in sorted(ligne, key=lambda o: o[1]):
            i += 1
            f = os.path.join(a.dossier, f"{a.prefixe}_{i:02d}.png")
            part.save(f)
            print(f, part.size)


if __name__ == "__main__":
    main()
