import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { records } from './records.mjs';
import {
  comparisonFromQuery, comparisonQuery, defaults, landmarkPoint, overlayPlacement, readComparison
} from './comparison.mjs';

assert.deepEqual(records.map(record => record.id), [
  'taitachugo-inlet', 'puya-clava-herculis', 'woodland-tunnel'
]);

function near(actual, expected) {
  for (const [index, value] of actual.entries()) {
    assert.ok(Math.abs(value - expected[index]) < 1e-8, [actual, expected].join(' != '));
  }
}

for (const record of records) {
  const { id, reference, artwork, landmarks } = record;
  assert.ok(reference.credit && record.recorded && record.inferred && record.artistic, id);
  for (const image of [reference, artwork]) {
    assert.ok(image.size.every(dimension => dimension > 0), id);
    await access(new URL(image.src, import.meta.url));
  }

  const fitted = overlayPlacement(record, defaults);
  for (const landmark of artwork.mode === 'trace' ? landmarks : landmarks.slice(0, 2)) {
    const photoPosition = landmark.photo.map((coordinate, index) => coordinate * reference.size[index]);
    near(landmarkPoint(landmark, 'artwork', record, fitted), photoPosition);
  }

  const landmark = landmarks[0];
  const moved = overlayPlacement(record, { ...defaults, x: 10, y: -5 });
  const originalPoint = landmarkPoint(landmark, 'artwork', record, fitted);
  const shifted = [originalPoint[0] + reference.size[0] / 10, originalPoint[1] - reference.size[1] / 20];
  near(landmarkPoint(landmark, 'artwork', record, moved), shifted);
}

assert.deepEqual(readComparison({ opacity: '', x: '120', y: '-80', zoom: null }), {
  ...defaults, x: 35, y: -35
});
assert.equal(comparisonFromQuery(new URLSearchParams('case=woodland-tunnel')), null);
const adjusted = { view: 'overlay', marks: true, opacity: 43, x: 9, y: 4, zoom: 138 };
const query = comparisonQuery('woodland-tunnel', adjusted);
assert.equal(query.get('case'), 'woodland-tunnel');
assert.deepEqual(comparisonFromQuery(query), adjusted);
console.log('Three records, local image paths, native and paired crop alignment, bounds and link round trip passed.');
