import * as T from '../../vendor/three/three.module.js';
import { nx,nz,count,X,Z,clamp,bedHeight,sample } from './bed.mjs';
import { buildLand,noiseMap,geometry,lattice } from './land.mjs';
import { waterMesh,particles,backdrop } from './surface.mjs';
import { viewOfLeaf } from './tracer.mjs';
import { random } from '../../scripts/seeded-random.mjs';

const views={
  bank:[.29,.204,6.2,-.1,.56,-.45],
  close:[-.245,.153,3.73,-.05,.39,-1.87],
  above:[.004,1.557,15.55,0,.12,-.15]
};
function shower(uniforms) {
  const rng=random(82);
  const lines=[];
  for(let i=0;i<4200;i++){
    const x=(rng()-.5)*18,y=rng()*9,z=(rng()-.5)*21;
    lines.push(x,y,z,x,y,z);
  }
  const obj=new T.LineSegments(geometry(lines),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform float time;uniform float rain;varying float alpha;void main(){
      float k=mod(float(gl_VertexID),2.);
      float t=mod(position.y-time*7.,9.);
      vec3 v=vec3(position.x+.136*t,t-1.,position.z)+k*vec3(.029,.212,.021);
      alpha=rain*.52*(1.-k)*(1.-smoothstep(6.,16.,distance(cameraPosition,v)));
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
    fragmentShader:`varying float alpha;void main(){gl_FragColor=vec4(.865,.925,.975,alpha);}`}));
  obj.frustumCulled=false;
  return obj;
}
function floatLeaf(scene) {
  const shape=new T.Shape();
  shape.moveTo(0,-.096);shape.quadraticCurveTo(-.128,0,0,.125);shape.quadraticCurveTo(.128,0,0,-.096);
  const leaf=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xffb522,side:T.DoubleSide}));
  leaf.geometry.rotateX(-Math.PI/2);
  const ridge=new T.Line(geometry([0,.003,-.128,0,.003,.133]),new T.LineBasicMaterial({color:0x99400b}));
  leaf.add(ridge);
  const trail=new T.Mesh(geometry(new Float32Array(1152*6),lattice(2,1152)),
    new T.MeshBasicMaterial({color:0xffca31,side:T.DoubleSide}));
  const old=new T.Points(geometry(new Float32Array(1152*3)),
    new T.PointsMaterial({size:4,sizeAttenuation:false,color:0xfff8db}));
  trail.frustumCulled=old.frustumCulled=false;
  scene.add(leaf,trail,old);
  return {leaf,trail,old};
}
export async function river(canvas,gl,field){
  const renderer=new T.WebGLRenderer({canvas, context:gl, antialias:true});
  const camera=new T.PerspectiveCamera(49,1,.085,165);
  const target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:4});
  const wet=new T.DataTexture(new Uint8Array(count*4),nx,nz);
  wet.magFilter=wet.minFilter=T.LinearFilter;
  const uniforms={grainMap:{value:noiseMap()},wetBand:{value:wet},weather:{value:0},
    bank:{value:target.texture}, bankDepth:{value:target.depthTexture},
    time:{value:0},rain:{value:0},pixels:{value:new T.Vector2()},
    clipRange:{value:new T.Vector2(camera.near,camera.far)}};
  const land=await buildLand(uniforms);
  // Cache the expensive fixed bank and its true depth. Ordinary animation
  // only resubmits the river, airborne droplets, sky rain and tracer.
  const scene=new T.Scene();
  const water=waterMesh(field,uniforms);
  const spray=particles(field,water.emitters,uniforms);
  const rain=shower(uniforms);
  const {leaf,trail,old}=floatLeaf(scene);
  scene.add(backdrop(uniforms),water.water,spray.dust,rain);
  let dirty=true,angle,pitch,radius,at,band=-1;
  let key='bank';
  function aim(){
    const horizontal=radius*Math.cos(pitch);
    const x=at.x+horizontal*Math.sin(angle),z=at.z+horizontal*Math.cos(angle);
    camera.position.set(x,Math.max(bedHeight(x,z)+.34,at.y+radius*Math.sin(pitch)),z);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    dirty=true;
  }
  function view(name){
    key=name;
    const [a,b,c,x,y,z]=views[name];
    angle=a;pitch=b;radius=c;
    at=new T.Vector3(x,y,z);
    aim();
  }
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas;
    const factor=Math.min(1.75,devicePixelRatio,1750/w,Math.sqrt(1530000/(w*h)));
    const W=Math.round(w*factor),H=Math.round(h*factor);
    renderer.setSize(W,H,false);target.setSize(W,H);uniforms.pixels.value.set(W,H);
    camera.aspect=w/h;
    camera.fov=clamp(52+23*(1.32-w/h),52,71);
    camera.updateProjectionMatrix();dirty=true;
  }
  function update({mm,minute,q},high,history){
    water.update();spray.update();
    const storm=clamp(mm/3.4);
    uniforms.rain.value=storm;
    rain.visible=storm>.005;
    const light=clamp(.17+.76*storm+.35*Math.exp(-((minute-11)**2)/34));
    // Quantise the cached light only. The current field is continuous.
    const keyNow=[Math.round(light*9),Math.round(high.q*7),Math.round(q*4),Math.round(history*5)].join('/');
    if(band===keyNow)return;
    band=keyNow;dirty=true;
    uniforms.weather.value=light;
    const d=wet.image.data;
    for(let i=0;i<count;i++){
      const soaked=high.depth[i]>.002;
      d[i*4]=clamp(Math.round((high.y[i]+3)*42.5),0,255);
      d[i*4+1]=Math.round(255*(field.depth[i]>.002?1:soaked ? history:.14));
      d[i*4+3]=255;
    }
    wet.needsUpdate=true;
  }
  function draw(time,probe,reference) {
    if(dirty){
      renderer.setRenderTarget(target);renderer.render(land,camera);
      renderer.setRenderTarget(null);
      dirty=false;
    }
    uniforms.time.value=time;
    leaf.visible=trail.visible=!!probe;
    old.visible=!!reference;
    if(reference){
      const attr=old.geometry.attributes.position;
      let k=0;
      for(let j=0;j<reference.path.length;j+=3){
        const [x,z]=reference.path[j];
        attr.setXYZ(k++,x,sample(field.y,x,z)+.047,z);
      }
      attr.needsUpdate=true;old.geometry.setDrawRange(0,k);
    }
    if(probe) {
      const {y,spin}=viewOfLeaf(field,probe);
      leaf.position.set(probe.x,y,probe.z);leaf.rotation.y=spin;
      leaf.scale.setScalar(key==='above'?1.77:1.18);
      const g=trail.geometry,p=g.attributes.position;
      const points=probe.path.slice(-p.count/2);
      for(let i=0;i<points.length;i++){
        const [x,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
        const vx=b[0]-a[0],vz=b[1]-a[1],w=(key==='above'?.036:.014)/(Math.hypot(vx,vz)||1);
        const y=sample(field.y,x,z)+.034;
        p.setXYZ(i*2,x+vz*w,y,z-vx*w);
        p.setXYZ(i*2+1,x-vz*w,y,z+vx*w);
      }
      p.needsUpdate=true;g.setDrawRange(0,Math.max(0,points.length-1)*6);
    }
    renderer.render(scene,camera);
  }
  function orbit(x,y,zoom=1){
    angle=clamp(angle-x*.0055,-1.46,1.46);
    pitch=clamp(pitch+y*.005,.09,1.567);
    radius=clamp(radius*zoom,2.3,21);
    aim();
  }
  function point(x,y){
    const r=new T.Raycaster();
    r.setFromCamera(new T.Vector2(2*x-1,1-2*y),camera);
    const result=r.intersectObject(water.water)[0]?.point;
    if(result)return [result.x,result.z];
  }
  view('bank');
  return {view,resize,update,draw,orbit,point};
}

// The Canvas plan uses the same hydraulic cells, storm clock and leaf path.
export function planView(canvas,field){
  const ctx=canvas.getContext('2d');
  const raster=document.createElement('canvas');
  raster.width=nx;raster.height=nz;
  const pen=raster.getContext('2d'),img=pen.createImageData(nx,nz);
  function resize(){
    canvas.width=canvas.clientWidth*1.5;canvas.height=canvas.clientHeight*1.5;
  }
  function update(){
    for(let i=0;i<count;i++){
      const k=clamp(field.depth[i]*2),d=field.bed[i]-field.bed[Math.max(0,i-nx-1)];
      const b=clamp(1.12+d*1.9,.45,1.35);
      const c=k>.006?[77-49*k,146-65*k,153-53*k]:[134,125,81];
      for(let j=0;j<3;j++)img.data[4*i+j]=c[j]*b;
      img.data[4*i+3]=255;
    }
    pen.putImageData(img,0,0);
  }
  const scale=()=>Math.min(canvas.height/13,canvas.width/7);
  const point=(x,y)=>[(x-.5)*canvas.width/scale(),(y-.5)*canvas.height/scale()];
  function draw(time,probe,reference){
    const s=scale();
    ctx.fillStyle='#535539';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.scale(s,s);
    ctx.drawImage(raster,-nx/16,-nz/16,nx/8,nz/8);
    ctx.strokeStyle='#eafadaac';ctx.lineWidth=.018;
    ctx.beginPath();
    for(let i=0;i<count;i+=4){
      if(field.depth[i]<.017)continue;
      const x=X(i),z=Z(i),u=field.ux[i]*.13,v=field.uz[i]*.13,a=(time*2+i*.37)%1;
      ctx.moveTo(x+u*a,z+v*a);ctx.lineTo(x+u*(a+.62),z+v*(a+.62));
    }
    ctx.stroke();
    if(reference){
      ctx.fillStyle='#fff8db';
      for(let i=0;i<reference.path.length;i+=3){
        ctx.beginPath();ctx.arc(...reference.path[i],.034,0,Math.PI*2);ctx.fill();
      }
    }
    if(probe){
      ctx.strokeStyle=ctx.fillStyle='#ffc042';ctx.lineWidth=.043;ctx.beginPath();
      for(const [x,z] of probe.path)ctx.lineTo(x,z);
      ctx.stroke();ctx.beginPath();ctx.arc(probe.x,probe.z,.14,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  return {resize,update,draw,point,view(){},orbit(){}};
}
