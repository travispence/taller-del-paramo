// Inspect Cajas's actual CPU notebook portraits without a WebGL context.
// Run from this directory with Node and ImageMagick on the command path.
import {drawBirdPortrait} from '../../../../cajas-expedition/experiments/flight/js/avifauna/portrait.js';
import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';

const [stage='study',id='condor']=process.argv.slice(2);
if(!/^[\w-]+$/.test(stage)||!/^[\w-]+$/.test(id))throw Error('Use a short label and guide ID');
const target=process.env.BIRD_PROOFS||'proofs';
mkdirSync(target,{recursive:true});
const width=445,height=302,cols=3,rows=2;
const pixels=Buffer.alloc(cols*width*rows*height*4);
const views=[-.42,.54,1.82,-.10,1.1,-1.94];
for(const [j,angle] of views.entries()){
  const frame={width,height,getContext(){
    return {
      createImageData(){return {width,height,data:new Uint8ClampedArray(width*height*4)};},
      putImageData({data}){
        for(let i=0;i<data.length/4;i++){
          const x=(j%cols)*width+i%width;
          const y=Math.floor(j/cols)*height+Math.floor(i/width);
          const k=4*(y*cols*width+x);
          const a=data[4*i+3]/255;
          for(let b=0;b<3;b++)pixels[k+b]=Math.round(data[4*i+b]*a+[185,192,180][b]*(1-a));
          pixels[k+3]=255;
        }
      }
    };
  }};
  if(!drawBirdPortrait(frame,id,{angle,flying:j>=cols}))throw Error('Unknown species '+id);
}
const output=join(target,stage+'-'+id+'.webp');
execFileSync('magick',['-size',cols*width+'x'+rows*height,'-depth','8','rgba:-','-quality','93',output],{input:pixels});
