// Optional real-data regression check. Node 22.15+ and the adjacent game
// checkout are sufficient. Keep changes in memory as Taller's server does.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import { previewWorld, previewWaterways } from './preview-world.mjs';
import { makeGround } from './ground.mjs';
import { liveLakes } from './live-lakes.mjs';
import { style, originalGround, siteLakes } from './model.mjs';

const flight = path => new URL('../../../cajas-expedition/experiments/flight/'+path, import.meta.url);
const { Scene } = await import(flight('vendor/three.module.js'));
const { makeHike, bearing, followHike } = await import(flight('js/expedition-route.js'));
const { createPilot } = await import(flight('js/motion.js'));
const { shoreRingSegments } = await import(flight('js/shore-habitat.js'));
const routes = JSON.parse(await readFile(flight('data/routes.json'),'utf8'));
const hike = makeHike(routes);
const source = flight('js/world.js');
const transforms = new Map([
  [source.href, previewWorld], [flight('js/field-landscape.js').href, previewWaterways],
]);
registerHooks({
  resolve(specifier,context,next) {
    return next(specifier==='./taller-waterways.js' && context.parentURL===source.href
      ? './field-landscape.js' : specifier,context);
  },
  load(url,context,next) {
    const module = next(url,context);
    const edit = transforms.get(url);
    if (!edit) return module;
    const text = typeof module.source==='string' ? module.source : new TextDecoder().decode(module.source);
    return { ...module, source:edit(text) };
  },
});
globalThis.fetch = async url => {
  const path = new URL(url);
  assert.ok(path.href.startsWith(flight('').href),'unexpected asset '+url);
  try { return new Response(await readFile(path)); }
  catch (error) {
    if (error.code==='ENOENT') return new Response(null,{status:404});
    throw error;
  }
};
const { createWorld } = await import(source);
async function landscape(settings) {
  const studioGround = makeGround(settings);
  const world = await createWorld(new Scene(), { studioGround, hillRelief:settings, trailData:routes,
    withPlantTextures:false, withTerrainMesh:settings.lakes, withMappedReaches:true, withFieldSites:true });
  return { world, studioGround };
}

function trail(world) {
  let total=0, count=0;
  for (let s=3; s<995; s+=2) {
    const {x,z} = hike.at(s), yaw = bearing(hike.at(s-2),hike.at(s+2));
    const dx=.57*Math.cos(yaw), dz=.57*Math.sin(yaw);
    total+=Math.abs(world.sampleBase(x+dx,z+dz)-world.sampleBase(x-dx,z-dz));
    count++;
  }
  return total/count;
}

function traverse(world) {
  const pilot = Object.assign(createPilot(),hike.points[0],{mode:'walk'});
  pilot.y=world.sampleHeight(pilot.x,pilot.z)+1.85;
  const cursor = {index:1,direction:1};
  for (let i=0; i<20000 && followHike(pilot,.04,world,hike,cursor,false); i++) {}
  assert.ok(!pilot.walkingBlocked && pilot.distance>999,'the guided kilometre is blocked');
  return pilot.distance;
}

function banks({ world:w, studioGround }) {
  const pos = w.streamMesh.geometry.attributes.position;
  const cut = studioGround.field?.incision;
  let low=0, total=0;
  for (let i=0; i<w.streams.sections; i+=9) {
    const center = 5*i+1, x=pos.getX(center), z=pos.getZ(center);
    if (w.sampleWater(x,z)) continue;
    for (const k of [center-1,center+1]) {
      const u=pos.getX(k), v=pos.getZ(k), half=Math.hypot(u-x,v-z);
      if (half<.1) continue;
      const px=u+.55*(u-x)/half, pz=v+.55*(v-z)/half;
      if (w.sampleWater(px,pz)) continue;
      const level=pos.getY(k)-(cut?.[k] ?? 0);
      if (w.sampleBase(px,pz)<level-.02) low++;
      total++;
    }
  }
  return { low,total,rate:low/total };
}

function verifyLevels(before,after,settings) {
  const shifts = new Map(Object.entries(settings.lakeOffsets).map(([id,n])=>[+id,n]));
  const original = before.waterGroup.getObjectByName('Mapped Cajas lakes').geometry.attributes;
  const fitted = after.waterGroup.getObjectByName('Mapped Cajas lakes').geometry.attributes;
  assert.equal(original.position.count,fitted.position.count);
  assert.equal(before.lakes.length,after.lakes.length);
  const levels = [];
  for (const lake of before.lakes) {
    const other = after.lakes[lake.index], offset = shifts.get(lake.sourceId) || 0;
    assert.ok(Math.abs(other.worldY-lake.worldY-offset)<.001);
    assert.deepEqual(other.outline,lake.outline);
    if (!shifts.has(lake.sourceId)) continue;
    levels.push({ name:lake.name, mapped:lake.waterLevel, preview:other.waterLevel });
  }
  assert.equal(levels.length,shifts.size);
  const sampled = new Set();
  for (let i=0; i<fitted.position.count; i++) {
    const lake = after.lakes[Math.floor(fitted.lakeUv.getZ(i)*after.lakes.length)];
    // Survey centroids can fall on land. Pick a real inside point.
    if (i%3===0 && !sampled.has(lake.index)) {
      const p = fitted.position;
      const x = (p.getX(i)+p.getX(i+1)+p.getX(i+2))/3;
      const z = (p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3;
      if (Math.abs(after.sampleWaterLevel(x,z)-lake.worldY)<.001) sampled.add(lake.index);
    }
    assert.equal(fitted.position.getX(i),original.position.getX(i));
    assert.equal(fitted.position.getZ(i),original.position.getZ(i));
    assert.ok(Math.abs(fitted.position.getY(i)-lake.worldY)<.001,'water plane and sample disagree');
  }
  assert.equal(sampled.size, after.lakes.length, 'each polygon has a matching water sampler');
  return levels;
}

function checkAllLevels(before, { world, studioGround }, initial) {
  const field = studioGround.levels;
  const live = liveLakes(world,field);
  const { position, lakeUv } = world.waterGroup.getObjectByName('Mapped Cajas lakes').geometry.attributes;
  const original = position.array.slice();
  const base = world.lakes.map(lake => lake.waterLevel);
  live.bind(position,{ lakeUv });
  const terrain = world.terrainGroup.children.filter(mesh => mesh.material===world.terrainMaterial)
    .map(mesh => {
      const p = mesh.geometry.attributes.position;
      live.bind(p);
      return { p, original:p.array.slice() };
    });
  // Check the reach of one edit in metres. Clipped shore cells have far
  // more vertices per square metre than the open hills.
  const id = siteLakes.toreadora, lake = world.lakes.find(lake=>lake.sourceId===id);
  const points = lake.outline.map(([u,v]) => world.gridToWorld(u,v,0));
  const xs = points.map(p=>p.x), zs = points.map(p=>p.z);
  const west=Math.min(...xs), east=Math.max(...xs), north=Math.min(...zs), south=Math.max(...zs);
  const limit = 196+Math.SQRT2*world.meta.cell; // fade radius plus one triangle
  live.set({ ...initial.lakeOffsets, [id]:-35 });
  let local=0;
  for (const { p, original } of terrain) for (let i=0; i<p.count; i++) {
    if (p.getY(i)===original[i*3+1]) continue;
    const x=p.getX(i), z=p.getZ(i);
    const distance=Math.hypot(Math.max(0,west-x,x-east),Math.max(0,north-z,z-south));
    assert.ok(distance<=limit,'one lake moved distant ground at '+x+','+z);
    local++;
  }
  assert.ok(local>0,'Toreadora should move its banks');
  const offsets = Object.fromEntries(before.lakes.map(lake => [lake.sourceId, lake.index % 2 ? 50 : -50]));
  live.set(offsets);
  const levels = verifyLevels(before,world,{ lakeOffsets:offsets });
  // The bank and camera sampler must agree with every rendered water
  // vertex, even in triangles containing two lakes moving opposite ways.
  for (let i=0; i<position.count; i++) {
    const id = Math.floor(lakeUv.getZ(i)*world.lakes.length);
    const shift = world.lakes[id].waterLevel-base[id];
    const actual = field.sample(position.getX(i),position.getZ(i));
    assert.ok(Math.abs(actual-shift)<.001,'shoreline detached at water vertex '+i);
  }
  let moved=0, unchanged=0;
  for (const { p, original } of terrain) for (let i=0; i<p.count; i++) {
    const lift = field.sample(p.getX(i),p.getZ(i));
    assert.ok(Math.abs(p.getY(i)-original[i*3+1]-lift)<.001,'terrain vertex and sampler disagree');
    if (p.getY(i)!==original[i*3+1]) moved++;
    else unchanged++;
  }
  assert.ok(moved>local && unchanged>0,'edits should move banks and preserve distant ground');
  // Known dry points from the game's survey-ring checks, including islands
  // smaller than a grid cell. Exercise both raised and lowered water.
  const islands = [
    [4535,225.381,229.341], [4554,321.326,310.237], [4555,302.658,308.651],
    [4948,158.100,154.446], [4948,160.494,152.096],
    [4962,328.474,167.955], [4962,321.992,162.910], [4962,324.237,171.151],
    [4962,314.855,182.655], [4962,310.454,180.992], [4962,322.586,163.899],
  ];
  assert.equal(islands.length,world.lakes.reduce((n,lake) => n+(lake.islands?.length ?? 0),0));
  for (const [id,gx,gy] of islands) {
    const {x,z} = world.gridToWorld(gx,gy,0);
    const lake = world.lakes.find(lake => lake.sourceId === id);
    assert.ok(!world.sampleWater(x,z) && world.sampleHeight(x,z)>lake.worldY+.3, 'submerged island on '+id);
  }
  live.set({});
  verifyLevels(before,world,{ lakeOffsets:{} });
  live.set(initial.lakeOffsets);
  assert.deepEqual(position.array,original,'reset must restore the fitted mesh exactly');
  for (const { p, original } of terrain) assert.deepEqual(p.array,original,'reset changed a terrain vertex');
  return { adjusted:levels.length, islands:islands.length, waterVertices:position.count,
    terrain:{toreadoraOnly:local,allLakes:moved,unchanged} };
}

function shores(before,after) {
  const counts = [1,5,12,25,40].map(m=>({m,total:0,original:0,fitted:0}));
  for (const lake of before.lakes) {
    const other = after.lakes[lake.index];
    const { segments } = shoreRingSegments(lake.outline,before.meta);
    for (const { x,z,ux,uz,start,end } of segments) {
      const steps = Math.ceil((end-start)/12);
      for (let i=0; i<steps; i++) {
        const s=(end-start)*(i+.5)/steps, u=x+s*ux, v=z+s*uz;
        const sign = before.sampleWater(u+.5*uz,v-.5*ux) ? -1 : 1;
        const dx=sign*uz, dz=-sign*ux;
        if (before.sampleWater(u+.5*dx,v+.5*dz) || !before.sampleWater(u-.5*dx,v-.5*dz)) continue;
        for (const row of counts) {
          const a=u+dx*row.m, b=v+dz*row.m;
          if (Math.abs(a)>before.width/2-1 || Math.abs(b)>before.depth/2-1 ||
              before.sampleWater(a,b) || after.sampleWater(a,b)) break;
          if (before.streams.contains(a,b) || after.streams.contains(a,b)) continue;
          row.total++;
          if (before.sampleBase(a,b)<lake.worldY-1) row.original++;
          if (after.sampleBase(a,b)<other.worldY-1) row.fitted++;
        }
      }
    }
  }
  return counts;
}

// Sum the uphill parts along the source drainage lines. A shelf across a
// channel can make a flat stretch climb even if its end points still agree.
function uphill(world) {
  let metres=0;
  for (const line of world.field.drainage.lines) {
    let previous;
    for (const [x,z] of line) {
      if (world.sampleWater(x,z)) { previous=undefined; continue; }
      const h=world.sampleBase(x,z);
      if (previous!==undefined && h>previous) metres+=h-previous;
      previous=h;
    }
  }
  return metres;
}

const edit=style('original');
const reference=await landscape(originalGround(edit));
const fitted=await landscape(edit);
const levels=verifyLevels(reference.world,fitted.world,edit);
const lakes=shores(reference.world,fitted.world);
const paths={original:trail(reference.world),fitted:trail(fitted.world),walked:traverse(fitted.world)};
const streams={original:banks(reference),fitted:banks(fitted),
  uphill:{original:uphill(reference.world),fitted:uphill(fitted.world)}};
const stress = checkAllLevels(reference.world,fitted,edit);
console.log(JSON.stringify({count:fitted.world.lakes.length,levels,stress,lakes,paths,streams,grid:fitted.studioGround.changes},null,2));
assert.ok(lakes.every(row=>row.total>0 && row.fitted<row.original));
assert.ok(lakes.filter(row=>row.m<=5).every(row=>row.fitted===0));
assert.ok(paths.fitted<paths.original && streams.fitted.rate<streams.original.rate);
assert.ok(streams.uphill.fitted<streams.uphill.original);
