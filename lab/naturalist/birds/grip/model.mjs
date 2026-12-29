// Rapid CPU views of the live contact assembly in actual metres.
// No WebGL context. Use field.mjs for whole-scene judgement.
import {SoftwareRenderer} from '../../../../../cajas-expedition/experiments/flight/js/software-renderer.js';
import {createBird, neutralPose} from '../../../../../cajas-expedition/experiments/flight/js/birds.js';
import {makeValleyPlant} from '../../../../../cajas-expedition/experiments/flight/js/llaviucu/flora.js';
import {Group,Scene,Mesh,MeshStandardMaterial,PerspectiveCamera,Vector3} from '../../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
const [stage='study',out='/tmp/cajas-bird-grip']=process.argv.slice(2);
if(!/^[\w-]+$/.test(stage))throw Error('Use a short label');
mkdirSync(out,{recursive:true});
const w=448,h=285;
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const renderer=new SoftwareRenderer({getContext:()=>ctx,style:{}});
renderer.setSize(w,h);
renderer.setWorld({meta:{nx:1,ny:1,cell:40},summitGroup:new Group(),waterGroup:new Group(),
  windTime:0,sampleHeight:()=>-500,rockSmash:{},digging:{},plantCuts:{}});
const camera=new PerspectiveCamera(16,w/h,.01,30);
const scene=new Scene(), parent=new Group();
parent.name='Cajas wildlife';
scene.add(parent);
const bird=createBird('mountain-toucan',0,undefined,29);
const t=makeValleyPlant('miconia',155,3),p=t.perches[0];
const g=t.geometry.translate(-p.x,-p.y,-p.z).rotateY(Math.PI/2);
const surface=new Mesh(g,new MeshStandardMaterial({vertexColors:true}));
// Only the short run at the contact is needed for the solver.
const keep=[];
for(let i=0;i<g.index.count;i+=3){
 const ids=[0,1,2].map(k=>g.index.getX(i+k));
 if(ids.some(k=>new Vector3().fromBufferAttribute(g.attributes.position,k).length()<.12))keep.push(...ids);
}
g.setIndex(keep);
parent.add(bird.group,surface);
const pixels=Buffer.alloc(6*w*h*4);
for(const row of [0,1]){
  bird.apply({...neutralPose(),fold:1,bodyPitch:row?-.334:.46,perch:1,fruitPerch:1,crouch:row?.5:.25});
  for(const [col,[x,y,z]] of [[.42,.052,.15],[-.46,.019,.086],[.044,-.128,-.329]].entries()){
    camera.position.set(x,y,z);
    camera.lookAt(0,.018,0);
    renderer.render(scene,camera,true);
    for(let i=0;i<w*h;i++){
      const x=col*w+i%w,y=row*h+Math.floor(i/w);
      const k=4*(y*3*w+x);
      const rgba=renderer.depth[i]>0?renderer.pixels[i]:0xffacbdb7;
      pixels.writeUInt32LE(rgba>>>0,k);
    }
  }
}
renderer.dispose();
execFileSync('magick',['-size',3*w+'x'+2*h,'-depth','8','rgba:-',
  '-quality','91',join(out,stage+'-model.webp')],{input:pixels});
