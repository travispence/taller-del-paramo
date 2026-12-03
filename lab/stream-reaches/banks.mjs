import * as T from '../../vendor/three/three.module.js';
import {generateFungi} from '../fungi/model.mjs';
import {fungiGeometry} from '../fungi/export.mjs';
import {arrange,random,seatRock,specimen,worldXZ} from '../llaviucu-boulders/placement.mjs';
import {crustFinish,cushionSites,fruitingColony,hostLayers,paintHost} from '../llaviucu-boulders/growth.mjs';
import {makeGrowthMeshes} from '../llaviucu-boulders/terrain.mjs';
import {mineralGrain} from '../rock-surface/mineral-grain.mjs';

// The bed grid has even Z spacing. X columns have identical widths in each
// row and shear with the reach centerline. Interpolate its actual two faces.
export function bankTerrain(bed, nx, nz) {
  const p=bed.attributes.position, stride=nx+1, z0=p.getZ(0);
  const dz=(p.getZ(nz*stride)-z0)/nz;
  return (x,z)=>{
    const row=Math.min(nz-1,Math.max(0,Math.floor((z-z0)/dz)));
    const k=row*stride, v=Math.max(0,Math.min(1,(z-p.getZ(k))/dz));
    const at=i=>p.getX(k+i)*(1-v)+p.getX(k+stride+i)*v;
    let lo=0,hi=nx;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(at(mid)>x)hi=mid;else lo=mid;}
    const u=Math.max(0,Math.min(1,(x-at(lo))/(at(hi)-at(lo))));
    const a=k+lo,b=a+stride;
    return u+v<=1 ? p.getY(a)*(1-u-v)+p.getY(a+1)*u+p.getY(b)*v :
      p.getY(a+1)*(1-v)+p.getY(b)*(1-u)+p.getY(b+1)*(u+v-1);
  };
}

// Reuse the meadow study's three groups, placing each on a reach bank. Keep
// the dominant rock's seed, yaw and size for a direct comparison with Taller.
export function bankPlacements(field) {
  const source=arrange('meadow',4477), centers=source.slice(0,3);
  const stations=[2.1,-5.6,-11.2];
  return source.map(p=>{
    const group=(p.id-1)%3,side=group===1?-1:1,center=centers[group];
    // Translate each cluster as one rigid group. Projecting each member to
    // a separate shore normal can squeeze the smaller rocks into the anchor.
    const at=stations[group], across=p.x-center.x, along=p.z-center.z;
    const shore=z=>field.center(z)+side*field.width(z);
    const slope=(shore(at+.1)-shore(at-.1))/.2, norm=Math.hypot(1,slope);
    const x=shore(at)+side*1.35+(side*across+slope*along)/norm;
    const z=at+(-side*slope*across+along)/norm;
    return {...p,x,z};
  });
}

export function bankBuilder() {
  const studio=makeGrowthMeshes(),cache=new Map();
  const material=crustFinish(mineralGrain(new T.MeshLambertMaterial({vertexColors:true})));
  const generated=new T.Group(), bodies=new Map();
  const fungusMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const up=new T.Vector3(0,1,0);
  function clear() {
    for(const item of generated.children) {
      if(item.isInstancedMesh) item.dispose();
      else if(item.userData.contactGrass) item.geometry.dispose();
    }
    generated.clear();generated.removeFromParent();
  }
  function build(poses,field,terrain) {
    const waterAt=(x,z)=>field.surface(z,(x-field.center(z))/field.width(z));
    const dry=(x,z)=>terrain(x,z)>waterAt(x,z)+.035;
    for(const pose of poses) {
      let saved=cache.get(pose.id);
      if(!saved) {
        const model=specimen(pose), geometry=new T.BufferGeometry();
        geometry.setAttribute('position',new T.BufferAttribute(model.positions,3));
        geometry.setAttribute('normal',new T.BufferAttribute(model.normals,3));
        geometry.setIndex(new T.BufferAttribute(model.indices,1));
        geometry.setAttribute('lichenCover',new T.BufferAttribute(new Float32Array(model.positions.length/3),1));
        geometry.setAttribute('color',new T.BufferAttribute(new Float32Array(model.positions.length),3));
        saved={model,geometry,layers:hostLayers(model,'field')};cache.set(pose.id,saved);
      }
      const {model,geometry,layers}=saved;
      pose.y=seatRock(pose,model,terrain);
      const growth=paintHost(model,pose,poses,terrain,'field',layers);
      geometry.attributes.lichenCover.array.set(growth.lichenMask);geometry.attributes.lichenCover.needsUpdate=true;
      const color=geometry.attributes.color;color.array.set(growth.color);color.needsUpdate=true;
      const stone=new T.Mesh(geometry,material);
      stone.position.set(pose.x,pose.y,pose.z);stone.rotation.y=pose.yaw;
      stone.castShadow=stone.receiveShadow=true;generated.add(stone);
      for (const root of fruitingColony(model,growth,pose,'field')) {
        const [wx,wz]=worldXZ(pose,root.point[0],root.point[2]);
        if (pose.y+root.point[1]<=waterAt(wx,wz)+.025) continue;
        const preset=root.recipe.preset;
        if (!bodies.has(preset)) bodies.set(preset,fungiGeometry(generateFungi({...root.recipe,scale:1,seed:4182})));
        const body=new T.Mesh(bodies.get(preset),fungusMaterial);
        body.position.fromArray(root.point);body.quaternion.setFromUnitVectors(up,new T.Vector3(...root.normal));
        body.scale.setScalar(root.recipe.scale);stone.add(body);
      }
      if(pose.size>.42) {
        const grass=studio.grass(model,pose,growth,terrain,dry);
        grass.userData.contactGrass=true;generated.add(grass);
      }
      if(pose.id<=3) {
        const aboveWater=point=>{
          const [x,z]=worldXZ(pose,point[0],point[2]);
          return pose.y+point[1]>waterAt(x,z)+.025;
        };
        const tufts=studio.lichens(model,growth,pose.seed,aboveWater);
        if(tufts) {
          tufts.position.copy(stone.position);tufts.rotation.y=pose.yaw;generated.add(tufts);
        }
        const sites=cushionSites(model,growth,random(pose.seed)).filter(({point})=>aboveWater(point));
        if(sites.length) {
          const moss=studio.cushions(sites);
          moss.position.copy(stone.position);moss.rotation.y=pose.yaw;generated.add(moss);
        }
      }
    }
    return generated;
  }
  return {build,clear};
}
