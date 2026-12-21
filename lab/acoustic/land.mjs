// Local metres. The view faces down the valley toward -Z. This is a study, not a survey.
export const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n));
const { sin, cos, hypot, PI } = Math;
export const pathX = z => 1.8 * sin(.29 * z) + .65 * cos(.48 * z);
export const edge = x => 1.2 * sin(.43*x) + .6 * cos(.82*x) - .4;
export function ground(x, z) {
  const d = z - edge(x);
  const side = Math.min(1, Math.abs(x - pathX(z)) / 6);
  const slope = .19 + .018 * side + .015 * sin(.3 * z + .18*x) + .008 * cos(x * .72 - z * .4);
  return d <= 0 ? d * .23 : d * slope + side * clamp(d / 4) * (.29 + .22 * sin(x + z * .5));
}
export const rock = { x: 6, z: 12, radius: 2.65 };
export const stations = [
  { name:'Overlook', x:pathX(25), z:25, yaw:-.13, pitch:-.20 },
  { name:'Shelter', x:9.6, z:11, yaw:-.52, pitch:-.16 },
  { name:'Shore', x:pathX(2), z:2, yaw:-.35, pitch:-.21 },
];
export function walk(p, right, forward, dt) {
  const stride = dt * 3.4 / Math.max(1, hypot(right, forward));
  let x = clamp(p.x + stride * (right * cos(p.yaw) + forward * sin(p.yaw)), -13, 13);
  let z = clamp(p.z + stride * (right * sin(p.yaw) - forward * cos(p.yaw)), edge(x) + .45, 30);
  const dx = x - rock.x, dz = z - rock.z, r = hypot(dx,dz);
  if (r < rock.radius) {
    x = rock.x + dx / r * rock.radius;
    z = rock.z + dz / r * rock.radius;
  }
  const moved = hypot(x-p.x, z-p.z);
  Object.assign(p, {x,z});
  return moved;
}

// A crosswind from the left. The outcrop casts a soft shadow downwind.
export function field(p) {
  const d = p.z - edge(p.x);
  const lee = clamp((p.x-rock.x)/2) * clamp(1 - Math.abs(p.z-rock.z)/5);
  const grass = clamp(Math.abs(p.x - pathX(p.z)) / 1.4);
  return {
    distance: d,
    wind: (.38 + .62 * clamp(d/23)) * (1-.87*lee),
    shore: 1 / (1 + (d / 6) ** 1.75),
    grass: (.08 + grass*.92) * clamp(d/4) * (1-.55*lee),
    lee,
  };
}

// Keep the listener free to turn during the guided descent.
export function descend(p, dt) {
  const before = p.z;
  p.z = Math.max(stations[2].z, p.z - 1.75*dt);
  p.x = pathX(p.z);
  return before - p.z;
}

// One bird between two visible rocks. An approach triggers a single crossing.
// Calls and wing motion share the same clock, including a pause in playback.
export const perches = [
  [-5, ground(-5,16)+1.13, 16],
  [rock.x, ground(rock.x,rock.z)+3.72, rock.z],
];
export function createBird() {
  let perch = 0, lift = null, ready = 0, nextCall = .35, previous = 0;
  return function update(p, time, moving) {
    const [x,y,z] = perches[perch], [tx,ty,tz] = perches[1-perch];
    const distance = hypot(x-p.x,z-p.z);
    let call = null;
    if (moving && distance < 6.7 && time >= ready) {
      lift = time;
      ready = time + 9;
      nextCall = time + 6;
      call = 'birds';
    } else if (time >= nextCall && distance < 25) {
      call = perch ? 'birds' : 'reply';
      nextCall = time + (moving ? 10 : 6) + 2*sin(time);
    }
    const flying = lift!==null;
    const t = flying ? clamp((time-lift)/2.7) : 0;
    const progress = t*t*(3-2*t);
    // Arc downhill to keep the crossing visible from the trail.
    const position = [x + (tx-x)*progress, y+(ty-y)*progress + 1.1*sin(t*PI),
      z+(tz-z)*progress - 2.8*sin(t*PI)];
    if (flying && t===1) {
      perch=1-perch;
      lift=null;
    }
    const result = { position, flying:flying && t<1, heading:Math.atan2(tx-x,tz-z-(flying?7*cos(t*PI):0)),
      time, call, changed: time!==previous && flying };
    previous=time;
    return result;
  };
}

export function gustAt(time) {
  return .52 + .28*sin(.81*time) + .2*sin(1.92*time+.55);
}
