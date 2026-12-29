// Concatenate unretouched field captures. A before/after pair is valid
// only at the same location, camera, bird heading and measured action time.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import assert from 'node:assert/strict';

const [label='kept',source='/tmp/cajas-bird-grip',out='.']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label))throw Error('Use a short label');
const font=process.env.BIRD_FONT??(process.platform==='darwin'?'/System/Library/Fonts/Supplemental/Arial.ttf':'DejaVu-Sans');
function sheet(file,width,rows){
  const args=[];
  for(const [title,version,site,seed,frame,views] of rows){
    const base=join(source,[version,site,seed].join('-'));
    const sample=JSON.parse(readFileSync(base+'.json','utf8')).find(s=>s.f===frame);
    const match=file==='search'||file==='balance';
    const before=match&&JSON.parse(readFileSync(join(source,'start-'+site+'-'+seed+'.json'),'utf8')).find(s=>s.f===frame);
    args.push('(');
    for(const name of views){
      const shot=sample.shots.find(s=>s.name===name);
      assert.ok(shot.fov>2.53&&shot.fov<2.54);
      if(match){
        const camera=(s)=>[s.kind,s.heading,s.act,s.actT,s.pitch,...s.shots.filter(q=>q.name===name).map(q=>[q.eye,q.aim,q.fov])];
        assert.deepEqual(camera(sample),camera(before));
      }
      args.push('(',base+'-'+frame+'-'+name+'.webp','-resize',width+'x',')');
    }
    args.push('+append','-gravity','north','-background','#152924','-splice','0x32',
      '-gravity','northwest','-font',font,'-pointsize','16','-fill','#eff2df',
      '-annotate','+13+6',title+'     /     f'+frame+'     /     '+sample.act+' +'+sample.actT.toFixed(3)+' s',')');
  }
  execFileSync('magick',[...args,'-append','-quality',file==='search'?'80':'84',join(out,file+'.webp')]);
}
sheet('survey',315,[['063   Mountain-toucan','fruit'],['048   Swordbill','nectar'],['064   Woodpecker','bark']].map(
  ([caption,site])=>[caption,'start',site,82943,29,['profile','left','right','ground','face']]));
sheet('angles',358,[['048   Swordbill','angles','nectar',41703,43,['opposite','other','left']],
  ['064   Woodpecker','angles','bark',41703,43,['opposite','ground','left']]]);
const pair=(title,version,f=38)=>[title,version,'fruit',41703,f,['left','right','ground']];
sheet('balance',454,[pair('01   Earlier perch','start'),pair('02   On the spur',label),
  pair('03   Earlier reach','start',73),pair('04   Braced reach',label,73)]);
sheet('search',370,[pair('A   Staggered stance','fit'),pair('B   Pads and nails','pads'),
  pair('C   Tapered hock','round'),pair('D   Kept',label)]);
sheet('pluck',475,[['Watching',38],['At the fruit',73],['Lift',99]].map(
  ([title,f])=>[title,label,'fruit',41703,f,['profile','other','face']]));
