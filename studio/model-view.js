// The 3D view: a rotatable look at an asset's model.glb (the 3-D L-system plants).
// Three.js is the copy vendored for Flight World, loaded only when the view opens.
// The GLB is read directly (POSITION, COLOR_0, indices), the same accessors
// scripts/plant_lsystem3d.mjs writes; with no normals, faces are drawn flat.
// Drag, or use the arrow keys, to turn the plant; + and - move closer or farther.

let three;
let view;

async function loadThree() {
  three ??= import('../vendor/three/three.module.js');
  return three;
}

function readGlb(buffer, THREE) {
  const data = new DataView(buffer);
  if (data.getUint32(0, true) !== 0x46546C67) throw new Error('This model is not a GLB file.');
  const jsonLength = data.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLength)));
  const binary = 20 + jsonLength + 8;
  const arrays = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array };
  const sizes = { SCALAR: 1, VEC3: 3, VEC4: 4 };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const Type = arrays[a.componentType];
    return new THREE.BufferAttribute(new Type(buffer, binary + (view.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * sizes[a.type]), sizes[a.type], Boolean(a.normalized));
  };
  const group = new THREE.Group();
  for (const mesh of json.meshes) {
    for (const primitive of mesh.primitives) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', accessor(primitive.attributes.POSITION));
      if (primitive.attributes.COLOR_0 !== undefined) geometry.setAttribute('color', accessor(primitive.attributes.COLOR_0));
      if (primitive.indices !== undefined) geometry.setIndex(accessor(primitive.indices));
      const material = new THREE.MeshStandardMaterial({
        vertexColors: primitive.attributes.COLOR_0 !== undefined, flatShading: true,
        side: THREE.DoubleSide, metalness: 0, roughness: 1,
      });
      group.add(new THREE.Mesh(geometry, material));
    }
  }
  return { group, extras: json.meshes[0]?.extras ?? {} };
}

function dispose(object) {
  object.traverse(child => {
    child.geometry?.dispose();
    child.material?.dispose();
  });
}

async function createView(canvas) {
  const THREE = await loadThree();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  const state = { yaw: 30, pitch: 12, distance: 1, model: null, url: null, centre: new THREE.Vector3(), radius: 1, frame: 0 };

  const draw = () => {
    state.frame = 0;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height || !state.model) return;
    renderer.setPixelRatio(scale);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const fit = state.radius / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.aspect < 1 ? 1 / camera.aspect : 1);
    const distance = fit * state.distance * 1.05;
    const yaw = THREE.MathUtils.degToRad(state.yaw), pitch = THREE.MathUtils.degToRad(state.pitch);
    camera.position.set(
      state.centre.x + distance * Math.cos(pitch) * Math.sin(yaw),
      state.centre.y + distance * Math.sin(pitch),
      state.centre.z + distance * Math.cos(pitch) * Math.cos(yaw));
    camera.near = distance / 50;
    camera.far = distance * 10;
    camera.updateProjectionMatrix();
    camera.lookAt(state.centre);
    // Light from above and to the left of the viewer, so the shading turns with the view.
    const right = new THREE.Vector3().subVectors(camera.position, state.centre).cross(camera.up).normalize();
    sun.position.copy(camera.position).addScaledVector(right, distance * 0.6).addScaledVector(camera.up, distance);
    renderer.render(scene, camera);
  };
  const request = () => { state.frame ||= requestAnimationFrame(draw); };
  const turn = (yaw, pitch) => {
    state.yaw = (state.yaw + yaw) % 360;
    state.pitch = Math.min(80, Math.max(-10, state.pitch + pitch));
    request();
  };

  let drag = null;
  canvas.addEventListener('pointerdown', event => {
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    turn(-(event.clientX - drag.x) * 0.5, (event.clientY - drag.y) * 0.35);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  const release = () => { drag = null; canvas.classList.remove('is-dragging'); };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('keydown', event => {
    const step = { ArrowLeft: [15, 0], ArrowRight: [-15, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[event.key];
    if (step) turn(...step);
    else if (event.key === '+' || event.key === '=') { state.distance = Math.max(0.35, state.distance / 1.2); request(); }
    else if (event.key === '-' || event.key === '_') { state.distance = Math.min(3, state.distance * 1.2); request(); }
    else if (event.key === '0') { Object.assign(state, { yaw: 30, pitch: 12, distance: 1 }); request(); }
    else return;
    event.preventDefault();
  });
  new ResizeObserver(request).observe(canvas);

  // Swap in a new model. A new key resets the camera; the same key (a plant
  // regrown with new settings) keeps the current angle and distance.
  const place = (group, key, extras) => {
    if (state.model) { scene.remove(state.model); dispose(state.model); }
    const box = new THREE.Box3().setFromObject(group);
    box.getCenter(state.centre);
    state.radius = box.getSize(new THREE.Vector3()).length() / 2 || 1;
    if (state.url !== key) Object.assign(state, { yaw: 30, pitch: 12, distance: 1 });
    Object.assign(state, { model: group, url: key, extras });
    scene.add(group);
    request();
    return extras;
  };

  return {
    async show(url) {
      if (state.url === url) { request(); return state.extras; }
      const response = await fetch(url);
      if (!response.ok) throw new Error('Could not load the 3D model.');
      const { group, extras } = readGlb(await response.arrayBuffer(), THREE);
      return place(group, url, extras);
    },
    // A mesh grown in the page (scripts/plant_lsystem3d.mjs Mesh: metres, sRGB vertex colours).
    showMesh(mesh, key) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(mesh.pos), 3));
      const linear = c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
      geometry.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(mesh.col, linear), 3));
      geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(mesh.idx), 1));
      const material = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, metalness: 0, roughness: 1 });
      let height = 0;
      for (let i = 1; i < mesh.pos.length; i += 3) height = Math.max(height, mesh.pos[i]);
      const group = new THREE.Group();
      group.add(new THREE.Mesh(geometry, material));
      return place(group, key, { heightMetres: +height.toFixed(3) });
    },
  };
}

// Show the model at `url` in `canvas`; resolves to the mesh extras (title, height).
export async function showModel(canvas, url) {
  view ??= createView(canvas);
  return (await view).show(url);
}

// Show a mesh grown in the page; `key` names the plant so regrowing keeps the view.
export async function showMesh(canvas, mesh, key) {
  view ??= createView(canvas);
  return (await view).showMesh(mesh, key);
}
