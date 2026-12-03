import assert from 'node:assert/strict';
import test from 'node:test';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {generateRock, generateRockGeometry, growRockSurface, rockColors, rockGeometryMatches, ROCK_VERSION, SHARED_ROCK_SUPPORT} from './rock.mjs';
import {encodeRockGLB} from './export.mjs';

const sample = {seed: 4477, resolution: 19};
const first = generateRock(sample);

test('a seed and recipe recreate the indexed mesh, ecology and GLB', () => {
  const again = generateRock(sample);
  assert.deepEqual(first, again);
  assert.deepEqual(encodeRockGLB(first), encodeRockGLB(again));
  const variant = generateRock({...sample, seed: 4478});
  assert.notDeepEqual(first.geometry.positions, variant.geometry.positions);
  assert.notDeepEqual(first.ecology.surface, variant.ecology.surface);
});

test('geometry is a closed, outward-wound manifold with unit normals and a level anchor', () => {
  const {positions, normals, indices, bounds, fields} = first.geometry;
  const n = sample.resolution;
  assert.equal(positions.length / 3, 6 * n * n + 2);
  assert.equal(indices.length / 3, 12 * n * n);
  assert.equal(bounds.min[1], 0);
  let minY = Infinity, volume = 0, contactPoints = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.subarray(i, i + 3), normal = normals.subarray(i, i + 3);
    minY = Math.min(minY, p[1]);
    if (p[1] === 0) contactPoints++;
    assert.ok(p.every((part, j) => part >= bounds.min[j] && part <= bounds.max[j]));
    assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6);
  }
  assert.equal(minY, 0);
  assert.ok(contactPoints > 3);
  const edges = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2];
    assert.ok(Math.max(a, b, c) < positions.length / 3 && a !== b && a !== c && b !== c);
    for (const [u, v] of [[a, b], [b, c], [c, a]]) {
      const key = Math.min(u, v) * (positions.length / 3) + Math.max(u, v);
      const edge = edges.get(key) ?? {uses: 0, orientation: 0};
      edges.set(key, {uses: edge.uses + 1, orientation: edge.orientation + Math.sign(v - u)});
    }
    const [ax, ay, az] = positions.subarray(a * 3, a * 3 + 3);
    const [bx, by, bz] = positions.subarray(b * 3, b * 3 + 3);
    const [cx, cy, cz] = positions.subarray(c * 3, c * 3 + 3);
    const ab = [bx - ax, by - ay, bz - az], ac = [cx - ax, cy - ay, cz - az];
    const area = Math.hypot(ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]) / 2;
    assert.ok(area > 1e-9);
    volume += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
  }
  assert.ok([...edges.values()].every(edge => edge.uses === 2 && edge.orientation === 0));
  assert.ok(volume > 0);
  assert.ok(fields.curvature.some(value => value < -0.05));
  assert.ok(fields.curvature.some(value => value > 0.05));
});

test('joint recesses affect geometry and ecological settings preserve it', () => {
  const {geometry} = first;
  const plain = generateRockGeometry({...sample, jointDepth: 0});
  assert.ok(plain.fields.joint.every(value => value === 0));
  assert.ok(geometry.fields.joint.some(value => value > 0.4));
  assert.notDeepEqual(geometry.positions, plain.positions);
  const raw = geometry.positions.slice();
  const dry = growRockSurface(geometry, {dampness: 0.15, exposure: 0.9});
  const wet = growRockSurface(geometry, {dampness: 0.9, exposure: 0.4});
  assert.deepEqual(geometry.positions, raw);
  assert.ok(wet.metrics.mossMean > dry.metrics.mossMean + 0.10);
  assert.notDeepEqual(wet.surface, dry.surface);
  for (const array of Object.values(wet.fields)) assert.ok(array.every(value => value >= 0 && value <= 1));
  assert.ok(wet.bare.every(value => value >= 0 && value <= 1));
  assert.ok(wet.surface.every(value => value >= 0 && value <= 1));
  assert.throws(() => generateRockGeometry({resolution: 97}), RangeError);
  assert.throws(() => generateRockGeometry({seed: -1}), RangeError);
  assert.throws(() => rockColors(first, 'constructor'), RangeError);
});

test('a coarse export retains the specimen bounds and broad surface signal', () => {
  const coarse = generateRock({...sample, resolution: 24});
  const fine = generateRock({...sample, resolution: 64});
  for (const key of ['min', 'max']) {
    assert.ok(coarse.geometry.bounds[key].every((value, axis) => Math.abs(value - fine.geometry.bounds[key][axis]) < 0.09));
  }
  assert.ok(Math.abs(coarse.ecology.metrics.mossMean - fine.ecology.metrics.mossMean) < 0.07);
  assert.ok(Math.abs(coarse.ecology.metrics.lichenMean - fine.ecology.metrics.lichenMean) < 0.04);
  assert.ok(encodeRockGLB(coarse).byteLength < encodeRockGLB(fine).byteLength * 0.15);
});

test('the shared fine mesh subdivides the exact coarse surface and exports its recipe', async () => {
  const shared = SHARED_ROCK_SUPPORT;
  const coarse = generateRock({...sample, support: shared.mode, resolution: shared.coarse});
  const fine = generateRock({...sample, support: shared.mode, resolution: shared.fine});
  const {positions, indices, normals} = fine.geometry;
  const original = coarse.geometry;
  assert.equal(indices.length, original.indices.length * 4);
  assert.equal(positions.length / 3, 6 * shared.fine * shared.fine + 2);
  assert.deepEqual(fine.geometry.bounds, original.bounds);
  assert.deepEqual(fine.geometry.contact, original.contact);
  assert.deepEqual(positions.slice(0, original.positions.length), original.positions);
  for (let i = 0; i < original.indices.length; i += 3) {
    const [a, b, c] = original.indices.subarray(i, i + 3);
    const [left, ab, ca, , , bc] = indices.subarray(i * 4, i * 4 + 6);
    assert.equal(left, a);
    for (const [m, u, v] of [[ab, a, b], [bc, b, c], [ca, c, a]]) {
      for (let axis = 0; axis < 3; axis++) {
        assert.equal(positions[m * 3 + axis], (positions[u * 3 + axis] + positions[v * 3 + axis]) / 2);
      }
      assert.ok(Math.abs(Math.hypot(...normals.subarray(m * 3, m * 3 + 3)) - 1) < 1e-6);
    }
  }
  assert.equal(rockGeometryMatches(original, {...original.params, support: ''}), false);
  assert.equal(rockGeometryMatches(original, original.params), true);
  assert.throws(() => generateRockGeometry({support: shared.mode, resolution: 64}), RangeError);
  const {asset} = await new GLTFLoader().parseAsync(encodeRockGLB(fine).buffer, '');
  assert.equal(asset.extras.parameters.support, shared.mode);
  assert.equal(asset.extras.parameters.resolution, shared.fine);
});

test('GLB imports with positions, normals, colors, indices and an exact recipe', async () => {
  for (const mode of ['surface', 'bare', 'joint']) {
    const bytes = encodeRockGLB(first, mode);
    const header = new DataView(bytes.buffer);
    assert.equal(header.getUint32(0, true), 0x46546c67);
    assert.equal(header.getUint32(4, true), 2);
    assert.equal(header.getUint32(8, true), bytes.byteLength);
    const {asset, scene} = await new GLTFLoader().parseAsync(bytes.buffer, '');
    const mesh = scene.children[0];
    assert.deepEqual(mesh.userData.collider,{type:'trimesh',mesh:0,primitive:0});
    assert.deepEqual(mesh.geometry.attributes.position.array, first.geometry.positions);
    assert.deepEqual(mesh.geometry.attributes.normal.array, first.geometry.normals);
    assert.deepEqual(mesh.geometry.attributes.color.array, rockColors(first, mode));
    assert.deepEqual(mesh.geometry.index.array, first.geometry.indices);
    assert.equal(asset.extras.generatorVersion, ROCK_VERSION);
    assert.equal(asset.extras.surface, mode);
    assert.match(asset.extras.rights, /No blanket reuse license/);
    assert.deepEqual(asset.extras.parameters, {...first.geometry.params, ...first.ecology.params});
  }
});

test('photo recipes vary paint without changing support and preserve the old recipe', () => {
  const options = {seed:4477, resolution:24, support:SHARED_ROCK_SUPPORT.mode};
  const geometry = generateRockGeometry(options);
  const original = growRockSurface(geometry);
  assert.deepEqual(original, growRockSurface(geometry, {surfaceStyle:'legacy'}));
  const prior = geometry.positions.slice();
  const styles = ['stream-boulder', 'lake-edge', 'silver-mosaic', 'mossy-crevice', 'exposed-ridge'];
  const paints = styles.map(surfaceStyle => growRockSurface(geometry, {surfaceStyle}));
  for (const [i, ecology] of paints.entries()) {
    assert.equal(ecology.params.surfaceStyle, styles[i]);
    assert(ecology.surface.every(v => Number.isFinite(v) && v>=0 && v<=1));
    assert.notDeepEqual(ecology.surface, original.surface);
    if(i) assert.notDeepEqual(ecology.surface, paints[i-1].surface);
  }
  assert.deepEqual(geometry.positions, prior);
  const silver = {surfaceStyle:'silver-mosaic'};
  const fresh = growRockSurface(geometry, {...silver, lichenSize:.8, mossSize:.1, lichenCover:0});
  assert(fresh.fields.lichen.every(x=>x===0));
  assert(fresh.fields.moss.some(x=>x>0));
  const bare = growRockSurface(geometry, {...silver, lichenCover:0, mossCover:0});
  assert.deepEqual(bare.surface, bare.bare);
  const base = growRockSurface(geometry, silver);
  assert.notDeepEqual(growRockSurface(geometry, {...silver,lichenSize:.8}).fields.lichen, base.fields.lichen);
  assert.notDeepEqual(growRockSurface(geometry, {...silver,mossSize:.1}).fields.moss, base.fields.moss);
  assert.deepEqual(growRockSurface(geometry, silver), base);
  assert.throws(()=>growRockSurface(geometry,{surfaceStyle:'unknown'}),RangeError);
});

test('seeded shape families preserve nominal size, distinct silhouettes and shared support', () => {
  const shapes = [['cobble', .28], ['moraine', 2.8], ['crag', 5], ['tuff', 3.6], ['scree', .65]];
  const ratio = new Map();
  function dims(g) { return g.bounds.max.map((v,i)=>v-g.bounds.min[i]); }
  for (const [shape,size] of shapes) for (const seed of [4477,12913]) {
    const opts = {shape,size,seed,support:SHARED_ROCK_SUPPORT.mode};
    const coarse = generateRockGeometry({...opts,resolution:24});
    const fine = generateRockGeometry({...opts,resolution:48});
    assert.deepEqual(fine.positions.subarray(0,coarse.positions.length),coarse.positions);
    assert.deepEqual(fine.bounds,coarse.bounds);
    const [x,y,z] = dims(fine);
    assert(Math.abs(Math.max(x,y,z)-size)<.000012);
    assert.equal(fine.bounds.min[1],0);
    assert(fine.normals.every(Number.isFinite));
    assert(fine.fields.curvature.every(Number.isFinite));
    assert(fine.contact.max.every((v,i)=>v>=fine.contact.min[i]));
    ratio.set(shape,y/Math.max(x,z));
    const rock = {geometry:coarse,ecology:growRockSurface(coarse,{surfaceStyle:'lake-edge'})};
    const glb = encodeRockGLB(rock);
    const v = new DataView(glb.buffer);
    const json = JSON.parse(new TextDecoder().decode(glb.subarray(20,20+v.getUint32(12,true))));
    assert.equal(json.asset.extras.parameters.shape,shape);
    assert.equal(json.asset.extras.parameters.size,size);
    assert.equal(json.asset.extras.parameters.surfaceStyle,'lake-edge');
  }
  assert(ratio.get('crag')>1 && ratio.get('tuff')<.45 && ratio.get('cobble')<.55);
  const original = generateRock(sample);
  assert.deepEqual(original,generateRock({...sample,shape:'boulder'}));
  assert.throws(()=>generateRockGeometry({shape:'not-a-shape'}),RangeError);
  assert.throws(()=>generateRockGeometry({shape:'tuff',size:0}),RangeError);
});
