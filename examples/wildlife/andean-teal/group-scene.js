import * as THREE from '../../../vendor/three/three.module.js';
import { rangedRandom } from '../../../scripts/seeded-random.mjs';
import { readModel } from './read-model.js';
import { frameAt, shoreline, shallowOffset } from './group-motion.mjs';

const trailColours = ['#ffe3a9', '#d5eea8', '#b6eafa'];

function pondSurface() {
  const uniforms = {
    time: { value: 0 },
    swimmers: { value: trailColours.map(() => new THREE.Vector4()) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 surface;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        surface = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec4 swimmers[3];
      varying vec2 surface;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
                   mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        vec2 p = surface;
        float shore = .17 * sin(p.x * 1.45) + .10 * sin(p.x * 3.2 - .55);
        float gap = p.y - shore;
        float grit = .52 * noise(p * 82.0) + .33 * noise(p * 21.0) + .15 * noise(p * 8.0);
        float mud = smoothstep(-.095, .07, gap + (grit - .5) * .075);
        float depth = smoothstep(.01, .58, gap);
        vec3 dry = mix(vec3(.044, .046, .024), vec3(.135, .13, .066), grit);
        vec3 water = mix(vec3(.109, .127, .080), vec3(.052, .112, .111), depth);
        float reflected = noise(vec2(p.x * 3.0, p.y * 8.0) + .16 * time);
        water *= .83 + .31 * reflected;
        water += (grit - .5) * .09 * (1.0 - depth);
        float wave = sin(p.y * 51.0 + p.x * 13.0 + noise(p * 4.0) * 3.6 - time * 2.2);
        wave = pow(.5 + .5 * wave, 9.0) * smoothstep(.27, .74, noise(p * 10.0));
        water += wave * vec3(.035, .052, .051) * (.35 + .65 * depth);
        float edge = abs(gap + sin(time * 1.4 + 17.0 * p.x) * .006);
        water += .038 * (1.0 - smoothstep(.005, .023, edge)) * grit;

        for (int i = 0; i < 3; i++) {
          vec4 pose = swimmers[i];
          vec2 d = p - pose.xy;
          vec2 direction = vec2(cos(pose.z), sin(pose.z));
          float along = dot(d, direction);
          float across = dot(d, vec2(-direction.y, direction.x));
          float shadow = exp(-24.0 * (pow(along + .03, 2.0) + 3.8 * across * across));
          water *= 1.0 - .38 * shadow;
          float aft = -along - .13;
          float spread = abs(across) - max(0.0, aft) * .46;
          float wake = exp(-abs(spread - .026) * 92.0);
          wake += .36 * exp(-abs(spread + .033) * 118.0);
          wake *= smoothstep(-.01, .09, aft) * (1.0 - smoothstep(.12, .61, aft));
          float bow = abs(length(vec2(along - .01, across * 1.66)) - .172);
          wake += .35 * exp(-bow * 145.0) * smoothstep(.015, .15, along);
          water += wake * vec3(.15, .22, .19) * pose.w;
        }

        gl_FragColor = vec4(mix(dry, water, mud), 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(20, 12).rotateX(-Math.PI / 2), material);
  surface.position.set(3, 0, 0);
  return { surface, uniforms };
}

function shoreDetails() {
  const bank = new THREE.Group();
  const between = rangedRandom(78);
  const rock = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1),
    new THREE.MeshStandardMaterial({ roughness: 1 }), 150);
  const rockPose = new THREE.Object3D();
  const colour = new THREE.Color();
  for (let i = 0; i < rock.count; i++) {
    const x = between(-3.2, 7.6);
    const gap = between(-0.33, 0.23);
    const size = between(0.014, 0.071) ** 1.2 * 1.52;
    rockPose.position.set(x, gap > 0.06 ? -size * 0.65 : -size * 0.20, shoreline(x) + gap);
    rockPose.rotation.set(between(-0.5, 0.5), between(0, 6.3), between(-0.8, 0.8));
    rockPose.scale.set(size * between(1, 1.9), size * between(0.55, 0.91), size);
    rockPose.updateMatrix();
    rock.setMatrixAt(i, rockPose.matrix);
    colour.setHSL(between(0.10, 0.21), between(0.08, 0.24), between(0.13, 0.26));
    rock.setColorAt(i, colour);
  }
  bank.add(rock);

  const blades = [], colours = [];
  for (let tuft = 0; tuft < 420; tuft++) {
    const x = between(-3.2, 7.6);
    const z = shoreline(x) - between(0.095, 1.75);
    const vigour = between(0.025, 0.16);
    for (let blade = 0; blade < 13; blade++) {
      const angle = between(0, 2 * Math.PI);
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const width = between(0.002, 0.008);
      const spread = vigour * between(0.3, 1);
      const height = vigour * between(0.38, 1.65);
      const bx = x + dx * spread * 0.18, bz = z + dz * spread * 0.18;
      const ax = bx - dz * width, az = bz + dx * width;
      const cx = bx + dz * width, cz = bz - dx * width;
      const mx = bx + dx * spread * 0.42, mz = bz + dz * spread * 0.42;
      const h = height * 0.59;
      blades.push(ax, 0, az, cx, 0, cz, mx, h, mz,
        ax, 0, az, mx, h, mz, bx + dx * spread, height, bz + dz * spread);
      colour.setHSL(between(0.10, 0.23), between(0.20, 0.40), between(0.14, 0.29));
      for (const light of [0.53, 0.61, 1, 0.53, 1, 1.27]) {
        colours.push(colour.r * light, colour.g * light, colour.b * light);
      }
    }
  }
  const grass = new THREE.BufferGeometry();
  grass.setAttribute('position', new THREE.Float32BufferAttribute(blades, 3));
  grass.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  grass.computeVertexNormals();
  bank.add(new THREE.Mesh(grass, new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 0.97,
  })));
  return bank;
}

export function makeScene(canvas, overlay, buffer) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setClearColor(0x33473e);
  const ctx = overlay.getContext('2d');
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .02, 15);
  const { surface, uniforms } = pondSurface();
  scene.add(surface, shoreDetails(), new THREE.HemisphereLight(0xeef3ff, 0x938778, 2.0));
  const sun = new THREE.DirectionalLight(0xffead4, 2.5);
  sun.position.set(1.3, 1.9, 1.1);
  const sky = new THREE.DirectionalLight(0xd9eafb, 1.25);
  sky.position.set(-1.0, 0.8, -0.6);
  scene.add(sun, sky);

  const rigs = trailColours.map(() => {
    const { root, clips } = readModel(buffer);
    const mixer = new THREE.AnimationMixer(root);
    const swim = clips.find(clip => clip.name === 'Swim');
    scene.add(root);
    return { root, mixer, action: mixer.clipAction(swim).play(), duration: swim.duration };
  });
  const world = new THREE.Vector3();
  const target = new THREE.Vector3();

  function drawOverlay(width, height, frames, birds, time, closest) {
    const project = (x, z, y = 0.006) => {
      world.set(x, y, z).project(camera);
      return [(world.x + 1) * .5 * width, (1 - world.y) * .5 * height];
    };

    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#f2ecda';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const x = target.x - 4 + i * .067;
      const points = project(x, shoreline(x) + shallowOffset);
      if (i === 0) ctx.moveTo(...points);
      else ctx.lineTo(...points);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    for (const [i, colour] of trailColours.entries()) {
      ctx.beginPath();
      const start = Math.max(0, time - 2.5);
      for (let k = 0; k <= 30; k++) {
        const bird = frameAt(frames, start + (time - start) * k / 30)[i];
        // End the trace at the tail so it stays clear of the bird.
        const x = bird.x - 0.12 * Math.cos(bird.heading);
        const z = bird.z - 0.12 * Math.sin(bird.heading);
        const points = project(x, z);
        if (k === 0) ctx.moveTo(...points);
        else ctx.lineTo(...points);
      }
      ctx.strokeStyle = '#18251f';
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.strokeStyle = colour;
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }

    const feet = birds.map(bird => project(bird.x, bird.z));
    const [ax, ay] = feet[closest.a];
    const [bx, by] = feet[closest.b];
    ctx.beginPath();
    ctx.moveTo(ax + (bx - ax) * .16, ay + (by - ay) * .16);
    ctx.lineTo(bx + (ax - bx) * .16, by + (ay - by) * .16);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#f2ecda';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    for (const [i, bird] of birds.entries()) {
      const [x, y] = project(
        bird.x + .30 * Math.cos(bird.heading), bird.z + .30 * Math.sin(bird.heading), .14,
      );
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, 2 * Math.PI);
      ctx.fillStyle = '#19241d';
      ctx.fill();
      ctx.strokeStyle = trailColours[i];
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = trailColours[i];
      ctx.font = '600 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x, y + .5);
    }
  }

  function draw(frames, birds, time, showPaths, closest) {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, 1.65);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      overlay.width = canvas.width;
      overlay.height = canvas.height;
      ctx.setTransform(overlay.width / width, 0, 0, overlay.height / height, 0, 0);
    }
    const aspect = width / height;
    const halfHeight = Math.max(.89, 1.06 / aspect);
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    target.set(birds.reduce((sum, bird) => sum + bird.x, 0) / birds.length, 0, 0.82);
    camera.position.set(target.x + .26, 1.95, target.z + 2.24);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    for (const [i, pose] of birds.entries()) {
      const rig = rigs[i];
      rig.root.position.set(pose.x, 0.003, pose.z);
      rig.root.rotation.y = -pose.heading;
      rig.action.time = pose.stroke % rig.duration;
      rig.mixer.update(0);
      uniforms.swimmers.value[i].set(pose.x, pose.z, pose.heading, .88 + .12 * Math.sin(pose.stroke * 5.82));
    }
    uniforms.time.value = time;
    renderer.render(scene, camera);
    if (showPaths) drawOverlay(width, height, frames, birds, time, closest);
  }

  return { draw };
}
