import * as THREE from '../../vendor/three/three.module.js';
import { growEstrellascochaPuyaDetailV1, growPlant } from '../../scripts/plant_lsystem3d_plants.mjs';
import { random } from '../../scripts/plant_lsystem3d.mjs';
import { renderGeometry } from './render.mjs';
import { specimens, terrainY, trail, verticalFov } from './walk-path.mjs';

function forestGround() {
  const floor = new THREE.PlaneGeometry(39, 42, 76, 92);
  floor.rotateX(-Math.PI / 2);
  floor.translate(0, 0, -11);
  const position = floor.attributes.position;
  const rng = random(3906);
  const mud = new THREE.Color('#3e4332');
  const moss = new THREE.Color('#626c42');
  const track = new THREE.Color('#958d6e');
  const grain = new THREE.Color();
  const colours = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i);
    const distance = Math.abs(x - trail(z));
    const roughness = .54 + .27 * Math.cos(x * 1.31 + z * .79) + .17 * Math.sin(z * 2.3 - x * 1.4);
    const wear = THREE.MathUtils.smoothstep(.96 + .08 * Math.sin(z * 1.3) - distance, 0, .57);
    grain.copy(mud).lerp(moss, roughness).lerp(track, wear).multiplyScalar(.82 + .34 * rng());
    position.setY(i, terrainY(x, z));
    colours.push(grain.r, grain.g, grain.b);
  }
  floor.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  floor.computeVertexNormals();
  const ground = new THREE.Mesh(floor, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  return ground;
}

function scatter(geometry, placements, material) {
  const instances = new THREE.InstancedMesh(geometry, material, placements.length);
  const object = new THREE.Object3D();
  for (const [i, { x, y, z, scale, yaw, color }] of placements.entries()) {
    object.position.set(x, y, z);
    object.rotation.y = yaw;
    object.scale.set(...scale);
    object.updateMatrix();
    instances.setMatrixAt(i, object.matrix);
    if (color) instances.setColorAt(i, new THREE.Color(color));
  }
  instances.instanceMatrix.needsUpdate = true;
  instances.receiveShadow = true;
  return instances;
}

function trailCover(scene) {
  const rng = random(230557);
  const samples = (count, nearPath, palette, size) => Array.from({ length: count }, () => {
    const z = -31 + 39 * rng();
    const side = rng() < .5 ? -1 : 1;
    const spread = nearPath ? .06 + rng() * 1.13 : 1.07 + rng() * 7.5;
    const x = trail(z) + spread * side;
    return {
      x, y: terrainY(x, z), z, yaw: rng() * Math.PI * 2,
      scale: size(rng), color: palette[Math.floor(rng() * palette.length)]
    };
  });
  const stones = samples(510, true, ['#a89e82', '#8b8069', '#777962', '#68675b'], r => {
    const radius = .026 + r() ** 3 * .17;
    return [radius * 1.6, radius * .53, radius];
  });
  scene.add(scatter(new THREE.DodecahedronGeometry(1, 0), stones, new THREE.MeshLambertMaterial()));

  const turf = samples(570, false, ['#60663f', '#81804b', '#4b5a39', '#777445', '#525c39'], r => {
    const radius = .52 + r() * 1.13;
    return [radius, .45 + r() * .95, radius];
  });
  const blades = [];
  for (let i = 0; i < 16; i++) {
    const a = rng() * Math.PI * 2;
    const width = .016 + rng() * .022;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const edge = .10 + .16 * rng();
    const height = .15 + .29 * rng();
    const root = edge * .21;
    const p1 = [x * root + z * width, 0, z * root - x * width];
    const p2 = [x * root - z * width, 0, z * root + x * width];
    const p3 = [x * edge * .56 + z * width * .55, height * .7, z * edge * .56 - x * width * .55];
    const p4 = [x * edge, height, z * edge];
    blades.push(...p1, ...p2, ...p3, ...p2, ...p4, ...p3);
  }
  const vegetation = new THREE.BufferGeometry();
  vegetation.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  vegetation.computeVertexNormals();
  scene.add(scatter(vegetation, turf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })));

  const rocks = samples(58, false, ['#6e7160', '#626658', '#81826a', '#534e44'], r => {
    const radius = .13 + r() ** 2 * .55;
    return [radius * 1.6, radius * .63, radius];
  });
  scene.add(scatter(new THREE.DodecahedronGeometry(1, 0), rocks, new THREE.MeshLambertMaterial()));
}

function canopy(scene, mesh, placements, rng) {
  const cells = new Map();
  for (let i = 0; i < mesh.pos.length; i += 3) {
    const [r, g, b] = mesh.col.slice(i, i + 3);
    const [x, y, z] = mesh.pos.slice(i, i + 3);
    if (g <= r || g <= b || y < .58) continue;
    cells.set([x, y, z].map(value => Math.round(value / .18)).join(','), [x, y, z]);
  }
  const group = [];
  const palette = ['#505d39', '#677447', '#425332', '#797e54'];
  for (const tree of placements) {
    const sin = Math.sin(tree.yaw), cos = Math.cos(tree.yaw);
    for (const [x, y, z] of cells.values()) {
      if (rng() < .28) continue;
      const [sx, sy, sz] = tree.scale;
      const radius = .28 + rng() * .36;
      group.push({
        x: tree.x + x * sx * cos + z * sz * sin,
        y: tree.y + y * sy,
        z: tree.z - x * sx * sin + z * sz * cos,
        yaw: rng() * Math.PI * 2,
        scale: [radius, radius * (.46 + .34 * rng()), radius * .92],
        color: palette[Math.floor(rng() * palette.length)]
      });
    }
  }
  const leaves = [];
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996, radius = Math.sqrt(rng()) * .85;
    const x = Math.sin(a) * radius, z = Math.cos(a) * radius, y = (rng() - .5) * 1.2;
    const width = .08 + rng() * .15, length = width * 1.8, tilt = (rng() - .5) * length;
    const across = [Math.sin(a) * width, Math.cos(a) * width];
    const p1 = [x - across[0], y, z - across[1]];
    const p2 = [x + Math.cos(a) * length, y + tilt, z - Math.sin(a) * length];
    const p3 = [x + across[0], y - tilt * .2, z + across[1]];
    const p4 = [x - Math.cos(a) * length, y - tilt, z + Math.sin(a) * length];
    leaves.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3));
  geometry.computeVertexNormals();
  const foliage = scatter(geometry, group, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }));
  foliage.castShadow = true;
  scene.add(foliage);
}

function woodlandTrees(scene) {
  const rng = random(954);
  const anchors = [[-2.85, 2.8], [2.45, 1.3], [-2.72, -.4], [2.96, -1.8],
    [-2.55, -4.5], [2.96, -5.8], [4.0, -7.7], [-2.22, -7.8], [-3.1, -9.7], [2.73, -10.2]];
  for (let i = 0; i < 34; i++) {
    const z = 6 - rng() * 37;
    const side = rng() < .5 ? -1 : 1;
    const x = (3.5 + rng() * 13) * side;
    anchors.push([x, z]);
  }
  const groups = [[], [], []];
  for (const [index, [offset, z]] of anchors.entries()) {
    const x = trail(z) + offset;
    const size = 1.9 + rng() * 2.1;
    groups[index % groups.length].push({
      x, y: terrainY(x, z) - .08, z, yaw: rng() * Math.PI * 2,
      scale: [size * (1.15 + rng() * .35), size * 1.05, size * 1.15]
    });
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  for (const [index, seed] of [361, 690, 897].entries()) {
    const model = growPlant('polylepis', { seed, depth: 3, leaves: 4, lean: .49 });
    const geometry = renderGeometry(model);
    const trees = scatter(geometry, groups[index], material);
    trees.castShadow = true;
    scene.add(trees);
    canopy(scene, model, groups[index].filter(tree => Math.abs(tree.x) < 8), random(seed));
  }
}

function contactShade(specimen) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(27,29,19,0.65)');
  gradient.addColorStop(1, 'rgba(27,29,19,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.15),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.set(specimen.x, specimen.y + .032, specimen.z);
  return shade;
}

export function createWoodland(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#8d9a83');
  scene.fog = new THREE.Fog('#8d9a83', 9.5, 29);
  scene.add(new THREE.HemisphereLight(0xc5dbdd, 0x6c643e, 1.52));
  const sun = new THREE.DirectionalLight(0xffe6b3, 2.3);
  sun.position.set(-7, 11, 2.0);
  sun.target.position.set(0, 0, -4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(768, 768);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -13.5;
  sun.shadow.camera.right = sun.shadow.camera.top = 13.5;
  sun.shadow.camera.far = 34;
  sun.shadow.normalBias = .035;
  scene.add(sun, sun.target, forestGround());
  trailCover(scene);
  woodlandTrees(scene);

  const plantMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const plants = specimens.map(specimen => {
    const { full, middle } = growEstrellascochaPuyaDetailV1({
      seed: specimen.seed,
      flowering: specimen.flowering
    });
    const geometries = { full: renderGeometry(full), mid: renderGeometry(middle) };
    const triangles = { full: full.triangles, mid: middle.triangles };
    const plant = new THREE.Mesh(geometries.full, plantMaterial);
    plant.position.set(specimen.x, specimen.y, specimen.z);
    plant.rotation.y = THREE.MathUtils.degToRad(specimen.azimuth);
    plant.receiveShadow = true;
    scene.add(plant, contactShade(specimen));
    plant.updateMatrixWorld();
    return { object: plant, geometries, triangles };
  });

  const camera = new THREE.PerspectiveCamera(verticalFov, 1, .06, 55);
  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const gl = renderer.getContext();
  const probePixel = new Uint8Array(4);
  return {
    resize(width, height, pixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    warm() {
      renderer.compile(scene, camera);
    },
    draw(frame, sync = false) {
      camera.position.fromArray(frame.camera.eye);
      camera.lookAt(...frame.camera.target);
      camera.updateMatrixWorld();
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(viewProjection);
      let puyaTriangles = 0;
      const visible = plants.map(({ object, geometries, triangles }, index) => {
        const level = frame.detail[index];
        object.geometry = geometries[level];
        const onScreen = frustum.intersectsObject(object);
        if (onScreen) puyaTriangles += triangles[level];
        return onScreen;
      });

      const start = performance.now();
      renderer.render(scene, camera);
      if (sync) {
        gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probePixel);
      }
      return {
        visible, puyaTriangles, sceneTriangles: renderer.info.render.triangles,
        draws: renderer.info.render.calls, ms: performance.now() - start
      };
    }
  };
}
