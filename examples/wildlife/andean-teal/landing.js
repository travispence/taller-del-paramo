// Distances are metres in the teal rig (+X forward, +Y up, water at Y=0).
// These art-directed offsets are separate from the GLB's local pose.
export function landingPath(time, duration) {
  const u = Math.max(0, Math.min(time / duration, 1));
  const descent = Math.min(u / 0.87, 1);
  return {
    x: -0.34 * (1 - u) ** 2,
    y: 0.21 * (1 - descent) ** 2,
  };
}

// Find the first water-plane crossing of a posed foot. Sample forwards to
// bracket the event, then bisect it so seeking and real-time playback agree.
export function firstWaterContact(duration, sampleFoot) {
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    let high = duration * i / steps;
    if (sampleFoot(high).y > 0) continue;
    let low = Math.max(0, duration * (i - 1) / steps);
    for (let n = 0; n < 9; n++) {
      const mid = (low + high) / 2;
      if (sampleFoot(mid).y > 0) low = mid;
      else high = mid;
    }
    const { x, z } = sampleFoot(high);
    return { time: high, x, z };
  }
  return null;
}

export function landingFootContacts(root, duration, poseAt) {
  return ['Left foot', 'Right foot'].map(name => {
    const foot = root.getObjectByName(name);
    return firstWaterContact(duration, time => {
      poseAt(time);
      foot.updateWorldMatrix(true, true);
      let lowest = { x: 0, y: Infinity, z: 0 };
      for (const mesh of foot.children) {
        const m = mesh.matrixWorld.elements;
        const vertices = mesh.geometry.attributes.position;
        for (let i = 0; i < vertices.count; i++) {
          const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
          const worldY = m[1] * x + m[5] * y + m[9] * z + m[13];
          if (worldY < lowest.y) {
            lowest = { x: m[0] * x + m[4] * y + m[8] * z + m[12],
              y: worldY, z: m[2] * x + m[6] * y + m[10] * z + m[14] };
          }
        }
      }
      return lowest;
    });
  });
}
