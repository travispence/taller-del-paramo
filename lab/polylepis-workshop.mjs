const byId = id => document.getElementById(id);
const field = byId('field');
const controls = Object.fromEntries(['seed', 'habit', 'age', 'exposure', 'yaw', 'leafProfile'].map(id => [id, byId(id)]));
const viewButtons = [...document.querySelectorAll('input[name="view"]')];
const leafComparators = {
  reticulata: 'Usually five or seven leaflets. The larger leaflets have a deep notch and smooth or shallowly scalloped tips.',
  simpsoniae: 'Five or seven broad leaflets with a notched tip and smooth or gently scalloped margins.',
  incana: 'Three narrow leaflets with rounded teeth. A thin whitish felt covers the underside.',
  lanuginosa: 'Usually five or seven elliptic leaflets with scalloped margins and notched tips. Yellowish wool covers the underside.'
};
const fieldPhotos = '../experiments/polylepis/references/';
const collection = '../examples/';
const photos = {
  arch: [fieldPhotos + 'field-01.webp', 'Reclining trunk', 'A Polylepis trunk growing low along the ground'],
  edge: [fieldPhotos + 'field-02.webp', 'Woodland edge', 'Polylepis woodland viewed from its outer edge'],
  bark: [fieldPhotos + 'field-03.webp', 'Limbs over a ravine', 'Moss-covered banks and angled trunks framing a wooded ravine'],
  field: [fieldPhotos + 'field-04.webp', 'Shaded woodland interior', 'Low crossing limbs and fine hanging material above a seated person in the shaded woodland'],
  reclining: [fieldPhotos + 'field-05.webp', 'Crowns over a clearing', 'Crooked supports and irregular leafy crowns around a woodland clearing'],
  moss: [fieldPhotos + 'field-06.webp', 'Moss on timber', 'Moss growing on wood in the woodland'],
  leaning: [collection + 'plants/polylepis-leaning-40/reference.webp', 'Leaning trunks', 'Leaning red-barked trunks beside a woodland path'],
  zigzag: [collection + 'plants/polylepis-zigzag-55/reference.webp', 'Crossing limbs', 'A horizontal limb crossing bent trunks at the edge of a path'],
  trunks: [collection + 'plants/polylepis-3d/reference.webp', 'Red-barked trunks', 'Closer crop of red-barked Polylepis trunks'],
  woodland: [collection + 'photo-scenes/woodland-tunnel/reference.webp', 'Woodland path', 'A hiker beneath twisted highland trees']
};
const photoSelect = byId('reference');
for (const [key, [, title]] of Object.entries(photos)) photoSelect.add(new Option(title, key));
function showPhoto(key) {
  const [src, , alt] = photos[key];
  photoSelect.value = key;
  if (byId('photo').getAttribute('src') !== src) {
    byId('photo').src = src;
    byId('photo-link').href = src;
  }
  byId('photo').alt = alt;
  byId('photo-credit').textContent = src.startsWith(fieldPhotos)
    ? 'Field photograph ' + Number(src.match(/(\d+)\.webp$/)[1]) + ' of 6'
    : 'Photograph by Travis Pence';
}
let lastReferenceContext;
const requestedPhoto = new URLSearchParams(location.search).get('ref');
let photoChoice = Object.hasOwn(photos, requestedPhoto) ? requestedPhoto : null;

function numberInRange(value, fallback, min, max, integral = false) {
  if (value == null || String(value).trim() === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || n < min || n > max || (integral && !Number.isInteger(n))) return fallback;
  return n;
}

function applySettings(preset) {
  const params = new URLSearchParams(location.search);
  const value = key => params.get(key) ?? preset[key];
  const stage = numberInRange(value('stage'), preset.stage, 1, 999, true);
  controls.seed.value = numberInRange(value('seed'), 40, 0, 0xffffffff, true);
  const reclining = controls.habit.querySelector('[value="reclining"]');
  reclining.disabled = reclining.hidden = stage < 13;
  byId('view-edge').disabled = stage < 16;
  const habit = [...controls.habit.options].find(option => option.value === value('habit') && !option.disabled);
  controls.habit.value = habit?.value ?? 'leaning';
  const profile = value('leafProfile');
  controls.leafProfile.value = Object.hasOwn(leafComparators, profile) ? profile : 'reticulata';
  controls.age.value = numberInRange(value('age'), .72, 0, 1);
  controls.exposure.value = numberInRange(value('exposure'), .55, 0, 1);
  const degrees = numberInRange(value('yaw'), 0, -360, 360);
  controls.yaw.value = degrees > 180 ? degrees - 360 : degrees < -180 ? degrees + 360 : degrees;
  const selected = viewButtons.find(button => button.value === value('view') && !button.disabled) ?? byId('view-tree');
  selected.checked = true;
  return stage;
}

const homeCamera=()=>({zoom:1, panX:0, panY:0, walk:0, look:0});
const cameraByView=new Map();
let camera=homeCamera(), cameraView;
const limit=(value,min,max)=>Math.max(min,Math.min(max,value));
const rounded=value=>Math.round(value*1000)/1000;

function selectCamera(view, initial=false) {
  if (cameraView===view) return;
  if (initial) {
    const params=new URLSearchParams(location.search);
    camera.zoom=numberInRange(params.get('zoom'),1,1,4);
    const edge=(camera.zoom-1)/2;
    camera.panX=numberInRange(params.get('panX'),0,-edge,edge);
    camera.panY=numberInRange(params.get('panY'),0,-edge,edge);
    camera.walk=numberInRange(params.get('walk'),0,0,15);
    camera.look=numberInRange(params.get('look'),0,-.4,.4);
  } else {
    cameraByView.set(cameraView,{...camera,yaw:controls.yaw.valueAsNumber});
    const saved=cameraByView.get(view);
    const entersForest=view==='woodland' || cameraView==='woodland';
    controls.yaw.value=saved?.yaw ?? (entersForest ? 0 : controls.yaw.valueAsNumber);
    camera=saved ?? homeCamera();
  }
  cameraView=view;
}

function options(stage) {
  return {
    stage,
    ...(stage >= 30 && {leafProfile: controls.leafProfile.value}),
    seed: controls.seed.valueAsNumber,
    habit: controls.habit.value,
    age: controls.age.valueAsNumber,
    exposure: controls.exposure.valueAsNumber,
    yaw: controls.yaw.valueAsNumber,
    view: cameraView, zoom:camera.zoom,
    ...(cameraView==='woodland' && stage>=11 ? {walk:camera.walk,look:camera.look} :
      {panX:camera.panX,panY:camera.panY})
  };
}

function updateReadouts(state) {
  for (const key of ['age', 'exposure', 'yaw']) {
    const value = key === 'yaw' ? state.yaw + '°' : Math.round(state[key] * 100) + '%';
    byId(key + '-value').value = value;
    controls[key].setAttribute('aria-valuetext', value);
  }
}

function describe(state) {
  const viewName = viewButtons.find(button => button.value === state.view).labels[0].textContent;
  field.setAttribute('aria-label', viewName + ' view of generated Polylepis, seed ' + state.seed + ', rotated ' + state.yaw + ' degrees');
  const leafPanel = byId('leaf-controls');
  leafPanel.hidden = !(state.view === 'foliage' && state.stage >= 30);
  if (!leafPanel.hidden) {
    byId('leaf-traits').textContent = leafComparators[state.leafProfile];
    field.setAttribute('aria-label', field.getAttribute('aria-label') + ', leaf comparator Polylepis ' + state.leafProfile);
  }
  updateReadouts(state);
  const walking=state.walk!==undefined;
  byId('trail-controls').hidden=!walking;
  byId('yaw-label').textContent=walking ? 'Look' : 'Rotate';
  byId('zoom-value').textContent=Number(state.zoom.toFixed(2))+'×';
  byId('zoom-out').disabled=state.zoom<=1;
  byId('zoom-in').disabled=state.zoom>=4;
  if (walking) {
    byId('walk').value=state.walk;
    const distance=Number(state.walk.toFixed(2))+' m';
    byId('walk-value').value=distance;
    byId('walk').setAttribute('aria-valuetext',distance+' along trail');
    byId('walk-back').disabled=state.walk<=0;
    byId('walk-forward').disabled=state.walk>=15;
  }
  byId('camera-help').textContent=walking
    ? 'Drag to look around. W and S move along the trail. Scroll or pinch to zoom.'
    : 'Drag to rotate. Scroll or pinch to zoom. Shift-drag or use two fingers to pan.';
  const referenceContext = state.view + '/' + state.habit;
  if (referenceContext !== lastReferenceContext) {
    const viewPhoto = {bark: 'bark', foliage: 'reclining', woodland: 'field', edge: 'edge'};
    const habitPhoto = state.habit === 'reclining' ? 'arch' : state.habit;
    if (lastReferenceContext !== undefined) photoChoice = null;
    showPhoto(photoChoice ?? viewPhoto[state.view] ?? habitPhoto);
    lastReferenceContext = referenceContext;
  }
  byId('edition').textContent = 'Model iteration ' + state.stage;
}

async function start() {
  const response = await fetch('../experiments/polylepis/best.json');
  if (!response.ok) throw new Error('The selected model preset is unavailable.');
  const preset = await response.json();
  if (!Number.isInteger(preset.stage) || preset.stage < 1) throw new Error('The selected model preset is invalid.');
  const stage = applySettings(preset);
  selectCamera(viewButtons.find(button=>button.checked).value,true);
  const status = byId('render-state');
  const surface=byId('trail-gpu'), selector=byId('trail-renderer');
  selector.value=new URLSearchParams(location.search).get('renderer')==='three' ? 'three' : 'canvas';
  let gpuDraw, loadingGpu=false, gpuActive=false;
  function useCanvas() {
    gpuActive=false; surface.hidden=true; selector.value='canvas';
    selector.querySelector('[value="three"]').disabled=true;
    selector.querySelector('[value="three"]').textContent='Three.js unavailable';
    displayed=''; interacted=true; schedule();
  }
  surface.addEventListener('webglcontextlost',useCanvas);
  selector.addEventListener('change',()=>cameraChanged(false));
  let interacted = false, queued = false, settling = false, timer;
  let motionWorker, motionJob, motionUnavailable=false;
  let desired, active, displayed = '', worker = null;
  const frames = new Map();
  let cachedPixels = 0;

  function present(image) {
    if (field.width !== image.width) field.width = image.width;
    if (field.height !== image.height) field.height = image.height;
    field.getContext('2d').drawImage(image, 0, 0);
  }

  function ready(key) {
    displayed = key;
    status.hidden = true;
    status.classList.remove('updating');
    window.fieldReady = true;
  }

  function remember(key, image) {
    frames.set(key, image);
    cachedPixels += image.width * image.height;
    // Up to 24 MB of settled frames. Even the newest frame is disposable
    // once it has been copied to the visible canvas.
    while (frames.size && cachedPixels > 6000000) {
      const oldest = frames.keys().next().value;
      const bitmap = frames.get(oldest);
      cachedPixels -= bitmap.width * bitmap.height;
      frames.delete(oldest);
      bitmap.close();
    }
  }

  async function fallback(job) {
    const [{drawField}, {prepareBark}] = await Promise.all([
      import('./polylepis-field.mjs'), import('./polylepis-bark.mjs')
    ]);
    if (!job.preview) await prepareBark(stage);
    if (!gpuActive && desired.key === job.key) {
      drawField(field, {...job.state, fitView: true, preview: job.preview}, job.viewport);
      displayed = '';
      if (!job.preview) ready(job.key);
    }
    active = null;
    pump();
  }

  function disableWorker() {
    motionWorker?.terminate(); motionWorker=null; motionJob=null;
    worker?.terminate();
    worker = null;
    active = null;
    pump();
  }

  if (typeof Worker === 'function' && typeof OffscreenCanvas === 'function') {
    try {
      worker = new Worker(new URL('./polylepis-worker.mjs', import.meta.url), {type:'module'});
      worker.onerror = disableWorker;
      worker.onmessage = ({data}) => {
        if (!data.image) { disableWorker(); return; }
        const job = active;
        active = null;
        const current = desired.key === job.key;
        // Show intermediate rotation frames while the thumb is moving.
        if (!gpuActive && (current || (job.preview && settling && job.state.view === desired.state.view && !window.fieldReady))) {
          present(data.image);
          displayed = '';
          if (!job.preview) ready(job.key);
        }
        if (job.preview) data.image.close();
        else remember(job.key, data.image);
        pump();
      };
    } catch { worker = null; }
  }

  // A detailed woodland frame can take seconds. Keep a single, coalesced
  // preview lane available if a new gesture arrives during that frame.
  function previewWhileBusy() {
    if (!worker || motionUnavailable || motionJob || !settling || active.preview ||
        desired.previewed || ['bark','foliage'].includes(desired.state.view)) return;
    try {
      if (!motionWorker) {
        motionWorker=new Worker(new URL('./polylepis-worker.mjs',import.meta.url),{type:'module'});
        const stop=()=>{
          motionWorker.terminate(); motionWorker=null; motionJob=null; motionUnavailable=true;
        };
        motionWorker.onerror=stop;
        motionWorker.onmessage=({data})=>{
          if (!data.image) { stop(); return; }
          if (!gpuActive && displayed!==desired.key && (motionJob.key===desired.key ||
              (settling && motionJob.state.view===desired.state.view))) {
            present(data.image); displayed='';
          }
          data.image.close(); motionJob=null; pump();
        };
      }
      desired.previewed=true;
      motionJob={...desired,preview:true};
      motionWorker.postMessage(motionJob);
    } catch { motionUnavailable=true; motionJob=null; }
  }
  function pump() {
    if (gpuActive || !desired || desired.key === displayed) return;
    const cached = frames.get(desired.key);
    if (cached) { present(cached); ready(desired.key); return; }
    if (active) { previewWhileBusy(); return; }
    const preview = !desired.previewed && !['foliage','bark'].includes(desired.state.view);
    if (!preview && settling) return;
    desired.previewed = true;
    active = {...desired, preview};
    if (worker) worker.postMessage(active);
    else fallback(active).catch(error => {
      active = null;
      showFailure(error);
    });
  }

  function render() {
    queued = false;
    if (!controls.seed.validity.valid) return;
    const state = options(stage);
    describe(state);
    const available=state.view==='woodland' && stage>=34;
    byId('renderer-choice').hidden=!available;
    const forestLink=byId('free-forest');
    forestLink.hidden=!available;
    if (available && !settling) {
      const {seed,habit,age,exposure}=state;
      forestLink.href='./polylepis-forest.html?'+new URLSearchParams({seed,habit,age,exposure});
    }
    gpuActive=available && selector.value==='three';
    surface.hidden=!gpuActive;
    if (!settling && (interacted || location.search)) {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(state)) url.searchParams.set(key, value);
      for (const key of ['walk','look','panX','panY']) if (!(key in state)) url.searchParams.delete(key);
      if (gpuActive) url.searchParams.set('renderer','three');
      else url.searchParams.delete('renderer');
      if (stage < 30) url.searchParams.delete('leafProfile');
      if (photoChoice) url.searchParams.set('ref', photoChoice);
      else url.searchParams.delete('ref');
      if (url.href !== location.href) history.replaceState(null, '', url);
    }
    const {width,height} = field.getBoundingClientRect();
    if (!width || !height) return;
    const viewport = {width,height,density:Math.min(devicePixelRatio,2)};
    if (gpuActive) {
      if (gpuDraw) {
        try {gpuDraw(state,viewport); ready('three');}
        catch(error) {console.warn('Three.js trail unavailable',error);useCanvas();}
      } else if (!loadingGpu) {
        loadingGpu=true;
        status.hidden=false; status.textContent='Growing the 12-tree trail…';
        import('./polylepis-trail.mjs').then(module=>module.createTrail(surface))
          .then(draw=>{gpuDraw=draw;schedule();})
          .catch(error=>{console.warn('Three.js trail unavailable',error);useCanvas();});
      }
      return;
    }
    const key = JSON.stringify([state,viewport]);
    if (desired?.key !== key) desired = {state, viewport, key, previewed:false};
    if (key === displayed) { ready(key); return; }
    status.classList.add('updating');
    status.textContent = 'Rendering the specimen…';
    status.hidden = false;
    pump();
  }

  function schedule() {
    if (queued || !controls.seed.validity.valid) return;
    queued = true;
    window.fieldReady = false;
    requestAnimationFrame(() => {
      try { render(); } catch (error) { showFailure(error); }
    });
  }

  function cameraChanged(moving=true) {
    interacted=true;
    clearTimeout(timer);
    settling=moving;
    if (moving) {
      timer=setTimeout(()=>{settling=false;schedule();},130);
    }
    schedule();
  }
  let turnRemainder=0;
  function turn(delta) {
    const exact=turnRemainder+delta, degrees=Math.round(exact);
    turnRemainder=exact-degrees;
    controls.yaw.value=((controls.yaw.valueAsNumber+degrees+540)%360+360)%360-180;
  }
  function moveTrail(amount) {
    camera.walk=rounded(limit(camera.walk+amount,0,15));
    cameraChanged();
  }
  function pan(dx,dy) {
    const edge=(camera.zoom-1)/2;
    camera.panX=rounded(limit(camera.panX+dx,-edge,edge));
    camera.panY=rounded(limit(camera.panY+dy,-edge,edge));
  }
  function zoom(factor,x=0,y=0) {
    const next=rounded(limit(camera.zoom*factor,1,4)), ratio=next/camera.zoom;
    camera.zoom=next;
    if (cameraView!=='woodland') pan((x-camera.panX)*(1-ratio),(y-camera.panY)*(1-ratio));
    cameraChanged();
  }
  function resetCamera() {
    camera=homeCamera(); controls.yaw.value=0;
    cameraChanged(false);
  }
  byId('reset-camera').addEventListener('click',resetCamera);
  byId('zoom-out').addEventListener('click',()=>zoom(1/1.25));
  byId('zoom-in').addEventListener('click',()=>zoom(1.25));
  byId('walk-forward').addEventListener('click',()=>moveTrail(.75));
  byId('walk-back').addEventListener('click',()=>moveTrail(-.75));
  byId('walk').addEventListener('input',event=>{
    camera.walk=event.target.valueAsNumber;cameraChanged();
  });

  field.addEventListener('wheel',event=>{
    const rect=field.getBoundingClientRect();
    const dy=event.deltaY*(event.deltaMode===1 ? 16 : event.deltaMode===2 ? rect.height : 1);
    if (!dy || (!event.ctrlKey && ((camera.zoom<=1 && dy>0) || (camera.zoom>=4 && dy<0)))) return;
    event.preventDefault();
    zoom(Math.exp(-limit(dy,-300,300)*(event.ctrlKey ? .012 : .0025)),
      (event.clientX-rect.left)/rect.width-.5,(event.clientY-rect.top)/rect.height-.5);
  },{passive:false});
  const pointers=new Map();
  field.addEventListener('pointerdown',event=>{
    if (event.button!==0 || pointers.size>=2) return;
    turnRemainder=0;
    field.focus({preventScroll:true});
    field.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId,[event.clientX,event.clientY]);
  });
  field.addEventListener('pointermove',event=>{
    const before=pointers.get(event.pointerId);
    if (!before) return;
    const now=[event.clientX,event.clientY];
    const other=[...pointers].find(([id])=>id!==event.pointerId)?.[1];
    pointers.set(event.pointerId,now);
    const rect=field.getBoundingClientRect();
    const dx=(now[0]-before[0])/rect.width, dy=(now[1]-before[1])/rect.height;
    if (other) {
      const prev=Math.hypot(before[0]-other[0],before[1]-other[1]);
      const next=Math.hypot(now[0]-other[0],now[1]-other[1]);
      if (prev<2 || next<2) return;
      zoom(next/prev,((before[0]+other[0])/2-rect.left)/rect.width-.5,
        ((before[1]+other[1])/2-rect.top)/rect.height-.5);
      if (cameraView!=='woodland') pan(dx/2,dy/2);
    } else if (event.shiftKey && cameraView!=='woodland') {
      pan(dx,dy);
    } else {
      turn(dx*(cameraView==='woodland' ? 130 : -240));
      if (cameraView==='woodland') camera.look=rounded(limit(camera.look+dy,-.4,.4));
    }
    cameraChanged();
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    field.addEventListener(name,event=>pointers.delete(event.pointerId));

  let heldStep=0, stepFrame=0;
  function stopWalking() {
    cancelAnimationFrame(stepFrame); stepFrame=0; heldStep=0;
  }
  function walkHeld(direction) {
    stopWalking(); heldStep=direction;
    let previous=performance.now()+170;
    function advance(now) {
      if (cameraView!=='woodland' || !heldStep) {stopWalking();return;}
      if (now>previous) {
        moveTrail(direction*2.4*Math.min(.06,(now-previous)/1000));
        previous=now;
      }
      if ((direction>0 && camera.walk>=15) || (direction<0 && camera.walk<=0)) {stopWalking();return;}
      stepFrame=requestAnimationFrame(advance);
    }
    moveTrail(.5*direction);
    stepFrame=requestAnimationFrame(advance);
  }
  field.addEventListener('keyup',event=>{
    if (['w','s','arrowup','arrowdown'].includes(event.key.toLowerCase())) stopWalking();
  });
  field.addEventListener('blur',stopWalking);
  window.addEventListener('blur',stopWalking);
  field.addEventListener('keydown',event=>{
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key=event.key.toLowerCase(), walking=cameraView==='woodland' && stage>=11;
    if (key==='+' || key==='=') zoom(1.25);
    else if(key==='-') zoom(1/1.25);
    else if(key==='home') resetCamera();
    else if(walking && ['w','s','arrowup','arrowdown'].includes(key)) {
      event.preventDefault();
      if (!event.repeat) walkHeld(key==='w' || key==='arrowup' ? 1 : -1);
      return;
    }
    else if(!walking && event.shiftKey && key.startsWith('arrow'))
      pan(key==='arrowleft' ? -.07 : key==='arrowright' ? .07 : 0,key==='arrowup' ? -.07 : key==='arrowdown' ? .07 : 0);
    else if(['arrowleft','arrowright','a','d'].includes(key))
      turn((key==='a' || key==='arrowleft' ? -6 : 6)*(walking?-1:1));
    else return;
    event.preventDefault();cameraChanged();
  });

  photoSelect.addEventListener('change', () => {
    photoChoice = photoSelect.value;
    showPhoto(photoChoice);
    interacted = true;
    schedule();
  });
  for (const input of [...Object.values(controls), ...viewButtons]) {
    input.addEventListener(input === controls.seed ? 'change' : 'input', () => {
      if (viewButtons.includes(input)) selectCamera(input.value);
      if (input.type==='range') updateReadouts(options(stage));
      cameraChanged(input.type==='range');
    });
  }
  controls.seed.addEventListener('change', () => {
    if (!controls.seed.validity.valid) controls.seed.reportValidity();
  });
  byId('new-seed').addEventListener('click', () => {
    controls.seed.value = crypto.getRandomValues(new Uint32Array(1))[0];
    interacted = true;
    schedule();
  });
  render();
  new ResizeObserver(schedule).observe(field);
}

function showFailure(error) {
  const status = byId('render-state');
  const surface=byId('trail-gpu'), selector=byId('trail-renderer');
  selector.value=new URLSearchParams(location.search).get('renderer')==='three' ? 'three' : 'canvas';
  let gpuDraw, loadingGpu=false, gpuActive=false;
  function useCanvas() {
    gpuActive=false; surface.hidden=true; selector.value='canvas';
    selector.querySelector('[value="three"]').disabled=true;
    selector.querySelector('[value="three"]').textContent='Three.js unavailable';
    displayed=''; interacted=true; schedule();
  }
  surface.addEventListener('webglcontextlost',useCanvas);
  selector.addEventListener('change',()=>cameraChanged(false));
  status.hidden = false;
  status.textContent = 'Could not render the specimen. ' + error.message;
  window.fieldReady = false;
}

window.fieldReady = false;
start().catch(showFailure);
