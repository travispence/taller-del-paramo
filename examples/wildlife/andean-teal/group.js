import { duration, frameAt, measure, replay, seeds, spacing } from './group-motion.mjs';
import { makeScene } from './group-scene.js';

const poster = document.querySelector('#group-poster');
const canvas = document.querySelector('#group-scene');
const overlay = document.querySelector('#group-overlay');
const status = document.querySelector('#group-status');
const controls = document.querySelector('#group-controls');
const play = document.querySelector('#play');
const slider = document.querySelector('#group-time');
const timeLabel = document.querySelector('#time-label');
const seedPicker = document.querySelector('#replay-seed');
const paths = document.querySelector('#overlay');
const overlayKey = document.querySelector('#overlay-key');
const pairGap = document.querySelector('#pair-gap');
const shallowGap = document.querySelector('#shallow-gap');
const evidence = document.querySelector('#replay-measurements');
const supported = new Set(seeds);
const canTintSlider = CSS.supports('accent-color', 'auto');

function replaySeed() {
  const value = Number(new URLSearchParams(location.search).get('seed'));
  return supported.has(value) ? value : seeds[0];
}

function metres(value) {
  return value.toFixed(2) + ' m';
}

function run(scene) {
  let time = 0;
  let startTime = 0;
  let animation = 0;
  let frames;
  let showPaths = false;
  let timeText = '';
  const results = new Map();
  const fields = Object.fromEntries(['min', 'free'].map(prefix => [prefix,
    Object.fromEntries(['pair', 'bank', 'shallows'].map(name => [name, document.getElementById(prefix + '-' + name)])),
  ]));

  function draw() {
    const birds = frameAt(frames, time);
    const distances = spacing(birds);
    scene.draw(frames, birds, time, showPaths, distances.pair);
    const display = time.toFixed(1);
    if (display !== timeText) {
      timeText = display;
      timeLabel.textContent = display + ' / ' + duration + ' s';
      slider.value = time;
      slider.setAttribute('aria-valuetext', display + ' seconds of ' + duration);
      if (!canTintSlider) slider.style.setProperty('--group-progress', time / duration * 100 + '%');
      pairGap.textContent = metres(distances.pair.metres);
      shallowGap.textContent = metres(distances.shallows.metres);
    }
  }

  function stop() {
    cancelAnimationFrame(animation);
    animation = 0;
    play.textContent = time >= duration ? 'Replay' : time > 0 ? 'Resume' : 'Play replay';
  }

  function playFrame(now) {
    time = Math.min(duration, (now - startTime) / 1000);
    draw();
    if (time >= duration) stop();
    else animation = requestAnimationFrame(playFrame);
  }

  function select(seed) {
    time = 0;
    timeText = '';
    stop();
    frames = replay(seed);
    if (!results.has(seed)) results.set(seed, { min: measure(frames), free: measure(replay(seed, { avoid: false })) });
    for (const [prefix, record] of Object.entries(results.get(seed))) {
      for (const [name, field] of Object.entries(fields[prefix])) field.textContent = metres(record[name].metres);
    }
    seedPicker.value = seed;
    draw();
  }

  play.addEventListener('click', () => {
    if (animation) {
      stop();
      return;
    }
    if (time >= duration) time = 0;
    startTime = performance.now() - time * 1000;
    play.textContent = 'Pause';
    animation = requestAnimationFrame(playFrame);
  });

  slider.addEventListener('input', () => {
    time = slider.valueAsNumber;
    timeText = '';
    stop();
    draw();
  });

  paths.addEventListener('click', () => {
    showPaths = !showPaths;
    paths.setAttribute('aria-pressed', String(showPaths));
    overlayKey.hidden = !showPaths;
    overlay.hidden = !showPaths;
    draw();
  });

  seedPicker.addEventListener('change', () => {
    const seed = Number(seedPicker.value);
    const url = new URL(location.href);
    url.searchParams.set('seed', seed);
    history.replaceState(history.state, '', url);
    select(seed);
  });

  document.addEventListener('visibilitychange', () => { if (document.hidden && animation) stop(); });
  const size = new ResizeObserver(draw);
  size.observe(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    stop();
    size.disconnect();
    canvas.hidden = overlay.hidden = controls.hidden = true;
    poster.hidden = false;
    status.textContent = '3D playback is unavailable. The sequence below shows four frames from the replay.';
    status.hidden = false;
  });
  select(replaySeed());
}

async function load() {
  const response = await fetch('./andean-teal.glb');
  if (!response.ok) throw new Error('Could not load the teal model.');
  const scene = makeScene(canvas, overlay, await response.arrayBuffer());
  canvas.hidden = false;
  run(scene);
  poster.hidden = true;
  controls.hidden = evidence.hidden = false;
}

load().catch(() => {
  canvas.hidden = true;
  status.textContent = '3D playback is unavailable. The sequence below shows four frames from the replay.';
  status.hidden = false;
});
