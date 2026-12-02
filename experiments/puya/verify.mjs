import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { toGLB } from '../../scripts/plant_lsystem3d.mjs';
import { growEstrellascochaPuyaDetailV1, growEstrellascochaPuyaV1 } from '../../scripts/plant_lsystem3d_plants.mjs';
import { LSYSTEM_PLANTS, plantFiles } from '../../scripts/plant_lsystem3d_svg.mjs';
import { growComparison, preset } from './preset.mjs';

const plant = LSYSTEM_PLANTS.find(entry => entry.model === 'puya');
const defaults = plantFiles(plant);
const published = new URL('../../examples/plants/puya-clava-herculis/', import.meta.url);
assert.equal(defaults.svg, await readFile(new URL('master.svg', published), 'utf8'));
assert.deepEqual(Buffer.from(defaults.glb), await readFile(new URL('model.glb', published)));

// Pre-LOD complete-plant exports for this version of the profile.
const fullHash = {
  2611: '0a4683c7bc098b4cc3100b21d1e2d60752dc2a76e5fe358b0e51e0d2db819ee1',
  7319: '87f90b7622fd64217d3926f7b239dac04c71863aa2559ea5b85b2dd2d1b1c19f'
};

function matchesTriangle(full, a, middle, b) {
  for (let corner = 0; corner < 3; corner++) {
    const from = full.idx[a + corner] * 3;
    const to = middle.idx[b + corner] * 3;
    for (let channel = 0; channel < 3; channel++) {
      if (full.pos[from + channel] !== middle.pos[to + channel] ||
          full.col[from + channel] !== middle.col[to + channel]) return false;
    }
  }
  return true;
}

for (const [key, { seed }] of Object.entries(preset.cases)) {
  const { baseline, candidate } = growComparison(key);
  assert.deepEqual(candidate, growEstrellascochaPuyaV1({ seed }));
  assert.ok(candidate.triangles > baseline.triangles);
  assert.ok(candidate.pos.every(Number.isFinite));
  assert.ok(candidate.idx.every(index => index >= 0 && index < candidate.pos.length / 3));

  const { full, middle } = growEstrellascochaPuyaDetailV1({ seed });
  assert.deepEqual(full, candidate);
  assert.deepEqual(middle, growEstrellascochaPuyaDetailV1({ seed }).middle);
  const glb = toGLB(full, {
    name: preset.id + '-' + seed,
    extras: { observation: 'puya-clava-herculis', preset: preset.id, seed, stage: 'experimental' }
  });
  assert.equal(createHash('sha256').update(glb).digest('hex'), fullHash[seed]);
  assert.ok(middle.triangles < full.triangles * 0.65);
  let kept = 0;
  for (let i = 0; i < full.idx.length; i += 3) {
    if (kept < middle.idx.length && matchesTriangle(full, i, middle, kept)) {
      kept += 3;
    } else {
      for (const vertex of full.idx.slice(i, i + 3)) {
        const [r, g, b] = full.col.slice(vertex * 3, vertex * 3 + 3);
        assert.ok(r >= 185 && g >= 184 && b >= 173, 'Omitted triangles must use the pale wool palette');
      }
    }
  }
  assert.equal(kept, middle.idx.length, 'The mid mesh is an exact ordered subset of the full triangles');
}
assert.notDeepEqual(growComparison('reference').candidate.pos, growComparison('variation').candidate.pos);
console.log('Bundled SVG and GLB and both full Puya exports are byte-identical. The mid meshes are deterministic triangle subsets with the same blossoms.');
