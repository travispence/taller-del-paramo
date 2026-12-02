import {makeCanvas} from './polylepis-canvas.mjs';
// An illustrative woodland corridor in metres. The path, rocks and spacing are
// generated for visual comparison with the Cajas photographs, not a surveyed site.
import {random} from '../scripts/plant_lsystem3d.mjs';

export const track = z => .4*Math.sin(z*.62) + z*.06;
export const ground = (x,z) => .07*Math.sin(x*1.8+z*.8) + .05*Math.cos(z*1.3)
  + .19*Math.min(2.2,Math.abs(x-track(z)));
const groundPoint = (x,z) => [x,ground(x,z),z];

export function groveStand(seed, mixed = false) {
  const rng = random(seed+5917), stand = [];
  for (let row=0; row<6; row++) {
    for (const side of [-1,1]) {
      const z=3.3-row*2.4+(rng()-.5)*1.15;
      const x=track(z)+side*(1.15+rng()*1.45);
      stand.push({seed:row===1 && side===-1 ? seed : Math.floor(rng()*1e6),
        position:groundPoint(x,z), turn:side===-1 ? rng()*.8 : Math.PI+rng()*.95,
        size:.8 + rng()*.39});
    }
  }
  if (mixed) {
    // The specimen controls the focal tree. Neighbors occupy different sites
    // and stages of growth even when the focal tree is old and reclining.
    for (const tree of stand) {
      if (tree.seed === seed) continue;
      const vigor = rng();
      tree.habit = vigor < .19 ? 'reclining' : vigor < .52 ? 'zigzag' : 'leaning';
      tree.age = .29 + .69*rng();
    }
  }
  return stand;
}

export const trailNear=1.1;

export function groveCamera(yaw,width,height,{walk,zoom=1,look=0} = {}) {
  const a=yaw*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  const focal=Math.min(width*.85,height*1.30)*zoom;
  // The original comparison camera orbits the stand. The walking camera
  // turns in place on the path and follows its changes in elevation.
  const z=walk===undefined ? 8.2*c : 8.2-walk;
  const x=walk===undefined ? 8.2*s : track(z)-track(8.2)*Math.exp(-walk);
  const y=walk===undefined ? 1.63 : 1.63+ground(x,z)-ground(0,8.2);
  const horizon=height*(.45+look);
  const project=([px,py,pz])=>{
    const dx=px-x, dz=pz-z;
    const distance=-(dx*s+dz*c), k=focal/Math.max(trailNear,distance);
    return [width*.5+(dx*c-dz*s)*k,horizon-(py-y)*k,8.2-distance];
  };
  return {x,y,z,c,s,horizon,focal,project,pixelsAt:p=>focal/Math.max(trailNear,8.2-project(p)[2])};
}

function polygon(ctx, pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0],pts[0][1]);
  for(let j=1;j<pts.length;j++) ctx.lineTo(pts[j][0],pts[j][1]);
  ctx.closePath(); ctx.fillStyle=fill;ctx.fill();
}

export function groveGround(ctx,width,height,seed,project,pixelsAt, stable=false) {
  const stream=random(seed+28503);
  const air=ctx.createLinearGradient(0,0,0,height);
  air.addColorStop(0,'#cdd3c4'); air.addColorStop(.48,'#b0b8a0');
  air.addColorStop(.52,'#827e64'); air.addColorStop(1,'#605747');
  ctx.fillStyle=air;ctx.fillRect(0,0,width,height);
  const soil=['#8b806b','#7c7460','#736954','#928673','#68634e'];
  const cover=['#78805b','#707454','#5e664c','#7f805c','#697052'];
  const stones=['#747167','#777971','#63635b','#858478'];
  const pts=[];
  for(let i=0;i<4800;i++){
    const rng=stable ? random((seed+28503) ^ Math.imul(i+1,0x359bf137)) : stream;
    const x=rng()*20-10,z=rng()*25-15;
    const p=groundPoint(x,z), centre=project(p);
    if(centre[2]>7 || centre[0]<-80 || centre[0]>width+80 || centre[1]<height*.40 || centre[1]>height+60) continue;
    const isPath=Math.abs(x-track(z))<.75+.15*Math.sin(z);
    const size=(.025+.28*rng()**2)*(isPath?.55:1);
    const rock=!isPath && rng()<.065;
    const radius=rock?size*2.2:size;
    const ring=[];
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7, r=radius*(.72+rng()*.34);
      ring.push(project(groundPoint(x+Math.cos(a)*r,z+Math.sin(a)*r*.83)));
    }
    const palette=rock?stones:isPath?soil:cover;
    const colour=palette[Math.floor(rng()*palette.length)];
    const top=project([x-radius*.11,p[1]+radius*.61,z-radius*.12]);
    pts.push({z:centre[2],draw(){
      polygon(ctx,ring,colour);
      if(rock) {
        polygon(ctx,[ring[0],ring[1],ring[2],ring[3],top], '#57594f');
        polygon(ctx,[ring[4],ring[5],ring[6],top], rngColour(colour));
      } else if (!isPath && radius*pixelsAt(p)>4) {
        ctx.fillStyle='#8b8964';
        ctx.fillRect(centre[0],centre[1],Math.max(.6,radius*pixelsAt(p)*.17),.8);
      }
    }});
  }
  pts.sort((a,b)=>a.z-b.z);
  for(const patch of pts) patch.draw();
}
function rngColour(colour) { return colour==='#63635b' ? '#777966' : '#858672'; }

// Woodland margin. The crown line is uneven because near and far individuals
// differ in age, height and rooting level. The open strip is tussock ground.
export function edgeStand(seed) {
  const rng = random(seed+153);
  const trees=[];
  for(let row=0;row<2;row++) {
    for(let i=0;i<8;i++) {
      const x=(i-3.5)*2.0+(rng()-.5)*1.5;
      const z=-row*2.4-.45*Math.cos(x*.6)+rng()*1.2;
      trees.push({seed:Math.floor(rng()*1e6), position:[x,.15+.09*x+.15*Math.sin(x*.7)-.10*z,z],
        size:(row===1?1.0:.76)+rng()*.3, turn:rng()*Math.PI*2,
        habit:rng()<.28?'zigzag':'leaning', age:.45+.53*rng()});
    }
  }
  return trees;
}

export function edgeGround(ctx,w,h,seed) {
  const rng=random(seed+366);
  const air=ctx.createLinearGradient(0,0,0,h*.58);
  air.addColorStop(0,'#c6d6df'); air.addColorStop(1,'#eff0e5');
  ctx.fillStyle=air;ctx.fillRect(0,0,w,h);
  function hill(x) {return h*(.38-.12*x+.036*Math.cos(x*9)+.018*Math.sin(x*29));}
  ctx.fillStyle='#9b9279';ctx.beginPath();ctx.moveTo(0,h);
  for(let j=0;j<=160;j++){const x=j/160;ctx.lineTo(w*x,hill(x));}
  ctx.lineTo(w,h);ctx.fill();
  for(let i=0;i<15000;i++){
    const x=rng(), y=hill(x)+rng()*(h-hill(x));
    const near=(y/h)**2;
    ctx.strokeStyle=['#857c65','#b3a487','#716d5e','#bcab8b','#a1997a'][i%5];
    ctx.lineWidth=Math.max(.35,near*w*.0012);
    const length=w*(.001+.008*near)*rng();
    ctx.beginPath();ctx.moveTo(x*w,y);
    ctx.quadraticCurveTo(x*w-length*.17,y-length*.6,x*w+(rng()-.45)*length,y-length);ctx.stroke();
  }
}

// Unproject the camera onto the same ground that carries the trees. Coarse
// terrain and smaller moss/soil variations share world coordinates at every yaw.
export function surfaceNoise(seed) {
  function lattice(x,z) {
    let n = Math.imul(x,374761393) + Math.imul(z,668265263) + seed | 0;
    n = Math.imul(n ^ (n >>> 13),1274126177);
    return (n >>> 0)/4294967296;
  }
  return (x,z) => {
    const i=Math.floor(x), j=Math.floor(z);
    let u=x-i, v=z-j; u*=u*(3-2*u); v*=v*(3-2*v);
    const a=lattice(i,j), b=lattice(i+1,j), c=lattice(i,j+1), d=lattice(i+1,j+1);
    return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;
  };
}

export function woodlandFloor(ctx,w,h,seed,eye,stand,preview=false) {
  const res=Math.min(1,(preview?145:720)/w), tile=makeCanvas();
  tile.width=Math.ceil(w*res); tile.height=Math.ceil(h*res);
  const raster=tile.getContext('2d'), pixels=raster.createImageData(tile.width,tile.height);
  const noise=surfaceNoise(seed);
  const {c,s,focal,x:ox,y:oy,z:oz,horizon}=eye;
  for(let py=0;py<tile.height;py++) {
    const v=(py/res-horizon)/focal;
    for(let px=0;px<tile.width;px++) {
      const u=(px/res-w*.5)/focal, dx=u*c-s,dz=-u*s-c;
      const i=4*(py*tile.width+px);
      let t=1.3/Math.max(.001,v);
      for(let k=0;k<3 && t<40;k++) {
        t=(oy-ground(ox+t*dx,oz+t*dz))/Math.max(.001,v);
      }
      if(t<=0 || t>34) continue;
      const x=ox+t*dx,z=oz+t*dz, coarse=noise(x*.9,z*.9), small=noise(x*13,z*13);
      const path=Math.abs(x-track(z))<.71+coarse*.43;
      const grit=noise(x*85,z*85);
      const light=coarse*23+small*19+grit*14+noise(x*3,z*3)*13;
      let shade=0;
      for(const {position:p} of stand) {
        const rx=x-p[0],rz=z-p[2];
        const ds=rx*rx+rz*rz;
        if(ds<5) shade+=24*Math.exp(-ds*1.1)+26*Math.exp(-ds*18);
      }
      const colour=path ? [83,76,64] : [59,65,43];
      const l=light-shade;
      pixels.data[i]=colour[0]+l;pixels.data[i+1]=colour[1]+l;pixels.data[i+2]=colour[2]+l*.76;
      pixels.data[i+3]=255*Math.min(1,(34-t)/8);
    }
  }
  raster.putImageData(pixels,0,0);ctx.drawImage(tile,0,0,w,h);
}

export function groundContact(ctx, project, scale, tree, seed, view) {
  const rng=random(seed+6580);
  for (const axis of tree.axes) {
    if(axis.parent>=0) continue;
    const foot=axis.points[0],radius=foot[3];
    const [x,y]=project(foot);
    ctx.save();ctx.translate(x,y);ctx.scale(Math.max(1,radius*scale*4.1),Math.max(1,radius*scale*.84));
    // Construct the gradient in ellipse coordinates so it follows the foot.
    const shade=ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'rgba(44,39,29,.48)');shade.addColorStop(.34,'rgba(58,53,35,.27)');shade.addColorStop(1,'rgba(61,58,39,0)');
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);ctx.restore();
    if(view==='edge' || view==='woodland') {
      for(let i=0;i<22;i++){
        const a=rng()*Math.PI*2,r=radius*(.65+rng()*2);
        const pt=project([foot[0]+Math.cos(a)*r,foot[1],foot[2]+Math.sin(a)*r]);
        ctx.fillStyle=i%2?'#656348':'#726d51';
        ctx.beginPath();ctx.ellipse(pt[0],pt[1],.5+rng()*scale*.034,.6+rng()*scale*.009,0,0,Math.PI*2);ctx.fill();
      }
    }
  }
}

// Low understory fills the ground between trunks, then opens onto grass. Draw
// at its true depth so foreground branches remain in front of the bank.
export function edgeUndergrowth(project, scale, seed) {
  const rng=random(seed+5904), marks=[];
  for (let j=0;j<2500;j++) {
    const x=rng()*23-11.5,z=rng()*3.6-2.8;
    const y=.16+.09*x+.15*Math.sin(x*.7)-.10*z;
    const dist=Math.abs(x)/12;
    const rise=(1-dist)*(.18+.9*rng())+.08;
    const [px,py,depth]=project([x,y+rise*.35,z]);
    const radius=(.08+.29*rng())*scale;
    const brightness=Math.floor(38+18*rng()+9*dist+10*Math.max(0,z));
    const fill='rgb('+brightness+' '+(brightness+7)+' '+(brightness-5)+')';
    const profile=Array.from({length:12},(_,i)=>{
      const angle=i*Math.PI/6, r=radius*(.73+rng()*.28);
      return [px+Math.cos(angle)*r,py+Math.sin(angle)*r*.81];
    });
    marks.push({depth,draw(ctx){polygon(ctx,profile,fill);}});
  }
  return marks;
}

export function edgeMeadow(ctx,w,h,seed) {
  const rng=random(seed+400), noise=surfaceNoise(seed+128);
  const floor=y=>.72-.085*y;
  for(let i=0;i<5500;i++){
    const x=rng(), y=.61+.43*Math.sqrt(rng());
    if(y<floor(x)+.018*Math.sin(x*14)) continue;
    const depth=(y-.58)*2.4, growth=noise(x*16,y*16);
    const tall=(.0007+.009*depth**2)*w*(.45+growth*1.2);
    const baseX=x*w,baseY=y*h;
    ctx.strokeStyle=growth>.59?'#ad9c70':growth>.35?'#8a815a':'#6c7051';
    ctx.lineWidth=Math.max(.65,tall*.18);
    ctx.beginPath();
    for(let j=0;j<5;j++){
      const sx=(rng()-.5)*tall*2,sy=tall*(.4+.8*rng());
      ctx.moveTo(baseX,baseY);ctx.quadraticCurveTo(baseX+sx*.35,baseY-sy*.87,baseX+sx,baseY-sy);
    }
    ctx.stroke();
  }
}

export function forestLitter(ctx,w,h,seed,project,pixelsAt) {
  const rng=random(seed+633),items=[];
  for(let i=0;i<3700;i++) {
    const x=rng()*14-7,z=rng()*19-10, p=groundPoint(x,z), [u,v,d]=project(p);
    if (d>6.6 || u<0 || u>w || v<h*.44 || v>h+22) continue;
    const local=pixelsAt(p), path=Math.abs(x-track(z))<.85;
    const radius=local*(.012+rng()**5*(path?.045:.17));
    const hue=rng(),shade=path ? (hue>.5?'#94856e':'#655d50') : (hue>.55?'#80825a':'#66694b');
    const green=i%7===0 && !path;
    items.push({d,draw(){
      ctx.beginPath();
      ctx.ellipse(u,v,radius,Math.max(.45,radius*(green?.48:.29)),.13,0,Math.PI*2);
      ctx.fillStyle=shade;ctx.fill();
      if(green && radius>2) {
        ctx.beginPath();ctx.ellipse(u-radius*.15,v-radius*.18,radius*.80,radius*.28,.04,Math.PI,2*Math.PI);
        ctx.fillStyle='#979769';ctx.fill();
      }
    }});
  }
  items.sort((a,b)=>a.d-b.d);
  for(const item of items)item.draw();
}

// The low arch can touch the ground again far from its root. Locate actual
// contacts and shade the footprint until the axis rises clear of its radius.
export function beamContacts(ctx, project, scale, tree) {
  for (const axis of tree.axes) {
    if (!axis.bare || axis.points.length < 10) continue;
    const pts=axis.points.slice(Math.floor(axis.points.length*.42));
    const close=pts.filter(p=>p[1] < p[3]*1.65+.04 && p[3]>.045);
    if (!close.length) continue;
    const stride=Math.max(1,Math.round(close.length/5));
    for (let i=0;i<close.length;i+=stride) {
      const p=close[i], r=p[3]*scale, [x,y]=project([p[0],0,p[2]]);
      ctx.save();ctx.translate(x,y);ctx.scale(Math.max(1,r*2.2),Math.max(1,r*.45));
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'rgba(55,46,35,.20)');g.addColorStop(1,'rgba(65,52,39,0)');
      ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
  }
}

export function mossyBanks(ctx,w,h,seed,project,pixelsAt, stable=false) {
  const stream=random(seed+1883), stones=[];
  for(let i=0;i<360;i++){
    const rng=stable ? random((seed+1883) ^ Math.imul(i+1,0x359bf137)) : stream;
    const x=rng()*16-8,z=rng()*20-11,p=groundPoint(x,z), size=.09+.4*rng()**3;
    if (Math.abs(x-track(z))<.88) continue;
    const [u,v,d]=project(p),r=size*pixelsAt(p);
    if(d>6.4 || u<-r || u>w+r || v<h*.43 || v>h+r || r<2) continue;
    const rise=r*(.32+.45*rng()), lip=.15+.38*rng();
    const shell=[];
    for(let j=0;j<12;j++) {
      const a=j*Math.PI/6, m=.75+.25*rng();
      shell.push([u+Math.cos(a)*r*m,v+Math.sin(a)*rise*m-rise*.55]);
    }
    const points=[];
    for(let k=0;k<Math.min(160,8+r*2.4);k++) {
      const dx=(rng()-.5)*1.85,dy=rng();
      if(dx*dx+dy*dy<.99) points.push([u+dx*r,v-rise*(.5+dy*.8),.3+rng()*Math.max(.6,r*.035),rng()]);
    }
    const tone=Math.round(69+rng()*25);
    stones.push({d,draw(){
      ctx.save();ctx.beginPath();ctx.moveTo(...shell[0]);for(const pt of shell.slice(1))ctx.lineTo(...pt);ctx.closePath();
      const gradient=ctx.createLinearGradient(u,v-rise*1.4,u+r*.27,v+rise*.45);
      gradient.addColorStop(0,'rgb('+(tone+39)+' '+(tone+44)+' '+(tone+10)+')');
      gradient.addColorStop(lip,'rgb('+(tone+22)+' '+(tone+27)+' '+(tone+1)+')');
      gradient.addColorStop(1,'rgb('+tone+' '+(tone+1)+' '+(tone-11)+')');
      ctx.fillStyle=gradient;ctx.fill();ctx.clip();
      for (const [a,b,sz,t] of points) {
        ctx.fillStyle=t>.6?'rgba(193,188,126,.68)':'rgba(58,62,40,.52)';
        ctx.fillRect(a,b,sz*1.5,sz);
      }
      ctx.restore();
    }});
  }
  stones.sort((a,b)=>a.d-b.d);
  for (const stone of stones)stone.draw();
}

export function edgeSprigs(marks, project,scale,seed) {
  const rng=random(seed+843);
  for(let i=0;i<1550;i++) {
    const x=rng()*22-11,z=rng()*4-2.8;
    const base=.05+.09*x+.15*Math.sin(x*.7)-.1*z;
    const y=base+.55*rng(), [px,py,depth]=project([x,y,z]);
    const l=scale*(.09+rng()*.23), tilt=(rng()-.5)*l, tone=39+Math.floor(rng()*34);
    const colour='rgb('+tone+' '+(tone+8)+' '+(tone-2)+')';
    marks.push({depth,draw(ctx){
      ctx.strokeStyle=colour;ctx.lineWidth=Math.max(.5,l*.085);ctx.beginPath();ctx.moveTo(px,py);
      ctx.quadraticCurveTo(px+tilt*.7,py-l*.56,px+tilt,py-l);
      for(let j=1;j<=5;j++){
        const t=j/6,xx=px+t*tilt,yy=py-l*t,side=j%2?1:-1;
        ctx.moveTo(xx,yy);ctx.lineTo(xx+side*l*(.5-.38*t),yy-l*.3);
      }
      ctx.stroke();
    }});
  }
}

// Root every spray at a shared world-space point. Interior fronds shelter on
// the banks, while grass clumps straddle the uneven lip of the woodland edge.
export function groundPlants(marks, project, pixelsAt, seed, edge, width, height, stable=false) {
  const stream=random(seed+3827), noise=surfaceNoise(seed);
  const count=edge ? 2700 : 1650;
  for (let i=0;i<count;i++) {
    const rng=stable ? random((seed+3827) ^ Math.imul(i+1,0x359bf137)) : stream;
    const x=(rng()-.5)*(edge?24:18), z=edge ? rng()*10-2 : rng()*17-9;
    const patch=noise(x*1.3,z*.9);
    if (patch<.29 || (!edge && Math.abs(x-track(z))<.61+patch*.63)) continue;
    const foot=edge ? [x,.16+.09*x+.15*Math.sin(x*.7)-.10*z,z] : groundPoint(x,z);
    const [u,v,depth]=project(foot), scale=pixelsAt(foot);
    const length=scale*(edge ? .07+.29*rng()**2 : .035+.30*rng()**2)*(.57+.85*patch);
    if (length<.8 || u<-length || u>width+length || v<height*.38 || v>height+length || (!edge && depth>7)) continue;
    const spraySeed=Math.floor(rng()*0x7fffffff), tint=rng(), fern=!edge && tint>.64 && length>3;
    const shaded=edge && z<2+Math.sin(x*.64)*.7;
    const rgb = edge ? (shaded?[54,66,48]:[134,124,76]) : (fern?[76,90,46]:[71,78,51]);
    marks.push({depth,draw(ctx){
      const sprout=random(spraySeed), n=fern?5:8;
      for(let j=0;j<n;j++) {
        const az=(j+sprout()*.75)*Math.PI*2/n;
        const dx=Math.cos(az)*length*(.43+sprout()*.72);
        const lift=length*(.35+.82*sprout()), tipY=v-lift*(.38+.5*sprout());
        const light=Math.round((sprout()-.40)*44);
        ctx.strokeStyle='rgb('+(rgb[0]+light)+' '+(rgb[1]+light)+' '+(rgb[2]+light)+')';
        ctx.lineWidth=Math.max(.45,Math.min(1.4,length*.045));
        ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo(u+dx*.38,v-lift,u+dx,tipY);
        if(fern) {
          for(let k=1;k<8;k++) {
            const t=k/8, s=1-t;
            const px=u+dx*(.76*s*t+t*t), py=s*s*v+2*s*t*(v-lift)+t*t*tipY;
            const span=length*.16*Math.sin(t*Math.PI);
            ctx.moveTo(px-span,py-span*.72);ctx.lineTo(px,py);ctx.lineTo(px+span,py-span*.65);
          }
        }
        ctx.stroke();
      }
    }});
  }
}
