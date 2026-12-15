import * as T from '../../vendor/three/three.module.js';
import { random } from '../../scripts/seeded-random.mjs';
import { ground, bedHeight, grade, center, width, smooth, rocks, crown, clamp } from './bed.mjs';

export function geometry(points,index,attributes={}) {
  const g = new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  if(index) g.setIndex(index);
  for(const [key,[data,k]] of Object.entries(attributes)) g.setAttribute(key,new T.Float32BufferAttribute(data,k));
  return g;
}
export function lattice(cols,rows) {
  const ids=[];
  for(let j=0;j<rows-1;j++) for(let i=0;i<cols-1;i++){
    const k=j*cols+i;
    ids.push(k,k+cols,k+1, k+1,k+cols,k+cols+1);
  }
  return ids;
}

// Repeatable cloud, mineral and current noise. Four independent channels.
export function noiseMap() {
  const n=256,rng=random(1827);
  const bytes=Uint8Array.from({length:n*n*4},()=>rng()*256);
  const map=new T.DataTexture(bytes,n,n);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

const landCode=`
  uniform sampler2D grainMap,stoneTile,turfTile,wetBand;
  uniform float weather;
  varying vec3 pt, pigment, norm;
  varying float kind;
  float n(vec2 p){return texture2D(grainMap,(p+.5)/256.).r;}
  float fb(vec2 p){return .55*n(p)+.27*n(p*2.19)+.13*n(p*4.37)+.05*n(p*9.3);}
  vec3 haze(vec3 c,float d){
    float a=smoothstep(7.,66.,d);
    return mix(c,vec3(.80,.846,.858)-weather*.13,clamp(a*.62+.20*smoothstep(4.,21.,d)+weather*.28*smoothstep(6.,53.,d),0.,.96));
  }
  void main(){
    vec3 normal=normalize(norm);
    vec2 p=pt.xz+pt.y*vec2(.13,.19);
    float d=distance(cameraPosition,pt);
    vec3 c=pigment;
    float mottling=fb(p*.37+1.);
    float light=.71+.39*smoothstep(.22,.59,mottling);
    if(kind<1.5) {
      // Sample across the near-vertical stone faces as well as the crowns.
      vec3 axis=pow(abs(normal),vec3(4.));
      axis/=max(.001,axis.x+axis.y+axis.z);
      float grit=dot(axis,vec3(texture2D(stoneTile,pt.zy*.88).r, texture2D(stoneTile,p*.91).r,texture2D(stoneTile,pt.xy*.92).r));
      float finer=dot(axis,vec3(texture2D(stoneTile,pt.zy*2.4).r,texture2D(stoneTile,p*2.22).r,texture2D(stoneTile,pt.xy*2.66).r));
      vec4 wet=texture2D(wetBand,clamp((pt.xz*8.+vec2(32.5,84.5))/vec2(65.,169.),0.,1.));
      float wetY=wet.r*6.-3.;
      float damp=(1.-smoothstep(wetY-.025,wetY+.07,pt.y-.06*grit))*(1.-smoothstep(3.24,4.,abs(pt.x)));
      float film=damp*wet.g;
      if(kind<.5) {
        float turf=texture2D(turfTile,p*.56+vec2(.13,.28)*fb(p*2.)).r;
        float k=smoothstep(.24,.55,c.r+grit*.07);
        vec3 fine=mix(vec3(.19,.20,.17),vec3(.52,.44,.32),fb(p*4.));
        vec3 sod=mix(vec3(.172,.259,.109),vec3(.71,.522,.244),mottling*.86+n(p*3.)*.2);
        c=mix(fine*(.54+grit*.84),sod*(.48+1.19*turf),k) * c.g;
      } else {
        float vein=abs(fract(dot(pt,vec3(1.55,3.77,.58))+.42*fb(p*6.))-.5);
        float fleck=fb(p*6.+mottling+pt.y*6.);
        c*=.43+.52*grit+.45*finer+.22*fleck;
        c*=.67+.33*smoothstep(.009,.056,vein);
        float moss=smoothstep(.58,.72, .70*fleck+.30*grit+.18*normal.y+mottling*.32-.28);
        c=mix(c,vec3(.414,.407,.194)*(.5+grit),moss*(1.-damp));
        c+=.21*smoothstep(.61,.72,grit*.36+fb(p*17.)*.64)*smoothstep(.25,.8,normal.y);
      }
      float sun=max(0.,dot(normal,normalize(vec3(-.48,.76,-.42))));
      c*=vec3(.57,.62,.695)+vec3(.74,.666,.515)*sun;
      c*=.78+.48*finer;
      c*=1.-.37*film;
      c+=vec3(.064,.071,.084)*film*pow(1.-max(0.,dot(normal,normalize(cameraPosition-pt))),3.);
    }
    c*=light;
    c=mix(c,c*vec3(.73,.817,.94)+.025,weather);
    gl_FragColor=vec4(haze(c,d),1.);
  }`;

function far(x,z) {
  const a=Math.abs(x);
  const k=smooth(10,24,a)+smooth(13,34,-z);
  const u=clamp(x,-9,9), v=Math.max(-12,z);
  let h=ground(u,v)+Math.max(a-9,0)*.11+Math.max(-z-12,0)*.03;
  h+=k*(.47*Math.cos(.39*x+.24*z) + .78*Math.sin(.128*x-.34*z) + .25*Math.sin(.56*x-.32*z));
  const ridge=smooth(23,54,-z);
  h+=ridge*(2.3+3.2*Math.sin(x*.121-.023*z)+2.6*Math.cos(.186*x+.159*z)+.8*Math.cos(x*.57-.34*z));
  h+=ridge*1.25*Math.abs(Math.sin(x-.35*z));
  return h + .92*smooth(10.4,11.2,-z)*(1-smooth(0,1.4,Math.abs(x-center(-10.4))));
}

export async function buildLand(uniforms) {
  const scene=new T.Scene();
  const loader=new T.TextureLoader();
  await Promise.all(['stoneTile','turfTile'].map(async key=>{
    const tile=await loader.loadAsync(new URL('../stream-reaches/photos/'+key+'.webp',import.meta.url).href);
    tile.wrapS=tile.wrapT=T.RepeatWrapping;
    uniforms[key]={value:tile};
  }));
  const land=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`attribute vec4 tone;
      varying vec3 pt, pigment, norm;
      varying float kind;
      void main(){pt=position;norm=normal;pigment=tone.rgb;kind=tone.a;
        gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,fragmentShader:landCode});
  const rng=random(4312);
  const mid=(p,a,b)=>a+p*(b-a);
  const sky=new T.Mesh(new T.SphereGeometry(132,32,16),new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 sky;
      void main(){sky=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D grainMap;uniform float weather;varying vec3 sky;
      void main(){
        vec3 v=normalize(sky);
        vec2 uv=v.xz/max(.11,v.y+.16)*.022;
        float clouds=texture2D(grainMap,uv).r*.62+texture2D(grainMap,uv*2.67).g*.26+texture2D(grainMap,uv*6.13).a*.12;
        vec3 c=mix(vec3(.94,.906,.78),vec3(.34,.57,.71),smoothstep(.0,.58,v.y));
        c=mix(c,vec3(.975,.944,.867),smoothstep(.30,.66,clouds)*.84);
        gl_FragColor=vec4(mix(c,vec3(.48,.54,.60)+clouds*.26,weather),1.);
      }`}));
  sky.renderOrder=-1;
  scene.add(sky);
  function batch(type) {
    const pos=[],tone=[],idx=[];
    function v(x,y,z,r,g,b) {pos.push(x,y,z);tone.push(r,g,b,type);}
    function grid(cols,rows,emit) {
      const start=pos.length/3;
      for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) emit(i/(cols-1),j/(rows-1));
      for(const k of lattice(cols,rows)) idx.push(start+k);
    }
    function finish() {
      const g=geometry(pos,idx,{tone:[tone,4]});
      g.computeVertexNormals();
      scene.add(new T.Mesh(g,land));
    }
    return {v,grid,finish};
  }
  const soil=batch(0);
  const extent=(t,s)=>s*t+Math.sign(t)*Math.max(0,Math.abs(t)-.70)**2*790;
  soil.grid(191,319,(u,v)=>{
    const x=extent(u*2-1,8.6),z=extent(v*2-1,16.7),y=far(x,z);
    let shade=.74+.44*rng();
    if(Math.abs(x)<4&&Math.abs(z)<10.8) {
      shade*=1-.51*smooth(-.07,.15,bedHeight(x+.062,z+.035)-y);
    }
    soil.v(x,y,z,Math.abs(x)>5||Math.abs(z)>11?.8:y-grade(z),shade,0);
  });
  soil.finish();
  const stone=batch(1);
  for(const rock of rocks){
    const tint=.29+.16*rng(), a=rock.a*1.35,b=rock.b*1.35;
    const n=rock.step?14:19;
    stone.grid(n,n,(u,v)=>{
      const l=a*(u*2-1),t=b*(v*2-1);
      const x=rock.x+l*rock.c-t*rock.s,z=rock.z+t*rock.c+l*rock.s;
      const y=crown(rock,x,z);
      const c=tint*(.7+.3*smooth(-.02,.4,y-grade(z)))*(.89+.19*rng());
      stone.v(x,y,z,c*1.04,c,c*.946);
    });
  }
  // Smaller gravel and bank fragments are visual detail below the flow grid.
  for(let i=0;i<1800;i++) {
    const z=rng()*22-11,x=center(z)+(rng()-.5)*7.2;
    const y=ground(x,z);
    if(bedHeight(x,z)>y+.015) continue;
    const large=Math.abs(x-center(z))>width(z)+.47 && i%4===0;
    const a=large?.19+rng()**2*.61:.021+.129*rng()**2;
    const b=a*(.58+rng()*.74),h=a*(.35+rng()*.52);
    const tint=mid(rng(),.194,.52), warm=rng()*.25;
    const j=rng()*Math.PI;
    stone.grid(large?9:5,large?9:5,(u,v)=>{
      const p=(u*2-1), q=(v*2-1);
      const r=Math.hypot(p,q);
      const dy=h*(.71+.22*p+.31*rng()-1.57*r**2.86);
      const c=tint*(dy<.04?.78:1);
      stone.v(x+p*a*Math.cos(j)-q*b*Math.sin(j),y+dy,z+q*b*Math.cos(j)+p*a*Math.sin(j),c*(1+warm),c,c*(1-warm));
    });
  }
  stone.finish();
  const blades=batch(2);
  // Several curved leaves share a dark root. No screen-facing cards.
  for(let i=0;i<3570;i++){
    const farBank=i>2380, z=farBank?-rng()*22-4:rng()*23-12;
    const x=(rng()<.5?-1:1)*(farBank?1.7+rng()*18:1+rng()**1.55*5.9);
    const y=far(x,z), k=y-grade(z);
    if((k<.32&&Math.abs(z)<11)||bedHeight(x,z)>y+.05) continue;
    const size=(.094+rng()**1.45*.54)*(farBank?1.6:1)*(.52+.48*smooth(.37,.68,k));
    const green=rng()*.13+(k<.49?.12:0);
    const tint=.64+.76*rng();
    const top=farBank?12:24;
    for(let j=0;j<top;j++){
      const angle=rng()*6.2832, c=Math.cos(angle),s=Math.sin(angle);
      const y0=y-.031, reach=size*(.19+rng()*.78), h=(.34+.87*rng())*size;
      const w=size*(farBank?.035:.014)*(.8+rng()*.66);
      const l=tint*(.73+.42*rng()), red=(.776-green*1.4)*l, g=(.593+green*.33)*l, b=.283*l;
      blades.grid(2,farBank?3:4,(u,v)=>{
        const spread=reach*(.12+v**1.67), lift=h*Math.sin(v*(1.54+.99*reach/size));
        const side=(2*u-1)*w*(1-v*v*.998);
        const a=.37+v*.82;
        blades.v(x+c*spread-side*s+.24*size*v*v,y0+lift,z+s*spread+side*c,a*red,a*g,a*(b+.04));
      });
    }
  }
  blades.finish();
  return scene;
}
