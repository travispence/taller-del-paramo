// Cut identical rectangles out of the physical-size game buffers. Check
// each pair's tripod transform and seed before joining the two captures.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [studio='/tmp/cajas-bird-scrub',field='/tmp/cajas-naturalist/shrubs',out='.']=process.argv.slice(2);
const save=(name,args,quality='88')=>execFileSync('magick',[...args,'-quality',quality,join(out,name+'.webp')]);
const crop=(src,rect)=>['(',src,'-crop',rect,'+repage',')'];
const plate=(num,name)=>join(studio,num+'-'+name+'.webp');
for(const [name,first] of [['scrub','50'],['allies','55a'],['perchers','56a']]){
  for(const [version,j] of [['earlier',first],['kept','59']]){
    save(name+'-'+version,[plate(j,name),'-resize',name==='scrub'?'1160x':'940x'],'84');
  }
}
save('skyline',[plate(59,'skyline'),'-resize','1020x'],'85');
save('tips',['50','51','52','59'].flatMap(n=>crop(plate(n,'plumes'),'425x194+485+69')).concat(['-append']));
save('throat',['55a','56','59'].flatMap(n=>crop(plate(n,'throat'),'860x278+0+304')).concat(['-append']));
for(const [plant,view,rect,name] of [['viburnum-triphyllum','24x','650x342+182+0','viburnum'],
  ['hesperomeles-obtusifolia','12x','650x334+168+0','hesperomeles']]){
  const args=[];
  let tripod;
  for(const version of ['06','b03']){
    const file=join(field,version+'-shrub.'+plant);
    const {seed,frames}=JSON.parse(readFileSync(file+'.json','utf8'));
    const {xyz,yaw,pitch,buffer,renderer}=frames.find(f=>f.label===view);
    const key={seed,xyz,yaw,pitch,buffer,renderer};
    tripod??=key;
    assert.deepEqual(key,tripod);
    args.push(...crop(file+'-'+view+'.webp',rect));
  }
  save(name,[...args,'+append'],'92');
}
