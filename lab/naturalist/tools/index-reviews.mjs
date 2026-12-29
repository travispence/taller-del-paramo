// node lab/naturalist/tools/index-reviews.mjs [--check]
import {readFile,writeFile,access} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {readings} from '../quality.mjs';
import {entries,groups,variations,modelName,journalSize,motions,usesSeed,fixedSeeds} from '../catalogue.mjs';
const file=s=>new URL('../'+s,import.meta.url);
const read=s=>readFile(file(s),'utf8');
const all=readings(await read('birds/species.md'));
assert.equal(all.size,entries.length);
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
const base='http://127.0.0.1:8796/lab/naturalist/';
const out=['# Cajas specimen register','',
  journalSize+' journal entries and '+(entries.length-journalSize)+' extra studies. The workbench opens each living model or illustrated water study. The linked plates record specific stages. A plate containing several organisms is identified by row, guide number or its caption. An extra view, activity or plumage does not add another animal to the checklist.','',
  'Run `npm run naturalist` from Taller del Páramo to open the [local workshop]('+base+'). [Read the field notes](field-evidence.md) or [review contacts and poses](motion-evidence.md). These are assessments of the simulated organisms, not claims that each activity or colour form was observed at the stated locality.','',
  groups.map(g=>'['+g+' · '+entries.filter(e=>e.group===g).length+'](#'+g.toLowerCase().replaceAll(' ','-')+')').join(' · '),''];
const sources=new Set();
let variants=0,active=0;
for(const group of groups){
  out.push('## '+group,'','| Specimen | Generator and forms | Appearance and remaining work | Plates |','| --- | --- | --- | --- |');
  for(const e of entries.filter(e=>e.group===group)){
    const row=all.get(e.number??e.id);
    assert.ok(row?.note&&row.plate,e.id+' has no model assessment');
    if(e.number)assert.equal(row.name.replace(/ × \d+$/,''),e.name,'Bird ledger shifted at '+e.id);
    const label=(e.number?String(e.number).padStart(3,'0')+' · ':'')+e.name;
    const form=e.kinds.map(kind=>{
      const n=variations(e,kind).length;
      if(e.number)variants+=Math.max(1,n);
      const mode=fixedSeeds(e,kind)?'two bakes':usesSeed(kind,e)?'seeded':'';
      const activity=motions(e,kind);
      active+=activity.length;
      return modelName(kind)+(n>1?' × '+n:'')+(mode?' · '+mode:'')+(activity.length?' · '+activity.length+' motions':'');
    });
    assert.ok(form.length);
    for(const p of [row.plate,row.flight].filter(Boolean))sources.add(p);
    // Notes come from birds/species.md. Their links are relative to that folder.
    const note=[row.note,row.limit].filter(Boolean).join(' ').replaceAll('|','&#124;')
      .replace(/\]\((?!https?:|[/#])/g,e.number?'](birds/':'](');
    const images=row.flight?'[Rest]('+row.plate+') · [Air]('+row.flight+')':'[View]('+row.plate+')';
    out.push('| ['+label+']('+base+'?id='+encodeURIComponent(e.id)+')<br>`'+e.id+'` | '+form.join('<br>')+' | '+note+' | '+images+' |');
  }
  out.push('');
}
for(const p of sources)await access(file(p));
const text=out.join('\n');
if(process.argv.includes('--check'))assert.ok(await read('SPECIES.md')===text,'Regenerate the specimen register');
else await writeFile(file('SPECIES.md'),text);
console.log(entries.length+' subjects, '+variants+' bird forms, '+sources.size+' evidence files, '+active+' motion choices');
