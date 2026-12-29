// Read the actual posed low skin of the deer and Lab horse. Mirror the material's
// dual quaternion transform including its bind scale so the sole at rest
// and the exact same part of that pad on the following frame can be tested.
// The shader and skeleton belong to threejs-procedural-animals (MIT).
import {readFile} from 'node:fs/promises';
const game=new URL('../../../../../cajas-expedition/experiments/flight/',import.meta.url);
const {Vector3}=await import(new URL('vendor/three.module.js',game));
const {createVisual}=await import(new URL('js/fauna/visuals.js',game));
const base=new URL('data/fauna/',game).href;
const book=JSON.parse(await readFile(new URL('models.json',base)));
import {pose} from '../skin.mjs';
const q=(xs,p)=>xs.length?+xs.sort((a,b)=>a-b)[Math.floor((xs.length-1)*p)].toFixed(2):null;
const stats=a=>[0,.5,.95,1].map(p=>q(a,p));
const origin=new Vector3();
const hz=Number(process.argv[2]||60),dt=1/hz;
const residents=JSON.parse(await readFile(new URL('roster.json',base))).entries.find(e=>e.id==='toreadora-deer').members;
for(const name of (process.argv[3]||'doe,fawn,buck,horse').split(',')){
  const [role,custom]=name.split(':');
  const member=residents.find(o=>o.role.toLowerCase()===role);
  const id=member?'deer':'horse',seed=Number(custom||member?.seed||39),span=role==='fawn'?.49:member?1:1.65;
  let slope=0;
  const ground=(x,z)=>slope?.091*x-slope*z+span*.019*Math.sin((x*3+z*5)/span):0;
  const config=book[id].providers.procedural;
  const actions=['idle','walk','run','graze','rest','rise','kneel'];
  for(const action of actions){
    if(process.argv[4]&&!process.argv[4].split(',').includes(action))continue;
    for(slope of (process.argv[5]||'0,.21,-.21').split(',').map(Number)){
      const model=createVisual(config,{base,seed,member,position:{x:0,y:0,z:0},heading:0,meshQuality:member?'medium':'low',ground,water:()=>null});
      await model.ready;
      const a=model.animal,r=a.render,sk=r.skeleton,point=pose(r);
      const p=r.base.geometry.attributes.position;
      const legs=Array.from({length:4},()=>({indices:[],last:new Vector3(),support:false}));
      const face=[],torso=[],knees=[];
      const {skinIndex}=r.geometry.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        if(y<sk.joints.mcpL[1])legs[(z>0?0:2)+(x>0?0:1)].indices.push(i);
        if(i%3===0){
          const bone=sk.bones[skinIndex.getX(i)].name;
          if(/^(chest|pelvis|spine)/.test(bone)&&y<sk.joints.chestMid[1])torso.push(i);
          if(/^(radius|metacarpus|tibia|metatarsus)/.test(bone))knees.push(i);
        }
        if(z>sk.joints.nose[2]-.11*span&&y<sk.joints.nose[1]+.061*span)face.push(i);
      }
      const dy=v=>1000*(v.y-ground(v.x,v.z)),lip=new Vector3();
      const speed=action==='walk'?1:action==='run'?(member?4.3:5.5):0;
      let minSupport=4,flights=0,frames=0;
      const elbow=[],arch=[],arms=[new Vector3(),new Vector3()],tummy=[],folds=[],supportGaps=[],stance=[],front=[],rear=[],faceFloor=[],mouth=[],skid=[],loaded=[],under=[],allFront=[],allRear=[];
      for(let frame=0;frame<=hz*(action==='rise'?5.4:3.5);frame++){
        if(!frame){if(speed)a.move({speed,heading:Math.PI});else model.act(action==='rise'||action==='kneel'?'rest':action,{loop:action==='graze'});}
        if(action==='rise'&&frame===hz*3)model.act('idle');
        model.update(dt);
        const u=frame*dt;
        if(u<(action==='rise'?3:action==='rest'?1.75:action==='kneel'?0:speed?1:.9))continue;
        let support=0,low=Infinity;
        if(['rest','rise','kneel'].includes(action)){
          let belly=Infinity,knee=Infinity;
          for(const i of torso)belly=Math.min(belly,dy(point(i)));
          for(const i of knees)knee=Math.min(knee,dy(point(i)));
          tummy.push(belly);folds.push(knee);
          for(let k=0;k<2;k++){
            const jp=a.motion.legs[k].jp;
            arch.push(1000*(jp[1].y-jp[0].y)/span);
            if(!arms[k].equals(origin))elbow.push(arms[k].distanceTo(jp[1])/(dt*span));
            arms[k].copy(jp[1]);
          }
        }
        const soles=[];
        for(const i of face)low=Math.min(low,dy(point(i)));
        faceFloor.push(low);mouth.push(dy(model.attachment('mouth',lip)));
        for(let j=0;j<4;j++){
          const l=legs[j];
          let low=Infinity,idx;
          for(const i of l.indices){
            const y=dy(point(i));if(y<low){low=y;idx=i;}
          }
          soles.push(Math.round(low));
          (j<2?allFront:allRear).push(low);
          const contact=low<(span*5);
          if(contact)support++;
          const planted=a.state.legs[j].stance;
          if(planted){
            (j<2?front:rear).push(low);
            stance.push(low);
            if(l.support){
              const v=point(l.idx);
              const step=1000*Math.hypot(v.x-l.last.x,v.z-l.last.z);
              skid.push(step);
              // Keep both measures. The leading pad or heel can roll
              // off the surface while another point carries the load.
              const band=span*5;
              if(Math.abs(dy(v))<band&&Math.abs(dy(l.last))<band)loaded.push(step);
            }
          }
          l.support=planted;l.idx=idx;l.last.copy(point(idx));
          if(low<0)under.push(low);
        }
        if(process.env.STEPS&&!(frame%3))console.error(name,action,slope,u.toFixed(3),...soles,Math.round(low));
        supportGaps.push(Math.min(...soles));
        if(!support)flights++;
        minSupport=Math.min(minSupport,support);frames++;
      }
      console.log(JSON.stringify({name,seed,action,slope,frames,speed:+a.speed.toFixed(2),stance:stance.length,arch:stats(arch),elbow:stats(elbow),tummy:stats(tummy),fold:stats(folds),lowest:stats(supportGaps),front:stats(front),rear:stats(rear),skid:stats(skid),loaded:stats(loaded),loadedSteps:loaded.length,minSupport,flights,penetration:stats(under),mouth:stats(mouth),face:stats(faceFloor),allFront:stats(allFront),allRear:stats(allRear)}));
      model.dispose();
    }
  }
}
