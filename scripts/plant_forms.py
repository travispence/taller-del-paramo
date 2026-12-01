"""Seeded brushes, clubmoss shoots, and orchid sprays for the SVG library."""

from functools import partial
from math import cos, pi, radians, sin
from random import Random

from plant_geometry import ANCHOR, blade, curve, stem, xy


def oreocallis(seed, heads, spread):
    """Fan three rows of curved styles out from each flowering stem."""
    rng = Random(seed)
    branches, leaves, curls, styles = [], [], [], []
    foliage = ("#49684c", "#62805c", "#789169", "#8f9b6e")
    for tip_x, tip_y, size in heads:
        tip = (tip_x, tip_y)
        control = (ANCHOR[0]+(tip_x-ANCHOR[0])*.5, tip_y+70)
        branches.append(stem(ANCHOR, control, tip, "#705d45", 4.2))
        branches.append(stem((161,279), (control[0]+1,control[1]), tip, "#a28e65", 1.1))
        for index, t in enumerate((.28, .44, .59, .74, .87)):
            x, y = curve(ANCHOR, control, tip, t)
            side = (-1, 1)[index % 2]
            angle = rng.uniform(-45,-28) if side == 1 else rng.uniform(-151,-134)
            length = rng.uniform(53,75)*size
            end = (x+length*cos(radians(angle)), y+length*sin(radians(angle)))
            leaves.append(blade((x,y), end, side*4, 32*size, rng.choice(foliage)))
            leaf_mid = (x+(end[0]-x)*.47, y+(end[1]-y)*.47+side*3)
            leaves.append(stem((x,y), leaf_mid, end, "#b1b693", .9))

        for row, openness in enumerate((.50, .78, 1)):
            for index in range(10):
                fan = (index-4.5)/4.5 + rng.uniform(-.045,.045)
                x = fan*(12+row*4)
                y = row*7+abs(fan)*5
                curl = (x+fan*(8+row*5), y-rng.uniform(15,27))
                tip = (fan*(28+spread*openness)+rng.uniform(-5,5),
                       y-rng.uniform(43,55)-18*(1-abs(fan))+(row-1)*12)
                curl_shade = rng.choice(("#ad6b75", "#ce8a94", "#e3a5ae", "#eabbba"))
                style_shade = rng.choice(("#e6d6a4", "#f5e8b9", "#dfc693"))
                base = (tip_x+x*size,tip_y+y*size)
                curl_at = (tip_x+curl[0]*size,tip_y+curl[1]*size)
                style_tip = (tip_x+tip[0]*size,tip_y+tip[1]*size)
                first = (base[0]+fan*3*size, base[1]-32*size)
                second = (curl_at[0]+fan*10*size, curl_at[1]-9*size)
                curls.append(
                    f'<path d="M{xy(base)}C{xy(first)} {xy(second)} {xy(curl_at)}" fill="none" '
                    f'stroke="{curl_shade}" stroke-width="{3*size:.2f}" stroke-linecap="round"/>'
                )
                first = (base[0]+fan*26*size,base[1]-3*size)
                second = (style_tip[0]-fan*9*size,style_tip[1]+21*size)
                styles.append(
                    f'<path d="M{xy(base)}C{xy(first)} {xy(second)} {xy(style_tip)}" fill="none" '
                    f'stroke="{style_shade}" stroke-width="{1.55*size:.2f}" stroke-linecap="round"/>'
                    f'<circle cx="{style_tip[0]:.1f}" cy="{style_tip[1]:.1f}" r="{2.4*size:.2f}" fill="#d5ae63"/>'
                )

    return [("Woody stems", branches), ("Leathery leaves", leaves),
            ("Pink curls", curls), ("Cream styles", styles)]


CLUBMOSS_GREEN = ("#46543a", "#61744b", "#738658", "#899562", "#b9b485")
CLUBMOSS_COPPER = ("#603d47", "#784953", "#8f5560", "#a76870", "#c38985")


def clubmoss(seed, shoots, palette, creeping_stems=False):
    """Draw the visible shoots in depth order, with overlapping appressed leaves."""
    rng = Random(seed)
    rear, front = [], []
    rear_bases, front_bases = [], []

    for x_offset, depth, height, lean, radius in sorted(shoots, key=lambda shoot: -shoot[1]):
        base_x, base_y = ANCHOR[0]+x_offset, ANCHOR[1]-depth
        height *= rng.uniform(.95,1.05)
        radius *= rng.uniform(.92,1.07)
        tip_x, tip_y = base_x+lean, base_y-height
        shoulder_y = tip_y+radius*1.52
        body = (
            f'<path d="M{xy((base_x-.55*radius,base_y))}'
            f'C{xy((base_x-.83*radius,base_y-height*.29))} '
            f'{xy((tip_x-1.05*radius,tip_y+height*.37))} {xy((tip_x-.86*radius,shoulder_y))}'
            f'Q{xy((tip_x-.67*radius,tip_y))} {xy((tip_x,tip_y))}'
            f'Q{xy((tip_x+.69*radius,tip_y))} {xy((tip_x+.86*radius,shoulder_y))}'
            f'C{xy((tip_x+1.05*radius,tip_y+height*.37))} '
            f'{xy((base_x+.83*radius,base_y-height*.29))} {xy((base_x+.55*radius,base_y))}'
            f'Z" fill="{palette[0]}"/>'
        )
        leaves = []
        rows = max(5, round(height/max(5.25, radius*.44)))
        for row in range(rows):
            t = (row+.85)/rows
            center_x, center_y = base_x+lean*t*t, base_y-height*t
            cap = min(1, (1-t)*height/(radius*1.48))
            collar = radius*(.71+.29*sin(pi*t))*(.28+.72*cap)
            for rank in range(3):
                # The staggered rows wrap around the visible half of the shoot.
                a = (rank-1.22+(row%2)*.44)*pi/3
                facing = cos(a)
                x = center_x+sin(a)*collar*.86
                y = min(base_y, center_y+facing*collar*.19)
                leaf_length = min(y-tip_y, radius*rng.uniform(.90,1.21)*(.56+.44*cap))
                end = (x+(center_x-x)*.20+lean*leaf_length/height, y-leaf_length)
                width = collar*(.40+.29*facing)
                color = rng.choice(palette[1:4]) if facing>.58 else palette[1]
                leaves.append(blade((x,y),end,-.07*width,width,color))
        layer, bases = (rear,rear_bases) if depth >= 14 else (front,front_bases)
        layer.append(
            f'<g>{body}<g stroke="{palette[4]}" stroke-opacity=".52" stroke-width=".56" stroke-linejoin="round">'
            + "".join(leaves) + "</g></g>"
        )
        bases.append((base_x,base_y))

    layers = [("Rear shoots", rear), ("Front shoots", front)]
    if creeping_stems:
        basal = []
        for bases in (rear_bases, front_bases):
            bases.sort()
            split = len(bases)//2
            for cluster in (bases[:split], bases[split:]):
                for start, end in zip(cluster, cluster[1:]):
                    middle = ((start[0]+end[0])*.5, min(281, max(start[1],end[1])+rng.uniform(2,9)))
                    basal.append(stem(start, middle, end, palette[0], 4.7))
                    basal.append(stem(start, (middle[0],middle[1]-1.7), end, palette[2], 1.25))
        layers.insert(0, ("Low stems", basal))
    return layers


# Horizontal offset, depth, visible height, lean, and radius in SVG units.
GREEN_SHOOTS = (
    (-60,20,112,-26,14), (-43,23,152,-20,17), (-11,31,181,-12,19),
    (25,29,174,4,19), (54,20,141,16,17), (77,16,100,12,13),
    (-57,6,69,-15,13), (-22,4,126,-10,18), (17,10,59,0,11), (47,1,121,12,19),
)
COPPER_SHOOTS = (
    (-77,22,152,-17,8), (-48,38,179,-13,8), (-23,44,204,-4,9),
    (8,29,169,8,10), (37,27,185,16,9), (62,33,155,10,8),
    (-96,13,90,-26,6), (-61,10,108,-15,7), (-21,2,121,-19,8),
    (19,5,141,8,8), (66,9,128,13,8), (93,1,85,22,6),
)


ORCHID_VIOLET = ("#a4539f", "#b960b1", "#c773bf", "#de9bd4", "#f1bddd")
ORCHID_IVORY = ("#af7a79", "#d6b7a0", "#e9cfaa", "#f3e6c7", "#f6edda")


def orchid_flower(at, size, angle, palette, narrow):
    petals = []
    for index, rotation in enumerate((-71, 0, 71, 145, 215)):
        width = narrow*(.75 if index in (1,3,4) else 1)
        petals.append(
            f'<g transform="rotate({rotation}) scale({width:.2f} 1)">'
            f'<path d="M0 3C-7-3-15-23-2-34C10-32 13-12 0 3Z" fill="{palette[index%3+1]}"/>'
            f'<path d="M0 1Q3-13-1-29" fill="none" stroke="{palette[3]}" stroke-width=".9"/>'
            '</g>'
        )
    fringe = []
    for index in range(39):
        angle_on_lip = .10*pi+index*.80*pi/38
        scallop = (1,.82,.91,.82)[index%4]
        fringe.append((15.2*cos(angle_on_lip)*scallop,3+13.4*sin(angle_on_lip)*scallop))
    rim = " ".join(xy(point) for point in fringe[1:])
    return (
        f'<g transform="translate({xy(at)}) rotate({angle:.1f}) scale({size:.2f})">'
        + "".join(petals)
        + f'<path d="M-4-3Q8-5 {xy(fringe[0])}L{rim}Q-10-1-4-3Z" '
        f'fill="{palette[4]}" stroke="{palette[0]}" stroke-width=".65"/>'
        '<path d="M-4 0Q0-4 4 0L3 6Q0 10-3 6Z" fill="#d5a94c"/>'
        '<path d="M-.8 0L-.8 5" stroke="#f4da8b" stroke-width="1.1" stroke-linecap="round"/>'
        '</g>'
    )


def epidendrum(seed, sprays, palette, narrow):
    """Project flowers from shallow rings, then paint the nearer blooms last."""
    rng = Random(seed)
    stems, leaves, stalks, flowers = [], [], [], []
    sites = []
    for tip_x, tip_y, count, width in sprays:
        tip = (tip_x,tip_y)
        control = (ANCHOR[0]+(tip_x-ANCHOR[0])*.27,tip_y+72)
        stems.append(stem(ANCHOR, control, tip, "#685146", 3.4))
        stems.append(stem((161,279), (control[0]+.8,control[1]), tip, "#a58165", .85))
        for index, t in enumerate((.19,.31,.45,.61,.76)):
            x, y = curve(ANCHOR,control,tip,t)
            side = (-1,1)[index%2]
            width_factor = 1-t*.52
            end = (x+side*rng.uniform(24,53)*width_factor,y-rng.uniform(30,55)*width_factor)
            color = rng.choice(("#4c7057", "#668960", "#82996c", "#92a577"))
            leaves.append(blade((x,y),end,5*side,17*width_factor,color))
            vein = (x+(end[0]-x)*.48,y+(end[1]-y)*.48)
            leaves.append(stem((x,y),vein,end,"#adc093",.72))

        phase = rng.uniform(0,1)
        for index in range(count):
            theta = 2*pi*index/count + phase
            back = sin(theta)
            x = tip_x+cos(theta)*width*rng.uniform(.65,1.05)
            y = tip_y+back*18+rng.uniform(-13,5)
            base = (tip_x,tip_y+12+rng.uniform(0,10))
            stalks.append(stem(base,(x,base[1]-14),(x,y),palette[0],2.3))
            size = rng.uniform(.53,.75)*(1+.18*back)
            angle = rng.uniform(-29,29)
            sites.append(((x,y),size,angle))
        for index in range(3):
            x = tip_x+index*6-6
            y = tip_y-rng.uniform(24,35)
            stalks.append(stem(tip,(x+3,y+11),(x,y),palette[0],1.6))
            stalks.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="3" ry="5.9" fill="{palette[1]}"/>')

    for at, size, angle in sorted(sites,key=lambda site: site[0][1]):
        flowers.append(orchid_flower(at,size,angle,palette,narrow))
    return [("Canes", stems), ("Lanceolate leaves", leaves),
            ("Flower stalks and buds", stalks), ("Fringed flowers", flowers)]


STRUCTURAL_TYPES = [
    ("oreocallis-fan", "Oreocallis fan", "A wide pink-and-cream flowering brush above broad leaves.",
     partial(oreocallis, 83, ((159,116,1),), 67)),
    ("oreocallis-spray", "Oreocallis spray", "Two offset brushes of creamy styles and pink curls.",
     partial(oreocallis, 47, ((196,112,.83),(108,153,.69)), 38)),
    ("clubmoss-green", "Green clubmoss", "A tight tuft of rounded, upright shoots clothed in overlapping leaves.",
     partial(clubmoss, 59, GREEN_SHOOTS, CLUBMOSS_GREEN)),
    ("clubmoss-copper", "Copper clubmoss", "Slender reddish shoots rise from curved stems close to the ground.",
     partial(clubmoss, 26, COPPER_SHOOTS, CLUBMOSS_COPPER, creeping_stems=True)),
    ("epidendrum-violet", "Violet Epidendrum", "A rounded spray of purple orchids with fringed pale lips.",
     partial(epidendrum, 12, ((161,96,7,57),), ORCHID_VIOLET, .99)),
    ("epidendrum-ivory", "Ivory Epidendrum", "Two offset sprays of pale, narrow-petaled orchids.",
     partial(epidendrum, 68, ((120,123,4,36),(207,84,5,42)), ORCHID_IVORY, .68)),
]
