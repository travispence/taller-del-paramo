const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const groveSites=[
  ['unidas','Lagunas Unidas',3330,-3030,890,['c195d9d5b6f1','2e999c9fef47','c72479781605','55378cb78099']],
  ['trail','Woodland trail',3260,-2837,195,['55378cb78099','c72479781605']],
  ['barrancos','Barrancos',8146,-288,1450,['1cbc99b87f0b']],
  ['hunanchi','Hunanchi',1708,7607,960,['f6ae619e2ff8']],
  ['togllacocha','Togllacocha',18,-90,1150,['f5b254e93aed']],
  ['chorreras','Dos Chorreras',9291,-2411,1350,['45e654a9d85e']],
  ['region','All Cajas',1600,0,19880,[]]
];
const notes={
  c195d9d5b6f1:'The canopy forms a broad band below the cliffs. Follow the western shore to see where the band breaks into smaller stands.',
  '2e999c9fef47':'Dense vegetation reaches the shore on one side. The opposite bank stays open.',
  c72479781605:'The red-barked trees arch over the path. Compare this camera position with the second trail photo just 16 m away.',
  '55378cb78099':'Trees surround this path even though the 40 m cell has no tree samples. Switch layers to see the grove extend across the cell boundary.',
  '1cbc99b87f0b':'Dark woodland follows the slope below the crags. The photograph leaves the species and distant boundary uncertain.',
  f6ae619e2ff8:'Mossy branches frame the camera. Check for continuous cover around this sheltered hollow.',
  f5b254e93aed:'Open wet ground and low shrubs border the lake. Keep the shore clear of dense trees.',
  '45e654a9d85e':'Conifers also form dark patches. Candidates within 1 km of this camera are held for review.'
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const id=p=>p.file.slice(13,-5);
const groveColors={supported:'#70f8bc',review:'#ffc16a',camera:'#fff9e9',base:'#afd5ff'};
// Both studies share the same registered survey tiles, grid and album.
const survey=document.body.dataset.survey==='wetlands' ? await import('../wetlands/wetlands.mjs') : {
  sites:groveSites, notes, colors:groveColors,
  fallback:'The pin marks where the photo was taken. Trees in the distance may be on a different slope.',
  legend:layer=>layer==='study'?[['supported','Canopy with WorldCover support'],['review','Needs review']]:
    layer==='base'?[['base','WorldCover tree share · 40 m cells']]:[],
  reading(p){
    const finding=['No canopy signal','Needs review','Candidate canopy'][p.class];
    return finding+' at the camera. '+p.votes+' of 16 samples in the 40 m cell show trees.';
  },
  report:data=>Math.round(data.supported.ha)+' ha of candidate canopy have nearby WorldCover support. Another '+Math.round(data.review.ha)+' ha need review. Aerial colour and texture alone cannot identify Polylepis.',
  color(byte,type){
    const value=type==='study'?byte&3:byte>>2;
    if(value)return type==='base'?[175,213,255,40+10*value]:
      value===2?[112,248,188,152]:[255,193,106,133];
  }
};
const {sites,colors}=survey;
const cache=new Map(),layers={};
let data,w,h,x,z,k,frame,drag,pins=[],layer='study',active,album,index,fitted=true;
function redraw(){
  if(!frame)frame=requestAnimationFrame(draw);
}
function fit(){
  [, , x,z]=active;
  k=.92*Math.min(w/(active[0]==='region'?23200:active[4]),h/active[4]);
  fitted=true;
  redraw();
}
function resize(){
  const d=Math.min(2,devicePixelRatio);
  w=canvas.clientWidth;h=canvas.clientHeight;
  canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);
  if(fitted)fit();else redraw();
}
function move(a,b,zoom=k){
  fitted=false;
  k=clamp(zoom,.85*Math.min(w/23200,h/19880),8);
  x=clamp(a,-10000,13200);z=clamp(b,-9940,9940);
  redraw();
}
function zoom(factor,u=w/2,v=h/2){
  const old=k;
  move(x,z,k*factor);
  move(x+(u-w/2)*(1/old-1/k),z+(v-h/2)*(1/old-1/k));
}
function tile(name,left,top,width,height){
  if(!cache.has(name)){
    const img=new Image();
    img.onload=img.onerror=redraw;
    img.src='../outcrops/'+name+'.jpg';
    cache.set(name,img);
    if(cache.size>36)cache.delete(cache.keys().next().value);
  }
  const img=cache.get(name);
  if(!img.complete)return 0;
  if(!img.naturalWidth)return -1;
  ctx.drawImage(img,Math.floor(left),Math.floor(top),Math.ceil(left+width)-Math.floor(left),Math.ceil(top+height)-Math.floor(top));
  return 1;
}
function draw(){
  frame=0;
  const left=w/2+(-10000-x)*k,top=h/2+(-11000-z)*k,t=2000*k;
  ctx.clearRect(0,0,w,h);
  ctx.save();
  ctx.beginPath();ctx.rect(left,top+1060*k,23200*k,19880*k);ctx.clip();
  let ready=tile('overview',left,top,12*t,11*t);
  if(k>.12){
    const i0=Math.max(0,Math.floor(-left/t)),j0=Math.max(0,Math.floor(-top/t));
    for(let j=j0;j<11&&top+j*t<h;j++)for(let i=i0;i<12&&left+i*t<w;i++)
      ready=Math.min(ready,tile(i+'-'+j,left+i*t,top+j*t,t,t));
  }
  $('status').hidden=ready===1;
  $('status').textContent=ready===0?'Loading the survey…':'Aerial tile unavailable';
  if(layer!=='air'){
    ctx.imageSmoothingEnabled=k<.18;
    ctx.drawImage(layers[layer],left,top+1060*k,23200*k,19880*k);
  }
  ctx.restore();
  pins=[];
  const selectedPhoto=album[index];
  for(const p of selectedPhoto?[...data.photos.filter(p=>p!==selectedPhoto),selectedPhoto]:data.photos){
    const a=w/2+(p.x-x)*k,b=h/2+(p.z-z)*k,selected=p===album[index];
    if(a<0||b<0||a>w||b>h)continue;
    pins.push({p,a,b});
    ctx.lineWidth=2;ctx.strokeStyle='#101815';ctx.fillStyle=colors.camera;
    ctx.beginPath();ctx.arc(a,b,selected?7:4,0,Math.PI*2);ctx.fill();ctx.stroke();
    if(selected){
      ctx.strokeStyle=colors.camera;
      ctx.beginPath();ctx.arc(a,b,12,0,Math.PI*2);ctx.stroke();
    }
  }
  const metres=[5,10,20,50,100,200,500,1000,2000,5000,10000].filter(m=>m*k<=130).at(-1);
  $('scale').textContent=metres>=1000?metres/1000+' km':metres+' m';
  $('scale').style.width=metres*k+'px';
}
function setLayer(name){
  layer=name;
  for(const b of document.querySelectorAll('[data-layer]'))b.setAttribute('aria-pressed',b.dataset.layer===layer);
  const keys=survey.legend(layer);
  keys.push(['camera','Camera']);
  $('legend').replaceChildren(...keys.map(([key,label])=>{
    const row=document.createElement('span'),dot=document.createElement('i');
    dot.style.background=colors[key];row.append(dot,label);return row;
  }));
  redraw();
}
function showPhoto(n){
  if($('album')){
    $('album').hidden=false;
    $('aerialNote').hidden=true;
  }
  index=(n+album.length)%album.length;
  const p=album[index];
  $('photo').src='../outcrops/'+p.file;
  $('photo').alt=p.alt;
  $('title').textContent=p.title;
  $('note').textContent=survey.notes[id(p)]||survey.fallback;
  $('reading').textContent=survey.reading(p);
  redraw();
}
function select(key){
  active=sites.find(s=>s[0]===key)??sites[0];
  $('place').value=active[0];
  history.replaceState(null,'','#'+active[0]);
  album=active[5].length?active[5].map(key=>data.photos.find(p=>id(p)===key)):data.photos;
  if(active[6]){
    $('album').hidden=true;
    $('aerialNote').hidden=false;
    $('aerialNote').querySelector('h2').textContent=active[1];
    $('aerialNote').querySelector('p').textContent=active[6];
    index=-1;
  }else showPhoto(0);
  fit();
}
function overlay(bytes,type){
  const raster=document.createElement('canvas');
  [raster.height,raster.width]=data.shape;
  const c=raster.getContext('2d'),img=c.createImageData(raster.width,raster.height);
  for(let i=0;i<bytes.length;i++){
    const rgba=survey.color(bytes[i],type);
    if(rgba)img.data.set(rgba,i*4);
  }
  c.putImageData(img,0,0);return raster;
}
async function start(){
  const [info,grid]=await Promise.all(['study.json','cover.bin'].map(file=>fetch(file)));
  if(!info.ok||!grid.ok)throw Error('Missing local survey');
  data=await info.json();
  const bytes=new Uint8Array(await grid.arrayBuffer());
  if(bytes.length!==data.shape[0]*data.shape[1])throw Error('Incorrect grid');
  for(const key of ['base','study'])layers[key]=overlay(bytes,key);
  for(const [key,name] of sites)$('place').add(new Option(name,key));
  $('report').textContent=survey.report(data);
  $('place').onchange=e=>select(e.target.value);
  $('all').onclick=()=>select('region');
  $('prev').onclick=()=>showPhoto(index-1);
  $('next').onclick=()=>showPhoto(index+1);
  $('locate').onclick=()=>move(album[index].x,album[index].z,Math.min(w,h)/220);
  $('closer').onclick=()=>zoom(1.6);
  $('farther').onclick=()=>zoom(1/1.6);
  const dialog=document.querySelector('dialog');
  $('frame').onclick=()=>{
    const img=dialog.querySelector('img');
    img.src=$('photo').src;img.alt=$('photo').alt;dialog.showModal();
  };
  for(const b of document.querySelectorAll('[data-layer]'))b.onclick=()=>setLayer(b.dataset.layer);
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-250,250)*.003),e.offsetX,e.offsetY)};
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);drag={u:e.offsetX,v:e.offsetY,x,z};
  };
  canvas.onpointermove=e=>{
    if(drag)move(drag.x+(drag.u-e.offsetX)/k,drag.z+(drag.v-e.offsetY)/k);
  };
  canvas.onpointerup=e=>{
    if(drag&&Math.hypot(drag.u-e.offsetX,drag.v-e.offsetY)<5){
      const dist=q=>Math.hypot(q.a-e.offsetX,q.b-e.offsetY);
      const pin=pins.filter(q=>dist(q)<15).sort((a,b)=>dist(a)-dist(b))[0];
      if(pin){
        if(!album.includes(pin.p))album=data.photos;
        showPhoto(album.indexOf(pin.p));
      }
    }
    drag=null;
  };
  canvas.onpointercancel=()=>{drag=null};
  canvas.onkeydown=e=>{
    const shifts={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
    if(shifts[e.key]){
      const [a,b]=shifts[e.key];move(x+a*80/k,z+b*80/k);
    }else if(['+','=','-'].includes(e.key))zoom(e.key==='-'?.65:1.55);
    else return;
    e.preventDefault();
  };

  w=canvas.clientWidth;h=canvas.clientHeight;
  select(location.hash.slice(1));
  setLayer('study');resize();new ResizeObserver(resize).observe(canvas);
}
start().catch(error=>{
  console.error(error);
  document.body.classList.add('no-survey');
  $('status').hidden=false;
  $('status').textContent='This map needs survey data that is not published online. Method and credits explains how to build it locally.';
});
