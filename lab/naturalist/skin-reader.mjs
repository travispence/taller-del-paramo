// Read the live procedural-animals bone texture for static exports and
// camera fitting. Same five-texel layout as the game's MIT-licensed
// vendor/procedural-animals/src/core/render/dqs.js. Multiple skin layers
// belong to the coat renderer and should never duplicate the body.
import {Vector3,Vector4,Quaternion} from '/experiments/flight/vendor/three.module.js';

export function covering(m){
  return m.geometry?.isInstancedBufferGeometry&&['shells','fins'].includes(m.name)||
    m.isInstancedMesh&&m.geometry?.attributes?.aBind&&m.name.endsWith(' fur');
}

export function skinReader(mesh){
  const {position,normal,skinWeight,skinIndex}=mesh.geometry.attributes;
  const table=mesh.material.uniforms?.uDQ?.value?.image?.data;
  if(!position||!skinWeight||!skinIndex||!table)return;
  const real=new Vector4(),dual=new Vector4(),r=new Vector4(),d=new Vector4(),ref=new Vector4();
  const p=new Vector3(),s=new Vector3(),rotation=new Quaternion(),translation=new Quaternion();
  const dot=k=>table[k]*p.x+table[k+1]*p.y+table[k+2]*p.z+table[k+3];
  return (i,target,outNormal)=>{
    p.fromBufferAttribute(position,i);
    ref.fromArray(table,20*skinIndex.getX(i));
    real.setScalar(0);dual.setScalar(0);target.setScalar(0);
    let weight=0;
    for(let j=0;j<4;j++){
      const w=skinWeight.getComponent(i,j);
      if(!(w>0))continue;
      const k=20*skinIndex.getComponent(i,j);
      s.set(dot(k+8),dot(k+12),dot(k+16));
      target.addScaledVector(s,w);weight+=w;
      r.fromArray(table,k);d.fromArray(table,k+4);
      const sign=ref.dot(r)<0?-w:w;
      real.addScaledVector(r,sign);dual.addScaledVector(d,sign);
    }
    if(!weight)return target.copy(p);
    const mag=real.length();
    if(mag<1e-8)throw Error('A joint has no orientation.');
    real.multiplyScalar(1/mag);dual.multiplyScalar(1/mag);
    rotation.set(real.x,real.y,real.z,real.w);
    target.divideScalar(weight).applyQuaternion(rotation);
    if(outNormal&&normal)outNormal.fromBufferAttribute(normal,i).applyQuaternion(rotation);
    translation.set(dual.x,dual.y,dual.z,dual.w).multiply(rotation.conjugate());
    return target.addScaledVector(translation,2);
  };
}
