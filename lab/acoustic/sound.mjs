import { clamp, edge, field, ground, perches, gustAt } from './land.mjs';

const db = x => 20 * Math.log10(Math.max(1e-6, x));
const rms = (sum, count) => Math.sqrt(sum/count);
export const defaults = { wind: 82, grass: 70, shore: 74, birds: 68 };
export const anchors = { wind: [-12, 20], grass: [[-4, 15],[4, 21]], shore: [[-2,edge(-2)],[4,edge(4)]], birds: perches };

// Derive two overlapping textures, not semantic stems. Keep the camera channels
// intact for the reference. Measurements are digital levels, not outdoor SPL.
export function analyse(input) {
  const { sampleRate: rate, length, numberOfChannels: channels } = input;
  if (channels > 2 || input.duration < 2 || input.duration > 180)
    throw Error('Choose a mono or stereo clip between 2 seconds and 3 minutes.');
  const peaks = new Float32Array(420);
  const wind = new Float32Array(length), grass = new Float32Array(length);
  const step = Math.round(rate * .1);
  const energy = new Float32Array(Math.ceil(length / step));
  const coefficient = hz => 1 - Math.exp(-2 * Math.PI * hz / rate);
  const a = coefficient(65), b = coefficient(850), c = coefficient(1800);
  let sum = 0, peak = 0;
  for (let channel = 0; channel < channels; channel++) {
    const samples = input.getChannelData(channel);
    let low = 0, mid = 0, high = 0;
    for (let i=0; i<length; i++) {
      const s = samples[i];
      low += a * (s-low);
      mid += b * (s-mid);
      high += c * (s-high);
      wind[i] += (mid-low) / channels;
      grass[i] += (s-high) / channels;
      const bin = Math.floor(i * peaks.length / length);
      peaks[bin] = Math.max(peaks[bin], Math.abs(s));
      peak = Math.max(peak, Math.abs(s));
      sum += s*s;
      energy[Math.floor(i/step)] += s*s / channels;
    }
  }
  if (peak < .0001) throw Error('The clip is silent. Choose another recording.');
  const levels = energy.map((s,i) => db(rms(s, Math.min(step, length-i*step))));
  const sorted = levels.slice().sort();
  const floor = sorted[Math.floor(.1*sorted.length)];
  const span = sorted[Math.floor(.9*sorted.length)]-floor;
  const level = samples => db(rms(samples.reduce((n,v)=>n+v*v,0),length));
  const stats = { duration:input.duration, rate, channels, peak:db(peak), average:db(rms(sum,length*channels)),
    contrast:span, wind:level(wind), grass:level(grass) };
  return { stats, wind, grass, peaks, levels, floor };
}

// Blend tail into head once. Loop from the end of the overlap to avoid replaying it.
function loop(ctx, data, rate) {
  const n = Math.round(rate * .18);
  const buffer = ctx.createBuffer(1, data.length - n, rate);
  const out = buffer.getChannelData(0);
  out.set(data.subarray(n));
  for (let i=0; i<n; i++) {
    const fade = Math.PI*.5*i/n;
    out[out.length-n+i] = data[data.length-n+i]*Math.cos(fade) + data[i]*Math.sin(fade);
  }
  return buffer;
}

// Seeded surf, shaped by the measured 100 ms envelope. No claim of recovered waves.
function ripples(analysis) {
  const { levels, floor, stats } = analysis;
  const rate = stats.rate;
  const data = new Float32Array(Math.min(rate*19, analysis.wind.length));
  let seed = 53, slow = 0, fast = 0, sum = 0;
  for (let i=0; i<data.length; i++) {
    const t = i/rate, index = Math.floor(t*10);
    const env = j => clamp((levels[j % levels.length]-floor)/Math.max(6,stats.contrast));
    const swell = env(index) + (env(index+1)-env(index))*(t*10-index);
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    const white = seed / 2147483648 - 1;
    slow += .045 * (white-slow);
    fast += (.17+.24*swell) * (white-fast);
    const wave = .5 + .5 * Math.sin(2.6*t + .7*Math.sin(1.35*t));
    data[i] = (fast-slow) * (.18 + wave*wave) * (.5 + .5*swell);
    sum += data[i]**2;
  }
  const scale = .085 / rms(sum,data.length);
  return data.map(s=>s*scale);
}

export const slots = ['wind','grass','brush','water','lap','birds','reply'];
export function layerSources(bank) {
  const own = (...keys) => keys.filter(key => bank[key]);
  return {wind:own('wind'),grass:own('grass','brush'),shore:own('water','lap'),birds:own('birds','reply')};
}

// Optional mono/stereo field clips. Downmix before positional playback and match
// average level with a peak cap so switching clips doesn't cause a gain jump.
export function prepareLayer(input) {
  if (input.duration < .5 || input.duration > 45 || input.numberOfChannels>2)
    throw Error('Use mono or stereo layer clips from 0.5 to 45 seconds.');
  const data = input.getChannelData(0).slice();
  if (input.numberOfChannels===2) {
    const right=input.getChannelData(1);
    for (let i=0;i<data.length;i++) data[i]=(data[i]+right[i])*.5;
  }
  const peak=data.reduce((n,x)=>Math.max(n,Math.abs(x)),0);
  if (peak<.0001) throw Error('One layer is silent. Choose another clip.');
  const level=rms(data.reduce((n,x)=>n+x*x,0),data.length);
  const scale=Math.min(.75/peak,.085/level);
  const fade=Math.round(.012*input.sampleRate);
  return data.map((x,i)=>x*scale*Math.min(1,i/fade,(data.length-i-1)/fade));
}

export function createMix(ctx, input, analysis, bank) {
  const { stats } = analysis;
  const gain = (dest, value=0) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(dest);
    return node;
  };
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -9;
  limit.ratio.value = 12;
  limit.knee.value = 5;
  limit.connect(ctx.destination);
  const master = gain(limit), dry = gain(master), space = gain(master);
  const sources = [], layers = {};
  const soften = (param,v,s=.05) => param.setTargetAtTime(v,ctx.currentTime,s);
  const makeSource = (buffer, dest, offset=0) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(dest);
    sources.push([source, offset % buffer.duration]);
  };
  const normalize = value => Math.min(120, .09 * 10 ** (-value/20));
  // A short taper avoids a hard discontinuity at the dry reference loop.
  const fade = Math.round(.009*stats.rate);
  for (let c=0;c<input.numberOfChannels;c++) {
    const samples=input.getChannelData(c);
    for (let i=0;i<fade;i++) {
      samples[i] *= i/fade;
      samples[samples.length-1-i] *= i/fade;
    }
  }
  makeSource(input, gain(dry, normalize(stats.average)));
  const wind = loop(ctx,analysis.wind,stats.rate);
  const grass = loop(ctx,bank.grass ?? analysis.grass,stats.rate);
  const water = loop(ctx,bank.lap ?? bank.water ?? ripples(analysis),stats.rate);
  const ripple = bank.water ? loop(ctx,bank.water,stats.rate) : water;
  for (const key of Object.keys(anchors)) {
    const bus = gain(space);
    const meter = ctx.createAnalyser();
    meter.fftSize = 512;
    bus.connect(meter);
    layers[key] = { bus, meter, samples:new Float32Array(meter.fftSize) };
  }
  // Manual attenuation in field(). Keep the listener at the origin and rotate
  // relative emitter coordinates, including sources outside the field of view.
  function emitter(key) {
    const pan = new PannerNode(ctx,{panningModel:'HRTF',rolloffFactor:0});
    pan.connect(layers[key].bus);
    const place = (p,x,z,height) => {
      const dx=x-p.x, dz=z-p.z;
      const vertical = height - (ground(p.x,p.z)+1.58);
      const depth = dz*Math.cos(p.yaw) - dx*Math.sin(p.yaw);
      soften(pan.positionX, dx*Math.cos(p.yaw) + dz*Math.sin(p.yaw));
      soften(pan.positionZ, depth*Math.cos(p.pitch) - vertical*Math.sin(p.pitch));
      soften(pan.positionY, depth*Math.sin(p.pitch) + vertical*Math.cos(p.pitch));
    };
    return {pan,place};
  }
  function point(key, buffer, [x,z], volume, offset=0) {
    const {pan,place}=emitter(key);
    makeSource(buffer,gain(pan,volume),offset);
    const height=ground(x,z)+(key==='wind'?3:.24);
    return p=>place(p,x,z,height);
  }
  const windLevel = normalize(stats.wind);
  const shelter = ctx.createBiquadFilter();
  shelter.type='lowpass';
  shelter.connect(layers.wind.bus);
  makeSource(wind,gain(shelter,.66*windLevel));
  const gust = bank.wind
    ? point('wind',loop(ctx,bank.wind,stats.rate),anchors.wind,.88)
    : point('wind',wind,anchors.wind,.85*windLevel,1.32);
  const bladeLevel=bank.grass ? .68 : .53*normalize(stats.grass);
  const blades = anchors.grass.map((position,i)=>point('grass',grass,position,bladeLevel,.35+2.3*i));
  const lap = point('shore',water,anchors.shore[0],1.03);
  const side = point('shore',ripple,anchors.shore[1],.65,.32);

  // Short field events are single plays. A bird call follows the moving bird
  // until the clip ends, even after it passes behind the listener.
  const bird=emitter('birds');
  const brush=emitter('grass');
  const clips={};
  for (const id of ['brush','birds','reply']) {
    if (!bank[id]) continue;
    const buffer=ctx.createBuffer(1,bank[id].length,stats.rate);
    buffer.copyToChannel(bank[id],0);
    clips[id]=buffer;
  }
  const voices=new Map();
  function trigger(buffer,dest,volume) {
    if(!buffer || voices.has(dest)) return;
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    source.connect(gain(dest,volume));
    source.onended=()=>voices.delete(dest);
    voices.set(dest,source);
    source.start();
  }
  const start = ctx.currentTime+.025;
  for (const [source,offset] of sources) source.start(start,offset);
  let stepDistance=0, contact=null, solo=null;
  const call = id => trigger(clips[id] ?? clips.birds ?? clips.reply,bird.pan,.79);
  return {
    setMode(spatial) {
      soften(dry.gain, spatial?0:1);
      soften(space.gain, spatial?1:0);
    },
    setSolo(key) {
      solo=key;
      if(key==='birds') call('birds');
    },
    setVolume(value) { soften(master.gain,value); },
    update(p, moved, settings, animal) {
      const f = field(p);
      gust(p);
      for (const blade of blades) blade(p);
      lap(p);
      side(p);
      const strength=gustAt(animal.time);
      soften(shelter.frequency, 2600-2250*f.lee,.15);
      f.wind *= .68+.55*strength;
      const vegetation=f.grass;
      f.grass *= .24+.36*strength+(moved ? .48 : 0);
      stepDistance = vegetation>.4 ? stepDistance + moved*vegetation : 0;
      if(moved && stepDistance>.5 && !voices.has(brush.pan)) {
        stepDistance=0;
        contact=[p.x+.35,p.z-.2,ground(p.x,p.z)+.6];
        trigger(clips.brush,brush.pan,.93);
      }
      if(contact) brush.place(p,...contact);
      const [x,y,z]=animal.position;
      bird.place(p,x,z,y);
      f.birds=1/(1+(Math.hypot(x-p.x,z-p.z)/12)**2);
      if(animal.call) call(animal.call);
      for (const [key,{bus}] of Object.entries(layers))
        soften(bus.gain, solo && key!==solo ? 0 : f[key]*settings[key]/100,.09);
    },
    meters() {
      const values = {};
      for (const [key,{meter,samples}] of Object.entries(layers)) {
        meter.getFloatTimeDomainData(samples);
        values[key] = clamp((db(rms(samples.reduce((n,x)=>n+x*x,0),samples.length))+60)/48);
      }
      return values;
    },
    elapsed() { return Math.max(0,ctx.currentTime-start) % input.duration; },
    dispose() {
      for (const [source] of sources) source.stop();
      for (const voice of voices.values()) voice.stop();
      limit.disconnect();
    },
  };
}
