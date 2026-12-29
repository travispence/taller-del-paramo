import {applyAssessment,bounds,distance,matches,restore,collection,statuses,validEdit,intersects} from './model.mjs';
import {createMap} from './map.mjs';

const el=id=>document.getElementById(id);
const number=n=>n.toLocaleString('en-US');
const label={accepted:'Accepted',rejected:'Rejected',unsure:'Unsure'};
const text=(id,value)=>{el(id).textContent=value};
const load=async path=>{
  const response=await fetch(path);
  if(!response.ok)throw Error(path+' unavailable');
  return response.json();
};
const url=new URL(location.href);
const batches={recheck:'Second look',fresh:'Fresh ranking',original:'Original review'};
const focused=['game','added','held','recheck','fresh'];
function start(data,manual,assessment){
  const base=applyAssessment(data,assessment);
  const port=Number(url.searchParams.get('player')||8986);
  const local=['localhost','127.0.0.1'].includes(location.hostname) && Number.isInteger(port) && port>0 && port<=65535;
  if(Object.keys(base).length){
    text('calibration','Aerial review of the original 243 candidates found 115 plausible, 88 unclear and 40 unlikely. Priority now includes the brightness and texture on both sides of each shadow. Among the first 50 of those 243, the revised order puts '+assessment.after+' plausible lines first compared with '+assessment.before+' previously. A second look kept 60 of the other 88 plausible traces. The next 112 unreviewed candidates yielded 60 more. These visual judgments are provisional. ');
  }
  for(const key of focused){
    if(!Object.keys(base).length || (!assessment.batches && key!=='game'))
      el('filter').querySelector('[value='+key+']').remove();
  }
  const {benchmark:b}=data;
  const byId=new Map();
  for(const r of data.rows){
    r.box=bounds(r.line);
    byId.set(r.id,r);
  }
  if(byId.size!==data.rows.length || b.perLine.length!==manual.length)throw Error('Inconsistent scan');
  const key='taller-outcrops-'+data.version;
  let records={...base},history=[],queue=[],selected,scope,box,marked=-1,areaName;
  let canWrite=true,draft;
  const notes=new Map();
  function message(s){
    el('feedback').hidden=!s;text('feedback',s);
  }
  try{
    const saved=JSON.parse(localStorage.getItem(key)||'{}');
    for(const [id,v] of Object.entries(saved)){
      if(!byId.has(id)||!statuses.includes(v.status)||typeof v.note!=='string'|| (v.adjusted&&!validEdit(byId.get(id),v)))throw Error();
    }
    Object.assign(records,saved);
  }catch{
    canWrite=false;
    message('Could not read the saved review. Use Save review to keep this session.');
  }
  const overrides=()=>JSON.stringify(Object.fromEntries(Object.entries(records).filter(([id,v])=>v!==base[id])));
  window.addEventListener('storage',event=>{
    if(event.key===key && event.newValue!==overrides()){
      canWrite=false;
      text('saved','Session only');
      message('This review changed in another tab. Export your decisions before reloading to merge them.');
    }
  });
  function store(){
    try{
      if(!canWrite)throw Error();
      localStorage.setItem(key,overrides());
      return true;
    }catch{
      canWrite=false;
      message('Browser storage unavailable. Use Save review before leaving.');
      return false;
    }
  }
  el('loading').hidden=true;el('workspace').hidden=false;
  const map=createMap(data,manual,row=>{
    selected=row;marked=-1;render();
  },p=>{
    const dialog=el('photo'),img=dialog.querySelector('img');
    img.alt=p.alt;img.src=p.file;
    dialog.querySelector('p').textContent=p.title+' · '+p.credit;
    dialog.showModal();
  });
  const places=[...data.places].sort((a,b)=>a[0].localeCompare(b[0]));
  for(const [i,[name]] of places.entries()){
    el('place').add(new Option(name,'lake-'+i));
  }
  const custom=new Option('Current map extent','view');
  custom.disabled=true;custom.hidden=true;el('place').add(custom);
  el('match').innerHTML='<strong>'+b.matched+' / '+manual.length+'</strong> ledges matched';
  text('metrics',b.coverage+'% of manual samples are within 10 m of a detection. In the other direction, '+b.supported+
    '% of detected samples in the test area are near a manual line. The reference set is selective. An extra line may be a real exposure or a false alarm.');
  b.perLine.forEach((pct,i)=>{
    const btn=document.createElement('button');
    btn.type='button';btn.textContent=i+1;
    btn.title='Trace '+(i+1)+' · '+pct+'% covered';
    btn.setAttribute('aria-label',btn.title);
    btn.style.setProperty('--amount',pct+'%');
    if(pct<50)btn.className='miss';
    btn.onclick=()=>{
      if(marked===i){marked=-1;selected??=queue[0];map.fit(box)}
      else{
        marked=i;
        const line=manual[i];
        el('manual').checked=true;
        map.fit(bounds(line),265);
        const nearby=queue.map(row=>[row,Math.min(...line.map(p=>distance(p,row.line)))])
          .sort((a,b)=>a[1]-b[1])[0];
        selected=nearby?.[1]<=15?nearby[0]:undefined;
      }
      render();
    };
    el('marks').append(btn);
  });
  function refresh(){
    queue=data.rows.filter(r=>matches(r,scope,el('filter').value,records));
  }
  function changeArea(id,customBox){
    const pilot=id==='pilot';
    el('place').value=id;
    el('benchmark').hidden=!pilot;el('summary').hidden=pilot;
    for(const option of el('filter').options){
      if(['manual','extra'].includes(option.value))option.hidden=option.disabled=!pilot;
    }
    if(!pilot && ['manual','extra'].includes(el('filter').value))el('filter').value='all';
    if(pilot || id==='region'){
      scope=id;box=pilot?data.box:data.bounds;
      areaName=pilot?'Togllacocha':'Cajas massif';
    }else if(id==='view'){
      box=scope=customBox;areaName='Map extent';
    }else{
      const [name,x,z]=places[+id.split('-')[1]];
      scope=box=[x-1200,z-1200,x+1200,z+1200];areaName=name;
    }
    marked=-1;
    refresh();selected=queue[0];
    if(id!=='view')map.fit(box);
    render();
  }
  function render(){
    const pilot=scope==='pilot';
    const current=selected && records[selected.id];
    map.update(queue,selected,marked,records);
    [...el('marks').children].forEach((btn,i)=>btn.setAttribute('aria-pressed',i===marked));
    text('explain',marked<0?b.coverage+'% of manual samples within 10 m. Select a number to inspect a trace.':
      'Trace '+(marked+1)+' · '+b.perLine[marked]+'% within 10 m. '+(b.perLine[marked]>=50?'Matched.':'Below 50% match threshold.'));
    text('areaName',areaName);
    el('areaCount').innerHTML='<strong>'+number(queue.length)+'</strong> candidates in this queue';
    text('reviewed',number(queue.filter(r=>records[r.id]).length)+' reviewed');
    const index=queue.indexOf(selected);
    text('focus',selected?number(index+1)+' of '+number(queue.length)+' · Zoom':queue.length?'Select a detection':'No detections');
    el('focus').disabled=!selected;
    el('next').disabled=el('prev').disabled=!queue.length;
    el('inspector').hidden=!selected;
    if(selected){
      const r=selected;
      el('details').innerHTML=[['Priority',Math.round(r.priority??r.score)+' / 100'],['Length',r.length+' m'],['Slope',r.slope+'°']]
        .map(([name,v])=>'<div>'+name+'<b>'+v+'</b></div>').join('');
      text('support',number(r.elevation)+' m'+(pilot?' · '+r.near+'% near traces':' · '+r.id));
      const original=base[r.id];
      el('evidence').hidden=!original;
      text('reason',original?(batches[r.batch]||'Aerial review')+' · '+label[original.status]+' · '+original.note+
        (r.hold?' Held back. '+r.hold:''):'');
      el('gameLink').hidden=!r.placed||!local;
      if(r.placed&&local)el('gameLink').href='http://127.0.0.1:'+port+'/experiments/flight/?watch=outcrop&rock='+r.id;
      el('details').firstChild.title='Original score '+r.score+' / 100';
      el('note').value=notes.get(r.id)??(current===original?'':current?.note??'');
      toggleNote(!!el('note').value);
      for(const action of statuses)el(action).setAttribute('aria-pressed',current?.status===action);
    }
    el('undo').disabled=!history.length;
    const decisions=Object.values(records);
    const approved=decisions.filter(v=>v.status==='accepted').length;
    text('totals',number(decisions.length)+' of '+number(data.rows.length)+' reviewed across Cajas · '+number(approved)+' accepted');
    el('acceptedFile').disabled=!approved;
    el('save').disabled=!decisions.length;
    text('saved',!canWrite?'Session only':current&&current===base[selected.id]?'Aerial review · Original '+selected.score:current?label[current.status]+' · Saved here':history.length?'Saved in this browser':'Local review');
    url.searchParams.set('area',el('place').value);
    url.searchParams.set('filter',el('filter').value);
    if(selected)url.searchParams.set('id',selected.id);else url.searchParams.delete('id');
    if(el('place').value==='view')url.searchParams.set('box',box.map(Math.round).join(','));else url.searchParams.delete('box');
    window.history.replaceState(null,'',url);
  }
  function toggleNote(on){
    el('note').hidden=!on;
    text('noteButton',on?'Hide note':'Add note');
    el('noteButton').setAttribute('aria-expanded',on);
  }
  function step(offset){
    if(!queue.length)return;
    const i=queue.indexOf(selected);
    selected=queue[i<0?0:(i+offset+queue.length)%queue.length];
    marked=-1;map.fit(selected.box,290);render();
  }
  function apply(patch,advance){
    const old={};
    for(const [id,entry] of Object.entries(patch)){
      old[id]=records[id];
      records[id]=entry;
    }
    history.push({old,selected,filter:el('filter').value,place:el('place').value,box});
    if(history.length>150)history.shift();
    const next=advance && queue.length>1?queue[(queue.indexOf(selected)+1)%queue.length]:selected;
    store();refresh();
    selected=queue.includes(next)?next:queue[0];
    marked=-1;
    if(advance && selected)map.fit(selected.box,290);
    for(const id of Object.keys(patch))notes.delete(id);
    render();
  }
  for(const action of statuses)el(action).onclick=()=>{
    if(!selected)return;
    apply({[selected.id]:{...records[selected.id],status:action,note:el('note').value.trim()}},true);
  };
  el('note').oninput=()=>notes.set(selected.id,el('note').value);
  function editing(on){
    el('inspector').hidden=on;
    el('editor').hidden=!on;
    for(const item of document.querySelectorAll('.heading button, #place, #filter, #summary button, #marks button, .navigation button, #undo, #load, #fit, #clean, .layers input'))
      item.disabled=on;
    map.edit(on?draft:null);
    if(!on)draft=null;
  }
  el('edit').onclick=()=>{
    const prior=records[selected.id];
    draft=structuredClone(prior?.adjusted||selected.line);
    for(const field of ['width','rise'])el(field).value=prior?.[field]??'';
    if(el('clean').getAttribute('aria-pressed')==='true')el('clean').click();
    editing(true);
    map.fit(bounds(draft),140);
    text('saved','Adjust points by up to 50 m.');
  };
  el('cancel').onclick=()=>{editing(false);render()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && draft)el('cancel').click()});
  el('apply').onclick=()=>{
    const edit={status:'accepted',note:el('note').value.trim(),adjusted:draft};
    for(const field of ['width','rise']){
      if(!el(field).reportValidity())return;
      if(el(field).value)edit[field]=el(field).valueAsNumber;
    }
    if(!validEdit(selected,edit)){
      text('saved','Keep points distinct, within 50 m and inside the game.');return;
    }
    editing(false);apply({[selected.id]:edit},true);
  };
  el('noteButton').onclick=()=>{
    toggleNote(el('note').hidden);
    if(!el('note').hidden)el('note').focus();
  };
  el('undo').onclick=()=>{
    const previous=history.pop();
    if(!previous)return;
    for(const [id,entry] of Object.entries(previous.old)){
      if(entry)records[id]=entry;else delete records[id];
    }
    store();
    el('filter').value=previous.filter;
    changeArea(previous.place,previous.box);
    selected=previous.selected;
    if(selected)map.fit(selected.box,290);
    render();text('saved','Undone');
  };
  el('prev').onclick=()=>step(-1);
  el('next').onclick=()=>step(1);
  el('focus').onclick=()=>map.fit(selected.box,290);
  el('fit').onclick=()=>{marked=-1;selected??=queue[0];map.fit(box);render()};
  el('view').onclick=()=>changeArea('view',map.extent());
  el('region').onclick=()=>changeArea('region');
  el('place').onchange=()=>changeArea(el('place').value);
  el('filter').onchange=()=>{
    refresh();
    if(!queue.includes(selected))selected=queue[0];
    if(selected&&focused.includes(el('filter').value))map.fit(selected.box,290);
    marked=-1;render();
  };
  function download(onlyAccepted){
    const file=collection(data,records,onlyAccepted);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/geo+json'}));
    a.download='cajas-'+(onlyAccepted?'accepted':'review')+'-'+data.version+'.geojson';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }
  el('acceptedFile').onclick=()=>download(true);
  el('save').onclick=()=>download(false);
  el('load').onclick=()=>el('file').click();
  el('file').onchange=async()=>{
    const file=el('file').files[0];
    if(!file)return;
    try{
      const edits=restore(JSON.parse(await file.text()),data);
      const count=Object.keys(edits).length;
      if(!count)throw Error('This file has no decisions.');
      apply(edits,false);
      message('Imported '+number(count)+' decisions. Undo reverses this import.');
    }catch(error){message(error.message)}
    finally{el('file').value=''}
  };
  const initial=url.searchParams;
  const area=initial.get('area'),id=initial.get('id'),filter=initial.get('filter');
  const rect=initial.get('box')?.split(',').map(Number);
  const valid=area==='view'?rect?.length===4 && rect.every(Number.isFinite) && rect[0]<rect[2] && rect[1]<rect[3] && intersects(rect,data.bounds) && rect.every(n=>Math.abs(n)<100000):
    [...el('place').options].some(o=>o.value===area);
  if([...el('filter').options].some(o=>o.value===filter))el('filter').value=filter;
  changeArea(valid?area:'pilot',rect);
  if(queue.includes(byId.get(id)))selected=byId.get(id);
  if(selected && (selected.id===id||focused.includes(filter))){map.fit(selected.box,290);render()}
}
try{
  const [data,reference,assessment]=await Promise.all([load('review.json'),load('../togllacocha/survey.json'),load('assessment.json').catch(()=>null)]);
  start(data,reference.outcrops,assessment);
}catch(error){
  console.error(error);
  el('workspace').hidden=true;el('loading').hidden=false;
  el('place').closest('.area').remove();el('region').remove();
  text('loading','This review needs survey data that is not published online. ');
  const method=document.createElement('a');
  method.href='README.md';method.textContent='Method and sources';
  el('loading').append(method,' explains how to build it locally.');
}
