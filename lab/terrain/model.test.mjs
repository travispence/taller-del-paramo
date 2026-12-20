import test from 'node:test';
import assert from 'node:assert/strict';
import { looks, style, title, shapeKey, preset, readPreset, worldPool, originalGround, mappedLevels,
  withLakeOffset, sameSettings, appliedLevels } from './model.mjs';
import { lakeCatalog } from './lake-editor.mjs';

const view = { site: 'ridge', mode: 'walk', sky: 'golden', x: 6244, y: 1006.79, z: -3104, heading: -1.85, pitch: -.14 };

test('looks keep the physical terrain while resetting visual overrides', () => {
  const edits = { ...style('pixel'), fold: 31, grass: 0 };
  for (const id of Object.keys(looks)) {
    const next = style(id, edits);
    assert.equal(shapeKey(next), shapeKey(edits));
    assert.equal(next.fold,31);
    assert.equal(next.grass, style(id).grass);
    assert.match(title(next), /edited/);
    assert.equal(title(style(id)), looks[id].name);
  }
  assert.deepEqual([style('original').source, style('original').mix], ['aerial', 100]);
  assert.equal(edits.grass, 0);
});

test('portable presets are independent snapshots of physical, material and camera state', () => {
  const edit = { ...style('painted'), fold: 30, wet: -30, trees: 0 };
  const p = preset('  Páramo · tarde  ', edit, { ...view, walkVelocityX: 5 });
  edit.fold = 0;
  assert.equal(p.name, 'Páramo · tarde');
  assert.equal(p.settings.fold, 30);
  assert.deepEqual(p.view, view);
  const copy = readPreset(JSON.parse(JSON.stringify(p)));
  assert.deepEqual(copy, p);
  copy.settings.ink = 0;
  assert.notEqual(p.settings.ink, copy.settings.ink);
});

test('reject invalid input before it reaches the renderer or movement controller', () => {
  const p = preset('Test', style('original'), view);
  for (const invalid of [null, [], { ...p, format: 'other' }, { ...p, version: 2 }, { ...p, name: '  ' },
    { ...p, name: 'a'.repeat(49) }, { ...p, settings: {} }, { ...p, view: null }]) {
    assert.throws(() => readPreset(invalid));
  }
  for (const changes of [{ style: 'toString' }, { source: 'custom' }, { broad: Infinity },
    { pixels: 0 }, { rock: -101 }, { ink: '90' }, { fold: 1.5 }, { trees: 102 }]) {
    assert.throws(() => readPreset({ ...p, settings: { ...p.settings, ...changes } }));
  }
  for (const changes of [{ x: 9941 }, { z: -9900 }, { y: NaN }, { mode: 'free' },
    { site: '__proto__' }, { pitch: 2 }, { heading: 4 }, { sky: 'night' }]) {
    assert.throws(() => readPreset({ ...p, view: { ...view, ...changes } }));
  }
});

test('compare original ground preserves edits, and older presets keep the original terrain', () => {
  const edited = { ...style('painted'), wet: -32, broad: 86, streams: false };
  const baseline = originalGround(edited);
  assert.deepEqual(baseline, { ...mappedLevels(edited), trails: false, lakes: false });
  assert.equal(edited.trails, true);
  assert.notEqual(shapeKey(edited), shapeKey(baseline));
  assert.equal(shapeKey(style('facets', edited)), shapeKey(edited));
  const p = preset('Shore walk', edited, { ...view, site: 'zharos' });
  assert.deepEqual(readPreset(p).settings, edited);
  delete p.settings.lakes;
  assert.throws(() => readPreset(p));
  delete p.settings.trails;
  delete p.settings.streams;
  delete p.settings.lakeOffsets;
  assert.deepEqual(readPreset(p).settings, baseline);
  assert.throws(() => preset('Bad', { ...edited, trails: 'false' }, view));
});

test('lake levels survive presets and style changes, and remain local to fitted lakes', () => {
  const initial = style('facets');
  const first = withLakeOffset(initial.lakeOffsets, 4554, 7.3);
  const edit = { ...initial, lakeOffsets:withLakeOffset(first, 1477, -9.5) };
  const record = preset('Banks', edit, { ...view, site:'charco', lakeId:1477 });
  assert.equal(readPreset(record).view.lakeId,1477);
  assert.deepEqual(readPreset(record).settings,edit);
  assert.deepEqual(initial.lakeOffsets,{2844:-30});
  assert.deepEqual(withLakeOffset(edit.lakeOffsets, 1477, 0), first);
  assert.deepEqual(edit.lakeOffsets,{2844:-30,1477:-9.5,4554:7.3});
  assert.equal(sameSettings(readPreset(record).settings,edit),true);
  assert.equal(sameSettings({lakeOffsets:first},edit),false);
  assert.ok(sameSettings({ ...edit, lakeOffsets:{4554:7.3,1477:-9.5,2844:-30} },edit));
  assert.deepEqual(appliedLevels(style('painted',edit)),edit.lakeOffsets);
  assert.equal(shapeKey(mappedLevels(edit)),shapeKey(edit));
  assert.equal(sameSettings(mappedLevels(edit),edit),false);
  assert.deepEqual(appliedLevels({...edit,lakes:false}),{});
  for (const lakeOffsets of [null,[],{1:50.1},{2:-51},{2:NaN},{3:.01},{3:'5'},{0:2},{'01':-3},{name:2}]) {
    assert.throws(()=>preset('Invalid level',{...edit,lakeOffsets},view));
  }
  assert.throws(()=>preset('Bad selection', edit, { ...view, lakeId:'1477' }));
  delete record.settings.lakeOffsets;
  record.settings.charcoLevel = -35;
  record.settings.zharosLevel = -13;
  assert.deepEqual(readPreset(record).settings.lakeOffsets,{2844:-35,4710:-13});
  for (const change of [{charcoLevel:1},{charcoLevel:-46},{zharosLevel:-26},{zharosLevel:'-5'}]) {
    assert.throws(()=>preset('Invalid level',{...record.settings,...change},view));
  }
  delete record.settings.charcoLevel;
  delete record.settings.zharosLevel;
  assert.deepEqual(readPreset(record).settings,mappedLevels(edit));
});

test('the lake list disambiguates repeated and missing names and keeps the original elevation', () => {
  const catalog = lakeCatalog([
    { sourceId:12, name:'Laguna Negra', waterLevel:4020, mappedLevel:4017 },
    { sourceId:13, name:'Laguna Negra', waterLevel:4123.5 },
    { sourceId:15, name:null, waterLevel:4000 },
  ]);
  assert.deepEqual([...catalog.values()].map(lake => lake.label),['Laguna Negra · 12','Laguna Negra · 13','Unnamed lake · 15']);
  assert.equal(catalog.get(12).level,4017);
  assert.equal(catalog.get(13).level,4123.5);
});

test('split views share equal shapes and keep the unchanged side across rebuilds and failures', async () => {
  let count = 0, disposed = 0;
  const worlds = worldPool(async coefficients => {
    if (coefficients.fold === 7) throw Error('failed build');
    assert.ok(++count - disposed <= 2);
    return { coefficients, dispose() { disposed++; } };
  });
  const pin = style('original');
  const a = await worlds.prepare(pin);
  assert.equal(a, await worlds.prepare(style('painted')));
  for (let n=-500;n<=500;n++) {
    const next = { ...pin, lakeOffsets:withLakeOffset(pin.lakeOffsets,4554,n/10) };
    assert.equal(worlds.get(next),a);
    assert.equal(await worlds.prepare(next,pin),a);
  }
  assert.equal(count, 1);
  const b = { ...pin, fold: 8 };
  await worlds.prepare(b, pin);
  const c = { ...pin, fold: 9 };
  await worlds.prepare(c, pin);
  assert.equal(worlds.get(pin), a);
  assert.equal(worlds.get(b), undefined);
  assert.equal(disposed, 1);
  await assert.rejects(worlds.prepare({ ...pin, fold: 7 }, c));
  assert.equal(worlds.get(c).coefficients.fold, 9);
  worlds.dispose();
  assert.equal(count, disposed);
});
