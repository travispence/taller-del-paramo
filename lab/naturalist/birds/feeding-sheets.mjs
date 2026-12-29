// Build annotated contact sheets from feeding.mjs without changing the
// captured field of view. Require identical cameras and frame numbers.
import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const [source='/tmp/cajas-feeding',label='candidate',out='proofs']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label))throw Error('Invalid candidate label');
const font=process.env.BIRD_FONT??(process.platform==='darwin'?'/System/Library/Fonts/Supplemental/Arial.ttf':'DejaVu-Sans');
const matrix={nectar:[29,62,72,89,112,122],fruit:[29,62,73,85,92,99]};
const columns=['site','version','motion','frame','seconds','activity','activitySeconds','centreGapMm','tubeDepthMm','tipXYZ','targetXYZ','eyeXYZ','cameraQuaternion','verticalFov','sector'];
const rows=[columns.join('\t')];
await mkdir(out,{recursive:true});
for(const [site,frames] of Object.entries(matrix)){
  let camera;
  for(const motion of ['normal','reduce'])for(const version of ['control',label]){
    const prefix=join(source,[version,site,motion].join('-'));
    const study=JSON.parse(await readFile(prefix+'.json','utf8'));
    assert.equal(study.seed,82943);
    assert.equal(study.hz,24);
    const active=study.samples.filter(s=>site==='fruit'?s.act==='pluck':s.act==='hover'&&s.plant===0);
    if(!active.length)throw Error('No feeding bout in '+prefix);
    const closest=Math.min(...active.map(s=>s.mm));
    const depth=site==='nectar'?Math.max(...active.map(s=>s.depthMm)):undefined;
    console.log(version,site,motion,'closest',closest,'deepest',depth);
    if(version===label){
      if(site==='fruit')assert.ok(closest<5.9);
      else assert.ok(depth>60&&active.some(s=>s.probed&&s.depthMm< -35));
    }
    const args=[];
    const title=version==='control'?'control':'current';
    const base=(title==='control'?'before':'final')+'-visit-'+site+'-'+motion;
    for(const f of frames){
      const shot=study.shots.find(s=>s.f===f);
      const {sec,act,actT,mm,depthMm,tip,target,eye,look,fov,plant}=shot;
      camera??={eye,look,fov};
      assert.deepEqual({eye,look,fov},camera);
      assert.equal(shot.motionPref,motion==='reduce');
      rows.push([site,title,motion,f,sec,act,actT,mm,depthMm,tip,target,eye,look,fov,plant].join('\t'));
      const capture=prefix+'-'+f+'.webp';
      const activity={perch:'Perched',look:'Watching',fly:'In flight',settle:'Settling',
        pluck:mm<5.9?'At the berry':'Reaching and lifting',
        hover:depthMm>0?'Inside the tube  ·  '+depthMm.toFixed(1)+' mm':'Hovering'}[act]??act;
      const caption=sec.toFixed(3)+' s     '+activity;
      args.push('(',capture,'-resize','528x330','-gravity','south','-background','#132925',
        '-splice','0x31','-gravity','southwest','-font',font,'-pointsize','15','-fill','#f5f6ed',
        '-annotate','+12+7',caption,')');
      if(motion==='normal'&&version===label&&
          (site==='nectar'?[29,89]:[73,92]).includes(f)){
        await copyFile(capture,join(out,'visit-'+site+'-'+f+'.webp'));
      }
    }
    const mid=args.length/2;
    execFileSync('magick',['(',...args.slice(0,mid),'+append',')','(',...args.slice(mid),'+append',')',
      '-append','-quality','92',join(out,base+'.webp')]);
  }
}
await writeFile(join(out,'feeding.tsv'),rows.join('\n')+'\n');
