import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {growTucshiCompactTerminalV1} from '../../scripts/plant_lsystem3d_plants.mjs';
import {LSYSTEM_PLANTS,plantFiles} from '../../scripts/plant_lsystem3d_svg.mjs';
import {encodeCandidate} from './export.mjs';
import {imagePath,preset} from './preset.mjs';

const frozen = {
  8127: ['2340f6fca0d3a6e531af10d8d63ea2fa2b926d7c80b016665388775b87771d72','275cebb09052670efdb9d90a87e753713ce817bb25fc2d72b60dd0967610e1c4'],
  9473: ['5c6e57aefa92be31280fe58b90b4b6665a7293b598f22cef2fd131077582e1fd','b9d8d5cdefde22cf4b10a9e62531f96c23790bd56052a57936dfa5830d7d4f1c']
};
const digest = data => createHash('sha256').update(data).digest('hex');
const model = LSYSTEM_PLANTS.find(plant => plant.model === 'gynoxysTucshiStudy');

for (const key of Object.keys(preset.seeds)) {
  const seed = Number(key);
  const {svg,glb} = plantFiles(model,{seed});
  assert.deepEqual([digest(svg),digest(glb)],frozen[seed]);
  const candidate = encodeCandidate(seed);
  assert.equal(digest(candidate.bytes),digest(encodeCandidate(seed).bytes));
  assert.notEqual(digest(candidate.bytes),digest(glb));

  for (const view of Object.keys(preset.views)) {
    const frames = await Promise.all(['baseline','candidate'].map(variant => readFile(new URL(imagePath(seed,view,variant),import.meta.url))));
    for (const frame of frames) {
      assert.equal(frame.toString('ascii',8,12),'WEBP');
      for (let offset=12; offset+8 <= frame.length;) {
        const name = frame.toString('ascii',offset,offset+4);
        assert.ok(name !== 'EXIF' && name !== 'XMP ');
        const size = frame.readUInt32LE(offset+4);
        offset += 8+size+(size%2);
      }
    }
    assert.notEqual(digest(frames[0]),digest(frames[1]));
  }
}

const baseline = '../../examples/plants/gynoxys-tucshi-study/';
for (const [index, name] of ['master.svg','model.glb'].entries()) {
  const bytes = await readFile(new URL(baseline+name,import.meta.url));
  assert.equal(digest(bytes),frozen[8127][index]);
}

const exported = await readFile(new URL(`${preset.id}-8127.glb`,import.meta.url));
assert.equal(digest(exported),digest(encodeCandidate(8127).bytes));
const vegetative = growTucshiCompactTerminalV1({seed:8127,flowering:0});
const yellow = (mesh,i) => mesh.col[i] > 178 && mesh.col[i+1] > 110 && mesh.col[i]-mesh.col[i+1] > 24 && mesh.col[i+2] < 85;
for (let i=0; i<vegetative.col.length; i+=3) assert.equal(yellow(vegetative,i),false);

console.log('Both frozen baselines, stable candidate export, vegetative seed and eight view plates passed.');
