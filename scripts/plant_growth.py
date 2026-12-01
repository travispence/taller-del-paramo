"""Photo-informed procedural structure and growth for the plant SVG library."""

from dataclasses import dataclass
from functools import partial
from math import atan2, cos, degrees, dist, pi, radians, sin
from random import Random

from plant_geometry import ANCHOR, blade, curve, stem, xy


@dataclass(frozen=True)
class FernProfile:
    seed: int
    fronds: int
    pairs: int
    height: float
    spread: float
    lean: float
    width: float


FERN_COMPACT = FernProfile(71, 5, 11, 187, 83, -8, .80)
FERN_FULL = FernProfile(102, 7, 14, 226, 120, 5, 1.18)
FERN_LEANING = FernProfile(146, 6, 12, 215, 107, 41, .99)
FERN_COLORS = ("#4e714e", "#5f8054", "#738c57", "#839c60", "#94a772", "#a9b477")

FERN_MOTION = """  <style>
    @keyframes fern-axis-grow {
      from { stroke-dashoffset: 1; stroke-linecap: butt; }
      to { stroke-dashoffset: 0; stroke-linecap: round; }
    }
    @keyframes fern-leaf-open {
      from { transform: rotate(var(--fold)) scale(.09,.16); opacity: 0; }
      25% { opacity: 1; }
      to { transform: rotate(0) scale(1); opacity: 1; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .fern-axis {
        stroke-dasharray: 1 1;
        animation: fern-axis-grow 2.45s linear var(--start) both;
      }
      .fern-leaf {
        transform-origin: 0 0;
        animation: fern-leaf-open .66s cubic-bezier(.24,.72,.35,1) var(--start) both;
      }
    }
  </style>"""


def direction_of(start, control, tip, t):
    dx = (1-t)*(control[0]-start[0]) + t*(tip[0]-control[0])
    dy = (1-t)*(control[1]-start[1]) + t*(tip[1]-control[1])
    return degrees(atan2(dx, -dy))


def arc_length(start, control, tip, limit):
    points = [curve(start, control, tip, limit*i/32) for i in range(33)]
    return sum(dist(a, b) for a, b in zip(points, points[1:]))


def fern_variant(profile, animated=False):
    rng = Random(profile.seed)
    axes, blades = [], []

    def leaf(root, heading, side, length, width, color, open_at):
        shape = blade((0, 0), (0, -length), side*2.2, width, color)
        vein = stem((0, -.5), (side*.8, -length*.38), (0, -length*.83), "#c2c794", .45)
        if animated:
            shape = f'<g class="fern-leaf" style="--start:{open_at:.3f}s;--fold:{side*48}deg">{shape}{vein}</g>'
        else:
            shape += vein
        return f'<g transform="translate({xy(root)}) rotate({heading:.1f})">{shape}</g>'

    fan = [-1 + 2*i/(profile.fronds-1) for i in range(profile.fronds)]
    for slot in sorted(fan, key=abs, reverse=True):
        start = (160 + rng.uniform(-2.5, 2.5), 280)
        length = profile.height * (.99 - .42*abs(slot)**1.35) * rng.uniform(.91, 1.05)
        tip_x = 160 + slot*profile.spread + profile.lean + rng.uniform(-9, 9)
        tip = (min(290, max(28, tip_x)), 280 - length)
        control = (160 + slot*profile.spread*.11 - profile.lean*.28, 280 - length*.59)
        color = FERN_COLORS[1 + round((1-abs(slot))*3)]
        begins = .06 + .42*abs(slot) + rng.uniform(0, .14)
        line = stem(start, control, tip, color, 2.2 + (1-abs(slot))*.95)
        if animated:
            line = line.replace('<path ', f'<path class="fern-axis" pathLength="1" style="--start:{begins:.3f}s" ', 1)
        axes.append(line)
        total = arc_length(start, control, tip, 1)
        count = profile.pairs + rng.randint(-1, 2) - round(2*abs(slot))
        for rank in range(count):
            t = .14 + .78 * (rank / count)**.91
            root = curve(start, control, tip, t)
            heading = direction_of(start, control, tip, t)
            leaf_length = (17 + 18*sin(pi*t)**.83) * sin(pi*(.17+.82*t)) * profile.width
            for side in (-1, 1):
                splay = side*(rng.uniform(37, 56) - 8*t)
                reach = leaf_length*rng.uniform(.80, 1.14)
                width = reach*rng.uniform(.14, .23)
                start_time = begins + 2.45*arc_length(start, control, tip, t)/total + .03
                pigment = rng.choice(FERN_COLORS[1:] if side == 1 else FERN_COLORS[:5])
                blades.append(leaf(root, heading+splay, side, reach, width, pigment, start_time))
        start_time = begins + 2.45*.91 + .03
        blades.append(leaf(curve(start, control, tip, .91), direction_of(start, control, tip, 1),
                           1, total*.09, 3.4, color, start_time))
    return [("Frond stems", axes), ("Leaflets and veins", blades)]


@dataclass(frozen=True)
class Bud:
    id: str
    point: tuple[float, float]
    heading: float
    length: float
    width: float


@dataclass(frozen=True)
class Axis:
    bud: Bud
    bend: tuple[float, float]
    tip: tuple[float, float]
    order: int


@dataclass(frozen=True)
class BranchProfile:
    starts: tuple[float, ...]
    lengths: tuple[float, ...]
    width: float
    fork_angles: tuple[tuple[float, ...], ...]
    chances: tuple[tuple[float, ...], ...]
    taper: float
    bend: float = .18           # sideways sway of each axis, as a share of its length
    wind: float = 0             # degrees added to every fork, so the crown streams one way
    generations: int = 3        # rounds of bud expansion


SHRUB = BranchProfile(
    (-44, -29, -13, 4, 18, 34, 47), (122, 143, 157, 153, 140, 131, 106), 3.8,
    ((-38, 28, -28), (-36, 32)), ((.70, .77, .55), (.40, .36)), .51,
)
TREE = BranchProfile(
    (-7,), (125,), 24.5,
    ((-55, 55, -37, 17), (-34, 27, -14)), ((1, .85, .78, 1), (.72, .70, 1)), .57,
)


def branch_axes(seed, profile):
    """Expand apex rules generation by generation, retaining branch identities."""
    rng = Random(seed)
    buds = [
        Bud(str(index), (160 + rng.uniform(-2.2, 2.2), 280), heading + rng.uniform(-7, 7),
            length*rng.uniform(.92, 1.08), profile.width*rng.uniform(.88, 1.08))
        for index, (heading, length) in enumerate(zip(profile.starts, profile.lengths))
    ]
    axes = []
    for order in range(profile.generations):
        successors = []
        for bud in buds:
            angle = radians(bud.heading)
            x, y = bud.point
            tip = (
                min(286, max(34, x + sin(angle)*bud.length)),
                max(45, y - cos(angle)*bud.length),
            )
            bend = ((x+tip[0])/2 + rng.uniform(-profile.bend, profile.bend)*bud.length, (y+tip[1])/2 + bud.length*.14)
            axis = Axis(bud, bend, tip, order)
            axes.append(axis)
            if order == profile.generations - 1:
                continue
            rules = zip(profile.fork_angles[order], profile.chances[order])
            for rank, (turn, chance) in enumerate(rules):
                if rng.random() >= chance:
                    continue
                t = (.43, .70, .93, 1)[rank] + rng.uniform(-.025, 0)
                point = curve(bud.point, bend, tip, t)
                fork_heading = max(-78, min(78, direction_of(bud.point, bend, tip, t) + turn + rng.uniform(-12, 12) + profile.wind))
                length = bud.length * profile.taper * rng.uniform(.85, 1.18)
                if abs(tip[0] - 160) < 30 and rank == 3:
                    length *= 1.08
                successors.append(Bud(f"{bud.id}.{rank}", point, fork_heading, length, bud.width*.57))
        buds = successors
    return axes


def tapered_axis(axis, color):
    start, bend, tip = axis.bud.point, axis.bend, axis.tip
    sides = [[], []]
    for i in range(9):
        t = i / 8
        x, y = curve(start, bend, tip, t)
        theta = radians(direction_of(start, bend, tip, t))
        half_width = axis.bud.width*(.50 - .38*t)
        for points, sign in zip(sides, (-1, 1)):
            points.append((x + sign*cos(theta)*half_width, y + sign*sin(theta)*half_width))
    outline = " ".join(xy(pt) for pt in sides[0] + sides[1][::-1])
    return f'<polygon data-axis="{axis.bud.id}" points="{outline}" fill="{color}"/>'


def gynoxys_variant(seed, animated=False):
    rng = Random(seed + 900)
    axes = branch_axes(seed, SHRUB)
    branches, leaves, clusters = [], [], []
    for axis in axes:
        bud = axis.bud
        branches.append(tapered_axis(axis, ("#5c5241", "#716746", "#82754e")[axis.order]))
        for t in (.40, .62, .81):
            point = curve(bud.point, axis.bend, axis.tip, t)
            heading = direction_of(bud.point, axis.bend, axis.tip, t)
            for side in (-1, 1):
                theta = radians(heading + side*rng.uniform(33, 66))
                size = rng.uniform(9, 19) * (1-axis.order*.17)
                end = (point[0] + sin(theta)*size, point[1] - cos(theta)*size)
                color = rng.choice(("#5d6e4a", "#6c8155", "#8a9965", "#9ca877"))
                leaves.append(blade(point, end, 1.8*side, .29*size, color))
        if axis.order == 0 and rng.random() < .41:
            continue
        for rank in range(rng.randint(3, 6) if axis.order < 2 else 3):
            x, y = axis.tip[0] + rng.uniform(-8.5, 8.5), axis.tip[1] + rng.uniform(-7, 4)
            size = rng.uniform(2.4, 4.1)
            petals = []
            for index in range(6):
                color = ("#e8b848", "#eed06b", "#f4d989")[index % 3]
                petals.append(f'<ellipse cy="{-size*.64:.2f}" rx="{size*.33:.2f}" ry="{size*.53:.2f}" fill="{color}" transform="rotate({60*index})"/>')
            flower = "".join(petals) + f'<circle r="{size*.42:.2f}" fill="#a87535"/>'
            if animated:
                opens = .22 + axis.order*.67 + (280-axis.tip[1])*.004 + rank*.08
                flower = f'<g class="gynoxys-bloom" style="--start:{opens:.3f}s">{flower}</g>'
            clusters.append(f'<g transform="translate({x:.1f} {y:.1f})">{flower}</g>')
    return [("Woody stems", branches), ("Foliage", leaves), ("Yellow flower heads", clusters)]


def polylepis_variant(seed, profile=TREE, animated=False):
    """Draw a seeded Polylepis. When animated, each generation of axes grows from its base in turn,
    the bark appears on grown wood, and the crowns open last."""
    rng = Random(seed + 1800)
    axes = branch_axes(seed, profile)
    branches, bark, canopy = [], [], []
    branch_parents = {axis.bud.id.rsplit(".", 1)[0] for axis in axes if "." in axis.bud.id}
    bark_tones = ("#a67052", "#d09a6d", "#805740", "#4d4235")
    canopy_tones = ("#465946", "#536c4e", "#637650", "#778260", "#8f986f")
    last = profile.generations - 1
    step = 1.05

    def grow(markup, kind, start, origin):
        if not animated:
            return markup
        return (f'<g class="polylepis-{kind}" style="--start:{start:.2f}s;'
                f'transform-origin:{origin[0]:.1f}px {origin[1]:.1f}px">{markup}</g>')

    for axis in axes:
        bud = axis.bud
        begins = axis.order * step + rng.uniform(0, .18) if animated else 0
        branches.append(grow(tapered_axis(axis, ("#72533f", "#805942", "#906249")[min(2, axis.order)]), "axis", begins, bud.point))
        if axis.order < last:
            for _ in range(7):
                t = rng.uniform(.10, .83)
                root = curve(bud.point, axis.bend, axis.tip, t)
                offset = rng.uniform(-.17, .17)*bud.width
                end = curve(bud.point, axis.bend, axis.tip, min(t+.22, 1))
                middle = ((root[0]+end[0])/2 + offset*1.1, (root[1]+end[1])/2)
                bark.append(grow(stem((root[0]+offset, root[1]), middle, (end[0]+offset, end[1]),
                                      rng.choice(bark_tones), round(bud.width*rng.uniform(.035,.11), 2)),
                                 "bark", begins + step * .8, root))
        has_children = bud.id in branch_parents
        if has_children and axis.order == 0:
            continue
        # Intermediate shoots keep a smaller crown where a branch continues.
        x, y = axis.tip
        offsets = (0,) if has_children else (-15, 1, 16)
        for band, dx in enumerate(offsets):
            radius = rng.uniform(12, 17) if has_children else rng.uniform(14, 24)
            cy = y-rng.uniform(4, 17)
            cx = min(318 - radius*1.13, max(2 + radius*1.13, x+dx))
            outline = []
            for j in range(16):
                phi = j*pi/8
                scale = rng.uniform(.78, 1.13)
                outline.append((cx + radius*scale*cos(phi), cy + .62*radius*scale*sin(phi)))
            clump = [f'<polygon points="{" ".join(xy(point) for point in outline)}" fill="{canopy_tones[band]}"/>']
            for _ in range(12):
                phi = rng.uniform(0, 2*pi)
                r = rng.uniform(.16,.72)*radius
                base = (cx + r*cos(phi), cy + .64*r*sin(phi))
                tip = (base[0]+rng.uniform(1.2,4.1), base[1]-rng.uniform(1.8,5.4))
                clump.append(blade(base, tip, 0, 1.5, rng.choice(canopy_tones[1:])))
            if animated:
                canopy.append(grow("".join(clump), "crown", (axis.order + 1) * step + band * .12 + .2, (cx, cy + radius * .4)))
            else:
                canopy.extend(clump)
    return [("Twisted branches", branches), ("Peeling bark", bark), ("Evergreen canopy", canopy)]


# New Polylepis forms. Each keeps the tree's three-part drawing but changes the bud rules.
MULTI_TRUNK = BranchProfile(
    (-24, -4, 17), (104, 128, 98), 14.5,
    ((-48, 44, -30, 14), (-32, 28, -12)), ((.95, .8, .6, 1), (.7, .62, 1)), .6, bend=.24,
)
WINDSWEPT = BranchProfile(
    (14,), (112,), 21,
    ((-30, 58, 24, 22), (-18, 34, 16)), ((.9, 1, .7, 1), (.6, .8, 1)), .62, bend=.2, wind=17,
)
SAPLING = BranchProfile(
    (-3,), (124,), 10.5,
    ((-46, 42, -24, 12), (-30, 26, -12)), ((1, 1, .8, 1), (.8, .8, 1)), .6, bend=.14,
)
ANCIENT = BranchProfile(
    (-12, 9), (92, 84), 27,
    ((-66, 62, -40, 22), (-42, 36, -18), (-28, 24)), ((1, 1, .8, 1), (.85, .8, .9), (.5, .5)), .66,
    bend=.32, generations=4,
)

POLYLEPIS_MOTION = """  <style>
    @keyframes polylepis-extend { from { transform: scale(.04); } to { transform: scale(1); } }
    @keyframes polylepis-peel { from { opacity: 0; } to { opacity: 1; } }
    @keyframes polylepis-leaf-out {
      from { transform: scale(.08); opacity: 0; }
      40% { opacity: 1; }
      to { transform: scale(1); opacity: 1; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .polylepis-axis { animation: polylepis-extend 1.05s cubic-bezier(.3,.6,.4,1) var(--start) both; }
      .polylepis-bark { animation: polylepis-peel .6s ease-out var(--start) both; }
      .polylepis-crown { animation: polylepis-leaf-out .9s cubic-bezier(.24,.72,.35,1) var(--start) both; }
    }
  </style>"""

POLYLEPIS_TYPES = [
    ("polylepis-multistem-12", "Polylepis multi-trunk · seed 12", "Three leaning trunks share one rootstock and an uneven crown.",
     partial(polylepis_variant, 12, MULTI_TRUNK)),
    ("polylepis-multistem-58", "Polylepis multi-trunk · seed 58", "A second multi-trunk seed with a lower, wider crown.",
     partial(polylepis_variant, 58, MULTI_TRUNK)),
    ("polylepis-windswept-9", "Windswept Polylepis · seed 9", "Every fork is biased downwind, so the crown streams to one side.",
     partial(polylepis_variant, 9, WINDSWEPT)),
    ("polylepis-windswept-42", "Windswept Polylepis · seed 42", "A windswept seed with its crown pressed into a long leeward shelf.",
     partial(polylepis_variant, 42, WINDSWEPT)),
    ("polylepis-sapling-5", "Polylepis sapling · seed 5", "A slender young trunk with short, sparse forks.",
     partial(polylepis_variant, 5, SAPLING)),
    ("polylepis-sapling-16", "Polylepis sapling · seed 16", "A second young tree with a lopsided first fork.",
     partial(polylepis_variant, 16, SAPLING)),
    ("polylepis-ancient-71", "Ancient Polylepis · seed 71", "Four generations of forks on a squat, twisted double trunk.",
     partial(polylepis_variant, 71, ANCIENT)),
    ("polylepis-ancient-90", "Ancient Polylepis · seed 90", "A broad, gnarled old tree with a domed crown.",
     partial(polylepis_variant, 90, ANCIENT)),
]

GROWING_POLYLEPIS = (
    "polylepis-generations", "Polylepis generations",
    "Each generation of forks grows from its parent in turn, then the crowns leaf out.",
    partial(polylepis_variant, 71, ANCIENT, animated=True),
)


def puya_spiral(divergence=137.5):
    """Project successive leaves and bracts from around the stalk into a side view."""
    leaves, bracts, stems = [], [], []
    tones = ("#4b6054", "#607968", "#789078", "#8f9e87", "#a9ad89")
    divergence = radians(divergence)
    for index in range(51):
        phi = index*divergence
        order = index/50
        reach = 125 - 70*order
        depth = sin(phi)
        root = (160 + 5*cos(phi), 280 - order*9)
        tip = (160 + reach*cos(phi), 266 - 83*order - reach*.37*abs(cos(phi)) + 11*depth)
        hue = tones[min(4, int((depth+1)*2))]
        mark = blade(root, tip, 21*cos(phi), 4.8 + order*2, hue)
        leaves.append((depth, mark))
    for x, length, lean in ((158, 171, -6),(188, 140, 38)):
        top = (x+lean, 280-length)
        stems.append(stem((x,280), (x+lean*.23,280-length*.55), top, "#934e3d", 6.0))
        stems.append(stem((x-1.6,279), (x+lean*.26,280-length*.55), (top[0]-1,top[1]), "#c8815d", 1.1))
        base_y = top[1]+19
        reach = 69 if x == 158 else 56
        steps = 30 if x == 158 else 24
        rear, front = [], []
        for index in range(steps):
            order = index / (steps-1)
            phi = index*divergence + (.3 if x == 158 else 1.7)
            radius = 13*(.62 + .38*sin(pi*order))*(1-order*.30)
            depth = sin(phi)
            at = (top[0] + radius*cos(phi), base_y - reach*order)
            point = (at[0] + 9*cos(phi), at[1]-11 - 3*(1-order))
            color = ("#b18750", "#c6a16a", "#dbb981", "#ecd197")[min(3, int((depth+1)*1.99))]
            shape = blade(at, point, 1.9*cos(phi), 3 + (1-order)*2.1, color)
            (rear if depth < 0 else front).append(shape)
        core = f'<path d="M{top[0]-8} {base_y+4}Q{top[0]-17} {base_y-reach*.56:.1f} {top[0]} {base_y-reach:.1f}Q{top[0]+17} {base_y-reach*.61:.1f} {top[0]+8} {base_y+4}Z" fill="#b7925d"/>'
        bracts.extend(rear[::-1] + [core] + front[::-1])
    return [("Flower stalks", stems), ("Spiral rosette leaves", [mark for _, mark in sorted(leaves)]),
            ("Helical bracts", bracts)]


PROCEDURAL_TYPES = [
    ("fern-compact", "Compact fern", "A shorter fern with five tapered fronds.", partial(fern_variant, FERN_COMPACT)),
    ("fern-full", "Full fern", "An open fan of seven densely divided fronds.", partial(fern_variant, FERN_FULL)),
    ("fern-leaning", "Leaning fern", "An asymmetric spray with the fronds leaning to one side.", partial(fern_variant, FERN_LEANING)),
    ("gynoxys-17", "Gynoxys · seed 17", "A flowering shrub with a seeded branching structure.", partial(gynoxys_variant, 17)),
    ("gynoxys-38", "Gynoxys · seed 38", "A flowering shrub with a seeded branching structure.", partial(gynoxys_variant, 38)),
    ("polylepis-24", "Polylepis · seed 24", "A seeded tree silhouette with tapered forks and an irregular canopy.", partial(polylepis_variant, 24)),
    ("polylepis-47", "Polylepis · seed 47", "A seeded tree silhouette with tapered forks and an irregular canopy.", partial(polylepis_variant, 47)),
    ("puya-spiral", "Spiral Puya", "Sword-shaped leaves and papery bracts distributed around their axes.", puya_spiral),
]

UNFURLING_FERN = (
    "fern-unfurling",
    "Fern unfurling",
    "Fronds extend one by one. Each leaflet opens after its point on the stem appears.",
    partial(fern_variant, FERN_FULL, animated=True),
)


BLOOMING_GYNOXYS = (
    "gynoxys-bloom",
    "Gynoxys bloom",
    "Yellow Gynoxys flower heads expand in staggered clusters on a seeded shrub.",
    partial(gynoxys_variant, 17, animated=True),
)

BLOOM_MOTION = """  <style>
    @keyframes gynoxys-open {
      from { transform: rotate(-18deg) scale(.12); opacity: .54; }
      to { transform: rotate(0) scale(1); opacity: 1; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .gynoxys-bloom {
        transform-origin: 0 0;
        animation: gynoxys-open .82s cubic-bezier(.24,.72,.35,1) var(--start) both;
      }
    }
  </style>"""
