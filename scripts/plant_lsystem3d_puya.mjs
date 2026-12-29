// Puya clava-herculis. Keep the older phyllotaxis, leaf ages and all
// flower mouths. Two observation surfaces grow from the same productions
// that made the game bakes. See lab/naturalist/puya for comparisons.
import {shadePlant} from './plant_lsystem3d_light.mjs';
import {hex, local, mix, orient, patch, random} from './plant_lsystem3d.mjs';
import {growPuyaSurfaces, plantSettings} from './plant_lsystem3d_plants.mjs';

const tau = Math.PI * 2;
const lerp = (a,b,f) => a+(b-a)*f;
const clamp = n => Math.min(1,Math.max(0,n));
const plus = (p,d,t=1) => p.map((x,k)=>x+t*d[k]);
const interp = (p,q,t) => p.map((x,k)=>lerp(x,q[k],t));
const palette = {
  fresh:'#798457', leaf:'#53583d', dry:'#89704f', old:'#503522', sheath:'#9d855f',
  rim:'#9b9863', spine:'#261813', vein:'#b0b593', fibre:'#d3c5a5',
  wool:'#e9e9de', dark:'#514134', bract:'#675844', grey:'#aaa99f', damp:'#615c52',
  base:'#235d68', lip:'#68c3d3', petal:'#7bb4c8', pollen:'#f59f28', style:'#e7d569',
};
for(const [name,colour] of Object.entries(palette))palette[name]=hex(colour);
const c=palette;

// Distances along a folded leaf are measured down the midrib. Preserve the
// old eight intervals exactly, then interpolate between neighbouring points.
function keel(length,bend,n){
  const knots=[[0,0]];
  for(let i=0;i<n;i++){
    const a=bend*((i+.5)/n)**1.5;
    knots.push(plus(knots[i],[Math.cos(a),Math.sin(a)],length/n));
  }
  return (v,x,lift)=>{
    const i=Math.min(n-1,Math.floor(v*n)),a=bend*v**1.5;
    const [h,u]=interp(knots[i],knots[i+1],v*n-i);
    return [x,h-lift*Math.sin(a),u+lift*Math.cos(a)];
  };
}

function spine(mesh,frame,point,t,side,rng){
  const strength=(1-.62*t)*(.63+.68*rng());
  const edge=side>0?1:0, backwards=rng()>.12?-1:1;
  const start=point(edge,t-.0044).p,end=point(edge,t+.0044).p,base=interp(start,end,.55);
  const elbow=plus(base,[side*.0031,.0005*backwards,.00075],strength);
  const tip=plus(elbow,[side*.00093,.0038*backwards,.00051],strength);
  const put=(p,colour)=>mesh.vertex(local(frame,...p),colour);
  const a=put(start,c.old),b=put(end,c.old),d=put(elbow,c.spine),e=put(tip,c.spine);
  mesh.tri(a,b,d);
  mesh.tri(backwards>0?b:a,d,e);
}

function rosette(mesh,frame,{age,length,bend,dry},rng,surface){
  const axis=keel(length,bend,8);
  const tilt=(rng()-.5)*1.48,curve=length*(rng()-.5)*.224,phase=rng()*tau;
  const ground=dry?mix(c.old,c.dry,.43+.54*rng()):mix(c.leaf,c.fresh,.19+.73*age);
  function leaf(s,v){
    const y=2*s-1,half=.028*(1-v)**.9+.00029;
    const x=y*half*(1+.033*Math.sin(v*36+phase+y));
    const fold=half*(.57-.53*Math.abs(y))-.0027*v*v;
    const a=tilt*v*v+.068*Math.cos(phase+13*v);
    const lift=fold*Math.cos(a)+x*Math.sin(a);
    const w=curve*v*v+x*Math.cos(a)-fold*Math.sin(a);
    const p=axis(v,w,lift);
    const body=mix(dry?c.old:c.sheath,ground,clamp(.42+v*2.6));
    const vein=mix(body,y===0?c.vein:c.rim,y===0?.31:Math.abs(y)**3*.23);
    return {p,c:mix(vein,c.old,dry?.25*v:clamp(18*(v-.96)))};
  }
  surface(mesh,frame,4,16,1,leaf);
  for(const side of [-1,1])for(let i=0;i<18;i++)
    spine(mesh,frame,leaf,.061+(i+rng()*.64)*.049,side,rng);
}

// A leaf-like bract carries a brown raised rib. Its undersurface is a
// darker cradle. Clusters of long trichomes originate on that surface.
function mantle(mesh,frame,{t,tilt,size,density},rng,surface){
  const head=clamp((t+.25)*3.4);
  const rib=keel(size*(.78+.08*head),-1.09-.62*Math.cos(13*density+t*9),9);
  const sweep=(rng()-.5)*.44;
  const grey=mix(c.bract,c.wool,(.25+density*.52)*(.67+.33*head));
  // F(w) makes a stem of diameter w. The older turtle moved to a
  // bract with an *absolute* radial step, often outside the stem. Fold
  // the inner sheath into the core and carry it up behind the next rank.
  const radius=Math.hypot(frame.pos[0],frame.pos[2]);
  const spread=Math.min(1.4,size*.94/radius);
  surface(mesh,frame,4,3,2,(s,v)=>{
    const y=s*2-1;
    const arc=y*spread*(.77+.19*Math.sin(v*3.1)-.52*v*v);
    const barrel=radius*(.36+.68*clamp(v*2.6))+size*.156*Math.sin(3.14*v);
    const depth=radius-barrel*Math.cos(arc);
    const rise=size*(v*.92-.27-.23*y*y*v);
    const face=mix(c.dark,grey,.46+.54*Math.sin(Math.PI*v));
    return {p:[barrel*Math.sin(arc),rise,depth],c:mix(face,c.wool,.24*head+.19*v)};
  });
  function hood(u,v){
    const y=2*u-1;
    const width=size*(.012+.36*(1-v)**1.16*(1.18+1.14*Math.sin(v*3.14)));
    const x=y*width+sweep*v*v*size;
    const p=rib(v,x,width*(.38-.51*y*y));
    p[2]+=size*v*(.038*Math.sin(13.2*v+y*2+t*12)+.095*y);
    const fur=.11+.4*Math.abs(y)+.31*head+.13*density;
    const under=mix(c.dark,grey,clamp(v*3.7));
    return {p,c:mix(under,c.wool,fur*(.24+.76*v)-.59*clamp((v-.78)/.2))};
  }
  surface(mesh,tilt,head?6:4,head?9:6,12,hood);
  const count=2+Math.round(head*(4+11*density));
  for(let i=0;i<count;i++){
    const v=.21+.68*rng(),u=.1+.8*rng();
    const origin=local(tilt,...hood(u,v).p);
    const seed=(rng()-.5);
    const long=i<2;
    const length=size*(long?.63+.26*rng():.21+.37*rng());
    const width=(long?.0046:.0091)*(.71+.58*rng());
    const incline=(v-.64)*.72+rng()*.48;
    const lateral=seed*1.27;
    const curl=Math.cos(i*2.14+4.51*t+seed);
    const dip=.091+.102*Math.sin(seed*8+t);
    const body=mix(c.grey,c.wool,.29+.54*rng());
    const basis={...frame,pos:origin};
    surface(mesh,basis,1,head?6:4,4+Math.floor(rng()*8),(s,f)=>{
      const d=(s*2-1)*width*(.63+.46*Math.sin(f*3.1415)-.21*f);
      const side=length*(lateral*f+.183*Math.sin(4.61*f)*curl)+d;
      const rise=length*(incline*f-.83*f-.16*f*f)+d*curl;
      const reach=-length*(dip*Math.sin(Math.PI*f)+.294*f)+d*f*curl*.69;
      return {p:[side,rise,reach],c:mix(mix(c.damp,body,clamp(.33+1.84*f)),c.wool,.66*f)};
    });
  }
  // A wide, short felt follows the lip. Only a few lustrous hairs extend
  // beyond the point. Each basis is in the stem's local radial frame.
  const bundles=Math.round(head*(4+density*3));
  for(let j=0;j<bundles;j++){
    const side=j%2?1:-1;
    const u=.5+side*(.25+.19*rng()),v=.35+.49*rng();
    const pos=local(tilt,...hood(u,v).p);
    const span=size*(.083+.112*rng()),length=(.28+.396*rng())*size;
    const drift=side*(.062+.29*rng());
    const curl=.113+.266*rng(),twist=(rng()-.5)*1.78;
    const ochre=mix(c.grey,c.wool,.52+.46*rng());
    surface(mesh,{...frame,pos},1,7,4+Math.floor(8*rng()),(s,f)=>{
      const d=(2*s-1)*span*(.55+.57*Math.sin(Math.PI*f));
      const a=twist*f*1.23;
      const x=d*Math.cos(a)+length*drift*(f+.63*Math.sin(3.41*f));
      const h=-length*(f*.82+f*f*.21)+d*twist;
      const r=length*(.09*Math.sin(Math.PI*f)+curl*f)-d*Math.sin(a);
      return {p:[x,h,-r],c:mix(c.grey,ochre,.4+.6*f)};
    });
  }
}

function flower(mesh,frame,{stage,lip,insertion},rng,surface){
  // Receptacle and calyx span the old turtle advance from the bract
  // attachment point to the corolla. The nectar landmark does not move.
  surface(mesh,frame,7,3,2,(u,v)=>{
    const h=-insertion*(1-v)+.003*v;
    const a=tau*u,r=.0036+.0025*v+.00038*Math.sin(3*a+.37*v);
    return {p:[r*Math.cos(a),h,r*Math.sin(a)],c:mix(c.bract,c.grey,.16+.68*v)};
  });
  const bud=stage>.85,spent=stage<.2;
  for(let j=0;j<3;j++){
    const sepal=orient(frame,[['/',120*j+61]]);
    surface(mesh,sepal,3,4,2,(s,v)=>{
      const y=2*s-1,a=y*(1.13-.81*v**3);
      const r=.0066-.00195*(1-v)**2+.00063*(1-y*y);
      const p=[r*Math.sin(a),-.01+.018*v+.0034*(1-y*y)*v,r*Math.cos(a)];
      return {p,c:mix(c.damp,c.grey,.39+.55*v)};
    });
  }
  if(!lip){
    const young=mix(c.petal,c.grey,.31);
    surface(mesh,frame,7,5,3,(u,v)=>{
      const a=tau*u,r=.00027+.0053*Math.sin(Math.PI*v)**.64;
      return {p:[Math.cos(a)*r,v*(spent?.013:.018),Math.sin(a)*r-(spent?.006:.002)*v*v],
        c:mix(c.bract,young,bud?v:.28)};
    });
    return;
  }
  // Three separate blue-green petals wrap the tube. Their lips flare
  // around a real opening at the original metaltail target.
  for(let k=0;k<3;k++){
    const twist=rng()-.5;
    const petal=orient(frame,[['/',120*k]]);
    const hue=mix(c.petal,c.lip,rng());
    surface(mesh,petal,6,7,3,(s,v)=>{
      const d=2*s-1,flare=clamp((v-.61)/.39);
      const theta=d*(1.28-.237*flare)+twist*.26*v+.19*v;
      const r=.0037+.0025*v+.004*flare*flare+.00036*d*flare;
      const tip=.00491*(1-.827*d**4)+.00069*twist;
      const high=.02*v+tip*flare;
      const col=mix(c.base,hue,v**.76);
      return {p:[Math.sin(theta)*r,high,Math.cos(theta)*r],
        c:mix(col,c.wool,.17*Math.abs(d)**3+.095*flare)};
    });
  }
  for(let k=0;k<6;k++){
    const stamen=orient(frame,[['/',60*k+28]]);
    const length=.021+(.5-rng())*.0023;
    const tilt=(.5-rng())*.00097;
    surface(mesh,stamen,5,6,0,(u,v)=>{
      const a=tau*u,h=[.003,.013,length-.0034,length-.00315,length-.0028,length-.0003,length][Math.round(v*6)];
      const r=[.00029,.00021,.00019,.00049,.00071,.00063,.00023][Math.round(v*6)];
      const ridge=.82+.26*Math.cos(a*2);
      return {p:[r*ridge*Math.cos(a)+tilt*v,h,.00365*h/length+r*Math.sin(a)+.00038*clamp(v-.63)],
        c:v<.4?c.style:mix(c.pollen,c.style,.28+.34*Math.cos(a*2))};
    });
  }
  surface(mesh,frame,9,1,0,(u,v)=>{
    const a=tau*u,r=.0001+.00471*v;
    return {p:[Math.sin(a)*r,.00011+.00405*v,Math.cos(a)*r],c:mix(c.dark,c.base,v)};
  });
  // Central style and three short stigma lobes stay behind the rim.
  surface(mesh,frame,9,4,0,(u,v)=>{
    const a=tau*u,lobe=.5+.5*Math.cos(3*a);
    const r=.00028+.00096*lobe*v**7;
    return {p:[r*Math.cos(a),.002+.016*v+.00091*lobe*v**6,r*Math.sin(a)],
      c:mix(c.style,c.wool,v*.44)};
  });
}

// The swelling corolla pushes surrounding fibres to the sides. Resolve
// every open mouth in plant space, independent of camera and visit order.
// Bend a whole lock in one direction, or it could split over the aperture.
function flowerSpace(mesh,strips,flowers){
  const vertices=mesh.pos;
  for(const [first,columns,rows,kind] of strips){
    if(kind===1||kind===3)continue;
    for(const {mouth:m,outward:n} of flowers){
      if(Math.abs(vertices[3*first+1]-m[1])>.16)continue;
      let nearest=.041,away;
      const hood=kind===2||kind===12;
      const bends=[];
      for(let j=0;j<rows;j++){
        const k=3*(first+j*columns),w=(columns-1)*3;
        const dx=.5*(vertices[k]+vertices[k+w])-m[0];
        const dy=.5*(vertices[k+1]+vertices[k+w+1])-m[1];
        const dz=.5*(vertices[k+2]+vertices[k+w+2])-m[2];
        const depth=dx*n[0]+dy*n[1]+dz*n[2];
        const f=clamp(1-Math.max(0,-depth-.018,depth-.044)/.023);
        const x=dx-n[0]*depth,y=dy-n[1]*depth,z=dz-n[2]*depth;
        const r=Math.hypot(x,y,z)||.00001;
        if(f>0&&r<nearest){
          away=[x/r,y/r,z/r];nearest=r;
        }
        const width=Math.hypot(vertices[k]-vertices[k+w],vertices[k+1]-vertices[k+w+1],vertices[k+2]-vertices[k+w+2])*.5;
        const goal=Math.min(.033,.015+.96*width+.19*Math.max(0,depth));
        const pressure=clamp((goal+.008-r)/(.008+goal));
        bends[j]=f*pressure*goal*clamp((hood?0:.6)+j*(hood?.45:.82));
      }
      if(!away||nearest>.037)continue;
      for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
        const k=3*(first+j*columns+i);
        const d=bends[j]*.61+.39*(bends[Math.max(j-1,0)]+bends[Math.min(j+1,rows-1)])*.5;
        for(let a=0;a<3;a++)vertices[k+a]+=away[a]*d;
      }
    }
  }
}

export function growOpticalPuya(options={},field=false){
  const {seed}=plantSettings('puya',options);
  const strips=[],studySpans=[];
  function surface(mesh,frame,nu,nv,kind,fn){
    if(kind)strips.push([mesh.pos.length/3,nu+1,nv+1,kind]);
    patch(mesh,frame,nu,nv,fn);
  }
  const grow=(fn,tag)=>(mesh,frame,args)=>{
    const serial=args.n??Math.round(args.age*10000);
    fn(mesh,frame,args,random(seed^Math.imul(1+serial,tag)),surface);
  };
  const bract=grow(mantle,0x770c9655),bloom=grow(flower,0x4e4942b3);
  const lengths=new Map();
  const observer={leaf:grow(rosette,0x9e3779b1),bract(mesh,frame,args){
    lengths.set(args.n,args.size);
    bract(mesh,frame,args);
  },flower(mesh,frame,args){
    const start=mesh.idx.length;
    bloom(mesh,frame,{...args,insertion:lengths.get(args.n)*(field?.59:.25)+.003});
    if(args.lip)studySpans.push([start,mesh.idx.length,'flower']);
  }};
  const plant=growPuyaSurfaces(options,field,observer);
  flowerSpace(plant.mesh,strips,plant.flowers);
  const opacity=new Float32Array(plant.mesh.pos.length/3).fill(1);
  for(const [k,w,h,t] of strips)if(t>=4)opacity.fill(t===12?.88:.63,k,k+w*h);
  shadePlant(plant.mesh,{spacing:.003,reach:.16,samples:24,strength:.64,opacity});
  return {...plant,strips,studySpans};
}
