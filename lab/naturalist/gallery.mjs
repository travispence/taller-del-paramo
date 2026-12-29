import {albums,additional,films} from './studies.mjs';
import {byId,fieldUrl} from './catalogue.mjs';

const titles={paperwood:'Polylepis',plants:'Plants & flowers',trees:'Woodlands',mammals:'Mammals',birds:'Birds',small:'Small life',sward:'Ground cover',puya:'Puya', 'trees/optical':'Woodland close-ups'};
const hero={paperwood:'plant:polylepis-3d',trees:'plant:myrcianthes',plants:'plant:passiflora',birds:'mountain-toucan',mammals:'culpeo',small:'zurucucho-frog',sward:'study:tussock',puya:'study:puya','trees/optical':'plant:polylepis-3d'};
for(const [k,{title,id}] of Object.entries(albums)){titles[k]=title;hero[k]=id;}
for(const [k,[title,id]] of Object.entries(additional)){titles[k]=title;hero[k]=id;}
const title=s=>s[0].toUpperCase()+s.slice(1).replaceAll('-',' ');
const label=s=>({butterwort:'Butterwort habitat',sage:'Ferns behind Salvia',crozier:'Tree fern scars',
  condorAir:'Condor in flight',customAir:'Jay and guan in flight',watch:'Metaltail feeding',spike:'Woolly head',
  flagship:'Mountain-toucan and swordbill',face:'Face studies',air:'Flight',lod:'Distance',grip:'Toe grip',
  piper:'Piper',carpet:'Mosses and lichens',old:'Montane trees',df:'Reed patrol',frog:'Zurucucho frog',
  bark:'Bark and weathering',trunk:'Peeling and moss',shoot:'Terminal shoots',crown:'Leaf clusters',
  'stream-24x':'Stream · 24×',amph:'Amphipod',optical:'Ruta 1 · lens',wing:'Wing structure',perch:'Perching',
  'field-bromeliad':'Bromeliad · 24×','field-orchid':'Orchid · 24×','field-passiflora':'Passiflora · 24×'})[s]??title(s);
const species={'Orchid on arrayán':'plant:orchid','A visitor at the flower':'sword-billed-hummingbird','Toucan at the fruit':'mountain-toucan',
  'Wood and fruit':'plant:hesperomeles-obtusifolia','coati-bite':'mountain-coati','paca-bite':'mountain-paca','log-bite':'brocket','pasture-bite':'culpeo',
  'buttercup-24x':'plant:ranunculus-limoselloides','buttercup-12x':'plant:ranunculus-limoselloides','buttercup-6x':'plant:ranunculus-limoselloides',
  'ranunculus-limoselloides':'plant:ranunculus-limoselloides',mane:'horse',muzzle:'deer',passiflora:'plant:passiflora',orchid:'plant:orchid',bromeliad:'plant:bromeliad',chuquiraga:'plant:chuquiraga-shrub',
  piper:'plant:piper',carpet:'plant:moss',bee:'red-bumblebee',butterfly:'study:butterfly',amph:'hyalella-cajasi',spider:'priscula',
  bat:'tailless-bat',dragon:'red-dragonfly',hover:'sword-billed-hummingbird',feed:'mountain-coati',
  'coati-24x':'mountain-coati',logs:'study:fallen-log'};
const numbers=x=>x.toLocaleString('en-US');
export async function gallery(which,params,{$,all,active,select}){
  const field=which==='field';
  $('browse').hidden=true;
  $('fieldControls').hidden=!field;$('historyControls').hidden=field;
  const first=byId.get(params.get('id'));
  const data=await (await fetch(field?'proof/index.json':'plates.json')).json();
  let key=field&&first?.field&&data[first.field]?first.field:!field&&data[first?.family]?first.family:Object.keys(data)[0];
  if(Object.hasOwn(data,params.get(field?'site':'family')))key=params.get(field?'site':'family');
  let zoom=params.get('lens')??'12x',sequence=params.get('set');
  let slide=params.get('view')==='wipe';
  if(!key){
    $('title').textContent='Preparing field comparisons';
    $('journey').href=first?.journey??fieldUrl('fruit');
    $('gallery').hidden=true;return;
  }
  const nav=(id,more,plant,variant)=>{
    const specimen='?'+new URLSearchParams(variant?{id,variant}:{id});
    const uri=new URLSearchParams({page:which,id,...more});if(slide)uri.set('view','wipe');
    history.replaceState(null,'','?'+uri);
    for(const a of all('nav a')){
      const section=a.dataset.page;
      a.href=section==='bench'?specimen:'?'+new URLSearchParams({page:section,id});
    }
    $('toBench').href=specimen;
    const journey=field?data[key].journey:plant?'/experiments/flight/?notebook='+plant:byId.get(id)?.journey;
    $('journey').href=journey??'/experiments/flight/';
    $('journey').textContent=plant?'Visit flowers ↗':journey?.includes('?notebook=')?'Open field guide ↗':'Visit habitat ↗';
  };
  function show(a,b,text,film){
    const video=$('recording').querySelector('video');
    $('gallery').classList.toggle('films',!!film);
    $('sequence').hidden=!!film;
    $('previous').setAttribute('aria-label',field?'Previous stop':film?'Previous film':'Previous study');
    $('next').setAttribute('aria-label',field?'Next stop':film?'Next film':'Next study');
    $('recording').hidden=!film;
    if(film){
      const src=film.clip+'.mp4';
      if(video.getAttribute('src')!==src){
        video.poster=film.still+'.webp';
        video.src=src;
      }
      video.setAttribute('aria-label',film.name+' at '+film.lens+' · silent game capture');
      $('recording').querySelector('a').href=src;
      $('recording').querySelector('span').textContent=film.group+' · '+film.lens+' · '+
        (film.group==='Flower visits'?'Guided camera · slowed game time':film.group==='Toreadora'?'Resident behaviour · game time':'Scripted actions · game time');
    }else if(video.hasAttribute('src')){
      video.pause();
      video.removeAttribute('src');video.removeAttribute('poster');
      video.load();
    }
    document.title=$('title').textContent+' · Taller del Páramo';
    $('caption').textContent=text;
    const single=!field&&!!albums[key];
    const wipe=slide&&!single;
    $('wipeToggle').hidden=single;
    $('earlier').hidden=single;
    $('historyControls').querySelector('span').hidden=single;
    $('later').setAttribute('aria-label',film?'Film':single?'Plate':'Later iteration');
    $('plates').classList.toggle('single',single);
    $('wipe').hidden=!wipe;$('plates').hidden=wipe||!!film;
    $('wipeToggle').textContent=slide?'Side by side':'Slide to compare';
    [a,b].forEach(([cap,path],i)=>{
      const f=all('#plates figure')[i];
      f.hidden=single&&!i;
      const alt=$('title').textContent+' · '+cap;
      f.querySelector('figcaption').textContent=cap;
      f.querySelector('a').href=path;
      const pic=f.querySelector('img');
      if(film||wipe||f.hidden)pic.removeAttribute('src');else pic.src=path;
      pic.alt=alt;
      const w=all('#wipe img')[i];
      if(wipe)w.src=path;else w.removeAttribute('src');
      w.alt=alt;all('#wipe span')[i].textContent=cap.split(' · ')[0];
    });
  }
  function thumb(path,name,click,selected){
    const b=document.createElement('button'),img=document.createElement('img'),span=document.createElement('span');
    img.loading='lazy';img.alt='';img.src=path;span.textContent=name;
    b.append(img,span);b.onclick=click;b.setAttribute('aria-pressed',String(selected));
    return b;
  }
  function change(next){
    key=next;
    if(field)$('stop').value=key;
    else{
      $('family').value=key;
      const sets=Object.keys(data[key]);
      select($('sequence'),sets.map(s=>[s,label(s)]),sets.includes(sequence)?sequence:sets[0]);
      sequence=undefined;
      loadSequence();return;
    }
    render();
  }
  function loadSequence(){
    const options=data[key][$('sequence').value].map(([name],i)=>[i,name]);
    select($('earlier'),options,0);select($('later'),options,albums[key]?0:options.length-1);
    render();
  }
  function render(){
    if(field){
      const d=data[key];
      if(!d.zooms[zoom])zoom=Object.keys(d.zooms).at(-1);
      const pair=d.zooms[zoom];
      $('title').textContent=d.name;
      $('subtitle').textContent=d.place+' · Cajas Expedition · '+(d.cloud?'Overcast':'Daylight set by the stop');
      $('optics').querySelector('[data-value="walk"]').textContent=d.target?'Finder':'Walk';
      for(const el of all('#optics button'))el.disabled=!d.zooms[el.dataset.value];
      active('optics',zoom);
      const pane=([path,count,draws],i)=>[(i?'Current':'Before')+' · '+numbers(count)+' triangles · '+draws+' draws','proof/'+path];
      show(pane(pair[0],0),pane(pair[1],1),d.note);
      nav(d.id,{site:key,lens:zoom});
      $('contact').replaceChildren(...Object.entries(data).map(([id,d])=>thumb('proof/'+(d.zooms[d.best]??Object.values(d.zooms)[0])[1][0],
        d.name,()=>{zoom=d.best;change(id);},id===key)));
    }else{
      const name=$('sequence').value,items=data[key][name];
      const a=+$('earlier').value,b=+$('later').value;
      const film=key==='motion'?films.find(f=>f.still+'.webp'===items[b][1]):null;
      $('title').textContent=film?.name??label(name);
      $('subtitle').textContent=film?'Film '+(b+1)+' of '+items.length+' · Cajas Expedition · Silent':titles[key]+' · '+items.length+' retained plates';
      show(items[a],items[b],film?.note??(albums[key]?'Select a study below. Open the image for a full-size view.':'Compare the numbered studies. Select a plate to open it at full size. Some trials change the angle or framing.'),film);
      const doc=document.createElement('a');doc.href=film?.study??key+'/README.md';doc.target='_blank';doc.rel='noopener';doc.textContent='Read the study ↗';
      $('caption').append(' ',doc);
      const ground={butterwort:'plant:pinguicula-rosettes',eryngium:'plant:eryngium-humile',crozier:'plant:forest-fern',sage:'plant:salvia'};
      const id=name==='Brachyotum'?'plant:brachyotum-bells':name==='The growing shoot'?'plant:ribes-lehmannii':
        ['A hovering wing','Flower visits','Face detail'].includes(name)?'sword-billed-hummingbird':
        ['Two trainbearers','From approach to departure'].includes(name)?'black-tailed-trainbearer':
        key==='sward'?ground[name]??(byId.has(name)?name:hero[key]):
        key==='puya'&&['habit','head','leaf'].includes(name)?'plant:puya-clava-herculis':
        species[name.replace('field-','')]??(name.startsWith('earlier mammals')?'llama':hero[key]);
      nav(film?.id??id,{family:key,set:name,a,b},film?.plant,film?.variant);
      $('contact').replaceChildren(...items.map(([cap,path],i)=>thumb(path,cap,()=>{
        $('later').value=i;render();
        if(film){
          const v=$('recording').querySelector('video');
          v.focus({preventScroll:true});
          if(v.getBoundingClientRect().top<0||v.getBoundingClientRect().bottom>innerHeight)
            $('titlebar').scrollIntoView({block:'start'});
        }
      },b===i)));
    }
  }
  function advance(n){
    const s=field?$('stop'):key==='motion'?$('later'):$('sequence');
    s.selectedIndex=(s.selectedIndex+n+s.options.length)%s.options.length;s.onchange();
  }
  $('previous').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);
  $('split').oninput=()=>$('wipe').style.setProperty('--cut',$('split').value+'%');
  $('wipeToggle').onclick=()=>{slide=!slide;render();};
  if(field){
    select($('stop'),Object.entries(data).map(([id,d])=>[id,d.name]),key);
    $('stop').onchange=()=>{zoom=data[$('stop').value].best;change($('stop').value);};
    $('optics').onclick=e=>{if(e.target.dataset.value){zoom=e.target.dataset.value;render();}};
  }else{
    select($('family'),Object.keys(data).map(k=>[k,titles[k]]),key);
    $('family').onchange=()=>change($('family').value);
    $('sequence').onchange=loadSequence;
    $('earlier').onchange=$('later').onchange=render;
  }
  change(key);
  $('previous').disabled=$('next').disabled=false;
  if(!field&&(params.has('a')||params.has('b'))){
    for(const [node,param] of [['earlier','a'],['later','b']]){
      const i=Number(params.get(param));
      if(params.has(param)&&Number.isInteger(i)&&i>=0&&i<$(node).options.length)$(node).value=i;
    }
    render();
  }
}
