"""Phyllotactic flower heads, an acropetal raceme, and L-system lichens for the plant library."""

from functools import partial
from math import cos, pi, radians, sin, sqrt
from random import Random

from plant_geometry import ANCHOR, blade, curve, stem, xy
from plant_lsystem import derive, interpret

GOLDEN_ANGLE = 137.508


def lobed_leaf(root, control, tip, width, lobes, color, rng):
    """A runcinate leaf: the margin rises to a tooth, then drops back toward the base."""
    sides = [[], []]
    samples = lobes * 4
    for i in range(samples + 1):
        t = i / samples
        x, y = curve(root, control, tip, t)
        ahead = curve(root, control, tip, min(1, t + .02))
        behind = curve(root, control, tip, max(0, t - .02))
        dx, dy = ahead[0] - behind[0], ahead[1] - behind[1]
        length = (dx * dx + dy * dy) ** .5 or 1
        nx, ny = -dy / length, dx / length
        tooth = 1 + .55 * ((t * lobes) % 1) ** 2 if t < .82 else 1
        half = width * sin(pi * t) ** .72 * (1 - .25 * t) * tooth
        for points, sign in zip(sides, (1, -1)):
            points.append((x + nx * half * sign, y + ny * half * sign))
    outline = " ".join(xy(point) for point in sides[0] + sides[1][::-1])
    midrib = stem(root, control, curve(root, control, tip, .9), "#b6c08a", .7)
    return f'<polygon points="{outline}" fill="{color}"/>' + midrib


def spiral_rosette(rng, count, reach, colors, lift=0, center=ANCHOR, lobes=5):
    """Place leaves at successive golden angles, then project them into a three-quarter view."""
    leaves = []
    turn = rng.uniform(0, 360)
    for index in range(count):
        phi = radians(turn + index * GOLDEN_ANGLE)
        depth = sin(phi)
        length = reach * (1 - .38 * index / count) * rng.uniform(.86, 1.1)
        root = (center[0] + 3 * cos(phi), center[1] - 1)
        tip = (center[0] + length * cos(phi), center[1] - lift - length * .2 + depth * length * .26)
        control = (center[0] + length * .45 * cos(phi), center[1] - lift - length * .42 + depth * 6)
        shade = colors[min(len(colors) - 1, int((depth + 1) / 2 * len(colors)))]
        leaves.append((depth, lobed_leaf(root, control, tip, length * .13, lobes, shade, rng)))
    return [mark for _, mark in sorted(leaves)]


# Hypochaeris -----------------------------------------------------------------------------------

LIGULE_TONES = ("#e09a0c", "#eab015", "#f2c21e", "#f6d030", "#f9da4c")

HYPOCHAERIS_MOTION = """  <style>
    @keyframes hypochaeris-open {
      from { transform: scale(.55, .08); opacity: 0; }
      30% { opacity: 1; }
      to { transform: scale(1); opacity: 1; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .hypochaeris-ligule {
        transform-origin: 0 0;
        animation: hypochaeris-open .9s cubic-bezier(.24,.72,.35,1) var(--start) both;
      }
    }
  </style>"""


def ligule(length, width):
    """A strap-shaped floret pointing up from its base, with the five small teeth at its tip."""
    w, tip = width, -length
    teeth = " ".join(f"{(k - 2) * w * .4:.2f} {tip - (1.4 if k % 2 == 0 else 0):.2f}" for k in range(5))
    return (f'M{-w * .55:.2f} 0Q{-w * 1.05:.2f} {tip * .55:.2f} {-w:.2f} {tip:.2f}L{teeth}L{w:.2f} {tip:.2f}'
            f'Q{w * 1.05:.2f} {tip * .55:.2f} {w * .55:.2f} 0Z')


def capitulum(center, radius, squash, rng, florets=None, animated=False, delay=0.0):
    """Vogel's model: floret n sits at angle n × 137.5° and radius c√n. Outer ligules are longest.

    The head is drawn outermost floret first, so the inner florets overlap like a real head.
    """
    count = florets or max(40, round(2.7 * radius ** 1.08))
    disc = radius * .42
    marks = [f'<ellipse cx="{center[0]:.1f}" cy="{center[1]:.1f}" rx="{disc * 1.05:.1f}" ry="{disc * 1.05 * squash:.1f}" fill="#9c9a3a"/>']
    for n in range(count - 1, -1, -1):
        theta = n * GOLDEN_ANGLE
        r = disc * sqrt(n / count)
        x = center[0] + r * cos(radians(theta))
        y = center[1] + r * sin(radians(theta)) * squash
        reach = radius * (.40 + .60 * (r / disc) ** 1.25)
        width = (.45 + .75 * r / disc) * radius / 23
        tone = LIGULE_TONES[min(4, int(r / disc * 4.6 + rng.uniform(-.6, .6)))]
        shape = (f'<path d="{ligule(max(2, reach - r), width)}" fill="{tone}" '
                 f'stroke="#c4850e" stroke-width=".3" stroke-linejoin="round"/>')
        if animated:
            start = delay + .15 + 1.35 * (1 - n / count) + rng.uniform(0, .08)
            shape = f'<g class="hypochaeris-ligule" style="--start:{start:.2f}s">{shape}</g>'
        marks.append(f'<g transform="translate({x:.1f} {y:.1f}) scale(1 {squash:.2f}) rotate({theta + 90:.1f})">{shape}</g>')
    for n in range(7):
        a = radians(n * GOLDEN_ANGLE)
        marks.append(f'<circle cx="{center[0] + disc * .14 * cos(a):.1f}" cy="{center[1] + disc * .14 * sin(a) * squash:.1f}" '
                     f'r="{radius * .028:.2f}" fill="#c47a0c"/>')
    return marks


def involucre(center, radius, squash, rng):
    bracts = []
    for k in range(9):
        a = radians(18 + k * 18 + rng.uniform(-6, 6))
        root = (center[0] + radius * .22 * cos(a), center[1] + radius * .1 * squash)
        tip = (center[0] + radius * .52 * cos(a), center[1] + radius * .5 * squash * sin(a) + radius * .1)
        bracts.append(blade(root, tip, 0, radius * .05, rng.choice(("#4f6d36", "#5f7d40", "#71894a"))))
    return bracts


def hypochaeris(seed, heads, rosette_reach, animated=False):
    """A basal rosette of runcinate leaves with one or more phyllotactic heads on leafless scapes."""
    rng = Random(seed)
    leaf_tones = ("#3f5a32", "#4d6a39", "#5c7a41", "#6f8b4b", "#85995a")
    rosette = spiral_rosette(rng, 17, rosette_reach, leaf_tones)
    scapes, bracts, florets = [], [], []
    for index, (x, y, radius, squash) in enumerate(sorted(heads, key=lambda head: head[1])):
        base = (ANCHOR[0] + (x - ANCHOR[0]) * .15, ANCHOR[1] - 4)
        control = (base[0] + (x - base[0]) * .25 + rng.uniform(-8, 8), (base[1] + y) / 2)
        scapes.append(stem(base, control, (x, y + radius * .12), "#6c8746", 2.6 * radius / 40 + 1))
        scapes.append(stem(base, control, (x, y + radius * .12), "#a3b072", .7))
        head = involucre((x, y), radius, squash, rng) + capitulum((x, y), radius, squash, rng,
                                                                  animated=animated, delay=index * .35)
        bracts.append(f'<g aria-label="Head {index + 1}">{"".join(head)}</g>')
    return [("Rosette", rosette), ("Scapes", scapes), ("Flower heads", bracts)]


def hypochaeris_cushion(seed, heads):
    """Sessile heads scattered over a low mound of overlapping rosettes."""
    rng = Random(seed)
    tones = ("#41593a", "#4e6a3f", "#5d7944", "#70894e", "#86985c")
    mound = []
    for k in range(16):
        x = rng.uniform(62, 258)
        y = 284 - 34 * (1 - ((x - 160) / 104) ** 2) + rng.uniform(-6, 10)
        mound.append((y, spiral_rosette(Random(seed * 31 + k), 11, rng.uniform(22, 34), tones, center=(x, y), lobes=3)))
    leaves = [mark for _, group in sorted(mound) for mark in group]
    flowers = []
    for x, y, radius in sorted(heads, key=lambda head: head[1]):
        flowers.extend(involucre((x, y), radius, .62, rng) + capitulum((x, y), radius, .62, rng))
    ground = '<path d="M50 283Q70 240 160 236 250 240 270 283Z" fill="#3b4f34"/>'
    return [("Mound", [ground]), ("Rosettes", leaves), ("Flower heads", flowers)]


# Pedicularis incurva ---------------------------------------------------------------------------

PEDICULARIS_MOTION = """  <style>
    @keyframes pedicularis-open {
      from { transform: rotate(38deg) scale(.1); opacity: 0; }
      30% { opacity: 1; }
      to { transform: rotate(0) scale(1); opacity: 1; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pedicularis-flower {
        transform-origin: 0 0;
        animation: pedicularis-open .75s cubic-bezier(.24,.72,.35,1) var(--start) both;
      }
    }
  </style>"""


def pedicularis_flower(size, stage, rng):
    """A curved pink tube whose hooded upper lip bends down into a dark beak, in local coordinates."""
    if stage == "bud":
        return (f'<path d="M0 0Q2-6 1-11" fill="none" stroke="#9a2c66" stroke-width="{3.2 * size:.2f}" stroke-linecap="round"/>'
                f'<ellipse cx="1" cy="-11" rx="{2.1 * size:.2f}" ry="{3 * size:.2f}" fill="#b8508a"/>')
    if stage == "spent":
        return f'<path d="M0 0C4-4 7-9 6-14Q4-16 3-12" fill="none" stroke="#6e3a50" stroke-width="{2.4 * size:.2f}" stroke-linecap="round"/>'
    pink = rng.choice(("#e47fb6", "#ea8fc2", "#de72ad"))
    # Filled hood: the upper lip arches outward and hooks down into a dark, pointed beak.
    return (
        f'<g transform="scale({size:.2f})">'
        '<path d="M-1.5 0C3-4 7-10 9.5-17L13.5-16C11-8 6-2 1.5 1Z" fill="#c9589a"/>'
        '<path d="M8-14Q4-9 6-6Q10-7 12-11Z" fill="#d36aa6"/>'
        f'<path d="M9-16C11-26 25-29 29-20C31-15 28-10 25-8.5L23.6-10.5C25.5-13 25.5-17 23-19.5C19.5-22.5 15-21 13.5-15Z" fill="{pink}"/>'
        '<path d="M11-19C14-25 21-26 25-22" fill="none" stroke="#f9d2e7" stroke-width="1.2" stroke-linecap="round"/>'
        '<path d="M25-8.5Q22.5-5.5 23.6-1.5L24.6-1.8Q24.4-5 26.4-7.6Z" fill="#4b1631"/>'
        '</g>'
    )


def pinnatifid_leaf(root, control, tip, pairs, size, palette, rng):
    """A divided basal leaf: narrow, finely toothed lobes alternate along a curved rachis."""
    marks = [stem(root, control, tip, palette[1], 2.2 * size)]
    for k in range(pairs):
        t = .12 + .86 * k / pairs
        x, y = curve(root, control, tip, t)
        ahead = curve(root, control, tip, min(1, t + .03))
        heading = (ahead[0] - x, ahead[1] - y)
        for side in (-1, 1):
            spread = radians(side * rng.uniform(55, 75))
            dx = heading[0] * cos(spread) - heading[1] * sin(spread)
            dy = heading[0] * sin(spread) + heading[1] * cos(spread)
            norm = (dx * dx + dy * dy) ** .5 or 1
            length = size * 15 * sin(pi * (.2 + .8 * (1 - t))) * rng.uniform(.8, 1.15)
            end = (x + dx / norm * length, y + dy / norm * length)
            marks.append(blade((x, y), end, side * .8, length * .17, rng.choice(palette[1:])))
            for tooth in (.45, .75):
                at = (x + (end[0] - x) * tooth, y + (end[1] - y) * tooth)
                marks.append(stem(at, at, (at[0] + dy / norm * side * 2.5 * size - dx / norm, at[1] - dx / norm * side * 2.5 * size - dy / norm),
                                  palette[2], .6))
    return marks


def pedicularis(seed, spikes, animated=False):
    """Flowers spiral up each spike at the golden angle and open acropetally, from the base upward."""
    rng = Random(seed)
    leaf_palette = ("#2f1828", "#4a2340", "#5c2e50", "#703b61", "#874f74")
    rosette, back, front, spikes_drawn = [], [], [], []
    turn = rng.uniform(0, 360)
    for index in range(13):
        phi = radians(turn + index * GOLDEN_ANGLE)
        depth = sin(phi)
        reach = rng.uniform(62, 92) * (1 - .3 * index / 13)
        root = (ANCHOR[0] + 3 * cos(phi), ANCHOR[1])
        tip = (ANCHOR[0] + reach * cos(phi), ANCHOR[1] - reach * (.62 - .25 * depth) + 8)
        control = (ANCHOR[0] + reach * .55 * cos(phi), ANCHOR[1] - reach * .78)
        rosette.append((depth, pinnatifid_leaf(root, control, tip, 9, 1 - .2 * index / 13, leaf_palette, rng)))
    rosette = [mark for _, marks in sorted(rosette, key=lambda item: item[0]) for mark in marks]

    for spike_index, (offset, height, lean, spent, front_edge) in enumerate(spikes):
        base = (ANCHOR[0] + offset, ANCHOR[1] - 4)
        tip = (base[0] + lean, base[1] - height)
        control = (base[0] + lean * .2, base[1] - height * .5)
        # The rachis tapers from base to tip; fine hairs give it the bristly look in the photos.
        sides = [[], []]
        for i in range(13):
            t = i / 12
            x, y = curve(base, control, tip, t)
            half = 4.6 - 2.8 * t
            sides[0].append((x - half, y))
            sides[1].append((x + half, y))
        spikes_drawn.append(f'<polygon points="{" ".join(xy(p) for p in sides[0] + sides[1][::-1])}" fill="#7a1d4c"/>')
        spikes_drawn.append(stem((base[0] - 1.2, base[1]), (control[0] - 1.2, control[1]), tip, "#a8416f", 1.1))
        nodes = round(height / 6.2)
        phase = rng.uniform(0, 360)
        for i in range(nodes):
            t = .2 + .8 * i / (nodes - 1)
            x, y = curve(base, control, tip, t)
            phi = radians(phase + i * GOLDEN_ANGLE)
            facing, depth = cos(phi), sin(phi)
            radius = 4.2 - 2.4 * t
            at = (x + radius * facing, y)
            side = 1 if facing >= 0 else -1
            if animated:
                stage = "open" if t <= front_edge else "bud"
            else:
                stage = "spent" if t < spent else "open" if t <= front_edge else "bud"
            size = (1.05 - .45 * t) * rng.uniform(.9, 1.08) * (.62 if stage == "bud" else 1)
            squeeze = .35 + .65 * abs(facing)
            flower = pedicularis_flower(size, stage, rng)
            if animated and stage == "open":
                opens = .35 + spike_index * .4 + 3.1 * (t - .2) / .8 + rng.uniform(0, .07)
                flower = f'<g class="pedicularis-flower" style="--start:{opens:.2f}s">{flower}</g>'
            mark = f'<g transform="translate({xy(at)}) rotate({rng.uniform(-14, 8) - 10 * t:.1f}) scale({side * squeeze:.2f} 1)">{flower}</g>'
            bract_tip = (at[0] + side * rng.uniform(5, 9) * (1 - .4 * t), at[1] - rng.uniform(6, 11))
            hairs = blade(at, bract_tip, side * .6, 1.3, rng.choice(("#5d1638", "#741f48", "#8b2b58")))
            (front if depth > 0 else back).append((depth, hairs + mark))
    return [
        ("Divided basal leaves", rosette),
        ("Rear flowers", [mark for _, mark in sorted(back)]),
        ("Flower spikes", spikes_drawn),
        ("Front flowers", [mark for _, mark in sorted(front)]),
    ]


# Cladonia lichens ------------------------------------------------------------------------------

def squamules(rng, count, palette, band=(262, 286), span=(46, 274)):
    """Small lobed basal scales, packed along the ground line."""
    scales = []
    for _ in range(count):
        cx, cy = rng.uniform(*span), rng.uniform(*band)
        size = rng.uniform(4, 9)
        lobes = rng.randint(3, 5)
        rim = []
        for k in range(lobes * 2):
            a = pi + k * pi / (lobes * 2 - 1)
            r = size * (1 if k % 2 else .62)
            rim.append((cx + r * cos(a) * 1.25, cy + r * sin(a) * .7))
        rim.append((cx + size * .9, cy + 2))
        rim.append((cx - size * .9, cy + 2))
        scales.append((cy, f'<polygon points="{" ".join(xy(p) for p in rim)}" fill="{rng.choice(palette)}" '
                           f'stroke="#e6e8d8" stroke-width=".5" stroke-opacity=".7"/>'))
    return [mark for _, mark in sorted(scales)]


def tube(segments, dark, light, rim=1.6):
    """Paint every outline first, then every fill, so the joints merge into one stalk.

    Segments that share a colour and width become subpaths of one path, which keeps dense
    L-system output small.
    """
    def strokes(colour_of, extra):
        buckets = {}
        for s in segments:
            key = (colour_of(s), round(s.width + extra, 1))
            buckets.setdefault(key, []).append(f"M{xy(s.start)}L{xy(s.end)}")
        return [f'<path d="{"".join(parts)}" stroke="{colour}" stroke-width="{width}"/>'
                for (colour, width), parts in buckets.items()]
    outline = strokes(lambda s: dark, rim)
    fill = strokes(lambda s: light[min(len(light) - 1, s.depth)], 0)
    return f'<g fill="none" stroke-linecap="round">{"".join(outline + fill)}</g>'


def reindeer_rules(depth_limit):
    def apex(length, width, depth, rng):
        grown = [("F", length * .5, width), ("+", rng.uniform(-6, 6)), ("F", length * .5, width * .92)]
        if depth >= depth_limit or width < .9:
            return grown + [("K", width)]
        roll = rng.random()
        angles = [rng.uniform(18, 34), rng.uniform(16, 32)]
        child = lambda turn: [("[",), turn, ("A", length * rng.uniform(.66, .8), width * .74, depth + 1), ("]",)]
        if roll < .62:      # dichotomy
            return grown + child(("+", angles[0])) + child(("-", angles[1]))
        if roll < .9:       # trichotomy, common in the reindeer lichens
            return grown + child(("+", angles[0])) + child(("-", angles[1])) + child(("+", rng.uniform(-6, 6)))
        return grown + [("+", rng.uniform(-12, 12)), ("A", length * .86, width * .88, depth + 1)]
    return {"A": apex}


def cladonia_reindeer(seed, count, width):
    """Each tuft derives from A(length, width, depth). Branch tips bend one way, as in the field.

    Tufts nearer the back are drawn first and slightly darker, so the cushion reads as a mass.
    """
    rng = Random(seed)
    lean = rng.choice((-1, 1)) * rng.uniform(35, 70)
    stalks, tips = [], []
    tufts = []
    for _ in range(count):
        x = 160 + rng.uniform(-1, 1) * width
        envelope = 1 - ((x - 160) / (width * 1.15)) ** 2
        tufts.append((rng.uniform(0, 1), x, (38 + 66 * envelope) * rng.uniform(.8, 1.1)))
    for back, x, height in sorted(tufts, reverse=True):
        word = derive([("A", height * .28, 1.6 + height * .022, 0)], reindeer_rules(5), 6, rng)
        segments, apices = interpret(word, (x, 284 - back * 8), (x - 160) * .12 + rng.uniform(-10, 10), toward=lean, bend=.005)
        light = ("#a3a791", "#b5b9a2", "#c6c9b3", "#d4d6c3", "#dfe0d0", "#e8e8dc")
        dim = round(back * 2)
        stalks.append(tube(segments, "#767a67", light[:len(light) - dim] if dim else light, rim=1.1))
        for apex in apices:
            if rng.random() < .3:
                tips.append(f'<circle cx="{apex.point[0]:.1f}" cy="{apex.point[1]:.1f}" r="{max(.55, apex.params[1] * .5):.2f}" fill="#9d8a69"/>')
    base = squamules(rng, 26, ("#8f9a7a", "#a1aa89", "#b3b99c"))
    return [("Basal scales", base), ("Branching podetia", stalks), ("Brown tips", tips)]


def apothecium(center, size, rng):
    """A lumpy red fruiting body built from overlapping lobes."""
    lobes = []
    for _ in range(rng.randint(4, 7)):
        a = rng.uniform(0, 2 * pi)
        r = size * rng.uniform(0, .55)
        lobes.append((center[0] + r * cos(a), center[1] + r * sin(a) * .6 - size * .2, size * rng.uniform(.45, .7)))
    shadow = "".join(f'<circle cx="{x:.1f}" cy="{y + 1.2:.1f}" r="{s:.2f}" fill="#9d1d1b"/>' for x, y, s in lobes)
    body = "".join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s:.2f}" fill="{rng.choice(("#d9302a", "#e5413a", "#cf2a24"))}"/>' for x, y, s in lobes)
    shine = "".join(f'<circle cx="{x - s * .3:.1f}" cy="{y - s * .35:.1f}" r="{s * .32:.2f}" fill="#f47a62" opacity=".8"/>' for x, y, s in lobes[:3])
    return shadow + body + shine


def cladonia_caps(seed, colonies):
    """Short podetia fork once or twice, then end in red apothecia; some open into small cups."""
    rng = Random(seed)

    def podetium(length, width, depth, rng):
        body = [("F", length, width)]
        if depth == 0 and rng.random() < .45:
            return body + [("[",), ("+", rng.uniform(14, 30)), ("P", length * .7, width * .8, 1), ("]",),
                           ("-", rng.uniform(6, 22)), ("P", length * .6, width * .8, 1)]
        return body + [("C", width, rng.random() < .3)]

    stalks, caps = [], []
    for x, count, spread in colonies:
        for _ in range(count):
            word = derive([("P", rng.uniform(12, 28), rng.uniform(3.4, 5.2), 0)], {"P": podetium}, 2, rng)
            start = (x + rng.uniform(-spread, spread), 283 - rng.uniform(0, 6))
            segments, apices = interpret(word, start, rng.uniform(-18, 18), toward=0, bend=.006)
            stalks.append(tube(segments, "#6f7458", ("#a2a986", "#b2b895"), rim=1.2))
            for segment in segments:
                for _ in range(round(segment.width * 1.6)):
                    t = rng.uniform(.1, .95)
                    gx = segment.start[0] + (segment.end[0] - segment.start[0]) * t + rng.uniform(-.4, .4) * segment.width
                    gy = segment.start[1] + (segment.end[1] - segment.start[1]) * t
                    stalks.append(f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="{rng.uniform(.35, .75):.2f}" fill="{rng.choice(("#d0d4bd", "#7e8566"))}"/>')
            for apex in apices:
                _, width, cupped = apex.params
                px, py = apex.point
                if cupped:
                    cup = (f'<path d="M{px - width * .5:.1f} {py + 2:.1f}L{px - width * 1.3:.1f} {py - 7:.1f}'
                           f'Q{px:.1f} {py - 4:.1f} {px + width * 1.3:.1f} {py - 7:.1f}L{px + width * .5:.1f} {py + 2:.1f}Z" fill="#a3ab88" stroke="#6f7458" stroke-width=".8"/>'
                           f'<ellipse cx="{px:.1f}" cy="{py - 7:.1f}" rx="{width * 1.3:.1f}" ry="{width * .45:.2f}" fill="#5f6549"/>')
                    knobs = "".join(apothecium((px + width * 1.2 * cos(a), py - 8 + width * .4 * sin(a)), width * .55, rng)
                                    for a in (pi * .95, pi * 1.5, pi * 2.05))
                    caps.append((py, cup + knobs))
                else:
                    caps.append((py, apothecium((px, py - width * .3), width * rng.uniform(1.3, 1.75), rng)))
    base = squamules(rng, 38, ("#8e9877", "#9fa985", "#b0b796", "#c2c6aa"))
    return [("Basal scales", base), ("Podetia", stalks), ("Red apothecia", [mark for _, mark in sorted(caps, reverse=True)])]


HERB_TYPES = [
    ("hypochaeris-single", "Hypochaeris head", "A yellow Hypochaeris head on a bare scape above a rosette of toothed leaves.",
     partial(hypochaeris, 31, ((168, 128, 46, .52),), 92)),
    ("hypochaeris-pair", "Hypochaeris pair", "Two Hypochaeris heads at different heights above a spiral rosette.",
     partial(hypochaeris, 64, ((122, 168, 34, .58), (196, 118, 42, .48)), 84)),
    ("hypochaeris-cushion", "Hypochaeris cushion", "Low yellow heads scattered over a mound of overlapping rosettes.",
     partial(hypochaeris_cushion, 19, ((104, 252, 21), (142, 234, 24), (190, 240, 22), (224, 258, 19),
                                       (166, 262, 20), (82, 272, 15), (247, 276, 15)))),
    ("pedicularis-spike", "Pedicularis spike", "A tall bristly spike of curved pink flowers above purple divided leaves.",
     partial(pedicularis, 7, ((0, 178, 6, .3, .7),))),
    ("pedicularis-pair", "Pedicularis pair", "Two flowering spikes of different ages over one rosette.",
     partial(pedicularis, 52, ((-16, 196, -10, .38, .78), (20, 132, 12, .18, .58)))),
    ("cladonia-caps", "Red-capped Cladonia", "Short grey-green podetia ending in lumpy red fruiting bodies and a few cups.",
     partial(cladonia_caps, 44, ((110, 8, 22), (166, 10, 24), (224, 7, 20)))),
    ("cladonia-reindeer", "Reindeer Cladonia", "Pale, densely forked tufts grown from a stochastic L-system.",
     partial(cladonia_reindeer, 23, 22, 92)),
]

OPENING_HYPOCHAERIS = (
    "hypochaeris-opening", "Hypochaeris opening",
    "Ligules unfold from the rim of the head toward its centre, in the reverse of Vogel's floret order.",
    partial(hypochaeris, 31, ((168, 128, 46, .52),), 92, animated=True),
)

BLOOMING_PEDICULARIS = (
    "pedicularis-bloom", "Pedicularis bloom",
    "Flowers open in sequence from the base of each spike to its tip.",
    partial(pedicularis, 52, ((-16, 196, -10, .38, .78), (20, 132, 12, .18, .58)), animated=True),
)
