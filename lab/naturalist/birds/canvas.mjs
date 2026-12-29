// Side selection in the game's actual CPU rasterizer. Keep the same cache
// warm while the camera moves below each watch bird and back up again.
import {SoftwareRenderer} from '../../../../cajas-expedition/experiments/flight/js/software-renderer.js';
import {createBird, neutralPose} from '../../../../cajas-expedition/experiments/flight/js/birds.js';
import {Group,Scene,PerspectiveCamera} from '../../../../cajas-expedition/experiments/flight/vendor/three.module.js';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const stage=process.argv[2]||'preview';
if(!/^[\w-]+$/.test(stage))throw Error('Use a short label');
const target=process.env.BIRD_PROOFS||'proofs';
mkdirSync(target,{recursive:true});
const width=364,height=194;
const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}};
const renderer=new SoftwareRenderer({getContext:()=>ctx,style:{}});
renderer.setSize(width,height);
renderer.setWorld({meta:{nx:1,ny:1,cell:40},summitGroup:new Group(),waterGroup:new Group(),
  windTime:0,sampleHeight:()=>-500,rockSmash:{},digging:{},plantCuts:{}});
const camera=new PerspectiveCamera(37,width/height,.01,30);
const scene=new Scene(), parent=new Group();
parent.name='Cajas wildlife';
scene.add(parent);
const species=['black-vulture','turkey-vulture','swallow-tailed-kite','black-chested-buzzard-eagle','caracara'];
const pixels=Buffer.alloc(2*width*height*species.length*4);
for(const [row,id] of species.entries()){
  const bird=createBird(id);
  bird.apply({...neutralPose(),fold:0,legTuck:1,bodyPitch:.085,tailSpread:.26});
  parent.add(bird.group);
  const y=bird.profile.legHeight+bird.profile.body[1]*1.07;
  const radius=2.16*bird.profile.halfSpan;
  let first;
  for(const [col,sign] of [1,-1,1].entries()){
    camera.position.set(0,y+sign*radius,-.23*radius);
    camera.lookAt(0,y,0);
    renderer.render(scene,camera,true);
    if(col===2) {
      assert.deepEqual(renderer.pixels,first);
      break;
    }
    if(!col)first=renderer.pixels.slice();
    for(let i=0;i<height*width;i++){
      const x=col*width+i%width,y=row*height+Math.floor(i/width);
      const k=4*(y*2*width+x);
      const rgba=renderer.depth[i]>0?renderer.pixels[i]:0xffacbdb7;
      pixels.writeUInt32LE(rgba>>>0,k);
    }
  }
  parent.remove(bird.group);
}
renderer.dispose();
execFileSync('magick',['-size',2*width+'x'+species.length*height,'-depth','8','rgba:-',
  '-quality','91',join(target,stage+'-canvas.webp')],{input:pixels});
