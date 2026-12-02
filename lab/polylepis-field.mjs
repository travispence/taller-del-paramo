import {makeCanvas} from './polylepis-canvas.mjs';
import {growWood, addTerminalForks} from './polylepis-wood.mjs';
import {woodMarks} from './polylepis-bark.mjs';
import {groveStand, groveCamera, trailNear, groveGround, edgeStand, edgeGround, groundContact, woodlandFloor, forestLitter, edgeMeadow, edgeUndergrowth, beamContacts, mossyBanks, edgeSprigs, groundPlants} from './polylepis-grove.mjs';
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
export function fieldTree(seed, options) {
  const key = [seed,options.stage,options.habit,options.age,options.exposure].join('/');
  let tree = specimens.get(key);
  if (tree) specimens.delete(key);
  else {
    tree = growWood(seed, options);
    if (options.stage >= 25) leaves.addCrownLaterals?.(tree,{...options,seed});
    if (options.stage >= 35) addTerminalForks(tree,seed);
  }
  specimens.set(key,tree);
  if (specimens.size > 48) specimens.delete(specimens.keys().next().value);
  return tree;
}

export function drawField(canvas, settings = {}, viewport = canvas.getBoundingClientRect()) {
  const options = {seed:40, habit:'leaning', age:.72, exposure:.55, stage:10, view:'tree', yaw:0, ...settings};
  const {width,height} = viewport;
  if (!width || !height) return;
  const density = Math.min(viewport.density ?? (globalThis.devicePixelRatio || 1), 2);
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
  const zoom=options.zoom ?? 1;
  scale*=zoom;
  const eye = fieldGrove ? groveCamera(options.yaw,width,height,options) : null;
  const walking=eye && options.walk!==undefined;
  const nearDepth=walking ? 8.2-trailNear : Infinity;
  const offsetX=(options.panX || 0)*width, offsetY=(options.panY || 0)*height;
  const project = eye?.project ?? camera(options.yaw, centre, scale, width+2*offsetX, height+2*offsetY);
  ctx.fillStyle = '#eff0e7'; ctx.fillRect(0,0,width,height);
  if (options.preview) {
    if (walking) woodlandFloor(ctx,width,height,options.seed,eye,stand,true);
    for (const item of [...inhabitants].sort((a,b)=>project(a.position)[2]-project(b.position)[2])) {
      const c=Math.cos(item.turn), s=Math.sin(item.turn);
      const locate=([x,y,z])=>project([item.position[0]+item.size*(x*c-z*s),
        item.position[1]+item.size*y,item.position[2]+item.size*(x*s+z*c)]);
      const size=(eye ? eye.pixelsAt(item.position) : scale)*item.size;
      if (options.stage < 34) drawMovingTree(ctx,item.tree,locate,size,options);
      else {
        const marks=woodMarks(item.tree,{...options,seed:item.seed,age:item.age ?? options.age,
          nearDepth,project:locate,scale:size,viewportWidth:width,viewportHeight:height});
        if (options.view!=='structure') {
          const radius=Math.max(1,size*.14);
          for(const axis of item.tree.axes) {
            if(axis.order<3 || axis.dead || axis.bare) continue;
            const tip=locate(axis.points.at(-1));
            marks.push({depth:tip[2],draw(ctx) {
              ctx.fillStyle='#55654e';ctx.beginPath();
              ctx.ellipse(tip[0],tip[1],radius,radius*.72,0,0,Math.PI*2);ctx.fill();
            }});
          }
        }
        marks.sort((a,b)=>a.depth-b.depth);
        for(const mark of marks) if(mark.depth<=nearDepth) mark.draw(ctx);
      }
    }
    return;
  }
  if (eye) groveGround(ctx,width,height,options.seed,project,eye.pixelsAt,walking);
  if (eye && options.stage >= 20) woodlandFloor(ctx,width,height,options.seed,eye,stand);
  if (edge) {
    ctx.save();
    ctx.translate(width*.5+offsetX,height*.5+offsetY);
    ctx.scale(zoom,zoom);ctx.translate(-width*.5,-height*.5);
    edgeGround(ctx,width,height,options.seed);
    if (options.stage >= 23) edgeMeadow(ctx,width,height,options.seed);
    ctx.restore();
  }
  if (eye && options.stage >= 23 && options.stage < 33) forestLitter(ctx,width,height,options.seed,project,eye.pixelsAt);
  if (eye && options.stage >= 29) mossyBanks(ctx,width,height,options.seed,project,eye.pixelsAt,walking);
  const marks=edge && options.stage >= 23 ? edgeUndergrowth(project,scale,options.seed) : [];
  if (edge && options.stage >= 29) edgeSprigs(marks,project,scale,options.seed);
  if (options.stage >= 33 && (eye || edge)) {
    groundPlants(marks,project,eye?.pixelsAt ?? (()=>scale),options.seed,edge,width,height,walking);
  }
  for(const specimen of inhabitants) {
    const {turn,size,position,seed} = specimen;
    const c=Math.cos(turn),s=Math.sin(turn);
    const projectTree = ([x,y,z])=>project([position[0]+size*(x*c-z*s),position[1]+size*y,position[2]+size*(x*s+z*c)]);
    const render = {...options, nearDepth, focalSize:walking ? eye.focal*size : 0, seed, age:options.stage>=34 ? (specimen.age ?? options.age) : options.age, viewportWidth:width, viewportHeight:height, project:projectTree, scale:(eye ? eye.pixelsAt(position) : scale)*size};
    if (options.stage >= 20 && projectTree([0,0,0])[2]<=nearDepth && ['edge','tree','woodland'].includes(options.view)) {
      groundContact(ctx,projectTree,render.scale,specimen.tree,seed,options.view);
      if(options.stage >= 29) beamContacts(ctx,projectTree,render.scale,specimen.tree);
    }
    for (const mark of woodMarks(specimen.tree,render)) marks.push(mark);
    if (options.view!=='structure' && options.stage>=8) {
      for (const mark of leaves.leafMarks(specimen.tree,render)) marks.push(mark);
    }
  }
  marks.sort((a,b)=>a.depth-b.depth);
  if (walking) {
    const firstHidden=marks.findIndex(mark=>mark.depth>nearDepth);
    if (firstHidden>=0) marks.length=firstHidden;
  }
  if (options.stage >= 34 && (edge || eye)) drawStandDepth(ctx, marks, width, height, edge);
  else for(const mark of marks) mark.draw(ctx);
}

// Distant axes receive less skylight below the crown. Paint sorted depth
// intervals on transparency so only actual leaves and wood take the shade.
function drawStandDepth(ctx, marks, width, height, edge) {
  const layer=makeCanvas();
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

// During rotation, keep the real axes, camera and seed. Draw each axis once
// and show terminal leaf masses until the full material pass arrives.
function drawMovingTree(ctx, tree, project, scale, options) {
  ctx.lineCap='round';
  for (const axis of tree.axes) {
    const points=axis.points, first=project(points[0]);
    ctx.strokeStyle=axis.order<2 ? '#775849' : '#665b4f';
    ctx.lineWidth=Math.max(.5,points[0][3]*scale);
    ctx.beginPath();ctx.moveTo(first[0],first[1]);
    for(let i=1;i<points.length;i+=2) {
      const p=project(points[i]);ctx.lineTo(p[0],p[1]);
    }
    const tip=project(points.at(-1));
    ctx.lineTo(tip[0],tip[1]);ctx.stroke();
    if(options.view==='structure' || options.stage<8 || axis.dead || axis.bare || axis.order<3) continue;
    const r=Math.max(1,scale*.14);
    ctx.fillStyle='#55654e';ctx.beginPath();
    ctx.ellipse(tip[0],tip[1],r,r*.72,0,0,Math.PI*2);ctx.fill();
  }
}
