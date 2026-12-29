"""Screen Cajas for open wetland margins using Taller's local aerial mosaic."""
import json
from pathlib import Path
import sys

import numpy as np
from scipy import ndimage as nd
from rasterio.features import rasterize
from rasterio.transform import Affine

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from groves.survey import DATA, ROOT, SHAPE, WEST, NORTH, STEP, fields

OUT = ROOT/'output/wetlands'
AIR = ROOT/'output/groves'
BASE_THRESHOLD = 37


def drainage(lines):
    shapes = [dict(type='LineString', coordinates=line) for line in lines if len(line)>1]
    mask = rasterize(shapes, out_shape=SHAPE, all_touched=True,
                     transform=Affine(STEP,0,WEST,0,STEP,NORTH))
    return nd.distance_transform_edt(mask==0).astype('f4') * STEP


def retain(mask, seeds, minimum, required):
    groups, n = nd.label(mask)
    size = np.bincount(groups.ravel())
    cores = np.bincount(groups[seeds],minlength=n+1)
    keep = (size>=minimum)&(cores>=required)
    keep[0] = False
    return keep[groups]


def classify(game, grids, samples, valid, groves, stream):
    h, slope, _, land, trees, _ = grids
    r,g,b,sd = samples
    lake = game==255
    potential = game&127
    base = ~lake & (potential>=BASE_THRESHOLD)
    mapped = ~lake & ((game>=128)|(land==5))
    # Local topographic position and relief above the nearest lake. The
    # 40 m nodes remain coarse even where the imagery has finer detail.
    hollow = nd.uniform_filter(h,25)-h
    distance, nearest = nd.distance_transform_edt(~lake, return_indices=True)
    shelf = (distance<=8)&(np.abs(h-h[tuple(nearest)])<=5)
    channel = (stream<=50)&(hollow>=0)
    fringe = nd.maximum_filter(base|mapped, size=7)
    # Avoid forest, bare rock, buildings, farmland, water-coloured shadows,
    # and other ambiguous shoreline pixels. Retain the existing game field.
    open_land = (valid & ~lake & np.isin(land,[3,4,5]) & (trees<64) &
                 (groves==0) & (slope<=10) & (h<=4450))
    mat = (g>=58)&(g<=177)&(g-r>=7)&(g-b>=2)&(sd>=2.5)&(sd<=20)
    green = (g-r>=14)&(g-b>=10)
    dark = (g<=nd.uniform_filter(g,17)-8)&(g-r>=10)&(g-b>=5)
    vivid = green|dark
    context = mapped|base|shelf|channel|fringe
    eligible = open_land & mat & context
    core = eligible & (slope<=7) & (mapped | (base & vivid) |
             (vivid & (shelf|channel|fringe) & (hollow>=1)))
    joined = eligible & (vivid|mapped|base|((potential>=15)&(slope<=6)))
    patch = retain(joined & nd.maximum_filter(core,5),core,7,3)
    # A mapped stream and the channel in the survey can diverge by tens
    # of metres. Keep weaker valley shoulders in the review layer.
    close = (channel & (stream<=30)) | (shelf & (distance<=5))
    confidence = mapped | (close & ((potential>=12)|dark)) | (fringe & (potential>=20))
    # Roadside meadow at the highway bend. The largest initial candidate
    # includes pasture-like grass, a track and buildings. Hold this window.
    y,x = np.ogrid[:game.shape[0],:game.shape[1]]
    roadside = ((WEST+5+x*STEP-8012)**2+(NORTH+5+y*STEP+2482)**2 <= 380**2)
    high = patch & ~base & confidence & ~roadside
    high = retain(high, high & (vivid|mapped), 4, 2)
    held = patch & ~base & ~high
    patch = (patch & base) | high
    uncertain = eligible & ~base & ~patch & (vivid | mapped |
                ((shelf|channel)&(slope<5)&(potential>=12)))
    review = held | retain(uncertain, uncertain,5,5)
    # Flag blue, dark, smooth patches near lake pixels for inspection.
    # The field stays unchanged even where shoreline dates disagree.
    shade = base & valid & (distance<=12)&(g<=80)&(g-b<=-6)&(sd<9)
    check = retain(shade,shade,6,6)
    return base, patch, review, lake, shelf, channel, mapped, check


def build():
    sites = json.loads((DATA/'field/sites.json').read_text())
    game = np.fromfile(OUT/'game.bin','u1').reshape(SHAPE)
    valid = np.load(AIR/'aerial.npy')
    groves = np.fromfile(AIR/'cover.bin','u1').reshape(SHAPE)&3
    channels = drainage(sites['drainage']['lines'])
    result = classify(game, fields(), np.load(AIR/'samples.npy'), valid, groves, channels)
    base, patch, review, lake, shelf, channel, mapped, check = result
    added = patch & ~base
    assert not ((base|patch|review)&lake).any()
    assert not ((patch|review)&(~valid|(groves>0))).any()
    assert not ((base|patch)&review).any()
    # Exclusive classes. Keep mapped support separate from inferred detail.
    code = np.select([lake,base&patch,base,added,review],[5,2,1,3,4],0).astype('u1')
    code[check] = 6
    code.tofile(OUT/'cover.bin')
    def area(mask):
        return round(int(mask.sum())*STEP*STEP/10000,2)
    doc = dict(west=WEST,north=NORTH,step=STEP,shape=SHAPE,threshold=BASE_THRESHOLD,
               base=area(base), check=area(check), overlap=area(base&patch), added=area(added),
               review=area(review), total=area(base|added), water=area(lake),
               mappedAdded=area(mapped&added), shoreAdded=area(shelf&added),
               streamAdded=area(channel&added&~shelf), excluded=area(~valid))
    print(doc,flush=True)
    for p in sites['photos']:
        y,x = int((p['z']-NORTH)//STEP),int((p['x']-WEST)//STEP)
        p['class'] = int(code[y,x])
        i,j = np.ogrid[-30:31,-30:31]
        view = code[y-30:y+31,x-30:x+31][i*i+j*j<=900]
        p['near'] = [area((view==1)|(view==2)|(view==6)),area(view==3),area(view==4)]
        if p['file'][13:-5] in ('f5b254e93aed','a184070f33af','4d2f70dadef4','cb6468b8c43f','ec2cfdf3c40f','c72479781605','1f0f5d4dc095','2e999c9fef47'):
            print(p['title'],p['class'],p['near'])
    doc['photos'] = sites['photos']
    (OUT/'study.json').write_text(json.dumps(doc,ensure_ascii=False))


if __name__=='__main__':
    build()
