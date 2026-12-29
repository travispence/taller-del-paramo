// CPU reconstruction of the skin vertex from threejs-procedural-animals
// (Majid Manzarpour, MIT). Retain the bind scale and antipodal correction.
// The returned Vector3 is scratch storage. Clone when keeping a position.
const {Vector3,Quaternion}=await import(new URL('../../../../cajas-expedition/experiments/flight/vendor/three.module.js',import.meta.url));
export function pose(render){
  const {position,skinIndex,skinWeight}=render.base.geometry.attributes;
  const d=render.dqs.data,b=skinIndex.array,w=skinWeight.array;
  const v=new Vector3(),q=new Quaternion();
  return function point(i){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const ref=b[4*i]*20;
    let px=0,py=0,pz=0,rx=0,ry=0,rz=0,rw=0,dx=0,dy=0,dz=0,dw=0;
    for(let j=4*i;j<4*i+4;j++){
      const k=b[j]*20,a=w[j]; if(!a)continue;
      px+=a*(x*d[k+8]+y*d[k+9]+z*d[k+10]+d[k+11]);
      py+=a*(x*d[k+12]+y*d[k+13]+z*d[k+14]+d[k+15]);
      pz+=a*(x*d[k+16]+y*d[k+17]+z*d[k+18]+d[k+19]);
      const t=d[k]*d[ref]+d[k+1]*d[ref+1]+d[k+2]*d[ref+2]+d[k+3]*d[ref+3]<0?-a:a;
      rx+=d[k]*t;ry+=d[k+1]*t;rz+=d[k+2]*t;rw+=d[k+3]*t;
      dx+=d[k+4]*t;dy+=d[k+5]*t;dz+=d[k+6]*t;dw+=d[k+7]*t;
    }
    q.set(rx,ry,rz,rw);const scale=2/q.lengthSq();
    v.set(px,py,pz).applyQuaternion(q.normalize());
    v.x+=scale*(rw*dx-dw*rx+ry*dz-rz*dy);
    v.y+=scale*(rw*dy-dw*ry+rz*dx-rx*dz);
    v.z+=scale*(rw*dz-dw*rz+rx*dy-ry*dx);
    return v;
  };
}
