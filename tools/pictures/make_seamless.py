"""Makes the left and right edges of a picture meet, for the backdrops that repeat.

    python3 tools/pictures/make_seamless.py INPUT.png OUTPUT.png [--band 0.15]

The last columns (BAND x width) are blended into the first ones, then removed: the picture gets narrower, but its right edge
carries on exactly into its left edge. Transparency is kept. Needs numpy and pillow.
"""
import argparse

import numpy as np
from PIL import Image


def make_seamless(pixels, band):
    """`pixels`: RGBA from 0 to 1; `band`: in columns."""
    width = pixels.shape[1] - band
    alpha = pixels[..., 3:]
    layers = np.concatenate([pixels[..., :3] * alpha, alpha], axis=2)   # premultiplied, so that transparency blends well
    t = (np.arange(band) / band)[None, :, None]
    t = t * t * (3 - 2 * t)
    result = layers[:, :width].copy()
    result[:, :band] = layers[:, :band] * t + layers[:, width:] * (1 - t)
    alpha = result[..., 3:]
    result[..., :3] = np.where(alpha > 1e-4, result[..., :3] / np.maximum(alpha, 1e-4), 0)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("input")
    parser.add_argument("output")
    parser.add_argument("--band", type=float, default=0.15)
    args = parser.parse_args()

    pixels = np.asarray(Image.open(args.input).convert("RGBA")).astype(np.float32) / 255.0
    result = make_seamless(pixels, int(pixels.shape[1] * args.band))
    Image.fromarray((result.clip(0, 1) * 255).astype(np.uint8)).save(args.output)
    print(f"{args.output}: {result.shape[1]}x{result.shape[0]}")


if __name__ == "__main__":
    main()
