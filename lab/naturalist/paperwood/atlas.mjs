// Bake original pinnate foliage into the 12 × 9 UV layout of the Stage 34
// trees. No external photographs or fonts are sampled. Run in local Chrome.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu']});
try{
  const page=await browser.newPage();
  const bytes=await page.evaluate(size=>{
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=size*12;canvas.height=size*9;
    ctx.lineJoin=ctx.lineCap='round';
    let s=7684;
    const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
    const shade=(rgb,q)=>'rgb('+rgb.map(c=>Math.round(Math.min(255,c*q))).join(',')+')';
    function stroke(x,y,dx,dy,w,ink){
      ctx.beginPath();ctx.strokeStyle=ink;ctx.lineWidth=w;
      ctx.moveTo(x,y);ctx.lineTo(dx,dy);ctx.stroke();
    }
    function blade(x,y,angle,len,width,col,light){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(width,len);
      const shine=rand();
      const ink=ctx.createLinearGradient(-1,-1,1,-.2);
      ink.addColorStop(0,shade(col,light*(.85+shine*.2)));
      ink.addColorStop(.43,shade(col,light*1.16));
      ink.addColorStop(.5,shade(col,light*1.34));
      ink.addColorStop(.54,shade(col,light*.88));
      ink.addColorStop(1,shade(col,light*.66));
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,.014);
      ctx.bezierCurveTo(-1.24,-.24,-1.33,-1.026,-.34,-1);
      ctx.quadraticCurveTo(-.16,-1,0,-.912);
      ctx.quadraticCurveTo(.2,-1.04,.4,-1);
      ctx.bezierCurveTo(1.22,-.978,1.12,-.33,0,.014);ctx.fill();
      ctx.restore();
      stroke(x,y,x+Math.sin(angle)*len*.9,y-Math.cos(angle)*len*.9,.48,shade(col,light*1.42));
    }
    function leaf(x,y,angle,scale,day){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
      const pairs=rand()<.17?1:rand()<.68?2:3;
      const length=pairs===3?28:pairs===2?22:15;
      const tone=rand();
      const col=tone<.092?[143,158,122]:tone<.33?[73,96,57]:tone<.72?[80,106,65]:tone<.972?[95,113,58]:[132,98,51];
      stroke(0,0,0,-length,1.2,shade([121,128,77],day));
      const w=2.9+rand()*1.4;
      for(let i=0;i<pairs;i++){
        const y=-length*(.35+.51*i/pairs);
        for(const side of [-1,1]){
          const ratio=(pairs===3&&!i?.72:1)*(.85+rand()*.25);
          blade(0,y,side*(.72+.53*rand()),12.6*ratio,w*ratio,col,day*(.83+.25*rand()));
        }
      }
      blade(0,-length,(rand()-.5)*.43,14,w,col,day*1.11);
      ctx.restore();
    }
    function shoot(x,y,angle,length,day,amount){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      let lastX=0,lastY=0;
      for(let i=0;i<=amount;i++){
        const t=(i+1)/(amount+1);
        const stemX=Math.sin(5*t)*3,stemY=-t*length;
        stroke(lastX,lastY,stemX,stemY,2.45-t*1.78,shade([105,76,46],day));
        const forward=i===amount?.03:(i%2?-1:1)*(.55+rand()*.92);
        leaf(stemX,stemY,forward,(.76+.44*rand())*(1.2-.27*t),day*(.76+.34*t));
        lastX=stemX;lastY=stemY;
      }
      ctx.restore();
    }
    for(let j=0;j<9;j++)for(let i=0;i<12;i++){
      ctx.save();ctx.translate(i*size,j*size);ctx.scale(size/200,size/200);
      ctx.beginPath();ctx.rect(5,5,190,190);ctx.clip();
      const day=.74+j*.059,lean=(rand()-.5)*.43,x=100-lean*84,y=189;
      const last=4+Math.floor(rand()*3);
      for(let a=0;a<last;a++){
        const ratio=a/(last-1);
        const dir=lean+(ratio-.5)*(1.77+.41*rand());
        const length=61+61*Math.sin(Math.PI*ratio)+rand()*14;
        shoot(x+(rand()-.5)*8,y-8*rand(),dir,length,day*(.78+.32*rand()),6+Math.floor(rand()*4));
      }
      ctx.restore();
    }
    return canvas.toDataURL('image/webp',.94).split(',')[1];
  },Number(process.argv[3]||176));
  const target=process.argv[2]||'shoots.webp';
  await writeFile(target,Buffer.from(bytes,'base64'));
  console.log(target,Math.round(bytes.length*.75/1024)+' KiB');
}finally{await browser.close()}

