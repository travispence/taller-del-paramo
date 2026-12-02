import * as THREE from '../../../vendor/three/three.module.js';
import { readModel } from './read-model.js';
import { makeWater, showImmersion } from './preview-water.js';
import { landingFootContacts, landingPath } from './landing.js';

const canvas = document.querySelector('#model');
const status = document.querySelector('#status');
const actions = document.querySelector('#view-actions');
const reset = document.querySelector('#reset');
const motionControls = document.querySelector('#motion-controls');
const motionStatus = document.querySelector('#motion-status');
const pause = document.querySelector('#pause');
const landingInspect = document.querySelector('#landing-inspect');
const landingTime = document.querySelector('#landing-time');
const landingPhase = document.querySelector('#landing-phase');
const restartButtons = [...motionControls.querySelectorAll('[data-motion]')];

function show({ root, bird, clips }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new THREE.Scene();
  const { water, uniforms } = makeWater();
  showImmersion(root, uniforms.landing);
  scene.add(root, water, new THREE.HemisphereLight(0xeef3ff, 0x938778, 2.15));

  const key = new THREE.DirectionalLight(0xffead4, 2.4);
  key.position.set(.6, 1, 1.1);
  const rim = new THREE.DirectionalLight(0xc4e2ff, 1.9);
  rim.position.set(-.6, .45, -.9);
  scene.add(key, rim);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .02, 4);
  const target = new THREE.Vector3();
  const cameraOffset = new THREE.Vector3();
  const screenPosition = new THREE.Vector3();
  const home = { yaw: .32, pitch: .30, zoom: 1 };
  const aerial = { yaw: .78, pitch: .41, zoom: 1 };
  const view = { ...home };
  const mixer = new THREE.AnimationMixer(root);
  const motions = Object.fromEntries(clips.map(clip => [clip.name, mixer.clipAction(clip)]));
  const durations = Object.fromEntries(clips.map(clip => [clip.name, clip.duration]));
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = THREE.MathUtils.smoothstep;
  let playing = !reducedMotion.matches;
  let mode = 'Swim';
  let elapsed = 0;
  let previous = 0;
  let frame = 0;
  let swimPhase = 0;
  let launchOffset;
  let blending = false;
  const landingEnd = durations.Landing + .85;
  landingTime.max = landingEnd.toFixed(2);
  let contacts;
  let firstContactTime = Infinity;

  function setAction(name, time, weight = 1) {
    const action = motions[name];
    action.play();
    action.time = time;
    action.setEffectiveWeight(weight);
  }

  function poseLanding(time) {
    const path = landingPath(time, durations.Landing);
    root.position.set(path.x, path.y, 0);
    const landed = time >= durations.Landing;
    setAction('Landing', Math.min(time, durations.Landing), landed ? 0 : 1);
    setAction('Swim', Math.max(0, time - durations.Landing) % durations.Swim, landed ? 1 : 0);
  }

  function select(name) {
    blending = name === 'Takeoff' && mode === 'Swim';
    if (blending) swimPhase = elapsed;
    mixer.stopAllAction();
    mode = name;
    if (mode === 'Landing' && !contacts) {
      contacts = landingFootContacts(root, durations.Landing, time => {
        poseLanding(time);
        mixer.update(0);
      });
      firstContactTime = Math.min(...contacts.filter(Boolean).map(contact => contact.time));
      document.querySelector('#contact-time').textContent = Number.isFinite(firstContactTime)
        ? firstContactTime.toFixed(2) + ' s' : 'outside this clip';
      mixer.stopAllAction();
    }
    for (const [index, uniform] of [uniforms.leftContact, uniforms.rightContact].entries()) {
      const contact = mode === 'Landing' && contacts[index];
      if (contact) uniform.value.set(contact.x, contact.z, contact.time);
      else uniform.value.set(0, 0, -10);
    }
    landingInspect.hidden = mode !== 'Landing';
    uniforms.landing.value = Number(mode === 'Landing');
    elapsed = 0;
    previous = 0;
    launchOffset = undefined;
    root.visible = true;
    status.hidden = true;
    playing = mode !== 'Landing' || !reducedMotion.matches;
    if (mode === 'Flight') Object.assign(view, aerial);
    if (mode === 'Landing') Object.assign(view, home);
    for (const button of restartButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.motion === name));
    }
    pause.textContent = playing ? 'Pause' : 'Play';
    motionStatus.textContent = { Swim: 'Swimming', Takeoff: 'Taking off', Flight: 'Flight loop', Landing: 'Landing on water' }[mode];
    redraw();
  }

  function animate() {
    const duration = durations.Takeoff;
    root.position.set(0, 0, 0);
    let airTime = 0;
    let wake = 1;
    let splash = 0;

    if (mode === 'Swim') {
      setAction('Swim', elapsed % durations.Swim);
    } else if (mode === 'Flight') {
      setAction('Flight', elapsed % durations.Flight);
      wake = 0;
    } else if (mode === 'Landing') {
      poseLanding(elapsed);
      wake = Number.isFinite(firstContactTime) ? smooth(elapsed, firstContactTime, durations.Landing + .12) : 0;
      const phase = elapsed >= durations.Landing ? 'Swimming'
        : elapsed >= firstContactTime ? 'Water contact' : 'Approach';
      landingTime.value = elapsed.toFixed(2);
      landingTime.setAttribute('aria-valuetext', elapsed.toFixed(2) + ' seconds, ' + phase);
      landingPhase.textContent = elapsed.toFixed(2) + ' s · ' + phase;
    } else if (elapsed < duration) {
      const blend = blending ? smooth(elapsed, 0, .20) : 1;
      setAction('Takeoff', elapsed, blend);
      if (blending) setAction('Swim', (swimPhase + elapsed) % durations.Swim, 1 - blend);
      wake = 1 - smooth(elapsed, .23, .55);
      splash = smooth(elapsed, .19, .34) * (1 - smooth(elapsed, .40, 1.2));
    } else {
      if (!launchOffset) {
        mixer.stopAllAction();
        setAction('Takeoff', duration);
        mixer.update(0);
        launchOffset = bird.position.clone();
        mixer.stopAllAction();
      }
      airTime = elapsed - duration;
      setAction('Flight', airTime % durations.Flight);
      root.position.copy(launchOffset).add(new THREE.Vector3(
        .88 * airTime + .19 * airTime * airTime, .15 * airTime + .11 * airTime * airTime, 0,
      ));
      wake = 0;
    }

    mixer.update(0);
    water.visible = mode !== 'Flight';
    uniforms.time.value = elapsed;
    uniforms.birdX.value = root.position.x + bird.position.x;
    uniforms.wake.value = wake;
    uniforms.splash.value = splash;
    if (mode === 'Swim') {
      target.set(bird.position.x * .2, .050, 0);
    } else if (mode === 'Flight') {
      target.set(.014, .038, 0);
    } else if (mode === 'Landing') {
      target.set(root.position.x * .73, .055 + root.position.y * .74, 0);
    } else {
      // Follow the launch, then hold the view as the bird flies out.
      const follow = Math.min(airTime, .62);
      const centre = launchOffset ?? bird.position;
      target.set(centre.x + .88 * follow + .19 * follow * follow,
                 .064 + centre.y + .15 * follow + .11 * follow * follow, 0);
    }
  }

  function draw(now) {
    frame = 0;
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    if (playing && previous) elapsed += Math.min(.05, (now - previous) / 1000) * .83;
    if (mode === 'Landing' && elapsed >= landingEnd) {
      elapsed = landingEnd;
      playing = false;
      pause.textContent = 'Replay';
    }
    previous = now;
    animate();

    const ratio = Math.min(window.devicePixelRatio, 2);
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    const aspect = width / height;
    const launchWidth = mode === 'Takeoff' ? smooth(elapsed, .07, .40)
      : mode === 'Landing' ? 1 - smooth(elapsed, .75, durations.Landing) : Number(mode === 'Flight');
    const radius = .272 + .091 * launchWidth;
    const halfHeight = radius / (view.zoom * Math.min(aspect * .92, 1.42));
    const offset = Math.min(.021, halfHeight * .13) / view.zoom;
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight + offset;
    camera.bottom = -halfHeight + offset;
    camera.updateProjectionMatrix();

    const { yaw, pitch } = view;
    cameraOffset.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    camera.position.copy(target).addScaledVector(cameraOffset, 1.5);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    if (playing && mode === 'Takeoff' && elapsed > durations.Takeoff + .95) {
      screenPosition.copy(root.position).add(bird.position).project(camera);
      if (Math.abs(screenPosition.x) > 1 + .35 / (halfHeight * aspect) ||
          Math.abs(screenPosition.y) > 1 + .35 / halfHeight ||
          Math.abs(screenPosition.z) > 1.18) {
        root.visible = false;
        playing = false;
        pause.textContent = 'Replay';
        status.textContent = 'The teal flew away.';
        status.hidden = false;
      }
    }
    renderer.render(scene, camera);
    if (playing) redraw();
  }

  function redraw() {
    frame ||= requestAnimationFrame(draw);
  }

  function rotate(yaw, pitch) {
    view.yaw = (view.yaw + yaw) % (Math.PI * 2);
    view.pitch = THREE.MathUtils.clamp(view.pitch + pitch, -1.32, 1.32);
    redraw();
  }

  function zoom(factor) {
    view.zoom = THREE.MathUtils.clamp(view.zoom * factor, .65, 2.7);
    redraw();
  }

  let pointer;
  canvas.addEventListener('pointerdown', event => {
    if (pointer || event.button !== 0) return;
    pointer = event;
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('is-dragging');
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== pointer?.pointerId) return;
    rotate((pointer.clientX - event.clientX) * .009, (event.clientY - pointer.clientY) * .009);
    pointer = event;
  });
  canvas.addEventListener('lostpointercapture', () => {
    pointer = null;
    canvas.classList.remove('is-dragging');
  });
  canvas.addEventListener('keydown', event => {
    const turns = {
      ArrowLeft: [.19, 0], ArrowRight: [-.19, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15],
    };
    if (Object.hasOwn(turns, event.key)) rotate(...turns[event.key]);
    else if (event.key === '+' || event.key === '=') zoom(1.2);
    else if (event.key === '-') zoom(1 / 1.2);
    else return;
    event.preventDefault();
  });
  reset.addEventListener('click', () => {
    Object.assign(view, mode === 'Flight' ? aerial : home);
    redraw();
  });
  for (const button of restartButtons) {
    button.addEventListener('click', () => select(button.dataset.motion));
  }
  landingTime.addEventListener('input', () => {
    playing = false;
    elapsed = landingTime.valueAsNumber;
    previous = 0;
    pause.textContent = elapsed >= landingEnd ? 'Replay' : 'Play';
    redraw();
  });
  pause.addEventListener('click', () => {
    if (!root.visible) {
      select('Takeoff');
      return;
    }
    if (mode === 'Landing' && elapsed >= landingEnd) elapsed = 0;
    playing = !playing;
    previous = 0;
    pause.textContent = playing ? 'Pause' : 'Play';
    redraw();
  });
  reducedMotion.addEventListener('change', event => {
    if (event.matches && playing) pause.click();
  });
  document.addEventListener('visibilitychange', () => { previous = 0; });
  canvas.addEventListener('webglcontextlost', () => {
    playing = false;
    cancelAnimationFrame(frame);
    frame = 0;
    motionControls.hidden = true;
    landingInspect.hidden = true;
    status.textContent = 'The 3D view stopped. Reload the page to reopen it.';
    status.hidden = false;
    actions.hidden = true;
    canvas.hidden = true;
  });

  new ResizeObserver(redraw).observe(canvas);
  canvas.hidden = false;
  actions.hidden = false;
  status.hidden = true;
  motionControls.hidden = false;
  pause.textContent = playing ? 'Pause' : 'Play';
  redraw();
}

try {
  const response = await fetch('./andean-teal.glb');
  if (!response.ok) throw new Error('Could not load the model.');
  show(readModel(await response.arrayBuffer()));
} catch (error) {
  status.textContent = 'Could not open the 3D view. You can download the model below.';
  console.error(error);
}
