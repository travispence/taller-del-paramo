// Optional bearing check in a Playwright page. Uses the rendered instance,
// including an independently translated origin on the close batch.
export async function boughRays(samples){
  const {camera,scene}=window.survey||window.transect;
  const {Raycaster,Vector2}=await import('./vendor/three.module.js');
  const ray=new Raycaster(),surfaces=[],c=document.querySelector('#world-canvas');
  scene.traverseVisible(o=>{
    if(o.isMesh&&o.count!==0&&(/wood$|^Llaviucu ·|Polylepis.*limb/i.test(o.name)||o.geometry.attributes._cover))surfaces.push(o);
  });
  // Display batches are reused when the lens changes. Their native
  // render path has its own culling, while Three ray tests read cached
  // batch spheres. Rebuild those only in this private diagnostic page.
  for(const m of surfaces)if(m.isInstancedMesh)m.computeBoundingSphere();
  return samples.map(([x,y])=>{
    ray.setFromCamera(new Vector2(x*2/c.clientWidth-1,1-y*2/c.clientHeight),camera);
    const hits=ray.intersectObjects(surfaces,false).filter(h=>{
      if(!h.object.name.startsWith('Llaviucu'))return true;
      return h.uv.x<1.75;
    });
    return [x,y,...hits.slice(0,3).map(h=>[h.object.name,h.faceIndex,+h.distance.toFixed(2),h.uv?.toArray().map(v=>+v.toFixed(2))])];
  });
}
