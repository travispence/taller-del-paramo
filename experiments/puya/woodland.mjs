import { createWoodland } from './woodland-scene.mjs';
import { comparisonHeight, lastSample, policies, routes, samplesPerSecond, scheduleWalk, seconds, specimens } from './walk-path.mjs';

const get = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const route = get('route');
const timeline = get('sample');
const policyInputs = [...document.querySelectorAll('input[name=policy]')];
const playback = get('play');
const measure = get('measure');
const status = get('status');
const canvas = get('woodland');
const labels = { full: 'Full detail', distance: 'Distance', projected: 'Projected size' };
const numbers = new Intl.NumberFormat('en');
const measurementFrames = 24;

route.value = Object.hasOwn(routes, params.get('route')) ? params.get('route') : 'trail';
timeline.max = lastSample;
const requested = Number(params.get('sample'));
timeline.value = Number.isInteger(requested) && requested >= 0 && requested <= lastSample ? requested : 0;
const policy = () => policyInputs.find(input => input.checked).value;
for (const input of policyInputs) {
  input.checked = input.value === (policies.includes(params.get('policy')) ? params.get('policy') : 'projected');
}

function setStatus(message) {
  status.hidden = !message;
  status.textContent = message;
}

let woodland;
try {
  woodland = createWoodland(canvas);
} catch (error) {
  console.error(error);
  setStatus('The woodland replay requires WebGL.');
  for (const control of [timeline, playback, route, measure, ...policyInputs]) control.disabled = true;
}

if (woodland) {
  const frameList = specimens.map(specimen => {
    const item = document.createElement('li');
    get('specimens').append(item);
    return { item, seed: specimen.seed };
  });
  let run;
  let animation = 0;
  let measuring = false;
  let updateAfter = 0;

  function draw(update = true) {
    const sample = timeline.valueAsNumber;
    const frame = run.frames[sample];
    const metrics = woodland.draw(frame);
    if (!update) return;
    const time = (sample / samplesPerSecond).toFixed(2);
    get('clock').textContent = time + ' / ' + seconds + ' s';
    timeline.setAttribute('aria-valuetext', time + ' seconds into the pass');

    get('geometry').textContent = numbers.format(metrics.puyaTriangles) + ' visible Puya triangles · ' +
      numbers.format(metrics.sceneTriangles) + ' scene triangles · ' + metrics.draws + ' draws';
    for (const [index, { item, seed }] of frameList.entries()) {
      const { pixels, distance } = frame.measurements[index];
      const visibility = metrics.visible[index] ? frame.detail[index] : 'off frame';
      item.textContent = seed + ' · ' + visibility + ' · ' + distance.toFixed(1) + ' m · ' +
        Math.round(pixels) + ' px at ' + comparisonHeight + 'p';
    }
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = 0;
    playback.textContent = timeline.valueAsNumber === lastSample ? 'Replay pass' : 'Play pass';
  }

  function remember() {
    const query = new URLSearchParams({ route: route.value, policy: policy(), sample: timeline.value });
    history.replaceState(null, '', '?' + query);
  }

  function refreshChanges() {
    const changes = get('changes');
    changes.replaceChildren();
    for (const point of run.changes) {
      const item = document.createElement('li');
      const jump = document.createElement('button');
      jump.type = 'button';
      jump.textContent = (point.sample / samplesPerSecond).toFixed(2) + ' s';
      jump.addEventListener('click', () => {
        pause();
        timeline.value = point.sample;
        draw();
        remember();
      });
      item.append(jump, point.seed + ' becomes ' + point.detail + ' · ' + point.distance.toFixed(1) +
        ' m · ' + Math.round(point.pixels) + ' px');
      changes.append(item);
    }
    if (!run.changes.length) {
      const item = document.createElement('li');
      item.textContent = 'Each plant uses full detail for the whole pass.';
      changes.append(item);
    }
  }

  function refreshPolicy() {
    run = scheduleWalk(route.value, policy());
    refreshChanges();
  }

  function resize() {
    if (measuring) return;
    woodland.resize(canvas.clientWidth, canvas.clientHeight, Math.min(devicePixelRatio, 1.5));
    draw();
  }

  playback.addEventListener('click', () => {
    if (animation) {
      pause();
      draw();
      remember();
      return;
    }
    const initial = timeline.valueAsNumber === lastSample ? 0 : timeline.valueAsNumber;
    const start = performance.now();
    const next = now => {
      const sample = Math.min(lastSample, initial + Math.round((now - start) * samplesPerSecond / 1000));
      timeline.value = sample;
      const update = sample === lastSample || now >= updateAfter;
      if (update) updateAfter = now + 115;
      draw(update);
      if (sample === lastSample) {
        pause();
        remember();
      } else {
        animation = requestAnimationFrame(next);
      }
    };
    playback.textContent = 'Pause pass';
    animation = requestAnimationFrame(next);
  });

  timeline.addEventListener('input', () => {
    pause();
    draw();
    remember();
  });
  for (const input of [route, ...policyInputs]) {
    input.addEventListener('change', () => {
      pause();
      if (input === route) get('timings').closest('.table-scroll').hidden = true;
      refreshPolicy();
      draw();
      remember();
    });
  }

  const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
  measure.addEventListener('click', async () => {
    pause();
    measuring = true;
    const controls = [timeline, playback, route, measure, ...policyInputs];
    for (const control of controls) control.disabled = true;
    const timings = get('timings');
    timings.replaceChildren();
    timings.closest('.table-scroll').hidden = true;
    setStatus('Preparing the timed pass…');
    try {
      await nextFrame();
      woodland.resize(960, 540, 1);
      woodland.warm();
      for (const mode of policies) {
        setStatus('Measuring ' + labels[mode].toLowerCase() + '…');
        const walk = scheduleWalk(route.value, mode);
        const times = [];
        let triangles = 0;
        let sceneTriangles = 0;
        for (const sample of [0, 230, 665]) woodland.draw(walk.frames[sample], true);
        for (let index = 0; index < measurementFrames; index++) {
          await nextFrame();
          const sample = Math.round(index * lastSample / (measurementFrames - 1));
          const frame = woodland.draw(walk.frames[sample], true);
          times.push(frame.ms);
          triangles += frame.puyaTriangles;
          sceneTriangles += frame.sceneTriangles;
        }
        times.sort((a, b) => a - b);
        const percentile = fraction => times[Math.ceil(times.length * fraction) - 1].toFixed(2) + ' ms';
        const row = document.createElement('tr');
        for (const value of [labels[mode], numbers.format(Math.round(triangles / times.length)),
          numbers.format(Math.round(sceneTriangles / times.length)),
          percentile(.5), percentile(.95), walk.changes.length]) {
          const cell = document.createElement(row.children.length ? 'td' : 'th');
          if (cell.tagName === 'TH') cell.scope = 'row';
          cell.textContent = value;
          row.append(cell);
        }
        timings.append(row);
      }
      timings.closest('.table-scroll').hidden = false;
      setStatus('Measurement complete for the ' + route.selectedOptions[0].textContent.toLowerCase() + '.');
    } catch (error) {
      console.error(error);
      setStatus('Unable to finish the timed pass.');
    } finally {
      measuring = false;
      for (const control of controls) control.disabled = false;
      resize();
    }
  });

  refreshPolicy();
  resize();
  new ResizeObserver(resize).observe(canvas);
}
