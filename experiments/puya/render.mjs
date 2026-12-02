import * as THREE from '../../vendor/three/three.module.js';

export function renderGeometry(mesh) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(mesh.pos, 3));
  const linear = value => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(mesh.col.map(linear), 3));
  geometry.setIndex(mesh.idx);
  const flat = geometry.toNonIndexed();
  flat.computeVertexNormals();
  geometry.dispose();
  return flat;
}

export function renderComparison({ baseline, candidate, camera: crop }, outputs, aspect, { transparent = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: transparent, preserveDrawingBuffer: true });
  const width = 560;
  renderer.setSize(width, Math.round(width / aspect), false);
  renderer.setClearColor(crop.background, transparent ? 0 : 1);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xf6f8ff, 0xbba78d, 2.1));
  const directional = new THREE.DirectionalLight(0xfffcf0, 1.5);
  directional.position.set(-1.8, 3.2, 1.6);
  scene.add(directional);

  const halfHeight = crop.height / 2;
  const halfWidth = halfHeight * aspect;
  const camera = crop.fov
    ? new THREE.PerspectiveCamera(crop.fov, aspect, 0.05, 40)
    : new THREE.OrthographicCamera(-halfWidth, halfWidth, halfHeight, -halfHeight, 0.05, 5);
  const yaw = THREE.MathUtils.degToRad(crop.yaw);
  const pitch = THREE.MathUtils.degToRad(crop.pitch);
  const horizontal = crop.distance * Math.cos(pitch);
  camera.position.set(horizontal * Math.sin(yaw), crop.aimY + crop.distance * Math.sin(pitch), horizontal * Math.cos(yaw));
  camera.lookAt(0, crop.aimY, 0);

  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  try {
    for (const [mesh, output] of [[baseline, outputs.baseline], [candidate, outputs.candidate]]) {
      const geometry = renderGeometry(mesh);
      const object = new THREE.Mesh(geometry, material);
      scene.add(object);
      renderer.render(scene, camera);
      output.width = renderer.domElement.width;
      output.height = renderer.domElement.height;
      output.getContext('2d').drawImage(renderer.domElement, 0, 0);
      scene.remove(object);
      geometry.dispose();
    }
  } finally {
    material.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
