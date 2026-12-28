"""Splits a transparent sheet into one file for each object.

    python3 tools/pictures/split_objects.py SHEET.png OUTPUT_FOLDER PREFIX [--min 3000]

Objects are numbered from left to right, row by row. Small bits (sparkles, splinters) near an object stay with it.
Needs numpy and pillow.
"""
import argparse
import os
from collections import deque

import numpy as np
from PIL import Image

VISIBLE = 40   # alpha above which a pixel counts
SHRINK = 8   # objects are looked for on a smaller picture
REACH = 3   # in small pixels: how far a bit can be from its object


def grow(mask):
    grown = mask.copy()
    grown[1:] |= mask[:-1]
    grown[:-1] |= mask[1:]
    grown[:, 1:] |= mask[:, :-1]
    grown[:, :-1] |= mask[:, 1:]
    return grown


def find_objects(mask):
    """Numbers the connected shapes: (labels, [(number, x0, y0, x1, y1)]) in small pixels, x1 and y1 excluded."""
    h, w = mask.shape
    labels = np.zeros((h, w), int)
    boxes = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or labels[y, x]:
                continue
            number = len(boxes) + 1
            queue = deque([(y, x)])
            labels[y, x] = number
            x0 = x1 = x
            y0 = y1 = y
            while queue:
                cy, cx = queue.popleft()
                x0, y0, x1, y1 = min(x0, cx), min(y0, cy), max(x1, cx), max(y1, cy)
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not labels[ny, nx]:
                        labels[ny, nx] = number
                        queue.append((ny, nx))
            boxes.append((number, x0, y0, x1 + 1, y1 + 1))
    return labels, boxes


def cut_objects(sheet, min_area):
    """The objects as (top, left, picture)."""
    pixels = np.asarray(sheet)
    full_h, full_w = pixels.shape[:2]
    h, w = full_h // SHRINK, full_w // SHRINK
    mask = pixels[: h * SHRINK, : w * SHRINK, 3].reshape(h, SHRINK, w, SHRINK).max(axis=(1, 3)) > VISIBLE
    for _ in range(REACH):
        mask = grow(mask)
    labels, boxes = find_objects(mask)
    for number, *box in boxes:
        own = np.kron(labels == number, np.ones((SHRINK, SHRINK), bool))
        own = np.pad(own, ((0, full_h - own.shape[0]), (0, full_w - own.shape[1])))
        alone = pixels.copy()
        alone[~own] = 0
        x0, y0, x1, y1 = (v * SHRINK for v in box)
        picture = Image.fromarray(alone).crop((x0, y0, x1, y1))
        drawn = picture.getbbox()
        if not drawn:
            continue
        picture = picture.crop(drawn)
        if (np.asarray(picture)[..., 3] > VISIBLE).sum() >= min_area:
            yield y0 + drawn[1], x0 + drawn[0], picture


def in_rows(objects, row_gap):
    """Sorts objects into rows: a new one starts when an object is clearly lower than the first of its row."""
    rows = []
    for item in sorted(objects, key=lambda o: o[0]):
        if not rows or item[0] > rows[-1][0][0] + row_gap:
            rows.append([])
        rows[-1].append(item)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("sheet")
    parser.add_argument("folder")
    parser.add_argument("prefix")
    parser.add_argument("--min", type=int, default=3000, help="smallest area, in pixels")
    args = parser.parse_args()

    sheet = Image.open(args.sheet).convert("RGBA")
    rows = in_rows(cut_objects(sheet, args.min), sheet.height * 0.12)
    os.makedirs(args.folder, exist_ok=True)
    pictures = [picture for row in rows for _, _, picture in sorted(row, key=lambda o: o[1])]
    for number, picture in enumerate(pictures, 1):
        path = os.path.join(args.folder, f"{args.prefix}_{number:02d}.png")
        picture.save(path)
        print(path, picture.size)


if __name__ == "__main__":
    main()
