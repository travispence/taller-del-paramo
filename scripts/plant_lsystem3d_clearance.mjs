// Offline correction for a sheath or leaf cutting through a nearby flower.
// Preserve the turtle frame and branch. Move only distal lamina tissue.
// Triangle ranges refer to the indexed mesh, with no rendering dependency.
import {orient,local} from './plant_lsystem3d.mjs';

const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

function bounds(points){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of points)for(let k=0;k<3;k++){
    if(p[k]<lo[k])lo[k]=p[k];
    if(p[k]>hi[k])hi[k]=p[k];
  }
  return {lo,hi};
}
function overlap(a,b){
  for(let i=0;i<3;i++)if(a.lo[i]>b.hi[i]||a.hi[i]<b.lo[i])return false;
  return true;
}

// Möller–Trumbore on a finite segment. An edge lying in a face is
// treated as contact. Only crossings require a new posture.
function pierces(a,b,[x,y,z]){
  const direction=sub(b,a),ab=sub(y,x),ac=sub(z,x),p=cross(direction,ac);
  const det=dot(ab,p);
  if(Math.abs(det)<1e-18)return false;
  const offset=sub(a,x),u=dot(offset,p)/det;
  if(u<0||u>1)return false;
  const q=cross(offset,ab),v=dot(direction,q)/det;
  if(v<0||u+v>1)return false;
  const t=dot(ac,q)/det;
  return t>0&&t<1;
}
function crosses(a,b){
  if(!overlap(a,b))return false;
  for(let k=0;k<3;k++){
    const next=(k+1)%3;
    if(pierces(a.v[k],a.v[next],b.v)||pierces(b.v[k],b.v[next],a.v))return true;
  }
  return false;
}

function tissue(mesh,{start,end},vertices){
  const points=[],triangles=[];
  for(let i=start;i<end;i+=3){
    const v=[];
    for(let j=i;j<i+3;j++){
      const id=mesh.idx[j],index=3*id;
      const p=vertices?vertices.get(id):mesh.pos.slice(index,index+3);
      points.push(p);v.push(p);
    }
    triangles.push({...bounds(v),v});
  }
  return {...bounds(points),triangles};
}

function collisions(leaf,flowers){
  let count=0;
  for(const flower of flowers){
    if(!overlap(leaf,flower))continue;
    if(leaf.triangles.some(a=>overlap(a,flower)&&flower.triangles.some(b=>crosses(a,b))))count++;
  }
  return count;
}

function* poses(spathe,long,short){
  for(const angle of long?[1,2]:[4,8,14,21,29]){
    yield [angle,0,1];
    yield [-angle,0,1];
    yield [0,angle,1];
    yield [0,-angle,1];
    if(spathe)yield [-angle,0,.78];
    if(!long&&angle>=14){
      for(const d of [-1,1])for(const x of [-1,1])yield [angle*d*.78,angle*x*.78,1];
    }
  }
  // Short, opposite blades around Brachyotum sometimes share almost
  // the same origin as their bell. Try its forward and backward folds.
  if(short)for(const angle of [38,57,76]){
    for(const u of [1,-1])for(const w of [0,1,-1]){
      yield [angle*u,angle*.57*w,1];
      yield [angle*.57*w,angle*u,.91];
    }
  }
}

export function avoidFlowers(mesh,organs){
  const short=organs.some(o=>o.name==='bell');
  const leaves=new Set(['spathe','leaf']);
  const flowers=organs.filter(o=>!leaves.has(o.name)).map(o=>tissue(mesh,o));
  for(const organ of organs){
    if(!leaves.has(organ.name))continue;
    let cost=collisions(tissue(mesh,organ),flowers);
    if(!cost)continue;
    const {frame,start,end}=organ,uvh=new Map();
    let len=0;
    for(let i=start;i<end;i++){
      const id=mesh.idx[i],at=id*3;
      if(uvh.has(id))continue;
      const v=sub(mesh.pos.slice(at,at+3),frame.pos);
      const h=dot(v,frame.H);
      uvh.set(id,[dot(v,frame.L),h,dot(v,frame.U)]);
      len=Math.max(len,h);
    }
    let best;
    for(const [bend,turn,scale] of poses(organ.name==='spathe',len>.08,short)){
      const shifted=new Map(),tip=orient(frame,[['&',bend],['+',turn]]);
      for(const [id,[l,h,u]] of uvh){
        const p=local(tip,l,h*scale,u);
        const amount=Math.min(1,Math.max(0,h/Math.min(.005,len*.2)));
        const at=id*3;
        for(let k=0;k<3;k++)p[k]=mesh.pos[at+k]*(1-amount)+amount*p[k];
        shifted.set(id,p);
      }
      const next=collisions(tissue(mesh,organ,shifted),flowers);
      if(next<cost){best=shifted;cost=next;}
      if(!cost)break;
    }
    if(best)for(const [id,p] of best)for(let k=0;k<3;k++)mesh.pos[3*id+k]=p[k];
  }
}
