import {sites,presets,controls,cameraAt} from './relief.mjs';

const $=id=>document.getElementById(id);
const title=id=>id[0].toUpperCase()+id.slice(1);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const q=new URLSearchParams(location.search);
const option=(key,list,fallback)=>q.has(key)&&Object.hasOwn(list,q.get(key)) ? q.get(key) : fallback;
let area=option('area',sites,'togllacocha'),level=option('level',presets,'fractured');
let left=option('left',presets,'current'),sky=['mist','golden'].includes(q.get('sky'))?q.get('sky'):'daylight';
const custom=q.get('shape')?.split(',').map(Number);
let values=custom?.length===controls.length && custom.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=controls[i][1])
  ?custom:[...presets[level]];
const active=()=>values.every((n,i)=>n===presets[level][i])?level:'custom';
let split=q.has('split') && Number.isFinite(+q.get('split'))?clamp(+q.get('split'),0,100):38;
let savedSplit=split>0&&split<100?split:38;
let zoom=1,dx=0,dy=0;
let series=0,pending,landscape,engine,ready=false;
const views=fetch('./views/stats.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
const stage=$('stage'),divider=$('divider');
function url(){
  const params=new URLSearchParams({area,left,level,split:Math.round(split)});
  if(sky!=='daylight')params.set('sky',sky);
  if(active()==='custom')params.set('shape',values.join(','));
  history.replaceState(null,'','?'+params);
}
function buttons(id,list,caption,select){
  for(const key of Object.keys(list)){
    const b=document.createElement('button');
    b.value=key;b.textContent=caption(key);b.onclick=()=>select(key);
    $(id).append(b);
  }
}
buttons('sites',sites,key=>sites[key].name,key=>{area=key;fit();refresh()});
buttons('levels',presets,title,key=>{
  level=key;values=[...presets[key]];
  if(split===100)setSplit(0);
  refresh();
});
for(const key of Object.keys(presets))$('baseline').add(new Option(title(key),key));
$('baseline').value=left;
$('baseline').onchange=e=>{
  left=e.target.value;
  if(!split)setSplit(savedSplit);
  refresh();
};
$('sky').value=sky;
$('sky').onchange=e=>{sky=e.target.value;refresh()};
$('reset').onclick=()=>{values=[...presets[level]];refresh()};
const sliders=controls.map(([label,max,unit],i)=>{
  const row=document.createElement('label'),input=document.createElement('input'),output=document.createElement('output');
  input.type='range';input.min=0;input.max=max;input.step=1;input.id='shape'+i;
  input.setAttribute('aria-label',label);
  output.htmlFor.add(input.id);
  input.oninput=()=>{
    values[i]=+input.value;
    if(split===100)setSplit(0);
    refresh(170);
  };
  row.append(label,output,input);$('sliders').append(row);
  return ()=>{input.value=values[i];output.value=values[i]+(unit==='%'?'%':' m');input.setAttribute('aria-valuetext',output.value)};
});

function setSplit(n){
  split=clamp(n,0,100);
  if(split>0&&split<100)savedSplit=split;
  stage.style.setProperty('--split',split+'%');
  divider.setAttribute('aria-valuenow',Math.round(split));
  divider.setAttribute('aria-valuetext',Math.round(split)+'% '+title(left));
  const solo=split===0||split===100;
  divider.hidden=solo;
  stage.style.cursor=zoom>1?'grab':solo?'default':'ew-resize';
  $('compare').setAttribute('aria-pressed',!solo);
  $('compare').setAttribute('aria-label',solo?'Restore split view':'Show right view only');
  $('leftTag').hidden=!split;$('rightTag').hidden=split===100;
  $('leftTag').title=solo?'Restore split view':'Show only '+title(left);
  $('rightTag').title=solo?'Restore split view':'Show only '+title(active());
  $('leftTag').textContent=(solo?'↔  ':'')+title(left);
  $('rightTag').textContent=(solo?'↔  ':'')+title(active());
  if(!drag)url();
}
$('leftTag').onclick=()=>setSplit(split===100?savedSplit:100);
$('rightTag').onclick=()=>setSplit(!split?savedSplit:0);
$('compare').onclick=()=>setSplit(divider.hidden?savedSplit:0);
divider.onkeydown=e=>{
  const step=e.shiftKey?10:2;
  const n={ArrowLeft:split-step,ArrowRight:split+step,Home:3,End:97}[e.key];
  if(n!==undefined){e.preventDefault();setSplit(clamp(n,3,97))}
};
function transform(){
  const x=stage.clientWidth*(zoom-1)/2,y=stage.clientHeight*(zoom-1)/2;
  dx=clamp(dx,-x,x);dy=clamp(dy,-y,y);
  stage.style.setProperty('--dx',dx+'px');stage.style.setProperty('--dy',dy+'px');
  stage.style.setProperty('--scale',zoom);
  stage.style.cursor=zoom>1?'grab':divider.hidden?'default':'ew-resize';
  $('fit').textContent=Math.round(zoom*100)+'%';
  $('in').disabled=zoom>=3;$('out').disabled=zoom<=1;
}
function fit(){zoom=1;dx=dy=0;transform()}
$('in').onclick=()=>{zoom=clamp(zoom+.5,1,3);transform()};
$('out').onclick=()=>{zoom=clamp(zoom-.5,1,3);transform()};
$('fit').onclick=fit;
new ResizeObserver(transform).observe(stage);
let drag;
function move(e){
  if(drag?.id!==e.pointerId)return;
  const rect=stage.getBoundingClientRect();
  if(drag.slide)setSplit(clamp((e.clientX-rect.left)*100/rect.width,2,98));
  else{dx=drag.x+e.clientX;dy=drag.y+e.clientY;transform()}
}
stage.onpointerdown=e=>{
  if(e.button||e.target.closest('button')||!e.isPrimary)return;
  const slide=divider.contains(e.target)||zoom===1;
  if(slide&&divider.hidden)return;
  drag={id:e.pointerId,slide,x:dx-e.clientX,y:dy-e.clientY};
  stage.setPointerCapture(e.pointerId);move(e);
};
stage.onpointermove=move;
stage.onlostpointercapture=()=>{drag=null;url()};

function message(text){
  $('status').textContent=text;
  $('status').hidden=!text;
}
async function live(){
  if(!engine){
    engine=import('./landscape.mjs').then(m=>m.openLandscape((_,text)=>{
      if(!ready && text)$('live').textContent=text;
    })).then(scene=>landscape=scene).catch(err=>{engine=null;throw err});
  }
  return engine;
}
async function render(ticket){
  const name=active(),s=sites[area];
  const fixed=sky==='daylight'&&name!=='custom';
  try{
    let a,b,stats;
    if(fixed){
      const load=async key=>{
        const img=new Image();
        img.alt=s.name+' · '+title(key);
        img.src='./views/'+area+'-'+key+'.jpg';
        await img.decode();return img;
      };
      const report=await views;
      if(ticket!==series)return;
      stats=report[area+'-'+name];
      [a,b]=await Promise.all([load(left),load(name)]);
    }else{
      message(landscape?'Rendering the ridge…':'Loading the Cajas landscape…');
      const scene=await live();
      if(ticket!==series)return;
      scene.frame(cameraAt(s),sky,1440,936);
      a=document.createElement('canvas');b=document.createElement('canvas');
      scene.render(a,s,presets[left]);
      stats=scene.render(b,s,values);
    }
    if(ticket!==series)return;
    $('left').replaceChildren(a);$('right').replaceChildren(b);
    $('height').textContent=stats?Math.round(stats.maxRise)+' m':'—';
    $('triangles').textContent=stats?stats.triangles.toLocaleString('en-US'):'—';
    $('live').textContent=fixed?'Daylight render · Adjust a slider to build a custom 3D view.':'Live WebGL · '+s.name;
    ready=true;message('');
    stage.dataset.view=area+'-'+name;stage.setAttribute('aria-busy','false');
  }catch(error){
    if(ticket!==series)return;
    console.error(error);
    message(fixed?'Could not load the matched views.':'3D preview unavailable. Choose a daylight preset.');
    $('live').textContent='Check the local Taller server, Cajas checkout and WebGL support.';
    $('left').replaceChildren();$('right').replaceChildren();
    stage.setAttribute('aria-busy','false');
  }
}
function refresh(delay=0){
  const ticket=++series;
  clearTimeout(pending);ready=false;
  for(const b of $('sites').children)b.setAttribute('aria-pressed',b.value===area);
  for(const b of $('levels').children)b.setAttribute('aria-pressed',b.value===active());
  $('note').textContent=sites[area].note;
  $('reset').disabled=active()!=='custom';
  $('reset').title='Restore '+title(level);
  $('height').textContent=$('triangles').textContent='—';
  stage.setAttribute('aria-busy','true');
  sliders.forEach(update=>update());setSplit(split);
  if(delay)message('Adjusting terrain…');
  else if(!stage.dataset.view)message('Opening '+sites[area].name+'…');
  pending=setTimeout(()=>render(ticket),delay);
}
$('share').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(location.href);
    message('Comparison link copied');
    setTimeout(()=>{if(ready)message('')},1750);
  }catch{window.prompt('Copy comparison link',location.href)}
};
$('save').onclick=()=>{
  const data={version:1,area,reference:left,preset:level,shape:Object.fromEntries(controls.map(([label,,unit],i)=>[label+' ('+unit+')',values[i]])),
    camera:cameraAt(sites[area]),sky,comparison:location.href};
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  a.download=area+'-'+active()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
refresh();

// The contact sheet always uses the four matched daylight captures. Browsing
// another area here leaves an unfinished custom comparison intact on close.
const gallery=$('gallery');
for(const [key,site] of Object.entries(sites))$('galleryArea').add(new Option(site.name,key));
function sheet(){
  const selected=$('galleryArea').value;
  $('sheet').replaceChildren();
  for(const key of Object.keys(presets)){
    const item=document.createElement('button'),image=new Image(),caption=document.createElement('span');
    image.alt='';image.src='./views/'+selected+'-'+key+'.jpg';
    caption.textContent=title(key);
    views.then(report=>{
      const h=report[selected+'-'+key]?.maxRise;
      if(h)caption.textContent+=' · +'+Math.round(h)+' m';
    });
    item.append(image,caption);
    item.onclick=()=>{
      area=selected;sky='daylight';$('sky').value=sky;
      level=key;values=[...presets[key]];
      if(left===level){left=level==='current'?'fractured':'current';$('baseline').value=left}
      fit();setSplit(savedSplit);refresh();gallery.close();
    };
    $('sheet').append(item);
  }
  gallery.scrollTop=0;
}
$('grid').onclick=()=>{$('galleryArea').value=area;sheet();gallery.showModal()};
$('galleryArea').onchange=sheet;

if(q.get('all')==='1')$('grid').click();
