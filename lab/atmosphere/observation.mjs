import {readObservation,SIDE,localTime} from '../terrain/cajas/experiments/flight/js/satellite-weather.js';
const $=id=>document.getElementById(id);
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
const names=['Clear','Likely clear','Likely cloudy','Cloudy'];
const maskColors=[[24,48,56],[60,104,119],[160,179,181],[244,241,226]];
const metre=n=>Math.round(n).toLocaleString('en-US')+' m';
const ramp=[[36,65,87],[56,141,149],[155,197,159],[249,218,146],[236,132,97],[255,243,239]];
function tint(x) {
  const scale=clamp(x)*(ramp.length-1),i=Math.min(Math.floor(scale),ramp.length-2);
  return ramp[i].map((v,j)=>Math.round(v+(ramp[i+1][j]-v)*(scale-i)));
}
const grey=x=>Array(3).fill(Math.round(255*clamp(x)));
const layers={
  mask:{label:'Clear → cloudy',rgb:x=>maskColors[x],format:x=>names[x]},
  infrared:{label:'Warm → cold',rgb:x=>grey((305-x)/94),format:x=>(x-273.15).toFixed(1)+' °C'},
  visible:{label:'Dark → bright',rgb:(x,max)=>grey(Math.sqrt(x/max)),format:x=>(x*100).toFixed(1)+'% reflectance'},
  height:{label:'0 → 15 km',rgb:x=>tint(x/15000),format:metre},
  depth:{label:'Thin → thick',rgb:x=>tint(Math.log1p(x)/4),format:x=>x.toFixed(1)},
};

export function comparison(onChange) {
  const canvas=$('scan'),ctx=canvas.getContext('2d'),band=$('band');
  const plate=document.createElement('canvas');
  plate.width=plate.height=SIDE;
  const image=plate.getContext('2d');
  let sequence,layer,channel,pose,x=100,y=100,inspecting=false;
  function raster(){
    const {bytes,meta}=sequence;
    const obs=meta.frames[layer],desc=layers[channel];
    const pixels=image.createImageData(SIDE,SIDE);
    let maximum=.08;
    if(channel==='visible'){
      for(let i=0;i<SIDE*SIDE;i++){
        const code=bytes[(layer*SIDE*SIDE+i)*5+2];
        if(code!==255)maximum=Math.max(maximum,1.6*(code/254)**2);
      }
    }
    for(let i=0;i<SIDE*SIDE;i++){
      const u=i%SIDE,v=Math.floor(i/SIDE);
      const value=readObservation(bytes,layer,u,v)[channel];
      const rgb=value===null?((u+v)%9<2?[136,86,101]:[58,51,61]):desc.rgb(value,maximum);
      pixels.data.set([...rgb,255],i*4);
    }
    image.putImageData(pixels,0,0);
    const scale=$('scale'),bar=scale.getContext('2d');
    scale.hidden=obs.valid[channel]===0;
    for(let i=0;i<scale.width;i++){
      const t=i/(scale.width-1);
      const rgb=channel==='mask'?maskColors[Math.floor(i*4/scale.width)]:
        channel==='height'||channel==='depth'?tint(t):grey(t);
      bar.fillStyle='rgb('+rgb.join(',')+')';
      bar.fillRect(i,0,1,scale.height);
    }
    $('date').textContent=localTime(sequence.instants[layer],true)+' · Ecuador';
    $('percent').textContent=obs.cloudPercent+'%';
    $('top').textContent=obs.medianTop===null?'—':metre(Math.round(obs.medianTop/100)*100);
    $('legend').textContent=obs.valid[channel]===0?'No valid pixels':desc.label;
    $('source').href='https://noaa-goes19.s3.amazonaws.com/'+obs.keys[channel];
    canvas.setAttribute('aria-description',desc.label+'. North up. '+$('date').textContent);
  }
  function overlay(){
    if(!sequence)return;
    ctx.save();
    ctx.imageSmoothingEnabled=channel==='visible';
    ctx.drawImage(plate,0,0,600,600);
    ctx.lineWidth=2;
    ctx.strokeStyle='#ffffffdd';
    ctx.shadowColor='#101c19';ctx.shadowBlur=4;
    ctx.setLineDash([9,6]);ctx.strokeRect(240,240,120,120);ctx.setLineDash([]);
    const cx=300+((pose?.x??2880)-2880)*.006,cy=300+((pose?.z??-2260)+2260)*.006;
    if(pose){
      const centre=pose.heading*Math.PI/180-Math.PI/2;
      const half=Math.atan(Math.tan(pose.fov*Math.PI/360)*pose.aspect);
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,123,centre-half,centre+half);ctx.closePath();
      ctx.fillStyle='#f5c3684a';ctx.fill();ctx.strokeStyle='#ffe28e';ctx.lineWidth=3;ctx.stroke();
    }
    ctx.beginPath();ctx.arc(cx,cy,8,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#172a22';ctx.stroke();
    ctx.fillStyle='#121912e0';ctx.fillRect(16,524,161,58);ctx.fillRect(525,16,58,79);
    ctx.fillStyle='#fff';ctx.font='bold 24px sans-serif';ctx.fillText('N',545,80);
    ctx.beginPath();ctx.moveTo(554,25);ctx.lineTo(542,54);ctx.lineTo(554,49);ctx.lineTo(566,54);ctx.fill();
    ctx.fillRect(31,564,120,4);ctx.fillText('20 km',30,555);
    if(inspecting){
      ctx.strokeStyle='#ffe28e';ctx.lineWidth=3;ctx.strokeRect(x*3-8,y*3-8,19,19);
    }
    ctx.restore();
    const value=readObservation(sequence.bytes,layer,x,y)[channel];
    $('readout').textContent=value===null?'No data':layers[channel].format(value);
  }
  function inspect(e){
    const r=canvas.getBoundingClientRect();
    x=clamp(Math.floor((e.clientX-r.left)*SIDE/r.width),0,SIDE-1);
    y=clamp(Math.floor((e.clientY-r.top)*SIDE/r.height),0,SIDE-1);
    inspecting=true;overlay();
  }
  function reset(){inspecting=false;x=y=100;overlay();}
  canvas.onpointermove=canvas.onpointerdown=inspect;
  canvas.onpointerleave=event=>{if(event.pointerType==='mouse')reset()};
  canvas.onblur=reset;
  canvas.onkeydown=e=>{
    if(e.key==='Home'){reset();return;}
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    x=clamp(x+(e.key==='ArrowRight')-(e.key==='ArrowLeft'),0,199);
    y=clamp(y+(e.key==='ArrowDown')-(e.key==='ArrowUp'),0,199);
    inspecting=true;overlay();
  };
  band.onchange=onChange;
  return (next,scanIndex,current)=>{
    const refresh=sequence!==next || layer!==scanIndex || channel!==band.value;
    if(!refresh && pose?.heading===current?.heading && pose?.fov===current?.fov &&
       pose?.x===current?.x && pose?.aspect===current?.aspect)return;
    sequence=next;layer=scanIndex;pose=current;
    band.querySelector('[value=visible]').disabled=!sequence.meta.frames[layer].keys.visible;
    if(band.selectedOptions[0].disabled)band.value='infrared';
    channel=band.value;
    if(refresh)raster();
    overlay();
  };
}
