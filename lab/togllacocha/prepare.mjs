// node prepare.mjs /path/to/original /path/to/pre-ridge /path/to/revised [/path/to/cajas-expedition]
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {stations} from './stations.mjs';

const [before,prior,after,game=fileURLToPath(new URL('../../../cajas-expedition/',import.meta.url))]=process.argv.slice(2);
const read=path=>JSON.parse(readFileSync(path));
const source=file=>read(resolve(game,'experiments/flight/data',file+'.json'));
const {nx,ny,cell,lakes}=source('terrain');
const lake=lakes.find(l=>l.sourceId===5048);
const {photos}=source('field/sites');
const route=source('routes').etapa.find(r=>r.number===4);
const local=path=>fileURLToPath(new URL(path,import.meta.url));
const {ridge}=await import(pathToFileURL(resolve(game,'experiments/flight/js/terrain/togllacocha-relief.js')));
const out={
  outcrops:ridge.bands.map(([, ,line])=>Array.from({length:line.length/2},(_,i)=>line.slice(2*i,2*i+2))),
  lake:lake.outline.map(([x,y])=>[Math.round((x-(nx-1)/2)*cell),Math.round(((ny-1)/2-y)*cell)]),
  route:route.lines.map(line=>line.filter(([x,z])=>Math.abs(x)<400 && z>-420 && z<215)).filter(l=>l.length),
  stations:{}
};
for(const [name,s] of Object.entries(stations)){
  const photo=photos.find(p=>p.file==='cuenca-photo-'+s.id+'.webp');
  assert(photo.x===s.x && photo.z===s.z);
  assert(readFileSync(resolve(game,'experiments/flight/data/field',photo.file)).equals(readFileSync(local(name+'.webp'))));
  const record=out.stations[name]={};
  const stages={original:before,revised:after};
  if(name==='margins')stages.prior=prior;
  for(const [stage,dir] of Object.entries(stages)){
    const data=read(resolve(dir,name+'.json'));
    for(const k of ['x','z','heading','pitch','fov','id'])assert.equal(data[k],s[k]);
    assert.equal(data.level+3000,lake.level);
    assert.equal(data.columns.length,128);
    record[stage]={eye:+(data.y-data.level).toFixed(2),water:data.columns.map(({far,near})=>far?[...far,...near]:null)};
    if(name==='margins' && stage!=='original'){
      assert.equal(data.skyline.length,128);
      record[stage].skyline=data.skyline;
    }
    execFileSync('cwebp',['-quiet','-q','92',resolve(dir,name+'.png'),'-o',local(name+'-'+stage+'.webp')]);
  }
}
writeFileSync(local('survey.json'),JSON.stringify(out)+'\n');
