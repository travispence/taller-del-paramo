// Prepare the review queue separately so changes to quality checks don't
// require reading the entire aerial mosaic again.
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {bounds,centre,distance} from './model.mjs';

export function reason(r){
  if(r.line.some(([x,z])=>x<-10000||x>13200||Math.abs(z)>9940))return 'bounds';
  const first=r.line[0],last=r.line.at(-1);
  if(r.length>350)return 'length';
  if(r.length>1.4*Math.hypot(last[0]-first[0],last[1]-first[1]))return 'detour';
  if(r.line.some(([x,z],i)=>i && Math.hypot(x-r.line[i-1][0],z-r.line[i-1][1])>32))return 'gap';
  return null;
}

function sample(line){
  const pts=[];
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1],dx=line[i][0]-x,dz=line[i][1]-z;
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/2));
    for(let j=0;j<count;j++)pts.push([x+dx*j/count,z+dz*j/count]);
  }
  return [...pts,line.at(-1)];
}
function nearby(line,candidates){
  return line.filter(pt=>candidates.some(c=>distance(pt,c)<=10)).length;
}
export function benchmark(rows,manual,[w,n,e,s]){
  const refs=manual.map(sample);
  const tested=[];
  let supported=0,testCount=0;
  for(const r of rows){
    delete r.near;
    const [a,b,c,d]=bounds(r.line);
    if(a>e||c<w||b>s||d<n)continue;
    const pts=sample(r.line).filter(([x,z])=>x>=w&&z>=n&&x<=e&&z<=s);
    if(!pts.length)continue;
    const hits=nearby(pts,manual);
    supported+=hits;testCount+=pts.length;
    r.near=Math.round(100*hits/pts.length);
    tested.push(r.line);
  }
  let matched=0,hits=0,total=0;
  const percent=(a,b)=>b?Math.round(1000*a/b)/10:0;
  const perLine=refs.map(pts=>{
    const n=nearby(pts,tested);
    if(n>=pts.length/2)matched++;
    hits+=n;total+=pts.length;
    return percent(n,pts.length);
  });
  return {matched,count:tested.length,perLine,coverage:percent(hits,total),supported:percent(supported,testCount)};
}

function indexTrails(trails){
  const cells=new Map();
  for(const line of trails)for(let i=1;i<line.length;i++){
    const path=[line[i-1],line[i]], [w,n,e,s]=bounds(path);
    for(let x=Math.floor((w-100)/200);x<=Math.floor((e+100)/200);x++)
      for(let y=Math.floor((n-100)/200);y<=Math.floor((s+100)/200);y++){
        const id=x+','+y;
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(path);
      }
  }
  return p=>cells.get(p.map(n=>Math.floor(n/200)).join(','))?.some(line=>distance(p,line)<=100);
}
export function prepare(raw,manual){
  const trail=indexTrails(raw.trails);
  const skipped={bounds:0,length:0,detour:0,gap:0,duplicate:0};
  const rows=[],ids=new Set(),bins=new Map();
  for(const row of raw.rows){
    const why=reason(row);
    if(why){skipped[why]++;continue}
    const [x,z]=centre(bounds(row.line));
    // Near a tile boundary two overlapping reads can see the same ledge
    // with different ends. Keep the higher-ranked trace for close copies.
    const i=Math.floor(x/100),j=Math.floor(z/100);
    let duplicate=ids.has(row.id);
    if(Math.abs(x-Math.round(x/2000)*2000)<180 || Math.abs(z-1000-Math.round((z-1000)/2000)*2000)<180){
      for(let a=i-1;a<=i+1&&!duplicate;a++)for(let b=j-1;b<=j+1&&!duplicate;b++){
        duplicate=(bins.get(a+','+b)||[]).some(other=>
          row.line.filter(pt=>distance(pt,other)<=4).length>=.85*row.line.length);
      }
    }
    if(duplicate){skipped.duplicate++;continue}
    if(!bins.has(i+','+j))bins.set(i+','+j,[]);
    bins.get(i+','+j).push(row.line);
    if(trail([x,z]))row.trail=true;
    rows.push(row);ids.add(row.id);
  }
  const stats=benchmark(rows,manual,raw.box);
  const version=createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0,12);
  return {...raw,rows,skipped,version,benchmark:stats,tiles:raw.tiles.map(t=>t.slice(0,2))};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=new URL('../../output/outcrops/',import.meta.url);
  const raw=JSON.parse(readFileSync(new URL('region.json',root)));
  const manual=JSON.parse(readFileSync(new URL('../togllacocha/survey.json',import.meta.url))).outcrops;
  if(new Set(raw.tiles.map(([i,j])=>i+','+j)).size!==132)throw Error('Scan incomplete');
  const data=prepare(raw,manual);
  console.log(data.version,data.rows.length,data.skipped,data.benchmark);
  writeFileSync(new URL('review.tmp',root),JSON.stringify(data));
  renameSync(new URL('review.tmp',root),new URL('review.json',root));
}
