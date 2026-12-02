import * as THREE from '../vendor/three/three.module.js';
import {random} from '../scripts/plant_lsystem3d.mjs';
import {fieldTree} from './polylepis-field.mjs';
import {groveStand, ground} from './polylepis-grove.mjs';
import {prepareBark} from './polylepis-bark.mjs';
import {woodMesh, crownMesh, materials, terrain, banks} from './polylepis-trail.mjs';

const canvas=document.getElementById('forest'), picker=document.getElementById('count');
const loading=document.getElementById('loading'), rate=document.getElementById('rate');
const params=new URLSearchParams(location.search);
function setting(name,fallback,min,max) {
  const n=Number(params.get(name));
  return params.get(name)?.trim() && Number.isFinite(n) && n>=min && n<=max ? n : fallback;
}
const settings={stage:34,seed:Math.trunc(setting('seed',405879763,0,0xffffffff)),
  age:setting('age',.83,0,1),exposure:setting('exposure',.55,0,1),
  habit:['leaning','zigzag','reclining'].includes(params.get('habit')) ? params.get('habit') : 'leaning'};
const counts=Array.from(picker.options,option=>Number(option.value));
const requestedCount=Number(params.get('count'));
if (counts.includes(requestedCount)) picker.value=String(requestedCount);
const trail=new URL('./polylepis.html',location.href);
trail.search=new URLSearchParams({...settings,view:'woodland',renderer:'three',yaw:0,walk:0});
document.getElementById('trail-link').href=trail.href;
const limit=29, startZ=8.2;
const clamp=THREE.MathUtils.clamp;

// Keep the original stand at the centre. Shuffling jittered grid sites gives
// each density the same clearing and a stable subset of the denser forest.
function plantForest(originals,seed,maximum) {
  const rng=random(seed^0x16fa2), sites=[];
  function fillSites() {
    for(let row=0;row<20;row++) for(let column=0;column<20;column++) {
      const x=(column-9.5+(rng()-.5)*.62)*3.25, z=(row-9.5+(rng()-.5)*.62)*3.25;
      if(Math.hypot(x,z-startZ)<3 || originals.some(p=>Math.hypot(x-p.position[0],z-p.position[2])<2.4)) continue;
      sites.push([x,ground(x,z),z]);
    }
    for(let i=sites.length-1;i>0;i--) {
      const j=Math.floor(rng()*(i+1)); [sites[i],sites[j]]=[sites[j],sites[i]];
    }
  }
  const stand=originals.map((p,model)=>({...p,model}));
  while(stand.length<maximum) {
    sites.length=0;
    fillSites();
    // Preserve the positions and transforms of the first 288 trees.
    const remaining=stand.length===originals.length ? Math.min(288,maximum)-stand.length : maximum-stand.length;
    for(const position of sites.slice(0,remaining))
      stand.push({position,model:Math.floor(rng()*originals.length),turn:rng()*2*Math.PI,size:.76+rng()*.48});
  }
  return stand;
}

function makeModel(item,shared,capacity) {
  const options={...settings,...item,age:item.age??settings.age,habit:item.habit??settings.habit};
  const tree=fieldTree(item.seed,options), climate=options.age*.34-options.exposure*.33;
  const bounds=new THREE.Sphere();
  const levels=[false,true].map(distant=>{
    const parts=[woodMesh(tree,item.seed,climate,shared.wood,distant),crownMesh(tree,options,shared.canopy,distant)];
    return parts.map(({geometry,material})=>{
      geometry.computeBoundingSphere();
      bounds.union(geometry.boundingSphere);
      const batch=new THREE.InstancedMesh(geometry,material,capacity);
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      batch.frustumCulled=false; batch.count=0;
      return batch;
    });
  });
  const limbs=[];
  for(const axis of tree.axes) {
    if(axis.order>2) continue;
    for(let i=1;i<axis.points.length;i++) {
      const a=axis.points[i-1],b=axis.points[i];
      if(a[3]>.065 && Math.min(a[1],b[1])-a[3]<2.4) limbs.push([a,b]);
    }
  }
  return {bounds,levels,limbs};
}

// Place low, substantial limbs in a grid once. The walker slides along
// trunks and can pass beneath branches that clear their head.
function buildCollisions(trees,models) {
  const grid=new Map(), key=(x,z)=>x+':'+z;
  let indexed=0;
  function addTree(item,index) {
    for(const [a,b] of models[item.model].limbs) {
      const pa=new THREE.Vector3(...a.slice(0,3)).applyMatrix4(item.matrix);
      const pb=new THREE.Vector3(...b.slice(0,3)).applyMatrix4(item.matrix);
      const r=a[3]*item.size+.21;
      for(let x=Math.floor((Math.min(pa.x,pb.x)-r)/2);x<=Math.floor((Math.max(pa.x,pb.x)+r)/2);x++)
        for(let z=Math.floor((Math.min(pa.z,pb.z)-r)/2);z<=Math.floor((Math.max(pa.z,pb.z)+r)/2);z++) {
          const k=key(x,z);
          if(!grid.has(k)) grid.set(k,[]);
          grid.get(k).push({a:pa,b:pb,r,index});
        }
    }
  }
  return (x,z,count)=>{
    while(indexed<count) {addTree(trees[indexed],indexed);indexed++;}
    const foot=ground(x,z);
    // Only the piece of an inclined limb at body height can block the
    // walker. Resolve sideways along its surface, including diagonal strides.
    const initialX=x,initialZ=z;
    for(let pass=0;pass<3;pass++) {
      let contact=false;
      for(const {a,b,r,index} of grid.get(key(Math.floor(x/2),Math.floor(z/2)))??[]) {
        if(index>=count) continue;
        const low=foot+.23-r,high=foot+1.57+r;
        if(Math.min(a.y,b.y)>high || Math.max(a.y,b.y)<low) continue;
        const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,denom=dx*dx+dz*dz;
        let t=denom ? ((x-a.x)*dx+(z-a.z)*dz)/denom : .5;
        if(Math.abs(dy)>.00001) {
          const lower=(low-a.y)/dy,upper=(high-a.y)/dy;
          t=clamp(t,Math.max(0,Math.min(lower,upper)),Math.min(1,Math.max(lower,upper)));
        } else t=clamp(t,0,1);
        const nx=x-a.x-t*dx,nz=z-a.z-t*dz,d=Math.hypot(nx,nz);
        if(d>=r || d<1e-9) continue;
        const offset=(r-d+.0001)/d;
        x+=nx*offset;z+=nz*offset;contact=true;
      }
      if(!contact) break;
    }
    return {x:clamp(x,-limit,limit),z:clamp(z,-limit,limit),contact:x!==initialX || z!==initialZ};
  };
}

async function start() {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(65,1,.12,75);
  camera.rotation.order='YXZ';
  scene.background=new THREE.Color(0xc9cfbe); scene.fog=new THREE.FogExp2(0xc9cfbe,.047);
  scene.add(new THREE.HemisphereLight(0xfff9dc,0x63674a,1.7));
  const sun=new THREE.DirectionalLight(0xffe7ca,1.2);sun.position.set(-4,8,2);scene.add(sun);
  const originals=groveStand(settings.seed,true), trees=plantForest(originals,settings.seed,Math.max(...counts));
  await prepareBark(34);
  const shared=materials(), models=[];
  const nextPaint=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  for(const [index,item] of originals.entries()) {
    const capacity=trees.filter(t=>t.model===index).length;
    const model=makeModel(item,shared,capacity);
    for(const pair of model.levels) scene.add(...pair);
    models.push(model);
    await nextPaint();
  }
  const transform=new THREE.Object3D();
  for(const tree of trees) {
    transform.position.fromArray(tree.position);
    transform.rotation.y=-tree.turn;transform.scale.setScalar(tree.size);transform.updateMatrix();
    tree.matrix=transform.matrix.clone();
    tree.bounds=models[tree.model].bounds.clone().applyMatrix4(tree.matrix);
  }
  scene.add(terrain(settings.seed,originals,84,84),banks(settings.seed,3.9));
  const resolveStep=buildCollisions(trees,models), frustum=new THREE.Frustum(), clip=new THREE.Matrix4();
  const keys=new Set(), padKeys=new Map(), lookKeys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  let count=Number(picker.value),x=0,z=startZ,yaw=0,pitch=0;
  let frame=0,previous=0,sampleStart=0,samples=0,lastDraw=0,continuous=false,lost=false;
  resolveStep(x,z,count);
  function reset() {x=0;z=startZ;yaw=0;pitch=0;drawSoon();}
  function drawSoon() {if(!frame && !lost) frame=requestAnimationFrame(update);}
  function update(now) {
    frame=0;
    const dt=previous ? Math.min(.075,(now-previous)/1000) : 1/60;
    previous=now;
    const pressed=code=>keys.has(code) || [...padKeys.values()].includes(code);
    const horizontal=Number(pressed('KeyD'))-Number(pressed('KeyA'));
    const forward=Number(pressed('KeyW'))-Number(pressed('KeyS'));
    yaw+=dt*1.55*(Number(pressed('ArrowLeft'))-Number(pressed('ArrowRight')));
    pitch=clamp(pitch+dt*(Number(pressed('ArrowUp'))-Number(pressed('ArrowDown'))),-1.12,1.12);
    const speed=dt*(pressed('ShiftLeft') || pressed('ShiftRight') ? 4.5 : 2.7)/Math.max(1,Math.hypot(horizontal,forward));
    if(horizontal || forward) {
      const nx=clamp(x+speed*(horizontal*Math.cos(yaw)-forward*Math.sin(yaw)),-limit,limit);
      const nz=clamp(z-speed*(horizontal*Math.sin(yaw)+forward*Math.cos(yaw)),-limit,limit);
      const step=resolveStep(nx,nz,count);
      x=step.x; z=step.z;
    }
    camera.position.set(x,ground(x,z)+1.63,z);camera.rotation.set(pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for(const m of models) for(const pair of m.levels) for(const part of pair) part.count=0;
    let visible=0;
    for(let i=0;i<count;i++) {
      const t=trees[i];
      if(!frustum.intersectsSphere(t.bounds)) continue;
      const distance=Math.hypot(x-t.position[0],z-t.position[2]);
      // Hysteresis keeps shoots from switching repeatedly at the boundary.
      t.distant=distance>(t.distant ? 8 : 10);
      for(const part of models[t.model].levels[Number(t.distant)]) part.setMatrixAt(part.count++,t.matrix);
      visible++;
    }
    for(const m of models) for(const pair of m.levels) for(const part of pair) {
      part.visible=part.count>0;
      if(part.visible) part.instanceMatrix.needsUpdate=true;
    }
    renderer.render(scene,camera);
    canvas.dataset.position=x.toFixed(2)+','+z.toFixed(2);
    canvas.dataset.visible=visible;
    if(!continuous && now-lastDraw>180) {sampleStart=0;samples=0;}
    lastDraw=now;
    if(!sampleStart) sampleStart=now;
    else samples++;
    if(now-sampleStart>=700) {
      rate.value=Math.round(samples*1000/(now-sampleStart))+' fps';
      sampleStart=now;samples=0;
    }
    continuous=keys.size>0 || padKeys.size>0;
    if(continuous) drawSoon();
    else previous=0;
  }
  const keySet=new Set(['KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight',...lookKeys]);
  canvas.addEventListener('keydown',e=>{
    if(e.metaKey || e.ctrlKey || e.altKey || !keySet.has(e.code)) return;
    e.preventDefault();keys.add(e.code);drawSoon();
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  function release(){keys.clear();padKeys.clear();}
  window.addEventListener('blur',release); canvas.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{if(document.hidden) release();});
  let pointer=null,lastX,lastY;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0 || pointer!==null) return;
    pointer=e.pointerId;lastX=e.clientX;lastY=e.clientY;
    canvas.focus({preventScroll:true});canvas.setPointerCapture(pointer);
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer) return;
    yaw-=(e.clientX-lastX)*.006;pitch=clamp(pitch-(e.clientY-lastY)*.005,-1.12,1.12);
    lastX=e.clientX;lastY=e.clientY;drawSoon();
  });
  canvas.addEventListener('lostpointercapture',()=>{pointer=null;});
  for(const button of document.querySelectorAll('[data-dir]')) {
    button.addEventListener('pointerdown',e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      padKeys.set(e.pointerId,button.dataset.dir);drawSoon();
    });
    button.addEventListener('lostpointercapture',e=>padKeys.delete(e.pointerId));
    button.addEventListener('click',e=>{
      if(e.detail) return;
      padKeys.set(-1,button.dataset.dir);drawSoon();setTimeout(()=>padKeys.delete(-1),160);
    });
  }
  picker.addEventListener('change',()=>{
    count=Number(picker.value);
    if(resolveStep(x,z,count).contact) reset();
    const url=new URL(location.href);url.searchParams.set('count',count);history.replaceState(null,'',url);
    drawSoon();
  });
  document.getElementById('reset').addEventListener('click',()=>{reset();canvas.focus();});
  new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h) return;
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,1.5));camera.aspect=w/h;
    camera.updateProjectionMatrix();drawSoon();
  }).observe(canvas);
  canvas.addEventListener('webglcontextlost',()=>{lost=true;release();cancelAnimationFrame(frame);failed();});
  if(matchMedia('(any-pointer:coarse)').matches) document.getElementById('help').textContent='Hold arrows to walk · Drag the forest to look';
  canvas.focus({preventScroll:true});
  loading.hidden=true;
  drawSoon();
}

function failed() {
  loading.replaceChildren('The 3D forest is unavailable. ');
  const back=document.createElement('a');back.href=trail.href.replace('renderer=three','renderer=canvas');
  back.textContent='Open the Canvas trail';loading.append(back);loading.hidden=false;
}
start().catch(error=>{console.warn('Forest setup:',error);failed();});
