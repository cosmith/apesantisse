"""Lays the pictures of render.py out on the game's sheet: 24 frames of 104 x 104, from left to right."""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
FRAMES, SIZE = 24, 104

sheet = Image.new("RGBA", (FRAMES * SIZE, SIZE))
for i in range(FRAMES):
    # premultiplied while shrinking, so that the edges stay clean
    picture = Image.open(HERE / f"images/{i:02d}.png").convert("RGBa").resize((SIZE, SIZE), Image.LANCZOS)
    sheet.paste(picture.convert("RGBA"), (i * SIZE, 0))
sheet.save(HERE.parents[1] / "game/assets/objets/helice.webp", quality=92, method=6)
