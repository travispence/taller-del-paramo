import * as T from '../../vendor/three/three.module.js';
import { clamp, ground, pathX, edge, rock, gustAt } from './land.mjs';

const { sin, cos, abs, PI } = Math;
const color = c => new T.Color(c);
const mix = (a,b,w) => color(a).lerp(color(b),clamp(w));

// Unidentified field bird. Articulated wings fold against the body at rest.
function fieldBird(scene) {
  const body=new T.Group();
  scene.add(body);
  function shape(parent, shade, position, size) {
    const mesh=new T.Mesh(new T.OctahedronGeometry(1,1),new T.MeshBasicMaterial({color:shade}));
    mesh.position.set(...position);
    mesh.scale.set(...size);
    parent.add(mesh);
    return mesh;
  }
  shape(body,0x31251f,[0,0,0],[.112,.12,.225]);
  shape(body,0xe6c085,[0,-.035,.055],[.10,.095,.18]);
  shape(body,0x202523,[0,.095,.157],[.093,.097,.10]);
  shape(body,0xe9b461,[0,.085,.262],[.032,.025,.08]);
  shape(body,0x28201f,[0,.018,-.235],[.068,.028,.182]);
  const wings=[-1,1].map(sign=>{
    const joint=new T.Group();
    body.add(joint);
    joint.position.set(sign*.066,.044,.012);
    shape(joint,0x352a22,[sign*.135,0,0],[.17,.034,.132]);
    const tip=shape(joint,0x1c1d1b,[sign*.37,0,-.063],[.23,.024,.095]);
    tip.rotation.y=sign*.34;
    shape(joint,0xb87742,[sign*.183,.027,-.02],[.12,.014,.065]);
    return joint;
  });
  return (state,reduced)=>{
    body.position.set(...state.position);
    body.rotation.y=state.heading;
    body.rotation.x=state.flying?0:-.31;
    wings.forEach((wing,i)=>{
      const side=i?1:-1;
      wing.rotation.y=state.flying?0:side*1.41;
      wing.rotation.z=state.flying?side*(reduced ? .15 : .2+.79*sin(state.time*29)):0;
      wing.scale.x=state.flying?1:.54;
    });
  };
}

export function createScene(canvas) {
  const renderer = new T.WebGLRenderer({canvas,antialias:true,alpha:false});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(59,1,.05,420);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  scene.background = color('#e1e6dd');
  scene.fog = new T.FogExp2('#d6e1de',.0095);
  const sky = new T.Mesh(new T.SphereGeometry(340,48,24),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    vertexShader:`varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
      void main(){
        vec3 n=normalize(v);
        float t=smoothstep(.03,.66,n.y+.04*sin(13.*n.x+11.*n.y));
        vec3 c=mix(vec3(.89,.91,.83),vec3(.29,.47,.56),t);
        c+=vec3(.23,.18,.09)*pow(max(0.,dot(n,normalize(vec3(-.44,.32,-1.)))),18.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);
  let seed = 473;
  const rand = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const jitter = size => (rand()-.5)*size;
  let positions = [], colors = [];
  function tri(a,b,c,ink,ib=ink,ic=ink) {
    positions.push(...a,...b,...c);
    colors.push(ink.r,ink.g,ink.b,ib.r,ib.g,ib.b,ic.r,ic.g,ic.b);
  }
  function flush() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const mesh = new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
    scene.add(mesh);
    positions = []; colors = [];
    return mesh;
  }

  // Broken ridgelines form the basin. Steep walls flank a low saddle across the lake.
  for (let band=0; band<3; band++) {
    let prev, first;
    for (let i=0; i<=280; i++) {
      const a = i*2*PI/280;
      const row = [];
      const r = 56 + band*43 + 8*sin(5*a+band) + 5*cos(3*a+band);
      const ridge = .11 + .37*abs(sin(a+.18)) + .095*band + .08*sin(9*a+band)
        +.045*cos(17*a+band) + .014*sin(51*a) + jitter(.025);
      for (let j=0;j<=16;j++) {
        const k=j/16, radial = r*(1+.37*k)+jitter(2);
        const h = k * Math.max(4,ridge*r) + jitter(1.4) * Math.min(1,k*4);
        const mist = clamp((k-.58)*1.8);
        const ink = mix('#253d40','#767862',.38+.27*sin(14*a+4*k)+jitter(.38))
          .lerp(color('#c2cfcb'),mist*(.52+.25*cos(8*a+band)));
        const pt = i===280 ? first[j].pt : [radial*sin(a),h,-radial*cos(a)];
        row.push({pt,ink});
        if (prev && j) {
          const v=prev[j], u=prev[j-1], w=row[j-1];
          tri(u.pt,v.pt,pt, u.ink,v.ink,ink);
          tri(w.pt,u.pt,pt, w.ink,u.ink,ink);
          if (band===0) {
            const reflect = ([x,y,z])=>[x,-y,z];
            const water = c => c.clone().lerp(color('#669397'),.55);
            tri(reflect(u.pt),reflect(v.pt),reflect(pt),water(u.ink),water(v.ink),water(ink));
            tri(reflect(w.pt),reflect(u.pt),reflect(pt),water(w.ink),water(u.ink),water(ink));
          }
        }
      }
      if(i===0) first=row;
      prev=row;
    }
  }
  flush();

  // Continuous shore and a narrow worn track on the grassy slope.
  let prev;
  for (let i=-100;i<=100;i++) {
    const row=[];
    for (let j=-5; j<=175; j++) {
      const x=i*.4+jitter(.16), z=j*.4+jitter(.16), y=ground(x,z);
      const point=[x,y,z];
      const cover=.5+.25*cos(x*.85+z*.4)+.19*sin(z*1.36-x*.3)+jitter(.28);
      const ink=mix('#524933','#9e8a4c',cover).lerp(color('#4a5742'),clamp(abs(x)*.09-1));
      ink.lerp(color('#484c40'),clamp(1.04-y*3));
      const k=row.length;
      if(prev && k) {
        tri(prev[k-1].point,prev[k].point,point,prev[k-1].ink,prev[k].ink,ink);
        tri(row[k-1].point,prev[k-1].point,point,row[k-1].ink,prev[k-1].ink,ink);
      }
      row.push({point,ink});
    }
    prev=row;
  }
  let left,right;
  for(let i=0;i<320;i++){
    const z=i*.13, width=.54+jitter(.18);
    const at=x=>[x,ground(x,z)+.045,z];
    const a=at(pathX(z)-width), b=at(pathX(z)+width);
    if(i) {
      const ink=mix('#82654b','#b1986b',.5+jitter(.4));
      tri(left,right,b,ink);tri(left,a,b,ink);
    }
    left=a;right=b;
  }
  flush();

  const stone = new T.DodecahedronGeometry(1).getAttribute('position');
  function lump(x,y,z,w,h,d,base) {
    const angle=rand()*PI;
    for(let i=0;i<stone.count;i+=3) {
      const pt=k=>{
        const u=stone.getX(k), v=stone.getZ(k);
        return [x+w*(u*cos(angle)+v*sin(angle)),y+h*stone.getY(k),z+d*(v*cos(angle)-u*sin(angle))];
      };
      const a=pt(i), b=pt(i+1), c=pt(i+2);
      const lit = .78 + .48*((a[1]+b[1]+c[1])/3-y)/h - .26*(a[0]-x)/w + jitter(.14);
      tri(a,b,c,base.clone().multiplyScalar(lit));
    }
  }
  lump(rock.x,ground(rock.x,rock.z)+.8,rock.z,2.45,3,2.55,color('#585a53'));
  for (const [x,z,s] of [[-5,16,1.25],[-4.3,17,.62],[-5.7,15.7,.86],[7.6,13.7,1.2],[4.5,13.5,.84],[5,10,1.4]]) {
    lump(x,ground(x,z),z,s,s*.88,s*1.1,color('#626358'));
  }
  for(let i=0;i<620;i++){
    const x=jitter(54), z=i<160?edge(x)+jitter(2):rand()*41;
    const s=(.1+rand()**3)*(abs(x)>14?3:.56);
    if(abs(x-pathX(z))<s+1 || (abs(x)<13 && z>2 && s>.52)) continue;
    lump(x,ground(x,z),z,s,s*.86,s*1.14,mix('#424b43','#777467',rand()));
  }
  for(let i=0;i<450;i++){
    const z=rand()*34,x=pathX(z)+jitter(1),s=.015+rand()*.06;
    lump(x,ground(x,z)+.045,z,s,.42*s,.75*s,color('#756348'));
  }
  // Woody margin at the eastern foot of the valley.
  for (let i=0;i<110;i++) {
    const x=(rand()<.8?1:-1)*(13.8+rand()*7), z=2+rand()*35;
    const y=ground(x,z), size=.7+rand()*2.7;
    lump(x,y+.35*size,z,.22*size,.88*size,.2*size,color('#4c3930'));
    for(let k=0;k<10;k++)
      lump(x+jitter(size*1.45),y+size*(1+jitter(.55)),z+jitter(size),.58*size,.52*size,.55*size,
        mix('#243c38','#536344',rand()));
  }
  flush();

  // Tapered tussocks, warm seed heads, scattered violet flowers.
  for(let i=0;i<17000;i++){
    const x=jitter(37), z=rand()*36, t=abs(x-pathX(z));
    if(z-edge(x)<.65 || t<.5+rand()*.32) continue;
    const y=ground(x,z)-.055;
    const bright=.49+.23*sin(x*1.3+z*.72)+jitter(.56);
    const base=mix('#383b23','#69542c',bright), tip=mix('#7c8443','#f2c674',bright);
    const size=(.22+rand()*.47)*clamp(t*.8,.55,1);
    for(let j=0;j<9;j++) {
      const a=rand()*2*PI, spread=rand()*.48, h=size*(1-spread+jitter(.32));
      const dx=spread*cos(a), dz=spread*sin(a);
      const top=[x+dx+.1*h,y+h,z+dz];
      const w=.014+rand()*.022;
      tri([x+dx*.34-w,y,z+dz*.32],[x+dx*.34+w,y,z+dz*.32+w],top,base,base,tip);
      if(j===0 && rand()<.28) {
        const warm=color(rand()<.88?'#f3dfad':'#afa1e6');
        tri(top,[top[0]+.055,top[1]+.16,top[2]],[top[0]+.01,top[1]+.11,top[2]],warm);
      }
    }
  }
  const grass=flush();
  const clock={value:0}, gust={value:0};
  const drawBird=fieldBird(scene);
  function animate(mesh,code){
    mesh.material.onBeforeCompile = shader=>{
      shader.uniforms.uTime=clock;
      shader.uniforms.uGust=gust;
      shader.vertexShader='uniform float uGust; uniform float uTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n'+code);
    };
    mesh.material.customProgramCacheKey=()=>code;
  }
  animate(grass,'transformed.x+=color.r*(.04+.14*uGust)*sin(position.x*1.5+position.z*.84+uTime*2.1);');
  const lake = new T.Mesh(new T.PlaneGeometry(190,106),new T.MeshBasicMaterial({
    color:'#79a5a8',transparent:true,opacity:.78,depthWrite:false}));
  lake.rotation.x=-PI/2;
  lake.position.z=-50;
  lake.renderOrder=1;
  scene.add(lake);
  for(let i=0; i<5500; i++){
    const x=jitter(86), z=-rand() * 52;
    const len=.05+rand()*.86;
    tri([x,.025,z],[x+len,.025,z],[x+len*.46,.025,z+.025+rand()*.095],
      mix('#6f9299','#d5e0da',rand()**2));
  }
  animate(flush(),'transformed.x+=.28*sin(position.z*2.+uTime);');
  let dirty=true;
  new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    dirty=true;
  }).observe(canvas);
  return (p,t,changed,animal) => {
    if(!dirty && !changed && reduced.matches) return;
    dirty=false;
    camera.position.set(p.x,ground(p.x,p.z)+1.58,p.z);
    camera.rotation.set(p.pitch,-p.yaw,0,'YXZ');
    sky.position.copy(camera.position);
    clock.value=reduced.matches?0:t;
    gust.value=reduced.matches?0:gustAt(animal.time);
    drawBird(animal,reduced.matches);
    renderer.render(scene,camera);
  };
}
