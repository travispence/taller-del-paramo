import * as T from '../vendor/three/three.module.js';
import {random} from '../scripts/plant_lsystem3d.mjs';
import {fieldTree} from './polylepis-field.mjs';
import {groveStand} from './polylepis-grove.mjs';
import {prepareBark} from './polylepis-bark.mjs';
import {crownLobes} from './polylepis-leaves.mjs';
import {woodMesh,crownMesh,materials,terrain} from './polylepis-trail.mjs';
import {sample,attachments,spansFor,spanPoints,splitSpans} from './polylepis-timber.mjs';
import {createPhysics,timberShape} from './polylepis-physics.mjs';

const $=id=>document.getElementById(id), canvas=$('forest'), seed=405879763, width=1.65;
const storageKey='taller.crossing.v1', clamp=T.MathUtils.clamp;
const freshAir=()=>new Promise(resolve=>requestAnimationFrame(resolve));
async function start(){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.05,64);
  scene.background=new T.Color(0xc7cebd);scene.fog=new T.FogExp2(0xc7cebd,.060);
  scene.add(new T.HemisphereLight(0xfff5d5,0x747753,1.8));
  const sun=new T.DirectionalLight(0xffe5c1,1.4);sun.position.set(-4,8,3);scene.add(sun);
  const physics=createPhysics(await window.Ammo());
  await prepareBark(34);
  const shared=materials(), grain=document.createElement('canvas');
  grain.width=grain.height=128;
  const pen=grain.getContext('2d');
  pen.fillStyle='#bd966f';pen.fillRect(0,0,128,128);
  for(let r=5;r<90;r+=5){
    pen.beginPath();
    for(let i=0;i<=80;i++){
      const angle=i*Math.PI/40,ring=r*(1+.025*Math.sin(3*angle+r*.04));
      pen.lineTo(62+Math.cos(angle)*ring,65+Math.sin(angle)*ring*.94);
    }
    pen.strokeStyle='rgba(110,68,38,.3)';pen.stroke();
  }
  const endGrain=new T.CanvasTexture(grain);endGrain.colorSpace=T.SRGBColorSpace;
  const capMat=new T.MeshLambertMaterial({map:endGrain,side:T.DoubleSide});
  const models=[],trees=[], changed=new Map(), props=[], events=[], rng=random(seed);
  const prototypes=groveStand(seed,true);
  prototypes.push({seed:40,habit:"reclining",age:.88});
  for(const item of prototypes){
    const opts={habit:'leaning',age:.83,exposure:.55,stage:34,...item};
    const tree=fieldTree(item.seed,opts);
    const model={tree,opts,attach:attachments(tree),full:spansFor(tree)};
    model.lobes=crownLobes(tree,item.seed,opts.age,opts.exposure,opts.stage);
    model.data=timberShape(model,model.full);model.solid=physics.solid(model.data);
    model.batches=[false,true].map(far=>[
      woodMesh(tree,item.seed,opts.age*.34-opts.exposure*.33,shared.wood,far),
      crownMesh(tree,opts,shared.canopy,far,model.lobes)
    ].map(m=>{
      const batch=new T.InstancedMesh(m.geometry,m.material,1000);
      batch.count=0;batch.frustumCulled=false;batch.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(batch);
      return batch;
    }));
    models.push(model);await freshAir();
  }
  function plant(x,z,model,yaw){
    const object=new T.Object3D();object.position.set(x,0,z);object.rotation.y=yaw;object.updateMatrixWorld();
    trees.push({id:trees.length,model:models[model],object,staticBody:null});
  }
  plant(0,1.2,models.length-1,1.91);
  // A windthrown specimen leans over the near bank; the others grow upright.
  trees[0].object.rotateOnWorldAxis(new T.Vector3(1,0,0),.13);
  trees[0].object.updateMatrixWorld();
  plant(1.8,-width-1.65,1,0);plant(-2.2,-width-2,3,1.6);
  for(let i=0;trees.length<1000;i++){
    const x=(i%33-16)*2.95+(rng()-.5)*1.6;
    const row=Math.floor(i/33), z=(row-16)*2.95+(rng()-.5)*1.5;
    if((z<.7 && z>-width-.8) || (Math.abs(x)<3.6 && z>-5 && z<5)) continue;
    plant(x,z,Math.floor(rng()*models.length),rng()*Math.PI*2);
  }
  const groundMat=terrain(seed,[],32,32);
  groundMat.geometry.dispose();groundMat.material.map.wrapS=groundMat.material.map.wrapT=T.RepeatWrapping;
  groundMat.material.map.repeat.set(4,2);
  const wall=new T.MeshLambertMaterial({color:0x65604e});
  function box(x,y,z,w,h,d,mat){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z);scene.add(mesh);physics.box(x,y,z,w,h,d);
  }
  const bankMaterials=[wall,wall,groundMat.material,wall,wall,wall];
  box(0,-1.5,32,120,3,64,bankMaterials);
  box(0,-1.5,-32-width,120,3,64,bankMaterials);
  box(0,-2.5,-width/2,120,.4,width,new T.MeshLambertMaterial({color:0x526d69}));
  const stone=new T.IcosahedronGeometry(1,0), rockMat=new T.MeshLambertMaterial({color:0x79785e,flatShading:true});
  const rocks=new T.InstancedMesh(stone,rockMat,650), pebble=new T.Object3D();
  for(let i=0;i<650;i++){
    const x=(rng()-.5)*110,z=rng()*-width,sz=.05+rng()*.26;
    pebble.position.set(x,-2.31,z);pebble.scale.set(sz*1.6,sz,sz);pebble.rotation.y=rng()*6;
    pebble.updateMatrix();rocks.setMatrixAt(i,pebble.matrix);
  }scene.add(rocks);
  // Expose irregular strata and damp stones along the banks below foot level.
  const strata=new T.InstancedMesh(stone,rockMat,1100);
  for(let i=0;i<strata.count;i++){
    const bank=i%2,x=(rng()-.5)*108,y=-.12-rng()*2.15,size=.17+rng()*.62;
    pebble.position.set(x,y,bank?-width-.04:.04);
    pebble.scale.set(size*1.9,Math.min(size*.53,-y),.1+size*.19);
    pebble.rotation.set(0,rng()*.16,(rng()-.5)*.19);pebble.updateMatrix();strata.setMatrixAt(i,pebble.matrix);
    strata.setColorAt(i,new T.Color().setHSL(.16+rng()*.04,.12,.65+rng()*.27));
  }scene.add(strata);
  const blades=[],colours=[];
  for(let i=0;i<6300;i++){
    const bx=(rng()-.5)*76,bz=(rng()-.5)*76;
    if((bz<0 && bz>-width) || (Math.abs(bx)<.75 && bz>-.1 && bz<4)) continue;
    const h=.06+rng()**2*.34,col=new T.Color().setHSL(.16+rng()*.045,.20,.20+rng()*.14,T.SRGBColorSpace);
    for(let j=0;j<6;j++){
      const theta=rng()*Math.PI*2,c=Math.cos(theta),d=Math.sin(theta),w=.015+rng()*.018;
      blades.push(bx-d*w,.005,bz+c*w,bx+d*w,.005,bz-c*w,bx+h*c,h*(.55+rng()*.5),bz+h*d);
      for(let k=0;k<3;k++)colours.push(col.r,col.g,col.b);
    }
  }
  const grass=new T.BufferGeometry();grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));
  grass.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  scene.add(new T.Mesh(grass,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})));

  let x=0,z=3.25,foot=0,yaw=0,pitch=-.60,held=null,stepped=false,won=false,saveAt=0;
  let lastMsg=0,dirtyBatches=true,nearby=[],nearX=Infinity,nearZ=Infinity;
  function message(s){$('feedback').textContent=s;lastMsg=performance.now();}
  function cameraPose(){camera.position.set(x,foot+1.58,z);camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();}
  function updateNear(){
    if(Math.hypot(x-nearX,z-nearZ)<1 && !dirtyBatches && !props.some(p=>p.loose && p.body.b.isActive())) return;
    nearX=x;nearZ=z;nearby=[];
    const active=props.filter(p=>p.loose && p.body.b.isActive()).map(p=>p.data.centre.clone().applyMatrix4(p.object.matrixWorld));
    for(const t of trees){
      if(changed.has(t.id)) continue;
      const o=t.object.position, near=Math.hypot(x-o.x,z-o.z)<9;
      if(near) nearby.push(t);
      const collide=near || active.some(v=>Math.hypot(v.x-o.x,v.z-o.z)<8);
      if(collide && !t.staticBody) t.staticBody=physics.tree(t.model.solid,t.model.data,o,t.object.quaternion,false,-t.id-1);
      if(!collide && t.staticBody){physics.remove(t.staticBody);t.staticBody=null;}
    }
  }
  function fragment(t,id,spans,oldObject,loose){
    const model=t.model, group=new T.Group(),lookup=new Map(spans.map(s=>[s.axis,s]));
    const axes=spans.map(s=>({...model.tree.axes[s.axis],sourceIndex:s.axis,
      parent:s.lo>0?-1:model.tree.axes[s.axis].parent,points:spanPoints(model,s)}));
    const leaves=model.lobes.filter(l=>{const s=lookup.get(l.axisIndex);return s && l.at>=s.lo && l.at<s.hi;});
    group.add(woodMesh({axes},model.opts.seed,model.opts.age*.34-model.opts.exposure*.33,shared.wood),
      crownMesh(model.tree,model.opts,shared.canopy,false,leaves));
    for(const s of spans){
      const p=model.tree.axes[s.axis].points;
      for(const at of [s.lo,s.hi]){
        if(at===0 || at===p.length-1) continue;
        const c=sample(p,at),toward=sample(p,at+(at===s.lo?.015:-.015));
        const cap=new T.Mesh(new T.CircleGeometry(c[3]*1.04,14),capMat);
        cap.position.set(...c.slice(0,3));cap.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),
          new T.Vector3(...toward).sub(cap.position).normalize());group.add(cap);
      }
    }
    group.position.copy(oldObject.position);group.quaternion.copy(oldObject.quaternion);scene.add(group);group.updateMatrixWorld();
    const data=timberShape(model,spans),solid=physics.solid(data);
    const body=physics.tree(solid,data,group.position,group.quaternion,loose,loose?t.id+1:-t.id-1);
    const p={id,t,spans,data,solid,body,object:group,loose};props.push(p);return p;
  }
  function clearPiece(p){
    if(held?.p===p) release();
    physics.remove(p.body);physics.disposeSolid(p.solid);
    scene.remove(p.object);p.object.traverse(o=>o.geometry?.dispose());props.splice(props.indexOf(p),1);
  }
  function cutAt(e,replay=false){
    const t=trees[e.tree];if(!t) return false;
    const parts=changed.get(t.id),old=parts?.get(e.piece);
    if((parts && !old) || (!parts && e.piece!==0)) return false;
    const pair=splitSpans(t.model,old?.spans??t.model.full,e.axis,e.at);if(!pair) return false;
    const object=old?.object??t.object, map=parts??new Map(), next=Math.max(0,...map.keys())+1;
    const vector=v=>new T.Vector3(v.x(),v.y(),v.z());
    const motion=old?.loose ? {linear:vector(old.body.b.getLinearVelocity()),angular:vector(old.body.b.getAngularVelocity()),
      centre:old.data.centre.clone().applyMatrix4(object.matrixWorld)} : null;
    if(old) clearPiece(old);
    if(t.staticBody){physics.remove(t.staticBody);t.staticBody=null;}
    map.set(e.piece,fragment(t,e.piece,pair[0],object,old?.loose??false));
    const upper=fragment(t,next,pair[1],object,true);map.set(next,upper);changed.set(t.id,map);
    if(!replay){
      for(const p of props) if(p.loose) p.body.b.activate();
      if(motion){
        for(const p of [map.get(e.piece),upper]){
          const delta=p.data.centre.clone().applyMatrix4(p.object.matrixWorld).sub(motion.centre);
          physics.velocity(p.body,motion.angular.clone().cross(delta).add(motion.linear),motion.angular);
        }
      } else physics.velocity(upper.body,new T.Vector3(-Math.sin(yaw)*.75,.08,-Math.cos(yaw)*.75),
        new T.Vector3(-Math.cos(yaw)*.7,0,Math.sin(yaw)*.7));
    }
    events.push(e);dirtyBatches=true;nearX=Infinity;return true;
  }
  function save(){
    try{localStorage.setItem(storageKey,JSON.stringify({events,won,poses:props.filter(p=>p.loose).map(p=>({
      tree:p.t.id,id:p.id,pos:p.object.position.toArray(),q:p.object.quaternion.toArray()}))}));}
    catch{message('Local saves are unavailable in this browser.');}
  }
  function restore(){
    let saved;try{saved=JSON.parse(localStorage.getItem(storageKey));}catch{return;}
    if(!Array.isArray(saved?.events)) return;
    for(const e of saved.events) if(!cutAt(e,true)) break;
    for(const s of saved.poses??[]){
      const p=changed.get(s.tree)?.get(s.id);
      if(!p?.loose || !Array.isArray(s.pos) || s.pos.length!==3 || !Array.isArray(s.q) || s.q.length!==4 || ![...s.pos,...s.q].every(Number.isFinite)) continue;
      physics.remove(p.body);p.object.position.fromArray(s.pos);p.object.quaternion.fromArray(s.q).normalize();p.object.updateMatrixWorld();
      p.body=physics.tree(p.solid,p.data,p.object.position,p.object.quaternion,true,p.t.id+1);
    }
    won=!!saved.won;if(won) $('mission').textContent='Crossing complete · Explore the forest';
  }
  restore();
  function candidates(){
    return [...nearby.filter(t=>!changed.has(t.id)).map(t=>({t,spans:t.model.full,data:t.model.data,object:t.object,id:0})),...props];
  }
  const ray=new T.Raycaster(),localRay=new T.Ray(),inverse=new T.Matrix4(),a=new T.Vector3(),b=new T.Vector3(),nearest=new T.Vector3();
  function pick(pointer=new T.Vector2()){
    cameraPose();updateNear();ray.setFromCamera(pointer,camera);
    let best=4.2, hit=null;
    for(const p of candidates()){
      localRay.copy(ray.ray).applyMatrix4(inverse.copy(p.object.matrixWorld).invert());
      if(localRay.origin.distanceTo(p.data.centre)>10) continue;
      for(const s of p.spans){
        const path=p.t.model.tree.axes[s.axis].points;
        for(let i=Math.floor(s.lo);i<s.hi;i++){
          const lo=Math.max(i,s.lo),hi=Math.min(i+1,s.hi);
          a.fromArray(path[i]);b.fromArray(path[i+1]);
          if(lo>i)a.fromArray(sample(path,lo));if(hi<i+1)b.fromArray(sample(path,hi));
          const r=path[i][3]+.025;
          if(localRay.distanceSqToSegment(a,b,undefined,nearest)>r*r) continue;
          const dist=nearest.clone().sub(localRay.origin).dot(localRay.direction);
          if(dist<=0 || dist>=best) continue;
          const at=clamp(lo+(hi-lo)*nearest.distanceTo(a)/(a.distanceTo(b)||1),s.lo+.04,s.hi-.04);
          hit={p,axis:s.axis,at,local:nearest.clone()};best=dist;
        }
      }
    }
    return hit;
  }
  function chop(pointer){
    const before=performance.now(),hit=pick(pointer);
    if(!hit){message('Move closer and aim at a trunk or branch.');return;}
    const {p,axis,at}=hit;
    if(cutAt({tree:p.t.id,piece:p.id,axis,at})){
      canvas.dataset.cutMs=(performance.now()-before).toFixed(1);save();message(events.length===1 && p.t.id===0 && axis===0 ? 'Let it settle, then step onto the low end just left of the stump.' : 'Timber cut. Grab a loose piece to move it.');
    }
  }
  function release(){held=null;$('grab').innerHTML='Grab <kbd>G</kbd>';}
  function grab(){
    if(held){release();save();message('Timber released.');return;}
    const hit=pick();
    if(!hit?.p.loose){message('Aim at a loose piece of timber.');return;}
    held=hit;held.distance=clamp(camera.position.distanceTo(hit.local.clone().applyMatrix4(hit.p.object.matrixWorld)),1,3);
    $('grab').innerHTML='Release <kbd>G</kbd>';message('Walk or look around to drag the timber.');
  }
  function roll(){
    const p=held?.p??pick()?.p;
    if(!p?.loose){message('Aim at loose timber to roll it.');return;}
    physics.velocity(p.body,null,new T.Vector3(Math.cos(yaw)*2.2,0,-Math.sin(yaw)*2.2));message('Rolling timber.');
  }
  function guide(){
    if(!held) return;
    const anchor=held.local.clone().applyMatrix4(held.p.object.matrixWorld);
    const target=camera.getWorldDirection(new T.Vector3()).multiplyScalar(held.distance).add(camera.position);
    const delta=target.sub(anchor);
    if(delta.length()>6){release();return;}
    const speed=delta.multiplyScalar(3).clampLength(0,3);
    physics.velocity(held.p.body,speed,null);
  }
  function home(){
    release();x=0;z=3.25;foot=0;yaw=0;pitch=-.60;stepped=false;nearX=Infinity;cameraPose();dirtyBatches=true;
  }
  let falling=0;
  function walk(nx,nz,dt){
    let floor=nz>=0 || nz<=-width ? 0 : -2.3, timber=false;
    const obstacles=[];
    for(const p of candidates()){
      const origin=p.data.centre.clone().applyMatrix4(p.object.matrixWorld);
      if(Math.hypot(nx-origin.x,nz-origin.z)>6) continue;
      for(const beam of p.data.beams){
        const r=beam.radius;
        a.copy(beam.start).applyMatrix4(p.object.matrixWorld);b.copy(beam.end).applyMatrix4(p.object.matrixWorld);
        const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y, horizontal=dx*dx+dz*dz;
        const t=clamp(((nx-a.x)*dx+(nz-a.z)*dz)/(horizontal||1),0,1);
        let y=a.y+t*dy,dist=Math.hypot(nx-a.x-t*dx,nz-a.z-t*dz);
        if(p.loose && horizontal>dy*dy*.18 && dist<r+.17 && y+r>=floor && y+r<=foot+.78){
          floor=y+r;timber=true;continue;
        }
        // Restrict steep branches to the portion overlapping the walker's torso.
        const low=foot+.38,high=foot+1.42;
        if(Math.max(a.y,b.y)+r<low || Math.min(a.y,b.y)-r>high) continue;
        const t0=(low-r-a.y)/dy,t1=(high+r-a.y)/dy;
        const v=Math.abs(dy)>.0001?clamp(t,clamp(Math.min(t0,t1),0,1),clamp(Math.max(t0,t1),0,1)):t;
        if(Math.hypot(nx-a.x-v*dx,nz-a.z-v*dz)<r+.16 && (Math.abs(nx-x)+Math.abs(nz-z))>.0001)
          obstacles.push([a.x+v*dx,a.z+v*dz,r+.16,a.y+v*dy-r]);
      }
    }
    for(const [cx,cz,r,base] of obstacles){
      if(base<=floor+.05 && timber) continue;
      const dx=nx-cx,dz=nz-cz,d=Math.hypot(dx,dz);
      if(d>0 && d<r){nx=cx+dx*r/d;nz=cz+dz*r/d;}
    }
    x=clamp(nx,-44,44);z=clamp(nz,-44,39);
    if(floor<foot-.08){falling+=9.8*dt;foot=Math.max(floor,foot-falling*dt);}
    else {foot=floor;falling=0;}
    if(timber && z<-.08 && z>-width+.08 && foot>-.45) stepped=true;
    if(foot<-.9){home();falling=0;message('Back on the bank. Try another cut or reposition the log.');}
    if(stepped && z<=-width-.12 && !won){won=true;$('mission').textContent='Crossing complete · Explore the forest';message('You reached the far bank.');save();}
  }
  const keys=new Set(), bindings={KeyE:()=>chop(),KeyG:grab,KeyR:roll};
  addEventListener('keydown',e=>{
    if(e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button') && e.code==='Space') return;
    if(bindings[e.code]){if(!e.repeat) bindings[e.code]();e.preventDefault();}
    if(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){keys.add(e.code);e.preventDefault();}
  });
  addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
  for(const button of document.querySelectorAll('[data-key]')){
    button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);keys.add(button.dataset.key);};
    button.onlostpointercapture=()=>keys.delete(button.dataset.key);
  }
  let drag=null;
  canvas.onpointerdown=e=>{canvas.focus();canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,d:0};};
  canvas.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.d+=Math.hypot(dx,dy);drag.x=e.clientX;drag.y=e.clientY;
    yaw-=dx*.005;pitch=clamp(pitch-dy*.005,-1.47,1.32);
  };
  canvas.onpointerup=e=>{
    if(drag && drag.d<5){const rect=canvas.getBoundingClientRect();
      chop(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2));}
    drag=null;
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  $('cut').onclick=()=>chop();$('grab').onclick=grab;$('roll').onclick=roll;$('return').onclick=()=>{home();message('Returned to the near bank.');};
  let resetting=false;
  $('restart').onclick=()=>{
    if(!confirm('Start a fresh crossing and remove the saved cuts in this experiment?'))return;
    try{localStorage.removeItem(storageKey);resetting=true;location.reload();}catch{message('Local storage is unavailable.');}
  };
  addEventListener('pagehide',()=>{if(!resetting)save();});document.addEventListener('visibilitychange',()=>{if(document.hidden && !resetting){keys.clear();save();}});
  const frustum=new T.Frustum(),clip=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),5.5);
  let lastView=[];
  function batches(){
    const view=[x,z,yaw,pitch,camera.aspect];
    if(!dirtyBatches && view.every((n,i)=>Math.abs(n-lastView[i])<.012))return;
    lastView=view;dirtyBatches=false;frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const m of models)for(const pair of m.batches)for(const b of pair)b.count=0;
    for(const t of trees){
      if(changed.has(t.id))continue;
      const p=t.object.position,dist=Math.hypot(x-p.x,z-p.z);
      sphere.center.copy(p);sphere.center.y+=1.8;
      if(dist>44 || !frustum.intersectsSphere(sphere))continue;
      for(const batch of t.model.batches[Number(dist>8)])batch.setMatrixAt(batch.count++,t.object.matrixWorld);
    }
    for(const m of models)for(const pair of m.batches)for(const b of pair){b.visible=b.count>0;if(b.count)b.instanceMatrix.needsUpdate=true;}
  }
  function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();dirtyBatches=true;}
  new ResizeObserver(resize).observe(canvas);resize();home();
  let prev=0,lastRate=0,frames=0,contacts=0,simulationMs=0,peak=0,wasMoving=false;
  const samples={quiet:[],moving:[],contact:[]};
  function frame(now){
    const interval=prev?now-prev:16.7,dt=Math.min(.065,interval/1000);prev=now;
    yaw+=dt*1.6*(keys.has('ArrowLeft')-keys.has('ArrowRight'));
    pitch=clamp(pitch+dt*(keys.has('ArrowUp')-keys.has('ArrowDown')),-1.47,1.32);
    updateNear();cameraPose();guide();
    const moving=props.some(p=>p.loose && p.body.b.isActive());
    const result=moving?physics.step(dt):{ms:0,touching:false};
    if(moving){
      for(const p of props)if(p.loose)physics.pose(p.body,p.data.centre,p.object);
      if(now-saveAt>1200){save();saveAt=now;}
    }else if(wasMoving)save();
    wasMoving=moving;
    const right=keys.has('KeyD')-keys.has('KeyA'),forward=keys.has('KeyW')-keys.has('KeyS');
    const speed=dt*(keys.has('ShiftLeft')?3.1:1.75)/Math.max(1,Math.hypot(right,forward));
    walk(x+speed*(right*Math.cos(yaw)-forward*Math.sin(yaw)),z-speed*(right*Math.sin(yaw)+forward*Math.cos(yaw)),dt);
    cameraPose();batches();renderer.render(scene,camera);
    if(result.touching)contacts++;
    const bin=samples[result.touching?'contact':moving?'moving':'quiet'];
    if(interval<500){bin.push(interval);if(bin.length>240)bin.shift();}
    simulationMs+=result.ms;peak=Math.max(peak,result.ms);frames++;
    if(!lastRate)lastRate=now;
    if(now-lastRate>=700){
      $('rate').value=Math.round(frames*1000/(now-lastRate))+' fps';
      canvas.dataset.stats=JSON.stringify({trees:trees.length,cuts:events.length,loose:props.filter(p=>p.loose).length,moving,
        held:!!held,contacts,physicsMs:+(simulationMs/frames).toFixed(2),peakMs:+peak.toFixed(2),
        frameMs:Object.fromEntries(Object.entries(samples).map(([k,v])=>[k,v.length?+(v.reduce((a,b)=>a+b)/v.length).toFixed(1):null])),
        x:+x.toFixed(2),z:+z.toFixed(2),foot:+foot.toFixed(2),stepped,won});
      lastRate=now;frames=0;simulationMs=0;peak=0;
    }
    if(now-lastMsg>5500)$('feedback').textContent='';
    requestAnimationFrame(frame);
  }
  $('loading').hidden=true;message('Cut the leaning trunk ahead, then follow it across the stream.');requestAnimationFrame(frame);
}
start().catch(e=>{$('loading').hidden=false;$('loading').textContent='Could not open the crossing. '+e.message;console.error(e);});
