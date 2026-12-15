import * as T from '../../vendor/three/three.module.js';
import { count,nx,nz,X,Z,dx,clamp,sample,smooth } from './bed.mjs';
import { geometry,lattice } from './land.mjs';
import { random } from '../../scripts/seeded-random.mjs';

// The screen buffer contains the dry terrain and its depth. Sharing that
// depth with moving objects lets a stone hide a floating leaf or a splash.
export function backdrop(uniforms) {
  const material=new T.ShaderMaterial({uniforms,depthWrite:true,depthFunc:T.AlwaysDepth,
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`uniform sampler2D bank,bankDepth;varying vec2 st;
      void main(){gl_FragDepth=texture2D(bankDepth,st).r;gl_FragColor=texture2D(bank,st);}`});
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  mesh.frustumCulled=false;mesh.renderOrder=-10;
  return mesh;
}

const vertexShader=`
  uniform float time;
  attribute vec4 drift;
  varying vec4 vFlow;
  varying vec3 p,n;
  void main(){
    vFlow=drift;
    p=position;
    n=normal;
    float speed=length(drift.xy);
    float a=min(.035,drift.z*.13)*(.18+.4*speed+drift.w);
    p.y+=a*(sin(dot(p.xz,vec2(8.3,13.2))-time*(1.+speed*3.))*.43
           +sin(dot(p.xz,vec2(17.2,-6.8))+time*4.6)*.24);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;

const fragmentShader=`
  uniform sampler2D grainMap,bank,bankDepth;
  uniform float time,rain,weather;
  uniform vec2 pixels,clipRange;
  uniform mat4 projectionMatrix;
  varying vec4 vFlow;
  varying vec3 p,n;
  float linearDepth(float z){return clipRange.x*clipRange.y/(clipRange.y-z*(clipRange.y-clipRange.x));}
  vec4 grain(vec2 t){return texture2D(grainMap,t/256.);}
  // Two overlapping advections reset out of phase, so the noise travels
  // around the rock without indefinitely stretching each streak.
  vec4 carry(vec2 point,vec2 speed,float scale,float clock){
    float a=fract(clock),b=fract(clock+.5);
    vec4 r=grain((point-(a-.5)*speed)*scale);
    vec4 s=grain((point-(b-.5)*speed)*scale+74.1);
    return mix(r,s,abs(a*2.-1.));
  }
  vec3 bounce(vec3 dir) {
    float hills=.146+.066*sin(dir.x*9.+dir.z*12.)+.04*sin(dir.x*23.-dir.z*7.);
    vec3 sky=mix(vec3(.69,.819,.90),vec3(.98,.953,.87),.52+.45*sin(dir.x*9.+dir.z*7.));
    vec3 c=mix(vec3(.223,.292,.238),sky,smoothstep(hills-.115,hills+.144,dir.y));
    c=mix(c,vec3(.49,.565,.61),weather*.42);
    // Test a short reflected ray against the actual bank. Outside the
    // screen or beyond the visible bank, use the distant ridge and sky.
    vec3 ray=mat3(viewMatrix)*dir;
    vec3 origin=(viewMatrix*vec4(p,1.)).xyz;
    float d=.068;
    for(int i=0;i<9;i++){
      vec3 q=origin+ray*d;
      vec4 projected=projectionMatrix*vec4(q,1.);
      vec2 uv=.5+.5*projected.xy/projected.w;
      if(any(lessThan(uv,vec2(.002)))||any(greaterThan(uv,vec2(.998))))break;
      float dz=-q.z-linearDepth(texture2D(bankDepth,uv).r);
      if(dz>0.&&dz<.15+d*.52){
        vec3 stone=texture2D(bank,uv).rgb;
        c=mix(c,stone,.71*(1.-smoothstep(.05,.15+d*.52,dz)));break;
      }
      d*=1.71;
    }
    return c;
  }
  void main(){
    float depth=vFlow.z;
    if(depth<.0018)discard;
    vec2 st=gl_FragCoord.xy/pixels;
    float dist=linearDepth(gl_FragCoord.z);
    vec3 V=normalize(cameraPosition-p);
    vec2 u=vFlow.xy;
    float speed=length(u);
    float rapids=clamp(vFlow.w,0.,1.);
    vec2 w=p.xz;
    float clock=time*.97;
    vec4 longWave=carry(w,u*.61,3.4,clock);
    vec2 warp=(longWave.xy-.5)*.095;
    vec4 wave=carry(w+warp,u*.53,11.3,clock*1.21);
    vec4 chop=carry(w+warp*.6,u*.29,30.,clock*1.74);
    vec4 fizz=carry(w+warp,u*.17,68.,clock*2.9);
    vec2 slope=(longWave.yw-.5)*.32+(wave.xy-.5)*.47+(chop.zw-.5)*.34+(fizz.xy-.5)*.15;
    slope*=.36+min(1.25,speed*.52)+rapids*.56;
    slope.y+=.042*sin(w.y*38.+longWave.r*8.-time*6.);
    // Expanding rain rings are evaluated on the moving sheet itself.
    if(rain>.01){
      vec2 tile=floor(w*4.);
      vec4 drop=grain(tile+.5);
      vec2 dp=fract(w*4.)-.5-(drop.xy-.5)*.19;
      float f=fract(time*1.83+drop.b), dr=length(dp)-f*.4;
      slope+=normalize(dp+.00001)*cos(dr*63.)*exp(-dr*dr*620.)*(1.-f)*.43*step(drop.w,rain);
    }
    vec3 N=normalize(vec3(n.x*.74+slope.x,max(.52,n.y),n.z*.74+slope.y));
    vec3 reflected=reflect(-V,N);
    float cosEye=clamp(dot(V,N),0.,1.);
    float fres=.034+.87*pow(1.-cosEye,4.5);
    float path=max(0.,linearDepth(texture2D(bankDepth,st).r)-dist);
    vec2 offset=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy*(.021+min(path,.56)*.089);
    vec2 under=clamp(st+offset*min(1.,path*8.),.002,.998);
    float bottom=linearDepth(texture2D(bankDepth,under).r);
    if(bottom<dist)under=st;
    vec3 gravel=texture2D(bank,under).rgb;
    float caustic=pow(max(0.,1.-abs(longWave.g+wave.y*.36-.67)*4.1),5.);
    gravel*=.87+caustic*.47;
    float lengthInWater=min(depth/max(.22,V.y),path+.025);
    vec3 tr=exp(-lengthInWater*vec3(5.6,2.86,2.54));
    vec3 pool=mix(vec3(.043,.177,.168),gravel*vec3(.94,1.06,1.04),tr);
    vec3 light=bounce(reflected);
    vec3 c=mix(pool,light,clamp(fres+.073+.092*speed,0.,.95));
    float glint=pow(max(dot(reflected,normalize(vec3(-.38,.49,-.78))),0.),184.);
    c+=vec3(1.,.953,.833)*(.94-.55*weather)*glint;
    float wisps=.27*longWave.x+.4*wave.w+.23*chop.y+.1*fizz.g;
    float line=1.-smoothstep(.004,.052,path);
    float threads=grain(vec2(w.x*17.+1.73*longWave.r,w.y*4.-time*5.)).b;
    float foam=smoothstep(.68,1.01,wisps*.87+rapids*.51+line*.08+(threads-.55)*.34);
    float flecks=smoothstep(.80,.99,fizz.x*chop.z)*clamp(speed,0.,1.);
    foam=clamp(foam+rapids*.107+flecks+line*.37,0.,1.);
    vec3 froth=mix(vec3(.50,.637,.665),vec3(1.,1.,.97),.14+.48*fizz.y+.22*chop.x+.22*threads);
    c=mix(c,froth,foam);
    c=mix(c,vec3(.64,.712,.74),.18*smoothstep(4.,21.,dist));
    gl_FragColor=vec4(c,1.);
  }`;

export function waterMesh(field,uniforms) {
  const pos=new Float32Array(count*3);
  for(let i=0;i<count;i++){pos[3*i]=X(i);pos[3*i+2]=Z(i);}
  const g=geometry(pos,lattice(nx,nz),{drift:[new Float32Array(count*4),4]});
  const water=new T.Mesh(g,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}));
  water.frustumCulled=false;
  const {ux,uz,y,depth}=field;
  const froth=new Float32Array(count);
  const emitters=[];
  function update() {
    const {position,drift}=g.attributes;
    emitters.length=0;
    // Seed foam from surface drop along flow and shear around obstructions.
    for(let i=0;i<count;i++){
      position.setY(i,y[i]);
      const x=X(i),z=Z(i);
      if(depth[i]<.004||i<nx||i>=count-nx){froth[i]=0;continue;}
      const v=Math.hypot(ux[i],uz[i]),k=.21/(v+.01);
      const drop=(y[i]-sample(y,x-k*ux[i],z-k*uz[i]))/-.21;
      const shear=Math.hypot(uz[i+1]-uz[i-1],ux[i+nx]-ux[i-nx]);
      froth[i]=clamp(smooth(.24,1.48,v)*(.08+.79*smooth(.02,.30,drop)+.37*smooth(.28,1.5,shear))+.3*smooth(1.18,2,v));
      if(froth[i]>.48) emitters.push(i);
    }
    for(let i=0;i<count;i++){
      const tail=sample(froth,X(i)-.26*ux[i],Z(i)-.26*uz[i]);
      drift.setXYZW(i,ux[i],uz[i],depth[i],Math.max(froth[i],.69*tail));
    }
    position.needsUpdate=drift.needsUpdate=true;
    g.computeVertexNormals();
  }
  return { water, update, emitters };
}

export function particles(field,emitters,uniforms){
  const rng=random(12923);
  const N=1650;
  const points=new Float32Array(N*3),seeds=Float32Array.from({length:N*4},rng);
  const g=geometry(points,null,{seed:[seeds,4]});
  const dust=new T.Points(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 seed;uniform float time;uniform vec2 pixels;varying float opacity;
      void main(){
        float f=fract(time*(1.55+seed.b)+seed.r);
        vec3 v=position;
        v.x+=(seed.g-.5)*(.147+.23*f);
        v.z+=f*(.132+seed.a*.237);
        v.y+=f*(1.-f)*(.09+seed.g*.49)-.066*f;
        gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
        gl_PointSize=clamp((.002+.013*seed.b)*pixels.y/gl_Position.w,1.,8.);
        opacity=.86*(1.-f*f);
      }`,fragmentShader:`varying float opacity;void main(){
        float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.91,.979,1.,opacity*(1.-smoothstep(.21,.5,d)));}`}));
  dust.frustumCulled=false;
  return {dust,update(){
    const n=Math.min(emitters.length*3,N);
    g.setDrawRange(0,n);
    for(let k=0;k<n;k++){
      const i=emitters[Math.floor(seeds[4*k+1]*emitters.length)];
      g.attributes.position.setXYZ(k,X(i),field.y[i]+.012,Z(i));
    }
    g.attributes.position.needsUpdate=true;
  }};
}
