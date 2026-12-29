import {entries,byId,flags,groups,edition,fixedSeeds,visitFor,modelName,motions,variations,usesSeed,usesDetail,isPlate,plain,journalSize} from './catalogue.mjs';
import {Viewer} from './viewer.mjs';

const $=id=>document.getElementById(id);
const all=s=>Array.from(document.querySelectorAll(s));
const params=new URLSearchParams(location.search);
const section=['field','history'].includes(params.get('page'))?params.get('page'):'bench';
const select=(node,items,selected)=>{
  node.replaceChildren(...items.map(a=>new Option(a[1],String(a[0]))));
  if(selected!==undefined)node.value=String(selected);
};
const human=s=>s.replaceAll('-',' ');
const setText=(node,text)=>{node.textContent=text??'';node.hidden=!text;};
const active=(id,value)=>all('#'+id+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.value===String(value))));
const show=(id,on)=>{$(id).closest('label').hidden=!on;$(id).disabled=!on;};
const display=e=>e.name||e.id;
const latin=e=>[e.latin,e.local].filter(s=>s&&s!==e.name).join(' · ');
const ui=matchMedia('(prefers-reduced-motion: reduce)');
const order=[...new Set([...flags.map(id=>byId.get(id)).filter(Boolean),...entries])];
let entry,o,loading=0;
const viewer=new Viewer($('view'),renderStats);
viewer.aimChanged=i=>{
  $('marker').value=String(i);
  if(i>=0&&viewer.current?.markers?.[i]?.axis)$('angle').value='default';
};
let quality;
if(section==='bench')Promise.all([import('./quality.mjs'),fetch('birds/species.md').then(r=>r.text())])
  .then(([{readings},text])=>{quality=readings(text);if(entry)describe(entry);})
  .catch(err=>console.warn('Model review unavailable',err));
function describe(e){
  const row=quality?.get(e.number??e.id);
  $('reading').hidden=!row;
  if(!row)return;
  setText($('finding'),row.note);setText($('weakness'),row.limit);
  $('proof').href=row.plate;$('airproof').hidden=!row.flight;
  $('proof').textContent=row.flight?'Resting poses ↗':'View plate ↗';
  if(row.flight)$('airproof').href=row.flight;
}

function filter(){
  const query=plain($('search').value.trim()).split(/\s+/),g=$('group').value;
  const matches=order.filter(e=>(g==='all'||e.group===g)&&query.every(q=>e.query.includes(q)));
  $('count').textContent=matches.length===0?'No matches. Try another name or group.':
    g==='all'&&!query[0]?journalSize+' journal entries and '+(entries.length-journalSize)+' extra studies. Flagship subjects appear first.':
    matches.length+' match'+(matches.length===1?'':'es');
  const frag=document.createDocumentFragment();
  for(const e of matches){
    const li=document.createElement('li'),b=document.createElement('button'),name=document.createElement('span');
    b.type='button';
    if(e===entry)b.setAttribute('aria-current','true');
    name.textContent=display(e);
    if(latin(e)){const d=document.createElement('em');d.textContent=latin(e);name.append(d);}
    const tag=document.createElement('small');tag.textContent=e.group;
    b.append(name,tag);li.append(b);frag.append(li);
    b.onclick=()=>{$('catalogue').close();choose(e);};
  }
  $('results').replaceChildren(frag);$('results').scrollTop=0;
}
$('browse').onclick=()=>{filter();$('catalogue').showModal();$('search').focus();$('search').select();};
$('search').oninput=$('group').onchange=filter;
$('search').onkeydown=e=>{if(e.key==='Enter'){$('results').querySelector('button')?.click();e.preventDefault();}};
select($('group'),[['all','All groups'],...groups.map(g=>[g,g+' · '+entries.filter(e=>e.group===g).length])]);
const step=n=>choose(order[(order.indexOf(entry)+n+order.length)%order.length]);
if(section==='bench'){
  $('previous').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  $('previous').disabled=$('next').disabled=false;
}

function identity(e){
  describe(e);
  document.title=display(e)+' · Taller del Páramo';
  $('title').textContent=display(e);
  const name=document.createElement('em'),book=document.createElement('span');
  setText(name,latin(e));
  book.textContent=(e.number?'Bird '+String(e.number).padStart(3,'0'):e.group)+(e.habitat?' · '+e.habitat:'');
  $('subtitle').replaceChildren(name,book);
  $('journey').href=visitFor(e,o.kind);
  $('journey').textContent=e.journey.includes('?notebook=')?'Open field guide ↗':'Visit habitat ↗';
  $('journey').title=e.journey.includes('?notebook=')?'Open the game’s notebook for this species':'Open a related observation stop in Cajas Expedition. Sightings vary.';
  const mark=e.notes??e.hint??e.mark;
  setText($('mark'),typeof mark==='string'?mark:e.title);
  $('source').hidden=true;
  if(Array.isArray(e.source)&&/^https?:/.test(e.source[1])){
    $('source').hidden=false;$('source').textContent=e.source[0]+' ↗';$('source').href=e.source[1];
  }
  $('lab').hidden=!e.original;if(e.original)$('lab').href=e.original;
  $('study').href=e.family+'/README.md';
  $('glb').hidden=isPlate(o.kind);
  $('photo').hidden=e.photos.length<2;
  if(e.photos.length){
    select($('photo'),e.photos.map((v,i)=>[i,'View '+(i+1)]),0);
    reference();
  }
}
function reference(){
  const src=entry.photos[Number($('photo').value)];
  $('reference').querySelector('a').href=src;
  const pic=$('reference').querySelector('img');pic.src=src;pic.alt=entry.name+' reference '+(Number($('photo').value)+1);
}
$('photo').onchange=reference;
function normalise(e,q){
  const kind=e.kinds.includes(q.kind)?q.kind:e.kinds[0];
  const available=variations(e,kind),moves=motions(e,kind);
  const num=(x,a,b,fallback)=>Number.isFinite(Number(x))&&x!==''?Math.min(b,Math.max(Number(x),a)):fallback;
  const seed=Math.round(num(q.seed,1,999999,e.seed));
  const mode=['compare','current',...(usesSeed(kind,e)||fixedSeeds(e,kind)?['seeds']:[]),...(e.photos.length?['photo']:[])].includes(q.mode)?q.mode:'current';
  const preview=typeof q.preview==='string'&&/^[a-f0-9]{64}$/.test(q.preview)&&['bake','spike'].includes(kind)&&
    mode!=='seeds'&&Number(q.level)===3&&usesDetail(kind,e)?q.preview:undefined;
  return {kind,seed,mode,preview,variant:Math.round(num(q.variant,0,Math.max(0,available.length-1),kind==='paper'?2:0)),
    other:Math.round(num(q.other,1,999999,kind==='paper'?197:seed===155?526:seed%999999+1)),
    lensType:Number(q.lensType)===56?56:26,
    motion:moves.includes(q.motion)?q.motion:moves.includes('Listening')?'Listening':moves[0],time:num(q.time,0,kind==='original'?120:1e5,.64),speed:num(q.speed,.1,2,1),
    level:Math.round(num(q.level,0,3,3)),height:num(q.height,.5,12,5),
    mounts:![false,'false','0'].includes(q.mounts),light:q.light==='cloud'?'cloud':'sun',shade:['wire','rig','structure','normals'].includes(q.shade)?q.shade:'colour',pan:false};
}
function fields(){
  const {kind,mode}=o,seeded=usesSeed(kind,entry),moves=motions(entry,kind),plate=isPlate(kind);
  const forms=variations(entry,kind),fixed=fixedSeeds(entry,kind);
  if(fixed){o.seed=fixed[o.variant];o.other=fixed[1-o.variant];}
  select($('kind'),entry.kinds.map(k=>[k,modelName(k)]),kind);
  select($('variant'),forms.map((name,i)=>[i,name]),o.variant);
  show('kind',entry.kinds.length>1);show('variant',forms.length>1);
  const levels=['bake','grass','spike','original'].includes(kind)?[[2,'Walking'],[3,'Inspection']]:kind==='stand'?[[0,'Distant'],[1,'Walking'],[2,'Close'],[3,'Inspection']]:
    kind==='paper'?[[2,'Crown'],[3,'Terminal shoots']]:
    kind==='shallows'?[[1,'Distant'],[2,'Close'],[3,'Inspection']]:
    kind==='flower'?[[1,'Distant'],[2,'Close'],[3,'Inspection']]:[[1,'Distant'],[3,'Close']];
  if(usesDetail(kind,entry)&&!levels.find(([key])=>key===o.level))o.level=levels.find(([i])=>i>=o.level)?.[0]??3;
  select($('level'),levels,o.level);show('level',usesDetail(kind,entry));
  show('height',kind==='paper');show('mounts',entry.key==='myrcianthes'&&kind==='stand');
  for(const k of ['height','seed','other','light','speed','time','lensType'])$(k).value=o[k];
  $('mounts').checked=o.mounts;
  $('mode').querySelector('[data-value="current"]').textContent=o.preview?'Preview':'Current';
  $('mode').querySelector('[data-value="compare"]').textContent=o.preview?'Game & preview':'Before & after';
  $('mode').querySelector('[data-value="seeds"]').hidden=!!o.preview||!seeded&&!fixed;
  $('exitPreview').hidden=!o.preview;
  if(o.preview){
    for(const id of ['level','variant','kind'])$(id).disabled=true;
    $('exitPreview').href='?'+new URLSearchParams({id:entry.id,kind,variant:o.variant,level:o.level});
  }
  $('mode').querySelector('[data-value="photo"]').hidden=!entry.photos.length;
  $('light').hidden=plate;$('examine').hidden=plate;
  $('seed').closest('.seeds').hidden=!seeded;
  show('other',mode==='seeds');
  $('motionBox').hidden=!moves.length;
  select($('motion'),moves.map(m=>[m,m]),o.motion);
  $('reference').hidden=mode!=='photo';
  const pair=['seeds','compare'].includes(mode),surface=$('view').parentElement;
  surface.classList.toggle('double',pair);
  surface.classList.toggle('cloud',o.light==='cloud');
  $('pan').setAttribute('aria-pressed',o.pan);
  $('pan').hidden=plate;
  $('angle').value='default';
  $('glb').hidden=plate;
  active('mode',mode);
  const names=mode==='seeds'?['Seed '+o.seed,'Seed '+o.other]:mode==='compare'?(o.preview?['Game','Preview']:['Before','Current']):[o.preview?'Preview':null];
  all('#view .panel').forEach((panel,i)=>{
    panel.hidden=i>=names.length;
    setText(panel.querySelector('span'),names[i]);
  });
  show('edition',mode==='seeds'&&!plate);
  if(mode==='seeds')select($('edition'),[[0,names[0]],[1,names[1]]],0);
  setText($('modelInfo'),entry.kinds.length>1?'':modelName(kind));
}
function historyState(){
  const q=new URLSearchParams({id:entry.id});
  const defaults=normalise(entry,{});
  for(const k of ['kind','variant','motion','seed','other','level','height','mounts','mode','light','lensType','shade','preview'])
    if((o[k]!==defaults[k]||o.preview&&k==='level')&&o[k]!==undefined&&(!fixedSeeds(entry,o.kind)||!['seed','other'].includes(k)))q.set(k,o[k]);
  history.replaceState(null,'','?'+q);
  for(const a of all('nav a'))if(a.dataset.page!=='bench')a.href='?page='+a.dataset.page+'&id='+encodeURIComponent(entry.id);
}
async function choose(e,q={}){
  entry=e;
  o=normalise(e,{mode:o?.mode??'current',light:o?.light??'sun',...q});
  identity(e);return open();
}
function pause(){
  viewer.pause();$('play').textContent='Play';$('play').setAttribute('aria-pressed','false');
}
async function open(reset=true){
  const ticket=++loading;
  const oldAim=!reset?viewer.focusKey():null;
  const angle=$('angle').value;
  pause();fields();historyState();
  if(!reset)$('angle').value=angle;
  const exports=['recipe','picture','glb'];
  for(const id of exports)$(id).disabled=true;
  $('exportResult').textContent='';
  $('gameBake').hidden=true;
  $('view').setAttribute('aria-busy','true');
  $('loading').textContent='Preparing specimen…';$('loading').hidden=false;
  try{
    if(!await viewer.open(entry,o,reset)||ticket!==loading)return;
    const m=viewer.current;
    const options=[['colour','Natural colour'],['normals','Face normals'],['wire','Wireframe']];
    if(m.structure)options.push(['structure','Structure']);
    if(m.guides)options.push(['rig','Joint guides']);
    if(!options.find(a=>a[0]===o.shade)){o.shade='colour';historyState();}
    select($('shade'),options,o.shade);
    viewer.inspect();
    const counts={};
    const markers=m.markers??[];
    select($('marker'),[[-1,'Whole model'],...(m.findDetail?[[-2,m.targetName]]:[]),...markers.map(({label},i)=>[i,markers.some((p,j)=>j!==i&&p.label===label)?
      label+' '+(counts[label]=(counts[label]??0)+1):label])],-1);
    show('marker',markers.length>0||!!m.findDetail);
    if(!reset)viewer.keepFocus(oldAim);
    $('gameBake').hidden=!m.asset;
    for(const id of exports)$(id).disabled=false;
    const same=o.preview&&viewer.models.length===2&&viewer.models[0].asset?.sha256===m.asset?.sha256;
    const notes=[entry.kinds.length>1?'':modelName(o.kind),m.info,same?'Matches the installed file':o.preview?'Local preview':''].filter(Boolean);
    setText($('modelInfo'),notes.join(' · '));
    $('time').max=String(m.incremental?Math.max(8,Math.ceil(o.time)):8);
    $('loading').hidden=true;
    $('view').setAttribute('aria-label',entry.name+' model viewer');
    $('cost').replaceChildren(...viewer.models.map((m,i)=>{
      const note=document.createElement('p'),title=document.createElement('strong');
      title.textContent=viewer.models.length===2?all('.panel span')[i].textContent:'Current';
      note.append(title,m.ms.toFixed(1)+' ms to prepare, including file loads. ');
      if(m.mats)note.append(m.mats.size+' material'+(m.mats.size===1?'':'s')+'. '+m.parts.slice(0,12).join(' · '));
      return note;
    }));
  }catch(err){
    if(ticket!==loading)return;
    console.error(err);$('loading').textContent='Could not load '+display(entry)+'. '+err.message;
  }finally{if(ticket===loading)$('view').setAttribute('aria-busy','false');}
}

function renderStats({stats,submit,lens,height,fov}){
  all('.panel small').forEach((node,i)=>setText(node,stats[i]));
  active('lens',lens);
  const value=Number(lens.toFixed(2))+'×';
  setText($('coverage'),value+(height?' · '+height+' tall':''));
  const align=Math.abs(viewer.relative.w)<.99999?' · Aligned by flower':'';
  setText($('plane'),height?value+' · '+fov.toFixed(1)+'° vertical · '+height+' at focus'+align:'');
  setText($('submit'),submit.toFixed(2)+' ms to submit '+(stats.length===2?'both views':'this view')+' on the CPU. This excludes GPU time.');
  if(viewer.current?.incremental){
    $('time').max=String(Math.max(8,Math.ceil(o.time)));
    $('time').value=o.time;
  }else $('time').value=o.time%8;
}
$('mode').onclick=e=>{
  const m=e.target.dataset.value;if(!m||m===o.mode)return;
  o.mode=m;open();
};
$('lens').onclick=e=>{if(e.target.dataset.value)viewer.magnify(+e.target.dataset.value);};
$('light').onchange=()=>{
  o.light=$('light').value;$('view').parentElement.classList.toggle('cloud',o.light==='cloud');
  viewer.inspect();historyState();
};
$('lensType').onchange=()=>{o.lensType=+$('lensType').value;viewer.reframe();historyState();};
$('angle').onchange=()=>{
  $('marker').value='-1';
  if($('angle').value==='default')viewer.reset();else viewer.angle($('angle').value);
};
$('shade').onchange=()=>{o.shade=$('shade').value;viewer.inspect();historyState();};
$('marker').onchange=()=>viewer.target(+$('marker').value);
$('kind').onchange=()=>choose(entry,{kind:$('kind').value});
for(const k of ['variant','level','seed','other','height','mounts'])$(k).onchange=()=>{
  if(k==='mounts')o[k]=$(k).checked;
  else if(!$(k).checkValidity()||!$(k).value){$(k).value=o[k];return;}
  else o[k]=+$(k).value;
  open(k!=='level'&&k!=='mounts');
};
$('shuffle').onclick=()=>{
  const key=o.mode==='seeds'?'other':'seed';
  o[key]=(o[key]+370)%999999+1;open();
};
$('reset').onclick=()=>{viewer.reset();$('marker').value='-1';$('angle').value='default';};
$('pan').onclick=()=>{$('pan').setAttribute('aria-pressed',o.pan=!o.pan);};
$('expand').onclick=()=>{
  const on=$('view').closest('.stage').classList.toggle('enlarged');
  $('expand').setAttribute('aria-pressed',on);
  $('expand').setAttribute('aria-label',on?'Reduce plate':'Enlarge plate');
  $('expand').title=on?'Reduce plate (Escape)':'Enlarge plate';
  $('titlebar').inert=$('bench').querySelector('aside').inert=document.querySelector('header').inert=document.querySelector('footer').inert=on;
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.enlarged'))$('expand').click();});
$('motion').onchange=()=>{
  o.motion=$('motion').value;
  if(viewer.current.incremental){o.time=.64;open();return;}
  viewer.scrub(o.time);viewer.reframe();
  historyState();
};
$('time').oninput=()=>{
  pause();
  if(!viewer.current.incremental)viewer.scrub(+$('time').value);
};
$('time').onchange=()=>{
  if(!viewer.current.incremental)return;
  const time=+$('time').value;
  if(time>=o.time)viewer.scrub(time);
  else{o.time=time;open(false);}
};
$('step').onclick=()=>{pause();o.time+=1/60;for(const m of viewer.models)m.animate?.(o.time,o.motion,1/60);viewer.drawSoon();};
$('speed').onchange=()=>o.speed=+$('speed').value;
$('play').onclick=()=>{
  if(viewer.playing)return pause();
  viewer.play();$('play').textContent='Pause';$('play').setAttribute('aria-pressed','true');
};
ui.addEventListener('change',()=>{if(ui.matches)pause();});

function download(bytes,ext,which=o){
  const url=URL.createObjectURL(bytes),a=document.createElement('a');
  const code=usesSeed(which.kind,entry)||fixedSeeds(entry,which.kind)?which.seed:which.variant;
  a.download=entry.key+'-'+which.kind+'-'+code+'.'+ext;
  a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
}
$('picture').onclick=async()=>{pause();download(await viewer.save(),'png');};
$('recipe').onclick=()=>{
  pause();
  const camera={yaw:viewer.yaw,pitch:viewer.pitch,zoom:viewer.scale,centre:viewer.frame.toArray(),
    offset:viewer.offset.toArray(),distance:viewer.distance,marker:viewer.marker,
    follow:!!viewer.follow,separation:viewer.separation.toArray(),relative:viewer.relative.toArray()};
  const pick=o.mode==='seeds'?Number($('edition').value):0;
  const selected=viewer.models[o.mode==='seeds'?pick:viewer.models.length-1];
  const model=edition(entry,o,pick===1);
  const data={schema:'cajas-specimen/1',id:entry.id,settings:o,camera,focus:viewer.focusKey(),edition:pick,asset:selected.asset};
  download(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),'json',model);
  $('exportResult').textContent=selected.asset?'Saved review for '+selected.asset.file+' · seed '+selected.asset.seed+'.':'Saved recipe for '+entry.name+'.';
};
$('import').onchange=async()=>{
  const file=$('import').files[0];if(!file)return;
  try{
    if(file.size>65536)throw Error('Recipe is too large.');
    const q=JSON.parse(await file.text());
    const e=byId.get(q.id);
    if(q.schema!=='cajas-specimen/1'||!e||!e.kinds.includes(q.settings?.kind))throw Error('Choose a Cajas specimen recipe.');
    await choose(e,q.settings);
    if($('recipe').disabled)throw Error('This recipe could not be opened.');
    if(o.mode==='seeds'&&q.edition===1)$('edition').value='1';
    const c=q.camera;
    if(c&&[c.yaw,c.pitch,c.zoom,c.distance,...c.centre,...c.offset].every(n=>Number.isFinite(n)&&Math.abs(n)<10000)&&
      c.distance>0&&c.zoom>0&&c.offset.length===3&&c.centre.length===3){
      viewer.pitch=c.pitch;viewer.yaw=c.yaw;viewer.axes();viewer.distance=c.distance;
      viewer.frame.fromArray(c.centre);viewer.offset.fromArray(c.offset);
      if(q.focus)viewer.keepFocus(q.focus);
      else if(c.follow&&Number.isInteger(c.marker)&&c.marker>=0)viewer.target(c.marker);
      if(o.mode==='seeds'&&Array.isArray(c.separation)&&c.separation.length===3&&
        c.separation.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))viewer.separation.fromArray(c.separation);
      if(o.mode==='seeds'&&Array.isArray(c.relative)&&c.relative.length===4&&
        c.relative.every(Number.isFinite)&&Math.abs(Math.hypot(...c.relative)-1)<1e-6)viewer.relative.fromArray(c.relative);
      viewer.magnify(c.zoom);
    }
    $('exportResult').textContent='Loaded '+entry.name+'.'+(o.kind==='original'&&q.settings.time>120?' Replayed the first 120 seconds.':'');
  }catch(err){$('exportResult').textContent=err.message;}
  $('import').value='';
};
$('glb').onclick=async()=>{
  pause();$('glb').disabled=true;
  $('exportResult').textContent='Preparing geometry…';
  try{
    const {toGLB}=await import('./export.mjs');
    const paired=o.mode==='seeds',index=paired?Number($('edition').value):viewer.models.length-1;
    const model=edition(entry,o,paired&&index===1);
    const data=await toGLB(viewer.models[index].object,entry,model);
    download(new Blob([data],{type:'model/gltf-binary'}),'glb',model);
    $('exportResult').textContent='Geometry saved. Inspect custom materials in the workshop.';
  }catch(err){$('exportResult').textContent=err.message;console.error(err);}
  finally{$('glb').disabled=false;}
};

for(const link of all('nav a')){
  if(link.dataset.page===section)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
}
if(section==='bench'){
  await choose(byId.get(params.get('id'))??order[0],Object.fromEntries(params));
  if(viewer.current&&params.has('marker')){
    const marker=Number(params.get('marker'));
    if(Number.isInteger(marker)&&(marker===-2||marker>=0))viewer.target(marker);
  }
  const z=Number(params.get('zoom'));if(z>0)viewer.magnify(z);
}else{
  $('bench').hidden=true;$('gallery').hidden=false;
  const {gallery}=await import('./gallery.mjs');
  await gallery(section,params,{select,active,setText,$,all});
}

