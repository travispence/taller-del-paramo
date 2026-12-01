#!/usr/bin/env python3
"""Sample a plant's colours from reference photos, as the 3-D L-system plants do.

Each --part keeps the pixels inside a hue, saturation and value window and
prints their median colour as hex. Hue is in degrees (a window may wrap, such
as 345:15 for reds); saturation and value run from 0 to 1. Use --crop to keep
only the subject, so that sky or fog does not join a pale part.

  python3 scripts/sample-plant-colours.py photo.webp other.webp \\
      --part head=18:35:.6:1:.6:1 --part leaf=80:160:.25:.8:.2:.55 \\
      --crop .1,.5,.9,.95

Requires Pillow.
"""
import argparse
import colorsys
import statistics

from PIL import Image


def window(text):
    name, values = text.split("=", 1)
    numbers = [float(v) for v in values.split(":")]
    if len(numbers) != 6:
        raise argparse.ArgumentTypeError("A part is name=hue_low:hue_high:sat_low:sat_high:value_low:value_high")
    return name, numbers


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("images", nargs="+", help="Reference photos (any format Pillow reads)")
    parser.add_argument("--part", action="append", type=window, required=True, help="name=h0:h1:s0:s1:v0:v1")
    parser.add_argument("--crop", help="left,top,right,bottom as fractions of each image")
    args = parser.parse_args()

    pixels = []
    for path in args.images:
        image = Image.open(path).convert("RGB")
        if args.crop:
            left, top, right, bottom = (float(v) for v in args.crop.split(","))
            w, h = image.size
            image = image.crop((round(left * w), round(top * h), round(right * w), round(bottom * h)))
        image.thumbnail((400, 400))
        pixels.extend(image.getdata())

    for name, (h0, h1, s0, s1, v0, v1) in args.part:
        kept = []
        for r, g, b in pixels:
            h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            h *= 360
            in_hue = h0 <= h <= h1 if h0 <= h1 else (h >= h0 or h <= h1)
            if in_hue and s0 <= s <= s1 and v0 <= v <= v1:
                kept.append((r, g, b))
        if not kept:
            print(f"{name}: no pixels in this window")
            continue
        median = tuple(int(statistics.median(p[k] for p in kept)) for k in range(3))
        print(f"{name}: #{median[0]:02x}{median[1]:02x}{median[2]:02x}  ({len(kept)} pixels)")


if __name__ == "__main__":
    main()
