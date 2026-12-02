import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { records } from './records.mjs';
import {createRecord,readRecord,samePhoto} from './local/observation.mjs';
import {
  artworkStorageKey, comparisonFromQuery, comparisonQuery, defaults, landmarkPoint, overlayPlacement,
  readComparison, selectArtwork
} from './comparison.mjs';

assert.deepEqual(records.map(record => record.id), [
  'taitachugo-inlet', 'puya-clava-herculis', 'woodland-tunnel'
]);

function near(actual, expected, tolerance = 1e-8) {
  for (const [index, value] of actual.entries()) {
    assert.ok(Math.abs(value - expected[index]) < tolerance, [actual, expected].join(' != '));
  }
}

for (const record of records) {
  const { id, reference } = record;
  assert.ok(reference.credit && record.recorded && record.inferred && record.artistic, id);
  assert.equal(selectArtwork(record, new URLSearchParams()).id, record.artworks[0].id);
  const legacy = selectArtwork(record, new URLSearchParams('compare=1'));
  assert.equal(legacy.id, record.legacyArtwork);
  assert.equal(artworkStorageKey(record, legacy), 'taller.field-notebook.v1.' + id);
  assert.equal(new Set(record.artworks.map(artwork => artworkStorageKey(record, artwork))).size, record.artworks.length);
  await access(new URL(reference.src, import.meta.url));

  for (const artwork of record.artworks) {
    const { landmarks } = artwork;
    const geometry = { reference, artwork, landmarks };
    assert.ok(artwork.size.every(dimension => dimension > 0), id);
    await access(new URL(artwork.src, import.meta.url));

    const fitted = overlayPlacement(geometry, defaults);
    if (artwork.mode === 'authored-crop') {
      assert.deepEqual([fitted.x, fitted.y], artwork.crop.slice(0, 2));
      assert.equal(fitted.scale * artwork.size[0], artwork.crop[2]);
    } else {
      const checked = artwork.mode === 'analogue' ? landmarks.slice(0, 2) : landmarks;
      for (const landmark of checked) {
        const photoPosition = landmark.photo.map((coordinate, index) => coordinate * reference.size[index]);
        near(landmarkPoint(landmark, 'artwork', geometry, fitted), photoPosition, artwork.mode === 'registered' ? 6 : 1e-8);
      }
    }
    const landmark = landmarks[0];
    const moved = overlayPlacement(geometry, { ...defaults, x: 10, y: -5 });
    const originalPoint = landmarkPoint(landmark, 'artwork', geometry, fitted);
    const shifted = [originalPoint[0] + reference.size[0] / 10, originalPoint[1] - reference.size[1] / 20];
    near(landmarkPoint(landmark, 'artwork', geometry, moved), shifted);
  }
}

assert.deepEqual(readComparison({ opacity: '', x: '120', y: '-80', zoom: null }), {
  ...defaults, x: 35, y: -35
});
assert.equal(comparisonFromQuery(new URLSearchParams('case=woodland-tunnel')), null);
const adjusted = { view: 'overlay', marks: true, opacity: 43, x: 9, y: 4, zoom: 138 };
const record = records[0];
const query = comparisonQuery(record.id, adjusted, record.artworks[0].id);
assert.equal(query.get('case'), record.id);
assert.equal(query.get('art'), record.artworks[0].id);
assert.equal(selectArtwork(record, query, record.legacyArtwork).id, record.artworks[0].id);
assert.deepEqual(comparisonFromQuery(query), adjusted);

const localPhoto = {width:960,height:540,sha256:'a'.repeat(64)};
const localArt = {...localPhoto,sha256:'b'.repeat(64)};
const landmark = {x:.52,y:.25,note:'Far bank'};
const observation = createRecord({recorded:'Near reeds'},localPhoto,landmark);
const localComparison = {...localArt,mode:'overlay',opacity:42};
const comparisonRecord = createRecord(observation.notes,localPhoto,landmark,observation.id,{
  ...localComparison,filename:'ignored.webp',pixels:'ignored',exif:'ignored'
});
const points = [landmark,{x:.7,y:.3,note:'Boulder'},{x:.61,y:.71,note:'Reed fringe'}];
const transect = createRecord(observation.notes,localPhoto,points,observation.id,localComparison);
assert.deepEqual(transect.landmark,landmark);
assert.deepEqual(readRecord(JSON.stringify(transect)).landmarks,points);
assert.throws(() => readRecord(JSON.stringify({...transect,landmarks:[landmark,{x:-.1,y:.2}]})),/invalid/);
assert.throws(() => readRecord(JSON.stringify({...transect,landmarks:'ridge'})),/invalid/);
assert.deepEqual(comparisonRecord.comparison,localComparison);
assert.deepEqual(readRecord(JSON.stringify(comparisonRecord)),comparisonRecord);
assert.deepEqual(readRecord(JSON.stringify(observation)),observation);
const {id,...withoutId} = observation;
const reopened = readRecord(JSON.stringify(withoutId));
assert.notEqual(reopened.id,id);
assert.deepEqual(reopened.landmark,landmark);
assert.ok(samePhoto(comparisonRecord.comparison,localArt));
assert.ok(!samePhoto(comparisonRecord.comparison,localPhoto));
for (const comparison of [{...localComparison,opacity:101},{...localComparison,mode:'crop'},{...localComparison,width:0}]) {
  assert.throws(() => readRecord(JSON.stringify({...comparisonRecord,comparison})), /invalid/);
}
console.log('Curated comparison geometry and links, local v1 record upgrades, exact image matching and comparison metadata passed.');
