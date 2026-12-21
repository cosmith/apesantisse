"""Planche-contact d'un univers : fonds superposés, plateformes, monstres, boss.
Usage : python tools/apercu_univers.py <univers> <sortie.jpg>
"""
import os
import sys
from PIL import Image

u, sortie = sys.argv[1], sys.argv[2]
racine = os.path.join(os.path.dirname(__file__), "..", "assets")
W = 1600
morceaux = []
f1 = os.path.join(racine, "decors", f"fond_{u}_1.png")
if os.path.exists(f1):
    b = Image.open(f1).convert("RGBA")
    for n in (2, 3, 4):
        f = os.path.join(racine, "decors", f"fond_{u}_{n}.png")
        if os.path.exists(f):
            b.alpha_composite(Image.open(f).convert("RGBA").resize(b.size))
    morceaux.append(b)
for f in (f"decors/plateformes_{u}.png", f"monstres/monstres_{u}.png", f"monstres/boss_{u}.png"):
    p = os.path.join(racine, f)
    if os.path.exists(p):
        s = Image.open(p).convert("RGBA")
        bg = Image.new("RGBA", s.size, (40, 30, 70, 255))
        bg.alpha_composite(s)
        morceaux.append(bg)
rang = []
for m in morceaux:
    h = round(m.height * W / m.width) if m.width >= m.height else 800
    w = W if m.width >= m.height else round(m.width * 800 / m.height)
    rang.append(m.resize((w, h)))
H = sum(m.height for m in rang)
out = Image.new("RGB", (W, H), (20, 20, 20))
y = 0
for m in rang:
    out.paste(m.convert("RGB"), ((W - m.width) // 2, y))
    y += m.height
out.thumbnail((1200, 3000))
out.save(sortie, quality=80)
print(sortie, out.size)
