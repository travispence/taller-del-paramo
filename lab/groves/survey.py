"""Study highland canopy in Taller's local municipal reference tiles."""
import json
from pathlib import Path
import numpy as np
import rasterio
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT.parent / 'cajas-expedition/experiments/flight/data'
AIR, OUT = ROOT/'output/outcrops', ROOT/'output/groves'
WEST, NORTH, STEP = -10000, -9940, 10
SHAPE = (1988,2320)


def fields():
    east = DATA/'east/cells.bin'
    def grid(name, band, east_band, dtype='u1'):
        def read(path, w, offset):
            return np.fromfile(path, dtype, count=498*w, offset=498*w*offset).reshape(498,w)
        return np.hstack((read(DATA/name,501,band), read(east,80,east_band)))[::-1]
    raw = grid('terrain.bin',0,0,'<u2')
    h = (raw & 32767).astype('f4') * .25
    slope = np.degrees(np.arctan(np.hypot(*np.gradient(h,40))))
    land = grid('land-cover.bin',0,2)
    share = grid('land-cover.bin',1,3)
    zone = grid('field/zones.bin',0,4)&15
    def expand(a):
        return a.repeat(4,0).repeat(4,1)[2:-2,2:-2]
    return [expand(a) for a in (h,slope,raw>>15,land,share,zone)]


def features():
    # The cached 2 km tiles start 1,060 m north of the game. Bin pixel
    # centres to 10 m cells. No per-tile normalization or edge padding.
    idx = ((np.arange(1344)+.5)*200/1344).astype(int)
    bins = (idx[:,None]*200+idx).ravel()
    count = np.bincount(bins)
    def mean(a):
        return (np.bincount(bins,a.ravel())/count).reshape(200,200)
    result = np.empty((4,2200,2400),dtype='f4')
    for j in range(11):
        for i in range(12):
            tile = AIR/f'{i}-{j}.jpg'
            with rasterio.open(tile) as ds:
                assert ds.shape==(1344,1344)
                r,g,b = ds.read().astype('f4')
            y = .3*r+.5*g+.2*b
            sd = np.sqrt(np.maximum(0,mean(y*y)-mean(y)**2))
            result[:,j*200:j*200+200,i*200:i*200+200] = mean(r),mean(g),mean(b),sd
        print('row',j,flush=True)
    return result[:,106:2094,:2320].copy()


def source_mask(archive):
    # Follow the same projection, bounds, overlap and provenance codes
    # as the outcrop builder. Reject mixed 10 m bins conservatively.
    import sys
    sys.path.insert(0,str(ROOT/'lab/outcrops'))
    from detect import image_tile, PAD, Resampling
    valid = np.zeros((2200,2400),bool)
    idx = ((np.arange(1344)+.5)*200/1344).astype(int)
    bins = (idx[:,None]*200+idx).ravel()
    with rasterio.open(archive/'mosaic.source-index.tif') as src:
        for j in range(11):
            for i in range(12):
                air = image_tile(src,i,j,Resampling.nearest)[0,PAD:-PAD,PAD:-PAD]>=3
                count = json.loads((AIR/f'{i}-{j}.json').read_text())['aerial']
                if int(air.sum())!=count:
                    raise ValueError(f'Source index and cached tile differ at {i}-{j}')
                bad = np.bincount(bins[~air.ravel()],minlength=40000)
                valid[200*j:200*j+200,200*i:200*i+200] = bad.reshape(200,200)==0
            print('index',j,flush=True)
    return valid[106:2094,:2320].copy()


def classify(rgb_sd, grids, valid):
    h,slope,water,land,share,zone = grids
    r,g,b,sd = rgb_sd
    # A liberal colour envelope for the edge, a stricter one for the core.
    # Deep blue shadows and pale, low-texture ground fail these tests.
    allowed = (valid & (water==0) & np.isin(land,[1,3,4]) & (zone<3) &
               (h>=3500) & (h<=4300) & (slope<45))
    edge = allowed & (g-r>=13) & (g-b>-10) & (g-b<13) & (g>=48) & (g<=122) & (sd>=4) & (sd<=23)
    core = edge & (g-r>=19) & (g-b>=-7) & (g-b<=8) & (g>=57) & (g<=109) & (sd>=5)
    # Keep groups containing several adjacent core samples. Do this on
    # the joined raster so that no stand splits at a tile boundary.
    dense = core & (nd.convolve(core.astype('u1'),np.ones((3,3),'u1'),mode='constant')>=4)
    group,n = nd.label(edge & nd.binary_dilation(dense,iterations=2))
    sizes = np.bincount(group.ravel())
    cores = np.bincount(group[dense],minlength=n+1)
    keep = (sizes>=9)&(cores>=4)
    keep[0] = False
    patch = keep[group]
    # Require local corroboration. A single WorldCover cell should not
    # promote an entire hillside. Set the conifer reference aside too.
    support = nd.maximum_filter(share,size=5)>=64
    iz,ix = np.ogrid[:h.shape[0],:h.shape[1]]
    caution = ((WEST+STEP*ix+5-9291)**2 + (NORTH+STEP*iz+5+2411)**2)<1000**2
    return np.where(patch,np.where(support & ~caution,2,1),0).astype('u1')


def build(samples,valid):
    grids = fields()
    classes = classify(samples,grids,valid)
    share = grids[4]
    assert share.shape == classes.shape == SHAPE
    # Low two bits are the study class. The upper bits hold the original
    # 0..16 tree votes out of the sixteen WorldCover samples per cell.
    votes = np.rint(share/255*16).astype('u1')
    assert votes.max()<=16
    (classes | votes<<2).tofile(OUT/'cover.bin')
    def stats(mask):
        labels,n = nd.label(mask)
        return dict(ha=round(mask.sum().item()*.01,2),groups=n)
    groups = stats(classes>0)
    supported = stats(classes==2)
    review = stats(classes==1)
    added = stats((classes==2)&(share==0))
    photos = json.loads((DATA/'field/sites.json').read_text())['photos']
    for p in photos:
        y,x = int((p['z']-NORTH)//STEP),int((p['x']-WEST)//STEP)
        p['class'] = int(classes[y,x])
        p['votes'] = int(votes[y,x])
    doc = dict(west=WEST,north=NORTH,step=STEP,shape=SHAPE,excluded=int((~valid).sum()),groups=groups,
               supported=supported,review=review,added=added,photos=photos)
    (OUT/'study.json').write_text(json.dumps(doc,ensure_ascii=False))
    print({k:v for k,v in doc.items() if k!='photos'})
    for p in photos:
        if p['class'] or any(t in p['title'] for t in ['wood','twisted','Lichen','conifer','wetland shore']):
            print(p['title'],p['class'],p['votes'])


if __name__=='__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path,default=Path('/Volumes/Possum/cuenca-imagery/products/cuenca-combined-2026-10-10'))
    parser.add_argument('--reuse',action='store_true',help='Use local RGB statistics and source mask')
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    cache,mask = OUT/'samples.npy',OUT/'aerial.npy'
    if not args.reuse:
        np.save(cache,features())
        np.save(mask,source_mask(args.archive))
    build(np.load(cache),np.load(mask))
