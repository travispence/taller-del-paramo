import {growWood} from './polylepis-wood.mjs';
import {woodMarks} from './polylepis-bark.mjs';
import {groveStand, groveCamera, groveGround, edgeStand, edgeGround, groundContact, woodlandFloor, forestLitter, edgeMeadow, edgeUndergrowth, beamContacts, mossyBanks, edgeSprigs, groundPlants} from './polylepis-grove.mjs';
import * as leaves from './polylepis-leaves.mjs';
import {random} from '../scripts/plant_lsystem3d.mjs';

function camera(yaw, centre, scale, width, height) {
  const angle = yaw * Math.PI / 180, c = Math.cos(angle), s = Math.sin(angle);
  return ([x,y,z]) => {
    x -= centre[0]; y -= centre[1]; z -= centre[2];
    const depth = x*s + z*c;
    return [width/2 + (x*c-z*s)*scale, height/2 + (-y + depth*.075)*scale, depth];
  };
}

function layOutStand(options) {
  if (options.view !== 'woodland') return [{seed:options.seed, position:[0,0,0], turn:0, size:1}];
  // A small population at different depths. The selected seed controls every individual.
  const rng = random(options.seed + 5917);
  return [[-3.4, -2], [-1.9,-2.8], [.6,-3.2], [2.6,-2.1], [3.7,-.4], [-2.7,.1], [-.7,.7], [2.1,1.4]].map(([x,z], index) => ({
    seed:index===6 ? options.seed : Math.floor(rng()*1000000),
    position:[x,0,z], turn:(rng()-.5)*1.35, size:.72 + rng()*.5
  }));
}

// Keep recent individuals across rotations and detail views. Limiting the cache
// also bounds memory when a user drags the maturity control or changes seed.
const specimens = new Map();
function fieldTree(seed, options) {
  const key = [seed,options.stage,options.habit,options.age,options.exposure].join('/');
  let tree = specimens.get(key);
  if (tree) specimens.delete(key);
  else {
    tree = growWood(seed, options);
    if (options.stage >= 25) leaves.addCrownLaterals?.(tree,{...options,seed});
  }
  specimens.set(key,tree);
  if (specimens.size > 48) specimens.delete(specimens.keys().next().value);
  return tree;
}

export function drawField(canvas, settings = {}) {
  const options = {seed:40, habit:'leaning', age:.72, exposure:.55, stage:10, view:'tree', yaw:0, ...settings};
  const {width,height} = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const density = Math.min(globalThis.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width*density); canvas.height = Math.round(height*density);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width/width, canvas.height/height);
  const fieldGrove = options.view === 'woodland' && options.stage >= 11;
  const edge = options.view === 'edge' && options.stage >= 16;
  const stand = edge ? edgeStand(options.seed) : fieldGrove ? groveStand(options.seed,options.stage >= 33) : layOutStand(options);
  const inhabitants = stand.map(specimen=>({...specimen, tree:fieldTree(specimen.seed, {...options, age:specimen.age ?? options.age, habit:specimen.habit ?? options.habit})}));
  const tree = inhabitants[0].tree;
  const stem = tree.axes[0].points;
  const piece = stem[Math.floor((stem.length-1)*.30)];
  let centre = [.95,2.5,0], scale = Math.min(height/6.15,width/6.8);
  if (options.stage >= 13 && ['tree','structure'].includes(options.view)) {
    // Use the same centre and scale for a full turn of this specimen. Long
    // reclining trees therefore stay in frame even when their arms point at us.
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for (const axis of tree.axes) for (const p of axis.points) {
      for (let k=0;k<3;k++) {low[k]=Math.min(low[k],p[k]);high[k]=Math.max(high[k],p[k]);}
    }
    centre=low.map((v,k)=>(v+high[k])/2);
    const width3D=Math.hypot(high[0]-low[0],high[2]-low[2]);
    scale=Math.min(width*.91/(width3D+.55),height*.92/(high[1]-low[1]+width3D*.075+.45));
  }
  // The interactive plate can fit a portrait screen to the current projection.
  // Review sheets retain their fixed, turn-independent camera for comparisons.
  if (options.fitView && options.stage >= 13 && ['tree', 'structure'].includes(options.view)) {
    const project = camera(options.yaw, [0, 0, 0], 1, 0, 0);
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const axis of tree.axes) for (const p of axis.points) {
      const [x, y] = project(p);
      const radius = p[3];
      left = Math.min(left, x - radius);
      right = Math.max(right, x + radius);
      top = Math.min(top, y - radius);
      bottom = Math.max(bottom, y + radius);
    }
    const midX = (left + right) / 2;
    const angle = options.yaw * Math.PI / 180;
    centre = [midX * Math.cos(angle), -(top + bottom) / 2, -midX * Math.sin(angle)];
    // Padding allows terminal foliage to extend past the measured woody axes.
    scale = Math.min(width * .88 / (right - left + .50), height * .85 / (bottom - top + .50));
  }
  if (options.view === 'bark') { centre = piece; scale = Math.min(width/1.05,height/.85); }
  if (options.view === 'foliage') {
    centre = leaves.foliageFocus?.(tree, options.stage >= 28 ? {...options,project:camera(options.yaw,[0,0,0],1,1,1)} : options) ?? tree.axes.at(-1).points.at(-1);
    scale = options.stage >= 28 ? Math.min(width/.23,height/.18) : Math.min(width/.38,height/.30);
  }
  if (options.view === 'woodland') { centre=[.4,1.8,0]; scale=Math.min(width/10,height/5.5); }
  if (edge) {centre=[.3,2.35,0];scale=Math.min(width/16.8,height/7.5);}
  const eye = fieldGrove ? groveCamera(options.yaw,width,height) : null;
  const project = eye?.project ?? camera(options.yaw, centre, scale, width, height);
  ctx.fillStyle = '#eff0e7'; ctx.fillRect(0,0,width,height);
  if (eye) groveGround(ctx,width,height,options.seed,project,eye.pixelsAt);
  if (eye && options.stage >= 20) woodlandFloor(ctx,width,height,options.seed,options.yaw,stand);
  if (edge) edgeGround(ctx,width,height,options.seed);
  if (eye && options.stage >= 23 && options.stage < 33) forestLitter(ctx,width,height,options.seed,project,eye.pixelsAt);
  if (eye && options.stage >= 29) mossyBanks(ctx,width,height,options.seed,project,eye.pixelsAt);
  if (edge && options.stage >= 23) edgeMeadow(ctx,width,height,options.seed);
  const marks=edge && options.stage >= 23 ? edgeUndergrowth(project,scale,options.seed) : [];
  if (edge && options.stage >= 29) edgeSprigs(marks,project,scale,options.seed);
  if (options.stage >= 33 && (eye || edge)) {
    groundPlants(marks,project,eye?.pixelsAt ?? (()=>scale),options.seed,edge,width,height);
  }
  for(const specimen of inhabitants) {
    const {turn,size,position,seed} = specimen;
    const c=Math.cos(turn),s=Math.sin(turn);
    const projectTree = ([x,y,z])=>project([position[0]+size*(x*c-z*s),position[1]+size*y,position[2]+size*(x*s+z*c)]);
    const render = {...options, seed, viewportWidth:width, viewportHeight:height, project:projectTree, scale:(eye ? eye.pixelsAt(position) : scale)*size};
    if (options.stage >= 20 && ['edge','tree','woodland'].includes(options.view)) {
      groundContact(ctx,projectTree,render.scale,specimen.tree,seed,options.view);
      if(options.stage >= 29) beamContacts(ctx,projectTree,render.scale,specimen.tree);
    }
    for (const mark of woodMarks(specimen.tree,render)) marks.push(mark);
    if (options.view!=='structure' && options.stage>=8) {
      for (const mark of leaves.leafMarks(specimen.tree,render)) marks.push(mark);
    }
  }
  marks.sort((a,b)=>a.depth-b.depth);
  if (options.stage >= 34 && (edge || eye)) drawStandDepth(ctx, marks, width, height, edge);
  else for(const mark of marks) mark.draw(ctx);
}

// Distant axes receive less skylight below the crown. Paint sorted depth
// intervals on transparency so only actual leaves and wood take the shade.
function drawStandDepth(ctx, marks, width, height, edge) {
  const layer=document.createElement('canvas');
  layer.width=ctx.canvas.width; layer.height=ctx.canvas.height;
  const paint=layer.getContext('2d');
  paint.scale(layer.width/width,layer.height/height);
  const bands=edge ? [-2.4,-1.25,-.35,.36,1.05,Infinity] : [-6,-2,.5,2.8,4.3,Infinity];
  let pos=0;
  for (const [i,end] of bands.entries()) {
    paint.clearRect(0,0,width,height);
    while(pos<marks.length && marks[pos].depth<=end) marks[pos++].draw(paint);
    const strength=(1-i/(bands.length-1))**.8;
    if (strength>0) {
      const shade=paint.createLinearGradient(0,height*.15,0,height*.74);
      shade.addColorStop(0,'rgba(59,74,70,'+(.14*strength)+')');
      shade.addColorStop(.44,'rgba(32,46,43,'+(.39*strength)+')');
      shade.addColorStop(.82,'rgba(15,27,24,'+(.79*strength)+')');
      shade.addColorStop(1,'rgba(25,33,27,'+(.74*strength)+')');
      paint.globalCompositeOperation='source-atop';
      paint.fillStyle=shade;paint.fillRect(0,0,width,height);
      paint.globalCompositeOperation='source-over';
    }
    ctx.drawImage(layer,0,0,width,height);
  }
}
