import {makeCanvas, loadTexture} from './polylepis-canvas.mjs';
import {random} from "../scripts/plant_lsystem3d.mjs";

// All widths are radii in metres. The renderer's projection supplies the
// camera-space depth used to interleave wood with leaves and neighbouring trees.
const TAU = 2 * Math.PI;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const lerp = (a, b, t) => a + (b - a) * t;

function ribbon(ctx, a, b, na, nb, ra, rb) {
  ctx.beginPath();
  ctx.moveTo(a[0] + na[0] * ra, a[1] + na[1] * ra);
  ctx.lineTo(b[0] + nb[0] * rb, b[1] + nb[1] * rb);
  ctx.lineTo(b[0] - nb[0] * rb, b[1] - nb[1] * rb);
  ctx.lineTo(a[0] - na[0] * ra, a[1] - na[1] * ra);
  ctx.closePath();
  ctx.fill();
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(k => k / l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const subtract = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const tint = (a, b, f) => a.map((v, k) => lerp(v, b[k], f));
const pigment = (c, light) => 'rgb(' + c.map(v => Math.round(clamp(v * light, 0, 255))).join(' ') + ')';

export function surfaceFrames(points, screen, project) {
  let side = null, distance = 0;
  return points.map((p, i) => {
    const tangent = unit(subtract(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]));
    // Transport one radial vector along the axis so sheets retain their side
    // when the tree bends or the viewer walks around it.
    if (!side || Math.abs(dot(tangent, side)) > .95)
      side = Math.abs(tangent[0]) < .8 ? [1, 0, 0] : [0, 0, 1];
    const along = dot(side, tangent);
    side = unit(side.map((v,k) => v - tangent[k] * along));
    const other = cross(tangent, side);
    const projectRadius = v => subtract(project(v.map((n,k) => p[k] + n * p[3])), screen[i]);
    if (i) distance += Math.hypot(...subtract(p, points[i - 1]));
    return {screen:screen[i], u:projectRadius(side), v:projectRadius(other),
      upU:side[1], upV:other[1], distance, radius:p[3], height:p[1]};
  });
}

// Continuous, broad shifts across the radius: peeled cinnamon inner surface,
// older muted sleeves and damp dark basal wood. The flutes drift up the trunk.
function shadedWood(ctx, a, b, norm, radius, distance, phase, weather, height) {
  const cx = (a[0] + b[0]) * .5, cy = (a[1] + b[1]) * .5;
  const fade = weather ? clamp(.45 + .25*Math.sin(distance*2.7 + phase) +
    .2*Math.sin(distance*5.4 - phase*.31), 0, 1) : .12;
  const wood = tint([145, 86, 65], [112, 109, 105], fade);
  const damp = weather ? .78 + .22 * clamp(height / .55, 0, 1) : 1;
  const gradient = ctx.createLinearGradient(cx-radius*norm[0],cy-radius*norm[1],
    cx+radius*norm[0],cy+radius*norm[1]);
  for (let i = 0; i <= 8; i++) {
    const lateral = (i - 4) / 4, front = Math.sqrt(1 - lateral*lateral);
    const diffuse = Math.max(0, front*.55 - lateral*(norm[0]*.55 + norm[1]*.84));
    const flute = .05 * Math.sin(lateral * 9 + distance * 2.5 + phase) +
      .03 * Math.sin(lateral * 17 - distance * 1.4 + phase);
    gradient.addColorStop(i / 8, pigment(wood, damp * (.65 + .52 * diffuse + flute)));
  }
  return gradient;
}

// Interpolate around transported rings at a distance along the axis.
// Depth and texture coordinates live on the woody surface, not in screen space.
function ringAt(frames, distance) {
  let lo = 0, hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].distance < distance) lo = mid;
    else hi = mid;
  }
  const a = frames[lo], b = frames[hi];
  const t = clamp((distance - a.distance) / (b.distance - a.distance || 1), 0, 1);
  return {
    screen: a.screen.map((v,k) => lerp(v,b.screen[k],t)),
    u: a.u.map((v,k) => lerp(v,b.u[k],t)), v: a.v.map((v,k) => lerp(v,b.v[k],t)),
    radius:lerp(a.radius,b.radius,t), height:lerp(a.height,b.height,t),
    upU:lerp(a.upU,b.upU,t), upV:lerp(a.upV,b.upV,t)
  };
}

function onRing(frame, angle, lift = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return frame.screen.map((v,k) => v + lift * (frame.u[k] * c + frame.v[k] * s));
}

function polygon(ctx, path, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);
  for (let j = 1; j < path.length; j++) ctx.lineTo(path[j][0], path[j][1]);
  ctx.closePath();
  ctx.fill();
}

function addPeels(marks, frames, scale, rng, weather) {
  const length = frames.at(-1).distance;
  // Surface area controls the spacing of scars. Each scar has a woody base,
  // a narrow torn end and occasionally a thin, lifted rim.
  for (let d = .013 * rng(); d < length; ) {
    const f = ringAt(frames,d);
    const spacing = .0032 / Math.max(.035, f.radius);
    d += spacing * (.35 + rng()*1.2);
    const angle = TAU*rng(), span = Math.min(length-d, (.35+1.65*rng())*f.radius);
    const width = .20 + .67*rng(), shear = (rng()-.5)*.95;
    const light = .85 + .23*rng();
    const older = weather && rng() < .30;
    const exposed = rng() < .45, lip = rng() < .56;
    const seen = f.u[2]*Math.cos(angle) + f.v[2]*Math.sin(angle);
    if (span <= .002 || span*scale < 1.15 || seen < 0.09*f.radius || f.radius*scale < 1.35) continue;
    const at = (h, offset, lift = 1) => onRing(ringAt(frames,d+h*span),angle+shear*h+width*offset,lift);
    const shape = [at(0,-.61),at(.18,-.72),at(.57,-.33),at(.86,-.41),
      at(1,.13,1.06),at(.78,.37,1.04),at(.72,.73),at(.29,.43),at(.12,.60)];
    const tone = older ? [148,141,134] : exposed ? [171,106,81] : [112,75,62];
    const col = pigment(tone,light*(.94+.1*seen/f.radius));
    const curled = lip ? [shape[3],shape[4],shape[5],at(.81,.17),at(.88,-.17)] : null;
    marks.push({depth:at(.48,0)[2],draw(ctx) {
      polygon(ctx,shape,col);
      if (curled) polygon(ctx,curled,pigment(tone, light*1.27));
    }});
  }
}

function addEpiphytes(marks, frames, scale, rng, phase) {
  const length = frames.at(-1).distance;
  // Patch centres are on upward-facing shoulders and intermittently at damp
  // bases. Small haunches of olive-green cover overlap the grey outer bark.
  for (let d=.02*rng(); d<length; d+=.025+.055*rng()) {
    const f = ringAt(frames,d), angle = rng()*TAU;
    const c = Math.cos(angle), s = Math.sin(angle);
    const upward = f.upU*c + f.upV*s;
    const dampBase = clamp(1-f.height/.65,0,1);
    const patch = .5+.5*Math.sin(d*6+phase+1.2*Math.sin(d*3-angle));
    if (f.radius*scale < 1.7 || patch < .42 || upward + dampBase*.7 < .32 ||
        f.u[2]*c+f.v[2]*s < .06*f.radius) continue;
    const moss = rng()<.73;
    const count = 5+Math.floor(rng()*12);
    const flecks = [];
    for (let i=0; i<count; i++) {
      const station = ringAt(frames,d+(rng()-.5)*f.radius*1.8);
      const theta = angle+(rng()-.5)*1.65;
      const centre = onRing(station,theta,1.02+rng()*.05);
      if (centre[2]<station.screen[2]) continue;
      const radius = Math.max(.36, f.radius*scale*(.035+rng()*.10));
      const shade = .78+.43*rng();
      const color = pigment(moss ? [113,122,68] : [152,149,130], shade);
      flecks.push({centre,radius,color});
    }
    marks.push({depth:onRing(f,angle,1.06)[2],draw(ctx) {
      for (const {centre,radius,color} of flecks) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(centre[0],centre[1],radius,radius*.67,angle,0,TAU);
        ctx.fill();
      }
    }});
  }
}

export function woodMarks(tree, {stage, seed, project, scale, age=.72, exposure=.55, viewportWidth, viewportHeight, view, preview = false, nearDepth=Infinity}) {
  const marks = [];
  const raster = stage >= 22 && viewportWidth && viewportHeight
    ? barkBuffer(tree,project,scale,viewportWidth,viewportHeight,view,preview) : null;
  if (raster) raster.nearDepth=nearDepth;
  tree.axes.forEach((axis, axisIndex) => {
    const {points, order} = axis;
    if (points.length < 2) return;
    const screen = points.map(p => project(p));
    if (nearDepth!==Infinity && screen.every((p,i)=>p[2]-points[i][3]>nearDepth)) return;
    // The close-up camera sees only a small piece of one tree. Reject entire
    // axes before building bark, moss and depth slices, allowing for hanging
    // fibers (up to 5.4 radii) as well as their anchor on the trunk.
    if ((view === 'bark' || view === 'foliage') && viewportWidth && viewportHeight) {
      const padding = 4 + 9 * scale * Math.max(...points.map(p => p[3]));
      if (screen.every(p => p[0] < -padding) || screen.every(p => p[0] > viewportWidth + padding) ||
          screen.every(p => p[1] < -padding) || screen.every(p => p[1] > viewportHeight + padding)) return;
    }
    const normals = screen.map((p, i) => {
      const a = screen[Math.max(0, i - 1)], b = screen[Math.min(i + 1, screen.length - 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy) || 1;
      return [-dy / length, dx / length];
    });
    const rng = random((seed >>> 0) ^ Math.imul(axisIndex + 1, 0x92d68ca5));
    const phase = rng() * TAU;
    const detailed = stage >= 5 && order <= 2 && points[0][3] * scale > 1.1;
    const frames = detailed ? surfaceFrames(points, screen, project) : null;
    const sampled = stage >= 17 && fieldSwatches;
    const textureFor = sampled ? fieldSkin : barkSkin;
    const skin = detailed && stage >= 12 && points[0][3]*scale >= 3 ?
      (preview ? movingWoodSkin() : textureFor(((seed >>> 0) + axisIndex) % 8, stage>=27)) : null;
    if (preview && !skin) {
      const radius = Math.max(.45, points[0][3]*scale);
      marks.push({depth:screen[Math.floor(screen.length/2)][2], draw(ctx) {
        ctx.strokeStyle='#695549'; ctx.lineWidth=radius;
        ctx.beginPath(); ctx.moveTo(screen[0][0],screen[0][1]);
        for (let k=1;k<screen.length;k+=2) ctx.lineTo(screen[k][0],screen[k][1]);
        ctx.lineTo(screen.at(-1)[0],screen.at(-1)[1]); ctx.stroke();
      }});
      return;
    }
    const climate = stage >= 34 ? age*.34-exposure*.33 : null;
    for (let i = 1; i < screen.length; i++) {
      const a = screen[i - 1], b = screen[i];
      const ra = Math.max(.22, points[i - 1][3] * scale), rb = Math.max(.16, points[i][3] * scale);
      if (raster && skin && ra >= 2) {
        rasterTube(raster,frames[i-1],frames[i],phase,skin,axis.parent,axisIndex,stage>=27 && !preview,climate);
        continue;
      }
      marks.push({depth: (a[2] + b[2]) / 2, draw(ctx) {
        if (detailed && ra > 1.1) {
          ctx.fillStyle = shadedWood(ctx, a, b, normals[i], (ra + rb) / 2,
            frames[i].distance, phase, stage >= 7, points[i][1]);
        } else {
          ctx.fillStyle = order < 2 ? '#765047' : '#655148';
        }
        const joint = skin && axis.parent >= 0 && i === 1 ? .06 : 1;
        ribbon(ctx, a, b, normals[i - 1], normals[i], ra*joint, rb);
        if (skin && ra >= 2)
          texturedTube(ctx,frames[i-1],frames[i],scale,phase,skin,axis.parent);
      }});
    }
    if (stage >= 34 && skin && raster) {
      addAttachedFibers(marks,frames,project,scale,seed,axisIndex,phase,climate);
    }
    if (preview) return;
    if (skin) addPaperSheets(marks,frames,scale,random(seed+axisIndex*1567),sampled,stage);
    if (frames && stage >= 6 && !skin) addPeels(marks,frames,scale,rng,stage >= 7);
    if (frames && stage >= 7 && stage < 34) {
      if (stage >= 15) addMossMats(marks,frames,project,scale,rng,phase,age,exposure,stage);
      else addEpiphytes(marks,frames,scale,rng,phase);
    }
  });
  if(raster) finishBark(marks,raster);
  return marks;
}

// Stage 12. A wrapped bark skin substitutes continuous relief for isolated
// polygon stamps. The pattern wraps around each woody axis and holds its
// position when the camera orbits. Pixel grain lives in texture space.
const skinCache = new Map();
function barkSkin(variant) {
  if (skinCache.has(variant)) return skinCache.get(variant);
  const w = 192, h = 352;
  const canvas = makeCanvas();
  // Two rows let a single drawImage cut span a vertical tile boundary.
  canvas.width = w; canvas.height = h * 2;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w,h);
  const rng = random(9037 + variant * 8017);
  const lattice = Float32Array.from({length:4096},rng);
  const smooth = t => t*t*(3-2*t);
  function noise(x, y, nx, ny) {
    x *= nx; y *= ny;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x-ix), fy = smooth(y-iy);
    const at = (a,b) => lattice[(((a%nx+nx)%nx)*397 + ((b%ny+ny)%ny)*263) & 4095];
    return lerp(lerp(at(ix,iy),at(ix+1,iy),fx),lerp(at(ix,iy+1),at(ix+1,iy+1),fx),fy);
  }

  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const x=i/w, y=j/h, n=noise;
    const warp = n(x,y,4,6)*.11 + n(x,y,12,16)*.025;
    const u=x+warp, v=y+.024*n(x,y,7,8);
    const broad = n(u,v,7,8);
    const small = n(u,v,21,26);
    const sheen = n(u,v,34,17);
    const fib = n(u+.006*small,v,101,44);
    const fleck = n(u,v,95,148);
    const sheet = .63*n(u,v,13,10) + .25*small + .12*fleck;
    const dry = clamp((broad + .28*small - .63)*2.8,0,1);
    // Fine fissures frequently die away. The unbroken layers underneath vary
    // from oxblood-brown to the desaturated pink of a fresh exfoliation scar.
    const fissure = Math.max(0, .45-sheen)*61 + Math.max(0,.33-fib)*51;
    const paper = clamp((sheet-.49)*19,0,1);
    const edge = Math.exp(-Math.abs(sheet-.495)*100);
    const light = (fib-.5)*25 + (fleck-.5)*18 + (rng()-.5)*17 +
      (small-.5)*38 + (broad-.5)*22 - fissure - edge*28;
    const from = tint([90,58,45],[125,116,104],dry);
    const to = tint([189,126,78],[157,146,132],dry);
    const base = tint(from,to,paper*.76);
    const out=(j*w+i)*4;
    for(let c=0;c<3;c++) image.data[out+c]=base[c]+light;
    image.data[out+3]=255;
  }
  ctx.putImageData(image,0,0); ctx.putImageData(image,0,h);
  skinCache.set(variant,canvas);
  return canvas;
}

export function tubeRing(frame, sector, sides, phase, collar) {
  const a=sector*TAU/sides;
  const ridges = 1+.045*Math.sin(5*a+frame.distance*2.3+phase)
    +.022*Math.sin(9*a-frame.distance*3.1);
  return onRing(frame,a,collar*ridges);
}

function texturedTube(ctx, frameA, frameB, scale, phase, texture, parent) {
  const maxRadius=Math.max(frameA.radius,frameB.radius), size=maxRadius*scale;
  const sides = size>14 ? 20 : size>5 ? 12 : 8;
  const h=texture.height*.5;
  const collar = f=>parent<0 ? 1 : .06+.94*Math.min(1,f.distance/Math.max(.002,maxRadius*1.55));
  const first=[],last=[];
  for(let s=0;s<=sides;s++){
    first.push(tubeRing(frameA,s,sides,phase,collar(frameA)));
    last.push(tubeRing(frameB,s,sides,phase,collar(frameB)));
  }
  const v0=(frameA.distance/1.37 + phase/TAU)%1*h;
  const vh=(frameB.distance-frameA.distance)/1.37*h;
  if (vh<.01) return;
  const uw=texture.width/sides;
  for(let s=0;s<sides;s++){
    const a=first[s],b=first[s+1],c=last[s+1],d=last[s];
    const centreDepth=(frameA.screen[2]+frameB.screen[2])*.5;
    const surfaceDepth=(a[2]+b[2]+c[2]+d[2])*.25;
    if(surfaceDepth<centreDepth) continue;
    const u0=s*uw;
    const corners=[a,b,c,d];
    // Exact triangle UVs keep grain continuous through bends and taper.
    const patch = (points, origin, du, dv, ox, oy) => {
      const det=du[0]*dv[1]-du[1]*dv[0];
      if(Math.abs(det)<.001) return;
      const mx=(points[0][0]+points[1][0]+points[2][0])/3;
      const my=(points[0][1]+points[1][1]+points[2][1])/3;
      ctx.save();ctx.beginPath();
      for(let i=0;i<3;i++){
        const x=points[i][0],y=points[i][1];
        const l=Math.hypot(x-mx,y-my)||1;
        const xx=x+.45*(x-mx)/l, yy=y+.45*(y-my)/l;
        if(i)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
      }
      ctx.closePath();ctx.clip();
      ctx.transform(du[0]/uw,du[1]/uw,dv[0]/vh,dv[1]/vh,origin[0],origin[1]);
      ctx.drawImage(texture, -ox, -oy);
      ctx.restore();
    };
    patch([a,b,d],a,subtract(b,a),subtract(d,a),u0,v0);
    patch([c,d,b],c,subtract(c,d),subtract(c,b),u0+uw,v0+vh);
    const angle=(s+.5)*TAU/sides,up=frameA.upU*Math.cos(angle)+frameA.upV*Math.sin(angle);
    const light=.20*(1-up)+.11*(1-clamp((surfaceDepth-centreDepth)/maxRadius,0,1))+
      .11*clamp(1-frameA.height/.55,0,1);
    polygon(ctx,corners,'rgba(47,37,35,'+light.toFixed(3)+')');
  }
}

function addPaperSheets(marks, frames, scale, rng, sampled,stage) {
  const length=frames.at(-1).distance;
  for(let d=.014;d<length;) {
    const f=ringAt(frames,d), r=f.radius;
    d += .0013/Math.max(.02,r)*(.45+1.2*rng());
    const a=TAU*rng(), tilt=(rng()-.5)*.92;
    const width=.26+.57*rng(), span=(.65+1.6*rng())*r;
    const seen=(f.u[2]*Math.cos(a)+f.v[2]*Math.sin(a))/r;
    const roll=.035+.14*rng(), slip=.12+.33*rng(), old=rng()<.35;
    const face=old ? [119,103,91] : tint([131,80,53],[187,126,81],rng());
    const n=6, left=[], right=[], veins=[];
    const shape=[];
    for(let k=0;k<n;k++) {
      const t=k/(n-1);
      shape.push({f:t, bend: Math.sin(t*Math.PI)*.22+rng()*.15,
        l:.22+rng()*.32, r:.19+rng()*.36});
    }
    if(d+span>=length || r*scale<2 || seen<-.40) continue;
    // The field skin already includes interior papery plates. Keep relief
    // around the silhouette where a flat photograph cannot show its thickness.
    if(sampled && (seen>.45 || rng()<.58)) continue;
    if(stage>=22 && (seen>.20 || r*scale<12 || rng()<.4)) continue;
    const at=(k,lateral,lift)=> {
      const v=shape[k], station=ringAt(frames,d+span*v.f);
      const angle=a+tilt*v.f+v.bend*width + lateral*width;
      return onRing(station,angle,1+lift);
    };
    for(let k=0;k<n;k++) {
      const t=k/(n-1), lift=roll*t*t, s=shape[k];
      left.push(at(k,-s.l,lift));
      right.push(at(k,s.r,lift*.17));
      veins.push(at(k,-s.l*slip,lift*.79));
    }
    const path=[...left,...right.slice().reverse()];
    const lip=[...left,...veins.slice().reverse()];
    const shade=clamp(.83+.12*seen+.18*f.upV*Math.sin(a),.6,1.1);
    const edge = left.at(-1), hinge = right[0];
    const fill = pigment(face,shade), light = pigment(face,shade*1.20);
    const depth=onRing(f,a,1+roll*.55)[2];
    marks.push({depth,draw(ctx) {
      const g=ctx.createLinearGradient(hinge[0],hinge[1],edge[0],edge[1]);
      g.addColorStop(0,'rgba(68,41,32,.15)');g.addColorStop(.46,fill);g.addColorStop(.9,light);
      g.addColorStop(1,pigment(face,shade*.68));
      polygon(ctx,path,g);
      polygon(ctx,lip,'rgba(228,177,118,.20)');
      ctx.strokeStyle='rgba(55,36,30,.56)';ctx.lineWidth=Math.max(.45,scale*r*.024);
      ctx.beginPath();ctx.moveTo(edge[0],edge[1]);ctx.lineTo(right.at(-1)[0],right.at(-1)[1]);ctx.stroke();
    }});
  }
}

// Moss colonies on broad, inclined shoulders. Their upper pads follow the
// axis; the dead fibres falling from the margins follow world gravity.
function addMossMats(marks,frames,project,scale,rng,phase,age,exposure,stage) {
  const total=frames.at(-1).distance;
  const down=subtract(project([0,-1,0]), project([0,0,0]));
  for(let d=0;d<total;) {
    const f=ringAt(frames,d), r=f.radius;
    d+=Math.max(.035,r*(.63+1.05*rng()));
    if(r<.022 || r*scale<1) continue;
    const slope=Math.hypot(f.upU,f.upV);
    const wave=(Math.sin(d*4.1+phase)+.7*Math.sin(d*8.2-phase))* .31;
    const wet=wave+slope*.77+age*.34-exposure*.33;
    if(wet<.76 || slope<.27) continue;
    const theta=Math.atan2(f.upV,f.upU)+(rng()-.5)*1.05;
    const centre=onRing(f,theta,1.16);
    const a=ringAt(frames,d-r),b=ringAt(frames,d+r);
    const angle=Math.atan2(b.screen[1]-a.screen[1],b.screen[0]-a.screen[0]);
    const rx=r*scale*(.64+.92*rng());
    const ry=r*scale*(.27+.46*rng())*(.7+wet*.26);
    const tuftShape=[];
    const rays=36;
    for(let k=0;k<rays;k++){
      const phi=k*TAU/rays,jitter=.90+.15*rng();
      tuftShape.push([rx*Math.cos(phi)*jitter,ry*Math.sin(phi)*jitter]);
    }
    const dots=[];
    const count=Math.floor(clamp(rx*ry*1.4,10,450));
    for(let i=0;i<count;i++) {
      const phi=rng()*TAU,u=Math.sqrt(rng());
      const x=rx*Math.cos(phi)*u,y=ry*Math.sin(phi)*u;
      const up=clamp(.5-(x*Math.sin(angle)+y*Math.cos(angle))/(2*ry),0,1);
      const color=tint([51,56,31],[151,145,75],up*.85+.12*rng());
      dots.push({x,y,size:Math.max(.26, Math.min(1.7,r*scale*(.014+.035*rng()))), color:pigment(color,.75+.47*rng())});
    }
    const fur=[];
    const nfur=Math.floor(clamp(rx*2.8,8,220));
    for(let k=0;k<nfur;k++){
      const phi=rng()*TAU, x=rx*Math.cos(phi),y=ry*Math.sin(phi);
      const u=rng(),dx=Math.cos(phi)*.06*rx*u,dy=Math.sin(phi)*.14*ry*u;
      const light=clamp(.49-(x*Math.sin(angle)+y*Math.cos(angle))/(2*ry),0,1);
      fur.push({x,y,dx,dy,color:pigment(tint([61,60,35],[151,142,74],light),.81+.34*rng())});
    }
    const tassel=rng()<.27+Math.max(0,wet-1)*.5;
    const fibers=[];
    if(tassel) {
      const anchor=onRing(f,theta+1.38,1.05);
      const length=r*(1.1+4.3*rng());
      const drift=stage>=22 ? r*scale*(rng()-.5)*.9 : 0;
      const tuftLean=stage>=22 ? rng()-.5 : 0, raggedness=stage>=22 ? rng() : 0;
      const groups = stage>=22 ? Array.from({length:2+Math.floor(4*rng())},()=>({
        x:(rng()-.5)*rx,stick:.15+.65*rng(),fall:.2+.8*rng(),swing:(rng()-.5)*rx*.27
      })) : null;
      const number=Math.round(clamp(r*scale*1.1,4,40));
      for(let k=0;k<number;k++) {
        const clump=groups?.[k%groups.length];
        const offset=clump ? clump.x+(rng()-.5)*rx*.17 : (rng()-.5)*rx;
        const x=anchor[0]+offset*Math.cos(angle),y=anchor[1]+offset*Math.sin(angle);
        const anchorHeight = f.height + r*(f.upU*Math.cos(theta+1.38)+f.upV*Math.sin(theta+1.38));
        const factor=clump ? clump.fall*(.6+.4*rng()) : .22+.78*rng();
        const drop=Math.max(0,Math.min(anchorHeight-.022,length*factor)),bend=(rng()-.5)*r*scale*.8;
        if (drop < .014) continue;
        const palette=tint([80,68,51],[132,118,93],rng());
        fibers.push({x,y,dx:down[0]*drop+bend+(clump ? drift*factor : 0),dy:down[1]*drop,bend,
          clump,tuftLean,raggedness,color:pigment(palette,.73+.28*rng()),width:Math.max(.37,r*scale*(.018+.024*rng()))});
      }
    }
    marks.push({depth:centre[2],draw(ctx){
      for(const l of fibers) {
        ctx.lineWidth=l.width;ctx.strokeStyle=l.color;ctx.beginPath();ctx.moveTo(l.x,l.y);
        if(l.clump) {
          const pull=l.clump.swing, k=l.clump.stick;
          ctx.bezierCurveTo(l.x+pull*.7,l.y+l.dy*.22,l.x+pull,l.y+l.dy*k,l.x+pull+l.dx*.28,l.y+l.dy*k);
          ctx.quadraticCurveTo(l.x+l.dx*.66-l.bend*.24,l.y+l.dy*.82,l.x+l.dx,l.y+l.dy);
        } else ctx.bezierCurveTo(l.x+l.bend,l.y+l.dy*.25,l.x+l.dx-l.bend,l.y+l.dy*.63,l.x+l.dx,l.y+l.dy);
        ctx.stroke();
      }
      ctx.save();ctx.translate(centre[0],centre[1]);ctx.rotate(angle);
      // A dark lower rim sits under the velvety, ochre-green pile.
      const ca=Math.cos(angle),sa=Math.sin(angle);
      const gradient=ctx.createLinearGradient(-sa*ry,-ca*ry,sa*ry,ca*ry);
      gradient.addColorStop(0,'#969052');gradient.addColorStop(.53,'#747345');
      gradient.addColorStop(1,'#3d412b');
      polygon(ctx,tuftShape,gradient);
      ctx.save();ctx.clip();
      // Small interlocking lobes give each pad a broken velvety surface.
      ctx.drawImage(mossPile(),0,0,128,96,-rx,-ry,2*rx,2*ry);
      const shade=ctx.createLinearGradient(-sa*ry,-ca*ry,sa*ry,ca*ry);
      shade.addColorStop(0,'rgba(158,147,73,.08)');shade.addColorStop(.5,'rgba(66,61,28,.12)');
      shade.addColorStop(1,'rgba(36,37,21,.78)');
      ctx.fillStyle=shade;ctx.fillRect(-rx,-ry,2*rx,2*ry);ctx.restore();
      for(const a of dots) {
        ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,a.size,a.size*.71);
      }
      for(const h of fur){
        ctx.strokeStyle=h.color;ctx.lineWidth=Math.max(.4,r*scale*.012);
        ctx.beginPath();ctx.moveTo(h.x*.98,h.y*.98);ctx.lineTo(h.x+h.dx,h.y+h.dy);ctx.stroke();
      }
      ctx.restore();
    }});
  }
}

let pileTexture;
export function mossPile(){
  if(pileTexture) return pileTexture;
  const canvas=makeCanvas();canvas.width=128;canvas.height=96;
  const ctx=canvas.getContext('2d'),rng=random(287199);
  ctx.fillStyle='#676843';ctx.fillRect(0,0,128,96);
  for(let i=0;i<1600;i++){
    const x=rng()*128,y=rng()*96,r=.3+3*rng()**2;
    const light=rng();
    ctx.fillStyle=pigment([114,115,69],.62+.75*light);
    ctx.beginPath();ctx.ellipse(x,y,r*1.2,r*.77,rng()*Math.PI,0,TAU);ctx.fill();
    ctx.fillStyle=pigment([131,133,82],.76+.55*light);
    ctx.fillRect(x-r*.4,y-r*.57,.45+.25*r,.42+.16*r);
  }
  pileTexture=canvas;return canvas;
}

// Bark-only samples from the foreground reclining trunk in field photograph 01.
// Rectangles are [left, top, width, height] in the original 2048 × 1152 image,
// before the reference archive's proportional resize. The swatches contain
// exfoliated wood and dark fissures from the trunk left of the seated figure.
const fieldRects = [[290,768,240,77], [471,788,170,65], [96,833,136,38]];
let sampleRequest, fieldSwatches, nativeRequest, nativeSwatches;
const fieldSkins = new Map();

export async function prepareBark(stage) {
  if (stage < 17) return;
  if (!sampleRequest) {
    sampleRequest = (async () => {
      const image = await loadTexture(new URL('../experiments/polylepis/references/field-01.webp',import.meta.url));
      const kx = image.width / 2048, ky = image.height / 1152;
      fieldSwatches = fieldRects.map(([x,y,w,h])=>{
        const tile=makeCanvas();
        tile.width=Math.round(w*kx);tile.height=Math.round(h*ky);
        const ctx=tile.getContext('2d');
        ctx.drawImage(image,x*kx,y*ky,w*kx,h*ky,0,0,tile.width,tile.height);
        return {width:tile.width,height:tile.height,pixels:ctx.getImageData(0,0,tile.width,tile.height).data};
      });
    })().catch(() => { sampleRequest = null; });
  }
  await sampleRequest;
  if (stage < 27) return;
  if (!nativeRequest) nativeRequest=(async()=>{
    const image = await loadTexture(new URL('../experiments/polylepis/references/field-01-bark-swatches.webp',import.meta.url));
    let top=0;
    nativeSwatches=fieldRects.map(([x,y,w,h])=>{
      const tile=makeCanvas();tile.width=w;tile.height=h;
      const ctx=tile.getContext('2d');ctx.drawImage(image,0,top,w,h,0,0,w,h);top+=h;
      return {width:w,height:h,pixels:ctx.getImageData(0,0,w,h).data};
    });
  })().catch(()=>{nativeRequest=null;});
  await nativeRequest;
}

export function trailBarkSkin() {
  return fieldSwatches ? fieldSkin(0,true) : barkSkin(0);
}

function fieldSkin(variant, preferNative=false) {
  const native=preferNative && nativeSwatches;
  const photos=native || fieldSwatches;
  const key=native ? variant+8 : variant;
  if(fieldSkins.has(key)) return fieldSkins.get(key);
  const canvas=makeCanvas(), w=native?384:192,h=native?768:352,nx=4,ny=3;
  canvas.width=w;canvas.height=2*h;
  const ctx=canvas.getContext('2d'), out=ctx.createImageData(w,h);
  const rng=random(81349+variant*1177);
  const patches=Array.from({length:nx*ny},()=>({
    image:photos[Math.floor(rng()*photos.length)],
    flip:rng()<.5, turn:rng()<.5, offset:rng()*.15, warm:rng()*.10+.94
  }));
  const tile=(x,y)=>patches[((x+nx)%nx) + nx*((y+ny)%ny)];
  function accumulate(p, x,y, weight,col) {
    if(p.flip)x=1-x;
    if(p.turn)y=1-y;
    // Run source grain (photo x) along the growth axis (texture y).
    const photo=p.image;
    const u=clamp(p.offset+y*.70,0,.999)*photo.width,v=clamp(.10+x*.76,0,.999)*photo.height;
    const i=Math.floor(u),j=Math.floor(v),a=4*(i+j*photo.width);
    const b=4*(Math.min(i+1,photo.width-1)+j*photo.width);
    const c=4*(i+Math.min(j+1,photo.height-1)*photo.width);
    const d=c+(b-a),pix=photo.pixels;
    for(let k=0;k<3;k++) {
      const value=native ? lerp(lerp(pix[a+k],pix[b+k],u-i),lerp(pix[c+k],pix[d+k],u-i),v-j) : pix[a+k];
      col[k]+=value*weight*p.warm;
    }
  }
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const x=i/w*nx+.19*Math.sin(j/h*TAU), y=j/h*ny+.075*Math.sin(i/w*TAU*2);
    const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;
    const bx=clamp((fx-.83)/.17,0,1),by=clamp((fy-.83)/.17,0,1);
    const k=4*(i+w*j);
    const col=[0,0,0];
    for(let yy=0;yy<2;yy++) for(let xx=0;xx<2;xx++){
      const weight=(xx?bx:1-bx)*(yy?by:1-by);
      if(!weight) continue;
      accumulate(tile(ix+xx,iy+yy),fx-xx,fy-yy,weight,col);
    }
    for(let c=0;c<3;c++) out.data[k+c]=col[c]*.90+12;
    out.data[k+3]=255;
  }
  if(native) {
    // Photographic luminance provides a bounded relief cue only where the
    // source contains a broken or lifted-looking edge. No extra cracks are
    // stamped on the photographed plates.
    const luma=new Float32Array(w*h);
    for(let i=0;i<w*h;i++) luma[i]=.30*out.data[4*i]+.58*out.data[4*i+1]+.12*out.data[4*i+2];
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const i=y*w+x;
      const left=luma[y*w+(x+w-2)%w],right=luma[y*w+(x+2)%w];
      const up=luma[((y+h-2)%h)*w+x],down=luma[((y+2)%h)*w+x];
      const ridge=luma[i]-(left+right+up+down)*.25;
      const light=clamp(.45*ridge+.14*(up-down)+.08*(left-right),-15,18);
      for(let k=0;k<3;k++) out.data[4*i+k]+=light;
    }
  }
  ctx.putImageData(out,0,0);ctx.putImageData(out,0,h);
  fieldSkins.set(key,canvas);
  return canvas;
}

// Test the actual cylinder surfaces at intersections. Painter-sorting whole
// internodes leaves transverse, flat caps whenever two centre lines cross.
function barkBuffer(tree,project,scale,viewW,viewH,view,preview) {
  let l=viewW,r=0,t=viewH,b=0;
  for(const axis of tree.axes) {
    if(axis.order>2 || axis.points[0][3]*scale<3) continue;
    for(const p of axis.points) {
      const q=project(p),pad=p[3]*scale*2.5+3;
      l=Math.min(l,q[0]-pad);r=Math.max(r,q[0]+pad);
      t=Math.min(t,q[1]-pad);b=Math.max(b,q[1]+pad);
    }
  }
  const x0=Math.max(0,Math.floor(l)),y0=Math.max(0,Math.floor(t));
  const factor=preview ? Math.min(.6,420/viewW,320/viewH) : Math.min(1,960/viewW,740/viewH);
  const w=Math.ceil((Math.min(viewW,r)-x0)*factor),h=Math.ceil((Math.min(viewH,b)-y0)*factor);
  if(w<1 || h<1) return null;
  return {x0,y0,w,h,factor,preview,z:new Float32Array(w*h).fill(-Infinity),rgb:new Uint8ClampedArray(w*h*4),
    owner:new Int32Array(w*h).fill(-1),bins:view==='woodland' || view==='edge' ? 18 : 36};
}

const pixelCache = new WeakMap();
function rasterTube(raster,a,b,phase,texture,parent,axisIndex,filtered,climate) {
  const sideCount = 12;
  const screenRadius = Math.max(Math.hypot(a.u[0],a.u[1]),Math.hypot(a.v[0],a.v[1]))*raster.factor;
  const level=filtered ? clamp(Math.floor(Math.log2(texture.width/(TAU*screenRadius || 1))),0,4) : 0;
  let levels=pixelCache.get(texture);
  if(!levels){levels=[];pixelCache.set(texture,levels);}
  let pixels=levels[level];
  if(!pixels){
    const divisor=2**level, w=Math.round(texture.width/divisor), h=Math.round(texture.height/(2*divisor));
    if (level===0) pixels=texture.getContext('2d').getImageData(0,0,w,h);
    else {
      const tile=makeCanvas();tile.width=w;tile.height=h;
      const ctx=tile.getContext('2d');
      ctx.imageSmoothingQuality='high';ctx.drawImage(texture,0,0,texture.width,texture.height/2,0,0,w,h);
      pixels=ctx.getImageData(0,0,w,h);
    }
    levels[level]=pixels;
  }
  function ring(f) {
    const base = parent < 0 ? 1 : .03+.97*Math.min(1,f.distance/(f.radius*2.2));
    return Array.from({length:sideCount+1},(_,i)=>{
      const phi=i*TAU/sideCount;
      const moss = climate === null ? 0 : mossCover(f,phi,phase,climate);
      const p=tubeRing(f,i,sideCount,phase,base*(1+.32*moss));
      const face=(p[2]-f.screen[2])/(f.radius||1), up=f.upU*Math.cos(phi)+f.upV*Math.sin(phi);
      const light=.63+.30*(.5+.5*up)+.14*clamp(face,0,1)-.10*clamp(1-f.height/.45,0,1);
      return [(p[0]-raster.x0)*raster.factor,(p[1]-raster.y0)*raster.factor,p[2],
        i/sideCount*pixels.width,(f.distance/1.37+phase/TAU)*pixels.height,light,moss];
    });
  }
  const first=ring(a),last=ring(b);
  for(let i=0;i<sideCount;i++){
    paintFace(raster,pixels,first[i],first[i+1],last[i],axisIndex,parent,a.radius);
    paintFace(raster,pixels,last[i+1],last[i],first[i+1],axisIndex,parent,a.radius);
  }
}

function paintFace(raster,texture,a,b,c,axisIndex,parent,radius) {
  const {w,h,z,rgb,owner}=raster;
  const left=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
  const right=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
  const top=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
  const bottom=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
  if(left>right || top>bottom) return;
  const abx=b[0]-a[0], aby=b[1]-a[1], acx=c[0]-a[0], acy=c[1]-a[1];
  const inv=1/(abx*acy-aby*acx);
  if(!Number.isFinite(inv)) return;
  const tex=texture.data,tw=texture.width,th=texture.height;
  const pile = (a[6] || b[6] || c[6]) ? mossPixels() : null;
  for(let y=top;y<=bottom;y++){
    for(let x=left;x<=right;x++) {
      const px=x+.5-a[0],py=y+.5-a[1];
      const beta=(px*acy-py*acx)*inv,gamma=(abx*py-aby*px)*inv,alpha=1-beta-gamma;
      if(Math.min(alpha,beta,gamma)<0) continue;
      const depth=a[2]*alpha+b[2]*beta+c[2]*gamma, idx=y*w+x;
      if(depth<=z[idx] || depth>raster.nearDepth) continue;
      const u=(a[3]*alpha+b[3]*beta+c[3]*gamma)%tw;
      const v=(a[4]*alpha+b[4]*beta+c[4]*gamma)%th;
      const i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j;
      const c00=4*(j*tw+i), c10=4*(j*tw+(i+1)%tw);
      const c01=4*(((j+1)%th)*tw+i),c11=4*(((j+1)%th)*tw+(i+1)%tw);
      const light=a[5]*alpha+b[5]*beta+c[5]*gamma;
      // Feather the two skins exactly where a child emerges through its
      // parent. Nearby but unrelated axes keep a crisp front/back boundary.
      const blend=owner[idx]===parent && parent>=0 ? clamp((depth-z[idx])/(radius*1.22),0,1) : 1;
      z[idx]=depth;owner[idx]=axisIndex;
      let cover=0, mossPixel=0;
      if (pile) {
        // Both textures use the same transported wood coordinates. The camera
        // only determines which surface wins the depth test.
        const mx=Math.floor(u/tw*384)%pile.width, my=Math.floor(v/th*384)%pile.height;
        mossPixel=4*(my*pile.width+mx);
        const density=a[6]*alpha+b[6]*beta+c[6]*gamma;
        cover=clamp(density*3.6-0.45+(pile.data[mossPixel]-110)*.008,0,1);
      }
      for(let k=0;k<3;k++){
        const wood=lerp(lerp(tex[c00+k],tex[c10+k],fu),lerp(tex[c01+k],tex[c11+k],fu),fv);
        const value=light*(cover ? lerp(wood,pile.data[mossPixel+k],cover) : wood);
        rgb[4*idx+k]=lerp(rgb[4*idx+k],value,blend);
      }
      rgb[4*idx+3]=255;
    }
  }
}

function finishBark(marks,raster) {
  const {w,h,z,rgb,factor,x0,y0,bins}=raster;
  let near=-Infinity,far=Infinity;
  for(let i=0;i<z.length;i++) if(z[i]>-Infinity) { near=Math.max(near,z[i]);far=Math.min(far,z[i]); }
  if(near===-Infinity) return;
  const span=(near-far)/bins||1;
  // Trim every depth slice to its occupied rectangle before interleaving
  // with foliage, epiphytes and neighbouring trees. No full-screen textures
  // are retained for individual axes.
  const layer=Array.from({length:bins},()=>({l:w,r:-1,t:h,b:-1}));
  const binOf = depth => Math.min(bins-1,Math.floor((depth-far)/span));
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const d=z[w*y+x];if(d===-Infinity) continue;
    const q=layer[binOf(d)];
    q.l=Math.min(q.l,x);q.r=Math.max(q.r,x);q.t=Math.min(q.t,y);q.b=Math.max(q.b,y);
  }
  for(const q of layer) if(q.r>=0) {
    q.canvas=makeCanvas();
    q.canvas.width=q.r-q.l+1;q.canvas.height=q.b-q.t+1;
    q.ctx=q.canvas.getContext('2d');q.image=q.ctx.createImageData(q.canvas.width,q.canvas.height);
  }
  const src=new Uint32Array(rgb.buffer);
  for(const q of layer) if(q.image) q.dest=new Uint32Array(q.image.data.buffer);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const idx=y*w+x,d=z[idx];if(d===-Infinity)continue;
    const q=layer[binOf(d)];
    q.dest[(y-q.t)*q.canvas.width+x-q.l]=src[idx];
  }
  for(const [i,q] of layer.entries()) if(q.image) {
    q.ctx.putImageData(q.image,0,0);
    const canvas=q.canvas, left=x0+q.l/factor,top=y0+q.t/factor;
    marks.push({depth:far+(i+.5)*span,draw(ctx){
      // Adjacent depth slices share pixels. Resampling them individually with
      // bilinear filtering opens pale seams across the low-resolution preview.
      const smoothing=ctx.imageSmoothingEnabled;
      if(raster.preview) ctx.imageSmoothingEnabled=false;
      ctx.drawImage(canvas,left,top,canvas.width/factor,canvas.height/factor);
      if(raster.preview) ctx.imageSmoothingEnabled=smoothing;
    }});
  }
}

// A fixed field on the bark cylinder. Distance and radius are metres, phi is
// the angle about the transported branch frame. Only the projected footprint
// changes during an orbit.
export function mossCover(f, phi, phase, climate) {
  if (f.radius<.022) return 0;
  const up=f.upU*Math.cos(phi)+f.upV*Math.sin(phi);
  const d=f.distance;
  const island=.34*Math.sin(d*4.1+phase)+.21*Math.sin(d*8.2-phase*.31+phi)
    +.12*Math.cos(3*phi-d*5.7+phase);
  return clamp((up+island+climate-.46)*1.65,0,1);
}

let pilePixels, flatWood;
function mossPixels() {
  if (!pilePixels) {
    const pile=mossPile();
    pilePixels=pile.getContext('2d').getImageData(0,0,pile.width,pile.height);
  }
  return pilePixels;
}
function movingWoodSkin() {
  if (!flatWood) {
    flatWood=makeCanvas(); flatWood.width=4; flatWood.height=8;
    const ctx=flatWood.getContext('2d'); ctx.fillStyle='#91725d'; ctx.fillRect(0,0,4,8);
  }
  return flatWood;
}

function addAttachedFibers(marks,frames,project,scale,seed,index,phase,climate) {
  const rng=random(seed ^ Math.imul(index+1,0x359bf137));
  const origin=project([0,0,0]);
  const down=subtract(project([0,-1,0]),origin);
  for(let d=.06;d<frames.at(-1).distance;d+=.10+rng()*.20) {
    const f=ringAt(frames,d); f.distance=d;
    const phi=Math.atan2(f.upV,f.upU)+(rng()-.5)*2.5;
    const cover=mossCover(f,phi,phase,climate);
    if (cover<.38 || f.radius<.04) continue;
    for(let j=0;j<5;j++) {
      const angle=phi+(rng()-.5)*.6;
      const p=onRing(f,angle,1+.31*cover);
      const drop=Math.min(f.height+f.radius*(f.upU*Math.cos(angle)+f.upV*Math.sin(angle)),
        f.radius*(.45+2.7*rng()));
      if (drop<.01) continue;
      const wobble=f.radius*.08*Math.sin(phase+j), q=project([wobble,0,0]);
      marks.push({depth:p[2],draw(ctx) {
        ctx.strokeStyle='#696348';ctx.lineWidth=Math.max(.4,scale*f.radius*.022);
        ctx.beginPath();ctx.moveTo(p[0],p[1]);
        ctx.quadraticCurveTo(p[0]+(q[0]-origin[0])+down[0]*drop*.55,p[1]+down[1]*drop*.55,
          p[0]+down[0]*drop,p[1]+down[1]*drop);ctx.stroke();
      }});
    }
  }
}
