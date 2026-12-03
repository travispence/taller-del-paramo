import test from 'node:test';
import assert from 'node:assert/strict';
import {arrange,seatRock,specimen,worldXZ} from './placement.mjs';
import {branchingSites,paintHost,pocketRoots,fruitingColony} from './growth.mjs';
import {terrainHeight} from './terrain.mjs';

function medianNearest(rocks) {
  const distances=rocks.map(p=>Math.min(...rocks.filter(q=>p!==q).map(q=>Math.hypot(p.x-q.x,p.z-q.z))));
  distances.sort((a,b)=>a-b);
  const mid=Math.floor(distances.length/2);
  return (distances[mid]+distances[mid-1])/2;
}

for(const site of ['meadow','bed']) {
  test(site+' placement across seven paired seeds',()=>{
    for(const seed of [1,4,12,193,809,4477,85972]) {
      const group=arrange(site,seed), scatter=arrange(site,seed,'scatter');
      assert.deepEqual(group,arrange(site,seed));
      const identities=rocks=>rocks.map(({x,z,...identity})=>identity);
      assert.deepEqual(identities(group),identities(scatter));
      assert.equal(group.length,site==='bed'?62:18);
      if(seed===4477) assert.ok(medianNearest(group)<medianNearest(scatter));
    }
  });
  test(site+' supports, surface controls and attachment geometry',()=>{
    const rocks=arrange(site,4477), terrain=(x,z)=>terrainHeight(site,x,z);
    for(const rock of rocks) {
      const g=specimen(rock), p=g.positions;
      rock.y=seatRock(rock,g,terrain);
      let top=-Infinity;
      for(let k=0;k<p.length;k+=3) {
        const [x,z]=worldXZ(rock,p[k],p[k+2]);
        const clearance=rock.y+p[k+1]-terrain(x,z);
        if(p[k+1]===0) assert.ok(clearance<0,'exposed basal support');
        top=Math.max(top,clearance);
      }
      assert.ok(top>0,'completely buried');
      if(rock.id!==1) continue;
      const bare=paintHost(g,rock,rocks,terrain,'bare'), seam=paintHost(g,rock,rocks,terrain,'seam');
      assert.equal(pocketRoots(g,bare).length,0);
      const roots=pocketRoots(g,seam);assert.ok(roots.length>0);
      for(const root of roots) {
        const abc=g.indices.slice(root.triangle*3,root.triangle*3+3);
        assert.ok(abc.every(i=>seam.above[i]>=.045));
        assert.ok(root.normal[1]>=.5);
        assert.ok(Math.abs(Math.hypot(...root.normal)-1)<1e-6);
        for(let c=0;c<3;c++) assert.equal(root.point[c],Array.from(abc).reduce((sum,i)=>sum+p[i*3+c],0)/3);
      }
      const n=seam.above.filter(v=>v>0).length;
      console.log(site,'host qualifying moss vertices (%)',100*seam.mossMask.filter(x=>x>=.35).length/n,
        'roots',roots.length,'reference below centre grade (m)',terrain(rock.x,rock.z)-rock.y);
    }
    console.log(site,'median nearest (field / scatter, m)',medianNearest(rocks),medianNearest(arrange(site,4477,'scatter')));
  });
}

test('matched fracture pass preserves the meadow seat and cuts into the same host',()=>{
  const pose=arrange('meadow',4477)[0],old=specimen(pose,1),current=specimen(pose);
  const terrain=(x,z)=>terrainHeight('meadow',x,z);
  assert.deepEqual(current.indices,old.indices);
  assert.equal(seatRock(pose,current,terrain),seatRock(pose,old,terrain));
  let deepest=0;
  for(let k=0;k<old.positions.length;k+=3) {
    const move=Math.hypot(...[0,1,2].map(j=>old.positions[k+j]-current.positions[k+j]));
    // Revision 2 subdivides after metric scaling. Float32 midpoints can differ by one ULP.
    if(old.positions[k+1]===0) assert.ok(move<3e-7);
    deepest=Math.max(deepest,move);
  }
  assert.ok(deepest>.20 && deepest<.23);
});

test('face crust, seam moss and fruiting use the same seated host',()=>{
  const poses=arrange('meadow',4477),pose=poses[0],model=specimen(pose);
  const terrain=(x,z)=>terrainHeight('meadow',x,z);
  pose.y=seatRock(pose,model,terrain);
  const growth=paintHost(model,pose,poses,terrain,'field');
  const open=[],seams=[];
  for(let i=0;i<growth.above.length;i++) {
    if(growth.above[i]<=0) {
      assert.equal(growth.lichenMask[i]+growth.mossMask[i]+growth.pocketMask[i],0);continue;
    }
    if(growth.damp[i]<.30) open.push(i);
    if(growth.damp[i]>.69) seams.push(i);
  }
  const mean=(mask,group)=>group.reduce((sum,i)=>sum+mask[i],0)/group.length;
  assert(mean(growth.lichenMask,open)>mean(growth.lichenMask,seams)+.15);
  assert(mean(growth.mossMask,seams)>mean(growth.mossMask,open)+.20);
  const fruit=fruitingColony(model,growth,pose,'field');
  assert(fruit.length>=1 && fruit.length<=3);
  assert.deepEqual(fruit,fruitingColony(model,growth,pose,'field'));
  for(const hit of fruit) {
    const ids=model.indices.subarray(hit.triangle*3,hit.triangle*3+3);
    assert(mean(growth.pocketMask,ids)>=.21 && mean(growth.mossMask,ids)>=.35);
  }
  assert.equal(fruitingColony(model,growth,pose,'bare').length,0);
});

test('crown cover and raised lichen share a seated host without filling every patch',()=>{
  const poses=arrange('meadow',4477),pose=poses[0],model=specimen(pose);
  const terrain=(x,z)=>terrainHeight('meadow',x,z);
  pose.y=seatRock(pose,model,terrain);
  const cover=paintHost(model,pose,poses,terrain,'field');
  const sites=branchingSites(model,cover,pose.seed);
  assert(sites.length>0);
  assert.deepEqual(sites,branchingSites(model,cover,pose.seed));
  assert(sites.every(s=>s.normal[1]>.25 && s.height>0));
  const crown=cover.mossMask.filter((_,i)=>model.positions[i*3+1]>.82*model.bounds.max[1]);
  assert(crown.some(v=>v>.5) && crown.some(v=>v<.08));
  const bare=paintHost(model,pose,poses,terrain,'bare');
  assert.deepEqual(branchingSites(model,bare,pose.seed),[]);
  assert(fruitingColony(model,cover,pose,'field').every(hit=>hit.recipe.preset.endsWith('puffballs')));
});
