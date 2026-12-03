import {rockColors} from './rock.mjs';

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const ARRAY_BUFFER = 34962;
const ELEMENT_ARRAY_BUFFER = 34963;
const FLOAT = 5126;
const UNSIGNED_SHORT = 5123;
const align = (size) => Math.ceil(size / 4) * 4;

/** Encode a rock stage as portable glTF 2.0 with embedded version and recipe. */
export function encodeRockGLB(rock, mode = 'surface', {habitat = false} = {}) {
  const {geometry, ecology} = rock;
  const {positions, normals, indices, bounds, version} = geometry;
  const colors = rockColors(rock, mode);
  const views = [
    [positions, ARRAY_BUFFER],
    [normals, ARRAY_BUFFER],
    [colors, ARRAY_BUFFER],
    [indices, ELEMENT_ARRAY_BUFFER],
  ];
  if (habitat) {
    const mask = new Float32Array(ecology.fields.moss.length * 2);
    for (let i = 0; i < ecology.fields.moss.length; i++) {
      mask[i*2] = ecology.fields.moss[i];
      mask[i*2+1] = geometry.fields.joint[i];
    }
    views.push([mask, ARRAY_BUFFER]);
  }
  let binaryLength = 0;
  const bufferViews = views.map(([array, target]) => {
    const bufferView = {buffer: 0, byteOffset: binaryLength, byteLength: array.byteLength, target};
    binaryLength += align(array.byteLength);
    return bufferView;
  });
  const count = positions.length / 3;
  const diagnostic = !['bare', 'surface', 'shape'].includes(mode);
  const doc = {
    asset: {version: '2.0', generator: `Taller del Páramo / rock-surface ${version}`, extras: {
      study: 'Cajas boulder surface',
      generatorVersion: version,
      parameters: {...geometry.params, ...ecology.params},
      surface: mode,
      provenance: 'Procedural visual study. Lithology, organisms, wetness and dimensions are hypothetical.',
      rights: 'No blanket reuse license. Contact the project owner for permissions. No field photograph is embedded.',
    }},
    scene: 0,
    scenes: [{nodes: [0]}],
    nodes: [{mesh: 0, name: `Boulder seed ${geometry.params.seed}`, extras: {
      // Node-local indices, with the same transform as the visible stone.
      collider: {type:'trimesh', mesh:0, primitive:0},
    }}],
    meshes: [{primitives: [{attributes: {POSITION: 0, NORMAL: 1, COLOR_0: 2}, indices: 3, material: 0}]}],
    materials: [{
      name: mode,
      pbrMetallicRoughness: {baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: 0.92},
      ...(diagnostic ? {extensions: {KHR_materials_unlit: {}}} : {}),
    }],
    buffers: [{byteLength: binaryLength}],
    bufferViews,
    accessors: [
      {bufferView: 0, componentType: FLOAT, count, type: 'VEC3', min: bounds.min, max: bounds.max},
      {bufferView: 1, componentType: FLOAT, count, type: 'VEC3'},
      {bufferView: 2, componentType: FLOAT, count, type: 'VEC3'},
      {bufferView: 3, componentType: UNSIGNED_SHORT, count: indices.length, type: 'SCALAR'},
    ],
  };
  if (habitat) {
    doc.meshes[0].primitives[0].attributes._MOSS_JOINT = 4;
    doc.accessors.push({bufferView:4, componentType:FLOAT, count, type:'VEC2'});
  }
  if (diagnostic) doc.extensionsUsed = ['KHR_materials_unlit'];
  const json = new TextEncoder().encode(JSON.stringify(doc));
  const jsonLength = align(json.byteLength);
  const binStart = 20 + jsonLength + 8;
  const result = new Uint8Array(binStart + binaryLength);
  const data = new DataView(result.buffer);
  data.setUint32(0, GLB_MAGIC, true);
  data.setUint32(4, 2, true);
  data.setUint32(8, result.byteLength, true);
  data.setUint32(12, jsonLength, true);
  data.setUint32(16, JSON_CHUNK, true);
  result.fill(0x20, 20, 20 + jsonLength);
  result.set(json, 20);
  data.setUint32(20 + jsonLength, binaryLength, true);
  data.setUint32(24 + jsonLength, BIN_CHUNK, true);
  for (const [i, [array]] of views.entries()) {
    const offset = binStart + bufferViews[i].byteOffset;
    for (let j = 0; j < array.length; j++) {
      if (array instanceof Float32Array) data.setFloat32(offset + j * 4, array[j], true);
      else data.setUint16(offset + j * 2, array[j], true);
    }
  }
  return result;
}
