// Polylepis field study. Lengths and radii are in metres; y points up.
// The branching habits are visual hypotheses derived from the local field
// crops. 'Age' and 'exposure' are artistic parameters, not calibrated ages
// or site measurements.
import {random} from '../scripts/plant_lsystem3d.mjs';

import {compareCrowns} from './polylepis-study.mjs';

const between = (rng, low, high) => low + (high - low) * rng();
const clamp = value => Math.max(0, Math.min(1, value));
const unit = vector => {
  const norm = Math.hypot(...vector) || 1;
  return vector.map(value => value / norm);
};
const direction = (azimuth, pitch) => [
  Math.cos(azimuth) * Math.cos(pitch), Math.sin(pitch), Math.sin(azimuth) * Math.cos(pitch)
];

// Partition the random streams by origin, so suppressing small shoots or
// adding another stem never rerolls the shape of an existing axis.
function stream(seed, id) {
  let hash = (seed >>> 0) ^ 2166136261;
  for (let i = 0; i < id.length; ++i) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619);
  return random(hash);
}

// A run maintains its heading for several internodes, then a takeover by a
// side shoot bends it onto the next heading. The transition has finite length.
function trace(start, length, radius, targets, elbow, rootFlare = false) {
  const steps = Math.max(5, Math.min(46, Math.ceil(length / .10)));
  const points = [[...start.slice(0, 3), radius * (rootFlare ? 1.24 : 1)]];
  let j = 0;
  for (let i = 1; i <= steps; ++i) {
    const u = (i - .5) / steps;
    while (j + 2 < targets.length && u >= targets[j + 1].at) ++j;
    const from = targets[j], to = targets[j + 1];
    let t = clamp((u - from.at) / (to.at - from.at));
    t = clamp((t - elbow) / (1 - elbow));
    t *= t * (3 - 2 * t);
    const heading = unit(from.d.map((v, k) => v + t * (to.d[k] - v)));
    const prev = points.at(-1), tip = i / steps;
    const p = heading.map((v, k) => prev[k] + v * length / steps);
    const flare = rootFlare ? 1 + .24 * Math.exp(-tip * 17) : 1;
    points.push([...p, radius * (.035 + .965 * (1 - tip) ** .79) * flare]);
  }
  return points;
}

function leader(seed, id, start, length, radius, azimuth, splay, options) {
  const rng = stream(seed, id);
  const kinked = options.habit === 'zigzag';
  const base = (kinked ? 1.16 : .99) - .38 * options.exposure + splay;
  const count = kinked ? 6 : 5;
  const targets = [];
  const sign = rng() < .5 ? -1 : 1;
  for (let j = 0; j < count; ++j) {
    const t = j / (count - 1);
    const bend = (j % 2 ? -1 : 1) * sign;
    const pitch = base + bend * between(rng, .12, kinked ? .72 : .40) + .13 * t;
    const yaw = azimuth + bend * between(rng, .12, kinked ? 1.35 : .85) + between(rng, -.25, .25);
    targets.push({at: j && j < count - 1 ? t + between(rng, -.055, .055) : t, d: direction(yaw, pitch)});
  }
  return trace(start, length, radius, targets, kinked ? .69 : .18, true);
}

// Start each axis at an actual sampled node of its parent. A woody branch
// initially travels outward, then its younger end recovers toward the light.
function lateral(axes, seed, id, parent, fraction, length, spread, pitch, rise, radiusRatio, kinked) {
  const rng = stream(seed, id);
  const source = axes[parent];
  const start = source.points[Math.round(fraction * (source.points.length - 1))];
  const turn = between(rng, -.76, .76), dip = between(rng, -.34, .26);
  const targets = [
    {at: 0, d: direction(spread, pitch)},
    {at: between(rng, .23, .39), d: direction(spread + turn, pitch + dip)},
    {at: between(rng, .57, .77), d: direction(spread - turn * .45, pitch + rise * .64)},
    {at: 1, d: direction(spread + turn * .62, pitch + rise)}
  ];
  const order = source.order + 1;
  const points = trace(start, length, start[3] * radiusRatio, targets, kinked ? .63 : .17);
  axes.push({points, order, parent});
  return axes.length - 1;
}

function addScaffolds(axes, stem, seed, id, length, azimuth, settings, count) {
  const rng = stream(seed, id);
  const outward = between(rng, -.8, .8);
  const kinked = settings.habit === 'zigzag';
  for (let i = 0; i < count; ++i) {
    // A long side limb at mid-trunk makes a window beneath its distal sprays.
    const u = .20 + i * .61 / Math.max(1, count - 1) + between(rng, -.055, .055);
    const spread = azimuth + outward + i * 2.19 + between(rng, -.48, .48);
    const low = i === 1 || (kinked && i === 0);
    const pitch = low ? between(rng, -.04, .25) : between(rng, .51, 1.1);
    const reach = length * (1 - .69 * u) * between(rng, .46, .74);
    const branch = lateral(axes, seed, id + ':' + i, stem, u, reach, spread,
      pitch, between(rng, .24, .83), between(rng, .52, .75), kinked);
    if (low) {
      lateral(axes, seed, id + ':r' + i, branch, between(rng, .42, .67), reach * .51,
        spread + between(rng, 1.0, 2.1), between(rng, .98, 1.24), .14, .60, false);
    }
  }
}

function growTerminalShoots(axes, seed, settings) {
  // The lowest third of each elongated scaffold remains largely clear. Bud
  // survival varies by axis; some limbs end bare, others carry a fan of shoots.
  for (let parent = 0; parent < axes.length; parent++) {
    const source = axes[parent], order = source.order;
    if (order >= 4 || source.bare) continue;
    const rng = stream(seed, 'terminal:' + parent);
    if (order > 0 && rng() < (order === 3 ? .26 : .10)) continue;
    const ps = source.points;
    let length = 0;
    for (let j = 1; j < ps.length; ++j) {
      length += Math.hypot(ps[j][0] - ps[j-1][0], ps[j][1] - ps[j-1][1], ps[j][2] - ps[j-1][2]);
    }
    if (length < .13) continue;
    const count = order === 0 ? 3 : order === 1 ? 2 + Math.floor(rng() * 3) : 1 + Math.floor(rng() * 3);
    const start = order === 0 ? .72 : between(rng, .34, .58);
    const phase = rng() < .5 ? -1 : 1;
    for (let j = 0; j < count; j++) {
      const u = start + (.96 - start) * (j + between(rng, .08, .72)) / count;
      const index = Math.max(1, Math.round(u * (ps.length - 1)));
      const a = ps[index - 1], b = ps[index];
      const tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const yaw = Math.atan2(tz, tx), inclination = Math.atan2(ty, Math.hypot(tx, tz));
      const side = j % 2 ? -phase : phase;
      // A side bud explores outward; its last two runs angle back up.
      const spread = yaw + side * between(rng, .59, 1.80);
      const pitch = Math.max(-.38, Math.min(1.25, inclination * between(rng, .41, .91) + between(rng, -.41, .34)));
      const ratio = order === 0 ? between(rng, .15, .29) : between(rng, .27, .60);
      const reach = Math.max(.065, length * ratio * (1.20 - .35 * u));
      lateral(axes, seed, 'bud:' + parent + ':' + j, parent, u, reach, spread,
        pitch, between(rng, .10, .65), between(rng, .44, .64), settings.habit === 'zigzag');
    }
  }
}

// A surviving side bud forks from an established twig. Keep the longer
// daughter on the original axis so the older scaffold keeps its silhouette.
export function addTerminalForks(tree, seed) {
  const {axes} = tree;
  const parents = new Set(axes.map(axis => axis.parent));
  axes.forEach((axis, index) => {
    const {points, order, dead, bare, fieldSpur} = axis;
    if (order < 3 || dead || bare || fieldSpur || parents.has(index) || points.length < 5) return;
    const rng = stream(seed, 'fine fork:' + index);
    const span = Math.hypot(...points.at(-1).slice(0, 3).map((v, k) => v - points[0][k]));
    if (span < .23 || rng() < .24) return;

    const node = Math.round(between(rng, .39, .57) * (points.length - 1));
    const origin = points[node], before = points[node - 1], after = points[node + 1];
    const dx = after[0] - before[0], dy = after[1] - before[1], dz = after[2] - before[2];
    const yaw = Math.atan2(dz, dx);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    const side = rng() < .5 ? -1 : 1;
    const turn = side * between(rng, .45, 1.02);
    const reach = Math.min(.38, span * between(rng, .25, .40));
    const radius = origin[3] * between(rng, .43, .60);
    const crownPitch = Math.min(1.24, pitch + between(rng, .16, .52));
    const daughter = trace(origin, reach, radius, [
      {at: 0, d: direction(yaw + turn * .66, pitch)},
      {at: .46, d: direction(yaw + turn, crownPitch)},
      {at: 1, d: direction(yaw + turn * .76, crownPitch)}
    ], .12);

    // Share the parent cross section across the daughters at the junction.
    // Relax back to the original taper over the remaining continuation.
    let widest = Math.sqrt(origin[3] ** 2 - radius ** 2);
    for (let i = node + 1; i < points.length; i++) {
      points[i][3] = Math.min(points[i][3], widest);
      widest = points[i][3];
    }
    for (const p of daughter) p[1] = Math.max(0, p[1]);
    axis.fineDaughter = axes.length;
    axes.push({points:daughter, order:order+1, parent:index, terminalFork:true});
  });
}

// Reconcile branch widths at every junction, including coincident daughters.
// This is the pipe relationship in Runions et al. (2007) §2: the supporting
// cross section accumulates the areas of the axes above it. A mature stem
// also retains some older wood after live shoots have been shed.
function supportJunctions(axes) {
  const children = axes.map(axis => new Float64Array(axis.points.length));
  for (let i = axes.length - 1; i >= 0; --i) {
    const axis = axes[i], points = axis.points, areas = children[i];
    let area = .0016 ** 2;
    for (let j = points.length - 1; j >= 0; --j) {
      area += areas[j];
      points[j][3] = Math.max(points[j][3], Math.sqrt(area));
      area = points[j][3] ** 2;
    }
    if (axis.parent >= 0) {
      const origin = points[0], parent = axes[axis.parent].points;
      const index = parent.findIndex(p => p[0] === origin[0] && p[1] === origin[1] && p[2] === origin[2]);
      if (index >= 0) children[axis.parent][index] += points[0][3] ** 2;
    }
  }
}

// The seated-person reference shows a long, thick axis carrying its crown
// past a low saddle. Interpolate a few structural landmarks in three dimensions
// rather than constraining the angle of every internode independently.
function recliningBeam(seed, id, base, span, radius, yaw, age, worn) {
  const rng = stream(seed, id);
  const sign = rng() < .5 ? -1 : 1;
  const bearing = (x, y, z) => [
    base[0] + Math.cos(yaw) * x - Math.sin(yaw) * z,
    y,
    base[2] + Math.sin(yaw) * x + Math.cos(yaw) * z
  ];
  const contact = radius * between(rng, .47, .78);
  const arch = span * between(rng, .13, .24);
  const bend = sign * span * between(rng, .10, .22);
  const rise = span * (.55 - .15 * age) * between(rng, .82, 1.16);
  const knots = [
    base.slice(0, 3),
    bearing(span * .16, base[1] + arch * .79, bend * .10),
    bearing(span * .34, base[1] + arch, bend * .60),
    bearing(span * .58, contact * 1.6, bend),
    bearing(span * .70, contact, bend * .61),
    bearing(span * .81, contact + .26 * rise, bend * .15),
    bearing(span * .89, contact + .64 * rise, -bend * .34),
    bearing(span, contact + rise, -bend * .72)
  ];
  if (worn) {
    // Touchdown is a run of loaded wood. Individual axes bridge rock-sized
    // hollows, settle almost flat, or turn around an obstruction in depth.
    const wear = stream(seed, id + ':wear');
    const profile = wear(), crest = between(wear, .20, .41);
    const land = between(wear, .46, .67), lift = between(wear, land + .05, .86);
    const height = arch * (profile < .36 ? .53 : between(wear, .85, 1.20));
    const shear = span * between(wear, .06, .20) * (wear() < .5 ? -1 : 1);
    knots[1] = bearing(span * crest*.5, base[1] + height*.68, bend*.34);
    knots[2] = bearing(span * crest, base[1] + height, bend*.56 - shear*.27);
    knots[3] = bearing(span * land, radius*.83, bend+shear*.31);
    knots[4] = bearing(span * lift, radius*.66 + (profile > .73 ? height*.34 : 0), bend+shear);
    knots[5] = bearing(span * (lift+.34*(1-lift)), contact + .30*rise, bend*.53 + shear*1.14);
    knots[6] = bearing(span * between(wear, .87, .98), contact + .54*rise, -bend*.32 + shear*1.57);
    knots[7] = bearing(span * between(wear, .81, 1.13), contact + rise*between(wear, .60, 1.1), -bend*.63+shear*1.12);
  }
  const points = [];
  const steps = 6;
  for (let j = 0; j < knots.length - 1; j++) {
    const a = knots[Math.max(0, j-1)], b = knots[j], c = knots[j+1], d = knots[Math.min(j+2, knots.length-1)];
    for (let n = 0; n < steps; n++) {
      const t = n / steps, t2 = t*t, t3 = t2*t;
      const p = b.map((v,k) => .5 * (2*v + (-a[k]+c[k])*t +
        (2*a[k]-5*v+4*c[k]-d[k])*t2 + (-a[k]+3*v-3*c[k]+d[k])*t3));
      const u = (j + t) / (knots.length - 1);
      const retained = u < .64 ? 1 - .57*u : .635 * ((1-u)/.36) ** .76;
      const r = radius * retained * (1 + .21 * Math.exp(-u*19));
      // The saddle rests on the ground; the renderer may bury part of the
      // irregular underside, while the entire centreline stays above it.
      if (u > .20) p[1] = Math.max(r * .93, p[1]);
      points.push([...p, r]);
    }
  }
  points.push([...knots.at(-1), worn ? radius*.088 : .002]);
  return points;
}

function beamLeaders(axes, parent, seed, id, span, yaw, age) {
  const rng = stream(seed, id);
  const count = 2 + Number(age > .52);
  for (let i = 0; i < count; i++) {
    const u = .15 + i*.54 / (count - 1) + between(rng, -.055, .055);
    const outward = yaw + (i % 2 ? 1 : -1) * between(rng, .76, 2.60);
    const branch = lateral(axes,seed,id+':'+i,parent,u,span*between(rng,.32,.62),
      outward,between(rng,.48,.99),between(rng,.18,.57),between(rng,.36,.68),true);
    addScaffolds(axes,branch,seed,id+':scaffolds:'+i,span*.40,outward,
      {habit:'zigzag'}, 2);
  }
}

// These are short, tapered woody toes emerging from the basal flare. The
// photo shows partial exposure near boulders. Most of each root lies underground.
function rootToes(axes, seed, radius, age, yaw, worn) {
  const rng = stream(seed, 'root toes');
  const trunk = axes[0].points;
  const count = 2 + Math.floor(rng()*3);
  for (let i = 0; i < count; i++) {
    const a = yaw + (i + rng()*.56) * Math.PI * 2 / count;
    const index = Math.min(3,1 + Math.floor(rng()*3)), start = trunk[index];
    const reach = radius * between(rng, 2.1, 4.2) * (.55 + age) * (worn ? .61 : 1);
    const width = radius * between(rng,.31,.48);
    const curl = between(rng,-.62,.62);
    const points = [];
    for (let n=0;n<=8;n++) {
      const t=n/8, turn = a + curl*t*(worn ? 1.8 : 1);
      points.push([start[0]+Math.cos(turn)*reach*t,
        start[1]*(1-t)**1.7 + Math.sin(t*Math.PI)*radius*.15,
        start[2]+Math.sin(turn)*reach*t, width*(1-(worn ? .75 : .98)*t)**1.1]);
    }
    axes.push({parent:0,order:1,root:true,points});
  }
}

// The wood entering the soil occupies the spaces between individual root
// flanges. A wide horizontal terminal ring made the old upright look sawn off.
function rootCollar(axes, seed, age, yaw) {
  const ps=axes[0].points, base=ps[0], radius=base[3];
  const rng=stream(seed,'buried collar');
  const count=3+Number(age>.52)+Number(rng()<.38);
  const phase=yaw+between(rng,-.72,.72);
  const largest=Math.floor(rng()*count);
  const collarHeight=radius*1.1;
  for (const p of ps) {
    const u=clamp((p[1]-base[1])/collarHeight);
    if (u===1) break;
    p[3] *= .68+.32*u*u*(3-2*u);
  }
  for(let i=0;i<count;i++) {
    const a=phase+(i+between(rng,-.18,.18))*Math.PI*2/count;
    const dominant=i===largest;
    const reach=radius*(dominant ? between(rng,1.75,2.29) : between(rng,.93,1.70));
    const width=radius*(dominant ? between(rng,.43,.52) : between(rng,.29,.44));
    const h=radius*between(rng,.66,1.26);
    const start=ps.slice(0,Math.min(12,ps.length)).reduce((near,p)=>
      Math.abs(p[1]-h)<Math.abs(near[1]-h) ? p : near);
    const curve=between(rng,-.46,.46);
    const points=[];
    for(let n=0;n<=10;n++) {
      const t=n/10, angle=a+curve*t, run=reach*t;
      // The shoulder begins inside the stem, crosses its wall, then widens
      // into a low ridge whose last exposed wood tapers into the ground.
      const r=width*(.42+.83*Math.sin(Math.PI*t**.70))*(1-.81*t)+.002;
      points.push([start[0]+Math.cos(angle)*run,start[1]*(1-t)**2.35,
        start[2]+Math.sin(angle)*run,r]);
    }
    axes.push({order:1,parent:0,root:true,points});
  }
}

function plantBase(points) {
  // A planted root collar starts vertically then follows the leaning axis.
  // This gives the basal cross-section a ground-facing plane at every yaw.
  const base = points[0], reach = base[3]*2.6;
  for (const p of points.slice(1)) {
    const d = Math.hypot(p[0]-base[0],p[1]-base[1],p[2]-base[2]);
    if (d >= reach) break;
    const u = d/reach, blend = u*u*(3-2*u);
    p[0] = base[0]+(p[0]-base[0])*blend;
    p[2] = base[2]+(p[2]-base[2])*blend;
    p[1] = base[1] + d*(1-blend)+(p[1]-base[1])*blend;
  }
}

function terminalTakeover(axes, beam, seed, id, span, yaw) {
  // A lateral takes over from the loaded arm just below its broken end.
  // Two unequal shoots interrupt what would be a long tapered spear.
  const rng = stream(seed, id);
  const rise = lateral(axes,seed,id+':leader',beam,.82,span*between(rng,.24,.39),
    yaw+between(rng,.8,1.64),between(rng,.44,.92),.37,.73,true);
  lateral(axes,seed,id+':sibling',beam,.94,span*between(rng,.08,.17),
    yaw-between(rng,.54,1.35),between(rng,.35,.78),.42,.71,true);
  addScaffolds(axes,rise,seed,id+':crown',span*.26,yaw+.86,{habit:'leaning'},2);
}

function oldScars(axes, seed, age) {
  // Thick survivors can retain a short snag and a collar of wound wood.
  // Attach after live branching so a healed stub cannot sprout a leafy crown.
  const old = axes.filter(a=>a.order <= 1 && !a.root && a.points[0][3] > .047);
  for (const axis of old) {
    const parent = axes.indexOf(axis), rng = stream(seed,'scar:'+parent);
    if (rng() > .61*age) continue;
    const u = between(rng,.20,.70), ps=axis.points, mid=Math.round(u*(ps.length-1));
    const p=ps[mid], width=p[3]*between(rng,.22,.43), azimuth=between(rng,0,2*Math.PI);
    const d=direction(azimuth,between(rng,-.23,.68));
    const reach=p[3]+width*between(rng,.92,2.0);
    const points=[0,.58,.84,1].map((t,i)=>[p[0]+d[0]*reach*t,
      p[1]+d[1]*reach*t+width*.43*t*t,p[2]+d[2]*reach*t,width*[1.36,1,.89,.67][i]]);
    axes.push({parent,order:axis.order+1,dead:true,points});
    for(let j=Math.max(0,mid-3);j<=Math.min(ps.length-1,mid+3);j++)
      ps[j][3] *= 1+.16*Math.exp(-((j-mid)**2)/2.6);
  }
}

// Interpolate old structural landmarks in x/y/z and radius. The radius stays
// large through the horizontal run and begins tapering near its distal fork.
function oldRibbon(knots) {
  const out = [];
  for (let i=0;i<knots.length-1;i++) {
    const a=knots[Math.max(0,i-1)], b=knots[i], c=knots[i+1], d=knots[Math.min(i+2,knots.length-1)];
    const count=Math.max(3,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1],c[2]-b[2])/.11));
    for (let j=0;j<count;j++) {
      const t=j/count, t2=t*t, t3=t2*t;
      const p=b.map((v,k)=>.5*(2*v+(-a[k]+c[k])*t+(2*a[k]-5*v+4*c[k]-d[k])*t2
        +(-a[k]+3*v-3*c[k]+d[k])*t3));
      out.push(p);
    }
  }
  out.push([...knots.at(-1)]);
  return out;
}

function spreadingStool(seed, length, radius, yaw, settings, population) {
  const rng=stream(seed,'mature horizontal framework');
  const age=settings.age, r=radius*(1.80+.70*age), height=length*between(rng,.92,1.12);
  // Positive 's' is out along the ground beam; the standing leader sits at
  // its root end and leans away. 'd' is depth into the woodland.
  const at=(s,y,d,w)=>[-s*Math.cos(yaw)-d*Math.sin(yaw),y,-s*Math.sin(yaw)+d*Math.cos(yaw),w];
  const reach=length*between(rng,1.32,1.63), bulge=between(rng,.85,1.16);
  const sign=rng()<.5 ? -1 : 1;
  const spine=oldRibbon([
    at(0,0,0,r*1.1),at(-.04,.35,.04,r),at(-.18,.84,.09,r*.83),
    at(-.36,1.25,.17,r*.68),at(-.41,height*.44,.32,r*.56),
    at(-.15,height*.64,.42,r*.41),at(-.52,height*.84,.59,r*.26),
    at(-.39,height*.94,.69,r*.125),at(-.65,height,.83,r*.035)
  ]);
  plantBase(spine);
  const axes=[{order:0,parent:-1,points:spine}];
  // Attach the horizontal limb to the upright's old basal crotch. A bench of
  // several metres stays clear of live buds between the root and distal rise.
  const seatBase=spine.find(p=>p[1]>.72);
  const path=(s,y,d,w)=>[seatBase[0]-s*Math.cos(yaw)-d*Math.sin(yaw),y,seatBase[2]-s*Math.sin(yaw)+d*Math.cos(yaw),w];
  const beamR=r*between(rng,1.09,1.32);
  const settle=between(rng,.59,.77), crest=between(rng,.25,.46), curl=between(rng,.30,.78)*sign;
  // The far crown may fail, recover sideways, or retain an upright fork.
  // Survival and basal wood are independent of the rest of the individual's seed.
  const recovery=population ? stream(seed,'distal recovery')()-.18*(settings.exposure-.5) : 1;
  const broken=recovery<.24;
  const beamKnots=[
    [...seatBase.slice(0,3),beamR],
    path(reach*.12,.80*bulge,curl*.31,beamR*.96),
    path(reach*crest,1.04*bulge,curl*.61,beamR*.88),
    path(reach*.54,.88*bulge,curl*.78,beamR*.81),
    path(reach*settle,.61*bulge,curl*1.12,beamR*.78),
    path(reach*.84,beamR*.66,curl*1.24,beamR*.67),
    path(reach*.92,.38*bulge,curl*.73,beamR*.53),
    path(reach,between(rng,.63,1.12),curl*.32,beamR*.32),
    path(reach*1.055,between(rng,1.15,1.62),curl*.54,beamR*.15)
  ];
  if (broken) {
    beamKnots.splice(7,2,
      path(reach*.98,beamR*.52,curl*.52,beamR*.44),
      path(reach*1.025,beamR*.70,curl*.34,beamR*.37));
  }
  const beam=oldRibbon(beamKnots);
  axes.push({order:1,parent:0,points:beam,bare:true});

  // Upward leaders concentrate at the stool and far end. One upper crown
  // reaches backward, leaving open air above the load-bearing middle.
  const back=lateral(axes,seed,'returning crown',0,.47,reach*between(rng,.49,.65),
    yaw+Math.PI+between(rng,-.18,.18),between(rng,.16,.32),between(rng,.12,.40),.82,true);
  addScaffolds(axes,back,seed,'returning crown laterals',length*.49,yaw+Math.PI,settings,3);
  const high=lateral(axes,seed,'standing fork',0,.61,length*.56,
    yaw+between(rng,-.48,.52),.55,.65,.76,true);
  addScaffolds(axes,high,seed,'upper fork laterals',length*.55,yaw,settings,2);
  lateral(axes,seed,'rear rising fork',0,.34,length*.69,yaw+sign*1.55,.80,.38,.70,true);
  const endFans=[];
  if (!broken) {
    const sideways=recovery<.50;
    const far=lateral(axes,seed,'distal crown',1,sideways ? .72 : .89,length*between(rng,.49,.70),
      yaw+Math.PI+sign*(between(rng,.31,.68)+(sideways ? 1.0 : 0)),sideways ? .48 : .83,.41,.73,true);
    addScaffolds(axes,far,seed,'distal crown laterals',length*.37,yaw+Math.PI,settings,2);
    if (!sideways) lateral(axes,seed,'distal takeover',1,.97,length*.43,yaw+Math.PI-sign*.92,.62,.55,.76,true);
    endFans.push(far);
  }

  // Distinct older fans gather at the distal junction and behind the upright.
  // Each retains sibling shoots near its rim, giving the crowns mass without
  // filling the seating-height opening along the centre of the horizontal arm.
  const rear=lateral(axes,seed,'back crown leader',0,.37,length*between(rng,.62,.83),
    yaw+Math.PI-sign*between(rng,.89,1.54),between(rng,.62,.93),.29,.78,true);
  if (recovery>=.5) {
    const side=lateral(axes,seed,'outer crown leader',1,.86,length*between(rng,.41,.57),
      yaw+Math.PI-sign*between(rng,.55,1.18),between(rng,.71,.97),.25,.64,true);
    endFans.push(side);
  }
  for (const [j, support] of [back,high,rear,...endFans].entries()) {
    const previous=axes[support].points, a=previous[0], b=previous.at(-1);
    const bearing=Math.atan2(b[2]-a[2], b[0]-a[0]);
    const spread=j<3 ? length*.42 : length*.29;
    const branches=j===0 || j===2 ? 4 : 3;
    for (let i=0;i<branches;i++) {
      const u=(i+1)/(branches+1)*.67+.27;
      const out=bearing+(i%2 ? -1 : 1)*between(rng,.63,1.68);
      const fork=lateral(axes,seed,'crown fan:'+j+':'+i,support,u,
        spread*between(rng,.62,.97),out,between(rng,-.05,.68),between(rng,.29,.69),.66,true);
      addScaffolds(axes,fork,seed,'spray fan:'+j+':'+i,spread*.85,out,settings,2+Number(rng()>.4));
    }
  }

  // A separate old axis runs beneath part of the heavy arm and sets down in
  // its own plane. It is irregular dead wood and cannot host a foliage spray.
  const persistence=population ? stream(seed,'resting wood')()+.14*(age-.7) : 1;
  if (persistence<.3) return axes;
  const heel=spine.find(p=>p[1]>.24);
  const rail=oldRibbon([[...heel.slice(0,3),beamR*.55],at(reach*.13,.36,-sign*.20,beamR*.52),
    at(reach*.28,.18,-sign*.27,beamR*.48),at(reach*.40,.25,-sign*.55,beamR*.42),
    at(reach*.54,.13,-sign*.38,beamR*.35),at(reach*.64,.075,sign*.04,beamR*.25),
    at(reach*.72,.035,sign*.20,beamR*.14)]);
  if (persistence < .58) {
    // The shorter residual runner splays away from the main beam in depth.
    const turn=sign*between(stream(seed,'root splay'),.64,1.18);
    const c=Math.cos(turn),s=Math.sin(turn);
    for(const p of rail) {
      const x=p[0]-heel[0], z=p[2]-heel[2];
      p[0]=heel[0]+.63*(x*c-z*s);
      p[2]=heel[2]+.63*(x*s+z*c);
    }
  }
  axes.push({order:1,parent:0,points:rail,bare:true,dead:true});
  return axes;
}

export function growWood(seed, options = {}) {
  const stage = options.stage ?? 4;
  const age = clamp(options.age ?? .68), exposure = clamp(options.exposure ?? .52);
  const habit = options.habit ?? 'leaning';
  const settings = {age, exposure, habit};
  const rng = stream(seed, 'form');
  const azimuth = between(rng, -.74, .74);
  const length = between(rng, 3.7, 4.65) * (.62 + .55 * age);
  const radius = between(rng, .09, .14) * (.48 + .82 * age);
  // Keep the heavily spanning stool as one old growth history alongside
  // the earlier low arched forms. Exposure and maturity bias its frequency.
  const population = stage >= 26;
  const spans = !population || stream(seed,'crotch survival')() < .45 + .34*(age-.63) + .15*(exposure-.5);
  if (stage >= 24 && habit === 'reclining' && age >= .63 && spans) {
    const axes=spreadingStool(seed,length,radius,azimuth,settings,population);
    growTerminalShoots(axes,seed,settings);
    supportJunctions(axes);
    oldScars(axes,seed,age);
    if (stage >= 31) rootCollar(axes,seed,age,azimuth);
    else rootToes(axes, seed, axes[0].points[0][3]*.72, age, azimuth, true);
    for (const axis of axes) for (const p of axis.points) p[1]=Math.max(0,p[1]);
    return {axes};
  }
  const aged = clamp((age - .27) / .52);
  const field = stage >= 13;
  const reclining = field && habit === 'reclining' && age > .27;
  const beamSpan = length * (.70 + .55 * aged);
  const beamRadius = radius * (1.02 + aged);
  const main = reclining ? recliningBeam(seed, 'reclining main', [0,0,0], beamSpan, beamRadius, azimuth, age, stage >= 18) :
    leader(seed, 'main', [0, 0, 0], length, radius, azimuth, 0, settings);
  if (stage >= 18) plantBase(main);
  const axes = [{parent: -1, order: 0, points: main}];

  if (reclining) beamLeaders(axes, 0, seed, 'beam leaders', beamSpan, azimuth, age);
  else if (stage >= 2) addScaffolds(axes, 0, seed, 'main:scaffolds', length, azimuth, settings, 4);
  if (reclining && stage >= 18) terminalTakeover(axes,0,seed,'end of beam',beamSpan,azimuth);
  if (stage >= 3) {
    // Basal stems grow from staggered nodes on one stool. Young specimens
    // usually keep one axis, mature ones may carry two younger cohorts.
    const basal = stream(seed, 'stool');
    const cohorts = Number(age > between(basal, .15, .64)) + Number(age > between(basal, .48, .96));
    const handed = basal() < .5 ? -1 : 1;
    for (let n = 0; n < cohorts; n++) {
      const id = 'cohort:' + n, trunk = axes[0].points;
      const base = trunk[1 + Math.floor(basal() * Math.min(4, trunk.length - 2))];
      const side = n ? -handed : handed;
      const yaw = azimuth + side * between(basal, .66, 2.60) * (1 - .36 * exposure);
      const reach = length * between(basal, .59, .96);
      const points = leader(seed, id, base, reach, base[3] * between(basal, .44, .71),
        yaw, between(basal, -.18, .25), settings);
      const stem = axes.length;
      axes.push({order: 0, parent: 0, points});
      addScaffolds(axes, stem, seed, id + ':scaffolds', reach, yaw, settings, 2 + Number(basal() > .4));
    }
  }
  if (field && !reclining && age > .48 && stream(seed, 'old arm')() < .42 * aged) {
    const first = 2 + Math.floor(stream(seed, 'old arm origin')() * 4);
    const outward = azimuth + between(stream(seed, 'old arm bearing'), 1.78, 3.7);
    const points = recliningBeam(seed, 'old arm', main[first], beamSpan*.82, radius*1.18, outward, age, stage >= 18);
    const beam = axes.length;
    axes.push({parent:0,order:1,points});
    beamLeaders(axes, beam, seed, 'old arm leaders', beamSpan*.82, outward, age);
    if (stage >= 18) terminalTakeover(axes,beam,seed,'end of arm',beamSpan*.82,outward);
  }
  if (stage >= 4) {
    growTerminalShoots(axes, seed, settings);
    supportJunctions(axes);
    if (stage >= 18 && age > .45) oldScars(axes,seed,age);
  } else {
    attachBaselineCrown(axes, seed);
  }
  if (field) {
    if (stage >= 31 && age > .30) rootCollar(axes,seed,age,azimuth);
    else if (age > .30) rootToes(axes, seed, reclining ? beamRadius : radius, age, azimuth, stage >= 18);
    for (const axis of axes) for (const p of axis.points) p[1] = Math.max(0, p[1]);
  }
  return {axes};
}

function attachBaselineCrown(axes, seed) {
  const tip = axes[0].points.at(-1);
  const nodes = compareCrowns(seed).fork;
  const owners = [0];
  const at = node => [...node.p.map((v, k) => v + tip[k]), node.radius];
  for (let i = 1; i < nodes.length; ++i) {
    const node = nodes[i];
    owners[i] = axes.length;
    axes.push({parent: owners[node.parent], order: 3,
      points: [at(nodes[node.parent]), at(node)]});
  }
}
