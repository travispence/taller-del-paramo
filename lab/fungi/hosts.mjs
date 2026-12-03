import * as T from '../../vendor/three/three.module.js';
import {mineralGrain} from '../rock-surface/mineral-grain.mjs';
import {generateRock} from '../rock-surface/rock.mjs';
import {growWood} from '../polylepis-wood.mjs';
import {woodMesh} from '../polylepis-trail.mjs';
import {trailBarkSkin} from '../polylepis-bark.mjs';
import {mountAtHit} from './mount.mjs';

import {bankSubstrate} from './bank-substrate.mjs';

export function specimenHost(support,seed=4182,preset,roots=[]) {
  let mesh, target;
  const outward = new T.Vector3(0, 1, 0);
  if(support==='log' || support==='floor') {
    const stems=roots.map(({point:[x,,z]})=>[x,support==='log'?.123:z]);
    mesh=new T.Mesh(bankSubstrate(support,seed,undefined,'detail',{preset,stems}),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
    if(support==='floor') return mesh;
    target=new T.Vector3(.001,.10,0);outward.set(0,0,1);
  } else if (support === 'trunk') {
    const tree = growWood(28, {stage:34, habit:'leaning', age:.86});
    const bark = new T.CanvasTexture(trailBarkSkin());
    bark.colorSpace = T.SRGBColorSpace;
    bark.wrapS = bark.wrapT = T.RepeatWrapping;
    mesh = woodMesh(tree, 28, .09, new T.MeshStandardMaterial({map:bark, side:T.DoubleSide}));
    mesh.geometry.computeVertexNormals();
    target = new T.Vector3(...tree.axes[0].points[3].slice(0, 3));
    outward.set(0, 0, 1);
  } else {
    const rock = generateRock({shape:'moraine', size:1.15, seed:4477, resolution:48,
      support:'shared-v1', surfaceStyle:'mossy-crevice', mossCover:.68});
    const geometry = new T.BufferGeometry();
    for (const [key, array] of Object.entries({position:rock.geometry.positions,
      normal:rock.geometry.normals, color:rock.ecology.surface})) {
      geometry.setAttribute(key, new T.BufferAttribute(array, 3));
    }
    geometry.setIndex(new T.BufferAttribute(rock.geometry.indices, 1));
    mesh = new T.Mesh(geometry, mineralGrain(new T.MeshStandardMaterial({vertexColors:true})));
    target = new T.Vector3(.05, 0, .06);
  }
  const ray = new T.Raycaster(target.clone().addScaledVector(outward, 2), outward.negate());
  const hit = ray.intersectObject(mesh).find(h=>h.faceIndex<(mesh.geometry.userData.hostFaces??Infinity));
  // Put the selected host face at the origin, in the GLB's mounting frame.
  centreHost(mesh, support, hit, ray.ray.direction);
  return mesh;
}

// Reframe the actual picked triangle while preserving the tree's native up.
export function centreHost(mesh, support, hit, direction) {
  const inverse = mesh.matrixWorld.clone().invert();
  const localHit = {point:hit.point.clone().applyMatrix4(inverse), face:hit.face};
  const frame = mountAtHit(localHit, support, direction.clone().transformDirection(inverse), new T.Matrix4());
  frame.invert().decompose(mesh.position, mesh.quaternion, mesh.scale);
  mesh.updateMatrixWorld();
}

// Wrap each body's root onto the curved host. Work in the mounting frame so
// the export remains a reusable, metre-scale cluster without the host mesh.
export function fitColony(model, host) {
  const positions = model.positions.slice();
  const trunk = ['trunk','log'].includes(model.recipe.support);
  const out = trunk ? new T.Vector3(0,0,1) : new T.Vector3(0,1,0);
  const ray = new T.Raycaster();
  const vertex = new T.Vector3();
  for (const [i, root] of model.roots.entries()) {
    const point = new T.Vector3(...root.point);
    const target = point.clone();
    let hit;
    // Wide colonies can wrap past the edge of the trunk. Pull outlying
    // roots in towards the known good centre until they reach bark again.
    for (let attempt=0; attempt<8; attempt++) {
      ray.set(target.clone().addScaledVector(out,.24), out.clone().negate());
      hit = ray.intersectObject(host).find(h=>h.faceIndex<(host.geometry.userData.hostFaces??Infinity));
      if (hit && hit.distance < .48) break;
      hit = null;
      target.multiplyScalar(.5);
    }
    if (!hit) continue;
    const mount = mountAtHit(hit, model.recipe.support, ray.ray.direction);
    const end = model.roots[i+1]?.first ?? positions.length/3;
    for (let v=root.first; v<end; v++) {
      vertex.fromArray(model.positions,v*3).sub(point).applyMatrix4(mount).toArray(positions,v*3);
    }
  }
  return {...model, positions};
}
