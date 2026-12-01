"""Project a measured bridge into image space using a shared depth coordinate."""
from pathlib import Path
from random import Random

OUTPUT = Path(__file__).with_name("master.svg")
VANISHING_POINT = (520, 137)
# Measurements in the 1000 × 563 reference frame, at the same bridge cross-section.
DECK = ((204, 563), (824, 563))
HANDRAILS = ((194, 204), (834, 211))


def project(point, depth):
    return tuple(origin + (near - origin) * depth for origin, near in zip(VANISHING_POINT, point))


def between(a, b, fraction):
    return tuple(start + (end - start) * fraction for start, end in zip(a, b))


def position(point):
    return f"{point[0]:.2f} {point[1]:.2f}"


def line(a, b, **attributes):
    attrs = " ".join(f'{k.replace("_", "-") }="{v}"' for k, v in attributes.items())
    return f'<path d="M{position(a)}L{position(b)}" {attrs}/>'


def polygon(points, **attributes):
    attrs = " ".join(f'{k.replace("_", "-") }="{v}"' for k, v in attributes.items())
    return f'<polygon points="{" ".join(position(p) for p in points)}" {attrs}/>'


def layer(name, label, items, attrs=""):
    body = "\n    ".join(items)
    return f'  <g id="{name}" aria-label="{label}" {attrs}>\n    {body}\n  </g>'


def decking():
    random = Random(22)
    wood = ("#b9a790", "#ad9b86", "#c8b8a1", "#a3917d", "#baa991", "#c0ae99", "#a89680")
    # Equidistant rows in world space bunch together as they approach the camera horizon.
    depths = [8 / (8 + n * .79) for n in range(-4, 171)]
    parts = [polygon([VANISHING_POINT, project(DECK[1], 1.8), project(DECK[0], 1.8)], fill="#57493d")]
    horizon = [VANISHING_POINT, project(DECK[1], depths[-1]), project(DECK[0], depths[-1])]
    parts.append(polygon(horizon, fill="#a89783"))
    for near, far in zip(depths, depths[1:]):
        far_edge = tuple(project(p, far) for p in DECK)
        near_edge = tuple(project(p, near - (near - far)*.07) for p in DECK)
        parts.append(polygon([*far_edge, *reversed(near_edge)], fill=random.choice(wood)))
        if far < .23:
            continue
        for _ in range(3):
            depth = random.uniform(far, near)
            left, right = (project(p, depth) for p in DECK)
            start = random.uniform(.07, .76)
            stop = min(.97, start + random.uniform(.07, .33))
            parts.append(line(between(left, right, start), between(left, right, stop),
                              stroke=random.choice(("#6e5e50", "#ebd9bc")),
                              stroke_width=f"{.28 + depth*.66:.2f}", opacity=".62"))
    return parts


def railing(upper, lower, shade):
    far, near = .015, 1.76
    parts = [polygon([project(upper, far), project(upper, near), project(lower, near), project(lower, far)],
                     fill="#153740", opacity=".13")]
    for step in range(1, 5):
        middle = between(upper, lower, step/5)
        parts.append(line(project(middle, far), project(middle, near), stroke="#83c6d4", stroke_width="1.2", opacity=".78"))

    depths = sorted(7 / (7 + n * .62) for n in range(-5, 101))
    for index, t in enumerate(depths):
        weight = max(.40, t * (5.3 if index % 5 == 0 else 1.6))
        parts.append(line(project(upper, t), project(lower, t), stroke=shade,
                          stroke_width=f"{weight:.2f}", opacity="1" if index % 5 == 0 else ".80"))
        if index % 10 == 0 and t > .15:
            x, y = project(upper, t)
            parts.append(line((x - 10*t, 0), (x, y), stroke="#b6b3a2", stroke_width=f"{1.1 + 2.3*t:.2f}"))
    parts.extend([
        polygon([VANISHING_POINT, project((lower[0]-5, lower[1]-1), near), project((lower[0]+5, lower[1]+1), near)], fill="#188cbc"),
        polygon([VANISHING_POINT, project((upper[0], upper[1]-6), near), project((upper[0], upper[1]+6), near)], fill="#167eae"),
        line(VANISHING_POINT, project((upper[0], upper[1]-5), near), stroke="#73d7ed", stroke_width="1.9"),
    ])
    return parts


setting = [
    '<rect width="1000" height="563" fill="#abb79a"/>',
    '<path d="M0 0h1000v82L941 59 851 62 793 91 718 126 667 118 630 79 555 91 539 134 496 139 417 104 369 71 294 101 223 77 161 87 117 63 37 69 0 48Z" fill="#d0cc9f"/>',
    '<path d="M0 2 126 25 224 79 320 31 430 55 515 78 582 48 650 55 729 43 824 31 937 21 1000 5V151H0Z" fill="#839476"/>',
    '<path d="M0 45 84 45 155 80 237 63 282 83 369 87 394 124 479 137 544 125 594 93 648 89 698 109 764 75 868 71 981 51 1000 53V563H0Z" fill="#607950"/>',
    '<path d="M0 96q54-56 130-15 28-33 88-32 51-31 85 6 49 1 57 43 46 12 48 31l91 12-153 167-88 126L0 505Z" fill="#365a43"/>',
    '<path d="M0 127q31-33 68-14 45-18 69 10 80-35 112 14 50 2 77 36l-4 89-119 193L0 533Z" fill="#58744a"/>',
    '<path d="M1000 66q-56-39-119-6-34-35-87-16-50-30-90 21-62-1-68 28-78 8-111 47l196 186 91 213 188 24Z" fill="#2d5340"/>',
    '<path d="M1000 120q-81-35-122 1-48-33-109 5-41-19-81 30l88 178 91 170 133 31Z" fill="#4a714c"/>',
    '<path d="M0 459q74-25 114-96 28-35 84-88 51-30 113-53l-11 109-142 232H0Z" fill="#738566"/>',
    '<path d="M1000 374q-85-24-113-11-47-29-110-43l39 161 82 82h102Z" fill="#6d8b4a"/>',
    '<path d="M0 496q47-15 81-40 24-13 64-24l-51 57-34 74H0Z" fill="#9b9875"/>',
]
texture = Random(81)
for n in range(165):
    x = texture.uniform(0, 1000)
    y = texture.uniform(44, 540)
    center = abs(x-520)
    if y > 130 and center < y*.79:
        continue
    w = texture.uniform(2, 20)
    h = texture.uniform(1, 7)
    setting.append(f'<path d="M{x:.1f} {y:.1f}q{w*.4:.1f} {-h:.1f} {w:.1f} {-h*.5:.1f}" stroke="{texture.choice(("#a7a870", "#799062", "#2c503d"))}" opacity=".38" fill="none" stroke-linecap="round"/>')

tower = [
    '<path d="M513 142V48l10-4 5 3v98h-4V48l-8 3v93Z" fill="#b9cbd0"/>',
    '<path d="M514 120V89l5-3 8 1v5l-9 2v26Z" fill="#309ac0"/>',
    '<path d="M516 117l8-4v22l-5 4-3-4Z" fill="#c76e47"/>',
    '<path d="M517 132v-2a2 2 0 0 1 4 0v2l4 4-1 8-2-1-1 11h-2l-1-10-2 8h-2l1-12Z" fill="#e7e2d5"/>',
    '<path d="M516 144h6l-1 7-1 5h-2l-1-6-1 5h-2Z" fill="#37434a"/>',
]

parts = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 563" role="img" aria-labelledby="title description">',
    '  <title id="title">Blue footbridge in one-point perspective</title>',
    '  <desc id="description">Blue railings and repeated timber planks narrow toward a single point above a green ravine.</desc>',
    layer("setting", "Ravine and hillsides", setting),
    layer("decking", "Timber deck", decking()),
    layer("tower", "Far tower and walker", tower),
    layer("left-railing", "Left rail and wire", railing(HANDRAILS[0], DECK[0], "#3498c4")),
    layer("right-railing", "Right rail and wire", railing(HANDRAILS[1], DECK[1], "#2c89b7")),
    "</svg>",
]
OUTPUT.write_text("\n".join(parts) + "\n", encoding="utf-8")
