// The specialists' numbered bird ledger is the single source for its
// visual notes. Keep names and plate assignments in journal order.
import {reviews,studyReviews} from './reviews.mjs';

export function readings(birds){
  const all=new Map(Object.entries({...reviews,...studyReviews}).map(([key,[note,limit,path]])=>
    [key,{note,limit,plate:path}]));
  let plate;
  for(const line of birds.split('\n')){
    const heading=line.match(/^### Plate (\d+)/);
    if(heading)plate=heading[1];
    const entry=line.match(/^\| (\d{3}) \| ([^|]+) \| (.+) \|$/);
    if(!entry)continue;
    const i=+entry[1];
    if(!plate||all.has(i))throw Error('Duplicate or unassigned bird '+i);
    all.set(i,{note:entry[3],plate:'birds/proofs/final-roster-'+plate+'.webp',
      flight:'birds/proofs/final-air-'+plate+'.webp',name:entry[2]});
  }
  return all;
}
