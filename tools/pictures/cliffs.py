"""Cuts out the generated cliffs (on a green background) and brings them to the game's size.

    python3 tools/pictures/cliffs.py [world …]
    node game/scripts/pictures.mjs

Reads art/objets/falaises/<world>.jpeg, writes game/assets/decors/plateformes/<world>_falaise.webp.
The rock is 1080 wide and the top you walk on is 60 from the top of the picture: the game's terrain code relies on both.
Needs numpy, pillow and scipy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
WIDTH, WALK_LINE, MARGIN = 1080, 60, 90
HEIGHT = WALK_LINE + 1300   # 890 in the game: lower than the screen, even for the highest cliff
GAME_WIDTH = 740
WORLDS = ("ciel", "volcans", "sous_terre", "glace", "chateau", "ville")
WALK_DEPTH = .02   # where you walk: how far under the top of the rock, as a share of its width


def key_out(image):
    pixels = np.asarray(image.convert("RGB")).astype(float)
    r, g, b = pixels[..., 0], pixels[..., 1], pixels[..., 2]
    green = np.clip((g - np.maximum(r, b)) / 255, 0, 1)
    alpha = np.clip((1 - green - .12) / .8, 0, 1)
    labels, count = ndimage.label(alpha > .5)
    rock = labels == 1 + np.argmax(ndimage.sum(alpha > .5, labels, range(1, count + 1)))   # without the dust around it
    rock = ndimage.binary_fill_holes(rock)
    inside = ndimage.binary_erosion(rock, iterations=4, border_value=1)
    alpha = np.where(inside, 1, alpha * ndimage.binary_dilation(rock, iterations=2))
    colors = (pixels - (1 - alpha[..., None]) * np.array([0, 255, 0])) / np.maximum(alpha, .02)[..., None]
    colors[..., 1] = np.minimum(colors[..., 1], np.maximum(colors[..., 0], colors[..., 2]))   # no green reflection
    return np.dstack([np.clip(colors, 0, 255), alpha * 255]).astype("uint8")


def find_rock(pixels):
    """The left and right sides of the rock, and the line you walk on."""
    solid = pixels[..., 3] > 128
    top = np.where(solid)[0].min()
    sides = np.array([(row.argmax(), len(row) - row[::-1].argmax()) for row in solid[top:] if row.any()])
    left, right = np.percentile(sides[:, 0], 25), np.percentile(sides[:, 1], 75)
    width = right - left
    middle = solid[:, int(left + width * .1):int(right - width * .1)]
    return left, right, np.median([column.argmax() for column in middle.T]) + WALK_DEPTH * width


def make_cliff(world):
    pixels = key_out(Image.open(ROOT / f"art/objets/falaises/{world}.jpeg"))
    left, right, walk_line = find_rock(pixels)
    scale = WIDTH / (right - left)
    bottom = min(HEIGHT, int(WALK_LINE + (pixels.shape[0] - walk_line) * scale) - 2)
    size = (WIDTH + 2 * MARGIN, HEIGHT)
    # from the wanted frame back to the original picture
    transform = (1 / scale, 0, left - MARGIN / scale, 0, 1 / scale, walk_line - WALK_LINE / scale)
    cliff = Image.fromarray(pixels, "RGBA").convert("RGBa").transform(size, Image.AFFINE, transform, Image.BICUBIC)
    cliff = cliff.convert("RGBA").crop((0, 0, size[0], bottom))
    cliff.save(ROOT / f"game/assets/decors/plateformes/{world}_falaise.webp", quality=90, method=6)
    print(world, cliff.size, f"scale {scale:.2f}, goes down {(bottom - WALK_LINE) * GAME_WIDTH / WIDTH:.0f} in the game")


for name in sys.argv[1:] or WORLDS:
    make_cliff(name)
