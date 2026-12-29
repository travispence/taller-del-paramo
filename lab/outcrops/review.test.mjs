import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {reason,benchmark,prepare} from './prepare.mjs';
import {applyAssessment,bounds,distance,matches,lonLat,validEdit,restore,collection} from './model.mjs';

const row={id:'a',line:[[0,0],[20,0],[40,0]],length:40,score:80};
const manual=[[[0,2],[40,2]],[[0,50],[40,50]]];
const box=[-100,-100,100,100];

test('the regional projection retains both base and extended game corners',()=>{
  assert.deepEqual(lonLat([-10000,9940]),[-79.34,-2.89]);
  const [lon,lat]=lonLat([13200,-9940]);
  assert.ok(Math.abs(lon+79.13134270072698)<1e-7);
  assert.ok(Math.abs(lat+2.7102108994881258)<1e-7);
  assert.equal(distance([17,4],row.line),4);
  assert.equal(distance([43,4],row.line),5);
});
test('unmatched and fragmented lines need independent comparisons in both directions',()=>{
  const rows=[{...row},{...row,line:[[0,80],[30,80]]}];
  const b=benchmark(rows,manual,box);
  assert.deepEqual(b.perLine,[100,0]);
  assert.equal(b.matched,1);assert.equal(b.coverage,50);
  assert.equal(rows[0].near,100);assert.equal(rows[1].near,0);
  assert.equal(b.supported,56.8);
  assert.equal(benchmark([],manual,box).matched,0);
  const fragments=[{line:[[0,0],[12,0]]},{line:[[28,0],[40,0]]}];
  assert.equal(benchmark(fragments,manual,box).perLine[0],100);
});
test('oversized, spliced and duplicate lines do not enter the queue',()=>{
  assert.equal(reason({...row,length:370}),'length');
  assert.equal(reason({...row,length:100}),'detour');
  assert.equal(reason({...row,line:[[0,0],[40,0]]}),'gap');
  const data=prepare({tiles:[],trails:[[[0,50],[100,50]]],rows:[{...row},{...row}],box},manual);
  assert.equal(data.rows.length,1);
  assert.equal(data.skipped.duplicate,1);
  assert.equal(data.rows[0].trail,true);
});
test('filters and review files retain reviewed and original coordinates',()=>{
  const a={...row,box:bounds(row.line),near:100};
  const data={version:'v1',rows:[a,{...row,id:'b'}]};
  const adjusted=[[0,1],[20,-5],[40,0]];
  const records={a:{status:'accepted',adjusted,note:'ledge',rise:6},b:{status:'unsure',note:''}};
  assert.equal(matches(a,'pilot','manual',records),true);
  assert.equal(matches(a,[21,-1,32,1],'accepted',records),true);
  assert.equal(matches(a,'region','pending',records),false);
  assert.equal(matches(a,'region','strong',records),true);
  const saved=collection(data,records);
  assert.deepEqual(restore(saved,data),records);
  assert.deepEqual(saved.features[0].geometry.coordinates,adjusted.map(lonLat));
  assert.deepEqual(saved.features[0].properties.gameXZ,row.line);
  assert.equal(collection(data,records,true).features.length,1);
  assert.throws(()=>restore({...saved,version:'stale'},data));
  assert.equal(validEdit(a,{adjusted:[[80,0],[20,0],[40,0]]}),false);
  assert.equal(validEdit(a,{adjusted,width:-1}),false);
  saved.features[0].properties.gameXZ=[];
  assert.throws(()=>restore(saved,data));
});
const file=new URL('../../output/outcrops/review.json',import.meta.url);
test('local survey covers 132 tiles and independently reproduces the comparison',{skip:!existsSync(file)},()=>{
  const data=JSON.parse(readFileSync(file));
  const refs=JSON.parse(readFileSync(new URL('../togllacocha/survey.json',import.meta.url))).outcrops;
  assert.equal(data.tiles.length,132);
  for(let i=0;i<12;i++)for(let j=0;j<11;j++){
    assert.ok(data.tiles.some(([x,z])=>x===i&&z===j));
    assert.ok(existsSync(new URL(i+'-'+j+'.jpg',file)));
  }
  assert.equal(new Set(data.rows.map(r=>r.id)).size,data.rows.length);
  assert.ok(data.rows.every(r=>!reason(r)&&r.line.every(([x,z])=>x>=-10000&&x<=13200&&Math.abs(z)<=9940)));
  assert.deepEqual(benchmark(data.rows,refs,data.box),data.benchmark);
  assert.equal(data.benchmark.perLine.length,20);
  assert.ok(data.benchmark.matched>=15);
});

test('only a matching assessment can change the order of the original queue',()=>{
  const data={version:'v2',rows:[{...row,score:99},{...row,id:'b'}]};
  const assessment={version:'v1',scores:[0,100],placed:['b'],records:{b:{status:'accepted',note:''}}};
  assert.deepEqual(applyAssessment(data,assessment),{});
  assert.equal(data.rows[0].priority,undefined);
  assessment.version='v2';
  assert.equal(applyAssessment(data,assessment),assessment.records);
  const [first,last]=data.rows;
  assert.equal(first.id,'b');
  assert.equal(last.priority,49.5);
  assert.ok(matches(last,'region','top',{}));
  assert.ok(matches(first,'region','game',{}));
  assert.ok(!matches(last,'region','game',{}));
});

const assessmentFile=new URL('assessment.json',file);
test('held-out ranking demotes roads and only reviewed, off-trail lines enter the game',
  {skip:!existsSync(assessmentFile)},()=>{
  const data=JSON.parse(readFileSync(file)),assessment=JSON.parse(readFileSync(assessmentFile));
  const review=JSON.parse(readFileSync(new URL('aerial-review.json',import.meta.url)));
  const approved=rows=>rows.slice(0,50).filter(r=>review.reasons[review.decisions[r.id]][0]==='accepted').length;
  const top=r=>r.score>=90;
  assert.equal(approved(data.rows.filter(top)),26);
  const records=applyAssessment(data,assessment);
  const prior=data.rows.filter(top);
  assert.equal(prior.length,243);
  const totals=rows=>['accepted','unsure','rejected'].map(s=>rows.filter(r=>records[r.id]?.status===s).length);
  assert.deepEqual(totals(data.rows),[147,164,44]);
  const filter=name=>data.rows.filter(r=>matches(r,'region',name,records));
  assert.deepEqual(totals(filter('recheck')),[60,26,2]);
  assert.deepEqual(totals(filter('fresh')),[60,50,2]);
  assert.deepEqual(filter('fresh'),data.rows.filter(r=>!top(r)).slice(0,112));
  assert.equal(filter('added').length,86);
  assert.equal(filter('added').filter(r=>r.batch==='recheck').length,38);
  assert.equal(filter('held').length,34);
  assert.ok(filter('held').every(r=>!r.placed && records[r.id].status==='accepted'));
  assert.equal(filter('pending').length,data.rows.length-355);
  assert.equal(approved(prior),34);
  const roads=prior.filter(r=>review.decisions[r.id]==='R');
  assert.equal(roads.length,10);
  assert.ok(roads.every(r=>r.priority<=51 && !r.placed));
  const game=data.rows.filter(r=>matches(r,'region','game',records));
  assert.equal(game.length,113);
  assert.ok(game.every(r=>records[r.id].status==='accepted' && !r.trail && r.near==null && assessment.shortlist.includes(r.id)));
  const archive=JSON.parse(readFileSync(new URL('aerial-review.geojson',file)));
  assert.deepEqual(restore(archive,data),records);
});
