// The field journal is the authority for names and IDs. A variant, foliage
// layer or extra teaching model must never increment the game's checklist.
export const flight='/experiments/flight/';
// Use the exact same journal, form list and mode choices when validating
// the assessment book with Node or rendering a plate in the browser.
const local=import.meta.url.startsWith('file:');
const baseURL=local?new URL('../../../cajas-expedition/experiments/flight/',import.meta.url):new URL(flight,import.meta.url);
const moduleAt=name=>import(new URL('js/'+name+'.js',baseURL));
const [{opticalIds,inspectionURL},{opticalMontaneIds},{floweringSpike},{birdStops:illincochaBirds},{valleyStop},{visitLink},{species},{SPECIES},
  {valleyFlora},{valleyAnimals},{lakeIds,lakeNotes}]=await Promise.all([
  'optical-plants','optical-montane','optical-puya','illincocha/site','llaviucu/records','llaviucu/site','nature-guide',
  'birds','llaviucu/flora-list','llaviucu/fauna-list','llaviucu/lake-guide'
].map(moduleAt));
export const host='http://127.0.0.1:8788/';
export const groups=['Birds','Mammals','Trees','Plants','Small life','Studies'];
export const flags=['mountain-toucan','sword-billed-hummingbird','plant:polylepis-3d','plant:myrcianthes','plant:ocotea',
 'plant:passiflora','culpeo','mountain-coati','zurucucho-frog','red-bumblebee','plant:chuquiraga-shrub','plant:puya-clava-herculis'];
export const journalSize=species.size;
const url=id=>'/examples/plants/'+id+'/reference.webp';
const flora=new Map(valleyFlora.map(p=>[p.id,p]));
const mammals=new Set(['culpeo','mountain-coati','mountain-paca','brocket','deer','bear','llama','rabbit','horse']);
const fauna=new Set(valleyAnimals.map(v=>v.id));
const formsURL=new URL('data/flora/forms.json',baseURL);
const legacy=local?JSON.parse(await (await import('node:fs/promises')).readFile(formsURL,'utf8')):await (await fetch(formsURL)).json();
const herbarium=new Set(['berberis-shrub','brachyotum-bells','gentianella-cerastioides','pedicularis-incurva',
 'pinguicula-rosettes','puya-clava-herculis','valeriana-microphylla']);
const stops={
  'mountain-toucan':'fruit','sword-billed-hummingbird':'nectar','masked-trogon':'shade',
  'turquoise-jay':'flock','andean-guan':'litter','red-bumblebee':'meadow',
  'tailless-bat':'bat','mountain-paca':'paca',brocket:'log',priscula:'web',
  'mountain-coati':'coati',culpeo:'pasture','zurucucho-frog':'stream',
  'plant:passiflora':'nectar.passiflora','plant:myrcianthes':'epiphyte','plant:piper':'stream',
  'plant:orchid':'epiphyte.orchid','plant:bromeliad':'epiphyte.bromeliad','plant:moss':'epiphyte.moss',
  'plant:lichen':'epiphyte.lichen','plant:ocotea':'shade','plant:miconia':'fruit','plant:baccharis':'meadow',
  'plant:chuquiraga-shrub':'flowers','plant:quishuar':'leaves','plant:polylepis-3d':'polylepis',
  'plant:gynoxys-corymbs':'leaves','plant:myriophyllum-quitense':'shallows','plant:ranunculus-limoselloides':'shallows',
  'study:fallen-log':'log',
};
const study=(key,name,notes)=>({id:'study:'+key,name,group:'studies',notes});
const extra=[
 study('fallen-log','Nurse log','Dead wood and young shoots on the woodland floor.'),
 study('butterfly','Butterfly patterns','Four game colour patterns for the hand encounter. These do not represent named species.'),
 study('tussock','Páramo tussock','Compare bending leaves, dry outer blades and seed heads in the meadow renderer.'),
 study('puya','Woolly Puya','The two complete Estrellascocha flowering spikes retain their feeding sites.'),
 study('tucshi','Tucshi grove','A tall Gynoxys from the south grove at Illincocha.'),
];
function journey(s){
  const id=s.id,site=stops[id];
  const visit=query=>flight+'?watch='+query;
  if(site==='polylepis')return flight+'?practice=polylepis&walkView=first';
  const southern=illincochaBirds[id]??s.illincocha??(id==='study:tucshi'?'leaves':null);
  if(southern)return visit('illincocha&site='+southern);
  if(id==='study:puya')return visit('puya');
  if(id==='plant:puya-clava-herculis')return visit('puya-field');
  if(id==='study:tussock')return visit('taitachugo-meadow&walkView=first');
  if(id==='study:butterfly')return visit('toreadora-stones');
  if(id==='bear')return visit('bear-puya');
  if(id==='rabbit'||id==='deer')return visit('habitats&site=meadow');
  if(id==='teal')return visit('teals');
  if(id==='red-dragonfly')return visit('dragonfly');
  if(id==='hyalella-cajasi')return visit('illincocha&site=shallows');
  if(id==='brown-trout')return visit('fishing');
  const valley=valleyStop(id)??s.llaviucu;
  if(valley)return flight+visitLink(valley,id);
  if(site)return fieldUrl(site);
  if(s.stop)return flight+'botanical/index.html?plant='+encodeURIComponent(s.stop);
  if(s.habitat==='High wetland')return visit('cushions');
  if(s.group==='plants'&&s.habitat==='Montane forest')return visit(id==='plant:barnadesia'?'montane-edge':'montane');
  // An individual notebook page carries the game's own Watch / Follow
  // action and route resolver for these less predictable species.
  return flight+'?notebook='+encodeURIComponent(id);
}
export function fieldUrl(site){
  return flight+'?'+(site==='polylepis'?'practice=polylepis&walkView=first':
    'watch='+(['leaves','flowers','bark','mist','thicket','shallows','turf','dusk'].includes(site)?'illincocha':'llaviucu-valley')+
    '&site='+site.split('.')[0]+(site.includes('.')?'&view=plant%3A'+site.split('.')[1]:''));
}
function label(s,key){
  if(s.number)return 'Birds';
  if(mammals.has(key))return 'Mammals';
  if(s.group==='studies')return 'Studies';
  if(s.group==='plants'&&!s.id.startsWith('plant:potamogeton')){
    if(['polylepis-3d','quishuar'].includes(key)||flora.get(key)?.kind==='tree')return 'Trees';
    return 'Plants';
  }
  return 'Small life';
}
const builtins={'study:fallen-log':'stand','study:tussock':'grass','study:tucshi':'grove','study:puya':'spike','study:butterfly':'butterfly',
 'plant:polylepis-3d':'paper','plant:chuquiraga-shrub':'flower','plant:quishuar':'grove',
 'plant:fuchsia-vulcanica':'nectar','plant:ribes-lehmannii':'nectar','plant:miconia-salicifolia':'thicket','plant:hesperomeles-obtusifolia':'thicket',
 'plant:myriophyllum-quitense':'shallows','plant:ranunculus-limoselloides':'shallows',
 'red-dragonfly':'skimmer','brown-trout':'fish','hyalella-cajasi':'amphipod'};
const formNames={stand:'Llaviucu',paper:'Stage 34',flower:'Flower lookout',grove:'Illincocha',bake:'Field bake',
 spike:'Woolly spike',bird:'Avifauna',valley:'Valley fauna',original:'Wildlife',lake:'Underwater',nectar:'Nectar plant',
 thicket:'Perch shrub',shallows:'Shallows',grass:'Close grass',butterfly:'Hand encounter',skimmer:'Reed patrol · 3D',dragon:'Hunting plate',
 amphipod:'Water lens',fish:'Catch portrait'};
export const modelName=kind=>formNames[kind];
const base='https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/';
const guide={Birds:['ETAPA · birds',base+'GUIA_AVES_2012_FINAL-edited.pdf?ver=2018-11-07-074822-173'],
  Mammals:['ETAPA · mammals',base+'GUIA_MAMIFEROS_2012_FINAL-edited.pdf?ver=2018-11-07-074817-740'],
  Plants:['ETAPA · plants',base+'GUIA_PLANTAS_2012_FINAL-edited.pdf?ver=2018-11-07-074825-823']};
const refPhoto=id=>id==='polylepis-3d'?Array.from({length:6},(_,i)=>'/experiments/polylepis/references/field-0'+(i+1)+'.webp'):
  id==='puya'?[url('puya-clava-herculis')]:herbarium.has(id)?[url(id)]:[];
export const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const entries=[...species.values(),...extra].map(s=>{
  const {id}=s,key=id.split(':').at(-1);
  const group=label(s,key);
  const baked=legacy.forms.filter(o=>o.id===key);
  const kinds=[];
  if(builtins[id])kinds.push(builtins[id]);
  if(id==='red-dragonfly')kinds.push('dragon');
  if(s.number)kinds.push('bird');
  if(fauna.has(id))kinds.push('valley');
  else if(group==='Mammals')kinds.push('original');
  if(flora.has(key)&&id!=='study:fallen-log')kinds.push('stand');
  if(lakeIds.includes(id))kinds.push('lake');
  if(key==='puya-clava-herculis')kinds.push('spike');
  if(key==='gynoxys-corymbs')kinds.push('grove');
  if(key==='viburnum-triphyllum')kinds.push('thicket');
  if(baked.length)kinds.push('bake');
  if(['brachyotum-bells','oreocallis-racemes'].includes(key))kinds.push('nectar');
  const bird=SPECIES[id];
  const family=group==='Studies'?({butterfly:'small','fallen-log':'trees',puya:'puya',tucshi:'trees',tussock:'sward'})[key]:
    key==='polylepis-3d'?'paperwood':key==='puya-clava-herculis'?'puya':group==='Small life'?'small':group.toLowerCase();
  const seed=({paper:28,spike:2611,grove:key==='quishuar'?57:15,flower:51,stand:155,original:{llama:2,deer:7,bear:7,horse:39,rabbit:56}[key]})[kinds[0]]??155;
  const source=key==='polylepis-3d'?['Genus monograph','https://pmc.ncbi.nlm.nih.gov/articles/PMC9849045/']:
    (typeof s.source==='string'&&s.url?[s.source,s.url]:s.source)??lakeNotes[id]?.source??guide[group==='Trees'?'Plants':group];
  const original=key==='polylepis-3d'?'lab/polylepis.html?stage=34&habit=reclining&seed=28&age=.83&exposure=.55':
    key.startsWith('gynoxys')||key==='tucshi'?'experiments/gynoxys/':key.startsWith('puya')?'experiments/puya/':null;
  return {...s,key,group,baked,kinds,family,seed,source,original:original&&host+original,photos:refPhoto(key),
    bird,field:stops[id],journey:journey(s),query:plain([s.name,s.id,s.local,s.latin,s.habitat,s.title,s.number].join(' '))};
});
export const byId=new Map(entries.map(e=>[e.id,e]));
export function variations(e,kind){
  switch(kind){
    case 'paper':return ['Zigzag','Leaning','Reclining'];
    case 'spike':return ['2611','7319'];
    case 'bird':return Array.from({length:e.bird?.variants?.length??1},(_,i)=>
      e.id==='sword-billed-hummingbird'?['Male','Female'][i]:'Form '+(i+1));
    case 'bake':return e.baked.map((o,i)=>{const seed=fixedSeeds(e,kind)?.[i];return seed?'Seed '+seed:'Form '+(o.variant+1);});
    case 'butterfly':return ['Amber','Lagoon blue','Vermilion','Pearl'];
    case 'original':return e.id==='deer'?['Doe','Buck','Fawn']:[];
    case 'grass':return ['Tussock','Fringe','Meadow','Rush','Woodland fern'];
    default:return [];
  }
}
export function motions(e,kind){
  if(kind==='valley')return e.behaviors??[];
  if(kind==='original')return ['Idle','Walk',...(e.id==='llama'?[]:['Run']),'Graze',
    ...(['deer','rabbit'].includes(e.id)?['Alert']:e.id==='bear'?['Dig','Sniff']:[]),
    ...(e.id==='llama'?[]:['Rest'])];
  if(kind==='bird'){
    if(e.id==='condor')return ['Perched','Glide'];
    if(['andean-guan','turquoise-jay'].includes(e.id))return ['Perched','Flight'];
    const s=e.bird??{};
    if(s.barkReach)return ['Cling','Probe bark','Climb','Flight','Fold wings'];
    if(s.swimmer)return ['Swimming','Flight','Dive','Preen'];
    if(s.blurWings)return ['Perched','Hover','Probe','Flight'];
    return ['At rest','Flight','Fold wings','Step','Preen'];
  }
  if(kind==='butterfly')return ['Flight','Feeding'];
  if(kind==='dragon'||kind==='skimmer')return ['Perched','Flying'];
  if(kind==='amphipod')return ['Crawling','Swimming'];
  if(kind==='lake'||kind==='fish')return ['Motion'];
  return [];
}
export const usesSeed=(k,e)=>k==='bird'?!['condor','andean-guan','turquoise-jay'].includes(e.id):
  ['valley','stand','flower','nectar','thicket','grove','paper','original','shallows'].includes(k);
export const usesDetail=(k,e)=>['stand','flower','grove','paper','shallows','grass','spike','nectar','thicket'].includes(k)||(k==='original'&&e.id!=='llama')||(k==='bake'&&opticalIds.includes(e.key));
export const isPlate=k=>['lake','fish','dragon','amphipod'].includes(k);


// Baked plants have two authored states. Offer the same comparison as a
// regenerated tree, without suggesting that an arbitrary seed can be grown.
export function fixedSeeds(e,k){
  if(k==='spike')return [2611,7319];
  if(k==='bake'&&opticalMontaneIds.includes(e.key))return [1738,2469];
  if(k==='bake'&&e.baked.length===2&&e.baked.every(f=>Number.isFinite(f.seed)))
    return e.baked.map(f=>f.seed);
}
export function inspectionFile(e,kind,index){
  const url=kind==='spike'?floweringSpike(fixedSeeds(e,kind)[index]):inspectionURL(e.key,index);
  return url&&new URL(url).pathname.split('/').at(-1);
}
export function edition(e,o,second=false){
  const set=fixedSeeds(e,o.kind);
  const variant=second&&set?1-o.variant:o.variant;
  const seed=set?.[variant]??(second?o.other:o.seed);
  return {...o,variant,seed};
}
export function visitFor(e,k){
  if(k==='bake'&&e.stop)return flight+'botanical/index.html?plant='+encodeURIComponent(e.stop);
  return e.journey;
}

