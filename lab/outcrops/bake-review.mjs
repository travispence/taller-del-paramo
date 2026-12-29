// Only --game publishes a verified list to the sibling checkout.
// --trial stages the entire eligible set in Taller's ignored output directory.
import {readFileSync,writeFileSync} from 'node:fs';
import {collection,priority,distance} from './model.mjs';

const out=new URL('../../output/outcrops/',import.meta.url);
const read=url=>JSON.parse(readFileSync(url));
const data=read(new URL('review.json',out));
const pass=read(new URL('aerial-review.json',import.meta.url));
const second=read(new URL('second-review.json',import.meta.url));
const game=read(new URL('game-pass.json',import.meta.url));
const ranking=read(new URL('ranking.json',out));
const support=read(new URL('ledge-support.json',out));
if([pass,second,ranking,game,support].some(file=>file.version!==data.version) ||
   ranking.scores.length!==data.rows.length || !ranking.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=100))
  throw Error('Scan, ranking, placements and reviews must be the same revision.');
const placed=new Set(game.placed);
const records={},batches={},holds={},ledges=new Map();
const sizes={A:[17,9],B:[12,6],C:[14,7]};
const byId=new Map();
for(const [i,r] of data.rows.entries()){
  r.priority=priority(r.score,ranking.scores[i]);
  byId.set(r.id,r);
  if(Boolean(pass.decisions[r.id])!==(r.score>=90))throw Error('Original shortlist changed '+r.id);
}
const ranked=[...data.rows].sort((a,b)=>b.priority-a.priority);
const initial=new Set(game.first??game.placed);
const accepted=r=>pass.reasons[pass.decisions[r.id]]?.[0]==='accepted';
function checkBatch(batch,expected){
  const ids=Object.keys(batch);
  if(ids.length!==expected.length || expected.some(r=>!Object.hasOwn(batch,r.id)))
    throw Error('Check review membership for this ranking');
}
checkBatch(second.recheck,ranked.filter(r=>accepted(r)&&!initial.has(r.id)));
checkBatch(second.fresh,ranked.filter(r=>!pass.decisions[r.id]).slice(0,112));

// Freeze the original calibration metric. Later interpretations are never
// used to score the model which selected this batch.
const prior=data.rows.filter(r=>pass.decisions[r.id]);
const count=rows=>rows.slice(0,50).filter(accepted).length;
const before=count(prior),after=count(ranked.filter(r=>pass.decisions[r.id]));

function holdReason(row){
  if(row.near!=null)return 'Within the hand-built Togllacocha study.';
  if(row.trail)return 'Near a mapped trail.';
  if(row.length>240)return 'Over 240 m. Needs separate sections.';
  const {line}=row;
  const dx=line.at(-1)[0]-line[0][0],dz=line.at(-1)[1]-line[0][1];
  if(line.slice(1).some(([x,z],n)=>{
    const u=x-line[n][0],v=z-line[n][1];
    return u*dx+v*dz<.35*Math.hypot(dx,dz)*Math.hypot(u,v);
  }))return 'Too curved for one ledge.';
  for(const id of ledges.keys()){
    const other=byId.get(id).line;
    if(line.some(p=>distance(p,other)<10)||other.some(p=>distance(p,line)<10))
      return 'Overlaps another trace ('+id+').';
  }
}
// Keep original placements first for deterministic geometry and exclusions.
for(const id of new Set([...initial,...ranked.map(r=>r.id)])){
  const row=byId.get(id);
  const code=second.recheck[id]??second.fresh[id]??pass.decisions[id];
  if(!code)continue;
  const [status,note]=pass.reasons[code];
  const batch=second.recheck[id]?'recheck':second.fresh[id]?'fresh':'original';
  batches[id]=row.batch=batch;
  row.placed=placed.has(id);
  records[id]={status,note};
  if(status!=='accepted')continue;
  const why=holdReason(row);
  if(why){holds[id]=why;continue}
  // Model smaller exposures on short traces. Preserve the initial geometry.
  const scale=initial.has(id)?1:Math.min(1,Math.max(.62,row.length/90));
  const [width,rise]=sizes[code].map(n=>Math.round(n*scale));
  const ledge=[id,width,rise,row.line.flat()];
  if(!initial.has(id)){
    const weights=support.profiles[id];
    if(!Array.isArray(weights)||Math.abs((weights.length-1)*3-row.length)>4||
       !weights.every(n=>Number.isInteger(n)&&n>=0&&n<=9))throw Error('Check profile '+id);
    ledge.push(weights);
  }
  ledges.set(id,ledge);
}
const source=lines=>'// Taller aerial review '+data.version+' · GAD Cuenca 2010 CC BY-NC 2.0. See DATA-SOURCES.md.\n'+
  '// [review ID, modeled width, modeled rise, x/z trace in game metres, optional shadow support 0–9]\n'+
  'export const reviewedLedges=[\n'+lines.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n];\n';
if(process.argv.includes('--trial')){
  writeFileSync(new URL('trial-ledges.js',out),source([...ledges.values()]));
  console.log('Trial',ledges.size,holds);
}else{
  const verified=[...ledges.values()].filter(([id])=>placed.has(id));
  if(placed.size!==game.placed.length || JSON.stringify(verified.map(([id])=>id))!==JSON.stringify(game.placed) ||
     [...initial].some(id=>!placed.has(id)))throw Error('Recheck placements against this shortlist');
  for(const id of ledges.keys())if(!placed.has(id))holds[id]=game.held?.[id]??'Awaiting a terrain check.';
  for(const [id,why] of Object.entries(holds))byId.get(id).hold=why;
  writeFileSync(new URL('aerial-review.geojson',out),JSON.stringify(collection(data,records))+'\n');
  writeFileSync(new URL('assessment.json',out),JSON.stringify({version:data.version,records,batches,holds,
    scores:ranking.scores,placed:game.placed,shortlist:[...ledges.keys()],before,after})+'\n');
  if(process.argv.includes('--game')){
    const dest=new URL('../../../cajas-expedition/experiments/flight/js/terrain/reviewed-ledges.js',import.meta.url);
    writeFileSync(dest,source(verified));
  }
  console.log({before,after,shortlist:ledges.size,placed:verified.length});
}
