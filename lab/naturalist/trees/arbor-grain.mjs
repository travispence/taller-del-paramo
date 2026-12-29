// Periodic pigment fields. Red, green and blue are independent maps for
// arrayán, jigua and sarar. No source photograph or species sampling.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {createCanvas}=createRequire(import.meta.url)(process.env.CANVAS_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const [out='arbor-grain.webp',preview,quality='87']=process.argv.slice(2);
const n=512,canvas=createCanvas(n,n),ctx=canvas.getContext('2d');
const pixels=ctx.createImageData(n,n);
const mix=(a,b,t)=>a+(b-a)*t;
const clip=x=>Math.max(0,Math.min(1,x));
const smooth=x=>x*x*(3-2*x);
const edge=(x,c,r)=>smooth(clip(.5+.5*(x-c)/r));
const wrap=(i,n)=>(i%n+n)%n;
let seed=44177;
const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const randomGrid=Float32Array.from({length:256*256},()=>2*roll()-1);
function field(x,y,n,m=n,k=0){
  const u=x*n,v=y*m,i=Math.floor(u),j=Math.floor(v);
  const a=smooth(u-i),b=smooth(v-j);
  const f=(p,q)=>randomGrid[wrap(p,n)+256*((wrap(q,m)+k)&255)];
  return mix(mix(f(i,j),f(i+1,j),a),mix(f(i,j+1),f(i+1,j+1),a),b);
}
function scales(x,y,w,h){
  const u=x*w,v=y*h,i=Math.floor(u),j=Math.floor(v);
  let a=9,b=9,t=0;
  for(let p=i-1;p<=i+1;p++)for(let q=j-1;q<=j+1;q++){
    const k=wrap(p,w)+256*wrap(q,h);
    const dx=u-p-.5-.443*randomGrid[k],dy=v-q-.5-.435*randomGrid[k+83];
    const d=dx*dx+dy*dy+.086*dx*dy;
    if(d<a){b=a;a=d;t=randomGrid[k+121];}
    else if(d<b)b=d;
  }
  return [Math.sqrt(b)-Math.sqrt(a),t];
}
for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n;
  const p=field(u,v,54,33,89),s=field(u,v,170,146,77);
  const x=u+.022*field(u,v,7,7,35)+.006*field(u,v,18,15,45)+.0021*p+.0018*s;
  const y=v+.028*field(u,v,9,8,11)+.008*field(u,v,21,19,66)+.0036*p+.0017*s;
  // Large smooth irregular islands. A pale lip borders a shaded step.
  const plate=field(x,y,10,6,26)+.55*field(x,y,17,12,72)+.23*field(x,y,42,29,31)+.076*s;
  const peel=.36+.31*edge(plate,.21,.046)-.14*edge(plate,-.35,.052)
    +.18*edge(plate,-.41,.024)+.11*edge(plate,.19,.025)-.12*edge(plate,.34,.048)
    +.11*field(x,y,6,5,49)+.093*field(x,y,88,22,66)+.062*s;
  // Ocotea's much smaller plates, with short pale transverse lenticels.
  const [gap,tone]=scales(x,y,29,22);
  const pore=field(u+.001*p,v+.002*s,74,208,94);
  const freckles=edge(pore,.77,.13)-.33*edge(pore,.62,.08);
  const broke=.33+.67*edge(field(x,y,13,12,99)+.43*p+.35*s,-.06,.32);
  const scale=.47+broke*(.22*tone-.32*(1-edge(gap,.073,.05))
    +.16*(edge(gap,.08,.05)-edge(gap,.19,.09)))+.57*freckles
    +.1*field(x,y,11,9,111)+.097*s+.082*p;
  // Smoother, dark sarar with a mottled surface. Dull lichen islands
  // have pale broken rims and a stippled centre.
  const dust=field(x,y,84,84,31),wash=field(x,y,8,9,111)+.47*p+.21*dust+.11*s;
  const spots=edge(wash,.68,.086);
  const silver=.43+.13*field(x,y,11,6,3)+.108*field(x,y,43,29,18)
    +.09*field(x,y,133,27,67)+.34*spots-.16*edge(wash,.86,.08)
    +.035*dust+.079*s+.067*p+.073*wash;
  const k=(j*n+i)*4;
  for(const [c,f] of [peel,scale,silver].entries())pixels.data[k+c]=Math.round(255*clip(f+.029*(roll()-.5)));
  pixels.data[k+3]=255;
}
ctx.putImageData(pixels,0,0);
const bytes=canvas.toBuffer('image/webp',Number(quality));
await writeFile(out,bytes);
console.log(out,n,bytes.length);
if(preview){
  const proof=createCanvas(3*n,n),c=proof.getContext('2d');
  for(let j=0;j<3;j++){
    const mono=ctx.createImageData(n,n);
    for(let k=0;k<pixels.data.length;k+=4){
      mono.data.fill(pixels.data[k+j],k,k+3);
      mono.data[k+3]=255;
    }
    c.putImageData(mono,n*j,0);
  }
  await writeFile(preview,proof.toBuffer('image/webp',91));
}
