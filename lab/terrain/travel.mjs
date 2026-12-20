import { createPilot, advancePilot, resetWalkMotion, clamp, wrapAngle } from './cajas/experiments/flight/js/motion.js';
import { flightSurfaceAt, FLIGHT_CLEARANCE } from './cajas/experiments/flight/js/flight-dynamics.js';
import { bearing, followHike } from './cajas/experiments/flight/js/expedition-route.js';

// Paired ground and aerial stations in the game's east/south metre coordinates.
const air = {
  toreadora: [3450, -2740, 245, -2.28, -.36],
  luspa: [-445, 1710, 360, -.60, -.37],
  ruta: [2940, -2490, 75, 1.14, -.25],
  grove: [3335, -2620, 50, .02, -.39],
  llaviucu: [8500, 3850, 210, -.98, -.29],
  traverse: [3368, -2775, 73, -1.10, -.46],
  watercourse: [3362, -3614, 29, 1.14, -.46],
  zharos: [-2911, -3516, 95, -.76, -.35],
  charco: [-2895, 6250, 91, .56, -.48],
  ridge: [5700, -3410, 690, -1.97, -.32],
};
function groundStation(site, world, hike) {
  if (site === 'grove' || site === 'ruta' || site === 'traverse') {
    const s = site === 'ruta' ? 28 : site === 'traverse' ? 688 : 600;
    const spot = hike.at(s);
    return [spot.x, spot.z, bearing(spot, hike.at(s + 14)), site === 'traverse' ? -.22 : -.12];
  }
  if (site === 'llaviucu') {
    const { bank, target } = world.llaviucuBoulders.view;
    return [bank.x, bank.z, bearing(bank, target), -.19];
  }
  if (site === 'watercourse') return [3400.573, -3643.359, 2.254, -.38];
  if (site === 'zharos') return [-2993, -3614, -1.02, -.1];
  if (site === 'charco') return [-2756, 6174, -1.21, -.14];
  if (site === 'ridge') return [6244, -3104, -1.85, -.14];
  if (site === 'luspa') return [-700, 1200, -1.18, -.13];
  return [2927, -2430, -1.23, -.12];
}

export function cameraHeight(p, world) {
  if (p.mode === 'walk') return world.sampleHeight(p.x, p.z) + 1.85;
  return Math.max(p.y, flightSurfaceAt(world, p.x, p.z) + FLIGHT_CLEARANCE);
}

// Frame the full outline from inside the park, even for lakes at the map
// boundary. Picking in the landscape itself never invokes this camera move.
export function lakeView(world, id, aspect) {
  const lake = world.lakes.find(lake => lake.sourceId === id);
  const xs = lake.outline.map(p => p[0]), ys = lake.outline.map(p => p[1]);
  const west = Math.min(...xs), east = Math.max(...xs), south = Math.min(...ys), north = Math.max(...ys);
  const center = world.gridToWorld((west+east)/2, (south+north)/2, lake.waterLevel);
  const span = Math.max((east-west)/aspect, north-south) * world.meta.cell;
  const height = Math.max(110, 1.23*span), pitch = -1.04;
  const heading = center.z > 0 ? Math.PI : 0;
  const distance = height / Math.tan(-pitch);
  const x = clamp(center.x, -world.width/2+60, world.width/2-60);
  const z = clamp(center.z+Math.cos(heading)*distance, -world.depth/2+60, world.depth/2-60);
  return { x, z, heading, pitch, y:lake.worldY+height };
}

export function travel(hike, notice) {
  let pilot = createPilot(), guided = null, running = false, offset = 0;
  const keys = new Set();
  function stop() {
    keys.clear();
    guided = null;
    running = pilot.cruising = false;
    pilot.actualSpeed = pilot.bank = 0;
    resetWalkMotion(pilot);
  }
  function place(world, site, mode, saved) {
    stop();
    const next = createPilot();
    next.mode = mode;
    if (saved) {
      const { x, y, z, heading, pitch } = saved;
      Object.assign(next, { x, y, z, heading, pitch });
    } else if (mode === 'walk') {
      [next.x, next.z, next.heading, next.pitch] = groundStation(site, world, hike);
    } else {
      const [x, z, clearance, heading, pitch] = air[site];
      Object.assign(next, { x, z, heading, pitch, y: flightSurfaceAt(world, x, z) + clearance });
    }
    if (mode === 'walk' && world.sampleWater(next.x, next.z)) {
      throw new Error('This viewpoint is on water. Choose a dry walking site.');
    }
    next.y = cameraHeight(next, world);
    pilot = next;
  }
  function toggle() {
    if (running) return stop();
    running = true;
    if (pilot.mode === 'walk') {
      const join = hike.nearest(pilot);
      if (join.distance < 1 && join.s < hike.end.s - .2) {
        guided = { join, index: join.next, direction: 1 };
        offset = 0;
      }
    }
  }
  function look(dx, dy) {
    pilot.heading = wrapAngle(pilot.heading + dx);
    if (guided) offset = wrapAngle(offset + dx);
    pilot.pitch = clamp(pilot.pitch - dy, -1.12, 1.12);
  }
  function tick(dt, world) {
    const p = pilot;
    const held = code => Number(keys.has(code));
    const boost = !!(held('ShiftLeft') || held('ShiftRight'));
    const turn = held('ArrowRight') - held('ArrowLeft');
    const pitch = held('ArrowUp') - held('ArrowDown');
    const forward = held('KeyW') - held('KeyS');
    const side = held('KeyD') - held('KeyA');
    if (guided && (forward || side)) { guided = null; running = false; }
    if (guided) {
      const previous = p.heading;
      const ok = followHike(p, dt, world, hike, guided, boost);
      const target = hike.points[guided.index];
      offset = wrapAngle(offset + turn * dt);
      if (target) {
        const ahead = hike.at(target.s + 9);
        p.heading = wrapAngle(previous + wrapAngle(bearing(p, ahead) + offset - previous) * (1 - Math.exp(-5 * dt)));
      }
      p.pitch = clamp(p.pitch + pitch * dt, -1.12, 1.12);
      if (!ok) { notice(p.walkingBlocked ? 'Path blocked. Turn or reset the view.' : 'End of the Ruta 1 preview.'); stop(); }
      return;
    }
    const flying = p.mode === 'flight';
    if (forward < 0) running = false;
    p.cruising = flying && (running || forward > 0);
    advancePilot(p, {
      forward: forward || Number(running), strafe: side, turn: flying ? turn + side : turn,
      pitch, boost, lift: held('KeyE') - held('KeyQ'),
    }, dt, world);
    if (p.edge || p.walkingBlocked) {
      notice(p.edge ? 'Edge of the map. Turn back toward the park.' : 'Water or steep ground ahead. Turn to continue.');
      stop();
    }
  }
  return {
    get pilot() { return pilot; }, get running() { return running; }, get guided() { return !!guided; },
    // The ground can move under a paused pilot. Save the altitude seen on
    // the editable side without changing the flight path or the reference.
    view(world) { return { ...pilot, y:cameraHeight(pilot,world) }; },
    get moving() { return running || keys.size > 0 || pilot.walkVelocityX || pilot.walkVelocityZ || Math.abs(pilot.bank) > .001; },
    keys, toggle, stop, look, place, tick,
  };
}
