#!/usr/bin/env python3
"""Makes the game's fonts from the variable font in art/fonts (Grandstander).

The game wants plain fonts, one for each weight (game/assets/fonts/jeu_<weight>.ttf), and a table of letter widths
(game/engine/font_data.blood), so that the code places its texts without asking the screen anything.

    pip install fonttools brotli
    python3 game/scripts/fonts.py
"""
import tempfile
from pathlib import Path

from fontTools.merge import Merger
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[2]
SOURCES = [ROOT / f"art/fonts/grandstander-{subset}.woff2" for subset in ("latin", "latin-ext")]
FONTS = ROOT / "game/assets/fonts"
TABLE = ROOT / "game/engine/font_data.blood"

ARROW_STROKES = {500: 60, 700: 90, 800: 105}   # half the thickness of an arrow, for each weight
WEIGHTS = tuple(ARROW_STROKES)
HEIGHT_SAMPLE = "|MÉqgy"   # the height of a line is measured on these letters
LAST_KERNED = 0x250   # no kerning past the Latin letters


def add_arrows(font, weight):
    """The font has no arrows: draws the four of them."""
    stroke = ARROW_STROKES[weight]
    width, head, middle = 1160, 330, 640
    neck = 110 + head + 60
    left_arrow = [(110, 0), (neck, head), (neck, stroke), (1050, stroke), (1050, -stroke), (neck, -stroke), (neck, -head)]
    turns = {
        0x2190: lambda x, y: (x, middle + y),
        0x2192: lambda x, y: (width - x, middle + y),
        0x2191: lambda x, y: (width / 2 + y, middle - (x - width / 2)),
        0x2193: lambda x, y: (width / 2 + y, middle + (x - width / 2)),
    }
    names = {}
    for code, turn in turns.items():
        points = [turn(x, y) for x, y in left_arrow]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
        if area > 0:
            points.reverse()   # TrueType fills clockwise outlines
        pen = TTGlyphPen(None)
        pen.moveTo(points[0])
        for point in points[1:]:
            pen.lineTo(point)
        pen.closePath()
        name = f"uni{code:04X}"
        glyph = pen.glyph()
        order = [n for n in font.getGlyphOrder() if n != name] + [name]
        font.setGlyphOrder(order)
        font["glyf"].glyphOrder = order
        font["glyf"].glyphs[name] = glyph
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (width, glyph.xMin)
        names[code] = name
    for table in font["cmap"].tables:
        if table.isUnicode():
            table.cmap.update(names)


def read_kerning(font):
    """The pairs of letters moved closer or apart: {(left, right): distance}, by glyph name."""
    pairs = {}
    gpos = font["GPOS"].table
    lookups = {i for f in gpos.FeatureList.FeatureRecord if f.FeatureTag == "kern" for i in f.Feature.LookupListIndex}
    for i in sorted(lookups):
        for subtable in gpos.LookupList.Lookup[i].SubTable:
            subtable = getattr(subtable, "ExtSubTable", subtable)
            if subtable.LookupType != 2:
                continue
            if subtable.Format == 1:
                for left, pair_set in zip(subtable.Coverage.glyphs, subtable.PairSet):
                    for record in pair_set.PairValueRecord:
                        advance = getattr(record.Value1, "XAdvance", 0) if record.Value1 else 0
                        pairs.setdefault((left, record.SecondGlyph), advance)
                continue
            right_classes = {}
            for glyph, number in subtable.ClassDef2.classDefs.items():
                right_classes.setdefault(number, []).append(glyph)
            for left in subtable.Coverage.glyphs:
                records = subtable.Class1Record[subtable.ClassDef1.classDefs.get(left, 0)].Class2Record
                for number, rights in right_classes.items():
                    value = records[number].Value1
                    if value and getattr(value, "XAdvance", 0):
                        for right in rights:
                            pairs.setdefault((left, right), value.XAdvance)
    return pairs


def per_thousand(font, value):
    return value * 1000 / font["head"].unitsPerEm


def kerning_table(font):
    """Sorted (left << 16 | right, distance), by character code."""
    codes = {glyph: code for code, glyph in font.getBestCmap().items() if code < LAST_KERNED}
    return sorted((codes[left] << 16 | codes[right], round(per_thousand(font, value)))
                  for (left, right), value in read_kerning(font).items() if left in codes and right in codes)


def measure_heights(font):
    """How far the sample letters go above and below the line, then the font's own ascent and descent."""
    glyphs, names = font.getGlyphSet(), font.getBestCmap()
    above = below = 0
    for letter in HEIGHT_SAMPLE:
        pen = BoundsPen(glyphs)
        glyphs[names[ord(letter)]].draw(pen)
        above, below = max(above, pen.bounds[3]), min(below, pen.bounds[1])
    return [per_thousand(font, v) for v in (above, -below, font["hhea"].ascent, -font["hhea"].descent)]


def build_font(weight, folder):
    """Writes the font of this weight and returns it with its kerning table."""
    parts = []
    for i, source in enumerate(SOURCES):
        part = instantiateVariableFont(TTFont(source), {"wght": weight})
        if i == 0:
            kerning = kerning_table(part)
        for table in ("GPOS", "GSUB", "GDEF", "STAT", "HVAR"):
            if table in part:
                del part[table]
        part.flavor = None
        path = Path(folder) / f"{weight}_{i}.ttf"
        part.save(path)
        parts.append(str(path))
    font = Merger().merge(parts)
    add_arrows(font, weight)
    output = FONTS / f"jeu_{weight}.ttf"
    font.save(output)
    return TTFont(output), kerning


def constant(name, kind, values):
    return f"pub const {name}: [{kind}; {len(values)}] = [{', '.join(map(str, values))}]"


def main():
    advances, kernings, heights = {}, {}, []
    with tempfile.TemporaryDirectory() as folder:
        for weight in WEIGHTS:
            font, kernings[weight] = build_font(weight, folder)
            for code, glyph in font.getBestCmap().items():
                advances.setdefault(code, {})[weight] = round(per_thousand(font, font["hmtx"][glyph][0]))
            heights.append(measure_heights(font))
            print(f"jeu_{weight}.ttf: {len(font.getBestCmap())} letters, {len(kernings[weight])} pairs")

    codes = sorted(code for code, by_weight in advances.items() if len(by_weight) == len(WEIGHTS))
    lines = [
        "// Written by game/scripts/fonts.py: do not edit.",
        "namespace engine",
        "",
        "// The letters the fonts have, then how wide each one is, in thousandths of the text size.",
        constant("GLYPHS", "u32", codes),
        *(constant(f"ADVANCES_{weight}", "i32", [advances[code][weight] for code in codes]) for weight in WEIGHTS),
        "",
        "// Pairs of letters to move closer or apart: left << 16 | right, then by how much.",
    ]
    for weight in WEIGHTS:
        lines.append(constant(f"PAIRS_{weight}", "u32", [pair for pair, _ in kernings[weight]]))
        lines.append(constant(f"KERNS_{weight}", "i32", [distance for _, distance in kernings[weight]]))
    rows = [f"[{', '.join(f'{value / 1000:.5f}' for value in row)}]" for row in heights]
    lines += [
        "",
        "// For each weight: how far letters go above and below the line, then the font's own ascent and descent.",
        constant("FONT_METRICS", "[f64; 4]", rows),
    ]
    TABLE.write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
