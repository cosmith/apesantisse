"""Rend une image raccordable à gauche et à droite (pour les fonds qui se répètent).

Usage : python tools/raccord.py ENTREE.png SORTIE.png [--bande 0.15]

Fond enchaîné : les dernières colonnes (BANDE x largeur) sont fondues dans les
premières, puis retirées. L'image perd cette largeur mais son bord droit
continue exactement son bord gauche. Gère la transparence.
"""
import argparse
import numpy as np
from PIL import Image

p = argparse.ArgumentParser()
p.add_argument("entree")
p.add_argument("sortie")
p.add_argument("--bande", type=float, default=0.15)
a = p.parse_args()

im = np.asarray(Image.open(a.entree).convert("RGBA")).astype(np.float32) / 255.0
H, W, _ = im.shape
b = int(W * a.bande)
rgb, al = im[..., :3], im[..., 3:]
pre = rgb * al  # couleurs prémultipliées pour bien fondre la transparence
t = (np.arange(b) / b)[None, :, None]
t = t * t * (3 - 2 * t)  # fondu doux
out_pre = pre[:, : W - b].copy()
out_al = al[:, : W - b].copy()
out_pre[:, :b] = pre[:, :b] * t + pre[:, W - b:] * (1 - t)
out_al[:, :b] = al[:, :b] * t + al[:, W - b:] * (1 - t)
out_rgb = np.where(out_al > 1e-4, out_pre / np.maximum(out_al, 1e-4), 0)
out = np.concatenate([out_rgb, out_al], axis=2)
Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8)).save(a.sortie)
print(f"{a.sortie} : {W - b}x{H}, raccordable")
