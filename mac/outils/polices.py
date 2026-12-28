#!/usr/bin/env python3
"""Fabrique les polices de la version Mac à partir de celles du site.

Le site charge une seule police variable (Grandstander, en woff2). Ici il faut des polices simples :
une par graisse (mac/polices/jeu_<graisse>.ttf), et un tableau des largeurs de lettres pour le code
(mac/jeu/police_donnees.blood), qui place les textes sans rien demander à l'écran.

    pip install fonttools brotli
    python3 mac/outils/polices.py
"""
from pathlib import Path

from fontTools.merge import Merger
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

RACINE = Path(__file__).resolve().parents[2]
SOURCES = [RACINE / f"web/assets/fonts/grandstander-{n}.woff2" for n in ("latin", "latin-ext")]
GRAISSES = (500, 700, 800)
TEMOIN = "|MÉqgy"   # la hauteur d'une ligne se mesure sur ces lettres, comme dans la version web


def fleches(font, graisse):
    """La police n'a pas de flèches (le navigateur en prend ailleurs) : on en ajoute quatre."""
    e = {500: 60, 700: 90, 800: 105}[graisse]   # demi-épaisseur du trait
    large, haut, y0 = 1160, 330, 640
    base = [(110, 0), (110 + haut + 60, haut), (110 + haut + 60, e), (1050, e), (1050, -e), (110 + haut + 60, -e), (110 + haut + 60, -haut)]
    tours = {0x2190: lambda x, y: (x, y0 + y), 0x2192: lambda x, y: (large - x, y0 + y),
             0x2191: lambda x, y: (large / 2 + y, y0 - (x - large / 2)), 0x2193: lambda x, y: (large / 2 + y, y0 + (x - large / 2))}
    noms = []
    for cp, tour in tours.items():
        pts = [tour(x, y) for x, y in base]
        aire = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        if aire > 0:
            pts.reverse()   # le remplissage TrueType tourne dans le sens des aiguilles d'une montre
        pen = TTGlyphPen(None)
        pen.moveTo(pts[0])
        for p in pts[1:]:
            pen.lineTo(p)
        pen.closePath()
        nom = f"uni{cp:04X}"
        g = pen.glyph()
        ordre = [n for n in font.getGlyphOrder() if n != nom] + [nom]
        font.setGlyphOrder(ordre)
        font["glyf"].glyphOrder = ordre
        font["glyf"].glyphs[nom] = g
        g.recalcBounds(font["glyf"])
        font["hmtx"][nom] = (large, g.xMin)
        noms.append((cp, nom))
    for t in font["cmap"].tables:
        if t.isUnicode():
            t.cmap.update(dict(noms))


def crenage(font):
    """Les paires de lettres rapprochées ou écartées : {(gauche, droite): valeur}, en noms de glyphes."""
    paires = {}
    gpos = font["GPOS"].table
    index = {i for f in gpos.FeatureList.FeatureRecord if f.FeatureTag == "kern" for i in f.Feature.LookupListIndex}
    for i in sorted(index):
        for st in gpos.LookupList.Lookup[i].SubTable:
            st = getattr(st, "ExtSubTable", st)
            if st.LookupType != 2:
                continue
            if st.Format == 1:
                for g, ps in zip(st.Coverage.glyphs, st.PairSet):
                    for r in ps.PairValueRecord:
                        paires.setdefault((g, r.SecondGlyph), getattr(r.Value1, "XAdvance", 0) if r.Value1 else 0)
            else:
                droite = {}
                for g, c in st.ClassDef2.classDefs.items():
                    droite.setdefault(c, []).append(g)
                for g in st.Coverage.glyphs:
                    rec = st.Class1Record[st.ClassDef1.classDefs.get(g, 0)].Class2Record
                    for c, gs in droite.items():
                        v = rec[c].Value1
                        if v and getattr(v, "XAdvance", 0):
                            for d in gs:
                                paires.setdefault((g, d), v.XAdvance)
    return paires


def main():
    lignes, mesures, tables = {}, [], []
    for graisse in GRAISSES:
        morceaux = []
        for k, src in enumerate(SOURCES):
            f = instantiateVariableFont(TTFont(src), {"wght": graisse})
            if k == 0:
                kern = crenage(f)
                noms = {g: cp for cp, g in f.getBestCmap().items() if cp < 0x250}
                tables.append(sorted((noms[a] << 16 | noms[b], round(v * 1000 / f["head"].unitsPerEm)) for (a, b), v in kern.items() if a in noms and b in noms))
            for t in ("GPOS", "GSUB", "GDEF", "STAT", "HVAR"):
                if t in f:
                    del f[t]
            p = Path(f"/tmp/jeu_{graisse}_{k}.ttf")
            f.flavor = None
            f.save(p)
            morceaux.append(str(p))
        font = Merger().merge(morceaux)
        fleches(font, graisse)
        sortie = RACINE / f"mac/polices/jeu_{graisse}.ttf"
        font.save(sortie)
        font = TTFont(sortie)
        em, cmap, glyphes = font["head"].unitsPerEm, font.getBestCmap(), font.getGlyphSet()
        for cp, nom in cmap.items():
            lignes.setdefault(cp, {})[graisse] = round(font["hmtx"][nom][0] * 1000 / em)
        haut = bas = 0
        for c in TEMOIN:
            pen = BoundsPen(glyphes)
            glyphes[cmap[ord(c)]].draw(pen)
            haut, bas = max(haut, pen.bounds[3]), min(bas, pen.bounds[1])
        mesures.append((haut * 1000 / em, -bas * 1000 / em, font["hhea"].ascent * 1000 / em, -font["hhea"].descent * 1000 / em))
        print(sortie.name, len(cmap), "lettres,", len(tables[-1]), "paires", mesures[-1])

    cps = sorted(cp for cp, v in lignes.items() if len(v) == len(GRAISSES))
    out = ["// Écrit par mac/outils/polices.py : ne pas modifier à la main.", "// Largeurs des lettres, en millièmes de la taille du texte.", "namespace jeu", ""]
    out.append(f"pub const LETTRES: [u32; {len(cps)}] = [{', '.join(map(str, cps))}]")
    for g in GRAISSES:
        out.append(f"pub const LARGEURS_{g}: [i32; {len(cps)}] = [{', '.join(str(lignes[c][g]) for c in cps)}]")
    out.append("// Paires de lettres rapprochées : gauche << 16 | droite, puis de combien.")
    for g, t in zip(GRAISSES, tables):
        out.append(f"pub const PAIRES_{g}: [u32; {len(t)}] = [{', '.join(str(a) for a, _ in t)}]")
        out.append(f"pub const ECARTS_{g}: [i32; {len(t)}] = [{', '.join(str(b) for _, b in t)}]")
    out.append("// Pour chaque graisse : hauteur et profondeur des lettres (textes du jeu), puis celles de la police (pages).")
    out.append(f"pub const MESURES: [[f64; 4]; {len(mesures)}] = [{', '.join('[' + ', '.join(f'{v / 1000:.5f}' for v in m) + ']' for m in mesures)}]")
    (RACINE / "mac/jeu").mkdir(exist_ok=True)
    (RACINE / "mac/jeu/police_donnees.blood").write_text("\n".join(out) + "\n")


main()
