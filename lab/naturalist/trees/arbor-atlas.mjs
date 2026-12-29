// A branching spray for each of the eight tree habits of Llaviucu.
// Draw in local units, with every terminal blade attached to a short axis.
// The 4 × 4 sheet alternates a full and a smaller shoot for each species.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {createCanvas}=require(process.env.CANVAS_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas');
const [out='arbor-sprays.webp',size='448',quality='87']=process.argv.slice(2);
const n=Number(size),sheet=createCanvas(n*4,n*4),c=sheet.getContext('2d');
let state=76015722;
const next=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const between=(l,h)=>l+next()*(h-l);
const {sin,cos,PI}=Math;
const step=([x,y],d,a)=>[x+d*sin(a),y-d*cos(a)];
const rgb=(col,b)=>'rgb('+col.map(v=>Math.min(255,Math.max(0,Math.round(v*b)))).join(',')+')';
const stem=[116,87,57],fresh=[137,159,81],old=[76,101,66],pale=[125,143,109];
const forms=[
  ['miconia',.232,true,1.06], ['myrcianthes',.247,true,.81],
  ['cornus',.208,true,.99],   ['vallea',.373,false,.98],
  ['hedyosmum',.18,true,1.11],['ocotea',.197,false,1.26],
  ['prumnopitys',.079,false,.62],['weinmannia',.22,true,1.31],
];
function line(a,b,w,ink,curve){
  c.strokeStyle=ink;c.lineWidth=w;
  c.beginPath();c.moveTo(...a);
  if(curve)c.quadraticCurveTo(...curve,...b);
  else c.lineTo(...b);
  c.stroke();
}
function blade(base,angle,len,w,col,light,key,flip){
  c.save();c.translate(...base);c.rotate(angle);
  const apex=between(-.77,.77)*w;
  const val=key==='vallea',point=key==='ocotea'||key==='cornus';
  const back=key==='miconia'?.63:.71;
  const height=val?.38:point?.43:.52;
  const ink=c.createLinearGradient(-w,-len*.5,w,-len*.53);
  const edge=flip?1:-1;
  for(const [p,s] of [[0,.89],[.38,1.08],[.51,1.2],[.54,.87],[1,.68]])
    ink.addColorStop(flip?1-p:p,rgb(col,light*s));
  c.fillStyle=ink;c.beginPath();c.moveTo(0,.07);
  const side=(t,k)=>{
    const depth=len*t;
    const lobe=val?1+.29*cos(t*5*PI):1;
    const serrate=key==='hedyosmum'&&Math.round(t*22)%2===0?.92:1;
    const spread=Math.pow(Math.max(0,sin(t*PI)),back)*(1+(height-.5)*3*(t-.5))*w*lobe*serrate;
    return [apex*t*t+k*spread,-depth+(val?w*.4*sin(t*PI)*Math.max(0,1-2*t):0)];
  };
  const cuts=key==='hedyosmum'?22:10;
  for(const s of [-1,1])for(let i=1;i<=cuts;i++)c.lineTo(...side(s<0?i/cuts:1-i/cuts,s));
  c.closePath();c.fill();c.clip();
  if(w>2){
    const lightVein=rgb(col,light*(flip?1.16:1.34));
    line([0,0],[apex,-len],w*.074,lightVein,[.04*apex,-.61*len]);
    if(key==='miconia'||val){
      for(const s of [-1,1])line([0,0],[apex*.89,-.92*len],w*.051,lightVein,[s*w*1.21,-.39*len]);
    }else{
      for(const s of [-1,1])for(let j=1;j<=4;j++){
        const t=.135*j;
        line([apex*t*t,-len*t],side(t+.25,s),w*.037,lightVein,[edge*.13+s*w*.72,-(t+.07)*len]);
      }
    }
    if(next()<.18)line([apex,-len],side(.72,edge),w*.12,rgb([161,126,58],light));
  }
  c.restore();
}
function leaf(form,base,b,length,weight){
  const [key,width]=form;
  const needle=key==='prumnopitys',feather=key==='weinmannia';
  const petiole=needle?0:feather?.12:key==='ocotea'?.18:.095;
  const tip=step(base,length*petiole,b);
  const flip=next()<.19;
  const age=next();
  const pigment=flip?pale:age<.033?[147,107,53]:age>.78?fresh:old;
  const stalk=key==='ocotea'?[174,159,69]:key==='miconia'?[154,91,67]:[112,124,73];
  if(!needle)line(base,tip,length*.039,rgb(stalk,weight));
  if(feather){
    const apex=step(tip,length*.73,b);
    line(tip,apex,length*.041,rgb(stalk,weight));
    for(let i=0;i<6;i++){
      const point=step(tip,length*.146*i,b);
      for(const sign of i===5?[0]:[-1,1]){
        blade(point,b+sign*between(.87,1.38),length*.229,length*.047,pigment,weight*between(.81,1.18),key,flip);
      }
    }
  }else blade(tip,b,length,length*width*between(.69,1.18),pigment,weight,key,flip);
}
function spray(form,base,a,len,size,light){
  const [key,,paired,scale]=form;
  const pine=key==='prumnopitys',total=pine?22:paired?5:8;
  let last=base;
  const drift=between(-.41,.41);
  for(let i=0;i<=total;i++){
    const t=(i+1)/(total+1);
    const p=step(base,len*t,a+drift*t);
    line(last,p,1.98-1.21*t,rgb(stem,light*(.82+.42*t)));
    for(const s of i===total?[0]:paired?[-1,1]:[i%2?1:-1]){
      const dir=a+drift*t+s*between(.74,1.34)*(1-.32*t);
      leaf(form,p,dir,size*scale*between(.72,1.16),light*between(.79,1.19)*(.84+.29*t));
    }
    last=p;
  }
}
function tree(form,small){
  const base=[224,422];
  const center=[224,403];
  line(base,center,5.6,rgb(stem,.74));
  line([225,421],[225,403],2.1,rgb(stem,1.04));
  const lean=between(-.16,.16);
  const count=small?4:7;
  const systems=[];
  const collar=step(center,between(29,48),lean);
  const shoulder=step(collar,between(38,74),lean+between(-.47,.47));
  const end=step(shoulder,between(31,72),lean+between(-.21,.23));
  const wood=(p,q,w,light)=>{
    line(p,q,w,rgb(stem,light*.73));
    line([p[0]+w*.16,p[1]],[q[0]+w*.16,q[1]],w*.41,rgb(stem,light*1.11));
  };
  wood(center,collar,5.21,.89);
  wood(collar,shoulder,4.03,1.12);
  wood(shoulder,end,3.01,.88);
  for(let j=0;j<count;j++){
    const edge=j/(count-1),f=sin(edge*PI);
    const dir=lean*.6+(edge-.5)*2.59+between(-.18,.18);
    const base=f<.45?collar:shoulder,upper=f<.45?shoulder:end;
    const start=base.map((v,i)=>v+(upper[i]-v)*(.48+.39*sin(j*1.47)));
    const len=between(76,109)+f*between(39,84);
    const bend=step(start,len*.57,dir*1.25+between(-.39,.23));
    const tip=step(bend,len*.43,dir*.89+between(-.3,.3));
    const light=between(.77,1.11);
    wood(start,bend,2.93,light*.78);
    wood(bend,tip,2.03,light);
    const k=small?2:4;
    for(let i=0;i<k;i++){
      const turn=i===0?0:i%2?-1:1;
      const root=i===0?tip:i===3?start:bend;
      const b=dir+turn*between(.54,.96);
      const blade=small?43:33;
      systems.push([form,root,b,between(43,78),blade,light*(i===0?1.12:.94)]);
    }
  }
  systems.push([form,end,lean,87,small?43:32,1.03]);
  for(const args of systems.reverse())spray(...args);
}
for(const [i,form] of forms.entries())for(const small of [false,true]){
  const tile=i*2+Number(small);
  c.save();c.translate(tile%4*n,Math.floor(tile/4)*n);c.scale(n/448,n/448);
  c.lineJoin=c.lineCap='round';c.beginPath();c.rect(6,6,436,436);c.clip();
  c.translate(224,0);c.scale(.919,1);c.translate(-224,0);
  tree(form,small);
  c.restore();
}
const bytes=sheet.toBuffer('image/webp',Number(quality));
await writeFile(out,bytes);
console.log(out,n*4,bytes.length);
