"""Second-stage ranking for the aerial shadow detector. See README for validation."""
import json
from collections import defaultdict
from pathlib import Path
import numpy as np
import rasterio
from rasterio.enums import Resampling
from scipy.special import expit
from scipy.optimize import minimize
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
from detect import OUT, HERE, ARCHIVE, SIZE, WEST, NORTH, STEP, N, geography, dump

# Half of the longest permitted trace plus 24 m of surrounding context.
PAD = 144

def context_tile(src, i, j):
    x,z=WEST+i*SIZE,NORTH+j*SIZE
    pad=PAD*STEP
    bounds=(*geography(x-pad,z+SIZE+pad),*geography(x+SIZE+pad,z-pad))
    win=from_bounds(*transform_bounds(4326,src.crs,*bounds),transform=src.transform)
    return src.read([1,2,3],window=win,out_shape=(3,N+2*PAD,N+2*PAD),
                    resampling=Resampling.bilinear)


FEATURES = ['slope', 'elevation', 'contrast', 'turn', 'road', 'bright',
            'deep', 'green', 'continuity', 'variation']


def profile(r, rgb, i, j):
    # Sample both flanks at 24 equal intervals along each polyline.
    p = np.array(r['line'])
    delta = np.diff(p,axis=0)
    arc = np.r_[0,np.linalg.norm(delta,axis=1).cumsum()]
    t = np.linspace(.04,.96,24)*arc[-1]
    at = np.column_stack([np.interp(t,arc,col) for col in p.T])
    dx,dz = np.gradient(at,axis=0).T
    normal = np.column_stack((-dz,dx))/np.maximum(np.hypot(dx,dz),.01)[:,None]
    offsets = np.array([-24,-18,-12,-9,-6,-3,-1.5,0,1.5,3,6,9,12,18,24])
    pts = at[:,None,:]+normal[:,None,:]*offsets[:,None]
    u,v = np.floor((pts-[WEST+i*SIZE,NORTH+j*SIZE])/STEP+PAD).astype(int).transpose(2,0,1)
    if min(u.min(),v.min())<0 or max(u.max(),v.max())>=rgb.shape[1]:
        raise ValueError('Profile outside tile overlap')
    red,green,blue = rgb[:,v,u].astype(float)
    light = .32*red+.5*green+.18*blue
    centre = light[:,6:9].min(axis=1)
    sides = np.stack((light[:,:6],light[:,::-1][:,:6]))
    # A nearby bright stripe with a darker far shoulder is typical of roads.
    peak = sides[:,:,2:6].max(axis=2)
    stripe = ((peak>185)&(peak-sides[:,:,:2].mean(axis=2)>50)).mean(axis=1).max()
    flank = sides[:,:,:5]
    coherent = (peak.min(axis=0)-centre>18).mean()
    return [r['slope'],r['elevation'],r['contrast'],1-np.linalg.norm(p[-1]-p[0])/arc[-1],
            stripe,(flank>185).mean(),(flank<48).mean(),
            (green-red).mean(),coherent,flank.std()]


def measure(rows,archive):
    # Read one padded image at a time and use the tile closest to the trace.
    groups = defaultdict(list)
    for k,r in enumerate(rows):
        p=np.asarray(r['line'])
        a,b=(p.max(axis=0)+p.min(axis=0))/2
        groups[(int((a-WEST)//SIZE),int((b-NORTH)//SIZE))].append(k)
    matrix=np.empty((len(rows),len(FEATURES)))
    with rasterio.open(archive/'mosaic.tif') as src:
        for (i,j),indices in sorted(groups.items()):
            rgb=context_tile(src,i,j)
            for k in indices:
                matrix[k]=profile(rows[k],rgb,i,j)
    return matrix


def fit(x,y):
    mean=x.mean(axis=0)
    std=np.maximum(x.std(axis=0),1e-5)
    a=np.column_stack([np.ones(len(x)),(x-mean)/std])
    def loss(w):
        z=a@w
        return (np.logaddexp(0,z).sum()-z@y+2*(w[1:]@w[1:]),
                a.T@(expit(z)-y)+4*np.r_[0,w[1:]])
    result=minimize(loss,np.zeros(a.shape[1]),jac=True,method='L-BFGS-B')
    if not result.success:
        raise RuntimeError(result.message)
    def predict(pts):
        return expit(result.x[0]+np.clip((pts-mean)/std,-3,3)@result.x[1:])
    return predict,result.x


def run():
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('--archive',type=Path,default=ARCHIVE)
    parser.add_argument('--reuse',action='store_true',help='Use a cached feature matrix for unchanged imagery and profiles')
    args=parser.parse_args()
    data=json.loads((OUT/'review.json').read_text())
    decisions=json.loads((HERE/'aerial-review.json').read_text())
    rows=data['rows']
    codes=decisions['decisions']
    assert decisions['version']==data['version'] and set(codes)=={r['id'] for r in rows if r['score']>=90}
    cache=OUT/('profiles-'+data['version']+'.npy')
    x=np.load(cache) if args.reuse else measure(rows,args.archive)
    if not args.reuse:
        np.save(cache,x)
    train=[i for i,r in enumerate(rows) if r['id'] in codes]
    y=np.array([int(decisions['reasons'][codes[rows[i]['id']]][0]=='accepted') for i in train])
    # Spatial cross validation. Keep each 2 km cell together.
    xy=np.array([np.mean(rows[i]['line'],axis=0) for i in train])
    tiles=np.floor((xy-[WEST,NORTH])/SIZE).astype(int)
    folds=(tiles[:,0]+2*tiles[:,1])%5
    held=np.zeros(len(y))
    for f in range(5):
        mask=folds!=f
        predict,_=fit(x[train][mask],y[mask])
        held[~mask]=predict(x[train][~mask])
    predict,coef=fit(x[train],y)
    scores=predict(x)
    scores[train]=held
    initial=np.array([rows[i]['score'] for i in train])
    def metrics(rank):
        # Concordance including tied scores, and accepted count among first 50.
        d=rank[y==1,None]-rank[y==0]
        return dict(auc=round(float((d>0).mean()+.5*(d==0).mean()),3),
                    accepted50=int(y[np.argsort(-rank,kind='stable')[:50]].sum()))
    priority=initial*(100+np.rint(100*held))/200
    print('Original and held-out',metrics(initial),metrics(priority))
    print('Coefficients',dict(zip(FEATURES,coef[1:].round(2))))
    for code in decisions['reasons']:
        chunk=held[[codes[rows[i]['id']]==code for i in train]]
        print(code,len(chunk),chunk.mean().round(2))
    # Preserve original priorities and the membership of the reference queue.
    dump(OUT/'ranking.json',dict(version=data['version'],before=metrics(initial),after=metrics(priority),
         scores=np.rint(100*scores).astype(int).tolist()))
    for i in np.argsort(-held)[:20]:
        r=rows[train[i]]
        print(i+1,codes[r['id']],r['id'],round(100*held[i]),r['line'][0],r['length'],r.get('trail'))
if __name__=='__main__':
    run()
