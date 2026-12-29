import * as T from '/experiments/flight/vendor/three.module.js';
import {covering,skinReader} from './skin-reader.mjs';
import {build} from './models.mjs';
import {edition} from './catalogue.mjs';
import {overlay} from './anatomy.mjs';

const vec=()=>new T.Vector3();
const fmt=n=>Math.round(n).toLocaleString('en-US');
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
const shade=new T.MeshNormalMaterial({side:T.DoubleSide,flatShading:true});
const wire=new T.MeshBasicMaterial({color:0x28493a,wireframe:true,side:T.DoubleSide,transparent:true,opacity:.38});
const span=n=>n<.09?(n*1000).toFixed(1)+' mm':n<1?(n*100).toFixed(1)+' cm':n.toFixed(2)+' m';
const tangent=o=>Math.tan(o.lensType*Math.PI/360);
const label=(a,b)=>a+' · '+b;
function dimensions(object){
  const box=new T.Box3(),aux=new T.Box3();
  object.updateMatrixWorld(true);
  object.traverseVisible(p=>{
    const g=p.geometry;if(!g||covering(p)||!p.material?.visible&&!Array.isArray(p.material))return;
    const sample=skinReader(p);
    if(sample){
      const q=vec(),points=g.attributes.position.count;
      aux.makeEmpty();
      for(let i=0;i<points;i+=Math.ceil(points/10000))aux.expandByPoint(sample(i,q));
    }else if(p.isSkinnedMesh){p.computeBoundingBox();aux.copy(p.boundingBox);}
    else {if(!g.boundingBox)g.computeBoundingBox();aux.copy(g.boundingBox);}
    box.union(aux.applyMatrix4(p.matrixWorld));
  });
  if(!Number.isFinite(box.min.x+box.max.y))throw Error('This pose has no visible geometry.');
  return box;
}
// Fit both versions with a single projection. Sampling transformed vertices
// avoids allowing a long bill's empty bounding-box corners to dictate scale.
function fit(object,center,back,right,up,aspect,lenses){
  const q=vec();
  let distance=0;
  object.traverseVisible(mesh=>{
    const a=mesh.geometry?.attributes?.position;
    if(!a||covering(mesh))return;
    const sample=skinReader(mesh);
    const step=Math.max(1,Math.floor(a.count/90000));
    for(let i=0;i<a.count;i+=step){
      if(sample)sample(i,q);
      else if(mesh.isSkinnedMesh||mesh.morphTargetInfluences)mesh.getVertexPosition(i,q);
      else q.fromBufferAttribute(a,i);
      q.applyMatrix4(mesh.matrixWorld).sub(center);
      const radius=Math.max(Math.abs(q.dot(up))/.76,Math.abs(q.dot(right))/aspect/.87);
      distance=Math.max(distance,radius/lenses+q.dot(back));
    }
  });
  return distance;
}
function makeStage(model){
  if(!model.object)return model;
  const scene=new T.Scene();
  const key=new T.DirectionalLight(0xffe8c8,2.3),sky=new T.HemisphereLight(0xe1ecff,0xb1a48d,1.76);
  key.position.set(-.45,.83,.57);
  const rim=new T.DirectionalLight(0xd9ebff,.53);
  rim.position.set(.8,.3,-.9);
  scene.add(model.object,sky,key,rim);
  // A support is visible context. Exclude it from measuring, centring,
  // exporting or inspecting the animal, even in a seed comparison.
  if(model.support)scene.add(model.support);
  function light(style){
    const cloud=style==='cloud';
    key.intensity=cloud?.23:2.25;
    sky.intensity=cloud?2.53:1.73;
    rim.intensity=cloud?.12:.54;
    model.light?.(cloud);
  }
  const parts=[],mats=new Set();
  model.object.traverse(p=>{
    if(p.isMesh||p.isLine||p.isPoints){
      if(p.name&&parts.indexOf(p.name)<0)parts.push(p.name);
      for(const material of [].concat(p.material))mats.add(material);
    }
  });
  let guides;
  if(model.rig?.edges.length){
    guides=overlay(model.rig,model.object,scene);
    model.markers=[...(model.markers??[]),...model.rig.list.filter(p=>p.focus)];
    guides.update();
  }
  return {...model,scene,illumination:light,parts,mats,guides};
}
function dispose(m){
  m.guides?.dispose();
  if(m.dispose)m.dispose();
  else m.object?.traverse(p=>{
    p.geometry?.dispose();
    if(p.material)for(const mat of [].concat(p.material))mat.dispose();
  });
}
export class Viewer{
  constructor(node,onStats){
    this.node=node;this.report=onStats;
    this.gl=node.querySelector('#gl');
    this.sheet=node.querySelector('#sheet');
    this.camera=new T.PerspectiveCamera(56,1,.001,100);
    this.camera.up.set(0,1,0);
    this.frame=vec();this.offset=vec();this.scale=1;this.distance=1;
    this.companionCamera=this.camera.clone();
    this.separation=vec();this.relative=new T.Quaternion();this.marker=-1;
    this.models=[];this.token=0;this.stacked=false;
    this.gesture();this.drawSoon=()=>{if(!this.pending)this.pending=requestAnimationFrame(t=>{this.pending=0;this.draw(t);});};
    this.resize=new ResizeObserver(()=>{this.size(true);this.drawSoon();});this.resize.observe(node);
    document.addEventListener('visibilitychange',()=>{this.prev=0;if(!document.hidden)this.drawSoon();});
    this.gl.addEventListener('webglcontextlost',e=>{e.preventDefault();this.pause();});
    this.gl.addEventListener('webglcontextrestored',()=>this.drawSoon());
  }
  async open(entry,o,reset=true){
    const tick=++this.token;
    this.pause();
    const mode=o.mode;
    const specs=mode==='compare'?[o.preview?{before:false,preview:undefined}:{before:true},{before:false}]:mode==='seeds'?[edition(entry,o),edition(entry,o,true)]:[{}];
    const batch=await Promise.allSettled(specs.map(async opt=>makeStage(await build(entry,{...o,...opt},opt.before))));
    const problem=batch.find(item=>item.status==='rejected');
    if(tick!==this.token||problem){
      for(const item of batch)if(item.status==='fulfilled')dispose(item.value);
      if(tick===this.token&&problem)throw problem.reason;
      return false;
    }
    this.release();
    this.o=o;this.entry=entry;this.models=batch.map(item=>item.value);
    this.plate=!!this.current.draw;
    this.gl.hidden=this.plate;this.sheet.hidden=!this.plate;
    if(!this.plate&&!this.renderer){
      const renderer=new T.WebGLRenderer({canvas:this.gl,alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setClearColor(0xedf0e5,1);renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=1.08;
      renderer.autoClear=false;
      this.renderer=renderer;
    }
    this.size(false);
    if(reset)this.reset();
    else this.drawSoon();
    return true;
  }
  release(){
    for(const m of this.models)dispose(m);
    this.follow=this.partner=null;
    this.renderer?.renderLists.dispose();
    this.models=[];
  }
  get current(){return this.o?.mode==='seeds'?this.models[0]:this.models.at(-1);}
  size(adjust){
    const {clientWidth:w,clientHeight:h}=this.node;
    if(!w||!h)return;
    const n=this.models.length||1;
    this.stacked=w/h<1.08&&n===2;
    this.node.classList.toggle('stacked',this.stacked);
    this.w=w/(this.stacked?1:n);this.h=h/(this.stacked?n:1);
    const ratio=Math.min(window.devicePixelRatio||1,2);
    if(!this.plate&&this.renderer){
      this.renderer.setPixelRatio(ratio);this.renderer.setSize(w,h,false);
    }else if(this.plate){
      this.sheet.width=w*ratio;this.sheet.height=h*ratio;
    }
    this.ratio=ratio;
    if(adjust&&this.current)this.reframe(false);
  }
  axes(){
    const c=Math.cos(this.pitch);
    this.back=vec().set(c*Math.sin(this.yaw),Math.sin(this.pitch),c*Math.cos(this.yaw));
    this.right=vec().set(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    this.up=vec().crossVectors(this.back,this.right);
  }
  reframe(recenter=true){
    const aspect=this.w/this.h,lenses=tangent(this.o);
    if(this.plate){
      this.span=Math.max(...this.models.map(m=>Math.max(m.size[0]/aspect,m.size[1])))*1.14;
      this.distance=this.span/(2*lenses);
      this.frame.setScalar(0);
    }else{
      this.axes();
      const box=new T.Box3();
      const sample=(m,apply)=>{
        apply(m.object);
        const times=m.extent?.(this.o.motion);
        if(times){
          for(const t of times){m.animate(t,this.o.motion,0);apply(m.object);}
          m.animate(this.o.time,this.o.motion,0);
          m.object.updateMatrixWorld(true);
        }
      };
      for(const m of this.models)sample(m,p=>box.union(dimensions(p)));
      if(recenter)box.getCenter(this.frame);
      this.span=box.getSize(vec()).length();
      const margin=this.models.some(m=>m.animate)?1.10:1;
      this.distance=0;
      for(const m of this.models)sample(m,p=>{
        p.updateMatrixWorld(true);
        this.distance=Math.max(this.distance,margin*fit(p,this.frame,this.back,this.right,this.up,aspect,lenses));
      });
      // Small targets are seen through a close lens. Set the focus far enough
      // back that rotating a long specimen cannot put the eye inside it.
      this.distance=Math.max(.71*this.span,this.distance);
    }
    if(recenter){
      this.offset.setScalar(0);this.scale=1;
      this.clearAim();
    }
    this.drawSoon();
  }
  clearAim(){
    this.follow=this.partner=null;
    this.separation.setScalar(0);this.relative.identity();this.marker=-1;
    this.aimChanged?.(-1);
  }
  reset(){
    this.yaw=this.current?.yaw??.35;this.pitch=this.current?.elevation??.12;
    this.reframe();this.inspect();
  }
  angle(where){
    const [yaw,pitch]=({profile:[Math.PI/2,.035],face:[0,.04],back:[Math.PI,.09],top:[0,1.555],side:[-Math.PI/2,0]})[where];
    this.pitch=pitch;this.yaw=yaw;this.reframe();
  }
  // Organic detail can change the number or order of petals and host
  // plants. Keep a named target through a detail change, never an index
  // into the disposed model. Free crops keep their exact coordinates.
  focusKey(){
    if(this.marker===-2)return {surface:true};
    const list=this.current?.markers??[],m=list[this.marker];
    if(m)return {label:m.label,n:list.slice(0,this.marker).filter(p=>p.label===m.label).length,following:!!this.follow};
  }
  keepFocus(key){
    this.follow=this.partner=null;
    this.marker=-1;
    if(key?.surface&&this.current.findDetail)this.marker=-2;
    else if(key?.label){
      const list=this.current.markers??[];
      const point=list.filter(m=>m.label===key.label)[key.n];
      if(point){
        this.marker=list.indexOf(point);
        if(key.following){
          const zoom=this.scale;
          this.target(this.marker);
          this.scale=zoom;
        }
      }
    }
    this.aimChanged?.(this.marker);
  }
  target(i){
    if(i===-2&&this.current.findDetail){
      // Use the active angle and crop, including after a hand orbit.
      this.draw(performance.now());
      const eye=this.current.findDetail(this.camera);
      if(eye){
        const other=this.o.mode==='seeds'&&this.models[1].findDetail?.(this.companionCamera);
        this.clearAim();this.marker=-2;this.aimChanged?.(-2);
        if(other)this.separation.subVectors(other,eye);
        this.offset.copy(eye).sub(this.frame);
        this.magnify(Math.max(6,this.scale));
      }
      return;
    }
    if(i<0)return this.reset();
    const m=this.current.markers?.[i];
    if(!m)return;
    this.clearAim();this.marker=i;this.aimChanged?.(i);
    this.follow=m.read?m:null;
    this.current.guides?.update();
    if(this.o.mode==='seeds'){
      // The second plant may turn a whole flower to the opposite
      // side of the frame. Find the same numbered organ on that plant.
      // Before/after comparisons always retain one physical camera.
      const n=this.current.markers.slice(0,i).filter(p=>p.label===m.label).length;
      const mate=this.models[1];
      mate.guides?.update();
      const same=mate.markers?.filter(p=>p.label===m.label);
      if(same?.length){
        this.partner=same[Math.min(n,same.length-1)];
        this.separation.subVectors(this.partner.point,m.point);
      }
    }
    if(m.axis){
      // A named flower may face away from us. Look along its outward
      // axis. A second seed has its own axis. Rotate the companion camera
      // by the same local movement when the operator rolls around a lip.
      this.yaw=Math.atan2(m.axis.x,m.axis.z);
      this.pitch=Math.asin(clamp(m.axis.y,-.99998,.99998));
      this.axes();
      if(this.partner?.axis){
        const basis=d=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(d,vec(),vec().set(0,1,0)));
        this.relative.copy(basis(this.partner.axis)).multiply(basis(m.axis).invert());
      }
    }
    this.offset.copy(m.point).sub(this.frame);
    this.magnify(Math.max(m.read?3:m.axis?12:6,this.scale));
  }
  magnify(amount){
    this.scale=clamp(amount,.4,48);this.drawSoon();
  }
  pan(x,y){
    this.follow=this.partner=null;this.marker=-1;this.aimChanged?.(-1);
    const k=2*this.distance*tangent(this.o)/(this.h*this.scale);
    if(this.plate)this.offset.x-=x*k,this.offset.y-=y*k;
    else{
      const shift=vec().copy(this.right).multiplyScalar(-x*k).addScaledVector(this.up,y*k);
      this.offset.add(shift);
      if(this.o.mode==='seeds')this.separation.sub(shift).add(shift.applyQuaternion(this.relative));
    }
    this.drawSoon();
  }
  orbit(x,y){
    if(this.plate)return this.pan(x,y);
    this.yaw-=x*4/Math.min(this.w,this.h);
    this.pitch=clamp(this.pitch+y*4/Math.min(this.w,this.h),-1.566,1.566);
    this.axes();this.drawSoon();
  }
  place(x,y){
    const a=(x%this.w)-this.w/2,b=(y%this.h)-this.h/2;
    this.pan(-a,-b);this.magnify(Math.min(24,this.scale*2));
  }
  gesture(){
    const area=this.node;
    const points=new Map();
    const hit=e=>[e.clientX-area.getBoundingClientRect().x,e.clientY-area.getBoundingClientRect().y];
    const pair=()=>{
      const [[x,y],[a,b]]=[...points.values()];
      return [(a+x)*.5,(b+y)*.5,Math.hypot(a-x,b-y)];
    };
    area.addEventListener('contextmenu',e=>e.preventDefault());
    area.addEventListener('pointerdown',e=>{
      if(!this.current||e.target.closest('button'))return;
      area.setPointerCapture(e.pointerId);
      points.set(e.pointerId,hit(e));
      area.classList.add('grabbing');
    });
    area.addEventListener('pointermove',e=>{
      if(!this.current||!points.has(e.pointerId))return;
      const prev=points.get(e.pointerId),a=points.size===2?pair():null;
      const p=hit(e);
      points.set(e.pointerId,p);
      if(a){
        const b=pair();
        this.pan(b[0]-a[0],b[1]-a[1]);if(a[2]>0)this.magnify(this.scale*b[2]/a[2]);
      }else if(points.size===1){
        const drag=e.shiftKey||e.buttons===2||this.o.pan?'pan':'orbit';
        this[drag](p[0]-prev[0],p[1]-prev[1]);
      }
    });
    area.addEventListener('lostpointercapture',e=>{points.delete(e.pointerId);if(!points.size)area.classList.remove('grabbing');});
    area.addEventListener('wheel',e=>{
      if(!this.current)return;
      e.preventDefault();const k=e.deltaMode===1?.032:.0018;
      this.magnify(this.scale*Math.exp(-e.deltaY*k));
    },{passive:false});
    area.addEventListener('dblclick',e=>{if(this.current)this.place(...hit(e));});
    area.addEventListener('keydown',e=>{
      if(e.target!==area||!this.current)return;
      const xy={ArrowLeft:[-18,0],ArrowRight:[18,0],ArrowUp:[0,-18],ArrowDown:[0,18]}[e.key];
      if(xy)this[e.shiftKey||this.o.pan?'pan':'orbit'](...xy);
      else if(e.key==='+'||e.key==='=')this.magnify(this.scale*1.25);
      else if(e.key==='-')this.magnify(this.scale*.8);
      else if(e.key==='Home')this.reset();else return;
      e.preventDefault();
    });
  }

  inspect(){
    for(const m of this.models){
      m.illumination?.(this.o.light);
      if(m.scene)m.scene.overrideMaterial=this.o.shade==='normals'?shade:this.o.shade==='wire'?wire:null;
      m.structure?.(this.o.shade==='structure');
      m.guides?.toggle(this.o.shade==='rig');
    }
    this.drawSoon();
  }
  pause(){this.playing=false;this.prev=0;}
  play(){this.playing=true;this.prev=0;this.drawSoon();}
  scrub(t){
    this.o.time=t;
    for(const m of this.models)m.animate?.(t,this.o.motion,0);
    this.drawSoon();
  }
  draw(now){
    const o=this.o;
    if(!this.current||!this.w||document.hidden)return;
    if(this.playing){
      const dt=this.prev?Math.min(.10,(now-this.prev)/1000)*o.speed:0;
      this.prev=now;
      o.time+=dt;
      for(const m of this.models)m.animate?.(o.time,o.motion,dt);
      this.drawSoon();
    }
    const start=performance.now();
    const stats=[];
    const {w,h,ratio,scale}=this,lenses=tangent(o);
    const c=this.camera;
    const top=(i)=>this.stacked?h*i:0,left=i=>this.stacked?0:w*i;
    if(this.plate){
      const ctx=this.sheet.getContext('2d');
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,this.sheet.width,this.sheet.height);
      for(const [i,m] of this.models.entries()){
        ctx.save();
        ctx.beginPath();ctx.rect(left(i),top(i),w,h);ctx.clip();
        ctx.translate(left(i)+w/2,top(i)+h/2);
        const s=h/this.span*scale;
        ctx.scale(s,s);ctx.translate(-this.offset.x,-this.offset.y);
        m.draw(ctx,o.time,o.motion);ctx.restore();
        stats.push('Canvas 2D');
      }
    }else{
      c.aspect=w/h;
      c.fov=2*Math.atan(lenses/scale)*180/Math.PI;
      // Keep enough depth precision to separate layered feathers and paper.
      c.near=this.distance*.07;c.far=this.distance+this.span*3;
      c.updateProjectionMatrix();
      if(o.shade==='rig'||this.follow)for(const m of this.models)m.guides?.update();
      if(this.follow){
        this.offset.copy(this.follow.point).sub(this.frame);
        if(this.partner)this.separation.subVectors(this.partner.point,this.follow.point);
      }
      const target=vec().copy(this.frame).add(this.offset);
      c.position.copy(target).addScaledVector(this.back,this.distance);
      c.lookAt(target);c.updateMatrixWorld();
      if(o.mode==='seeds'){
        const second=this.companionCamera;
        second.copy(c,false);
        second.position.sub(target).applyQuaternion(this.relative).add(target).add(this.separation);
        second.quaternion.premultiply(this.relative);
        second.updateMatrixWorld();
      }
      const r=this.renderer;
      r.setClearColor(o.light==='cloud'?0xe3e9e8:0xedf0e5,1);r.setScissorTest(true);
      for(const [i,m] of this.models.entries()){
        const y=this.stacked?(1-i)*h:0;
        r.setScissor(left(i),y,w,h);r.setViewport(left(i),y,w,h);
        r.clear();r.render(m.scene,i===1&&o.mode==='seeds'?this.companionCamera:c);
        const {triangles,calls,lines}=r.info.render;
        stats.push(label(triangles?fmt(triangles)+' triangles':fmt(lines)+' lines',calls+' draw'+(calls===1?'':'s')));
      }
      r.setScissorTest(false);
    }
    const submit=performance.now()-start;
    if(!this.playing||!this.lastReport||now-this.lastReport>125){
      this.lastReport=now;
      const hspan=2*this.distance*lenses/scale;
      this.report({stats,submit,height:this.plate?'':span(hspan),lens:scale,fov:c.fov});
    }
  }
  async save(){
    const canvas=document.createElement('canvas'),src=this.plate?this.sheet:this.gl;
    canvas.width=src.width;canvas.height=src.height;
    const g=canvas.getContext('2d');g.fillStyle=this.o.light==='cloud'?'#e3e9e8':'#edf0e5';
    g.fillRect(0,0,canvas.width,canvas.height);g.drawImage(src,0,0);
    if(this.models.length===2){
      const {w,h,ratio}=this;
      g.scale(ratio,ratio);g.font='500 14px system-ui';g.fillStyle='#263b30';
      this.models.forEach((m,i)=>g.fillText(this.o.mode==='seeds'?'Seed '+(i?this.o.other:this.o.seed):(i?'Current':'Before'),
        15+(this.stacked?0:w*i),25+(this.stacked?h*i:0)));
    }
    return new Promise(resolve=>canvas.toBlob(resolve));
  }
}

