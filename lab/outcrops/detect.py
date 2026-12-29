"""Detect likely shadowed ledges on the game grid. Reference traces are read only by evaluate()."""
import time
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import rasterio as rio
from rasterio.enums import Resampling
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
from rasterio.io import MemoryFile

HERE = Path(__file__).resolve().parent
GAME = HERE.parents[2] / 'cajas-expedition/experiments/flight/data'
OUT = HERE.parents[1] / 'output/outcrops'
ARCHIVE = Path('/Volumes/Possum/cuenca-imagery/products/cuenca-combined-2026-10-10')
SIZE, N, PAD = 2000, 1344, 72
STEP = SIZE / N
WEST, NORTH = -10000, -11000
BOUNDS = (-10000, -9940, 13200, 9940)
PILOT = (5, 5)
BOX = (280, -360, 1120, 440)
GRID = json.loads((GAME / 'east/valley.json').read_text())['grid']
MX, MY = json.loads((GAME / 'terrain.json').read_text())['metresPerDegree']
assert GRID[:5] == [581, 498, 40, -79.34, -2.89]
assert abs(GRID[5]-GRID[3]-23200/MX)<1e-7 and abs(GRID[6]-GRID[4]-19880/MY)<1e-7


def geography(x, z):
    return GRID[3] + (10000+x)/MX, GRID[4] + (9940-z)/MY


def terrain(dem):
    with rio.open(dem) as src:
        assert src.crs.to_epsg()==4326
        z,x = np.mgrid[-9940:9941:20,-10000:13201:20]
        u,v = ~src.transform * geography(x,z)
        heights = nd.map_coordinates(src.read(1), [v-.5,u-.5], order=1)
        assert heights.min()>1500 and heights.max()<5000
    slope_z,slope_x = np.gradient(heights,20)
    slopes = np.degrees(np.arctan(np.hypot(slope_z,slope_x)))
    base = np.fromfile(GAME/'land-cover.bin',np.uint8,count=501*498).reshape(498,501)
    east = np.fromfile(GAME/'east/cells.bin',np.uint8,offset=80*498*2,count=80*498).reshape(498,80)
    return heights, slopes, np.hstack([base,east])[::-1]


def image_tile(src, i, j, method):
    x,z = WEST+i*SIZE, NORTH+j*SIZE
    pad = PAD*STEP
    bb = (*geography(x-pad,z+SIZE+pad), *geography(x+SIZE+pad,z-pad))
    win = from_bounds(*transform_bounds(4326,src.crs,*bb), transform=src.transform)
    bands = [1,2,3] if src.count>=3 else [1]
    return src.read(bands,window=win,out_shape=(len(bands),N+2*PAD,N+2*PAD),
                    boundless=False,resampling=method)


def jpeg(path, rgb):
    with MemoryFile() as mem:
        with mem.open(driver='JPEG',width=rgb.shape[2],height=rgb.shape[1],count=3,
                      dtype='uint8',quality=91,transform=rio.Affine.translation(1,1)) as dst:
            dst.write(rgb)
        path.write_bytes(mem.read())


def detect(rgb, valid, i, j, fields):
    heights, slopes, cover = fields
    x0,z0 = WEST+i*SIZE, NORTH+j*SIZE
    delta = (np.arange(N+2*PAD)+.5-PAD)*STEP
    x,z = x0+delta,z0+delta
    gx = np.clip(np.rint((x+10000)/40).astype(int),0,580)
    gz = np.clip(np.rint((z+9940)/40).astype(int),0,497)
    classes = cover[np.ix_(gz,gx)]
    valid &= (classes!=1)&(classes!=5)&(classes!=8)&(classes!=9)
    valid &= ((x>=-10000)&(x<=13200))[None,:] & ((z>=-9940)&(z<=9940))[:,None]
    # Thin shadows with brighter shoulders on opposite sides. Allow a few
    # missing pixels across joints. Exclude deep water and dark tree crowns.
    grey = rgb[0]*.32+rgb[1]*.5+rgb[2]*.18
    grey = grey.astype('float32')
    background = nd.uniform_filter(grey,13)
    contrast = background-grey
    signal = np.zeros_like(grey)
    for dy,dx in [(0,4),(3,3),(4,0),(3,-3)]:
        np.maximum(signal, np.minimum(np.roll(grey,(dy,dx),(0,1)),
                   np.roll(grey,(-dy,-dx),(0,1)))-grey, out=signal)
    dark = valid & (background>55) & (contrast>12) & (signal>10)
    labels,count = nd.label(nd.maximum_filter(dark,3),np.ones((3,3)))
    found = []
    for k, (row,col) in enumerate(nd.find_objects(labels),1):
        if max(row.stop-row.start,col.stop-col.start)<17: continue
        yy,xx = np.nonzero((labels[row,col]==k) & dark[row,col])
        if len(xx)<12: continue
        yy+=row.start
        xx+=col.start
        cx,cz = xx.mean(),yy.mean()
        if not (PAD<=cx<PAD+N and PAD<=cz<PAD+N): continue
        # Orthogonal regression followed by local transverse centroids.
        a,b = xx-cx, yy-cz
        theta = .5*np.arctan2(2*(a*b).sum(),(a*a-b*b).sum())
        c,s = np.cos(theta), np.sin(theta)
        u,v = a*c+b*s, b*c-a*s
        span = np.ptp(u)
        if span*STEP<24 or span<5.8*v.std() or len(u)/span<.68: continue
        strength = contrast[yy,xx].mean()
        if strength<18: continue
        iz,ix = round((z0+(cz+.5-PAD)*STEP+9940)/20),round((x0+(cx+.5-PAD)*STEP+10000)/20)
        slope = float(slopes[iz,ix])
        if slope<4: continue
        bins = np.minimum(((u-u.min())/7).astype(int),max(1,int(span/7)-1))
        weights = contrast[yy,xx]
        den = np.bincount(bins,weights)
        idx = den>0
        cross = np.bincount(bins,v*weights)[idx]/den[idx]
        along = np.bincount(bins,u*weights)[idx]/den[idx]
        along[0],along[-1] = u.min(),u.max()
        line = np.stack((x0+STEP*(cx+.5-PAD+c*along-s*cross),
                         z0+STEP*(cz+.5-PAD+s*along+c*cross)),axis=1).round().astype(int)
        length = round(float(np.linalg.norm(np.diff(line,axis=0),axis=1).sum()))
        score = round(35*min(1,strength/43)+25*min(1,slope/31)+
                      25*min(1,span*STEP/90)+15*min(1,span/(12*v.std()+1)))
        ident = hashlib.sha256(line.astype('<i4').tobytes()).hexdigest()[:10]
        found.append(dict(id=ident,line=line.tolist(),length=length,score=score,
                          slope=round(slope),elevation=round(float(heights[iz,ix])),
                          contrast=round(float(strength))))
    return found


def samples(line):
    points = np.array(line)
    return np.vstack([np.linspace(a,b,max(1,int(np.ceil(np.linalg.norm(a-b)/2))),endpoint=False)
                      for a,b in zip(points,points[1:])]+[points[-1:]])


def evaluate(rows):
    manual = json.loads((HERE.parent/'togllacocha/survey.json').read_text())['outcrops']
    refs = [samples(line) for line in manual]
    ref_tree = cKDTree(np.vstack(refs))
    tested = []
    for r in rows:
        pts = samples(r['line'])
        within = np.all((pts>=BOX[:2]) & (pts<=BOX[2:]),axis=1)
        if within.any():
            tested.append(pts[within])
            r['near'] = round(float((ref_tree.query(pts[within])[0]<=10).mean()*100))
    auto = np.vstack(tested) if tested else np.empty((0,2))
    tree = cKDTree(auto)
    d = [tree.query(p)[0] for p in refs]
    return dict(count=len(tested),perLine=[round(float((a<=10).mean()*100),1) for a in d],
                matched=sum(int((a<=10).mean()>=.5) for a in d),
                coverage=round(float((np.hstack(d)<=10).mean()*100),1),
                supported=round(float((ref_tree.query(auto)[0]<=10).mean()*100),1) if len(auto) else 0)


def overview(fields):
    heights,_,classes = fields
    dy,dx = np.gradient(heights,20)
    shade = (1+.85*dx+dy)/np.sqrt(1+dx**2+dy**2)
    tint = np.clip((heights-3600)/1000,0,1)
    colors = [130+90*tint,156+53*tint,124+71*tint]
    water = classes[np.ix_(np.arange(len(heights))//2,np.arange(heights.shape[1])//2)]==9
    rgb = np.clip(np.array(colors)*(.38+.53*shade),0,255).astype('uint8')
    rgb[:,water] = np.array([72,123,135])[:,None]
    jpeg(OUT/'relief.jpg',rgb)


def context():
    base = json.loads((GAME/'terrain.json').read_text())
    east = json.loads((GAME/'east/valley.json').read_text())
    places = []
    for lake in base['lakes']+east['lakes']:
        if not lake['name']: continue
        x,z = round((lake['x']-250)*40),round((248.5-lake['y'])*40)
        if -10000<=x<=13200 and -9940<=z<=9940:
            places.append([lake['name'],x,z,round(lake['area'])])
    routes = json.loads((GAME/'routes.json').read_text())['etapa']
    trails = [[[round(x),round(z)] for x,z in line] for r in routes for line in r['lines']]
    photos = json.loads((GAME/'field/sites.json').read_text())['photos']
    return dict(places=sorted(places,key=lambda p:-p[3]),trails=trails,photos=photos)


def dump(file,obj):
    temp = file.with_suffix('.tmp')
    temp.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
    temp.replace(file)


def run(args):
    OUT.mkdir(parents=True,exist_ok=True)
    fields = terrain(args.dem)
    print('Terrain ready',flush=True)
    tiles = [PILOT]
    if args.region:
        tiles += sorted([(i,j) for j in range(11) for i in range(12) if (i,j)!=PILOT],
                        key=lambda p:(p[1],p[0]))
    version = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()[:12]
    rows,counts = [],[]
    small = np.zeros((3,11*112,12*112),dtype='uint8')
    with rio.open(args.archive/'mosaic.tif') as src, rio.open(args.archive/'mosaic.source-index.tif') as index:
        assert src.transform==index.transform and src.crs==index.crs
        for i,j in tiles:
            start = time.monotonic()
            name = f'{i}-{j}'
            record,chip = OUT/(name+'.json'),OUT/(name+'.jpg')
            cache = json.loads(record.read_text()) if args.resume and record.exists() else {}
            if cache.get('version')==version and chip.exists():
                found,covered = cache['rows'],cache['aerial']
                with rio.open(chip) as tile:
                    preview=tile.read(out_shape=(3,112,112),resampling=Resampling.average)
            else:
                rgb = image_tile(src,i,j,Resampling.bilinear)
                valid = image_tile(index,i,j,Resampling.nearest)[0]>=3
                core = rgb[:,PAD:-PAD,PAD:-PAD]
                covered = int(valid[PAD:-PAD,PAD:-PAD].sum())
                print('read',round(time.monotonic()-start,2),flush=True)
                found = detect(rgb,valid,i,j,fields)
                print('traced',round(time.monotonic()-start,2),flush=True)
                jpeg(chip,core)
                preview = core.reshape(3,112,12,112,12).mean(axis=(2,4)).astype('uint8')
                dump(record,dict(rows=found,version=version,aerial=covered))
            small[:,j*112:(j+1)*112,i*112:(i+1)*112]=preview
            rows.extend(found)
            counts.append([i,j,len(found),covered])
            if (i,j)==PILOT:
                print('Pilot',evaluate(found),flush=True)
            print(f'{len(counts)}/{len(tiles)} {name} {len(found)} total {len(rows)} in {time.monotonic()-start:.1f}s',flush=True)
    if args.region:
        overview(fields)
        jpeg(OUT/'overview.jpg',small)
        rows.sort(key=lambda r:(-r['score'],r['id']))
        stats=evaluate(rows)
        print('Final',stats,flush=True)
        dump(OUT/'region.json',dict(version=version,rows=rows,benchmark=stats,tiles=counts,
                                    bounds=BOUNDS,box=BOX,**context()))


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('dem',type=Path)
    parser.add_argument('--archive',type=Path,default=ARCHIVE)
    parser.add_argument('--region',action='store_true')
    parser.add_argument('--resume',action='store_true')
    run(parser.parse_args())
