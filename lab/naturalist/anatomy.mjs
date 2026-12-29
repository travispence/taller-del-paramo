// Lines join actual pivots, solving points, and surface landmarks.
// A chain is a guide to the animated rig, not a veterinary skeleton.
import * as T from '/experiments/flight/vendor/three.module.js';

const vec=()=>new T.Vector3();
const light=new T.Color('#fff4ce'),shade=new T.Color('#197361');
export function landmarks(){
  const list=[],edges=[];
  function node(label,read,focus=false){
    if(!read)return;
    const point={label,read,point:vec(),focus};
    list.push(point);
    return point;
  }
  function joint(label,part,offset,focus=false){
    if(!part)return;
    return node(label,p=>offset?p.copy(offset).applyMatrix4(part.matrixWorld):
      p.setFromMatrixPosition(part.matrixWorld),focus);
  }
  function chain(...args){
    for(let i=1;i<args.length;i++)if(args[i-1]&&args[i])edges.push([args[i-1],args[i]]);
    return args.at(-1);
  }
  function connect(catalog){
    for(const entry of catalog.values()){
      let parent=entry.part.parent;
      while(parent&&!catalog.has(parent))parent=parent.parent;
      if(parent)chain(catalog.get(parent).node,entry.node);
    }
  }
  return {list,edges,node,joint,chain,connect};
}

export function avianRig(group,profile,condor){
  const rig=landmarks(),{chain,joint}=rig;
  const part=name=>group.getObjectByName(name);
  const pivot=(name,label=name,focus=false)=>joint(label,part(name),null,focus);
  if(condor){
    const root=pivot('Condor animated rig','Body');
    const neck=pivot('Head and neck','Neck');
    const skull=pivot('Condor head','Head',true);
    chain(root,neck,skull);
    chain(root,pivot('Steering tail','Tail',true));
    for(const [i,side] of ['Left','Right'].entries()){
      const shoulder=pivot(side+' shoulder',side+' shoulder',true);
      const hand=pivot(side+' outer wing',side+' wrist',true);
      chain(root,shoulder,hand);
      chain(root,pivot(side+' condor foot',side+' foot',true));
    }
    return rig;
  }
  const body=pivot('Body'),head=pivot('Head','Neck');
  const r=profile?.head;
  if(r&&part('Head')){
    const center=new T.Vector3(0,r.up,-r.forward);
    const skull=joint('Head',part('Head'),center,true);
    chain(body,head,skull);
    const bill=profile.beak;
    if(bill){
      // Read the distal point from the finished upper mandible. Its
      // authored curve and the toucan's hook can move it off the cone.
      const tip=center.clone().add(new T.Vector3(0,-.12*r.r-(bill.drop||0),-.95*r.r-bill.length));
      const vertices=part('Head').children.find(p=>p.isMesh&&p.name==='Head')?.geometry.attributes.position;
      if(vertices){
        let far=0;
        for(let i=1;i<vertices.count;i++)if(vertices.getZ(i)<vertices.getZ(far))far=i;
        tip.fromBufferAttribute(vertices,far);
      }
      if(Number.isFinite(tip.y+tip.z))chain(skull,joint('Bill tip',part('Head'),tip,true));
    }
  }else{
    chain(body,head??pivot('Neck'),pivot('Bill tip','Bill',true));
  }
  chain(body,pivot('Tail','Tail',true));
  for(const side of ['Left','Right']){
    const wing=part(side+' wing');
    const shoulder=joint(side+' shoulder',wing,null,true);
    const wrist=joint(side+' wrist',wing?.children.find(c=>c.isGroup),null,true);
    chain(body,shoulder,wrist);
    const leg=part(side+' leg')??part(side+' foot')
      ??group.children.filter(p=>p.name==='Leg')[side==='Left'?0:1];
    const foot=profile&&leg?joint(side+' foot',leg,new T.Vector3(0,-profile.legHeight,0),true):null;
    if(leg)chain(body,joint(side+' leg',leg),foot);
  }
  return rig;
}

export function valleyRig(a){
  const rig=landmarks(),limbs=a.group.getObjectByName('Limbs');
  if(!limbs||!a.muzzle||!a.portrait)return;
  const hips=[],shoulders=[];
  const read=new Map();
  const key=(s,f)=>s+(f?'f':'h');
  for(const side of [-1,1])for(const front of [true,false]){
    const points=Array.from({length:4},vec);
    read.set(key(side,front),points);
    const names=front?['Shoulder','Elbow','Wrist','Forefoot']:['Hip','Knee','Hock','Hind foot'];
    const stations=points.map((p,i)=>rig.node(names[i],dst=>dst.copy(p).applyMatrix4(limbs.matrixWorld),side>0));
    (front?shoulders:hips).push(stations[0]);
    rig.chain(...stations);
  }
  const mid=([a,b],label)=>rig.node(label,p=>p.copy(a.point).lerp(b.point,.5));
  const hip=mid(hips,'Hindquarters'),chest=mid(shoulders,'Chest');
  const head=rig.node('Head',a.portrait,true),nose=rig.node('Muzzle',a.muzzle,true);
  rig.chain(hips[0],hip,hips[1]);rig.chain(shoulders[0],chest,shoulders[1]);
  rig.chain(hip,chest,head,nose);
  if(a.forage)rig.chain(nose,rig.node('Bite',p=>a.forage.grip(p),true));
  if(a.paw)rig.node('Middle claw',a.paw,true);
  rig.drive={side:0,yaw:0,joint(side,front,k,x,y,z){read.get(key(side,front))[k].set(x,y,z);}};
  return rig;
}

export function animalRig(visual){
  const rig=landmarks(),catalog=new Map(),sk=visual.animal?.render?.skeleton;
  const mark=(part,name)=>{
    if(!part?.isObject3D||catalog.has(part))return;
    const label=String(name||'Joint').replaceAll('_',' ');
    const focus=/^(head|neck1|tibiaL|radiusL|fpawL|hpawL|fhoofL|hhoofL|pelvis|chest|jaw|nose)$/i.test(label);
    // The procedural animals library keeps its skeleton outside the
    // scene graph, in simulation space. Include the treadmill transform.
    const title=label[0].toUpperCase()+label.slice(1);
    const node=sk?rig.node(title,p=>p.setFromMatrixPosition(part.matrixWorld)
      .applyMatrix4(visual.animal.object.matrixWorld),focus):rig.joint(title,part,null,focus);
    catalog.set(part,{part,node});
  };
  if(sk)for(const [name,i] of Object.entries(sk.index))mark(sk.bones[i],name);
  else visual.object.traverse(p=>{if(p.isBone)mark(p,p.name);});
  if(sk){
    // The library writes absolute matrices and retains relationships in
    // the original rig definitions. Terminal bones need their own tips.
    const hasNext=new Set(sk.defs.map(b=>b.headJ));
    for(const b of sk.defs){
      const bone=sk.byName[b.name],joint=catalog.get(bone)?.node;
      const parent=catalog.get(sk.byName[b.parent])?.node;
      if(parent)rig.chain(parent,joint);
      if(!hasNext.has(b.tailJ)&&b.name!=='head'){
        const a=sk.joints[b.headJ],z=sk.joints[b.tailJ];
        const h=Math.hypot(a[0]-z[0],a[1]-z[1],a[2]-z[2]);
        rig.chain(joint,rig.node(b.tailJ,p=>p.set(0,h,0).applyMatrix4(bone.matrixWorld)
          .applyMatrix4(visual.animal.object.matrixWorld)));
      }
    }
  }else rig.connect(catalog);
  if(visual.attachment('mouth',vec())){
    const mouth=rig.node('Muzzle',p=>visual.attachment('mouth',p),true);
    rig.chain(rig.list.find(p=>p.label==='Head'),mouth);
  }
  return rig;
}

function dots(size,color,order,positions){
  const material=new T.PointsMaterial({color,size,transparent:true,sizeAttenuation:false,depthTest:false,depthWrite:false,toneMapped:false});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'if(distance(gl_PointCoord,vec2(.5))>.49)discard;\n#include <opaque_fragment>');
  };
  const geo=new T.BufferGeometry();geo.setAttribute('position',positions);
  const points=new T.Points(geo,material);
  points.renderOrder=order;points.frustumCulled=false;
  return points;
}
export function overlay(rig,object,scene){
  const visual=new T.Group();
  visual.visible=false;visual.renderOrder=1000;visual.name='Joint guides';
  const positions=new T.Float32BufferAttribute(new Float32Array(3*rig.list.length),3);
  const links=new T.BufferGeometry();links.setAttribute('position',positions);
  links.setIndex(rig.edges.flat().map(p=>rig.list.indexOf(p)));
  const lines=new T.LineSegments(links,new T.LineBasicMaterial({color:light,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
  lines.frustumCulled=false;lines.renderOrder=1001;
  visual.add(lines,dots(8,shade,1002,positions),dots(4,light,1003,positions));
  scene.add(visual);
  return {
    toggle(value){visual.visible=value;},
    update(){
      object.updateMatrixWorld(true);
      for(const [i,p] of rig.list.entries()){
        p.read(p.point);
        const {x,y,z}=p.point;
        positions.setXYZ(i,x,y,z);
      }
      positions.needsUpdate=true;
    },
    dispose(){
      visual.removeFromParent();
      for(const part of visual.children){part.geometry.dispose();part.material.dispose();}
    }
  };
}
