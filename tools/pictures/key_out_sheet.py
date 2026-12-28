"""Cuts out a generated sheet painted on a plain green (or magenta) background, and lays it out again on an even grid.

    python3 tools/pictures/key_out_sheet.py INPUT.png OUTPUT.png --cols 6 --rows 4 --cell 256 [--bottom 20] [--center]
    python3 tools/pictures/key_out_sheet.py INPUT.png OUTPUT.png --whole

- Removes the background and its fringe around the drawings.
- Splits the picture into cols x rows equal parts and finds the drawing in each.
- Brings all drawings to one scale (that of the largest) and puts them in CELL x CELL cells: centred, feet BOTTOM pixels
  above the bottom (or centred in height too with --center, for objects).
- Also writes OUTPUT_cutout.png: the original picture without its background, not laid out again.

Needs numpy and pillow.
"""
import argparse

import numpy as np
from PIL import Image

VISIBLE = 40   # alpha above which a pixel counts as part of a drawing
SHRINK = 4   # the stray pieces are looked for on a smaller picture


def key_out(image, background="green"):
    pixels = np.asarray(image.convert("RGB")).astype(np.float32)
    r, g, b = pixels[..., 0], pixels[..., 1], pixels[..., 2]
    if background == "green":
        excess = g - np.maximum(r, b)
    else:
        excess = np.minimum(r, b) - g
    alpha = np.clip(1.0 - (excess - 40.0) / 80.0, 0.0, 1.0)   # above 120: background, under 40: opaque
    # take the background's tint off the edges
    if background == "green":
        limit = np.maximum(r, b)
        g = np.where(g > limit, limit + (g - limit) * 0.15, g)
    else:
        limit = g + 40
        r = np.where(r > limit, limit + (r - limit) * 0.5, r)
        b = np.where(b > limit, limit + (b - limit) * 0.5, b)
        r = np.where(alpha < 1, r, pixels[..., 0])
        b = np.where(alpha < 1, b, pixels[..., 2])
    return Image.fromarray(np.dstack([r, g, b, alpha * 255.0]).clip(0, 255).astype(np.uint8))


def find_shapes(mask):
    """Numbers the connected shapes of a mask: (labels, [(number, area, touches the edge)])."""
    h, w = mask.shape
    labels = np.zeros((h, w), int)
    shapes = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            number = len(shapes) + 1
            stack = [(y, x)]
            labels[y, x] = number
            area, on_edge = 0, False
            while stack:
                cy, cx = stack.pop()
                area += 1
                on_edge = on_edge or cy in (0, h - 1) or cx in (0, w - 1)
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                        labels[ny, nx] = number
                        stack.append((ny, nx))
            shapes.append((number, area, on_edge))
    return labels, shapes


def remove_neighbours(cell):
    """Removes the bits of a neighbouring drawing that reach into this cell."""
    visible = cell[..., 3] > VISIBLE
    full_h, full_w = visible.shape
    h, w = full_h // SHRINK, full_w // SHRINK
    if h < 3 or w < 3:
        return cell
    small = visible[: h * SHRINK, : w * SHRINK].reshape(h, SHRINK, w, SHRINK).max(axis=(1, 3))
    labels, shapes = find_shapes(small)
    if not shapes:
        return cell
    largest = max(area for _, area, _ in shapes)
    strays = [number for number, area, on_edge in shapes if on_edge and area < largest * 0.3]
    if not strays:
        return cell
    mask = np.kron(np.isin(labels, strays), np.ones((SHRINK, SHRINK), bool))
    mask = np.pad(mask, ((0, full_h - mask.shape[0]), (0, full_w - mask.shape[1])))
    cleaned = cell.copy()
    cleaned[mask] = 0
    return cleaned


def crop_to_drawing(cell):
    ys, xs = np.where(cell[..., 3] > VISIBLE)
    if len(xs) == 0:
        return None
    return Image.fromarray(cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1])


def cut_cells(sheet, cols, rows):
    pixels = np.asarray(sheet)
    cell_w, cell_h = sheet.width / cols, sheet.height / rows
    for row in range(rows):
        for col in range(cols):
            cell = pixels[int(row * cell_h):int((row + 1) * cell_h), int(col * cell_w):int((col + 1) * cell_w)]
            yield crop_to_drawing(remove_neighbours(cell))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--cols", type=int, default=1)
    parser.add_argument("--rows", type=int, default=1)
    parser.add_argument("--cell", type=int, default=256)
    parser.add_argument("--bottom", type=int, default=20)
    parser.add_argument("--center", action="store_true")
    parser.add_argument("--background", choices=["green", "magenta"], default="green")
    parser.add_argument("--whole", action="store_true", help="only remove the background, no grid")
    args = parser.parse_args()

    cutout = key_out(Image.open(args.input), args.background)
    if args.whole:
        cutout.save(args.output)
        print(f"{args.output}: {cutout.width}x{cutout.height}")
        return
    cutout.save(args.output.replace(".png", "_cutout.png"))

    drawings = list(cut_cells(cutout, args.cols, args.rows))
    largest_w = max(d.width for d in drawings if d)
    largest_h = max(d.height for d in drawings if d)
    room_w = args.cell * 0.96
    room_h = args.cell - (args.cell * 0.04 if args.center else args.bottom) - args.cell * 0.04
    scale = min(room_w / largest_w, room_h / largest_h)

    sheet = Image.new("RGBA", (args.cols * args.cell, args.rows * args.cell), (0, 0, 0, 0))
    for i, drawing in enumerate(drawings):
        if drawing is None:
            continue
        w, h = max(1, round(drawing.width * scale)), max(1, round(drawing.height * scale))
        x = i % args.cols * args.cell + (args.cell - w) // 2
        y = i // args.cols * args.cell + ((args.cell - h) // 2 if args.center else args.cell - args.bottom - h)
        sheet.alpha_composite(drawing.resize((w, h), Image.LANCZOS), (x, y))
    sheet.save(args.output)
    print(f"{args.output}: {sheet.width}x{sheet.height}, scale {scale:.3f}, largest drawing {round(largest_w * scale)}x{round(largest_h * scale)}")


if __name__ == "__main__":
    main()
