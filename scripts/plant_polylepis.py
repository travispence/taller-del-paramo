"""Contorted Polylepis: sinuous, kinked, reclining, and leaning growth habits.

Each axis grows in short steps. Its curvature follows a correlated random walk, so bends persist
and reverse into S-curves. At each step a gravitropic pull turns it toward a target heading, its
own weight bends long, leaning limbs further down, and the ground pushes it back up, which makes
a fallen trunk arch and touch down again. Occasional sympodial elbows turn the axis sharply, as
happens when a side shoot takes over from a lost leader. Horizontal limbs send up vertical
reiterated shoots, and other branches fork at an angle.

Headings are degrees from vertical, positive to the right. Coordinates are built around a root at
(0, 0) and then fitted into the 320 × 320 plant frame with the ground at y = 280.
"""

from dataclasses import dataclass
from functools import partial
from math import cos, pi, radians, sin
from random import Random

from plant_geometry import blade, xy


@dataclass(frozen=True)
class Habit:
    trunks: tuple                 # (start heading, length, base width) for each stem from the root
    trunk_target: float = 0       # heading that the trunks are pulled toward
    trunk_pull: float = .04       # gravitropic strength on trunks
    branch_pull: float = .07      # gravitropic strength on branches, toward vertical
    recovery: float = 0           # extra pull toward vertical near each tip (hockey-stick tips)
    persistence: float = .86      # how long a bend lasts
    wobble: float = 2.0           # degrees of new bend per step
    sag: float = 0                # weight bending leaning limbs toward the ground
    kink_chance: float = .02      # chance of a sympodial elbow at each step
    kink: tuple = (25, 55)
    sprout_every: float = 42      # mean distance between branches
    reiterate: float = .6         # chance that a near-horizontal limb sends up a vertical shoot
    fork: tuple = (24, 52)
    taper: float = .62
    depth: int = 3
    crown: float = 1.0
    twist: float = 0              # spiral wrap of the bark strips
    step: float = 5.0


@dataclass
class Axis:
    points: list                  # (x, y, width, heading)
    depth: int
    tip_crown: bool


def grow(habit, rng):
    queue = [((0.0, 0.0), heading + rng.uniform(-5, 5), length * rng.uniform(.92, 1.08), width, 0)
             for heading, length, width in habit.trunks]
    axes = []
    while queue:
        (x, y), heading, length, width, depth = queue.pop(0)
        steps = max(3, int(length / habit.step))
        bend = 0.0
        points = [(x, y, width, heading)]
        next_sprout = habit.sprout_every * rng.uniform(.5, 1.2)
        travelled = 0.0
        children = 0
        trunk = depth == 0
        target = habit.trunk_target if trunk else 0
        pull = habit.trunk_pull if trunk else habit.branch_pull
        for i in range(1, steps + 1):
            u = i / steps
            bend = habit.persistence * bend + rng.gauss(0, habit.wobble)
            # Near the tip, recovery swings the goal from the lean back toward vertical.
            goal = target * (1 - min(1, habit.recovery * 6 * u * u))
            heading += bend + pull * (goal - heading)
            if habit.sag:
                heading += habit.sag * (length * u / 100) * sin(radians(heading))
            if rng.random() < habit.kink_chance:
                # A sympodial elbow, usually back toward the light rather than further over.
                sign = -1 if heading > 0 and rng.random() < .65 else 1 if heading < 0 and rng.random() < .65 else rng.choice((-1, 1))
                heading += sign * rng.uniform(*habit.kink)
                bend *= .2
            heading = max(-150, min(150, heading))
            x += sin(radians(heading)) * habit.step
            y -= cos(radians(heading)) * habit.step
            w = width * (1 - .66 * u) * (1.35 - .35 * min(1, u * 8) if trunk else 1)
            if y > -w * .45:
                # The ground props the limb up; a descending limb rebounds into an arch.
                y = -w * .45
                if abs(heading) > 88:
                    heading = (1 if heading > 0 else -1) * rng.uniform(62, 80)
                    bend = 0
            points.append((x, y, w, heading))
            travelled += habit.step
            if depth < habit.depth and travelled >= next_sprout and u < .92:
                next_sprout += habit.sprout_every * rng.uniform(.6, 1.4)
                flat = 50 < abs(heading) < 130
                if flat and rng.random() < habit.reiterate:
                    child_heading = rng.uniform(-18, 18) + heading * .08
                    child_length = length * habit.taper * rng.uniform(.6, 1.05)
                else:
                    child_heading = heading + rng.choice((-1, 1)) * rng.uniform(*habit.fork)
                    child_length = length * (1 - u * .5) * habit.taper * rng.uniform(.65, 1.1)
                queue.append(((x, y), child_heading, child_length, w * rng.uniform(.5, .7), depth + 1))
                children += 1
        axes.append(Axis(points, depth, children == 0 or depth > 0))
    return axes


def crown_sites(axes, habit, rng):
    sites = []
    for axis in axes:
        if not axis.tip_crown:
            continue
        x, y, _, _ = axis.points[-1]
        sites.append((x, y - rng.uniform(2, 8), rng.uniform(13, 22) * habit.crown))
        if axis.depth and len(axis.points) > 8 and rng.random() < .7:
            x, y, _, _ = axis.points[int(len(axis.points) * rng.uniform(.6, .8))]
            sites.append((x, y - 4, rng.uniform(9, 15) * habit.crown))
    return sites


def fit(axes, sites):
    """Scale and centre the tree so it stands on the ground at (160, 280) inside the frame."""
    xs = [p[0] for a in axes for p in a.points] + [s[0] - s[2] * 1.2 for s in sites] + [s[0] + s[2] * 1.2 for s in sites]
    ys = [p[1] for a in axes for p in a.points] + [s[1] - s[2] * .75 for s in sites]
    left, right, top = min(xs), max(xs), min(ys)
    scale = min(1.0, 296 / (right - left), 258 / -top if top < 0 else 1)
    shift = 160 - (left + right) / 2 * scale
    place = lambda x, y: (shift + x * scale, 280 + y * scale)
    for axis in axes:
        axis.points = [(*place(x, y), w * scale, h) for x, y, w, h in axis.points]
    return [(*place(x, y), r * scale) for x, y, r in sites], scale


def smooth(points, factor=3):
    """Catmull-Rom resampling keeps elbows rounded instead of faceted."""
    out = []
    for i in range(len(points) - 1):
        p0, p1, p2, p3 = points[max(0, i - 1)], points[i], points[i + 1], points[min(len(points) - 1, i + 2)]
        for k in range(factor):
            t = k / factor
            out.append(tuple(.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t
                                   + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t ** 3) for j in range(3)))
    out.append(points[-1][:3])
    return out


def offset_line(samples, fraction_of):
    """Points displaced across the limb by a share of its half-width; `fraction_of(i)` may vary."""
    line = []
    for i, (x, y, w) in enumerate(samples):
        a = samples[max(0, i - 1)]
        b = samples[min(len(samples) - 1, i + 1)]
        dx, dy = b[0] - a[0], b[1] - a[1]
        norm = (dx * dx + dy * dy) ** .5 or 1
        nx, ny = -dy / norm, dx / norm
        if ny < 0:                                  # make the normal point down the page
            nx, ny = -nx, -ny
        f = fraction_of(i)
        line.append((x + nx * w * .5 * f, y + ny * w * .5 * f))
    return line


def band(samples, lower, upper):
    one = offset_line(samples, lambda i: lower)
    two = offset_line(samples, lambda i: upper)
    return " ".join(xy(p) for p in one + two[::-1])


def contorted_polylepis(seed, habit):
    rng = Random(seed)
    axes = grow(habit, rng)
    sites, scale = fit(axes, crown_sites(axes, habit, rng))
    bark_tones = ("#c27449", "#d99466", "#a65d3d", "#e6b083", "#c27449", "#8e8276")
    wood, bark, moss = [], [], []
    for axis in sorted(axes, key=lambda a: -a.points[0][2]):
        points = [p[:3] for p in axis.points]
        if axis.depth and len(points) > 1:
            # Start a branch inside its parent so the joint has no square stub.
            (x0, y0, w0), (x1, y1, _) = points[0], points[1]
            d = ((x1 - x0) ** 2 + (y1 - y0) ** 2) ** .5 or 1
            points.insert(0, (x0 - (x1 - x0) / d * w0 * .9, y0 - (y1 - y0) / d * w0 * .9, w0))
        samples = smooth(points)
        if len(samples) < 3:
            continue
        # Round the tip: the last stretch narrows to a blunt point.
        n = len(samples)
        samples = [(x, y, w * (1 - .7 * max(0, (i / (n - 1) - .82) / .18))) for i, (x, y, w) in enumerate(samples)]
        tip = samples[-1]
        wood.append(f'<polygon points="{band(samples, -1, 1)}" fill="#9a5a3c"/>'
                    f'<circle cx="{tip[0]:.1f}" cy="{tip[1]:.1f}" r="{tip[2] * .5:.2f}" fill="#9a5a3c"/>')
        wood.append(f'<polygon points="{band(samples, .25, 1)}" fill="#6d4232"/>')       # shaded underside
        wood.append(f'<polygon points="{band(samples, -.85, -.45)}" fill="#c98763" opacity=".8"/>')
        mean_width = sum(s[2] for s in samples) / len(samples)
        strips = max(1, round(mean_width / 2.6))
        for k in range(strips):
            base = rng.uniform(-.75, .75)
            phase = rng.uniform(0, 2 * pi)
            if habit.twist:
                frac = lambda i, base=base, phase=phase: .8 * sin(phase + i * habit.twist)
            else:
                frac = lambda i, base=base, phase=phase: base + .12 * sin(phase + i * .3)
            line = offset_line(samples, frac)
            segments = []
            for i in range(len(line) - 1):
                if habit.twist and cos(phase + i * habit.twist) < 0:
                    continue                         # this part of the spiral is behind the limb
                segments.append(f"M{xy(line[i])}L{xy(line[i + 1])}")
            if not segments:
                continue
            dash = f'{rng.uniform(4, 18):.0f} {rng.uniform(4, 14):.0f}'
            width = max(.4, mean_width * rng.uniform(.05, .13))
            bark.append(f'<path d="{"".join(segments)}" fill="none" stroke="{rng.choice(bark_tones)}" '
                        f'stroke-width="{width:.2f}" stroke-dasharray="{dash}" stroke-linecap="round"/>')
        # Moss collects on the upper side of limbs that run close to horizontal.
        for (x, y, w, heading) in axis.points[::2]:
            if 52 < abs(heading) < 128 and w > 2.5 and rng.random() < .45:
                for _ in range(rng.randint(1, 3)):
                    moss.append(f'<ellipse cx="{x + rng.uniform(-w, w) * .6:.1f}" cy="{y - w * .42:.1f}" '
                                f'rx="{w * rng.uniform(.25, .5):.1f}" ry="{w * rng.uniform(.1, .2):.1f}" '
                                f'fill="{rng.choice(("#7d9a3e", "#93ac4c", "#6c8a36"))}"/>')
    canopy_tones = ("#3f5442", "#4b6449", "#5a714f", "#6c7f59", "#87926a")
    back, front = [], []
    for index, (cx, cy, radius) in enumerate(sorted(sites, key=lambda s: s[1])):
        outline = []
        for j in range(18):
            phi = j * pi / 9
            r = radius * rng.uniform(.74, 1.14)
            outline.append((cx + r * cos(phi), cy + .62 * r * sin(phi)))
        clump = [f'<polygon points="{" ".join(xy(p) for p in outline)}" fill="{canopy_tones[index % 3]}"/>']
        for _ in range(int(radius * .9)):
            phi = rng.uniform(0, 2 * pi)
            r = rng.uniform(.1, .78) * radius
            base = (cx + r * cos(phi), cy + .6 * r * sin(phi))
            clump.append(blade(base, (base[0] + rng.uniform(1, 4), base[1] - rng.uniform(1.5, 5)), 0, 1.4,
                               rng.choice(canopy_tones[1:])))
        (front if rng.random() < .35 else back).append("".join(clump))
    return [("Rear crowns", back), ("Contorted wood", wood), ("Peeling bark", bark), ("Moss", moss), ("Front crowns", front)]


RECLINING = Habit(((76, 230, 30),), trunk_target=84, trunk_pull=.05, branch_pull=.09, sag=.32, wobble=1.6,
                  sprout_every=34, reiterate=.9, taper=.6, kink_chance=.015, crown=1.05)
ARCHED = Habit(((34, 300, 22), (-30, 120, 12)), trunk_target=55, trunk_pull=.015, sag=1.9, wobble=1.1,
               sprout_every=46, reiterate=.9, taper=.5, crown=.95)
LEANING = Habit(((47, 250, 16), (38, 205, 12), (56, 150, 9)), trunk_target=46, trunk_pull=.12, recovery=.16,
                wobble=1.5, sprout_every=52, reiterate=.3, fork=(18, 40), taper=.5, depth=2, crown=.8)
ZIGZAG = Habit(((-6, 230, 12), (20, 190, 9)), trunk_pull=.07, branch_pull=.07, wobble=.5, persistence=.6,
               kink_chance=.11, kink=(38, 72), sprout_every=62, reiterate=.4, fork=(34, 62), taper=.6, crown=.75, step=6)
SERPENTINE = Habit(((6, 250, 17),), trunk_pull=.025, branch_pull=.05, persistence=.94, wobble=2.6,
                   sprout_every=40, reiterate=.6, taper=.6, crown=.95)
CORKSCREW = Habit(((-10, 210, 20), (14, 190, 15)), trunk_pull=.035, persistence=.93, wobble=2.2,
                  sprout_every=44, reiterate=.5, taper=.58, twist=.42, crown=.95)

CONTORTED_TYPES = [
    ("polylepis-reclining-11", "Reclining Polylepis · seed 11", "A fallen trunk lies along the ground and sends up a row of sinuous stems.",
     partial(contorted_polylepis, 11, RECLINING)),
    ("polylepis-reclining-40", "Reclining Polylepis · seed 40", "A reclining giant whose trunk lifts into a low arch before it rests again.",
     partial(contorted_polylepis, 40, RECLINING)),
    ("polylepis-arched-40", "Arched Polylepis · seed 40", "A heavy limb bows over, touches down, and runs on along the ground.",
     partial(contorted_polylepis, 40, ARCHED)),
    ("polylepis-arched-64", "Arched Polylepis · seed 64", "A broad rainbow arch with upright shoots along its crest.",
     partial(contorted_polylepis, 64, ARCHED)),
    ("polylepis-leaning-40", "Leaning Polylepis · seed 40", "Stems lean steeply together, then curve back upward at their tips.",
     partial(contorted_polylepis, 40, LEANING)),
    ("polylepis-leaning-28", "Leaning Polylepis · seed 28", "A low-angled leaning stand with long, nearly horizontal limbs.",
     partial(contorted_polylepis, 28, LEANING)),
    ("polylepis-zigzag-55", "Zig-zag Polylepis · seed 55", "Stems turn sharply at sympodial elbows.",
     partial(contorted_polylepis, 55, ZIGZAG)),
    ("polylepis-zigzag-3", "Zig-zag Polylepis · seed 3", "An upright stem with a right-angled side limb.",
     partial(contorted_polylepis, 3, ZIGZAG)),
    ("polylepis-serpentine-40", "Serpentine Polylepis · seed 40", "A trunk snakes up, over, and down in one long S-curve.",
     partial(contorted_polylepis, 40, SERPENTINE)),
    ("polylepis-serpentine-28", "Serpentine Polylepis · seed 28", "A low, wandering trunk that runs sideways before it rises.",
     partial(contorted_polylepis, 28, SERPENTINE)),
    ("polylepis-corkscrew-21", "Corkscrew Polylepis · seed 21", "Bark strips spiral around two twisting, crossing trunks.",
     partial(contorted_polylepis, 21, CORKSCREW)),
    ("polylepis-corkscrew-3", "Corkscrew Polylepis · seed 3", "A twisted pair of trunks with a looping limb.",
     partial(contorted_polylepis, 3, CORKSCREW)),
]
