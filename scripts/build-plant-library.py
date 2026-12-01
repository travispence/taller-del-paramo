"""Generate reusable plant masters and compose the two landscape studies."""
import re
from math import atan2, cos, pi, radians, sin
from pathlib import Path
from random import Random
from xml.etree import ElementTree as ET

from plant_flowers import FLOWERING_TYPES
from plant_forms import STRUCTURAL_TYPES
from plant_geometry import ANCHOR, VIEW_BOX, blade, curve, stem, xy
from plant_growth import (BLOOM_MOTION, BLOOMING_GYNOXYS, FERN_MOTION, GROWING_POLYLEPIS, POLYLEPIS_MOTION,
                          POLYLEPIS_TYPES, PROCEDURAL_TYPES, UNFURLING_FERN)
from plant_herbs import BLOOMING_PEDICULARIS, HERB_TYPES, HYPOCHAERIS_MOTION, OPENING_HYPOCHAERIS, PEDICULARIS_MOTION
from plant_inflorescences import BLOOMING_VALERIANA, INFLORESCENCE_TYPES, VALERIANA_MOTION
from plant_polylepis import CONTORTED_TYPES

ROOT = Path(__file__).resolve().parents[1]
PLANTS = ROOT / "examples/plants"
SVG = "http://www.w3.org/2000/svg"
ET.register_namespace("", SVG)


def tussock():
    rng = Random(17)
    dry = []
    green = []
    for index in range(45):
        side = -1 if index % 2 else 1
        fan = rng.uniform(.12, 1)
        origin = (rng.uniform(143, 177), rng.uniform(268, 282))
        tip = (160 + side * rng.uniform(95, 135)*fan, 257 - (1-fan*.67)*rng.uniform(92, 187))
        color = rng.choice(("#a17540", "#b68a4c", "#c69752", "#dbb273", "#e5bd79"))
        dry.append(blade(origin, tip, side*rng.uniform(26, 64), rng.uniform(2.2, 6.3), color))
    for index in range(24):
        side = -1 if index % 2 else 1
        tip = (160 + side*rng.uniform(14, 100), rng.uniform(127, 236))
        origin = (rng.uniform(150, 170), rng.uniform(273, 282))
        color = rng.choice(("#696d3f", "#7e8048", "#a09a57", "#b6a15a", "#d1ae63"))
        green.append(blade(origin, tip, side*rng.uniform(16, 46), rng.uniform(2.4, 7.0), color))
    return [("Dry blades", dry), ("Green shoots", green)]


def daisy():
    stems, leaves, flowers = [], [], []
    heads = [(69, 117, 17, -20), (110, 77, 21, -8), (158, 106, 18, 8),
             (186, 64, 23, 12), (237, 104, 21, 19), (251, 155, 16, -11),
             (107, 156, 16, -17), (198, 141, 17, 17)]
    for index, (x, y, radius, rotation) in enumerate(heads):
        base = (154 + index*1.75, 280)
        tip = (x, y+1)
        control = (base[0] + (x-base[0])*.72, 156+index*2)
        stems.append(stem(base, control, tip, "#63724b", 1.6))
        for direction, t in ((-1,.34), (1,.47), (-1,.6)):
            start = curve(base, control, tip, t)
            stop = (start[0]+direction*(15+index%4*3), start[1]-17-index%3*4)
            leaves.append(blade(start, stop, direction*3, 3.7, ("#688057", "#879661", "#9ba169")[index%3]))
        petals = []
        for petal in range(12):
            angle = 30*petal
            shade = ("#f4eed8", "#fffaf0", "#e5d4a6")[petal%3]
            petals.append(f'<ellipse cy="{-radius*.58:.1f}" rx="{radius*.17:.1f}" ry="{radius*.43:.1f}" transform="rotate({angle})" fill="{shade}" stroke="#c7ac77" stroke-width=".55"/>')
        flowers.append(f'<g transform="translate({x} {y}) rotate({rotation}) scale(1 .76)">{"".join(petals)}<circle r="{radius*.30:.1f}" fill="#9c6132"/><circle cy="-1" r="{radius*.24:.1f}" fill="#d7a24c"/><circle cx="-2" cy="-2" r="1.3" fill="#f2cb69"/></g>')
    return [("Stems", stems), ("Leaves", leaves), ("Flower heads", flowers)]


def chuquiraga():
    rng = Random(33)
    stems, foliage, flowers = [], [], []
    for index, (base, control, tip, height, angle) in enumerate([
        ((158,280),(108,236),(99,133),69,-14),
        ((160,280),(154,207),(158,100),75,1),
        ((161,280),(214,229),(224,142),67,21),
    ]):
        stems.append(stem(base, control, tip, "#52603f", 3.5-index*.40))
        for node in range(16):
            t = .12 + node*.055
            x, y = curve(base, control, tip, t)
            for side in (-1, 1):
                length = rng.uniform(11, 27)
                foliage.append(blade((x,y), (x+side*length,y-rng.uniform(6,17)), side*2.5, 3.6,
                                      rng.choice(("#46553d", "#63754c", "#839263", "#a3ae7b", "#c0bb8a"))))
        head = [f'<path d="M0 2Q-22 {-height*.39:.0f} -3 {-height:.0f} 21 {-height*.64:.0f} 0 2Z" fill="#a34d25"/>']
        for row in range(4):
            for bract in range(7):
                lane = bract-3+rng.uniform(-.35,.35)
                start = (lane*(1.4+row*.48), -4-row*height*.161)
                end = (lane*(2.8+row*.33), max(-height-rng.uniform(-4,7), start[1]-rng.uniform(19,38)))
                color = rng.choice(("#a94523","#c96725","#df7e2d","#e99736","#edac4e","#f4be57"))
                head.append(blade(start, end, lane*.6, rng.uniform(1.8,3.9), color))
        flowers.append(f'<g transform="translate({xy(tip)}) rotate({angle})">{"".join(head)}</g>')
    return [("Stems", stems), ("Spiny foliage", foliage), ("Flower spikes", flowers)]


def fern():
    rng = Random(56)
    rachises, leaflets, tips = [], [], []
    for index,(control,stop) in enumerate([
        ((153,192),(49,144)), ((141,177),(78,86)), ((153,143),(132,41)),
        ((174,151),(188,44)), ((189,173),(246,88)), ((194,204),(279,151)),
    ]):
        base = (160,280)
        light = ("#8c9d68","#9cad72","#b6be80","#b0bc80","#8b9d6b","#728956")[index]
        rachises.append(stem(base, control, stop, light, 2))
        for section in range(15):
            t = .17 + section*.055
            start = curve(base, control, stop, t)
            later = curve(base, control, stop, t+.035)
            heading = atan2(later[1]-start[1],later[0]-start[0])
            span = (28+4*sin(index))*sin(pi*t)**.81*(1-t*.28)
            for side in (-1,1):
                angle = heading + side*rng.uniform(.68,1.10)
                end = (start[0]+span*cos(angle),start[1]+span*sin(angle))
                color = rng.choice(("#647c55","#778d58","#84985c","#a5ae6e","#92a267", light))
                leaflets.append(blade(start,end,side*3.5,3.7,color))
                if section < 7:
                    tips.append(stem(start,((start[0]+end[0])*.5,(start[1]+end[1])*.5),end,light,.53))
        leaflets.append(blade(curve(base, control, stop, .89), stop, 0, 3.3, light))
    return [("Frond stems", rachises), ("Leaflets", leaflets), ("Fine veins", tips)]


BROADLEAF = "M0 36Q-12 24-28 35l2-17-24 1 7-22-18-15 20-7-4-20 24 6 8-22 15 16 17-19 8 21 25-5-7 21 20 10-16 14 8 22-26-3 1 16L14 25Z"


def broadleaf():
    stalks, back_leaves, front_leaves = [], [], []
    vein_path = "M0 36Q10-5 2-48M4 17-35-17M7 5l35-32M6-9-25-30M1 28l29-18m-30 8-25-8"
    for index,(x,y,scale,angle,color) in enumerate([
        (82,148,.86,-24,"#74906d"), (148,107,1.13,-9,"#91a784"),
        (221,145,1.01,22,"#a7b78a"), (174,182,.75,-4,"#76936f"),
        (251,195,.59,27,"#8ca47c"),
    ]):
        theta = radians(angle)
        endpoint = (x-33*scale*sin(theta), y+33*scale*cos(theta))
        stalks.append(stem(ANCHOR,((160+x)*.50+6,225),endpoint,"#75895d",3*scale))
        offset = f"translate({x} {y}) rotate({angle}) scale({scale})"
        layers = back_leaves if index < 3 else front_leaves
        layers.append(f'<g transform="{offset}"><path d="{BROADLEAF}" fill="{color}" stroke="#536d55" stroke-width="1.25"/><path d="{vein_path}" fill="none" stroke="#d0d6a3" stroke-width="1.25" stroke-opacity=".68" stroke-linecap="round"/></g>')
    return [("Stalks", stalks), ("Back leaves", back_leaves), ("Front leaves", front_leaves)]


def moss():
    rng = Random(51)
    mat = ['<path d="M31 278q20-41 51-35 11-22 43-14 16-30 45-19 15-11 33 7 20-3 45 16 24 6 39 45Z" fill="#526747"/>']
    tips = []
    for n in range(114):
        x = rng.uniform(38,282)
        envelope = 216 + .0028*(x-160)**2
        y = rng.uniform(envelope, 278)
        radius = rng.uniform(2.3,7.5)
        color = rng.choice(("#63774c","#73875a","#8d995e","#a1a86c","#b2b574","#72805a"))
        tips.append(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{radius:.1f}" ry="{radius*.63:.1f}" fill="{color}"/>')
        if n % 4 == 0:
            tips.append(stem((x,y+2),(x-1,y-3),(x+rng.uniform(-3,4),y-rng.uniform(3,9)),"#b5b57a",.8))
    return [("Moss mat", mat), ("Growing tips", tips)]


def puya():
    rng = Random(13)
    scape, rosette, bracts = [], [], []
    stalks = [((159, 280), (152, 179), (158, 105), 68, 1),
              ((156, 279), (131, 199), (116, 150), 42, -13)]
    for base, control, top, height, angle in stalks:
        scape.append(stem(base, control, top, "#754439", 7 if angle == 1 else 5))
        scape.append(stem((base[0]-1.4, base[1]), (control[0]-2, control[1]), (top[0]-1, top[1]),
                          "#bb7257", 1.45))
        for i in range(8):
            x, y = curve(base, control, top, .22 + i*.088)
            side = -1 if i % 2 else 1
            scape.append(blade((x,y),(x+side*9,y-18),side*1.8,2.1,"#98705a"))
        spike = [f'<path d="M-10 4Q-18 -15 -12 {-height*.52:.1f}Q-9 {-height*.87:.1f} 0 {-height:.1f}Q16 {-height*.59:.1f} 13 -17L9 6Z" fill="#a57548"/>']
        for row in range(7):
            y = -row * height*.125
            breadth = 13*(.58 + .42*sin((row+1)*pi/9))
            for i, color in enumerate(("#b58a51","#d9b178","#efd196")):
                x = (i-1)*breadth*.38
                spike.append(blade((x,y+5), ((i-1)*breadth*1.44 + rng.uniform(-2,2),y-rng.uniform(7,14)),
                                   (i-1)*2, rng.uniform(4.0,6.8), color))
        bracts.append(f'<g transform="translate({xy(top)}) rotate({angle})">{"".join(spike)}</g>')
    for i in range(50):
        side = -1 if i % 2 else 1
        offset = rng.uniform(18, 120)
        stop = (160+side*offset, rng.uniform(130,227) + offset*.30)
        start = (rng.uniform(148,174), rng.uniform(265,282))
        color = rng.choice(("#46544b","#5f6c58","#76826b","#8f9980","#9a9b78","#b5aa7e"))
        rosette.append(blade(start,stop,-side*rng.uniform(5,39),rng.uniform(3.2,9.5),color))
        if i % 5 == 0:
            mid = ((start[0]+stop[0])*.48, (start[1]+stop[1])*.50 - 7)
            rosette.append(stem(start,mid,stop,"#c4ba91",.6))
    return [("Red stalks", scape), ("Spiny rosette", rosette), ("Golden bracts", bracts)]


def polylepis():
    rng = Random(24)
    woody = [
        '<path d="M137 281Q144 272 144 261Q149 233 139 212L115 190Q105 178 94 180L72 167l3-12 25 6 19 13 25 12q14 10 17 21l8 24 7-51 6-27 15 3 1 31-9 29-6 33 9 26 15 7Z" fill="#644b39"/>',
        '<path d="M153 227q14-19 4-32l-25-31-13-25 1-25 10-6 5 24 10 19 17 15 13 17 3 24-13 23Z" fill="#806048"/>',
        '<path d="M171 183q12-42 6-65l-12-27 8-15 12 12 8 27 1 18 17-28 18-9 24-24 9 10-22 28-21 12-22 38-12 30Z" fill="#795741"/>',
        '<path d="M125 183q-29 0-42-20l-26-12-27-31 7-10 24 23 26 7 18 25 25 3Z" fill="#71543d"/>',
        '<path d="M116 143 99 125 83 115 70 89l13 3 14 20 22 12 12 18Z" fill="#6b4e3b"/>',
        '<path d="M161 176q-5-29 4-48l-6-18-16-12-3-20 8-8 7 22 13 10 9 21-5 26-1 20Z" fill="#93674d"/>',
        '<path d="M178 227q9-16 25-23l20-6 16-12 20-7 10-17 9 3-9 25-21 5-23 15-28 6-13 20Z" fill="#654d3c"/>',
        '<path d="M265 178q5-19 15-28 7-7 15-9l1 4q-14 8-22 34Z" fill="#654d3c"/>',
        '<path d="M165 271q-5-40-20-63l-32-24-20-11m78 95q7-43 8-72l10-35 8-31 12-23m-18 107q19-9 33-10l27-16" fill="none" stroke="#c08a5e" stroke-opacity=".68" stroke-width="4" stroke-linecap="round"/>',
    ]
    bark = []
    for trace in [(155,263,15,-26),(150,225,3,-22),(132,197,-13,-16),(102,174,-24,-11),
                  (161,185,-13,-16),(140,153,-12,-20),(185,195,4,-18),(185,152,5,-19),
                  (185,119,-4,-17),(207,118,13,-11),(239,103,14,-17),(198,213,23,-11),
                  (233,199,19,-11),(80,158,-22,-9)]:
        x,y,dx,dy=trace
        for _ in range(4):
            point=(x+rng.uniform(-3.5,3.5),y+rng.uniform(-3,3))
            bend=(point[0]+dx*.41 + rng.uniform(-4,4), point[1]+dy*.52)
            end=(point[0]+dx*rng.uniform(.43,1),point[1]+dy*rng.uniform(.50,1))
            bark.append(stem(point,bend,end,rng.choice(("#ae7b57","#cf9b6c","#a57154","#493b31")), rng.uniform(.8,2.5)))
    crowns=[]
    for index,(cx,cy,rx,ry) in enumerate([(44,112,27,20),(78,83,39,30),(111,55,33,23),
                                          (147,69,35,24),(176,52,40,30),(225,51,40,26),
                                          (265,74,33,23),(244,114,30,22),(276,143,23,17),
                                          (104,127,28,22),(154,116,21,16)]):
        tones=("#40533e","#4f6246","#647350","#74805a","#899064")
        vertices=[]
        for i in range(21):
            t=2*pi*i/21
            variation=rng.uniform(.78,1.13)
            vertices.append((cx+rx*cos(t)*variation,cy+ry*sin(t)*variation))
        outline = " ".join(xy(point) for point in vertices)
        crowns.append(f'<polygon points="{outline}" fill="{tones[index%3]}"/>')
        for _ in range(37):
            t=rng.uniform(0,2*pi)
            radius=rng.uniform(.13,.90)
            x=cx+rx*cos(t)*radius
            y=cy+ry*sin(t)*radius
            end=(x+rng.uniform(2,5), y+rng.uniform(-6,-1))
            shade=rng.choice(tones[1:] if y<cy else tones[:4])
            crowns.append(blade((x,y),end,1.26,1.75,shade))
    return [("Twisted branches",woody),("Peeling bark",bark),("Evergreen canopy",crowns)]


def cushion():
    rng=Random(90)
    base = ['<path d="M25 278Q27 251 54 239q10-24 36-22 18-20 39-9 15-34 41-31 18-4 34 15 27-3 39 21 33-4 41 23 10 16 10 43Z" fill="#6d7546"/>',
            '<path d="M35 267q25-33 60-31 18-15 43-7 25-22 55-9 34-10 46 13 30 6 43 33Z" fill="#7e8751"/>']
    tops=[]
    colors=("#819053","#909d58","#9aa762","#a7af68","#b2b76e","#c2c47e")
    for y in range(192,278,9):
        for x in range(30,293,11):
            px=x+rng.uniform(-3,3)
            py=y+rng.uniform(-3,3)
            # Separate lobes leave a shallow saddle between the higher growth centers.
            boundary=min(204+.008*(px-115)**2,183+.010*(px-179)**2,218+.015*(px-244)**2)
            if py<boundary:
                continue
            r=rng.uniform(3.2,5.8)
            theta=rng.uniform(0,pi)
            for i in range(6):
                a=theta+i*pi/3
                tip=(px+cos(a)*r,py+sin(a)*r)
                tone=rng.choice(colors[:4] if py>253 else colors[2:])
                tops.append(blade((px,py),tip,0,r*.36,tone))
            tops.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="1.05" fill="#c7c97d"/>')
    return [("Cushion outline",base),("Leaf rosettes",tops)]


def gynoxys():
    rng=Random(25)
    stems, foliage, blooms = [], [], []
    branches=[(43,147),(77,117),(90,88),(128,122),(139,71),(170,59),
              (203,88),(219,116),(245,108),(275,141),(234,161),(191,145)]
    for i,(x,y) in enumerate(branches):
        base=(156+i*.67,280)
        elbow=((x+base[0])*.52+rng.uniform(-17,17), 171+rng.uniform(9,40))
        stems.append(stem(base,elbow,(x,y),rng.choice(("#5c5441","#706348","#7c6646")),rng.uniform(1.8,3.2)))
        for j in range(6):
            t=.33+j*.095
            start=curve(base,elbow,(x,y),t)
            for side in (-1,1):
                stop=(start[0]+side*rng.uniform(7,17),start[1]-rng.uniform(8,20))
                foliage.append(blade(start,stop,side*1.8,rng.uniform(1.6,4.6),
                    rng.choice(("#566648","#687852","#798455","#8b9664","#a2a975"))))
        for _ in range(rng.randint(5, 10)):
            fx=x+rng.uniform(-12,12)
            fy=y+rng.uniform(-11,10)
            size=rng.uniform(1.9,3.7)
            petals=[]
            for petal in range(7):
                angle=petal*360/7
                shade=("#e7b746","#edc555","#f3d574")[petal%3]
                petals.append(f'<ellipse cy="{-size*.71:.1f}" rx="{size*.34:.2f}" ry="{size*.58:.2f}" fill="{shade}" transform="rotate({angle:.0f})"/>')
            blooms.append(f'<g transform="translate({fx:.1f} {fy:.1f})">{"".join(petals)}<circle r="{size*.46:.2f}" fill="#ab7032"/></g>')
    return [("Woody stems",stems),("Foliage",foliage),("Yellow flower heads",blooms)]


TYPES = [
    ("paramo-tussock", "Páramo tussock", "Fan-shaped grasses with golden outer blades and green shoots.", tussock),
    ("paramo-daisies", "Páramo daisies", "White daisy-like flowers above a cluster of thin green stems.", daisy),
    ("chuquiraga-sprig", "Chuquiraga sprig", "Three orange flower spikes above stiff, pointed leaves.", chuquiraga),
    ("ravine-fern", "Ravine fern", "A spray of arching compound fronds with fine veins.", fern),
    ("ravine-broadleaf", "Ravine broadleaf", "Wide lobed leaves supported by slender stalks.", broadleaf),
    ("rock-moss", "Rock moss", "A low moss cushion with closely spaced green tips.", moss),
    ("puya-rosette", "Puya rosette", "Golden papery spikes on red stalks above a pointed basal rosette.", puya),
    ("polylepis-tree", "Polylepis tree", "A gnarled highland tree, with overlapping olive crowns and warm peeling bark.", polylepis),
    ("paramo-cushion", "Páramo cushion", "Dense, tiny leaf rosettes forming a low cushion of green foliage.", cushion),
    ("gynoxys-shrub", "Gynoxys shrub", "A branched shrub with little golden flowers and elongated leaves.", gynoxys),
]


def plant_groups(slug, build):
    groups = []
    for label, marks in build():
        key = label.lower().replace(" ", "-")
        groups.append(f'  <g id="{slug}-{key}" aria-label="{label}">\n    ' + "\n    ".join(marks) + "\n  </g>")
    return "\n".join(groups)


def tag(name):
    return f"{{{SVG}}}{name}"


def svg_file(target, text):
    target.write_text(text + "\n", encoding="utf-8")


def inline_symbol(slug, groups):
    return ET.fromstring(f'<symbol xmlns="{SVG}" id="plant-{slug}" viewBox="{VIEW_BOX}">{groups}</symbol>')


def add_scene(source, output, new_title, removals, placements, groups):
    root = ET.parse(source).getroot()
    root.find(tag("title")).text = new_title
    definitions = root.find(tag("defs"))
    for child in list(definitions):
        if child.get("id") in removals:
            definitions.remove(child)
    for slug in dict.fromkeys(entry[1] for entry in placements):
        definitions.append(inline_symbol(slug, groups[slug]))
    frame = ET.SubElement(definitions, tag("clipPath"), {"id": "plant-composition-frame"})
    x, y, width, height = root.get("viewBox").split()
    ET.SubElement(frame, tag("rect"), {"x": x, "y": y, "width": width, "height": height})
    for group_id in dict.fromkeys(entry[0] for entry in placements):
        layer = next((child for child in root if child.get("id") == group_id), None)
        if layer is None:
            layer = ET.Element(tag("g"), {"id": group_id, "aria-label": group_id.replace("-", " ").capitalize()})
            understory = next((child for child in root if child.get("id") == "understory"), None)
            root.insert(list(root).index(understory) if understory is not None else len(root), layer)
        if not layer.get("clip-path"):
            layer.set("clip-path", "url(#plant-composition-frame)")
        for child in list(layer):
            layer.remove(child)
        for group, slug, x, y, scale, angle, flip in placements:
            if group != group_id:
                continue
            ET.SubElement(layer, tag("use"), {
                "href": f"#plant-{slug}", "x": "-160", "y": "-280", "width": "320", "height": "320",
                "transform": f"translate({x} {y}) rotate({angle}) scale({-scale if flip else scale} {scale})",
            })
    if source.parent.name == "lagunas-unidas":
        bird = ET.parse(source.with_name("colibri.svg")).getroot()
        definitions.extend(bird.find(tag("defs")))
        root.insert(list(root).index(definitions), bird.find(tag("style")))
        layer = ET.SubElement(root, tag("g"), {
            "id": "colibri", "aria-label": "Colibrí", "transform": "translate(150 410)",
        })
        flight = ET.SubElement(layer, tag("g"), {"class": "colibri-flight"})
        flight.append(bird.find(tag("g")))
        root.find(tag("desc")).text += " A colibrí hovers at an orange Chuquiraga spike, then flies to another."
    ET.indent(root, space="  ")
    svg_file(output, ET.tostring(root, encoding="unicode"))


LAGUNAS = [
    ("tussocks", "paramo-tussock", x, y, s, a, i%2)
    for i,(x,y,s,a) in enumerate([(172,357,.36,-7),(290,358,.32,8),(522,337,.27,-11),(770,306,.27,13),
                                (893,308,.29,-13),(952,262,.21,13),(75,456,.49,-16),(230,416,.55,-4),
                                (460,477,.61,-7),(601,399,.54,12),(914,390,.54,13),(731,541,.65,-13),
                                (39,552,.60,-16),(968,539,.62,17),(317,520,.39,-15)])
] + [
    ("flowers", "paramo-daisies", x,y,s,a,i%2)
    for i,(x,y,s,a) in enumerate([(64,422,.23,-7),(137,492,.36,18),(252,471,.27,-9),(303,397,.17,9),
                                (501,373,.17,5),(823,402,.22,8),(871,482,.27,15),(933,444,.30,-10)])
] + [
    ("chuquiraga", "chuquiraga-sprig", 119, 527, .42, -13, False),
    ("chuquiraga", "chuquiraga-sprig", 646, 336, .20, 7, True),
    ("paramo-groundcover", "paramo-cushion", 348, 491, .32, 5, False),
    ("paramo-groundcover", "paramo-cushion", 813, 366, .23, -11, True),
    ("paramo-groundcover", "paramo-cushion", 664, 444, .2, 11, False),
    ("paramo-shrubs", "gynoxys-17", 159, 373, .29, -12, True),
    ("paramo-shrubs", "gynoxys-38", 888, 497, .52, 9, False),
    ("paramo-shrubs", "puya-spiral", 333, 562, .54, -7, False),
    ("paramo-shrubs", "puya-rosette", 802, 328, .30, 9, True),
    ("lupines", "lupine-spires", 265, 532, .42, -9, False),
    ("lupines", "lupine-fan", 808, 505, .39, 9, True),
    ("gentians", "gentian-mat", 398, 507, .35, -9, False),
    ("gentians", "gentian-islets", 843, 535, .39, 6, False),
    ("oreocallis", "oreocallis-fan", 357, 427, .33, -8, False),
    ("clubmoss", "clubmoss-green", 497, 452, .28, 9, False),
    # Herbs photographed in the same páramo, placed along the path margins and open slopes.
    ("herbs", "valeriana-rigida", 312, 446, .36, -4, False),
    ("herbs", "eryngium-star", 742, 428, .27, 6, False),
    ("herbs", "gentianella-magenta", 214, 408, .26, -6, False),
    ("herbs", "pedicularis-spike", 700, 556, .52, 4, True),
    ("herbs", "nototriche-cushion", 640, 512, .3, -3, False),
    ("herbs", "hypochaeris-cushion", 202, 546, .42, 5, False),
    ("herbs", "hypochaeris-single", 694, 404, .21, -5, False),
]

RAVINE = [
    ("rock-moss", "rock-moss", x,y,s,a,i%2)
    for i,(x,y,s,a) in enumerate([(331,172,.47,24),(193,309,.42,-13),(406,181,.28,23),(532,360,.39,-32),
                                (591,239,.30,-40),(687,409,.50,-18),(525,499,.44,-21),(910,504,.48,-14)])
] + [
    ("woodland", "polylepis-leaning-40", 905, 212, .66, -4, True),
    ("woodland", "polylepis-47", 161, 283, .48, 6, True),
    ("woodland", "paramo-cushion", 922, 289, .25, -17, False),
    ("woodland", "paramo-cushion", 709, 419, .28, -10, True),
] + [
    ("understory", "ravine-broadleaf", x,y,s,a,i%2)
    for i,(x,y,s,a) in enumerate([(752,214,.42,20),(930,384,.5,17),(940,276,.38,25),(914,462,.58,-17),
                                (680,492,.44,-19),(795,538,.47,17)])
] + [
    ("understory", ("fern-compact", "fern-leaning", "fern-full")[i%3], x,y,s,a,i%2)
    for i,(x,y,s,a) in enumerate([(106,411,.38,18),(169,385,.25,-23),(262,344,.26,16),(349,307,.27,-13),
                                (818,484,.48,-30),(947,547,.56,-24),(982,482,.38,18)])
] + [
    ("macleania", "macleania-arch", 153, 523, .55, -11, False),
    ("macleania", "macleania-spray", 848, 344, .43, 11, True),
    ("gentians", "gentian-islets", 620, 523, .36, -12, False),
    ("clubmoss", "clubmoss-copper", 605, 476, .27, -12, False),
    ("orchids", "epidendrum-violet", 229, 515, .43, -8, False),
    ("orchids", "epidendrum-ivory", 723, 366, .36, 12, True),
    # Rock dwellers on the bare slab above the falls and on the left ledge.
    ("rock-plants", "tillandsia-red", 472, 122, .26, -6, False),
    ("rock-plants", "cladonia-caps", 538, 116, .17, -8, False),
    ("rock-plants", "cladonia-reindeer", 246, 300, .2, 4, False),
    ("rock-plants", "gaultheria-spray", 62, 560, .4, 8, False),
]


def write_plant(plant, style=""):
    slug, title, description, draw = plant
    folder = PLANTS/slug
    folder.mkdir(parents=True, exist_ok=True)
    groups = plant_groups(slug, draw)
    style_markup = style + "\n" if style else ""
    header = f'<svg xmlns="{SVG}" viewBox="{VIEW_BOX}" role="img" aria-labelledby="{slug}-title {slug}-description">'
    accessible_text = f'  <title id="{slug}-title">{title}</title>\n  <desc id="{slug}-description">{description}</desc>'
    svg_file(folder/"master.svg", f'{header}\n{accessible_text}\n{style_markup}{groups}\n</svg>')
    return groups


def write_colibri_module():
    """Expose the colibrí drawing to the browser scenes so they share one source of truth."""
    bird = ET.parse(ROOT/"examples/lagunas-unidas/colibri.svg").getroot()
    defs = "".join(ET.tostring(child, encoding="unicode") for child in bird.find(tag("defs")))
    art = ET.tostring(bird.find(tag("g")), encoding="unicode")
    style = bird.find(tag("style")).text
    strokes = "\n".join(re.findall(r"@keyframes colibri-(?:near|far)-stroke \{.*?\n    \}", style, re.S))
    strip = lambda markup: markup.replace(f' xmlns="{SVG}"', "")
    text = ("// Generated by scripts/build-plant-library.py from examples/lagunas-unidas/colibri.svg. Do not edit.\n"
            f"export const colibriDefs = `{strip(defs)}`;\n"
            f"export const colibriArt = `{strip(art)}`;\n"
            f"export const colibriWingKeyframes = `{strokes}`;\n")
    (ROOT/"studio/colibri-art.js").write_text(text, encoding="utf-8")


def main():
    plants = [*TYPES, *PROCEDURAL_TYPES, *FLOWERING_TYPES, *STRUCTURAL_TYPES, *HERB_TYPES,
              *POLYLEPIS_TYPES, *CONTORTED_TYPES, *INFLORESCENCE_TYPES]
    groups = {plant[0]: write_plant(plant) for plant in plants}
    write_plant(UNFURLING_FERN, FERN_MOTION)
    write_plant(BLOOMING_GYNOXYS, BLOOM_MOTION)
    write_plant(OPENING_HYPOCHAERIS, HYPOCHAERIS_MOTION)
    write_plant(BLOOMING_PEDICULARIS, PEDICULARIS_MOTION)
    write_plant(GROWING_POLYLEPIS, POLYLEPIS_MOTION)
    write_plant(BLOOMING_VALERIANA, VALERIANA_MOTION)
    sprite = ET.Element(tag("svg"), {"aria-hidden": "true"})
    defs = ET.SubElement(sprite, tag("defs"))
    for slug, markup in groups.items():
        defs.append(inline_symbol(slug, markup))
    ET.indent(sprite, space="  ")
    svg_file(PLANTS/"sprite.svg", ET.tostring(sprite, encoding="unicode"))
    write_colibri_module()
    for name, title, removals, placements in [
        ("lagunas-unidas", "Lagunas Unidas with plants and colibrí", {"tussock","flower-spray"}, LAGUNAS),
        ("ravine-cascade", "Ravine cascade with modular plants", {"fern","broad-leaf"}, RAVINE),
    ]:
        folder = ROOT/"examples"/name
        add_scene(folder/"master.svg", folder/"plant-study.svg", title, removals, placements, groups)


if __name__ == "__main__":
    main()
