// Build a sparse list of affected vertices per lake, once. Adjacent basins
// can share vertices, so each buffer keeps its own high precision sum of the
// displacements. No queries, mesh creation or normal rebuilds in a drag.
function upload(attribute, start, count) {
  // Invisible chunks may receive hundreds of updates before Three uploads
  // them. Coalesce the dirty span instead of retaining every pointer event.
  const range = attribute.updateRanges[0];
  if (range) {
    const end = Math.max(range.start+range.count, start+count);
    range.start = Math.min(range.start,start);
    range.count = end-range.start;
  } else attribute.addUpdateRange(start,count);
  attribute.needsUpdate = true;
}

export function liveLakes(world, field) {
  const { lakes } = world;
  const changes = lakes.map(() => new Set());
  const base = lakes.map(lake => lake.waterLevel);
  const mapped = lakes.map(lake => lake.mappedLevel ?? lake.waterLevel);
  const applied = new Float64Array(lakes.length);
  let previous, revision = 0;
  const bind = (position, { lakeUv, lift, skirt } = {}) => {
    const groups = new Map();
    const values = position.array, stride = position.itemSize;
    // For a static instance, displace only the translation in column four.
    const origin = stride===16 ? 12 : 0;
    const initial = new Float32Array(position.count);
    let i;
    function add(id, weight) {
      if (!weight) return;
      let group = groups.get(id);
      if (!group) {
        group = { indices:[], weights:[] };
        groups.set(id,group);
      }
      // The same lake can affect two or three corners of this triangle.
      const k = group.indices.length-1;
      if (k>=0 && group.indices[k]===i) group.weights[k] += weight;
      else {
        group.indices.push(i);
        group.weights.push(weight);
      }
    }
    for (i=0; i<position.count; i++) {
      const k = stride*i+origin;
      initial[i] = values[k+1];
      if (skirt && initial[i] < -1000) continue;
      if (lakeUv) add(Math.floor(lakeUv.getZ(i)*lakes.length),1);
      else field.sample(values[k],values[k+2],add);
    }
    if (!groups.size) return () => {};
    const sums = new Float64Array(position.count);
    const unbind = [];
    for (const [id,group] of groups) {
      const indices = new Uint32Array(group.indices), weights = new Float32Array(group.weights);
      const from = indices[0], span = indices[indices.length-1]-from+1;
      function move(delta) {
        for (let j=0; j<indices.length; j++) {
          const k = indices[j];
          sums[k] += delta*weights[j];
          values[stride*k+origin+1] = initial[k]+sums[k];
          if (lift) lift.array[k] = sums[k];
        }
        upload(position,from*stride,span*stride);
        if (lift) upload(lift,from,span);
      }
      changes[id].add(move);
      if (applied[id]) move(applied[id]);
      unbind.push(()=>changes[id].delete(move));
    }
    groups.clear(); // The compact typed arrays now own the data.
    return () => { for (const release of unbind) release(); };
  };

  // The game builds geometry and placements in its own fixed frame. Only
  // expose shifted queries to Taller, so newly generated plants and walking
  // detail will receive the same offset exactly once.
  for (const key of ['sampleBase','sampleHeight','sampleWaterLevel']) {
    const sample = world[key];
    world[key] = (x,z) => {
      const y = sample(x,z);
      return y === undefined ? undefined : y + field.sample(x,z);
    };
  }
  const gridToWorld = world.gridToWorld;
  world.gridToWorld = (x,y,h) => {
    const point = gridToWorld(x,y,h);
    if (h===undefined) point.y += field.sample(point.x,point.z);
    return point;
  };
  for (const [i,lake] of lakes.entries()) lake.mappedLevel = mapped[i];
  function set(offsets) {
    if (previous === offsets) return;
    previous = offsets;
    for (let i=0; i<lakes.length; i++) {
      const lake = lakes[i];
      const target = Math.round((mapped[i]+(offsets[lake.sourceId] ?? 0))*10)/10;
      const shift = target-base[i], delta = shift-applied[i];
      if (!delta) continue;
      applied[i] = shift;
      field.move(i,delta);
      lake.level = lake.waterLevel = target;
      lake.worldY = target-world.baseElevation;
      for (const move of changes[i]) move(delta);
      revision++;
    }
  }
  return { bind, set, field, get revision() { return revision; } };
}

// Local grass, gravel and reeds arrive in new batches during travel. Move
// each instance at its root, retaining the plant's shape and original pose.
// The game may replace the contents of an existing batch between frames.
export function livePlacements(levels) {
  const batches = new WeakMap();
  return function update(mesh) {
    const matrix = mesh.instanceMatrix;
    if (!matrix || !mesh.count) return;
    let poses = batches.get(matrix);
    if (poses && poses.version===matrix.version && poses.revision===levels.revision && poses.count===mesh.count) return;
    if (!poses) {
      poses = { count:0, original:new Float32Array(matrix.count), drawn:new Float32Array(matrix.count),
        coordinates:new Float32Array(5*matrix.count) };
      batches.set(matrix,poses);
    }
    const data = matrix.array;
    const movedRoots = poses.version!==matrix.version;
    let moved = false;
    for (let i=0, j=13; i<mesh.count; i++, j+=16) {
      if (movedRoots || i>=poses.count) {
        levels.field.locate(data[j-1],data[j+1],poses.coordinates,i*5);
        if (i>=poses.count || data[j]!==poses.drawn[i]) poses.original[i] = data[j];
      }
      const y = Math.fround(poses.original[i]+levels.field.interpolate(poses.coordinates,i*5));
      if (y!==data[j]) moved = true;
      poses.drawn[i] = data[j] = y;
    }
    if (moved) matrix.needsUpdate = true;
    poses.version = matrix.version;
    poses.revision = levels.revision;
    poses.count = mesh.count;
  };
}
