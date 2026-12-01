"""Rebuild the botanical study from landmarks in the oriented source photo."""
import math
import random
from pathlib import Path

randomizer = random.Random(32)
output = Path(__file__).resolve().parents[1] / "examples/chuquiraga/master.svg"

# Each cubic follows a visible stem from its base toward the photograph's tip or flower.
branches = [
    ((224, 544), (161, 486), (87, 375), (101, 191), 33, 27),
    ((202, 493), (138, 456), (89, 323), (138, 221), 23, 23),
    ((207, 534), (220, 422), (203, 286), (183, 226), 31, 35),
    ((215, 544), (244, 479), (273, 365), (302, 250), 33, 36),
    ((292, 540), (303, 476), (308, 411), (339, 335), 27, 34),
    ((309, 543), (327, 461), (406, 416), (403, 302), 34, 32),
    ((298, 545), (292, 508), (309, 475), (320, 439), 17, 22),
    ((323, 546), (333, 520), (392, 505), (409, 479), 16, 29),
    ((175, 526), (161, 485), (140, 434), (130, 375), 17, 20),
]

# Flower attachment, petal width, length, and angle in the same coordinate space.
flowers = [
    ("left-spike", 183, 233, 24, 127, -8),
    ("central-spike", 302, 259, 38, 146, 1),
    ("middle-spike", 337, 344, 27, 135, 20),
    ("right-spike", 402, 308, 42, 150, 15),
    ("low-center-spike", 317, 445, 22, 102, 5),
    ("low-right-spike", 407, 491, 21, 127, 17),
]

leaf_colors = ["#425039", "#586649", "#707d58", "#8c9873", "#a6aa85", "#b7b593"]
bract_colors = ["#98421e", "#b65322", "#c26628", "#df7c2b", "#ea972f", "#f0ae47", "#c75822"]


def point(curve, t):
    factors = [(1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3]
    return tuple(sum(weight * p[k] for weight, p in zip(factors, curve)) for k in range(2))


def leaf(x, y, dx, dy, bulge, color, vein):
    d = (
        f"M{x:.1f} {y:.1f} Q{x+dx*.31-dy*bulge:.1f} {y+dy*.31+dx*bulge:.1f} "
        f"{x+dx:.1f} {y+dy:.1f} Q{x+dx*.56+dy*bulge*.5:.1f} "
        f"{y+dy*.56-dx*bulge*.5:.1f} {x:.1f} {y:.1f}Z"
    )
    result = f'<path fill="{color}" d="{d}"/>'
    if vein:
        result += f'<path d="M{x+dx*.19:.1f} {y+dy*.19:.1f}l{dx*.63:.1f} {dy*.63:.1f}" fill="none" stroke="#e1d5a7" stroke-width=".46" opacity=".55"/>'
    return result


def draw_leaves(curve, count, max_width):
    rows = []
    for index in range(count):
        t = .13 + .87 * (index + 1) / count
        x, y = point(curve, t)
        for side in (-1, 1):
            length = max_width * (.4 + .6*math.sin(t*math.pi*.89)) * randomizer.uniform(.46, 1)
            spread = randomizer.uniform(.50, 1)
            rise = length * randomizer.uniform(.18, .85)
            color = randomizer.choice(leaf_colors)
            rows.append(leaf(x + randomizer.uniform(-4, 4), y + randomizer.uniform(-2, 4),
                             side*length*spread, -rise, .23, color, index % 2 == 0))
        if index % 2 == 0:
            drift = randomizer.uniform(-10, 10)
            rows.append(leaf(x, y+4, drift, -randomizer.uniform(13, 25), .24,
                             randomizer.choice(leaf_colors[1:]), True))
    return rows


def draw_head(width, length):
    rows = [
        f'<path fill="url(#flower-body)" d="M-3 0 C{-width*.5} -11 {-width*.65} {-length*.54} {-width*.2} {-length*.91} Q0 {-length*.99} {width*.19} {-length*.91} C{width*.6} {-length*.63} {width*.43} -22 0 1Z"/>'
    ]
    for row in range(4):
        for index in range(8):
            lane = (index-3.5) / 3.8
            root_x = lane * width * (.17 + row*.075)
            root_y = -length * (row*.132 + randomizer.uniform(.08, .19))
            tip_x = lane*width*.50 + randomizer.uniform(-2.5, 2.5)
            tip_y = max(-length * randomizer.uniform(.88, 1.03),
                        root_y - length * randomizer.uniform(.25, .57))
            tip_y /= 1 + abs(lane)*.16
            curve = randomizer.uniform(2.0, 5.7)
            color = randomizer.choice(bract_colors[:5] if row < 2 else bract_colors[1:])
            rows.append(
                f'<path fill="{color}" stroke="#7c3b21" stroke-opacity=".37" stroke-width=".48" d="M{root_x:.1f} {root_y:.1f} Q{tip_x-curve:.1f} {(root_y+tip_y)*.53:.1f} {tip_x:.1f} {tip_y:.1f} Q{tip_x+curve:.1f} {(root_y+tip_y)*.59:.1f} {root_x:.1f} {root_y:.1f}Z"/>'
            )
            if index % 2 == 0:
                rows.append(
                    f'<path d="M{root_x:.1f} {root_y-4:.1f} Q{tip_x-1:.1f} {(root_y+tip_y)*.51:.1f} {tip_x:.1f} {tip_y+3:.1f}" fill="none" stroke="#ffc967" stroke-width=".64" opacity=".60"/>'
                )
    for side in (-1, 1):
        for n in range(6):
            rows.append(leaf(side*n*.6, -n*3, side*(8+n*1.7), -14-n*1.5,
                             .21, leaf_colors[n % 5], n % 2 == 0))
    return rows


def draw_filaments(width, length):
    rows = []
    for index in range(12):
        lane = (index-5.5)/5.5
        x = width*.48*lane
        y = -length*(.86-.11*abs(lane))
        dx = x + randomizer.uniform(-6, 6)
        dy = y - randomizer.uniform(7, 25)
        color = randomizer.choice(("#a44325", "#c76c26", "#db8e2a", "#e9a53e"))
        rows.append(f'<path d="M{x:.1f} {y:.1f} Q{(x+dx)*.45:.1f} {(y+dy)*.48:.1f} {dx:.1f} {dy:.1f}" stroke="{color}" stroke-width="{randomizer.uniform(.64, 1.36):.2f}"/>')
    return rows


def group(name, label, contents, attributes=""):
    body = "\n    ".join(contents)
    return f'  <g id="{name}" aria-label="{label}"{attributes}>\n    {body}\n  </g>'


stems = []
foliage = []
for number, branch in enumerate(branches, 1):
    *curve, count, width = branch
    coordinates = " ".join(f"{x} {y}" for x, y in curve[1:])
    stems.append(f'<path d="M{curve[0][0]} {curve[0][1]} C{coordinates}" stroke="url(#stem-color)" stroke-width="{3.5 if width > 28 else 2.4}"/>')
    foliage.append(group(f"branch-{number}", f"Branch {number}", draw_leaves(curve, count, width)).strip())

heads = []
filaments = []
for name, x, y, width, length, angle in flowers:
    label = name.capitalize().replace("-", " ")
    transform = f' transform="translate({x} {y}) rotate({angle})"'
    heads.append(group(name, label, draw_head(width, length), transform).strip())
    filaments.append(group(f"{name}-filaments", f"{label} filaments", draw_filaments(width, length), transform).strip())

parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="30 40 520 520" role="img" aria-labelledby="title description">',
    '  <title id="title">Chuquiraga botanical study</title>',
    '  <desc id="description">Six orange flower spikes on green needle-leaved stems, drawn from a Trail Running Ecuador photograph of Chuquiraga jussieui.</desc>',
    '  <defs>',
    '    <linearGradient id="flower-body" x2=".1" y2="1"><stop stop-color="#eaa23c"/><stop offset=".61" stop-color="#b75822"/><stop offset="1" stop-color="#51432a"/></linearGradient>',
    '    <linearGradient id="stem-color"><stop stop-color="#3c4935"/><stop offset="1" stop-color="#8d9261"/></linearGradient>',
    '  </defs>',
    group("stems", "Stems", stems, ' fill="none" stroke-linecap="round"'),
    group("foliage", "Foliage", foliage),
    group("filaments", "Filaments", filaments, ' fill="none" stroke-linecap="round"'),
    group("flower-heads", "Flower heads", heads),
    "</svg>",
]
output.write_text("\n".join(parts) + "\n", encoding="utf-8")
