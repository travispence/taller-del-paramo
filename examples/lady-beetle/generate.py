"""Make editable ink plates from luma and color samples in the reference photo."""
import argparse
from math import sqrt
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

DIRECTORY = Path(__file__).resolve().parent
SIDE = 620
CROP_X, CROP_Y = 68, 94

# A coarse mask keeps the warm shell on its own ink plate even in dark markings.
SHELL = [
    (239, 382), (244, 334), (261, 290), (289, 258), (326, 230), (364, 221),
    (401, 227), (435, 247), (465, 279), (487, 323), (497, 366), (491, 418),
    (475, 460), (451, 476), (329, 479), (279, 474), (252, 451), (242, 419),
]
mask = Image.new("L", (SIDE, SIDE))
ImageDraw.Draw(mask).polygon([(x - CROP_X, y - CROP_Y) for x, y in SHELL], fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(2.0))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("reference", type=Path, help="Path to a cropped beetle photograph")
image = Image.open(parser.parse_args().reference).convert("RGB").resize((SIDE, SIDE), Image.Resampling.LANCZOS)
image = image.filter(ImageFilter.GaussianBlur(1.0))


def clamp(value):
    return max(0, min(1, value))


def ink_amounts(x, y):
    red, green, blue = (value / 255 for value in image.getpixel((x, y)))
    light = .2126 * red + .7152 * green + .0722 * blue
    shell = mask.getpixel((x, y)) / 255
    rust = clamp((red - green) * 2.7 + (red - blue) * .40 - .03) * shell
    leaf = clamp((.78 - light) * 1.02 + (green - red) * 1.49) * (1 - shell)
    shade = clamp((.57 - light) * 2.0) * (.42 + shell * .58)
    return leaf, rust, shade


def dots(plate, space, offset):
    row_gap = space * sqrt(3) / 2
    result = []
    for row in range(int(SIDE / row_gap) + 1):
        y = row * row_gap + offset[1]
        x = (row % 2) * space / 2 + offset[0]
        while x < SIDE and y < SIDE:
            coverage = ink_amounts(int(x), int(y))[plate]
            if coverage > .075:
                radius = space * .526 * sqrt(coverage)
                result.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{radius:.2f}"/>')
            x += space
    return "\n    ".join(result)


plates = [
    ("leaf-ink", "Leaf green ink", "#285a4c", 0, 7.6, (0, 0)),
    ("shell-ink", "Vermilion shell ink", "#bf592a", 1, 6.4, (1.7, .9)),
    ("shadow-ink", "Dark detail ink", "#232d25", 2, 5.9, (2.6, 1.9)),
]
parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 620" role="img" aria-labelledby="title description">',
    '  <title id="title">Lady beetle in three halftone inks</title>',
    '  <desc id="description">Variable-size green, vermilion and dark dots reconstruct the texture of a leaf and the markings on an orange lady beetle.</desc>',
    '  <g id="paper" aria-label="Warm paper"><rect width="620" height="620" fill="#f3e8ce"/></g>',
]
for layer, title, color, index, spacing, offset in plates:
    parts += [f'  <g id="{layer}" aria-label="{title}" fill="{color}">', f"    {dots(index, spacing, offset)}", "  </g>"]
parts.append("</svg>")
(DIRECTORY / "master.svg").write_text("\n".join(parts) + "\n", encoding="utf-8")
