"""Seeded flower forms for stems, arching shrubs, and groundcover."""

from functools import partial
from math import cos, dist, pi, sin
from random import Random

from plant_geometry import ANCHOR, blade, curve, stem, xy


def pea_flower(at, side, size, color, lip):
    return (
        f'<g transform="translate({xy(at)}) scale({side*size:.2f} {size:.2f})">'
        f'<path d="M0 1C-3-2-3-9 2-12Q6-14 9-9C14-11 17-6 13-2Q7 3 0 1Z" '
        f'fill="{color}" stroke="#413b77" stroke-width=".75"/>'
        f'<path d="M1 0Q3-7 7-7Q12-6 9-3L3 1Z" fill="{lip}"/>'
        '<path d="M4-4Q6-5 8-5" fill="none" stroke="#f3e6c9" stroke-width="1" stroke-linecap="round"/>'
        '</g>'
    )


def lupine(seed, heights, spread):
    """Offset flower tiers on curved stems, tapering the youngest tiers."""
    rng = Random(seed)
    stems, foliage, far_flowers, near_flowers = [], [], [], []
    flower_colors = ("#6c63aa", "#746bbb", "#8375c2", "#62589c", "#8b7bc1")
    leaf_colors = ("#3d6955", "#537e60", "#698c65", "#8ea375")
    for index, height in enumerate(heights):
        lane = index - (len(heights)-1)/2
        base = (ANCHOR[0] + lane*5, ANCHOR[1])
        tip = (ANCHOR[0] + lane*spread + rng.uniform(-8, 8), ANCHOR[1]-height)
        control = (base[0] + lane*spread*.76 + rng.uniform(-11, 11), base[1]-height*.44)
        stems.append(stem(base, control, tip, "#526b4d", 2.5))
        stems.append(stem((base[0]+.9, base[1]-1), (control[0]+.9, control[1]), tip, "#a8ac72", .8))

        for leaf_index, t in enumerate((.16, .30, .43)):
            joint = curve(base, control, tip, t)
            side = (-1, 1)[(index+leaf_index) % 2]
            fan = (joint[0]+side*rng.uniform(18, 30), joint[1]-rng.uniform(10, 18))
            foliage.append(stem(joint, (fan[0]-side*8, joint[1]-4), fan, "#8d9c68", 1.25))
            for fan_index in range(7):
                angle = (-158+fan_index*22+side*18+rng.uniform(-6, 6))*pi/180
                length = (27-abs(fan_index-3)*3)*(1-t*.45)*rng.uniform(.83, 1.2)
                end = (fan[0]+cos(angle)*length, fan[1]+sin(angle)*length*.83)
                foliage.append(blade(fan, end, side*1.4, 6, rng.choice(leaf_colors)))
                mid = (fan[0]+(end[0]-fan[0])*.77, fan[1]+(end[1]-fan[1])*.77)
                foliage.append(stem(fan, ((fan[0]+mid[0])*.5, (fan[1]+mid[1])*.5), mid, "#adb981", .55))

        tiers = max(2, round(height/19))
        for tier in range(tiers):
            age = tier/(tiers-1)
            x, y = curve(base, control, tip, .48+.49*age)
            side = (-1, 1)[(tier+index) % 2]
            size = (1-.57*age)*min(1, height/175)*rng.uniform(.85, 1.13)
            if age > .76:
                end = (x+side*(4+3*size), y-8-3*size)
                far_flowers.append(blade((x,y), end, 1.5*side, 5*size, "#97a574"))
                near_flowers.append(blade((x,y-1), (end[0],end[1]+1), 1.5*side, 3*size, "#8277ad"))
            else:
                far_flowers.append(pea_flower((x-side*1.5, y-1.5), -side, size*.76, "#575186", "#a092c2"))
                near_flowers.append(pea_flower((x+side*1.5, y+1.7), side, size, rng.choice(flower_colors), "#c0a7de"))

    return [("Flower stems", stems), ("Palmate leaves", foliage),
            ("Back flowers and buds", far_flowers), ("Front flowers", near_flowers)]


def waxy_leaf(at, angle, size, color):
    return (
        f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f})">'
        f'<path d="M0 0C15-18 35-20 55-3C43 9 21 15 0 0Z" fill="{color}"/>'
        '<path d="M0 0C16-8 34-8 55-3C35-16 16-15 0 0Z" fill="#b5bc86" opacity=".38"/>'
        '<path d="M0 0Q24-7 52-3M12-3l8-7m1 5 10 7m3-8 8-3" fill="none" stroke="#a6ac78" '
        'stroke-width=".8" stroke-linecap="round"/>'
        '</g>'
    )


def hanging_bell(at, tilt, size, shade):
    return (
        f'<g transform="translate({xy(at)}) rotate({tilt:.1f}) scale({size:.2f})">'
        '<path d="M0-2Q-6 5-5 11L6 10Q6 4 0-2Z" fill="#8f9a63"/>'
        f'<path d="M-4 7Q-11 15-8 29Q-7 35-7 39Q0 44 8 39L7 30Q12 15 5 7Z" '
        f'fill="{shade}" stroke="#813e49" stroke-width=".65"/>'
        '<path d="M-4 12Q-8 21-5 32L-2 37Q-5 21 0 11Z" fill="#eea08a" opacity=".6"/>'
        '<path d="M-7 36Q0 39 8 36L8 39L6 44L3 41L1 45L-2 41L-5 44L-7 39Z" fill="#f3ddba"/>'
        '<path d="M-5 39Q0 41 6 39" fill="none" stroke="#b56b66" stroke-width=".7"/>'
        '</g>'
    )


def macleania(seed, tips, bells_per_cluster):
    """Grow waxy leaves off arching canes and let the flower stalks sag."""
    rng = Random(seed)
    canes, leaves, stalks, bells = [], [], [], []
    colors = ("#3e6753", "#51795e", "#5e855f", "#719469", "#8a9f73")
    flower_colors = ("#a74759", "#bf5263", "#cc5b69", "#d76c73", "#b64c5d")
    flower_step = min(.108, .28/max(1, (bells_per_cluster-1)//2))
    pending = []
    for index, tip in enumerate(tips):
        control = (ANCHOR[0]+(tip[0]-ANCHOR[0])*.19, tip[1]-46)
        canes.append(stem(ANCHOR, control, tip, "#604b3b", 5-index*.65))
        canes.append(stem((161,278), (control[0]+1,control[1]), tip, "#a48558", 1.25))
        for node in range(7):
            t = .2 + node*.12
            joint = curve(ANCHOR, control, tip, t)
            for side in (-1,1):
                angle = rng.uniform(-67,-19) if side == 1 else rng.uniform(-163,-109)
                size = rng.uniform(.71,1.17)*(1-t*.37)
                leaves.append(waxy_leaf(joint, angle, size, rng.choice(colors)))

        for row in range(bells_per_cluster):
            t = .60 + (row//2)*flower_step + rng.uniform(-.035, .035)
            x, y = curve(ANCHOR, control, tip, t)
            side = (-1, 1)[row % 2]
            joint = (x+side*rng.uniform(8,19), y+rng.uniform(11,25))
            stalks.append(stem((x,y), (joint[0],y-4), joint, "#917c58", 1.5))
            size = rng.uniform(.59,1.03)*(1-index*.045)
            tilt = -side*rng.uniform(3,15)
            pending.append((joint, tilt, size, rng.choice(flower_colors)))

    for joint, tilt, size, shade in sorted(pending, key=lambda bell: bell[0][1]):
        bells.append(hanging_bell(joint, tilt, size, shade))
    return [("Arching canes", canes), ("Glossy leaves", leaves),
            ("Hanging stalks", stalks), ("Pendant bells", bells)]


def open_gentian(at, size, angle, color):
    petals = []
    for index in range(5):
        petals.append(
            f'<g transform="rotate({index*72})">'
            f'<path d="M0 1C-3-3-5-6-3-9Q-2-12 0-13C3-12 5-10 4-6Q3-2 0 1Z" '
            f'fill="{color}" stroke="#6c78a7" stroke-width=".55"/>'
            '<path d="M0-1Q.7-5 .2-9" fill="none" stroke="#d2dbed" stroke-width=".75"/>'
            '</g>'
        )
    return (
        f'<g transform="translate({xy(at)}) scale({size:.2f} {size*.72:.2f}) rotate({angle:.1f})">'
        + "".join(petals)
        + '<circle r="3.5" fill="#eef0d8"/><circle r="1.8" fill="#d2aa55"/>'
        '</g>'
    )


def gentian_mat(seed, patches, spacing, flower_count):
    """Scatter foliage within overlapping footprints and space the flowers apart."""
    rng = Random(seed)
    bases, leaves, stalks, flowers = [], [], [], []
    points = []
    leaf_colors = ("#426047", "#567149", "#698449", "#7d9254", "#99a866")
    flower_colors = ("#8c9cce", "#a4b4df", "#becbeb", "#e0e2ee")
    for width, depth, offset_x, offset_y in patches:
        cx, cy = ANCHOR[0]+offset_x, ANCHOR[1]+offset_y
        rim = [
            (cx+cos(i*pi/9)*width*rng.uniform(.92,1), cy+sin(i*pi/9)*depth*rng.uniform(.83,1))
            for i in range(18)
        ]
        outline = []
        for index, point in enumerate(rim):
            following = rim[(index+1) % len(rim)]
            midpoint = ((point[0]+following[0])*.5, (point[1]+following[1])*.5)
            outline.append((point, midpoint))
        commands = " ".join(f"Q{xy(point)} {xy(midpoint)}" for point, midpoint in outline)
        bases.append(f'<path d="M{xy(outline[-1][1])} {commands}Z" fill="#536b47"/>')

        # The shared minimum distance keeps overlap from doubling leaf density.
        for _ in range(round(17*width*depth/spacing**2)):
            x, y = rng.uniform(-1,1), rng.uniform(-1,1)
            point = (cx+x*width, cy+y*depth)
            if x*x+y*y <= 1 and all(dist(point, occupied) >= spacing for occupied in points):
                points.append(point)

    for x, y in sorted(points, key=lambda point: point[1]):
        for side in (-1,1):
            end = (x+side*rng.uniform(3,10), y-rng.uniform(4,11))
            leaves.append(blade((x,y), end, side*.6, rng.uniform(3.3,5.3), rng.choice(leaf_colors)))

    sites = []
    for point in rng.sample(points, len(points)):
        if len(sites) == flower_count:
            break
        if any(dist(point, site) < 17 for site in sites):
            continue
        sites.append(point)
        x, y = point
        tip = (x+rng.uniform(-3.5,3.5), y-rng.uniform(10,21))
        stalks.append(stem(point, (x-1, y-8), tip, "#92a064", 1.2))
        size = rng.uniform(.48,.93)
        flowers.append(open_gentian(tip, size, rng.uniform(0,72), rng.choice(flower_colors)))

    return [("Mat footprint", bases), ("Ground leaves", leaves),
            ("Flower stalks", stalks), ("Open stars", flowers)]


FLOWERING_TYPES = [
    ("lupine-spires", "Lupine spires", "Three tall blue flower spikes above fans of narrow leaflets.",
     partial(lupine, 32, (150, 233, 199), 52)),
    ("lupine-fan", "Lupine fan", "A low fan of four flowering stems with blue-violet blooms.",
     partial(lupine, 84, (121, 171, 159, 126), 43)),
    ("macleania-arch", "Macleania arch", "Two arching evergreen canes with red bells and pale tips.",
     partial(macleania, 49, ((256, 111), (91, 144)), 6)),
    ("macleania-spray", "Macleania spray", "A spreading spray of glossy foliage and hanging red bells.",
     partial(macleania, 71, ((63, 128), (179, 88), (261, 153)), 4)),
    ("gentian-mat", "Gentian mat", "A broad, low mat of leaves with scattered pale-blue stars.",
     partial(gentian_mat, 58, ((82, 30, -44, -29), (67, 21, 62, -21)), 8.8, 14)),
    ("gentian-islets", "Gentian islets", "Small separated cushions with blue flowers and space between patches.",
     partial(gentian_mat, 13, ((44, 18, -90, -22), (49, 27, 4, -36), (37, 16, 95, -16)), 9.2, 10)),
]
