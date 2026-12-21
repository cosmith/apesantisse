"""Détoure une planche Gemini sur fond vert et la remet sur une grille régulière.

Usage :
  python tools/planche.py ENTREE.png SORTIE.png --cols 6 --rows 4 --case 256 [--marge-bas 20] [--centre]

- Enlève le fond vert (#00FF00) et la frange verte autour des dessins.
- Coupe l'image en cols x rows parts égales, trouve le dessin dans chaque part.
- Met tous les dessins à la même échelle (celle du plus grand) et les pose
  dans des cases de CASE x CASE : centrés à l'horizontale, pieds à MARGE-BAS
  pixels du bas (ou centrés en hauteur avec --centre, pour les objets).
- Écrit aussi SORTIE_detoure.png : l'image d'origine détourée, sans recadrage.
"""
import argparse
import numpy as np
from PIL import Image


def detourer(img, fond="vert"):
    a = np.asarray(img.convert("RGB")).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    if fond == "vert":
        # combien le vert dépasse le max du rouge et du bleu
        ecart = g - np.maximum(r, b)
    else:
        # magenta : combien le min du rouge et du bleu dépasse le vert
        ecart = np.minimum(r, b) - g
    alpha = np.clip(1.0 - (ecart - 40.0) / 80.0, 0.0, 1.0)  # >120 : fond, <40 : opaque
    # enlève la teinte du fond sur les bords (despill)
    if fond == "vert":
        lim = np.maximum(r, b)
        g = np.where(g > lim, lim + (g - lim) * 0.15, g)
    else:
        lim = g + 40
        r = np.where(r > lim, lim + (r - lim) * 0.5, r)
        b = np.where(b > lim, lim + (b - lim) * 0.5, b)
        r = np.where(alpha < 1, r, a[..., 0])
        b = np.where(alpha < 1, b, a[..., 2])
    out = np.dstack([r, g, b, alpha * 255.0]).clip(0, 255).astype(np.uint8)
    return Image.fromarray(out)


def nettoyer_case(case_rgba):
    """Enlève les morceaux d'un dessin voisin qui touchent le bord de la case."""
    al = case_rgba[..., 3] > 40
    H, W = al.shape
    F = 4
    h, w = H // F, W // F
    if h < 3 or w < 3:
        return case_rgba
    small = al[: h * F, : w * F].reshape(h, F, w, F).max(axis=(1, 3))
    lab = np.zeros((h, w), int)
    infos = []
    n = 0
    for y in range(h):
        for x in range(w):
            if small[y, x] and not lab[y, x]:
                n += 1
                pile = [(y, x)]; lab[y, x] = n
                aire, bord = 0, False
                while pile:
                    cy, cx = pile.pop()
                    aire += 1
                    if cy in (0, h - 1) or cx in (0, w - 1):
                        bord = True
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < h and 0 <= nx < w and small[ny, nx] and not lab[ny, nx]:
                            lab[ny, nx] = n; pile.append((ny, nx))
                infos.append((n, aire, bord))
    if not infos:
        return case_rgba
    plus_grand = max(a for _, a, _ in infos)
    a_virer = [k for k, aire, bord in infos if bord and aire < plus_grand * 0.3]
    if not a_virer:
        return case_rgba
    masque = np.isin(lab, a_virer)
    masque = np.kron(masque, np.ones((F, F), bool))
    masque = np.pad(masque, ((0, H - masque.shape[0]), (0, W - masque.shape[1])))
    out = case_rgba.copy()
    out[masque] = 0
    return out


def boite(alpha_arr, seuil=40):
    ys, xs = np.where(alpha_arr > seuil)
    if len(xs) == 0:
        return None
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def main():
    p = argparse.ArgumentParser()
    p.add_argument("entree")
    p.add_argument("sortie")
    p.add_argument("--cols", type=int, default=1)
    p.add_argument("--rows", type=int, default=1)
    p.add_argument("--case", type=int, default=256)
    p.add_argument("--marge-bas", type=int, default=20)
    p.add_argument("--centre", action="store_true")
    p.add_argument("--fond", choices=["vert", "magenta"], default="vert")
    p.add_argument("--entier", action="store_true", help="détoure seulement, sans grille")
    a = p.parse_args()

    src = detourer(Image.open(a.entree), a.fond)
    if a.entier:
        src.save(a.sortie)
        print(f"{a.sortie} : {src.size[0]}x{src.size[1]}, détouré")
        return
    src.save(a.sortie.replace(".png", "_detoure.png"))
    W, H = src.size
    cw, ch = W / a.cols, H / a.rows
    arr = np.asarray(src)

    morceaux = []
    for j in range(a.rows):
        for i in range(a.cols):
            x0, y0 = int(i * cw), int(j * ch)
            x1, y1 = int((i + 1) * cw), int((j + 1) * ch)
            case = nettoyer_case(arr[y0:y1, x0:x1])
            bb = boite(case[..., 3])
            if bb is None:
                morceaux.append(None)
                continue
            bx0, by0, bx1, by1 = bb
            morceaux.append(Image.fromarray(case[by0:by1, bx0:bx1]))

    tailles = [m.size for m in morceaux if m]
    maxw = max(w for w, h in tailles)
    maxh = max(h for w, h in tailles)
    utile_h = a.case - (a.case * 0.04 if a.centre else a.marge_bas) - a.case * 0.04
    utile_w = a.case * 0.96
    echelle = min(utile_w / maxw, utile_h / maxh)

    sortie = Image.new("RGBA", (a.cols * a.case, a.rows * a.case), (0, 0, 0, 0))
    for k, m in enumerate(morceaux):
        if m is None:
            continue
        w, h = max(1, round(m.width * echelle)), max(1, round(m.height * echelle))
        m = m.resize((w, h), Image.LANCZOS)
        i, j = k % a.cols, k // a.cols
        x = i * a.case + (a.case - w) // 2
        if a.centre:
            y = j * a.case + (a.case - h) // 2
        else:
            y = j * a.case + a.case - a.marge_bas - h
        sortie.alpha_composite(m, (x, y))
    sortie.save(a.sortie)
    print(f"{a.sortie} : {sortie.size[0]}x{sortie.size[1]}, échelle {echelle:.3f}, plus grand dessin {round(maxw*echelle)}x{round(maxh*echelle)}")


if __name__ == "__main__":
    main()
