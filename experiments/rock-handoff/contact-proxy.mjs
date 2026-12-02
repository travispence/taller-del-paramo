import assert from 'node:assert/strict';
import {generateRockGeometry} from '../../lab/rock-surface/rock.mjs';

// One local-space recipe is shared by both visual tiers. An opt-in consumer
// supplies the exact specimen seed, rounding and jointDepth from the GLB.
export const CONTACT_RESOLUTION = 48;
export function buildContactProxy(THREE, specimen) {
  const {positions, indices, params} = generateRockGeometry({...specimen, resolution: CONTACT_RESOLUTION});
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingBox();
  return {geometry, params};
}

const step = 0.06;
const halfGrid = 30;
const side = halfGrid * 2 + 1;
const edgeRadius = 0.12;
const supportEpsilon = 1e-6;
const round = value => Number(value.toFixed(5));
const zones = ['inside', 'edge', 'outside'];
const offsets = [];
for (let row = -2; row <= 2; row++) {
  for (let col = -2; col <= 2; col++) {
    if ((row * row + col * col) * step * step <= edgeRadius ** 2) offsets.push([row, col]);
  }
}

export function contactPlacement(THREE, {center, yaw, scale, burial}) {
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(center[0], center[1] - burial, center[2]),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(...scale),
  );
  matrix.elements = matrix.elements.map(Math.fround);
  return matrix;
}

function contactAt(geometry, placement, matrix, createRockSurface) {
  const pair = createRockSurface({nx: 8, ny: 8, cell: 40});
  pair.add(geometry, matrix, {geometry, matrix});
  return {
    height: (x, z) => pair.heightAt(x, z, placement.center[1]) - placement.center[1],
    upwardFaces: pair.itemsNear(placement.center[0], placement.center[2], 0)[0].faces.length,
  };
}

function rangeProbe(placement, {height}) {
  const [x, , z] = placement.center;
  const heights = new Float64Array(side * side);
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const top = height(x + (col - halfGrid) * step, z + (row - halfGrid) * step);
      if (Math.min(row, col, side - row - 1, side - col - 1) < edgeRadius / step) {
        assert.ok(top <= supportEpsilon, 'The sampled rock footprint needs more space around its edges');
      }
      heights[row * side + col] = top;
    }
  }
  return heights;
}

function referenceZone(heights, row, col) {
  let supports = 0;
  for (const [dz, dx] of offsets) {
    const y = row + dz, x = col + dx;
    if (y >= 0 && y < side && x >= 0 && x < side && heights[y * side + x] > supportEpsilon) supports++;
  }
  if (!supports) return 'outside';
  return supports === offsets.length ? 'inside' : 'edge';
}

function compareFields(reference, proxy) {
  const measured = Object.fromEntries(zones.map(zone => [zone, {
    samples: 0, referenceOnly: 0, proxyOnly: 0, highestSingleSupportMeters: 0, deltas: [],
  }]));
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const i = row * side + col;
      const shared = measured[referenceZone(reference, row, col)];
      const referenceTop = reference[i], proxyTop = proxy[i];
      const referenceSupport = referenceTop > supportEpsilon, proxySupport = proxyTop > supportEpsilon;
      shared.samples++;
      if (referenceSupport && proxySupport) shared.deltas.push(Math.abs(referenceTop - proxyTop));
      if (referenceSupport !== proxySupport) {
        shared[referenceSupport ? 'referenceOnly' : 'proxyOnly']++;
        shared.highestSingleSupportMeters = Math.max(shared.highestSingleSupportMeters, referenceTop, proxyTop);
      }
    }
  }
  return Object.fromEntries(zones.map(zone => {
    const {deltas, ...line} = measured[zone];
    deltas.sort((a, b) => a - b);
    const bothSupport = deltas.length;
    return [zone, {
      ...line, highestSingleSupportMeters: round(line.highestSingleSupportMeters), bothSupport,
      neitherSupport: line.samples - bothSupport - line.referenceOnly - line.proxyOnly,
      commonTopP95Meters: bothSupport ? round(deltas[Math.ceil(bothSupport * .95) - 1]) : null,
      commonTopMaxMeters: bothSupport ? round(deltas[bothSupport - 1]) : null,
    }];
  }));
}

function walkEdge({createPilot, advancePilot}, surface, floor, x, z) {
  const dt = .05;
  const stride = 1.65 * 2 * dt;
  const startX = x + stride / Math.SQRT2, startZ = z + stride / Math.SQRT2;
  const pilot = createPilot();
  Object.assign(pilot, {x: startX, z: startZ, heading: -Math.PI / 4, mode: 'walk'});
  advancePilot(pilot, {forward: 1, guided: true}, dt, {
    width: 320, depth: 320, sampleHeight: (u, v) => floor + surface.height(u, v), sampleWater: () => false,
  });
  return {startSupportMeters: round(surface.height(startX, startZ)), blocked: pilot.walkingBlocked,
    traveledMeters: round(Math.hypot(pilot.x - startX, pilot.z - startZ))};
}

export async function evaluateContactProxy({THREE, loader, createRockSurface, motion, assets, recipes, firstPlacement}) {
  const placements = {
    original: firstPlacement,
    rotated: {center: [18, 240, -9], yaw: -1.11, scale: [1.14, .91, .77], burial: .15},
  };
  const tests = {};
  let pointOfInterest;
  for (const [name, options] of Object.entries(recipes)) {
    const candidate = buildContactProxy(THREE, options);
    const references = Object.fromEntries(await Promise.all(['coarse', 'fine'].map(async tier => {
      const {scene} = await loader.parseAsync(assets.get(`${name}-${tier}.glb`).buffer, '');
      const mesh = scene.children[0];
      mesh.geometry.computeBoundingBox();
      mesh.material.dispose();
      return [tier, mesh.geometry];
    })));
    assert.equal(candidate.geometry.boundingBox.min.y, 0);
    tests[name] = {recipe: candidate.params, pivot: [0, 0, 0], bounds: {
      min: candidate.geometry.boundingBox.min.toArray(), max: candidate.geometry.boundingBox.max.toArray(),
    }, triangles: candidate.geometry.index.count / 3, placements: {}};
    for (const [position, spec] of Object.entries(placements)) {
      const matrix = contactPlacement(THREE, spec);
      const surfaces = Object.fromEntries(
        Object.entries({...references, proxy: candidate.geometry}).map(([key, geom]) => [key, contactAt(geom, spec, matrix, createRockSurface)]),
      );
      const proxy = rangeProbe(spec, surfaces.proxy);
      tests[name].placements[position] = {
        upwardFaces: surfaces.proxy.upwardFaces,
        comparedTo: Object.fromEntries(Object.keys(references).map(tier => [tier, compareFields(rangeProbe(spec, surfaces[tier]), proxy)])),
      };
      if (options.seed === 4477 && position === 'original') {
        const [x, z] = [13.66, 11.66];
        pointOfInterest = {x, z, outcomes: Object.fromEntries(Object.entries(surfaces).map(([key, surface]) => [
          key, {topAboveGroundMeters: round(surface.height(x, z)), walk: walkEdge(motion, surface, spec.center[1], x, z)},
        ]))};
      }
    }
    for (const geometry of [...Object.values(references), candidate.geometry]) geometry.dispose();
  }
  assert.equal(pointOfInterest.outcomes.coarse.topAboveGroundMeters, 0);
  assert.ok(pointOfInterest.outcomes.fine.topAboveGroundMeters > .95);
  assert.equal(pointOfInterest.outcomes.coarse.walk.blocked, false);
  assert.equal(pointOfInterest.outcomes.fine.walk.blocked, true);
  return {resolution: CONTACT_RESOLUTION, grid: {side, step, edgeRadius, supportEpsilon}, placements, pointOfInterest, tests};
}
