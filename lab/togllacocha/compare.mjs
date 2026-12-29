import {stations} from './stations.mjs';
import {marks,edges,overlap,crest,skylineError} from './water.mjs';

const el=id=>document.getElementById(id);
const url=new URL(location.href);
let site=url.searchParams.get('view')==='margins'?'margins':'channel';
let mode=matchMedia('(max-width:640px)').matches?'pair':'split';
const options={ridge:['prior','revised'],original:['photo','original'],revised:['photo','revised'],change:['original','revised']};
const initialPair=url.searchParams.get('compare');
if(Object.hasOwn(options,initialPair))el('pair').value=initialPair;
if(['split','fade','pair'].includes(url.searchParams.get('mode')))mode=url.searchParams.get('mode');
el('lines').checked=url.searchParams.get('edges')==='1';
const labels={prior:'Before outcrops',photo:'Field photo',original:'Original game',revised:'Revised game'};
const figures=[...el('frames').querySelectorAll('figure')];
const path=points=>points.map((p,i)=>p?(points[i-1]?'L':'M')+p.join(' '):'').join(' ');
let data;
function drawMap(s){
  const half=Math.atan(16/9*Math.tan(s.fov*Math.PI/360));
  const start=[s.x,s.z], line=a=>[s.x+320*Math.sin(a),s.z-320*Math.cos(a)];
  const angle=s.heading*Math.PI/180;
  el('fan').setAttribute('d',path([start,line(angle-half),line(angle+half)])+'Z');
  el('ray').setAttribute('d',path([start,line(angle)]));
  el('pins').innerHTML=Object.values(stations).map(p=>
    '<circle cx="'+p.x+'" cy="'+p.z+'" r="'+(p===s?18:12)+'" fill="'+(p===s?'#305940':'#faf9f3')+'" stroke="#263b30" stroke-width="4"/>').join('');
  el('pose').textContent='Estimated bearing '+s.heading+'° · Tilt '+s.pitch+'° · Vertical view '+s.fov+'°';
}
function plot(svg,series,photo){
  svg.replaceChildren();
  for(const line of series){
    for(const [color,width] of [['#172921',6],['#fff3b2',3]]){
      const stroke=document.createElementNS('http://www.w3.org/2000/svg','path');
      stroke.setAttribute('d',path(line));
      stroke.setAttribute('fill','none');
      stroke.setAttribute('stroke',color);
      stroke.setAttribute('stroke-width',width);
      if(!photo)stroke.setAttribute('stroke-dasharray','12 7');
      svg.append(stroke);
    }
  }
}
function render(){
  const s=stations[site], record=data.stations[site];
  for(const [id,value] of [['stations',site],['modes',mode]]){
    for(const button of el(id).children)button.setAttribute('aria-pressed',button.dataset.id===value);
  }
  document.querySelector('.desk').classList.toggle('paired',mode==='pair');
  el('frames').className='stageBox '+mode+(el('lines').checked?' trace':'');
  el('blend').hidden=mode!=='fade';
  el('legend').hidden=!el('lines').checked;
  const margins=site==='margins';
  el('ridgeOption').hidden=el('ridgeOption').disabled=!margins;
  if(!margins && el('pair').value==='ridge')el('pair').value='revised';
  const showRidge=margins && ['ridge','revised'].includes(el('pair').value);
  el('traceLabel').textContent=showRidge?'Trace lake and ridge':'Trace lake edges';
  el('mix').setAttribute('aria-label','Reveal '+labels[options[el('pair').value][0]]);
  const pair=options[el('pair').value];
  document.querySelector('#blend label').textContent=labels[pair[1]]+' opacity';
  el('legend').textContent=pair[0]==='photo'
    ? 'Solid lines follow the photo. Dashed lines mark the modeled lake. Gaps indicate hidden water.'
    : 'Dashed lines show the modeled lake edges in each game view. Gaps indicate hidden water.';
  if(showRidge)el('legend').textContent=pair[0]==='photo'
    ? 'Solid lines follow the photo. Dashes mark the game’s central ridge and visible lake.'
    : 'Dashes follow the central ridge and visible lake in each version.';
  el('frames').setAttribute('aria-label',pair.map(p=>labels[p]).join(' and '));
  figures.forEach((figure,i)=>{
    const key=pair[i],photo=key==='photo', img=figure.querySelector('img');
    const src=site+(photo?'':'-'+key)+'.webp';
    if(img.getAttribute('src')!==src)img.src=src;
    img.alt=labels[key]+' · '+s.name+' at Togllacocha';
    figure.querySelector('figcaption').textContent=labels[key];
    const lines=photo?[1,2].map(k=>marks[site].map(p=>[p[0],p[k]])):edges(record[key].water);
    if(showRidge)lines.push(photo?crest:record[key].skyline.filter(([x])=>x>=330 && x<=990));
    plot(figure.querySelector('svg'),lines,photo);
  });
  drawMap(s);
  const ridgeOnly=el('pair').value==='ridge';
  el('metric').textContent=ridgeOnly?'Ridge gap':'Lake overlap';
  el('units').textContent=ridgeOnly?'Mean vertical gap from the photo at 17 points. Lower is closer.':'Share of the photo’s marked water span matched by the game';
  el('scores').innerHTML=ridgeOnly?['prior','revised'].map(key=>{
    const value=skylineError(record[key].skyline);
    return '<div>'+(key==='prior'?'Before':'After')+'<span><i style="width:'+Math.min(100,value*2)+'%"></i></span><b>'+value+' px</b></div>';
  }).join(''):['original','revised'].map(key=>{
    const score=overlap(marks[site],record[key].water);
    return '<div>'+labels[key].split(' ')[0]+'<span><i style="width:'+score+'%"></i></span><b>'+score+'%</b></div>';
  }).join('');
  el('ridgeFit').hidden=!showRidge || ridgeOnly;
  if(showRidge)el('ridgeFit').textContent='Mean ridge gap at 17 points · '+skylineError(record.prior.skyline)+' px before → '+skylineError(record.revised.skyline)+' px after. Lower is closer.';
  el('finding').textContent=site==='channel'?
    'The far bank lines up more closely. The near edge still falls short, and the stream runs straighter than in the photo.':
    'The two summits now separate. The right summit still sits low and the lake looks too narrow.';
  const port=Number(url.searchParams.get('player'));
  if(['localhost','127.0.0.1'].includes(location.hostname) && Number.isInteger(port) && port>0 && port<=65535){
    el('walkHere').hidden=false;
    el('walkHere').href='http://127.0.0.1:'+port+'/experiments/flight/?watch=togllacocha-'+site;
  }
  url.searchParams.set('view',site);
  url.searchParams.set('compare',el('pair').value);
  url.searchParams.set('mode',mode);
  url.searchParams.set('edges',el('lines').checked?'1':'0');
  history.replaceState(null,'',url);
}
function adjust(){
  el('frames').style.setProperty('--split',el('mix').value+'%');
  el('frames').style.setProperty('--alpha',el('alpha').value/100);
  document.querySelector('#blend output').textContent=el('alpha').value+'%';
}
function save(){
  const record=data.stations[site];
  const study={version:1,station:stations[site],frame:[1280,720],camera:'Estimated angles. Game x east, z south in metres. Eye relative to lake in metres.',
    layout:mode,comparison:el('pair').value,swipePercent:+el('mix').value,opacityPercent:+el('alpha').value,
    traces:el('lines').checked,photoCredit:'Travis Pence',photoColumns:marks[site],photoFormat:'x, far y, near y in source pixels',
    game:record,waterFormat:'far x, far y, near x, near y in source pixels, null if hidden',
    overlapPercent:Object.fromEntries(Object.entries(record).map(([k,v])=>[k,overlap(marks[site],v.water)])),
    method:'Photo water span also inside the modeled span at marked columns. Extra water outside the marks is unscored. Terrain only. No surveyed boundaries.'};
  if(site==='margins')study.ridge={photo:crest,units:'1280 × 720 pixels',metric:'Mean absolute vertical error across the marked central skyline',
    before:skylineError(record.prior.skyline),after:skylineError(record.revised.skyline)};
  const link=document.createElement('a');
  link.download='togllacocha-'+site+'.json';
  link.href=URL.createObjectURL(new Blob([JSON.stringify(study,null,2)],{type:'application/json'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
try{
  const response=await fetch('survey.json');
  if(!response.ok)throw Error(response.status);
  data=await response.json();
  el('bands').setAttribute('d',data.outcrops.map(path).join(' '));
  el('rockLines').onchange=()=>el('bands').style.display=el('rockLines').checked?'':'none';
  el('rockLines').onchange();
  if(url.hash==='#aerial')el('aerial').open=true;
  el('shore').setAttribute('d',path(data.lake)+'Z');
  el('trail').setAttribute('d',data.route.map(path).join(' '));
  for(const button of el('stations').children)button.onclick=()=>{
    site=button.dataset.id;
    el('notice').hidden=true;
    render();
  };
  for(const button of el('modes').children)button.onclick=()=>{mode=button.dataset.id;render()};
  el('mix').oninput=el('alpha').oninput=adjust;
  el('lines').onchange=el('pair').onchange=render;
  el('export').onclick=save;
  for(const figure of figures)figure.querySelector('img').onerror=()=>{
    el('notice').hidden=false;
    el('notice').textContent='A comparison image is unavailable. Try another view or reload.';
  };
  adjust();render();
  el('notice').hidden=true;
  document.querySelector('.desk').hidden=false;
}catch(error){
  el('notice').textContent='Could not load the comparison. Reload the page or open the original study below.';
  for(const button of el('stations').children)button.disabled=true;
  console.error(error);
}
