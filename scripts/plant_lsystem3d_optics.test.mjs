import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3,Ray,Box3} from 'three';
import {growPlantDetailV1} from './plant_lsystem3d_optics.mjs';
import {PLANT_MODELS,plantSettings} from './plant_lsystem3d_plants.mjs';

test('optical detail leaves the original production frames and draws intact on a new seed',()=>{
  for(const model of ['gaultheria','chuquiraga','epidendrum','pedicularis','eryngium','cerastioides','orthrosanthus',
    'lupinus','gentianella','pinguicula','berberis','brachyotum','oreocallis','valeriana','hyssopifolia']){
    const settings={seed:20127};
    const before=[],after=[];
    PLANT_MODELS[model](settings,surfaces=>{
      for(const [name,original] of Object.entries(surfaces)){
        surfaces[name]=(mesh,f,p,rng)=>{
          before.push([name,f,p]);
          return original(mesh,f,p,rng);
        };
      }
    });
    const mesh=growPlantDetailV1(model,settings,(name,f,p)=>after.push([name,f,p]));
    assert.ok(before.length>0);
    assert.deepEqual(before,after);
    assert.ok(mesh.pos.every(Number.isFinite));
    assert.ok(mesh.idx.every(i=>i>=0&&i*3<mesh.pos.length));
  }
});

function tissue(mesh,organ){
  const vertices=[],bounds=new Box3();
  for(let i=organ.start;i<organ.end;i++){
    const v=new Vector3().fromArray(mesh.pos,3*mesh.idx[i]);
    vertices.push(v);bounds.expandByPoint(v);
  }
  return {...organ,bounds,vertices};
}

// Independent check using Three's ray/triangle intersections. Assess both
// directions so a thin petal emerging through a wide leaf is counted too.
function crosses(a,b){
  const ray=new Ray(),hit=new Vector3(),dir=new Vector3(),v=b.vertices;
  for(let i=0;i<a.vertices.length;i++){
    const start=a.vertices[i],end=a.vertices[3*Math.floor(i/3)+(i%3+1)%3];
    dir.subVectors(end,start);
    const length=dir.length();
    if(!length)continue;
    ray.set(start,dir.normalize());
    if(!ray.intersectsBox(b.bounds))continue;
    for(let j=0;j<v.length;j+=3){
      if(ray.intersectTriangle(v[j],v[j+1],v[j+2],false,hit)&&hit.distanceTo(start)<length)return true;
    }
  }
  return false;
}

test('spathe and leaf clearance holds on both approved seed pairs',()=>{
  for(const model of ['gaultheria','orthrosanthus'])for(const variant of [0,1]){
    const seed=(plantSettings(model).seed+3793*variant)%100000;
    const parts=[];
    const mesh=growPlantDetailV1(model,{seed},(name,frame,_,start,end)=>parts.push({name,frame,start,end}));
    const leaves=[],flowers=[];
    for(const part of parts){
      const target=['spathe','leaf'].includes(part.name)?leaves:flowers;
      target.push(tissue(mesh,part));
    }
    assert.ok(leaves.length&&flowers.length);
    for(const leaf of leaves)for(const flower of flowers){
      if(!leaf.bounds.intersectsBox(flower.bounds))continue;
      // A terminal bud grows at the exact same base as its sheathing spathe.
      if(leaf.name==='spathe'&&flower.name==='bud'&&leaf.frame.pos===flower.frame.pos)continue;
      assert.equal(crosses(leaf,flower)||crosses(flower,leaf),false,model+' '+variant+' '+leaf.name+' cuts '+flower.name);
    }
  }
});

test('joining unequal rings closes each seam without splitting a shading vertex',async()=>{
  const {Mesh}=await import('./plant_lsystem3d.mjs');
  const {whorl}=await import('./plant_lsystem3d_petals.mjs');
  const f={pos:[0,0,0],H:[0,1,0],L:[1,0,0],U:[0,0,1]};
  const counts=[5,7,13,18,9,5,4],edges=new Map();
  const mesh=new Mesh();
  whorl(mesh,f,counts,(j,u)=>({p:[Math.cos(u*2*Math.PI),j,Math.sin(u*2*Math.PI)],c:[40,80,120]}));
  const vertices=counts.reduce((a,b)=>a+b);
  assert.equal(mesh.pos.length/3,vertices);
  assert.equal(mesh.triangles,vertices*2-counts[0]-counts.at(-1));
  for(let i=0;i<mesh.idx.length;i+=3){
    const tri=mesh.idx.slice(i,i+3);
    assert.equal(new Set(tri).size,3);
    for(let j=0;j<3;j++){
      const a=tri[j],b=tri[(j+1)%3],key=Math.min(a,b)+':'+Math.max(a,b);
      const visits=edges.get(key)??[];
      visits.push(Math.sign(b-a));
      edges.set(key,visits);
    }
  }
  let open=0;
  for(const [edge,directions] of edges){
    if(directions.length===2)assert.equal(directions[0]+directions[1],0);
    else{
      assert.equal(directions.length,1);
      const [a,b]=edge.split(':').map(Number);
      assert.ok(b<counts[0]||a>=vertices-counts.at(-1),'interior seam at '+edge);
      open++;
    }
  }
  assert.equal(open,counts[0]+counts.at(-1));
});

test('the compact Brachyotum cymes leave at most four leaf and bell crossings per plant',()=>{
  for(const variant of [0,1]){
    const model='brachyotum',organs=[];
    const seed=(plantSettings(model).seed+3793*variant)%100000;
    const mesh=growPlantDetailV1(model,{seed},(name,frame,_,start,end)=>{
      organs.push({name,frame,start,end});
    });
    const parts=organs.map(o=>tissue(mesh,o));
    const leaves=parts.filter(o=>o.name==='leaf'),bells=parts.filter(o=>o.name==='bell');
    assert.ok(leaves.length>=200&&bells.length>=80);
    let crossings=0;
    for(const leaf of leaves)for(const bell of bells){
      if(!leaf.bounds.intersectsBox(bell.bounds))continue;
      if(crosses(leaf,bell)||crosses(bell,leaf))crossings++;
    }
    // Even coarse calyx hairs count as contacts. The solver is allowed to
    // turn blades while preserving every flower, leaf base and stem length.
    assert.ok(crossings<=4,'variant '+variant+' · '+crossings+' contacts');
  }
});
