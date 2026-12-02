// Local field photos resolve foliage masses and the bare lower limbs. Leaf
// placement follows the Cajas pocket flora's crowded terminal shoots. Azuay
// voucher HA 5455 describes three or five leaflets on a P. reticulata specimen.
// https://herbario.uazuay.edu.ec/muestras/polylepis-reticulata-5455
import {random} from '../scripts/plant_lsystem3d.mjs';

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const add = (a, b, length = 1) => [a[0] + b[0] * length, a[1] + b[1] * length, a[2] + b[2] * length];
const diff = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function unit(a) {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
}

function perpendicular(axis) {
  return unit(cross(axis, Math.abs(axis[1]) > .9 ? [0, 0, 1] : [0, 1, 0]));
}

function radial(u, v, angle) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
}

function twigPoint(points, fraction) {
  const index = (points.length - 1) * fraction;
  const i = Math.min(Math.floor(index), points.length - 2);
  const direction = diff(points[i + 1], points[i]);
  return {point: add(points[i], direction, index - i), direction: unit(direction)};
}

// Some upper stretches lie between established leaf fans. Rank existing
// woody nodes by their distance to finer shoot tips to locate these gaps in
// three dimensions, then build an oblique lateral and several unequal fingers.
export function addCrownLaterals(tree, options = {}) {
  const {seed=40,stage=25,age=.68}=options;
  if (stage<25 || tree.axes.some(a=>a.fieldSpur)) return tree;
  const tips=tree.axes.filter(a=>!a.dead && !a.bare && a.order>=3).map(a=>a.points.at(-1));
  if (!tips.length) return tree;
  const height=Math.max(...tips.map(p=>p[1]));
  const mid=tips.reduce((sum,p)=>add(sum,p,1/tips.length),[0,0,0]);
  const candidates=[];
  for (const [i, axis] of tree.axes.entries()) {
    if (axis.dead || axis.bare || axis.root || axis.order>2) continue;
    const n=axis.points.length;
    const rng=random(seed ^ Math.imul(i+1,0x7ff98355));
    for (const t of [.33,.54,.73,.85]) {
      const k=Math.max(1,Math.min(n-2,Math.floor((n-1)*(t+(rng()-.5)*.07))));
      const p=axis.points[k];
      if (!p || p[1]<height*(.40+.07*(1-age)) || p[3]<.007) continue;
      let best=Infinity, nearest=null;
      for (const tip of tips) {
        const d=Math.hypot(...diff(p,tip));
        if (d<best) {best=d;nearest=tip;}
      }
      if (best<.29) continue;
      const score=best*(.82+.35*rng())*(axis.order===1 ? 1.16 : 1);
      candidates.push({i,k,p,nearest,best,score});
    }
  }
  const chosen=[];
  const count=1 + Math.floor(3.8*age);
  candidates.sort((a,b)=>b.score-a.score);
  // Reserve one broad upper shoulder on a substantial exposed support; the
  // other laterals stay twiggy. A series of equally fine sprouts reads as
  // noise when the specimen is viewed from the opposite side.
  const shoulders=candidates.filter(c=>tree.axes[c.i].order===1 && c.p[3]>.018);
  const shoulderScore=c=>c.score*(.75+Math.hypot(c.p[0]-mid[0],c.p[2]-mid[2])/height);
  shoulders.sort((a,b)=>shoulderScore(b)-shoulderScore(a));
  if (shoulders.length) candidates.unshift(shoulders[0]);
  for (const site of candidates) {
    if (chosen.length>=count) break;
    if (chosen.some(c=>c.i===site.i || Math.hypot(...diff(c.p,site.p))<height*.17)) continue;
    chosen.push(site);
    const parent=tree.axes[site.i];
    const rng=random(seed ^ Math.imul(site.i+site.k+1,0x214e39ef));
    const forward=unit(diff(site.nearest,site.p));
    const parentDir=unit(diff(parent.points[site.k+1],parent.points[site.k-1]));
    let side=unit(cross(parentDir,[0,1,0]));
    if (Math.hypot(...side)<.5) side=[1,0,0];
    const turn=rng()<.5 ? -1 : 1;
    const shoulder=chosen.length===1 && age>.48;
    const out=unit([site.p[0]-mid[0],0,site.p[2]-mid[2]]);
    const bearing=unit(add(add(forward,side,turn*(.62+.68*rng())),out,shoulder ? .94 : 0));
    const length=(shoulder ? 1.25 : 1)*Math.min(1.26, Math.max(.44,site.best*1.15))*(.73+.34*age);
    const radius=Math.min(.035,Math.max(.009,site.p[3]*.38));
    const points=[[...site.p.slice(0,3),radius]];
    let last=site.p;
    for(let j=1;j<=8;j++) {
      const t=j/8;
      const dir=unit([bearing[0]+side[0]*Math.sin(t*4)*.28,
        .13+.59*t+Math.max(0,bearing[1])*.4,
        bearing[2]+side[2]*Math.sin(t*4)*.28]);
      last=add(last,dir,length/8);
      points.push([...last,radius*(1-.93*t)]);
    }
    const parentIndex=tree.axes.length;
    const order=Math.max(2,parent.order+1);
    tree.axes.push({points, parent:site.i, order, fieldSpur:'arm'});
    const fingers=(shoulder ? 6 : 3)+Math.floor(rng()*3), phase=TAU*rng();
    for(let j=0;j<fingers;j++) {
      const k=2+Math.floor(j*(points.length-3)/fingers);
      const start=points[k], tangent=unit(diff(points[k+1],points[k-1]));
      const u=perpendicular(tangent), v=cross(tangent,u);
      const f=unit(add(radial(u,v,phase+j*GOLDEN),tangent,.54));
      const reach=length*(.23+.32*rng())*(1-j/fingers*.32)*(shoulder ? 1.38 : 1);
      const width=start[3]*(.33+.18*rng()), branch=[[...start.slice(0,3),width]];
      let pos=start;
      for(let h=1;h<=5;h++) {
        const t=h/5, dir=unit(add(f,[0,1,0],.22+.55*t));
        pos=add(pos,dir,reach/5);
        branch.push([...pos,width*(1-.88*t)]);
      }
      tree.axes.push({points:branch,parent:parentIndex,order:order+1,fieldSpur:shoulder && j%3!==1 ? 'fan' : 'finger'});
    }
  }
  return tree;
}

const sprayCache = new WeakMap();
function sprays(tree, seed, layered = false) {
  const cached = sprayCache.get(tree);
  if (cached?.seed === seed && cached.layered === layered) return cached.sprays;

  const result = [];
  const parents = new Set();
  for (const axis of tree.axes) if (!axis.terminalFork) parents.add(axis.parent);
  tree.axes.forEach(({points, order, dead, terminalFork}, i) => {
    if (terminalFork || dead || order < 2 || points.length < 2) return;
    const rng = random((seed ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
    const terminal = !parents.has(i);
    if (rng() < (terminal ? .10 : .62)) return;
    // Short side shoots emerge at alternate positions, following the terminal
    // stretch of the parent twig. A few parents retain only their distal tuft.
    const count = terminal ? 4 + Math.floor(rng() * 5) : 2 + Math.floor(rng() * 3);
    const lower = terminal ? .30 + .38 * rng() : .66 + .15 * rng();
    const turn = rng() * TAU, vigour = .72 + rng() * .58;
    for (let j = 0; j < count; j++) {
      const fraction = lower + (1 - lower) * (j + .4 * rng()) / count;
      const {point, direction} = twigPoint(points, fraction);
      const u = perpendicular(direction);
      const lateral = radial(u, cross(direction, u), turn + j * GOLDEN + rng() * .42);
      const axis = unit(add(add(lateral, direction, .38 + .58 * rng()), [0, 1, 0], .18));
      const length = (.068 + .070 * rng()) * vigour;
      const end = add(point, axis, length);
      result.push({point, axis, length, end, seed: Math.floor(rng() * 0x7fffffff), parent: i});
    }
  });
  if (layered) {
    // An outer woody twig carries several spur generations. Each new point
    // remains attached to an existing shoot, even when its leaf planes rotate.
    const parents = result.slice();
    for (const spray of parents) {
      const rng = random(spray.seed ^ 0x2fcb8ab1);
      const u = perpendicular(spray.axis), v = cross(spray.axis, u);
      const angle = rng() * TAU, count = 2 + Math.floor(rng() * 3);
      for (let j = 0; j < count; j++) {
        const root = add(spray.point, spray.axis, spray.length * (.32 + .62 * j/count));
        const axis = unit(add(radial(u, v, angle + GOLDEN*j), spray.axis, .54 + rng()));
        const length = spray.length * (.54 + .64 * rng());
        result.push({point: root, end: add(root, axis, length), axis, length,
          seed: Math.floor(rng() * 0x7fffffff), parent: spray.parent});
      }
    }
  }
  sprayCache.set(tree, {seed, layered, sprays: result});
  return result;
}

export function foliageFocus(tree, {seed = 40, project, stage = 8, yaw = 0} = {}) {
  if (stage>=28) {
    const turn=yaw*Math.PI/180, sin=Math.sin(turn), cos=Math.cos(turn);
    const candidates=sprays(tree,seed,true).map(spray=>{
      const p=add(spray.point,spray.axis,spray.length*.78);
      const depth=p[0]*sin+p[2]*cos;
      return {p,depth,x:p[0]*cos-p[2]*sin,y:p[1]-.075*depth,spray};
    });
    // Prefer the forward edge of a real leafy spray with neighbouring axes in
    // view. Dense projected cells score below an equally well-lit protrusion.
    const grid=new Map(), cell=(x,y)=>Math.floor(x/.10)+','+Math.floor(y/.10);
    for(const c of candidates) {
      const key=cell(c.x,c.y), g=grid.get(key) || {near:-Infinity,count:0};
      g.near=Math.max(c.depth,g.near); g.count++; grid.set(key,g);
    }
    let peak=-Infinity, focus=null;
    for(const c of candidates) {
      let count=0, ahead=0;
      for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) {
        const g=grid.get(cell(c.x+i*.10,c.y+j*.10));
        if (g) {count+=g.count; ahead+=Math.max(0,g.near-c.depth);}
      }
      const crosswise=1-Math.abs(c.spray.axis[0]*sin+c.spray.axis[2]*cos);
      const score=.67*c.depth+.34*c.y+.5*crosswise+.46*c.spray.length
        -.038*Math.max(0,count-20)-.40*Math.max(0,4-count)-.67*ahead;
      if(score>peak){peak=score;focus=c.p;}
    }
    if(focus) return focus;
  }
  let focus = null, best = -Infinity;
  for (const spray of sprays(tree, seed)) {
    const score = project ? project(spray.end)[2] + spray.end[1] * .30 : spray.end[1] + spray.end[0] * .18;
    if (score > best) { best = score; focus = spray.end; }
  }
  return focus ?? tree.axes[0]?.points.at(-1)?.slice(0, 3) ?? [0, 0, 0];
}

const upper = ['#414d39', '#526044', '#64704f', '#77805b', '#85906b'];
const pale = ['#737e6e', '#8b9682', '#a1ab95'];

function leafBlade(ctx, base, tip, side, colour) {
  ctx.beginPath();
  ctx.moveTo(base[0], base[1]);
  const dx = tip[0] - base[0], dy = tip[1] - base[1];
  ctx.quadraticCurveTo(base[0] + dx * .55 + side[0], base[1] + dy * .55 + side[1], tip[0], tip[1]);
  ctx.quadraticCurveTo(base[0] + dx * .55 - side[0], base[1] + dy * .55 - side[1], base[0], base[1]);
  ctx.fillStyle = colour;
  ctx.fill();
}

function drawSpray(ctx, spray, options) {
  const {project, scale, stage} = options;
  const rng = random(spray.seed);
  const u = perpendicular(spray.axis), v = cross(spray.axis, u);
  const a = project(spray.point), b = project(spray.end);
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = '#675944'; ctx.lineWidth = Math.max(.36, .0015 * scale); ctx.stroke();
  const count = stage >= 30 ? 5 + Math.floor(rng() * 4) : 10 + Math.floor(rng() * 8), phase = TAU * rng();
  const tone = Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const progress = (i + rng() * .35) / count;
    const t = stage >= 10 ? .31 + .69 * Math.pow(progress, .69) : .10 + .90 * progress;
    const start = add(spray.point, spray.axis, t * spray.length);
    const azimuth = phase + i * GOLDEN + rng() * .48;
    const ray = radial(u, v, azimuth);
    const length = (.031 + rng() * .019) * (.84 + .26 * Math.sin(t * Math.PI));
    const direction = unit(add(ray, spray.axis, .45 + rng() * .85));
    if (stage >= 9) {
      const span0 = perpendicular(direction);
      const span = radial(span0, cross(direction, span0), (rng() - .5) * 1.26);
      let normal = unit(cross(span, direction));
      if (normal[1] < 0) normal = normal.map(v => -v);
      drawCompound(ctx, start, direction, span, normal, .011 + rng() * .0105, rng, options, tone);
      continue;
    }
    const end = add(start, direction, length);
    const base = project(start), tip = project(end);
    const edge = project(add(start, radial(u, v, azimuth + Math.PI / 2), length * .33));
    const side = [edge[0] - base[0], edge[1] - base[1]];
    const colours = rng() < .19 ? pale : upper;
    const shade = Math.min(colours.length - 1, Math.max(0, tone + Math.floor(rng() * 3) - 1));
    const colour = colours[shade];
    leafBlade(ctx, base, tip, side, colour);
  }
}

function notchedLeaflet(ctx, base, tip, edge, colour, detail) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1];
  const wx = edge[0] - base[0], wy = edge[1] - base[1];
  if (!detail) {
    leafBlade(ctx, base, tip, [wx, wy], colour);
    return;
  }
  // Obovate margin with a shallow notch in the rounded distal end. The width
  // comes from the projected leaf plane, so an edge-on blade narrows naturally.
  const vertex = (t, side) => [base[0] + dx*t + wx*side, base[1] + dy*t + wy*side];
  ctx.beginPath(); ctx.moveTo(...base.slice(0, 2));
  ctx.bezierCurveTo(...vertex(.25, .48), ...vertex(.75, 1.42), ...vertex(.93, .69));
  ctx.quadraticCurveTo(...vertex(1.06, .24), ...vertex(.91, .0));
  ctx.quadraticCurveTo(...vertex(1.04, -.36), ...vertex(.90, -.73));
  ctx.bezierCurveTo(...vertex(.70, -1.32), ...vertex(.12, -.62), ...base.slice(0, 2));
  ctx.fillStyle = colour; ctx.fill();
}

// Macro surface study informed by Simpson (1979), fig. 22, and HA 5455.
// The longitudinal midrib curves in three dimensions, while the thin margin
// rolls toward the lower face. The dense lower indumentum reads as diffuse felt.
// Boza Espinoza & Kessler (2022), treatments 1, 20, 21 and 41:
// https://doi.org/10.3897/phytokeys.203.83529 . Dimensions below are mm for
// the largest lateral blade. Pair weights and between-leaf variation are model
// choices. HA 314 records five leaflets as usual on the simpsoniae gathering.
// https://herbario.uazuay.edu.ec/muestras/polylepis-simpsoniae-314
const leafProfiles = {
  reticulata: {pairs:[1,2,2,2,3,3,3,4], length:[9,22], width:[4,11], rachis:[11,29],
    waist:.58, notch:.15, teeth:[3,5], smooth:.58, toothStart:.63, depth:.085,
    lower:['#a7a995','#b8b8a4','#c3c1ad'], hair:1.1},
  simpsoniae: {pairs:[2,2,2,3], length:[9,16], width:[4,11], rachis:[15,39],
    waist:.49, notch:.09, teeth:[2,4], smooth:.55, toothStart:.55, depth:.084,
    lower:['#a7aa93','#b9b9a1','#c8c6b0'], hair:.6},
  incana: {pairs:[1], length:[14,27], width:[4,7], rachis:[6,16],
    waist:.60, notch:.035, teeth:[5,9], smooth:0, toothStart:.23, depth:.16,
    lower:['#929282','#a6a695','#b6b7a3'], hair:.22},
  lanuginosa: {pairs:[2,3], length:[17,28], width:[7,14], rachis:[29,49],
    waist:.51, notch:.08, teeth:[8,9], smooth:0, toothStart:.18, depth:.16,
    lower:['#b6a579','#c7b485','#d8c397'], hair:2.0}
};

function profiledMargin(ctx, xy, profile, rng) {
  const count = rng() < profile.smooth ? 0 :
    profile.teeth[0] + Math.floor(rng() * (1 + profile.teeth[1] - profile.teeth[0]));
  const notch = profile.notch * (.8 + rng() * .35);
  const base = profile === leafProfiles.incana ? .19 : .08;
  const waist = profile.waist;
  // Rounded crenations occupy only the distal section in the reticulata group.
  const drawHalf = side => {
    const controls = [[0,0], [.045,base], [.11,base+.27]];
    const teeth = side === 1 ? Math.ceil(count / 2) : Math.floor(count / 2);
    const envelope = t => Math.sqrt(Math.max(0,1-((t-waist)/(t < waist ? waist : 1-waist))**2));
    for (let i=0;i<=22;i++) {
      const t = .16 + .80*i/22;
      const phase = (t-profile.toothStart)/(.98-profile.toothStart);
      const crenation = teeth && phase>0 ? profile.depth*(.5+.5*Math.cos(2*Math.PI*teeth*phase)) : 0;
      controls.push([t, (envelope(t)-crenation)*side]);
    }
    controls[1][1]*=side; controls[2][1]*=side;
    controls.push([.985,.27*side],[1,.16*side],[1-notch,0]);
    return controls;
  };
  const outline = [...drawHalf(1), ...drawHalf(-1).reverse().slice(1)];
  ctx.beginPath();
  ctx.moveTo(...xy(0,0));
  // Quadratic interpolation preserves the rounded lobes at each crenation.
  for(let i=1;i<outline.length-1;i++){
    const [t,w]=outline[i], [t1,w1]=outline[i+1];
    ctx.quadraticCurveTo(...xy(t,w),...xy((t+t1)/2,(w+w1)/2));
  }
  ctx.closePath();
}

function macroBlade(ctx, attachment, direction, wide, normal, length, halfWidth, colour, lower, options, key, profile) {
  const {project,scale} = options;
  const rand=random(key);
  const petiolule=.0009+rand()*.0024;
  const start=add(attachment,direction,petiolule);
  const a=project(attachment), b=project(start);
  ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
  ctx.strokeStyle=lower?'#a6a68c':'#83906d'; ctx.lineWidth=Math.max(.52,scale*.00065); ctx.stroke();
  const curl=.035+rand()*.065;
  const skew=(rand()-.5)*.052;
  const point=(t,w)=>{
    const dome=Math.sin(Math.PI*t);
    const middle=add(add(add(start,direction,t*length),wide,skew*dome*length),
      normal,length*(.12*dome-curl*t*t));
    return project(add(add(middle,wide,w*halfWidth),normal,-w*w*halfWidth*.23));
  };
  const xy=(t,w)=>point(t,w).slice(0,2);
  const outline=()=>{
    if (profile) return profiledMargin(ctx,xy,profile,rand);
    const side=1;
    ctx.beginPath(); ctx.moveTo(...xy(0,0));
    ctx.bezierCurveTo(...xy(.16,.53*side),...xy(.55,1.23*side),...xy(.78,1.06*side));
    ctx.bezierCurveTo(...xy(.94,.99*side),...xy(1.03,.46*side),...xy(1.0,.27*side));
    ctx.quadraticCurveTo(...xy(.99,.13*side),...xy(.92,0));
    ctx.quadraticCurveTo(...xy(1.01,-.16),...xy(.985,-.34));
    ctx.bezierCurveTo(...xy(.995,-.66),...xy(.86,-1.08),...xy(.74,-1.02));
    ctx.bezierCurveTo(...xy(.49,-1.05),...xy(.095,-.60),...xy(0,0));
    ctx.closePath();
  };
  const L=point(.59,-1), R=point(.59,1);
  const fullWidth=Math.hypot(L[0]-R[0],L[1]-R[1]);
  // A low-contrast reflected light on the skylit half, intrinsic to the fixed
  // light direction. The camera turns a leaf edge-on by actual foreshortening.
  const lit=wide[1]-.45*wide[0]+.2*wide[2]>0 ? 1 : -1;
  if (fullWidth>1.4) {
    const grad=ctx.createLinearGradient(L[0],L[1],R[0],R[1]);
    const stops=lower ? [0,.37,.52,.73,1] : [0,.24,.46,.54,.81,1];
    const light=lower ? [-15,-1,4,2,-12] : [-15,0,15,-8,2,-12];
    for (let i=0;i<stops.length;i++) grad.addColorStop(stops[i],adjust(colour,light[lit>0?i:light.length-1-i]));
    ctx.fillStyle=grad;
  } else ctx.fillStyle=colour;
  outline(); ctx.fill();
  if (lower && fullWidth>3) {
    ctx.strokeStyle=adjust(colour,-34); ctx.lineWidth=Math.max(.42,.00033*scale);
    ctx.stroke();
  }
  if (fullWidth<2 || length*scale<10) return;
  // The depressed upper midvein catches a thin shadow; below it rises in
  // diffuse light. Paired fine secondary veins stay fainter than the midrib.
  ctx.lineWidth=Math.max(.38,scale*.00023);
  ctx.strokeStyle=adjust(colour,lower?-47:-17);
  ctx.beginPath(); ctx.moveTo(...xy(.04,0));
  ctx.quadraticCurveTo(...xy(.47,0),...xy(.81,0)); ctx.stroke();
  ctx.lineWidth=Math.max(.27,scale*.00012);
  if (lower) {
    ctx.strokeStyle=adjust(colour,-19);
    for (const t of [.31,.51,.67]) for (const s of [-1,1]) {
      ctx.beginPath(); ctx.moveTo(...xy(t,0));
      ctx.quadraticCurveTo(...xy(t+.05,.29*s),...xy(t+.14,.64*s)); ctx.stroke();
    }
    const hairs=profile ? Math.round(9+profile.hair*9) : 15;
    for(let i=0;i<hairs;i++){
      const t=.12+rand()*.70;
      const span=Math.sin(Math.PI*t)*.72;
      const w=(rand()*2-1)*span;
      ctx.strokeStyle=adjust(colour,5+Math.floor(rand()*10));
      ctx.beginPath(); ctx.moveTo(...xy(t,w));
      ctx.lineTo(...xy(t+(.012+.02*rand())*(profile?.hair ?? 1),w+.03)); ctx.stroke();
    }
  } else {
    ctx.strokeStyle=adjust(colour,-7);
    for(const t of [.32,.57]) for(const side of [-1,1]) {
      ctx.beginPath(); ctx.moveTo(...xy(t,0));
      ctx.quadraticCurveTo(...xy(t+.045,.32*side),...xy(t+.12,.57*side)); ctx.stroke();
    }
  }
}

const shades=new Map();
function adjust(colour,delta) {
  const key=colour+':'+delta;
  if(shades.has(key)) return shades.get(key);
  const value=parseInt(colour.slice(1),16);
  const channels=[value>>16,(value>>8)&255,value&255].map(v=>Math.max(0,Math.min(255,v+delta)));
  const answer='rgb('+channels.join(',')+')';
  shades.set(key,answer);
  return answer;
}

// One front-facing compound leaf for the calibrated specimen plate. Use the
// same organ generator and orientation for every species comparison.
export function drawSpecimenLeaf(ctx, options, seed) {
  drawCompound(ctx, [0,0,0], [0,1,0], [1,0,0], [0,0,1], .017, random(seed), options, 1);
}

function drawCompound(ctx, start, forward, span, surface, size, rng, options, tone) {
  const {project, scale} = options;
  const origin = project(start);
  const profile = options.stage >= 30 ?
    (Object.hasOwn(leafProfiles,options.leafProfile) ? leafProfiles[options.leafProfile] : leafProfiles.reticulata) : null;
  // Isolate compound-leaf randomness so changing the pair count preserves all
  // shoot positions and the phyllotaxis of neighbouring leaves.
  if (profile) rng = random(Math.floor(rng()*0x7fffffff));
  const maturity = rng();
  const measure = (range, t) => .001*(range[0] + (range[1]-range[0])*t);
  if (profile) size = measure(profile.length,maturity);
  const rachis = profile ? measure(profile.rachis,.78*maturity+.22*rng()) : size * (1.05 + .52 * maturity);
  const end = project(add(start, forward, rachis));
  const detail = scale * size > 5;
  if (detail) {
    ctx.beginPath(); ctx.moveTo(origin[0], origin[1]); ctx.lineTo(end[0], end[1]);
    ctx.strokeStyle = '#8b8162'; ctx.lineWidth = Math.max(.38, .00055 * scale); ctx.stroke();
  }
  const pairs = profile ? profile.pairs[Math.floor(rng()*profile.pairs.length)] : rng() < .41 ? 2 : 1;
  const count = 2 * pairs + 1;
  const face = project(add(start, surface, 1))[2] - origin[2];
  const palette = face < -.12 ? pale : upper;
  const tint = Math.min(palette.length - 1, Math.max(0, tone + (rng() < .32 ? 1 : 0)));
  for (let j = 0; j < count; j++) {
    const terminal = j === count - 1;
    const f = terminal ? 1 : (Math.floor(j / 2) + .68) / (pairs + .67);
    const side = j % 2 ? 1 : -1;
    // Basal pairs fan outward, with the nearest pair turning towards the tip.
    const spread = profile ? 1.10 + (1-f)*1.6 : 1.03;
    const blade = terminal ? forward : unit(add(forward, span, side * (spread + .52 * rng())));
    const base = add(start, forward, rachis * f);
    const pairFromTip = pairs - Math.floor(j/2);
    const ratio = profile ? (pairFromTip === Math.min(2,pairs) ? 1 : .81+.16*rng()) :
      .87 + .12 * rng() + (terminal ? 0 : .06);
    const length = size * ratio;
    const end = add(add(base, blade, length), surface, -length * .07);
    const wide = unit(cross(blade, surface));
    const edge = add(base, wide, length * (.17 + .08 * rng()));
    if ((options.stage>=28 && options.view==='foliage') || (profile && detail)) {
      const key=(Math.round(base[0]*1000)*73856093)^(Math.round(base[1]*1000)*19349663)^(Math.round(base[2]*1000)*83492791);
      const roll=(random(key)()-.5)*.54;
      const span=radial(wide,surface,roll);
      let leafletNormal=unit(cross(span,blade));
      if (leafletNormal.reduce((s,v,k)=>s+v*surface[k],0)<0) leafletNormal=leafletNormal.map(v=>-v);
      const underside=project(add(base,leafletNormal,1))[2]<project(base)[2];
      // Boza Espinoza & Kessler (2022), Fig. 55 B/D/E: fresh and duller
      // upper surfaces, pale felt below, with darker lower veins and rim.
      const ink=underside ? profile?.lower ?? ['#a3a794','#b3b5a0','#c0c0ac'] :
        ['#344637','#40533f','#54664a','#677956','#788365'];
      const halfWidth = profile ? measure(profile.width,.65*maturity+.35*rng())*.5*ratio : length*(.20+.028*(j%2));
      macroBlade(ctx,base,blade,span,leafletNormal,length,halfWidth,
        ink[Math.min(ink.length-1,tint)],underside,options,key,profile);
      continue;
    }
    const a = project(base), b = project(end);
    notchedLeaflet(ctx, a, b, project(edge), palette[tint], detail);
    if (detail && scale * length > 12) {
      const middle = project(add(base, blade, length * .73));
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(middle[0], middle[1]);
      ctx.strokeStyle = face < -.12 ? '#a8ad99' : '#849072';
      ctx.lineWidth = .45; ctx.stroke();
    }
  }
}

// At distances where a leaflet spans roughly one screen pixel, render the
// projected silhouette of a distal spur. Its jagged edge suggests overlapping
// leaflets without replacing every tiny blade with an oversized flat ellipse.
function drawDistantSpur(ctx, spray, {project, scale}) {
  const rng = random(spray.seed);
  const light = .5 + .5 * spray.axis[1];
  const base = project(add(spray.point, spray.axis, spray.length * .38));
  const tip = project(add(spray.end, spray.axis, .016));
  const dx = tip[0] - base[0], dy = tip[1] - base[1];
  const d = Math.hypot(dx, dy) || 1;
  const lx = -dy / d, ly = dx / d;
  const width = (.014 + .013 * rng()) * scale;
  const colour = Math.min(upper.length-1, Math.floor(light * 2 + 2 * rng()));
  ctx.fillStyle = upper[colour];
  ctx.beginPath(); ctx.moveTo(base[0], base[1]);
  for (const side of [1, -1]) {
    for (let k=0; k<=6; k++) {
      const t = side === 1 ? k / 6 : 1 - k / 6;
      const w = Math.sin(Math.PI*t) * width * (.42 + .76*rng()) * side;
      ctx.lineTo(base[0] + dx*t + lx*w, base[1] + dy*t + ly*w);
    }
  }
  ctx.fill();
}

// A woody tip supports unequal groups of short sprays. At crown scale each
// resolved lobe is a swarm of little shoots, lit according to its position
// inside the tree. At leaf scale the same shoot axes carry compound leaves.
// A very short twig contributes to its supporting shoot's crown. Find the
// final length of that shoot so foliage can also occupy the wood below the fork.
function terminalShoulder(axis, parent) {
  if (!parent || parent.order < 2 || parent.dead || parent.bare) return null;
  const origin = axis.points[0];
  const span = Math.hypot(...diff(axis.points.at(-1), origin));
  if (span >= .23) return null;
  const points = parent.points;
  const joint = points.findIndex(p => p[0] === origin[0] && p[1] === origin[1] && p[2] === origin[2]);
  if (joint < (points.length - 1) * .5) return null;
  let start = joint - 1;
  while (start > (points.length - 1) * .5 && Math.hypot(...diff(origin, points[start])) < .18) start--;
  return {start:start/(points.length-1), end:joint/(points.length-1), span};
}

// A compact cluster on a very short twig can dwarf the wood that carries it.
// Follow that twig into the adjoining fine wood to find a longer growing run.
function terminalRun(axes, index, fraction, radius) {
  let axis = axes[index];
  const tip = twigPoint(axis.points, fraction).point;
  const span = Math.hypot(...diff(axis.points.at(-1), axis.points[0]));
  if (span >= radius*.61) return null;
  let node = Math.floor(fraction*(axis.points.length-1));
  const points = [tip];
  const distances = [0];
  const reach = Math.min(.44, radius*2.2);
  let distance = 0;
  while (distance < reach) {
    if (node < 0) {
      const parent = axes[axis.parent];
      if (!parent || parent.order < 2 || parent.bare || parent.dead) break;
      const origin = axis.points[0];
      node = parent.points.findIndex(p => p[0] === origin[0] && p[1] === origin[1] && p[2] === origin[2]) - 1;
      if (node < 0) break;
      axis = parent;
    }
    const previous = points.at(-1), next = axis.points[node--];
    const offset = diff(next, previous), length = Math.hypot(...offset);
    if (length === 0) continue;
    const step = Math.min(length, reach-distance);
    points.push(add(previous, offset, step/length));
    distance += step;
    distances.push(distance);
  }
  return distance >= .16 ? {points, distances, distance} : null;
}

export function crownLobes(tree, seed, age = .68, exposure = .52, stage = 14) {
  const porous = stage >= 19;
  const lobes = [];
  const fields = stage >= 21 ? scaffoldFields(tree, seed) : null;
  const crownTop = stage >= 38 ? tree.axes.reduce((top,axis) => axis.dead || axis.bare ? top :
    Math.max(top,axis.points.at(-1)[1]),0) : 0;
  const voxel = .34, density = new Map();
  const cell = ([x,y,z]) => [Math.floor(x/voxel), Math.floor(y/voxel), Math.floor(z/voxel)].join(',');
  tree.axes.forEach((axis, i) => {
    const {points, order, dead, fieldSpur, fineDaughter, terminalFork} = axis;
    if (terminalFork || fieldSpur === 'arm') return;
    if (dead || order < 2 || points.length < 3) return;
    const rng = random(seed ^ Math.imul(i+1, 0x3112932d));
    if (rng() < (order === 2 ? .62 : .15) && fieldSpur!=='fan') return;
    const count = fieldSpur === 'finger' ? 1 + Math.floor(rng()*2) : 2 + Math.floor(rng() * 3);
    // Some entire lateral axes grow in the open, others carry crowded inner
    // shoots. Keeping the same decision along the axis opens coherent gaps.
    const vigour = random(seed ^ Math.imul(i+1, 0x423931a9))();
    if (porous && vigour < (order === 2 ? .29 : .17)) return;
    const radius = (fieldSpur === 'finger' ? .52 : 1) * (.19 + .19 * rng()) * (.80 + .28 * age) * (1 - exposure*.13);
    const phase = TAU * rng();
    const field = fields?.get(i);
    if (field && vigour < field.sparse*.91 && fieldSpur!=='fan') return;
    const shoulder = stage === 36 && order >= 3 && !fieldSpur ? terminalShoulder(axis, tree.axes[axis.parent]) : null;
    // Neighboring sprays from one branch keep the branch's own degree of
    // spread. Some upright renewal shoots remain compact among lateral fans.
    const fanProfile = stage >= 39 && order >= 3 && !fieldSpur ? random(seed ^ Math.imul(i+1,0x3ca2da93))() : null;
    for (let j=0; j<count; j++) {
      const t = .40 + .59 * (j + rng()*.66) / count;
      const onShoulder = shoulder && j === 0;
      const branchIndex = onShoulder ? axis.parent : fineDaughter !== undefined && j % 2 === 0 ? fineDaughter : i;
      const branch = tree.axes[branchIndex].points;
      const attachment = onShoulder ? shoulder.start + (shoulder.end-shoulder.start)*.54 : t;
      const {point, direction} = twigPoint(branch,attachment);
      const u = perpendicular(direction), v = cross(direction,u);
      const fan = radial(u,v,phase + GOLDEN*j);
      const extension = unit(add(add(fan,direction,.53),[0,1,0],.23));
      let r = radius * (.60 + .58*rng());
      if (porous) r *= (.72 + vigour*.38) * (1 - .32*Math.pow(t,3));
      // Draw the substantial foliage back toward the attachment. The actual
      // woody tips with their fine sprays project beyond the body of the lobe.
      if (field && fieldSpur !== 'fan') r *= .79 + .45*field.bank - .56*field.sparse;
      if (fineDaughter !== undefined) r *= branch === points ? .87 : .73;
      if (shoulder) r *= onShoulder ? .70 : .68 + shoulder.span;
      let centre = porous ? add(add(point,direction,-r*.25),extension,r*.42) : add(point,extension,r*.52);
      if (field) {
        centre = add(centre,field.side,r*field.sign*field.bank*.96);
        centre[1] += r * (.68*field.bank + .56*field.sparse - .30*field.trailing);
      }
      const run = stage >= 37 && order >= 3 && !fieldSpur && r > .15 ? terminalRun(tree.axes,branchIndex,attachment,r) : null;
      if (run) centre = add(run.points.at(-1),diff(point,run.points.at(-1)),.50);
      const key = cell(centre);
      density.set(key,1 + (density.get(key) || 0));
      // At stand distance a leafy twig reads as an uneven spray along wood.
      // Resolve its orientation from this actual twig in all camera bearings.
      const tail = onShoulder ? shoulder.start : Math.max(.02,t-.28);
      const twig = stage >= 32 ? {direction, near: twigPoint(branch,tail).point} : null;
      const upperFan = crownTop > 0 && order >= 3 && !fieldSpur ?
        Math.max(0,Math.min(1,(point[1]/crownTop-.68)/.25)) : 0;
      const fanWeight = fanProfile === null ? upperFan : upperFan * (.27 + .73*fanProfile);
      const lobe = {axisIndex:branchIndex, at:attachment*(branch.length-1), centre,r,field,twig,seed: Math.floor(rng()*0x7fffffff), point, shade:0};
      if (run) lobe.run = run;
      if (fanWeight > 0) {
        lobe.fan = fanWeight;
        if (fanProfile !== null) lobe.fanTilt = .16 + .34*fanProfile;
      }
      lobes.push(lobe);
    }
  });
  for (const lobe of lobes) {
    // Local occlusion above the lobe cuts green luminance in the crown
    // interior. The directional ray is fixed in world space across camera views.
    let shelter = 0;
    for (let i=1; i<=4; i++) {
      const key = cell(add(lobe.centre,[-.34,.89,.22], i*.21));
      shelter += Math.min(4,density.get(key)||0) / (1 + i*.35);
    }
    lobe.shade = 1 - Math.exp(-shelter*.26);
  }
  return lobes;
}

const crownTones = ['#272f29','#303d34','#37493c','#405744','#4d624c','#596e56','#677a60','#77866c','#87957a'];
const fieldTones = ['#222921','#29332c','#344036','#404a3e','#4c5646','#59614e','#68725d','#78816b','#8b927b'];

// A short, forked, leafy shoot painted at ample resolution and reduced by the
// browser. Transparent intervals between its stems survive downsampling. The
// small atlas replaces hundreds of subpixel fill/stroke calls per crown lobe.
const tiles = new Map();
export function spurTile(shade, variant) {
  const key=shade*12+variant;
  if (tiles.has(key)) return tiles.get(key);
  const tile=typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(72,72) : document.createElement('canvas');
  tile.width=72; tile.height=72;
  const c=tile.getContext('2d'), rng=random(key+132);
  const ink = t => fieldTones[Math.max(0,Math.min(8,t))];
  const arms=16 + Math.floor(rng()*13);
  // Small dark interior windows contrast with glints on the same shoot. An
  // irregular base keeps the distant mass coherent between fine marginal tips.
  for (let i=0;i<9;i++) {
    const dx=(rng()-.5)*18, dy=(rng()-.5)*10, r=3.5+rng()*5;
    c.fillStyle=ink(shade - 1 + Math.floor(rng()*3));
    c.beginPath();
    for(let k=0;k<9;k++){
      const a=k*TAU/9, radius=r*(.60+.45*rng());
      const x=36+dx+radius*Math.cos(a), y=43+dy+radius*Math.sin(a)*.75;
      if(!k)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.fill();
  }
  for (let i=0; i<arms; i++) {
    // Wider, darker basal sprays sit behind a few long, light upward fingers.
    const lean=(rng()-.5)*3.8, reach=16+rng()*22;
    const dx=Math.sin(lean)*reach, dy=-Math.cos(lean)*reach;
    const rootX=36+(rng()-.5)*12, rootY=47+(rng()-.5)*13;
    const bend=(rng()-.5)*.52;
    const tone=shade + Math.floor(rng()*3)-1 - (i<arms*.44 ? 1 : 0);
    const steps=7+Math.floor(rng()*6);
    c.strokeStyle=ink(tone-1); c.lineWidth=.48+rng()*.42;
    c.beginPath(); c.moveTo(rootX,rootY);
    c.quadraticCurveTo(rootX+dx*.52-dy*bend,rootY+dy*.52+dx*bend,rootX+dx,rootY+dy); c.stroke();
    for (let j=1;j<=steps;j++) {
      const t=j/steps, arc=2*t*(1-t)*bend;
      const x=rootX+dx*t-dy*arc, y=rootY+dy*t+dx*arc;
      const side=j%2 ? 1 : -1;
      const breadth=(1.6+5.1*(1-t)*rng())*side;
      const lx=-dy/reach*breadth+dx/reach*3.2, ly=dx/reach*breadth+dy/reach*3.2;
      c.fillStyle=ink(tone + Math.floor(rng()*3)-1);
      c.beginPath(); c.moveTo(x,y);
      c.quadraticCurveTo(x+lx*.50-ly*.45,y+ly*.50+lx*.45,x+lx,y+ly);
      c.quadraticCurveTo(x+lx*.42+ly*.45,y+ly*.42-lx*.45,x,y); c.fill();
    }
  }
  tiles.set(key,tile);
  return tile;
}

// Give each scaffold a depleted interval, an upward tuft and a lopsided bank
// of growth. Descendant twigs share the same field, preserving large windows
// over several branches instead of thinning unrelated leaves independently.
function scaffoldFields(tree, seed) {
  const groups=new Map(), fields=new Map();
  tree.axes.forEach((axis,i)=>{
    if (axis.terminalFork || axis.dead || axis.order<2) return;
    let scaffold=i;
    while (tree.axes[scaffold].order>1 && tree.axes[scaffold].parent>=0) scaffold=tree.axes[scaffold].parent;
    if (!groups.has(scaffold)) groups.set(scaffold, []);
    groups.get(scaffold).push(i);
  });
  for (const [index, children] of groups) {
    const points=tree.axes[index].points;
    const forward=unit(diff(points.at(-1),points[0]));
    const side=unit(cross(forward,[0,1,0]));
    const rng=random(seed ^ Math.imul(index+1,0x468c4567));
    const cut=.18+rng()*.39, ridge=cut+.24+rng()*.24, sign=rng()<.5?-1:1;
    const offsets=children.map(i=>{
      const relative=diff(tree.axes[i].points.at(-1),points[0]);
      return relative.reduce((s,v,k)=>s+v*forward[k],0);
    });
    const min=Math.min(...offsets), max=Math.max(...offsets);
    children.forEach((i,j)=>{
      const along=(offsets[j]-min)/(max-min || 1);
      const sparse=Math.exp(-((along-cut)**2)/.026);
      const bank=Math.exp(-((along-ridge)**2)/.053);
      const trailing=Math.exp(-((along-ridge-.23)**2)/.037);
      fields.set(i,{sparse:children.length>3?sparse:0,bank,trailing,side,sign,forward});
    });
  }
  return fields;
}

// Stagger the sprays on alternating sides of the measured woody line. The
// fan starts close to the wood, widens, then narrows toward its growing tip.
function shootsAlongRun(lobe) {
  const rng = random(lobe.seed), phase = TAU*rng();
  const {points, distances, distance} = lobe.run;
  const shoots = [];
  let segment = points.length - 1;
  for (let k = 0; k < 16; k++) {
    const fraction = (k + .15 + .68*rng())/16;
    const at = distance*(1-fraction);
    while (segment > 1 && at < distances[segment-1]) segment--;
    const towardsTip = diff(points[segment-1],points[segment]);
    const fromStart = distances[segment]-at;
    const tangent = unit(towardsTip);
    const start = add(points[segment],tangent,fromStart);
    const side = perpendicular(tangent), up = cross(tangent,side);
    const roll = phase + (k%2)*Math.PI + (rng()-.5)*.83;
    const radialDirection = radial(side,up,roll);
    const axis = unit(add(add(radialDirection,tangent,.58 + .40*fraction),[0,1,0],.30));
    const length = lobe.r*(.36 + .24*rng())*(.58 + .42*Math.sin(Math.PI*fraction));
    const end = add(start,axis,length);
    const light = Math.max(0,-.35*axis[0] + .80*axis[1] + .22*axis[2]);
    const tone = Math.max(0,Math.min(8, Math.round(1.6 + light*3.4 + (1-lobe.shade)*2.1 + rng()*1.15 - 1.1)));
    const seed = Math.floor(rng()*0x7fffffff);
    shoots.push({start,end,axis,length,tone,seed});
  }
  return shoots;
}

function crownShell(lobe) {
  const rng = random(lobe.seed);
  const angularPhase = TAU * rng(), longAxis = TAU*rng();
  const cosine = Math.cos(longAxis), sine = Math.sin(longAxis);
  const shoots = [];
  for (let k=0; k<16; k++) {
    // An irregular oblate mass assembled from a 3D shell of unequal
    // branchlets. Use the same coordinates for all camera directions and LODs.
    const phi = angularPhase + k*GOLDEN;
    const ny = (k + rng()*.8)/8 - 1, h = Math.sqrt(1 - ny*ny);
    const dx = h*Math.cos(phi), dz = h*Math.sin(phi);
    let outward = [cosine*dx - sine*dz*.66, ny*.58, sine*dx + cosine*dz*.66];
    if (lobe.field) {
      const {bank,sparse,forward,side,sign} = lobe.field;
      outward[1] *= ny>0 ? 1.13 + .58*bank : .63 - .24*sparse;
      outward = add(add(outward,forward,Math.cos(phi)*.33),side,sign*bank*.27);
    }
    const length = lobe.r * (.46 + .49*rng());
    const axis = unit(add(outward, [0,1,0], .23));
    let start;
    if (lobe.twig) {
      // Stagger the branchlets from the older wood outward. Near the end
      // they narrow and turn in the growing direction of the parent twig.
      const along = k / 15;
      const spine = add(lobe.twig.near, diff(lobe.point,lobe.twig.near), along);
      const width = .20 + .45 * Math.sin(Math.PI * along);
      start = add(add(spine, outward, length*width), lobe.twig.direction, (along-.34)*length*.86);
    } else {
      start = add(lobe.centre, outward, length*.48);
    }
    const end = add(start, axis, length*.50);
    const seed = Math.floor(rng()*0x7fffffff);
    const light = Math.max(0,-.35*axis[0] + .80*axis[1] + .22*axis[2]);
    const tone = Math.max(0,Math.min(8, Math.round(1.6 + light*3.4 + (1-lobe.shade)*2.1 + rng()*1.15 - 1.1)));
    shoots.push({start,end,axis,length:length*.50,tone,seed});
  }
  return shoots;
}

export function crownShoots(lobe) {
  const shoots = lobe.run ? shootsAlongRun(lobe) : crownShell(lobe);
  if (!lobe.fan) return shoots;
  // Distribute a high branch's terminal sprays along its lateral heading.
  // Use the existing base and cross-crown cover to keep a leafy shoulder.
  const heading = lobe.run ? diff(lobe.point,lobe.run.points.at(-1)) : lobe.twig.direction;
  const [hx,,hz] = Math.hypot(heading[0],heading[2]) > .04 ? unit([heading[0],0,heading[2]]) : lobe.field.side;
  for (const shoot of shoots) {
    const [x,y,z] = diff(shoot.end,lobe.point);
    const along = x*hx + z*hz;
    const spread = along*lobe.fan*.72;
    const tilt = lobe.fanTilt ?? 0;
    const compression = tilt && y < 0 ? .20 : .55;
    const rise = y*(1-lobe.fan*compression) + along*lobe.fan*tilt*Math.sign(heading[1]);
    shoot.end = add(lobe.point,[x+hx*spread,rise,z+hz*spread]);
    const stem = diff(shoot.end,shoot.start);
    shoot.axis = unit(stem);
    shoot.length = Math.hypot(...stem);
  }
  return shoots;
}

export function crownTileScale(lobe) {
  const spread = lobe.fan ?? 0;
  return [(lobe.run ? .79 : 1)*(1-.20*spread),(lobe.run ? 1.22 : 1)*(1+.24*spread)];
}

function drawCrownLobe(ctx, lobe, options) {
  const {project} = options;
  const p = project(lobe.centre);
  const scale = options.focalSize ? options.focalSize/Math.max(1.1,8.2-p[2]) : options.scale;
  const w = options.viewportWidth || ctx.canvas.clientWidth || ctx.canvas.width, h = options.viewportHeight || ctx.canvas.clientHeight || ctx.canvas.height;
  const margin = lobe.r*scale*(1.6 + (lobe.fan ?? 0)*.6) + (lobe.run?.distance ?? 0)*scale*.5;
  if (p[0]<-margin || p[0]>w+margin || p[1]<-margin || p[1]>h+margin) return;
  const shoots=crownShoots(lobe);
  for (const shoot of shoots) shoot.depth=project(shoot.end)[2];
  shoots.sort((a,b)=>a.depth-b.depth);
  const broken = options.stage >= 19;
  const tones = broken ? fieldTones : crownTones;
  const close = scale>320 && options.walk===undefined;
  const [tileWidth,tileHeight] = crownTileScale(lobe);
  // A gap in a near-side sector reveals the actual rachises at inspection
  // distance. Use one stable thinning pattern across all camera bearings.
  let serial = 0;
  for (const shoot of shoots) {
    const ink = random(shoot.seed);
    if (lobe.field && !close) {
      const centre=project(shoot.end), a=project(shoot.start);
      const ang=Math.atan2(centre[1]-a[1],centre[0]-a[0])+Math.PI/2;
      const w=lobe.r*(.68+.36*ink())*scale*tileWidth, h=w*(.96+.54*ink())*tileHeight;
      const light = .63*shoot.axis[1] - .48*shoot.axis[0] + .18*shoot.axis[2];
      const shade = Math.round(shoot.tone + light*1.55 - lobe.shade*.65);
      const tile=spurTile(Math.min(8, Math.max(0,shade)), Math.floor(ink()*12));
      ctx.save(); ctx.translate(centre[0],centre[1]); ctx.rotate(ang);
      ctx.drawImage(tile,-w*.50,-h*.64,w,h); ctx.restore();
      continue;
    }
    serial++;
    if (close) {
      if (broken && shoot.seed % 5 !== 0) continue;
      // A spray is made up of smaller alternating leafy side shoots. The
      // close-up resolves their woody rachises and cream-grey lower surfaces.
      const u=perpendicular(shoot.axis), v=cross(shoot.axis,u);
      for (let j=0; j<(broken ? 2 : 5); j++) {
        const axis=unit(add(radial(u,v,j*GOLDEN),shoot.axis,.66));
        const start=add(shoot.start,shoot.axis,shoot.length*(.28 + j*.15));
        const length=.035 + ink()*.054;
        drawSpray(ctx,{point:start,end:add(start,axis,length),axis,length,
          seed:Math.floor(ink()*0x7fffffff)},options);
      }
      continue;
    }
    const centre = project(shoot.end);
    const radius = lobe.r * (.28 + .17*ink()) * scale * (broken ? .70 : 1);
    const width = radius*(.79 + .42*ink()), height=radius*(.59+.36*ink());
    const a = ink()*TAU;
    ctx.fillStyle = tones[shoot.tone];
    ctx.beginPath();
    const sides = Math.min(36,Math.max(14,Math.round(width*2.4)));
    for (let i=0; i<sides; i++) {
      const theta=i/sides*TAU, wobble=.68 + .32*ink() + .10*Math.sin(3*theta+a);
      const x=centre[0] + Math.cos(theta)*width*wobble;
      const y=centre[1] + Math.sin(theta)*height*wobble;
      if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.fill();
    // Tiny sprays break the edge of the projected foliage and pick up skylight.
    const grains = Math.min(18, Math.max(4,Math.round(width*1.5)));
    for (let i=0; i<grains; i++) {
      const phi=ink()*TAU, r=Math.sqrt(ink());
      const x=centre[0]+Math.cos(phi)*width*r, y=centre[1]+Math.sin(phi)*height*r;
      const shade = Math.min(8, Math.max(0, shoot.tone + (Math.sin(phi)<0 ? 1 : -1)));
      ctx.fillStyle=tones[shade];
      const size=Math.max(.55, scale*(.007+.006*ink()));
      ctx.fillRect(x, y, size, size*.66);
    }
    if (broken && serial % 3 !== 0) {
      // The silhouette in the field photograph breaks into short sprays, each
      // ending in finer upward points. Carry the spray past the opaque foliage.
      const dir = unit(add(shoot.axis,[0,1,0], .55));
      const tip = project(add(shoot.end,dir, (.26 + ink()*.41)*lobe.r));
      const dx = tip[0]-centre[0], dy = tip[1]-centre[1], d = Math.hypot(dx,dy) || 1;
      const nx = -dy/d, ny = dx/d;
      ctx.beginPath();
      ctx.strokeStyle = tones[Math.max(1,shoot.tone-1)];
      ctx.lineWidth = Math.max(.42,.0028*scale);
      ctx.moveTo(centre[0],centre[1]); ctx.lineTo(tip[0],tip[1]); ctx.stroke();
      const n=Math.min(12, Math.max(5,Math.round(d*1.25)));
      for (let j=0; j<n; j++) {
        const t=(j+ink()*.45)/n, f=(1-t*.68)*(.55+.65*ink());
        const side=j%2 ? 1 : -1;
        const span=Math.max(.55,scale*.024)*f;
        const x=centre[0]+dx*t, y=centre[1]+dy*t;
        ctx.fillStyle=tones[Math.min(8,Math.max(0,shoot.tone + Math.floor(ink()*4)-1))];
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x+dx*.085+nx*span*side,y+dy*.085+ny*span*side);
        ctx.lineTo(x+dx*.16+nx*span*.51*side,y+dy*.16+ny*span*.51*side);
        ctx.fill();
      }
    }
  }
}

export function leafMarks(tree, options) {
  if (options.stage < 8) return [];
  const {project, scale, seed = 40} = options;
  const masses = options.stage >= 14
    ? crownLobes(tree, seed, options.age, options.exposure, options.stage).map(lobe=>({
      depth:project(lobe.centre)[2], draw:ctx=>drawCrownLobe(ctx,lobe,options)
    })) : [];
  const shoots = sprays(tree, seed, options.stage >= 10);
  const fringe = options.stage >= 14 && (scale <=320 || options.walk!==undefined) ? shoots.filter((_,i)=>i%5===0) : shoots;
  const detail = fringe.map(spray => ({
    depth: project(add(spray.point, spray.axis, spray.length * .5))[2],
    draw(ctx) {
      const p = project(spray.point);
      const localScale = options.focalSize ? options.focalSize/Math.max(1.1,8.2-p[2]) : scale;
      const margin = localScale*.28;
      // Use CSS viewport dimensions because the canvas may have a DPR transform.
      const width = options.viewportWidth || ctx.canvas.clientWidth || ctx.canvas.width;
      const height = options.viewportHeight || ctx.canvas.clientHeight || ctx.canvas.height;
      if (p[0] < -margin || p[0] > width + margin || p[1] < -margin || p[1] > height + margin) return;
      if (options.stage >= 10 && (scale < 145 || options.walk!==undefined)) drawDistantSpur(ctx, spray, {project,scale:localScale});
      else drawSpray(ctx, spray, options);
    }
  }));
  return [...masses, ...detail];
}
