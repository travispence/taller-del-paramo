import {barLimit} from './memory.mjs';

// An overhead field illustration, in plate coordinates. The three paths
// describe the roles of the branches rather than copying surveyed geometry.
const W=1200,H=840,tau=2*Math.PI;
const routes=[
  [[-90,280],[42,308],[163,389],[267,410],[366,397],[489,424],[626,483]],
  [[792,-93],[718,37],[632,119],[603,214],[647,319],[655,406],[626,483]],
  [[626,483],[633,547],[727,597],[855,617],[982,667],[1092,755],[1272,808]]
];
function course(path){
  const rows=[];
  for(let i=0;i<path.length-1;i++){
    const a=path[Math.max(0,i-1)],b=path[i],c=path[i+1],d=path[Math.min(path.length-1,i+2)];
    for(let j=0;j<=32;j++){
      if(i && !j)continue;
      const f=j/32;
      const [x,y]=b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*v-a[k]-3*c[k]+d[k]))));
      rows.push({x,y});
    }
  }
  return rows.map(({x,y},i)=>{
    const a=rows[Math.max(i-1,0)],b=rows[Math.min(i+1,rows.length-1)];
    const dx=b.x-a.x,dy=b.y-a.y,k=1/Math.hypot(dx,dy);
    return {x,y,tx:dx*k,ty:dy*k};
  });
}
const beds=routes.map(course);
const mix=(a,b,t)=>a+(b-a)*t;
function width(id,i){
  return [66,72,96][id]+8*Math.sin(i*.11+id)+4*Math.sin(i*.29)+
    17*Math.exp(-((i-(id===2?0:192))**2)/400);
}
function spot(line,t,d){
  const i=Math.max(0,Math.min(191,Math.floor(t))),f=t-i;
  const a=line[i],b=line[i+1];
  return [mix(a.x,b.x,f)-d*a.ty,mix(a.y,b.y,f)+d*a.tx,a.tx,a.ty];
}
function seeded(seed){
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
}
function oval(ctx,x,y,w,h,angle,ink){
  ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,tau);ctx.fillStyle=ink;ctx.fill();
}
function rock(c,x,y,r,rnd){
  const a=rnd()*tau;
  const h=.68+rnd()*.23;
  oval(c,x+r*.26,y+r*.35,r*1.14,r*h,a,'#1b251f60');
  oval(c,x,y,r,r*h,a,'#474436');
  const tone=rnd();
  oval(c,x-.07*r,y-.13*r,.89*r,r*h*.86,a,tone<.35?'#766e58':tone<.84?'#998d76':'#b9af96');
  if(r>2){
    oval(c,x-.21*r,y-.27*r,.66*r,r*h*.57,a,tone<.35?'#95947e':tone<.84?'#b3a88d':'#ded4b7');
    oval(c,x-.37*r,y-.46*r,.29*r,r*.085,a,'#efdfb675');
  }
}
function tuft(c,x,y,r,rnd){
  oval(c,x+3,y+5,r*.93,r*.64,.35,'#13281733');
  for(let i=0;i<13;i++){
    const a=i*2.4,l=r*(.45+rnd()*.63),dx=Math.cos(a)*l,dy=Math.sin(a)*l;
    c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+dx*.58-2,y+dy*.58-r*.52,x+dx,y+dy);
    c.strokeStyle=['#353d25ab','#c7ae6caf','#ecdb97bd','#858747db'][i%4];c.lineWidth=r*.105;c.stroke();
  }
}
function layer(){
  const c=document.createElement('canvas');
  c.width=W;c.height=H;
  return c.getContext('2d');
}

// Cache the land, gravel, roots and every clast. Changing the storm cannot
// move any of them. Only wetness, water extent and carried matter change.
function ground(){
  const c=layer(),rnd=seeded(6237);
  const noise=Float32Array.from({length:65536},rnd);
  function n(x,y){
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
    const k=(i+256*j)&65535;
    return mix(mix(noise[k],noise[(k+1)&65535],u),mix(noise[(k+256)&65535],noise[(k+257)&65535],u),v);
  }
  const picture=c.createImageData(W,H);
  const distance=new Float32Array(W*H).fill(Infinity);
  beds.forEach((line,id)=>line.forEach(({x,y},i)=>{
    const w=width(id,i)+31;
    for(let v=Math.max(0,Math.floor(y-158));v<=Math.min(H-1,y+158);v++){
      for(let u=Math.max(0,Math.floor(x-158));u<=Math.min(W-1,x+158);u++){
        const j=u+v*W,d=Math.sqrt((x-u)**2+(y-v)**2)-w;
        if(d<distance[j])distance[j]=d;
      }
    }
  }));
  for(let y=0,j=0;y<H;y++)for(let x=0;x<W;x++,j++){
    const big=n(x/136,y/143),mid=n(x/39+5,y/37),fine=n(x/13,y/11);
    const hue=.48*big+.32*mid+.20*fine;
    const detail=26*(fine-.5)+45*(n(x/4,y/3)-.5)+34*(rnd()-.5);
    const edge=Math.max(0,Math.min(1,(distance[j]+(mid-.4)*30+fine*12)/14));
    const bank=74+68*mid+31*rnd();
    const shade=Math.min(1,.84+.24*fine+.13*(big-.5));
    const p=4*j;
    picture.data[p]=mix(bank,36+156*hue,edge)*shade+detail;
    picture.data[p+1]=mix(bank*.91,62+116*hue,edge)*shade+detail;
    picture.data[p+2]=mix(bank*.74,42+37*hue,edge)*shade+detail*.6;
    picture.data[p+3]=255;
  }
  c.putImageData(picture,0,0);
  for(let i=0;i<15300;i++){
    const x=Math.floor(rnd()*W),y=Math.floor(rnd()*H),d=distance[x+y*W];
    if(d>4){
      if(i%5===0)tuft(c,x,y,3+rnd()**2*18,rnd);
      else oval(c,x,y,1+rnd()*4,1+rnd(),-1,'#e6da8929');
    }else rock(c,x,y,.55+Math.pow(rnd(),4)*5.1,rnd);
  }
  for(let i=0;i<360;i++){
    const x=Math.floor(rnd()*W),y=Math.floor(rnd()*H);
    if(distance[x+y*W]<-19 || n(x/76,y/90)<.53)continue;
    const r=3+15*rnd()**2;
    for(let j=0;j<5;j++)rock(c,x+r*rnd()*2,y+r*rnd()*2,r*(.26+.7*rnd()),rnd);
    if(i%3===0)tuft(c,x-3,y,r,rnd);
  }
  return c.canvas;
}

// A continuous irregular margin on each side of the channel.
function ribbon(c,id,amount,color,extra=0){
  const line=beds[id];
  c.beginPath();
  for(const sign of [1,-1])for(let k=0;k<line.length;k++){
    const i=sign>0?k:192-k;
    const {x,y,tx,ty}=line[i];
    const d=sign*(width(id,i)*(amount+.02*Math.sin(i*1.7+sign))+
      31*amount-30+extra+3.5*Math.sin(i*.49+3*sign)+1.8*Math.sin(i*2.4));
    c.lineTo(x-d*ty,y+d*tx);
  }
  c.closePath();c.fillStyle=color;c.fill();
}
function wetWidth(id,i,rise){
  return width(id,i)*(.81+rise*.45)+rise*10-5;
}

function paintBar(c,w,base){
  // A soft, uneven sill. The lowest part vanishes at the game threshold.
  const rnd=seeded(27);
  for(let i=0;i<440;i++){
    const x=356+(rnd()-.5)*109,y=398+(rnd()-.5)*192;
    const outward=Math.abs(y-398)/90;
    const edge=barLimit+.28*outward-.012*Math.abs(x-356-9*Math.sin(y*.043));
    if(edge<w.level-.03)continue;
    const r=1+rnd()**2*8;
    if(base)oval(c,x,y,r*1.8,r*1.65,0,'#978867cf');
    else rock(c,x,y,r,rnd);
  }
}
function water(c,land,state){
  const rnd=seeded(314);
  c.drawImage(land,0,0);
  for(let id=0;id<3;id++){
    const {level,wet,pools,wrack}=state[id];
    c.globalAlpha=.48+.41*wet;
    ribbon(c,id,.85+.48*wet,'#192a24',12);
    c.globalAlpha=1;
    for(let j=0;j<250;j++){
      const i=rnd()*191;
      const [x,y,tx,ty]=spot(beds[id],i,(rnd()>.5?1:-1)*(width(id,i)+12+rnd()*21));
      if(wrack>.08 && j%2===0){
        c.globalAlpha=Math.min(1,wrack*2.3);
        oval(c,x,y,3+6*Math.sin(j)**2,.96+Math.cos(j)**2,Math.atan2(ty,tx)+Math.sin(j)*.5,j%4?'#dfae60':'#a4642b');
      }
      if(j%6===1 && pools-level>.06){
        c.globalAlpha=Math.min(.97,4*(pools-level));
        oval(c,x,y,9+8*Math.sin(j)**2,7,Math.atan2(ty,tx),'#82a79e');
        oval(c,x-1,y-3,5,1.1,Math.atan2(ty,tx),'#bac8ae');
      }
      c.globalAlpha=1;
    }
  }
  // Build the union at each depth before the next layer. This leaves a
  // continuous pool at the junction without a line across either mouth.
  for(const [inset,color] of [[5,'#262e29'],[1,'#96a68a'],[-2,'#668b79'],[-10,'#397770'],[-24,'#246361'],[-41,'#1c5559']]){
    for(const [id,{level}] of state.entries())ribbon(c,id,.81+level*.45,color,inset);
  }
  c.globalAlpha=.14;c.drawImage(land,0,0);c.globalAlpha=1;
  for(let id=0;id<3;id++){
    const {level}=state[id];
    for(let j=0;j<1080;j++){
      const t=rnd()*190,d=(rnd()-.5)*2*wetWidth(id,t,level);
      const [x,y,tx,ty]=spot(beds[id],t,d);
      const r=rnd();
      oval(c,x,y,.8+6*r,.26+.8*r,Math.atan2(ty,tx),j%3?'#92cbb348':'#0e374357');
    }
    for(let j=0;j<120;j++){
      const t=8+rnd()*176,side=(j%2?1:-1);
      const d=side*(width(id,t)+rnd()*26-13);
      const [x,y]=spot(beds[id],t,d);
      if(Math.hypot(x-626,y-483)<100)continue;
      const size=2+12*rnd()**2;
      c.globalAlpha=Math.abs(d)+size*.55<wetWidth(id,t,level)?.36:1;
      rock(c,x,y,size,rnd);c.globalAlpha=1;
    }
  }
  paintBar(c,state[0],true);paintBar(c,state[0],false);
}
export function makePlate(canvas){
  const c=canvas.getContext('2d',{alpha:false});
  const land=ground(),bed=layer();
  const rnd=seeded(67);
  const lines=Array.from({length:640},(_,k)=>({id:k%3,d:rnd()*2-1,init:rnd(),alpha:rnd(),length:1+6*rnd()}));
  const rain=Array.from({length:470},()=>[rnd()*W,rnd()*H]);
  let state,minute,last='',then=0;
  const travel=[0,0,0];
  function set(stages,m){
    state=stages;
    minute=m;
    const key=state.map(s=>[s.level,s.wet,s.pools,s.wrack].map(v=>Math.round(v*60)).join(',')).join('/');
    if(key===last)return;
    last=key;
    water(bed,land,state);
  }
  function paint(seconds){
    // Integrate the travel time. Scrubbing a level must never send the
    // floating leaves backwards or jump them to a different station.
    for(let i=0;i<3;i++)travel[i]+=(seconds-then)*(.058+.119*state[i].level);
    then=seconds;
    c.drawImage(bed.canvas,0,0);
    for(const [k,f] of lines.entries()){
      const {id,alpha}=f,stage=state[id].level;
      const line=beds[id];
      const t=192*((travel[id]*(1-.36*Math.abs(f.d))+f.init)%1);
      const side=f.d*(wetWidth(id,t,stage)-9);
      const [x,y,tx,ty]=spot(line,t,side);
      if(!id && Math.abs(x-356)<40 && stage<barLimit)continue;
      if(k%34===0){
        oval(c,x,y,8,3.2,Math.atan2(ty,tx)+.47*Math.sin(seconds*2+f.init*45),'#edb450');
        continue;
      }
      c.globalAlpha=(.12+.69*alpha)*(.58+.36*stage)*Math.min(1,t*.13,(192-t)*.13);
      c.strokeStyle='#d7f2df';c.lineWidth=.7+1.65*alpha;
      c.beginPath();c.moveTo(x,y);
      const len=f.length*(1.2+stage)*2;
      c.quadraticCurveTo(x+tx*len*.5-ty*3,y+ty*len*.5+tx*3,x+tx*len,y+ty*len);
      c.stroke();
    }
    c.globalAlpha=1;
    if(minute>1 && minute<13){
      c.fillStyle='#243e5433';c.fillRect(0,0,W,H);
      c.beginPath();c.strokeStyle='#e2efeb8c';c.lineWidth=1.3;
      for(const [a,b] of rain){
        const x=(a+seconds*397)%W,y=(b+seconds*1110)%H;
        c.moveTo(x,y);c.lineTo(x+5,y+14);
      }
      c.stroke();
    }
  }
  return {set,paint};
}
