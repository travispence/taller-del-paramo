// Game metres. The origin is the centre of the original 501 × 498 survey.
export function lonLat([x,z]){
  return [-79.34+(x+10000)/111187.1,-2.89+(9940-z)/110574];
}
export function bounds(line){
  const x=line.map(p=>p[0]),z=line.map(p=>p[1]);
  return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
}
export const centre=([w,n,e,s])=>[(w+e)/2,(n+s)/2];
export const intersects=([w,n,e,s],[a,b,c,d])=>w<=c && e>=a && n<=d && s>=b;
export function distance([x,y],line){
  let best=Infinity;
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i-1],dx=line[i][0]-u,dy=line[i][1]-v;
    const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-u-dx*t,y-v-dy*t));
  }
  return best;
}
export const statuses=['accepted','unsure','rejected'];
export function matches(r,area,filter,records){
  if(area==='pilot' && r.near==null)return false;
  if(Array.isArray(area) && !intersects(r.box,area))return false;
  if(filter==='all')return true;
  if(filter==='game')return !!r.placed;
  if(filter==='added')return r.placed && (r.batch==='recheck'||r.batch==='fresh');
  if(filter==='held')return !!r.hold;
  if(filter==='recheck'||filter==='fresh')return r.batch===filter;
  if(filter==='top')return r.score>=90;
  if(filter==='trail')return r.trail===true;
  if(filter==='strong')return r.score>=75;
  if(filter==='extra')return r.near===0;
  if(filter==='manual')return r.near>0;
  return (records[r.id]?.status||'pending')===filter;
}

export const priority=(score,evidence)=>score*(100+evidence)/200;

// Only apply scores in their original scan order. A new scan can be
// inspected immediately, without transferring old decisions to new lines.
export function applyAssessment(data,assessment){
  if(!assessment || assessment.version!==data.version ||
    assessment.scores?.length!==data.rows.length ||
    !assessment.scores.every(n=>Number.isInteger(n)&&n>=0&&n<=100))return {};
  const placed=new Set(assessment.placed);
  data.rows.forEach((r,i)=>{
    r.priority=priority(r.score,assessment.scores[i]);
    r.placed=placed.has(r.id);
    r.batch=assessment.batches?.[r.id];
    r.hold=assessment.holds?.[r.id];
  });
  data.rows.sort((a,b)=>b.priority-a.priority);
  return assessment.records;
}

export function collection(data,records,onlyAccepted=false){
  const features=[];
  for(const row of data.rows){
    const state=records[row.id];
    if(!state || (onlyAccepted && state.status!=='accepted'))continue;
    const {id,line,box,...props}=row;
    features.push({type:'Feature',id,geometry:{type:'LineString',coordinates:(state.adjusted||line).map(lonLat)},
      properties:{...props,...state,gameXZ:line}});
  }
  return {type:'FeatureCollection',version:data.version,features,
    source:'GAD Municipal del cantón Cuenca · 2010 orthophotography, CC BY-NC 2.0 · Copernicus GLO-30 · ESA WorldCover 2021',
    description:'Interpreted shadow lines. Elevation in m, slope in degrees, scores rank review priority. No measured cliff height.'};
}

export function restore(snapshot,data){
  if(snapshot.version!==data.version || snapshot.type!=='FeatureCollection' || !Array.isArray(snapshot.features))
    throw Error('Use a review exported from this scan.');
  const byId=new Map(data.rows.map(r=>[r.id,r]));
  const edits={};
  for(const {id,properties:p} of snapshot.features){
    const row=byId.get(id);
    if(!row || Object.hasOwn(edits,id) || !statuses.includes(p?.status) ||
       typeof p.note!=='string' || p.note.length>400 ||
       JSON.stringify(row.line)!==JSON.stringify(p.gameXZ))throw Error('Review does not match the current detections.');
    const edit={status:p.status,note:p.note};
    if(p.adjusted){
      if(!validEdit(row,p))throw Error('Invalid adjusted line or dimensions.');
      edit.adjusted=p.adjusted;
      for(const field of ['width','rise'])if(p[field]!=null)edit[field]=p[field];
    }
    edits[id]=edit;
  }
  return edits;
}

export function validEdit(row,{adjusted,width,rise}){
  const size=(n,limit)=>n==null || (Number.isInteger(n) && n>=1 && n<=limit);
  return size(width,80) && size(rise,60) && Array.isArray(adjusted) &&
    adjusted.length===row.line.length && adjusted.every((p,i)=>
      Array.isArray(p) && p.length===2 && p.every(Number.isInteger) &&
      p[0]>=-10000 && p[0]<=13200 && p[1]>=-9940 && p[1]<=9940 &&
      Math.hypot(p[0]-row.line[i][0],p[1]-row.line[i][1])<=50 &&
      (!i || Math.hypot(p[0]-adjusted[i-1][0],p[1]-adjusted[i-1][1])>=1));
}
