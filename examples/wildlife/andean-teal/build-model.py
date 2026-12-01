"""Sculpt the adult Andean teal and write the standalone glTF 2.0 binary."""
import argparse
import json
import struct
from pathlib import Path

import numpy as np

from teal_motion import FOOT_PIVOTS, HEAD_PIVOT, LEG_PIVOTS, SIDES, WING_PIVOTS, animations

TAU = 2 * np.pi
PARTS = []
DETAIL = "preview"
MATERIALS = [
    {"name": "Plumage", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.94}},
    {"name": "Speculum", "pbrMetallicRoughness": {"metallicFactor": 0.18, "roughnessFactor": 0.42}},
    {"name": "Bill and feet", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.64}},
    {"name": "Eye", "pbrMetallicRoughness": {"metallicFactor": 0, "roughnessFactor": 0.24}},
]


def unit(v):
    return v / np.maximum(1e-12, np.linalg.norm(v, axis=-1, keepdims=True))


def smooth(low, high, value):
    t = np.clip((value - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, weight):
    weight = np.asarray(weight)[..., None]
    return np.asarray(a) * (1 - weight) + np.asarray(b) * weight


def ellipsoid(p, centre, radius):
    q = p - centre
    d = np.linalg.norm(q / radius, axis=-1)
    gradient = np.linalg.norm(q / np.square(radius), axis=-1)
    return d * (d - 1) / np.maximum(gradient, 1e-9)


def blend(a, b, smoothing):
    h = np.maximum(smoothing - np.abs(a - b), 0) / smoothing
    return np.minimum(a, b) - h * h * smoothing / 4


TORSO = np.array([-.35, .27, 0])
TORSO_RADIUS = np.array([1.51, .65, .67])
HEAD = np.array([.96, 1.352, 0])
HEAD_RADIUS = np.array([.495, .494, .386])


def body_field(p):
    torso = ellipsoid(p, TORSO, TORSO_RADIUS)
    rump = ellipsoid(p, (-1.42, .24, 0), (.455, .359, .44))
    chest = ellipsoid(p, (.61, .35, 0), (.59, .68, .525))
    neck = p.copy()
    neck[..., 0] -= .199 * (p[..., 1] - .94)
    neck = ellipsoid(neck, (.737, .93, 0), (.361, .548, .313))
    head = ellipsoid(p, HEAD, HEAD_RADIUS)
    return blend(blend(blend(blend(torso, rump, .18), chest, .18), neck, .235), head, .13)


def surface_net(field, low, high, step):
    """Average the zero crossings in each grid cell and stitch neighboring cells."""
    offsets = np.array([(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    axes = [np.arange(a, b + step, step) for a, b in zip(low, high)]
    values = field(np.stack(np.meshgrid(*axes, indexing="ij"), axis=-1))
    shape = np.array(values.shape) - 1
    corners = np.stack([
        values[i:i + shape[0], j:j + shape[1], k:k + shape[2]] for i, j, k in offsets
    ], axis=-1)
    cells = np.argwhere(np.any(corners < 0, axis=-1) & np.any(corners >= 0, axis=-1))
    samples = corners[tuple(cells.T)]
    points = np.zeros_like(cells, dtype=float)
    crossings = np.zeros(len(cells))
    for a in range(8):
        for b in range(a + 1, 8):
            if np.count_nonzero(offsets[a] != offsets[b]) != 1:
                continue
            mask = (samples[:, a] < 0) != (samples[:, b] < 0)
            f = samples[mask, a] / (samples[mask, a] - samples[mask, b])
            points[mask] += offsets[a] + f[:, None] * (offsets[b] - offsets[a])
            crossings[mask] += 1

    cell_index = np.full(shape, -1)
    cell_index[tuple(cells.T)] = np.arange(len(cells))
    faces = []
    basis = np.eye(3, dtype=int)
    for axis, along in enumerate(basis):
        following = values[tuple((cells + along).T)]
        before = samples[:, 0] < 0
        mask = before != (following < 0)
        edge = cells[mask]
        a, b = basis[(axis + 1) % 3], basis[(axis + 2) % 3]
        quad = np.stack([cell_index[tuple(c.T)] for c in (edge, edge - a, edge - a - b, edge - b)], axis=1)
        assert (quad >= 0).all()
        quad[~before[mask]] = quad[~before[mask]][:, ::-1]
        faces.extend([quad[:, [0, 1, 2]], quad[:, [0, 2, 3]]])

    points = np.asarray(low) + (cells + points / crossings[:, None]) * step
    delta = np.eye(3) * .001
    normals = unit(np.stack([field(points + d) - field(points - d) for d in delta], axis=-1))
    return points, np.concatenate(faces), normals


def mottles(u, v, width, length, seed):
    """Staggered feather centres with varied positions, shapes and tones."""
    row = np.floor(v)
    u = u + .5 * (row % 2) + .1 * np.sin(row * 1.17)
    col = np.floor(u)
    variance = np.sin(col * 69.23 + row * 123.51 + seed)
    offset_u = (u % 1 - .5) + variance * .12
    offset_v = (v % 1 - .54) + np.cos(variance * 31) * .12
    taper = width * (1 + .16 * variance + .32 * offset_v)
    distance = np.hypot(offset_u / taper, offset_v / length)
    return (1 - smooth(.54, 1.13, distance)) * (.82 + .18 * variance)


def plumage(points):
    x, y, z = points.T
    head = smooth(.80, 1.24, y)
    crown = smooth(1.39, 1.78, y)
    side = smooth(-.26, .16, y) * (1 - smooth(.36, .81, y))
    chest = smooth(.12, .96, x)
    dorsal = smooth(.36, .85, y)
    body_base = mix((136, 124, 107), (177, 157, 130), side * .92 + (1 - side) * chest * .65)
    body_base = mix(body_base, (91, 78, 65), dorsal * (1 - chest * .84))
    angle = np.arctan2(z, y - .30)
    wing_side_spots = mottles(angle * 16 / TAU, x * 5.1 + y * .8, .38, .44, 4)
    chest_u = np.arctan2(z, x - .58) * 20 / TAU
    chest_spots = mottles(chest_u * 1.12 + .22 * np.sin(y * 15),
                         y * 8.5 + .2 * np.sin(z * 14), .39, .41, 18)
    body_spots = (wing_side_spots * (1 - chest) + chest_spots * chest) * smooth(-.22, .18, y)
    body_colour = mix(body_base, (56, 45, 38), body_spots * (.39 + .53 * chest + .11 * dorsal))

    azimuth = np.arctan2(z, (x - HEAD[0]) * .88)
    latitude = np.arcsin(np.clip((y - HEAD[1]) / HEAD_RADIUS[1], -1, 1))
    head_spots = mottles(azimuth * 38 / TAU + .35 * np.sin(z * 16), latitude * 6.0, .26, .34, 22)
    head_base = mix((111, 97, 84), (79, 66, 56), crown)
    head_colour = mix(head_base, (46, 40, 35), head_spots * .89)
    grain = (np.sin(121 * x + 54 * z) * np.sin(168 * y - 21 * x) + np.sin(50 * z + 72 * y)) * 2.8
    return mix(body_colour, head_colour, head) + grain[:, None]


def add(name, points, faces, normals, colours, material=0, opened=None):
    colour = np.broadcast_to(colours, points.shape).copy()
    PARTS.append((name, points, faces, normals, colour, material, opened))


def loft(ring, steps, sides, colours):
    """Close a ring sweep at both ends and smooth its outward-facing normals."""
    if DETAIL == "game":
        steps = max(5, round(steps * .31))
        sides = max(6, round(sides * .40))
    if DETAIL == "flock":
        steps = max(3, round(steps * .18))
        sides = max(4, round(sides * .26))
    if DETAIL == "canvas":
        steps = max(3, round(steps * .12))
        sides = max(4, round(sides * .20))
    u = np.repeat(np.linspace(0, 1, steps + 1)[1:-1], sides)
    angle = np.tile(np.arange(sides) * TAU / sides, steps - 1)
    rings = ring(u, angle)
    points = np.vstack((ring(np.array([0.]), np.array([0.])), rings, ring(np.array([1.]), np.array([0.]))))
    ids = np.arange(1, 1 + len(u)).reshape(-1, sides)
    next_ids = np.roll(ids, -1, axis=1)
    faces = np.vstack((
        np.stack((ids[0] * 0, next_ids[0], ids[0]), axis=-1),
        np.stack((ids[:-1], next_ids[:-1], ids[1:]), axis=-1).reshape(-1, 3),
        np.stack((next_ids[:-1], next_ids[1:], ids[1:]), axis=-1).reshape(-1, 3),
        np.stack((ids[-1], next_ids[-1], ids[-1] * 0 + len(points) - 1), axis=-1),
    ))
    # All sweeps are closed, so the sign of their enclosed volume gives the winding.
    a, b, c = points[faces].transpose(1, 0, 2)
    if np.einsum("ij,ij->", a, np.cross(b, c)) < 0:
        faces = faces[:, ::-1]
        b, c = c, b
    face_normals = np.cross(b - a, c - a)
    normals = np.zeros_like(points)
    for corner in faces.T:
        np.add.at(normals, corner, face_normals)
    colour = colours(np.r_[0, u, 1], np.r_[0, angle, 0], points) if callable(colours) else colours
    return points, faces, unit(normals), colour


def egg(name, centre, radius, colour, material=0, tilt=0):
    def ring(u, angle):
        latitude = np.pi * u
        x = -radius[0] * np.cos(latitude)
        y = radius[1] * np.sin(latitude) * np.cos(angle)
        z = radius[2] * np.sin(latitude) * np.sin(angle)
        return np.stack((x * np.cos(tilt) - y * np.sin(tilt),
                         x * np.sin(tilt) + y * np.cos(tilt), z), axis=-1) + centre
    add(name, *loft(ring, 16, 24, colour), material)


def feather_colour(base, edge, seed, speculum=False, underwing=None):
    def colours(u, angle, _points):
        barb = np.sin(91 * u - 27 * np.abs(np.cos(angle)) + seed)
        faded = smooth(.22, .88, u)
        outline = smooth(.72, .99, np.abs(np.cos(angle))) * smooth(.12, .50, u)
        outline = np.maximum(outline, smooth(.88, 1, u))
        vein = (1 - smooth(.0, .12, np.abs(np.cos(angle)))) * (1 - smooth(.45, .96, u))
        fill = mix(base, np.asarray(base) * 1.32, faded * .33 + vein * .12)
        if speculum:
            fill = mix(fill, (42, 55, 82), smooth(.14, .94, u) * .72)
            fill = mix(fill, (24, 27, 30), smooth(.74, .95, u) * .96)
        if underwing:
            fill = mix(fill, underwing, smooth(-.01, -.72, np.sin(angle)) * (1 - .48 * faded))
        return mix(fill, edge, outline * .94) + (barb * 2.9)[:, None]
    return colours


def wing_feather(name, side, base, tip, half_width, loft_height, colours, spread, material=0):
    def ring(u, angle):
        x = base[0] + (tip[0] - base[0]) * u
        taper = np.sin(np.pi * u) ** .66 * (1.30 - .48 * u)
        sweep = np.radians(base[1] + (tip[1] - base[1]) * u + 3.5 * np.sin(np.pi * u))
        sweep += taper * half_width * np.cos(angle)
        section = np.sqrt(np.maximum(.043, 1 - ((x - TORSO[0]) / 1.58) ** 2))
        lift = loft_height * (.52 + .48 * taper) + .028 * taper * np.sin(angle)
        radius_y = .650 * section + lift
        radius_z = .676 * section + lift
        y = .266 + radius_y * np.cos(sweep) + .062 * smooth(-1.1, -1.94, x)
        z = side * radius_z * np.sin(sweep)
        return np.stack((x, y, z), axis=-1)
    open_base, open_tip, width = spread
    dx, dz = np.subtract(open_tip, open_base)
    across = unit(np.array([dz, -dx]))

    def open_ring(u, angle):
        taper = np.sin(np.pi * u) ** .57 * (1.18 - .32 * u)
        vane = width * taper * np.cos(angle)
        x = open_base[0] + dx * u + across[0] * vane + .048 * np.sin(np.pi * u)
        z = open_base[1] + dz * u + across[1] * vane
        y = .643 - .058 * z + taper * (.034 * np.sin(angle) + .026)
        return np.stack((x, y, side * z), axis=-1)

    folded = loft(ring, 22, 16, colours)
    open_points, _, open_normals, _ = loft(open_ring, 22, 16, (0, 0, 0))
    add(name, *folded, material, opened=(open_points, open_normals))


def wing_base(name, side):
    # A continuous leading edge under the layered remiges and coverts.
    def folded(u, angle):
        taper = np.sin(np.pi * u) ** .65
        x = .58 - 2.32 * u
        y = .38 + .295 * taper + .125 * taper * np.sin(angle)
        z = side * (.34 + .039 * taper + .22 * taper * np.cos(angle))
        return np.stack((x, y, z), axis=-1)

    def opened(u, angle):
        span = .15 + 2.82 * u
        chord = np.interp(u, (0, .15, .34, .55, .74, .90, 1), (0, .65, .66, .57, .37, .20, 0))
        centre = np.interp(u, (0, .17, .40, .59, .80, 1), (.23, -.20, -.25, -.13, .08, .43))
        x = centre + chord * np.cos(angle)
        y = .628 - .058 * span + .061 * np.sin(np.pi * u) * np.sin(angle)
        return np.stack((x, y, side * span), axis=-1)

    def colour(u, angle, _p):
        base = mix((76, 64, 53), (168, 153, 125), smooth(.0, -.78, np.sin(angle)))
        barbs = np.sin(72 * u + 7 * np.cos(angle)) * np.sin(21 * angle) * 3.1
        return base + barbs[:, None]

    shell = loft(folded, 32, 24, colour)
    points, _, normals, _ = loft(opened, 32, 24, (0, 0, 0))
    add(name, *shell, opened=(points, normals))


def tail():
    for i in range(0, 9, 3 if DETAIL == "canvas" else 1):
        spread = (i - 4) / 4
        length = .82 - .165 * abs(spread)

        def ring(u, angle):
            taper = np.sin(np.pi * u) ** .71
            x = -1.36 - length * u
            y = .30 + (.24 - .065 * abs(spread)) * u + .036 * taper * np.sin(angle)
            z = spread * (.16 + .16 * u) + .097 * taper * np.cos(angle)
            return np.stack((x, y, z), axis=-1)

        add("Tail", *loft(ring, 17, 16, feather_colour((62, 53, 46), (128, 108, 86), i)))


def wings():
    for side_name, side in SIDES.items():
        label = side_name + " wing"
        wing_base(label, side)
        # Stack from the remiges to the smaller coverts at the leading edge.
        for i in range(0, 8, 4 if DETAIL == "canvas" else 1):
            wing_feather(label, side, (-.79 + .051 * i, 34 + 5.2 * i),
                         (-1.91 + .046 * i, 23 + 9 * i), .16, .028 + .004 * i,
                         feather_colour((60 + 2 * i, 51 + i, 44 + i), (129, 111, 93), i,
                                        underwing=(112, 103, 92)),
                         ((.39 - .081 * i, 1.64 - .064 * i), (.43 - .212 * i, 3.13 - .153 * i), .163))
        for i in range(0, 6, 3 if DETAIL == "canvas" else 1):
            wing_feather(label, side, (.19 - .15 * i, 38 + 5.6 * i),
                         (-.67 - .152 * i, 68 + 3.2 * i), .17, .077,
                         feather_colour((28, 59 + i * 3, 54 + i * 2), (161, 139, 109), i, True,
                                        underwing=(158, 143, 122)),
                         ((.15 - .035 * i, 1.19 - .155 * i), (-1.10 + .044 * i, 1.95 - .263 * i), .178), 1)
        for i in range(0, 5, 4 if DETAIL == "canvas" else 1):
            wing_feather(label, side, (.28 - .13 * i, 22 + 7.2 * i),
                         (-1.36 - .078 * i, 28 + 5.5 * i), .152, .085,
                         feather_colour((68 + i * 3, 56 + i * 4, 47 + i * 3), (153, 126, 96), i,
                                        underwing=(162, 151, 129)),
                         ((.40 - .073 * i, .20 + .136 * i), (-.84 + .025 * i, .57 + .272 * i), .189))
        for row in range(0 if DETAIL == "canvas" else 3):
            for i in range(6 - row):
                x = .50 - i * .225 + row * .08
                angle = 34 + row * 10 + i * 1.6
                span_end = 2.27 - i * .32 - row * .20
                wing_feather(label, side, (x, angle), (x - .54 + row * .085, angle + 17),
                             .153, .094 + (2 - row) * .016,
                             feather_colour((66 + i * 2, 56 + i * 2, 48 + i * 2), (160, 132, 102), 13 * row + i,
                                            underwing=(176, 159, 135)),
                             ((.54 - .146 * row, span_end - .53), (.16 - .30 * row, span_end), .169))


def face():
    # Shape the bill around a gently downcurved mouth line with distinct mandibles.
    stations = [0, .16, .38, .63, .81, .94, 1]

    def bill(lower):
        def ring(u, angle):
            x = 1.285 + u * (.742 if lower else .758)
            line = np.interp(u, stations, (1.270, 1.251, 1.209, 1.171, 1.153, 1.144, 1.143))
            width = np.interp(u, stations, (0, .219, .175, .161, .153, .109, 0))
            y = np.cos(angle)
            scale = np.interp(u, stations, (0, .118, .126, .10, .080, .060, 0))
            if lower:
                height = np.where(y > 0, scale * .06, scale * .32)
                y = line + y * height - .014
            else:
                y = line + y * np.where(y > 0, scale, scale * .018)
            return np.stack((x, y, width * np.sin(angle)), axis=-1)

        def colour(u, angle, _points):
            ridge = smooth(.46, .99, np.cos(angle))
            nail = smooth(.83, .99, u)
            return mix(mix((94, 112, 117), (56, 65, 68), ridge * .73), (38, 44, 45), nail)

        add("Head", *loft(ring, 40, 40, (62, 72, 75) if lower else colour), 2)

    bill(True)
    bill(False)
    for side in (-1, 1):
        egg("Head", (1.159, 1.445, side * .338), (.079, .067, .032), (75, 62, 50), 0, -.19)
        egg("Head", (1.162, 1.448, side * .36), (.054, .050, .028),
            lambda u, a, p: mix((19, 15, 13), (64, 43, 31), .65 * (1 - smooth(.011, .023, np.abs(p[:, 2]) - .366))), 3)
        egg("Head", (1.636, 1.281, side * .127), (.038, .012, .008), (45, 52, 52), 2, -.18)


def feet():
    for side_name, side in SIDES.items():
        z = .30 * side
        egg(side_name + " leg", (-.55, -.359, z), (.190, .061, .068), (91, 101, 100), 2, .84)

        def ring(u, angle):
            taper = np.sin(np.pi * u) ** .52
            x = -.62 - .56 * u
            y = -.446 - .172 * u + .032 * taper * np.sin(angle)
            fan = taper * (.046 + .168 * u)
            return np.stack((x, y, z + side * .054 * u + fan * np.cos(angle)), axis=-1)

        add(side_name + " foot", *loft(ring, 18, 24, (78, 91, 93)), 2)
        for toe in ((0,) if DETAIL == "canvas" else (-1, 0, 1)):
            span = .60 if toe == 0 else .52

            def ring(u, angle):
                taper = np.sin(np.pi * u) ** .6
                x = -.60 - span * u
                y = -.442 - .156 * u + .025 * taper * np.cos(angle)
                width = toe * (.16 if toe == side else .127)
                return np.stack((x, y, z + (side * .054 + width) * u + .025 * taper * np.sin(angle)), axis=-1)

            add(side_name + " foot", *loft(ring, 14, 12, (98, 106, 104)), 2)


def write_glb(path):
    """Write indexed primitives. All colours in glTF are linear, all lengths are metres."""
    data = bytearray()
    doc = {
        "asset": {"version": "2.0", "generator": "Taller del Páramo · Andean teal"},
        "scene": 0, "scenes": [{"nodes": [0]}],
        "nodes": [], "meshes": [], "materials": MATERIALS,
        "bufferViews": [], "accessors": [],
    }
    nodes = {}
    origins = {}

    def accessor(array, component_type, kind, target=None, **attributes):
        view = {"buffer": 0, "byteOffset": len(data), "byteLength": array.nbytes}
        if target is not None:
            view["target"] = target
        doc["bufferViews"].append(view)
        data.extend(array.tobytes())
        data.extend(bytes(-len(data) % 4))
        doc["accessors"].append({"bufferView": len(doc["bufferViews"]) - 1,
                                 "componentType": component_type, "count": len(array),
                                 "type": kind, **attributes})
        return len(doc["accessors"]) - 1

    def position_attribute(positions):
        return accessor(positions, 5126, "VEC3", 34962,
                        min=positions.min(axis=0).tolist(), max=positions.max(axis=0).tolist())

    def node(name, origin=(0, 0, 0), parent=None):
        index = len(doc["nodes"])
        origins[name] = np.asarray(origin)
        nodes[name] = index
        value = {"name": name}
        if parent is not None:
            doc["nodes"][nodes[parent]].setdefault("children", []).append(index)
            value["translation"] = (origin - origins[parent]).tolist()
        doc["nodes"].append(value)
        return value

    root = node("Bird")
    root["extras"] = {"species": "Anas andium", "forward": "+X", "waterlineMetres": 0}
    node("Body")["skin"] = 0
    doc["scenes"][0]["nodes"].append(nodes["Body"])
    node("Body anchor", parent="Bird")
    node("Head", HEAD_PIVOT, parent="Body anchor")
    node("Tail", (-.143, .027, 0), parent="Bird")
    for side in SIDES:
        node(side + " wing", WING_PIVOTS[side], parent="Bird")
        node(side + " leg", LEG_PIVOTS[side], parent="Bird")
        node(side + " foot", FOOT_PIVOTS[side], parent=side + " leg")

    inverse_bind = np.stack((np.eye(4), np.eye(4))).astype("<f4")
    # Matrices are stored column-major in glTF.
    inverse_bind[1, 3, :3] = -HEAD_PIVOT
    doc["skins"] = [{"joints": [nodes["Body anchor"], nodes["Head"]], "skeleton": nodes["Body anchor"],
                     "inverseBindMatrices": accessor(inverse_bind, 5126, "MAT4")}]

    for name, index in nodes.items():
        primitives = []
        for material in range(len(MATERIALS)):
            parts = [part for part in PARTS if part[0] == name and part[5] == material]
            if not parts:
                continue
            positions = (np.concatenate([p[1] for p in parts]) * .1 - origins[name]).astype("<f4")
            normals = np.concatenate([p[3] for p in parts]).astype("<f4")
            srgb = np.clip(np.concatenate([p[4] for p in parts]) / 255, 0, 1)
            linear = np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4)
            colours = np.round(linear * 65535).astype("<u2")
            offset = np.cumsum([0] + [len(p[1]) for p in parts[:-1]])
            indices = np.concatenate([p[2] + n for p, n in zip(parts, offset)]).reshape(-1)
            index_type = (5123, "<u2") if len(positions) <= 65536 else (5125, "<u4")
            attributes = {
                "POSITION": position_attribute(positions),
                "NORMAL": accessor(normals, 5126, "VEC3", 34962),
                "COLOR_0": accessor(np.column_stack((colours, np.full(len(colours), 65535, dtype="<u2"))),
                                    5123, "VEC4", 34962, normalized=True),
            }
            primitive = {"attributes": attributes, "material": material,
                         "indices": accessor(indices.astype(index_type[1]), index_type[0], "SCALAR", 34963)}
            if name == "Body":
                x, y, _ = positions.T
                head_weight = smooth(.069, .132, y) * smooth(.028, .061, x)
                weights = np.zeros((len(positions), 4), dtype="<u2")
                weights[:, 1] = np.round(head_weight * 65535).astype("<u2")
                weights[:, 0] = 65535 - weights[:, 1]
                joints = np.zeros_like(weights, dtype="u1")
                joints[:, 1] = weights[:, 1] > 0
                attributes["JOINTS_0"] = accessor(joints, 5121, "VEC4", 34962)
                attributes["WEIGHTS_0"] = accessor(weights, 5123, "VEC4", 34962, normalized=True)
            if name.endswith(" wing"):
                opened = (np.concatenate([p[6][0] for p in parts]) * .1 - origins[name]).astype("<f4")
                opened_normals = np.concatenate([p[6][1] for p in parts]).astype("<f4")
                primitive["targets"] = [{"POSITION": position_attribute(opened - positions),
                                         "NORMAL": accessor(opened_normals - normals, 5126, "VEC3", 34962)}]
            primitives.append(primitive)
        if primitives:
            doc["nodes"][index]["mesh"] = len(doc["meshes"])
            mesh = {"name": name, "primitives": primitives}
            if name.endswith(" wing"):
                mesh["weights"] = [0]
                mesh["extras"] = {"targetNames": ["Wing extension"]}
            doc["meshes"].append(mesh)

    doc["animations"] = animations(nodes, accessor)
    doc["buffers"] = [{"byteLength": len(data)}]
    encoded = json.dumps(doc, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    header = struct.pack("<4sII", b"glTF", 2, 28 + len(encoded) + len(data))
    path.write_bytes(header + struct.pack("<I4s", len(encoded), b"JSON") + encoded
                     + struct.pack("<I4s", len(data), b"BIN\0") + data)
    print(f"{path.name}: {sum(len(p[2]) for p in PARTS):,} triangles, {path.stat().st_size:,} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    detail = parser.add_mutually_exclusive_group()
    detail.add_argument("--game-detail", action="store_const", dest="detail", const="game", help="Use the in-game mesh.")
    detail.add_argument("--flock-detail", action="store_const", dest="detail", const="flock", help="Use the low-detail flock mesh.")
    detail.add_argument("--canvas-detail", action="store_const", dest="detail", const="canvas",
                        help="Use the silhouette mesh for the software renderer.")
    parser.set_defaults(detail="preview")
    parser.add_argument("--output", type=Path, default=Path(__file__).with_name("andean-teal.glb"))
    args = parser.parse_args()
    DETAIL = args.detail
    points, faces, normals = surface_net(body_field, (-2.02, -.51, -.78), (1.56, 1.98, .78),
                                        {"preview": .026, "game": .075, "flock": .132, "canvas": .205}[DETAIL])
    add("Body", points, faces, normals, plumage(points))
    tail()
    wings()
    face()
    feet()
    write_glb(args.output)
