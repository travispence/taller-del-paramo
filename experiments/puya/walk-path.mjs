export const seconds = 16;
export const samplesPerSecond = 60;
export const lastSample = seconds * samplesPerSecond;
export const comparisonHeight = 540;
export const verticalFov = 52;
const verticalScale = 1 / Math.tan(verticalFov * Math.PI / 360);
export const policies = ['full', 'distance', 'projected'];

export const trail = z => .31 * Math.sin(z * .61) + .054 * z;
export function terrainY(x, z) {
  const edge = Math.min(1, Math.abs(x - trail(z)) / 2.2);
  return .05 * Math.sin(z * .89) + edge * (.18 * Math.sin(x * .85 + z * .26) + .046 * Math.cos(x * 3.2 - z * 1.35));
}

const placements = [
  { seed: 2611, z: .08, side: 1.17, azimuth: 30 },
  { seed: 7319, z: -3.31, side: -1.3, azimuth: 113 },
  { seed: 1841, z: -6.42, side: 1.4, azimuth: 234, flowering: 1 }
];
export const specimens = placements.map(specimen => {
  const { side, z } = specimen;
  const x = trail(z) + side;
  return { ...specimen, x, y: terrainY(x, z) };
});

export const routes = {
  trail: { carriage: 0, look: .16, length: 12.5 },
  edge: { carriage: -.54, look: .43, length: 11.8 }
};

const nowWithinPass = sample => Math.max(0, Math.min(lastSample, sample)) / lastSample;
export function cameraAt(sample, route = 'trail') {
  const { carriage, look, length } = routes[route];
  const progress = (1 - Math.cos(2 * Math.PI * nowWithinPass(sample))) / 2;
  const z = 5.25 - progress * length;
  const x = trail(z) + carriage + .015 * Math.sin(progress * 55);
  const y = terrainY(x, z) + 1.52 + .024 * Math.cos(progress * 113);
  const targetZ = z - 4.25;
  const targetX = trail(targetZ) + carriage * .44 + look + .33 * Math.sin(progress * 8.2);
  return { eye: [x, y, z], target: [targetX, terrainY(targetX, targetZ) + 1.52, targetZ] };
}

export function headMeasurement({ eye, target }, specimen) {
  const vector = target.map((coordinate, index) => coordinate - eye[index]);
  const length = Math.hypot(...vector);
  const forward = vector.map(coordinate => coordinate / length);
  // Y is the camera's reference up axis. Remove the view-direction component.
  const upLength = Math.hypot(forward[0], forward[2]);
  const up = [-forward[0] * forward[1] / upLength, upLength, -forward[2] * forward[1] / upLength];
  const planeY = height => {
    const relative = [specimen.x - eye[0], specimen.y + height - eye[1], specimen.z - eye[2]];
    const depth = relative.reduce((sum, coordinate, index) => sum + forward[index] * coordinate, 0);
    if (depth <= .08) return null;
    const vertical = relative.reduce((sum, coordinate, index) => sum + up[index] * coordinate, 0);
    return vertical / depth * verticalScale;
  };
  const top = planeY(1.43);
  const shoulder = planeY(.965);
  const pixels = top === null || shoulder === null ? 0 : Math.abs(top - shoulder) * comparisonHeight / 2;
  const distance = Math.hypot(specimen.x - eye[0], specimen.y + 1.19 - eye[1], specimen.z - eye[2]);
  return { pixels, distance };
}

export function chooseDetail(policy, previous, { pixels, distance }) {
  if (policy === 'full') return 'full';
  if (policy === 'distance') return distance <= (previous === 'full' ? 4.2 : 3.3) ? 'full' : 'mid';
  return pixels >= (previous === 'full' ? 56 : 70) ? 'full' : 'mid';
}

export function scheduleWalk(route, policy) {
  const previous = specimens.map(() => 'mid');
  const changes = [];
  const frames = Array.from({ length: lastSample + 1 }, (_, sample) => {
    const camera = cameraAt(sample, route);
    const measurements = specimens.map(specimen => headMeasurement(camera, specimen));
    const detail = measurements.map((measurement, index) => {
      const next = chooseDetail(policy, previous[index], measurement);
      if (sample && next !== previous[index]) {
        changes.push({ sample, seed: specimens[index].seed, detail: next, ...measurement });
      }
      previous[index] = next;
      return next;
    });
    return { camera, measurements, detail };
  });
  return { frames, changes };
}
