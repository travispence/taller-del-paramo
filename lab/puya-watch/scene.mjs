import * as THREE from '../../vendor/three/three.module.js';
import { renderGeometry } from '../../experiments/puya/render.mjs';
import { growEstrellascochaPuyaDetailV1 } from '../../scripts/plant_lsystem3d_plants.mjs';
import { createVisitor } from './bird.mjs';
import { backdrop } from './backdrop.mjs';
import { specimen } from './watch.mjs';

export function createScene(canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 6);
  camera.position.z = 3;
  const visitor = createVisitor();
  const stalk = new THREE.Group();
  const sun = new THREE.DirectionalLight(0xfff3cf, 2.05);
  sun.position.set(-1.8, 3.2, 2.4);
  const rim = new THREE.DirectionalLight(0xfff5df, 2.5);
  rim.position.set(2, 1, -1.5);
  scene.add(stalk, visitor.root, sun, rim, new THREE.HemisphereLight(0xe8f8ff, 0xd9c598, 2.15));

  const context = canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true });
  const renderer = context && new THREE.WebGLRenderer({ canvas, context });
  const software = renderer ? null : illustrator(canvas, camera);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const plant = new THREE.Mesh(undefined, material);
  stalk.add(plant);
  let aspect, sky, meshes;

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(devicePixelRatio || 1, 2, 1680 / w);
    if (sky && canvas.width === Math.round(w * scale) && canvas.height === Math.round(h * scale)) return;
    aspect = w / h;
    if (renderer) renderer.setSize(Math.round(w * scale), Math.round(h * scale), false);
    else { canvas.width = w * scale; canvas.height = h * scale; }
    sky = backdrop(w, h);
    if (renderer) {
      scene.background?.dispose();
      scene.background = new THREE.CanvasTexture(sky);
      scene.background.colorSpace = THREE.SRGBColorSpace;
    }
  }

  function grow(seed, detail) {
    if (meshes?.seed !== seed) {
      const { full, middle, flowers } = growEstrellascochaPuyaDetailV1({ seed });
      meshes = { seed, full, middle, spec: specimen(seed, flowers) };
    }
    const model = meshes[detail];
    plant.geometry.dispose();
    plant.geometry = renderGeometry(model);
    plant.rotation.y = meshes.spec.rotation;
    software?.bake(plant);
    return meshes.spec;
  }

  function draw(state, round) {
    stalk.rotation.z = state.bend;
    visitor.pose(state);
    const target = state.mouths[round.target], zoom = state.focus;
    const height = Math.max(.475, .73 / aspect) * (1 - .61 * zoom);
    const x = .017 * (1 - zoom) + (target[0] + Math.sin(state.direction) * .043) * zoom;
    const y = 1.217 * (1 - zoom) + (target[1] - .005) * zoom;
    camera.left = x - height * aspect / 2;
    camera.right = x + height * aspect / 2;
    camera.top = y + height / 2;
    camera.bottom = y - height / 2;
    camera.updateProjectionMatrix();
    if (renderer) {
      // A fixed front camera can hide contact behind the wool. Orbit about
      // the selected lip as the lens closes in, independently of scoring.
      const [yaw, pitch] = meshes.spec.sites[round.target].close;
      const rad = zoom * Math.PI / 180;
      camera.rotation.set(-pitch * rad, yaw * rad, 0, 'YXZ');
      const pivot = new THREE.Vector3(...target);
      camera.position.set(0, 0, 3).sub(pivot).applyQuaternion(camera.quaternion).add(pivot);
      renderer.render(scene, camera);
    } else software.draw(sky, stalk, visitor.root);
    return state.mouths.map(([px, py]) => [(.5 + (px - x) / (height * aspect)), (.5 - (py - y) / height)]);
  }
  return { resize, grow, draw, software: !!software };
}

// A fixed, front-facing orthographic view also works without WebGL. Bake
// the dense head once. Only the articulated bird needs sorting each frame.
// The bird is drawn in front of the wool in this illustrative version.
function illustrator(canvas, camera) {
  const ctx = canvas.getContext('2d');
  const print = document.createElement('canvas');
  const scale = 3000;
  const light = new THREE.Vector3(-.5, .7, .6).normalize();
  function paint(output, object) {
    const triangles = [];
    const read = (p, i, matrix) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(matrix);
    object.traverse(mesh => {
      if (!mesh.isMesh) return;
      const { position: p, color: c } = mesh.geometry.attributes;
      for (let i = 0; i < p.count; i += 3) {
        const a = read(p, i, mesh.matrixWorld);
        if (a.y < .68) continue;
        const b = read(p, i+1, mesh.matrixWorld), d = read(p, i+2, mesh.matrixWorld);
        const n = new THREE.Vector3().crossVectors(b.clone().sub(a), d.clone().sub(a)).normalize();
        const k = .66 + .55 * Math.max(0, light.dot(n) * Math.sign(n.z));
        const ink = new THREE.Color().fromBufferAttribute(c, i + 2).multiplyScalar(k).getStyle();
        triangles.push({ a, b, d, ink, z: a.z + b.z + d.z });
      }
    });
    output.lineWidth = .00029;
    for (const { a, b, d, ink } of triangles.sort((a,b) => a.z - b.z)) {
      output.beginPath();
      output.moveTo(a.x, a.y);
      output.lineTo(b.x, b.y);
      output.lineTo(d.x, d.y);
      output.closePath();
      output.fillStyle = output.strokeStyle = ink;
      output.fill(); output.stroke();
    }
  }
  return {
    bake(plant) {
      print.width = scale * .52; print.height = scale * .86;
      const output = print.getContext('2d');
      output.setTransform(scale, 0, 0, -scale, print.width / 2, scale * 1.54);
      plant.updateMatrixWorld();
      paint(output, plant);
    },
    draw(sky, stalk, bird) {
      const k = canvas.width / (camera.right - camera.left);
      ctx.resetTransform();
      ctx.drawImage(sky, 0, 0, canvas.width, canvas.height);
      ctx.setTransform(k, 0, 0, k, -camera.left * k, camera.top * k);
      ctx.save();
      ctx.rotate(-stalk.rotation.z);
      ctx.drawImage(print, -.26, -1.54, .52, .86);
      ctx.restore();
      ctx.scale(1, -1);
      bird.updateMatrixWorld();
      paint(ctx, bird);
    }
  };
}
