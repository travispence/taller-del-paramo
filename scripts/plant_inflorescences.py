"""Inflorescence models for the plant library: cymes, umbels, corymbs, racemes, and rosettes.

Each recipe draws in the shared 320 × 320 frame with the ground anchor at (160, 280). Recipes
project a simple 3-D arrangement into a three-quarter view and paint from back to front.
"""

from functools import partial
from math import acos, cos, pi, radians, sin, sqrt
from random import Random

from plant_geometry import ANCHOR, blade, curve, stem, xy
from plant_lsystem import derive, interpret

GOLDEN = 137.508


def by_depth(items):
    return [mark for _, mark in sorted(items, key=lambda item: item[0])]


def strap_rosette(rng, count, reach, width, palette, center=ANCHOR, lift=.18, droop=.0, accent=None):
    """Broad leaves at golden-angle steps, projected so the front leaves come toward the viewer."""
    leaves = []
    turn = rng.uniform(0, 360)
    for index in range(count):
        phi = radians(turn + index * GOLDEN)
        depth = sin(phi)
        length = reach * rng.uniform(.8, 1.1) * (1 - .3 * index / count)
        tip = (center[0] + length * cos(phi), center[1] - length * lift + depth * length * .3 + droop * length)
        root = (center[0] + 2 * cos(phi), center[1] - 2)
        shade = palette[min(len(palette) - 1, int((depth + 1) / 2 * len(palette)))]
        mark = blade(root, tip, rng.uniform(-6, 6), width * rng.uniform(.8, 1.15), shade)
        if accent:
            base_tip = curve(root, ((root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2), tip, .35)
            mark += blade(root, base_tip, 0, width * .55, accent)
        mark += stem(root, ((root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2 - 2), tip, "#c9d2ae", .5)
        leaves.append((depth, mark))
    return by_depth(leaves)


# Valeriana: a dichasial cyme -----------------------------------------------------------------

VALERIANA_MOTION = """  <style>
    @keyframes valeriana-open { from { transform: scale(.05); opacity: 0; } 35% { opacity: 1; } to { transform: scale(1); opacity: 1; } }
    @media (prefers-reduced-motion: no-preference) {
      .valeriana-floret { transform-origin: 0 0; animation: valeriana-open .6s cubic-bezier(.24,.72,.35,1) var(--start) both; }
    }
  </style>"""


def floret_cluster(at, size, rng, palette, count=4):
    dots = []
    for _ in range(count):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(0, 2.2) * size
        x, y = at[0] + r * cos(a), at[1] + r * sin(a) * .8
        tube = f'<path d="M{x:.1f} {y + 2.2 * size:.1f}L{x:.1f} {y:.1f}" stroke="{palette[0]}" stroke-width="{.9 * size:.2f}"/>'
        lobes = "".join(f'<circle cx="{x + 1.1 * size * cos(k * 1.2566):.1f}" cy="{y + 1.1 * size * sin(k * 1.2566) * .7:.1f}" '
                        f'r="{.85 * size:.2f}" fill="{rng.choice(palette[1:])}"/>' for k in range(5))
        dots.append(tube + lobes + f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{.45 * size:.2f}" fill="#f4eef7"/>')
    return "".join(dots)


def valeriana(seed, height, levels, rosette, palette, leafy=False, animated=False):
    """Each axis ends in a flower and gives two opposite branches below it: C → F [+C] [−C] T.

    In a cyme the terminal flowers open first, so the bloom spreads outward from the centre.
    """
    rng = Random(seed)

    def cyme(length, width, depth, rng):
        grown = [("F", length, width)]
        if depth >= levels:
            return grown + [("T", depth)]
        spread = rng.uniform(30, 46) * (1 - depth * .1)
        child = lambda sign: [("[",), (sign, spread + rng.uniform(-6, 6)),
                              ("C", length * rng.uniform(.56, .7), width * .72, depth + 1), ("]",)]
        return grown + child("+") + child("-") + [("T", depth)]

    leaves = strap_rosette(rng, *rosette)
    stalk_height = height * (.55 if leafy else .35)
    base = (ANCHOR[0], ANCHOR[1] - 3)
    top = (ANCHOR[0] + rng.uniform(-6, 6), ANCHOR[1] - stalk_height)
    stems = [stem(base, (base[0] + rng.uniform(-6, 6), (base[1] + top[1]) / 2), top, "#5d6b3c" if leafy else "#6c5a72", 3.2)]
    if leafy:
        for k in range(5):
            # Opposite stem leaves; alternate pairs are seen edge-on, so they look shorter.
            t = .18 + .16 * k
            node = curve(base, ((base[0] + top[0]) / 2, (base[1] + top[1]) / 2), top, t)
            reach = (24 if k % 2 == 0 else 11) * (1 - t * .5)
            for side in (-1, 1):
                end = (node[0] + side * reach, node[1] - reach * .55)
                stems.append(blade(node, end, side * 1.2, 2.2, rng.choice(("#46613a", "#58723f", "#6c8448"))))
    word = derive([("C", (height - stalk_height) * (.3 if leafy else .26), 2.2, 0)], {"C": cyme}, levels + 1, rng)
    segments, apices = interpret(word, top, rng.uniform(-5, 5), toward=0, bend=.004)
    stems += [f'<path d="M{xy(s.start)}L{xy(s.end)}" stroke="{("#6c5a72", "#7d6681", "#8f7690")[min(2, s.depth // 2)]}" '
              f'stroke-width="{max(.5, s.width):.2f}" stroke-linecap="round" fill="none"/>' for s in segments]
    flowers = []
    for apex in sorted(apices, key=lambda a: a.point[1]):
        depth = apex.params[1]
        size = (1.25 if not leafy else .95) - .05 * depth
        cluster = floret_cluster(apex.point, size, rng, palette, 4 if depth < levels else 7)
        if animated:
            start = .35 + depth * .42 + rng.uniform(0, .12)
            cluster = (f'<g transform="translate({xy(apex.point)})"><g class="valeriana-floret" style="--start:{start:.2f}s">'
                       f'<g transform="translate({-apex.point[0]:.1f} {-apex.point[1]:.1f})">{cluster}</g></g></g>')
        flowers.append(cluster)
    return [("Basal rosette", leaves), ("Stems and cyme", stems), ("Florets", flowers)]


# Tillandsia: a Fibonacci-sphere rosette with a distichous spike -------------------------------

def tillandsia(seed, leaves_count, reach, spikes):
    """Leaf directions are spread evenly over the upper sphere with the golden angle, then droop."""
    rng = Random(seed)
    centre = (ANCHOR[0], ANCHOR[1] - 26)
    tones = ("#5f6c61", "#79857a", "#939e91", "#adb7a9", "#c6cec0")
    leaves = []
    for i in range(leaves_count):
        z = 1 - (i + .5) / leaves_count * 1.15          # height of the unit direction, top first
        r = sqrt(max(0, 1 - min(1, z) ** 2))
        phi = radians(i * GOLDEN)
        dx, dy, dz = r * cos(phi), z, r * sin(phi)
        length = reach * rng.uniform(.85, 1.1) * (1.08 - .3 * max(0, z))
        tip = (centre[0] + dx * length, centre[1] - dy * length * .9 + dz * length * .25 + (1 - z) * length * .28)
        control = (centre[0] + dx * length * .55, centre[1] - dy * length * .62 + dz * 6 - 4)
        shade = tones[min(4, int((dz + 1) / 2 * 5))]
        root = (centre[0] + dx * 3, centre[1] + 6)
        mark = (f'<path d="M{xy((root[0] - 4.2, root[1]))}Q{xy((control[0] - 2.8, control[1]))} {xy(tip)}'
                f'Q{xy((control[0] + 2.8, control[1] + 1.5))} {xy((root[0] + 4.2, root[1]))}Z" fill="{shade}" stroke="#5f6a60" stroke-width=".5"/>'
                + stem(root, control, tip, "#e2e6db", .35))
        leaves.append((dz, mark))
    stalks, bracts = [], []
    for x_shift, height, lean, branches in spikes:
        base = (centre[0] + x_shift, centre[1] - 4)
        tip = (base[0] + lean, base[1] - height)
        control = (base[0] + lean * .2, base[1] - height * .55)
        stalks.append(stem(base, control, tip, "#b2362a", 3))
        # Floral bracts alternate at 180° (distichous) along each axis.
        axes = [(base, control, tip, .45, 1.0)]
        for b in range(branches):
            t = .48 + .14 * b
            at = curve(base, control, tip, t)
            side = (-1, 1)[b % 2]
            end = (at[0] + side * height * .24, at[1] - height * .3)
            mid = (at[0] + side * height * .14, at[1] - height * .12)
            stalks.append(stem(at, mid, end, "#c13a2b", 2))
            axes.append((at, mid, end, .2, .75))
        for start, ctrl, end, first, scale in axes:
            for k in range(9):
                t = first + (1 - first) * k / 8
                at = curve(start, ctrl, end, t)
                side = (-1, 1)[k % 2]
                size = (8.5 - 4 * t) * scale
                bract_tip = (at[0] + side * size * .8, at[1] - size * 1.3)
                bracts.append(blade(at, bract_tip, side * 1.2, size * .32, rng.choice(("#d83a2c", "#e64b33", "#c9302a", "#ef6a3e"))))
                if rng.random() < .3:
                    bracts.append(f'<ellipse cx="{bract_tip[0]:.1f}" cy="{bract_tip[1] - 1:.1f}" rx="1.2" ry="2.2" fill="#7b5aa6"/>')
    return [("Silvery leaves", by_depth(leaves)), ("Scapes", stalks), ("Red bracts", bracts)]


# Eryngium humile: a domed Vogel head ringed with bracts --------------------------------------

def eryngium_head(centre, radius, rng, dry=False):
    """Florets cover a hemisphere with equal-area spacing: n × 137.5° around, acos(1 − n/N) down."""
    back, head, front = [], [], []
    bract_count = rng.randint(15, 19)
    for k in range(bract_count):
        a = 2 * pi * k / bract_count + rng.uniform(-.08, .08)
        length = radius * rng.uniform(2.2, 2.7)
        root = (centre[0] + radius * .7 * cos(a), centre[1] + radius * .7 * sin(a) * .5)
        tip = (centre[0] + length * cos(a), centre[1] + length * sin(a) * .5 + radius * .3)
        colour = rng.choice(("#b69a6c", "#a68a5e", "#c7ad7d")) if dry else rng.choice(("#f3f2ea", "#eceee3", "#f8f6ef"))
        mark = blade(root, tip, 0, radius * .26, colour)
        if not dry:
            mark += stem(root, root, tip, "#a8b78e", .7) + blade(curve(root, root, tip, .82), tip, 0, radius * .07, "#7d9a5a")
        (front if sin(a) > 0 else back).append(mark)
    count = round(radius * radius * .9)
    for n in range(count):
        theta = radians(n * GOLDEN)
        beta = acos(1 - n / count)
        x = centre[0] + radius * sin(beta) * cos(theta)
        z = radius * sin(beta) * sin(theta)
        y = centre[1] - radius * cos(beta) * .75 + z * .45
        fill = rng.choice(("#6e6252", "#7f705c")) if dry else rng.choice(("#2a1f38", "#35274a", "#433259"))
        head.append((z, f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{radius * .13:.2f}" fill="{fill}"/>'
                        f'<circle cx="{x - radius * .04:.1f}" cy="{y - radius * .05:.1f}" r="{radius * .035:.2f}" fill="#8c7ca8" opacity=".7"/>'))
    return back, by_depth(head), front


def eryngium(seed, heads, rosette_reach):
    rng = Random(seed)
    tones = ("#3d5a37", "#4b6a3f", "#5b7a46", "#6d8a50")
    leaves = []
    turn = rng.uniform(0, 360)
    for index in range(13):
        phi = radians(turn + index * GOLDEN)
        depth = sin(phi)
        length = rosette_reach * rng.uniform(.75, 1.05)
        root = (ANCHOR[0] + 2 * cos(phi), ANCHOR[1] - 1)
        tip = (ANCHOR[0] + length * cos(phi), ANCHOR[1] - length * .1 + depth * length * .3)
        mark = blade(root, tip, rng.uniform(-3, 3), 5.5, tones[min(3, int((depth + 1) * 2))])
        for t in (.35, .5, .65, .8):            # marginal spines
            at = curve(root, ((root[0] + tip[0]) / 2, (root[1] + tip[1]) / 2), tip, t)
            for side in (-1, 1):
                mark += stem(at, at, (at[0] + side * 4 * sin(phi + .4), at[1] - 3), "#c8cf9c", .55)
        leaves.append((depth, mark))
    stalks, rear, heads_drawn, near = [], [], [], []
    for x, y, radius, dry in sorted(heads, key=lambda h: h[1]):
        stalks.append(stem((ANCHOR[0] + (x - ANCHOR[0]) * .2, ANCHOR[1] - 3), (x + rng.uniform(-6, 6), (y + ANCHOR[1]) / 2), (x, y + radius * .4),
                           "#7c8a55" if not dry else "#8b7b5a", 2.4))
        back, head, front = eryngium_head((x, y), radius, rng, dry)
        rear += back
        heads_drawn += head
        near += front
    return [("Spiny rosette", by_depth(leaves)), ("Stalks", stalks), ("Rear bracts", rear),
            ("Flower heads", heads_drawn), ("Front bracts", near)]


# Nothoscordum: an umbel ----------------------------------------------------------------------

def six_tepals(at, size, facing, angle, rng):
    """A star of six tepals; `facing` squashes the flower as it turns away from the viewer."""
    tepals = []
    for k in range(6):
        rot = k * 60 + rng.uniform(-6, 6)
        tepals.append(f'<g transform="rotate({rot:.1f})"><path d="M0 0C-3.2-4-3.4-11 0-15C3.4-11 3.2-4 0 0Z" fill="#f7f5ee" stroke="#d9d6c8" stroke-width=".4"/>'
                      '<path d="M0-1L0-12" stroke="#9d9a77" stroke-width=".7"/></g>')
    anthers = "".join(f'<circle cx="{3.4 * cos(radians(k * 60 + 30)):.1f}" cy="{3.4 * sin(radians(k * 60 + 30)):.1f}" r="1.05" fill="#e2b93b"/>' for k in range(6))
    return (f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f} {size * facing:.2f})">'
            + "".join(tepals) + '<circle r="2.4" fill="#cdd08c"/>' + anthers + '</g>')


def nothoscordum(seed, scapes):
    """All pedicels start from one point and spread over a cone; buds and open flowers mix."""
    rng = Random(seed)
    leaves, stalks, flowers = [], [], []
    for k in range(5):
        side = rng.uniform(-1, 1)
        tip = (ANCHOR[0] + side * rng.uniform(40, 90), ANCHOR[1] - rng.uniform(40, 120))
        leaves.append(stem((ANCHOR[0] + side * 3, ANCHOR[1]), (ANCHOR[0] + side * 12, (ANCHOR[1] + tip[1]) / 2 - 10), tip,
                           rng.choice(("#5d7a47", "#6c8a50", "#7c9658")), rng.uniform(1.6, 2.6)))
    for x_shift, height, count in scapes:
        top = (ANCHOR[0] + x_shift, ANCHOR[1] - height)
        stalks.append(stem((ANCHOR[0] + x_shift * .2, ANCHOR[1]), (ANCHOR[0] + x_shift * .6, ANCHOR[1] - height * .5), top, "#7a9455", 2.2))
        stalks.append(blade(top, (top[0] + 6, top[1] + 14), 1, 2.2, "#c9c4a4"))     # papery spathe
        items = []
        for i in range(count):
            around = radians(i * 360 / count + rng.uniform(-14, 14))
            rise = radians(rng.uniform(25, 62))
            length = rng.uniform(22, 38)
            end = (top[0] + length * sin(rise) * cos(around), top[1] - length * cos(rise) + length * sin(rise) * sin(around) * .35)
            depth = sin(around)
            pedicel = stem(top, (top[0] + (end[0] - top[0]) * .3, top[1] - 4), end, "#8ea267", .9)
            if rng.random() < .25:
                bloom = blade(end, (end[0] + (end[0] - top[0]) * .35, end[1] - 15), 1, 3.6, "#ebe7d6")
            else:
                facing = .45 + .55 * max(0, depth)
                angle = (cos(around) * 35) + rng.uniform(-10, 10)
                bloom = six_tepals(end, rng.uniform(1.25, 1.6), facing, angle, rng)
            items.append((depth, pedicel + bloom))
        flowers += by_depth(items)
    return [("Linear leaves", leaves), ("Scapes", stalks), ("Umbels", flowers)]


# Gaultheria: compound racemes of nodding urns -------------------------------------------------

def urn(at, size, tint):
    return (f'<g transform="translate({xy(at)}) scale({size:.2f})">'
            '<path d="M-2.5-1L2.5-1 2-3.2-2-3.2Z" fill="#c33a4a"/>'
            f'<path d="M-3.6 0C-5.2 4-4.4 8.5-2.2 10.2L2.2 10.2C4.4 8.5 5.2 4 3.6 0Z" fill="{tint}" stroke="#d8d2c4" stroke-width=".4"/>'
            '<path d="M-2.2 10.2L-1.5 11.6-.5 10.4.5 11.6 1.5 10.4 2.2 11.6 2.2 10.2Z" fill="#f1ece0"/>'
            '<path d="M-2.4 2Q-3 6-1.6 8.6" fill="none" stroke="#ffffff" stroke-width=".8" opacity=".8"/></g>')


def gaultheria(seed, shoots):
    """Leafy shoots arch outward; racemes from the upper axils open from the base, buds at the tip."""
    rng = Random(seed)
    twigs, leaves, racemes = [], [], []
    for lean, height in shoots:
        tip = (ANCHOR[0] + lean, ANCHOR[1] - height)
        control = (ANCHOR[0] + lean * .25, ANCHOR[1] - height * .9)
        twigs.append(stem(ANCHOR, control, tip, "#7a3a2c", 3))
        twigs.append(stem((161, 279), control, tip, "#b3604a", .8))
        nodes = 11
        for k in range(nodes):
            t = .25 + .73 * k / nodes
            at = curve(ANCHOR, control, tip, t)
            phi = radians(k * 144)                     # 2/5 phyllotaxis
            side = 1 if cos(phi) >= 0 else -1
            reach = rng.uniform(17, 24) * (.4 + .6 * abs(cos(phi)))
            end = (at[0] + side * reach, at[1] - rng.uniform(3, 9))
            colour = rng.choice(("#2f5236", "#3d6442", "#4d7448", "#5f8452"))
            leaves.append((sin(phi), blade(at, end, side * 1.6, reach * .36, colour) + stem(at, at, end, "#8fa77a", .45)))
            if t > .42 and rng.random() < .75:
                # A raceme: the rachis rises then sags, with flowers hanging from it.
                rach_end = (at[0] + side * rng.uniform(18, 30), at[1] + rng.uniform(-8, 10))
                rach_ctrl = (at[0] + side * 8, at[1] - 14)
                racemes.append(stem(at, rach_ctrl, rach_end, "#a9353f", 1.2))
                flowers = rng.randint(5, 9)
                for f in range(flowers):
                    u = .2 + .8 * f / flowers
                    p = curve(at, rach_ctrl, rach_end, u)
                    hang = (p[0] + rng.uniform(-2, 2), p[1] + rng.uniform(3, 6))
                    racemes.append(stem(p, p, hang, "#b84552", .6))
                    if u > .82:
                        racemes.append(f'<ellipse cx="{hang[0]:.1f}" cy="{hang[1] + 2:.1f}" rx="1.6" ry="2.4" fill="#c4404f"/>')
                    else:
                        racemes.append(urn(hang, rng.uniform(.95, 1.2) * (1.05 - .3 * u), rng.choice(("#f6f3ec", "#f2ece6", "#f5e9ea"))))
    return [("Red twigs", twigs), ("Leathery leaves", by_depth(leaves)), ("Racemes", racemes)]


# Gentianella: decussate branching ------------------------------------------------------------

def gentian_flower(at, size, angle, open_, rng):
    if not open_:
        return (f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f})">'
                '<path d="M-2.6 0C-3.6-6-3-12 0-16C3-12 3.6-6 2.6 0Z" fill="#f0a23a"/>'
                '<path d="M-2.4-8C-2.8-11-1.8-14 0-16C1.8-14 2.8-11 2.4-8Z" fill="#d23a3a"/>'
                '<path d="M-1-2Q-1.5-8-.4-13" stroke="#f8d27a" stroke-width=".7" fill="none"/></g>')
    lobes = "".join(f'<g transform="rotate({k * 72})"><path d="M0 0C-4-3-4.6-9-1.4-11.4Q0-12.2 1.4-11.4C4.6-9 4-3 0 0Z" fill="{rng.choice(("#d84aac", "#e25cb7", "#cc3ea0"))}"/></g>' for k in range(5))
    return (f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f} {size * .8:.2f})">'
            '<path d="M-2 4L-1.6 14 1.6 14 2 4Z" fill="#a33a6a"/>' + lobes
            + '<circle r="3" fill="#4a1d36"/>' + "".join(f'<circle cx="{1.6 * cos(k * 1.2566):.1f}" cy="{1.6 * sin(k * 1.2566):.1f}" r=".9" fill="#f2d15a"/>' for k in range(5))
            + '</g>')


def gentianella(seed, stems_spec, open_share):
    """Opposite leaves and branches turn 90° at every node. Pairs in the picture plane spread wide;
    pairs pointing at the viewer are foreshortened."""
    rng = Random(seed)
    axes, leaves, flowers = [], [], []

    def grow(start, heading, length, width, depth, plane):
        end = (start[0] + sin(radians(heading)) * length, start[1] - cos(radians(heading)) * length)
        ctrl = ((start[0] + end[0]) / 2 + rng.uniform(-3, 3), (start[1] + end[1]) / 2)
        axes.append(stem(start, ctrl, end, "#7d2c44" if depth else "#6a2a3c", width))
        if depth >= 3 or length < 14:
            open_ = rng.random() < open_share
            size = rng.uniform(.85, 1.15)
            flowers.append((end[1], gentian_flower(end, size, heading * .6 + rng.uniform(-8, 8), open_, rng)))
            return
        flat = plane % 2 == 0
        reach = (10 if flat else 4) * (1 - depth * .2)
        for side in (-1, 1):
            leaf_end = (end[0] + side * reach, end[1] - reach * .9)
            leaves.append(blade(end, leaf_end, side * .5, 1.6, rng.choice(("#5e6d3e", "#6f7f45", "#7d8b4f"))))
        spread = (32 if flat else 12) + rng.uniform(-6, 6)
        shrink = .82 if flat else .9
        grow(end, heading + rng.uniform(-6, 6), length * .78, width * .85, depth + 1, plane + 1)
        if depth >= 1 or rng.random() < .5:
            for side in (-1, 1):
                if rng.random() < .8:
                    grow(end, heading + side * spread, length * .62 * shrink, width * .7, depth + 1, plane + 1)

    for lean, length in stems_spec:
        base = (ANCHOR[0] + lean * .15, ANCHOR[1])
        grow(base, lean * .08, length, 2.2, 0, 0)
    return [("Stems", axes), ("Opposite leaves", leaves), ("Flowers and buds", [m for _, m in sorted(flowers, reverse=True)])]


# Senecio: a corymb ---------------------------------------------------------------------------

def ray_head(at, size, tilt, rng):
    rays = rng.randint(8, 12)
    marks = []
    for k in range(rays):
        a = 360 * k / rays + rng.uniform(-6, 6)
        marks.append(f'<g transform="rotate({a:.1f})"><path d="M-1.4 0C-2-6-1.4-13 0-15C1.4-13 2-6 1.4 0Z" fill="{rng.choice(("#f3c51b", "#f6d23a", "#eab515"))}"/></g>')
    disc = "".join(f'<circle cx="{rng.uniform(-2.5, 2.5):.1f}" cy="{rng.uniform(-2.5, 2.5):.1f}" r="1.2" fill="{rng.choice(("#d9961a", "#e5a823"))}"/>' for _ in range(7))
    return (f'<g transform="translate({xy(at)}) rotate({tilt:.1f}) scale({size:.2f} {size * .62:.2f})">'
            + "".join(marks) + '<circle r="4.2" fill="#e0a21f"/>' + disc + '</g>')


def senecio(seed, corymbs, leaf_count):
    """Lower branches are longer, so every head reaches nearly the same flat top."""
    rng = Random(seed)
    stems, leaves, heads = [], [], []
    for x_shift, top_y, width in corymbs:
        base = (ANCHOR[0] + x_shift * .25, ANCHOR[1])
        axis_top = (ANCHOR[0] + x_shift, top_y + 26)
        control = (base[0] + x_shift * .3, (base[1] + axis_top[1]) / 2)
        stems.append(stem(base, control, axis_top, "#5a6e3b", 3.2))
        rank = 8
        for k in range(rank):
            t = .55 + .45 * k / rank
            node = curve(base, control, axis_top, t)
            side = (-1, 1)[k % 2]
            target = (axis_top[0] + side * width * (1 - k / rank) * rng.uniform(.7, 1), top_y + rng.uniform(-6, 6))
            mid = (node[0] + (target[0] - node[0]) * .3, node[1] - (node[1] - target[1]) * .7)
            stems.append(stem(node, mid, target, "#6b7d43", 1.3))
            for j in range(rng.randint(1, 3)):
                at = (target[0] + rng.uniform(-8, 8), target[1] + rng.uniform(-5, 3))
                stems.append(stem(target, target, at, "#6b7d43", .8))
                heads.append((at[1], ray_head(at, rng.uniform(.75, 1.05), rng.uniform(-20, 20), rng)))
        heads.append((axis_top[1] - 4, ray_head((axis_top[0], axis_top[1] - 4), 1, 0, rng)))
    for _ in range(leaf_count):
        t = rng.uniform(.08, .7)
        x_shift = rng.choice([c[0] for c in corymbs])
        at = (ANCHOR[0] + x_shift * (.25 + .5 * t) + rng.uniform(-6, 6), ANCHOR[1] - t * (ANCHOR[1] - 120))
        side = rng.choice((-1, 1))
        size = rng.uniform(14, 22) * (1 - t * .35)
        angle = side * rng.uniform(35, 80)
        # An angular blade with a few coarse teeth, like the glossy leaves in the photo.
        outline = [(0, 0), (-.45, -.35), (-.62, -.55), (-.42, -.62), (-.48, -.85), (-.18, -.8), (0, -1.15),
                   (.18, -.8), (.48, -.85), (.42, -.62), (.62, -.55), (.45, -.35)]
        points = " ".join(f"{x * size:.1f} {y * size:.1f}" for x, y in outline)
        leaves.append(f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale(1 {rng.uniform(.75, 1):.2f})">'
                      f'<polygon points="{points}" fill="{rng.choice(("#2f5a33", "#3c6b3c", "#4c7a45", "#5a8a4e"))}" stroke="#86a774" stroke-width=".5" stroke-linejoin="round"/>'
                      f'<path d="M0 0L0 {-size * .95:.1f}M0 {-size * .4:.1f}L{-size * .35:.1f} {-size * .6:.1f}M0 {-size * .4:.1f}L{size * .35:.1f} {-size * .6:.1f}" stroke="#9bc08a" stroke-width=".5" fill="none"/></g>')
    return [("Glossy leaves", leaves), ("Corymb stems", stems), ("Flower heads", [m for _, m in sorted(heads, reverse=True)])]


# Nototriche: a cushion of spaced rosettes -----------------------------------------------------

def palmate_leaf(at, size, angle, colour):
    lobes = "".join(f'<path d="M0 0L{-1.4 + k * .7:.1f} -1Q{(k - 2) * 2.4:.1f} -7 {(k - 2) * 1.6:.1f} -8.5Q{(k - 2) * 1.2 + .8:.1f} -6 {1.4 - (4 - k) * .7:.1f} -1Z" fill="{colour}"/>' for k in range(5))
    return f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f} {size * .7:.2f})">{lobes}</g>'


def nototriche(seed, count, flowers):
    """Dart-throwing places rosettes no closer than their radii allow; each rosette is a small
    Vogel disc of silvery palmate leaves seen from above."""
    rng = Random(seed)
    rosettes = []
    for _ in range(600):
        if len(rosettes) == count:
            break
        radius = rng.uniform(15, 27)
        x, y = rng.uniform(-1, 1), rng.uniform(-1, 1)
        if x * x + y * y > 1:
            continue
        at = (160 + x * 112, 258 + y * 22)
        if all(((at[0] - o[0]) / 1) ** 2 + ((at[1] - o[1]) / .45) ** 2 >= ((radius + r) * .82) ** 2 for o, r in rosettes):
            rosettes.append((at, radius))
    soil = ('<path d="M22 276Q44 246 120 240 200 232 268 246 304 262 296 282 250 292 160 290 60 292 22 276Z" fill="#4a423b"/>'
            '<path d="M40 280Q90 268 160 270 240 268 286 280" fill="none" stroke="#5b5148" stroke-width="5" stroke-linecap="round"/>')
    marks = []
    for at, radius in sorted(rosettes, key=lambda item: item[0][1]):
        leaves = []
        n = round(radius * 1.4)
        for k in range(n - 1, -1, -1):
            a = radians(k * GOLDEN)
            r = radius * .8 * sqrt((k + 1) / n)
            pos = (at[0] + r * cos(a), at[1] + r * sin(a) * .45)
            leaves.append(palmate_leaf(pos, .55 + .5 * r / radius, k * GOLDEN + 90, rng.choice(("#a9b6a6", "#bcc8b8", "#cdd6c9", "#94a493"))))
        marks.append(f'<ellipse cx="{at[0]:.1f}" cy="{at[1]:.1f}" rx="{radius * .9:.1f}" ry="{radius * .4:.1f}" fill="#58664f"/>' + "".join(leaves))
    blooms = []
    for at, radius in rng.sample(rosettes, min(flowers, len(rosettes))):
        h = rng.uniform(8, 18)
        top = (at[0] + rng.uniform(-3, 3), at[1] - h)
        cup = (f'<path d="M{top[0] - 4:.1f} {top[1]:.1f}C{top[0] - 6:.1f} {top[1] - 8:.1f} {top[0] - 3:.1f} {top[1] - 14:.1f} {top[0]:.1f} {top[1] - 15:.1f}'
               f'C{top[0] + 3:.1f} {top[1] - 14:.1f} {top[0] + 6:.1f} {top[1] - 8:.1f} {top[0] + 4:.1f} {top[1]:.1f}Z" fill="{rng.choice(("#8d7fd0", "#9c8ee0", "#7f70c2"))}"/>'
               f'<path d="M{top[0]:.1f} {top[1] - 1:.1f}L{top[0]:.1f} {top[1] - 13:.1f}M{top[0] - 2.4:.1f} {top[1] - 1:.1f}L{top[0] - 2:.1f} {top[1] - 11:.1f}M{top[0] + 2.4:.1f} {top[1] - 1:.1f}L{top[0] + 2:.1f} {top[1] - 11:.1f}" stroke="#5e4fa0" stroke-width=".5"/>')
        cup = f'<g transform="translate({xy(top)}) scale(1.5) translate({-top[0]:.1f} {-top[1]:.1f})">{cup}</g>'
        blooms.append((top[1], stem(at, at, top, "#8c9a84", 1.6) + cup))
    return [("Soil", [soil]), ("Rosettes", marks), ("Violet flowers", [m for _, m in sorted(blooms)])]


INFLORESCENCE_TYPES = [
    ("valeriana-rigida", "Valeriana rigida", "A dense lilac cyme above stiff, purple-edged basal leaves.",
     partial(valeriana, 14, 124, 5, (10, 92, 9, ("#24432c", "#2f5236", "#3a6140", "#4a7048"), ANCHOR, .14, 0, "#6c3159"),
             ("#6e5a8f", "#b49ad6", "#c7b2e4", "#9c80c6"))),
    ("valeriana-tall", "Tall Valeriana", "A leafy stem ending in a branched cyme of pale buds.",
     partial(valeriana, 41, 196, 6, (6, 46, 4, ("#455c35", "#536b3c", "#627944")),
             ("#7b5a5a", "#d9c8c4", "#eadcd5", "#bba09e"), leafy=True)),
    ("tillandsia-red", "Red Tillandsia", "Silvery leaves spread over a hemisphere below a branched red spike.",
     partial(tillandsia, 4, 46, 78, ((2, 118, 8, 3),))),
    ("tillandsia-twin", "Twin Tillandsia", "A rounder rosette with two spikes of different heights.",
     partial(tillandsia, 27, 54, 70, ((-6, 132, -14, 2), (8, 92, 16, 1)))),
    ("eryngium-star", "Eryngium humile", "A dark domed head ringed by a star of silvery bracts.",
     partial(eryngium, 8, ((160, 200, 22, False),), 78)),
    ("eryngium-trio", "Eryngium trio", "One fresh head beside two dry ones, above a spiny rosette.",
     partial(eryngium, 36, ((104, 222, 14, True), (170, 190, 20, False), (232, 230, 13, True)), 80)),
    ("nothoscordum-umbel", "Nothoscordum umbel", "Six-tepalled white flowers on pedicels from a single point.",
     partial(nothoscordum, 3, ((4, 150, 7),))),
    ("nothoscordum-pair", "Nothoscordum pair", "Two umbels on slender scapes above linear leaves.",
     partial(nothoscordum, 17, ((-26, 170, 7), (34, 118, 5)))),
    ("gaultheria-racemes", "Gaultheria racemes", "Red twigs with leathery leaves and hanging white urn flowers.",
     partial(gaultheria, 6, ((-70, 150), (6, 190), (74, 140)))),
    ("gaultheria-spray", "Gaultheria spray", "A low spray of arching shoots heavy with racemes.",
     partial(gaultheria, 29, ((-96, 108), (-30, 150), (40, 160), (98, 112)))),
    ("gentianella-buds", "Gentianella buds", "Red-and-gold tubular buds on decussate, wiry stems.",
     partial(gentianella, 21, ((-4, 62), (10, 54)), .1)),
    ("gentianella-magenta", "Magenta Gentianella", "Open magenta flowers on a branched, decussate stem.",
     partial(gentianella, 5, ((2, 58),), .75)),
    ("senecio-corymb", "Senecio corymb", "Flat-topped clusters of yellow heads above angular glossy leaves.",
     partial(senecio, 12, ((-18, 92, 58), (34, 112, 46)), 34)),
    ("nototriche-cushion", "Nototriche cushion", "Silvery packed rosettes on dark soil, with violet cup flowers.",
     partial(nototriche, 33, 15, 7)),
]

BLOOMING_VALERIANA = (
    "valeriana-bloom", "Valeriana bloom",
    "The cyme flowers centrifugally: each terminal floret opens before the branches below it.",
    partial(valeriana, 14, 124, 5, (10, 92, 9, ("#24432c", "#2f5236", "#3a6140", "#4a7048"), ANCHOR, .14, 0, "#6c3159"),
            ("#6e5a8f", "#b49ad6", "#c7b2e4", "#9c80c6"), animated=True),
)
