import * as T from '../../vendor/three/three.module.js';
import {random} from '../../scripts/seeded-random.mjs';
import {growPlant} from '../../scripts/plant_lsystem3d_plants.mjs';
import {renderGeometry} from '../../experiments/puya/render.mjs';
import {generateRock,rockColors} from '../rock-surface/rock.mjs';
import {bankBuilder,bankPlacements,bankTerrain} from './banks.mjs';
import {channel,clamp,smooth} from './reach.mjs';

function geometry(pos,colors,index) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(colors) g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(index) g.setIndex(ArrayBuffer.isView(index) ? new T.BufferAttribute(index,1) : index);
  g.computeVertexNormals();
  return g;
}
function tussock(seed) {
  const rng=random(seed), pos=[], cols=[];
  for(let i=0;i<33;i++){
    const a=rng()*2*Math.PI, reach=.085+.48*rng(), h=.14+.44*rng(), w=.013+.012*rng();
    const x=reach*Math.cos(a),z=reach*Math.sin(a), sx=Math.sin(a)*w,sz=-Math.cos(a)*w;
    const c=new T.Color().setHSL(.117+.055*rng(),.17+.23*rng(),.31+.27*rng());
    const pairs=[[.16,0,1],[.43,.73,.75],[.75,1,.41],[1.28,.73,0]];
    const vertex=(k,s)=>{
      const [r,y,width]=pairs[k];
      pos.push(x*r+s*sx*width,h*y,z*r+s*sz*width);
      const shade=.45+.19*k;
      cols.push(c.r*shade,c.g*shade,c.b*shade);
    };
    for(let k=0;k<3;k++){
      vertex(k,-1);vertex(k,1);vertex(k+1,-1);
      if(k<2){vertex(k,1);vertex(k+1,1);vertex(k+1,-1);}
    }
  }
  return geometry(pos,cols);
}
function rock(shape,seed) {
  const model=generateRock({shape,seed,resolution:shape==='cobble'?8:12,dampness:.78,
    surfaceStyle:shape==='tuff'?'mossy-crevice':'exposed-ridge',mossCover:.23,lichenCover:.30});
  const {positions,indices,normals}=model.geometry;
  const g=geometry(positions,rockColors(model,'surface'),indices);
  g.setAttribute('normal',new T.BufferAttribute(normals,3));
  g.computeBoundingBox();
  // Normalise the source width while preserving the Taller shape proportions.
  const w=g.boundingBox.max.x-g.boundingBox.min.x;
  g.scale(1/w,1/w,1/w);
  return g;
}
const grainGLSL=`
float hash2(vec2 v){vec3 p=fract(vec3(v.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
`;
function groundMaterial(textures){
  const m=new T.MeshLambertMaterial({vertexColors:true});
  m.onBeforeCompile=s=>{
    s.uniforms.turfMap={value:textures[0]};s.uniforms.rockMap={value:textures[1]};
    s.vertexShader='attribute float soilBlend; varying float turfWeight; varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;turfWeight=soilBlend;');
    s.fragmentShader='uniform sampler2D turfMap; uniform sampler2D rockMap; varying float turfWeight; varying vec3 localPoint;\n'+grainGLSL+s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\nvec2 p=localPoint.xz; vec2 uv=p*.58+vec2(.21*grain(p*.55),.18*grain(p*.8)); float turf=texture2D(turfMap,uv).r*.72+texture2D(turfMap,p*.23).r*.28; vec3 axes=abs(normalize(cross(dFdx(localPoint),dFdy(localPoint)))); axes/=axes.x+axes.y+axes.z+.001; float stone=axes.y*texture2D(rockMap,uv*1.3).r+axes.x*texture2D(rockMap,localPoint.zy*.55).r+axes.z*texture2D(rockMap,localPoint.xy*.55).r; diffuseColor.rgb*=(.46+1.06*mix(stone,turf,turfWeight))*(.76+.43*grain(p*1.2)+.17*grain(p*27.));');
  };
  return m;
}
function waterMaterial(){
  return new T.ShaderMaterial({
    uniforms:{time:{value:0}},side:T.DoubleSide,
    vertexShader:`attribute vec4 flow;varying vec4 reachFlow;varying vec3 wp;
      void main(){reachFlow=flow;wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:grainGLSL+`
      uniform float time;varying vec4 reachFlow;varying vec3 wp;
      void main(){
        float u=reachFlow.x,z=wp.z,slope=reachFlow.y,impact=reachFlow.z,wake=reachFlow.w;
        vec2 q=vec2(u*2.8,z-time*.57);
        float warp=grain(q*vec2(1.4,.75));float descent=z-.75*wp.y;
        float ripple=sin(35.*q.y+warp*11.+grain(vec2(u*13.,q.y*5.))*3.4+sin(u*8.+z*1.3)*1.3);
        float detail=grain(vec2(u*23.+2.8*warp,(descent-time*1.06)*14.));
        vec3 N=normalize(vec3((warp-.5)*.23+.044*sin(z*15.+u*11.),1.,slope+.095*ripple));
        vec3 v=normalize(cameraPosition-wp);
        float fres=pow(1.-clamp(dot(N,v),0.,1.),2.);
        float strand=grain(vec2(u*47.+1.2*warp,(descent-time*1.42)*3.8));
        float braid=.48*grain(vec2(u*13.+warp*1.8,(descent-time*1.15)*1.85))+.52*strand;
        float crest=smoothstep(.82,1.,ripple)*detail;
        float tongue=grain(vec2(u*6.+.65*warp,z*.52));
        float white=clamp((smoothstep(.12,1.35,slope)*(.19+.89*smoothstep(.18,.77,braid))
          +impact*(.22+.68*detail)+wake*(.2+.5*braid))*(.46+.61*tongue+.32*detail),0.,.98);
        vec3 pool=mix(vec3(.105,.153,.149),vec3(.48,.57,.61),fres*(.73+.25*warp));
        float edge=smoothstep(.63,1.13,abs(u));
        pool=mix(pool,vec3(.31,.30,.25)*(.79+.30*grain(wp.xz*14.)),edge*(.67-.35*fres));
        pool+=vec3(.16,.17,.18)*crest*(.36+fres);
        vec3 foam=mix(vec3(.58,.68,.69),vec3(.94,.96,.93),detail*.7+.3*braid);
        vec3 col=mix(pool,foam,white);
        col=mix(col,vec3(.67,.71,.70),smoothstep(20.,135.,distance(wp,cameraPosition))*.8);
        gl_FragColor=vec4(col,1.);
      }`
  });
}

function grid(nx,nz,sample){
  const pos=[],cols=[],indices=[],flow=[];
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
    const [x,y,z,c,f]=sample(i/nx,j/nz);
    pos.push(x,y,z);
    if(c)cols.push(c.r,c.g,c.b);
    if(f)flow.push(...f);
    if(i<nx && j<nz){
      const a=i+j*(nx+1),b=a+nx+1;
      indices.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=geometry(pos,cols.length?cols:null,indices);
  if(flow.length)g.setAttribute('flow',new T.Float32BufferAttribute(flow,4));
  return g;
}
function backdrop(scene) {
  const color=new T.Color();
  const g=grid(160,48,(u,v)=>{
    const x=(u-.5)*380,z=-163+v*126;
    const ridge=5+9*Math.sin(x*.034+z*.041)**2+6*Math.cos(x*.065-z*.039)**2
      +4*Math.sin(x*.15+z*.106)+1.25*Math.sin(x*.33-z*.18)+.68*Math.cos(x*.59+z*.48);
    const y=-4+ridge*smooth(-37,-90,z)+3.5*Math.sin(x*.083+z*.047)*smooth(-37,-80,z);
    color.set('#72735b').lerp(new T.Color('#555a57'),smooth(5,24,y));
    return [x,y,z,color];
  });
  scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})));
}

export function streamScene(canvas,tileURLs) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(53,1,.08,240);
  scene.background=new T.Color('#c8d3d7');
  scene.fog=new T.FogExp2('#c3c9c3',.014);
  scene.add(new T.HemisphereLight(0xf1f5fa,0xb0a184,1.72));
  const sun=new T.DirectionalLight(0xffedcf,1.82);
  sun.position.set(-11,19,9);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,far:70});
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.035;
  scene.add(sun);
  backdrop(scene);
  const assets={cobble:rock('cobble',31),block:rock('crag',61),shelf:rock('tuff',35),
    moraine:rock('moraine',51),grass:tussock(188),grass2:tussock(23),
    puya:renderGeometry(growPlant('puya',{seed:7319,flowering:0,bracts:65,leaves:37})),
    shrub:renderGeometry(growPlant('gaultheria',{seed:443,shoots:4,nodes:9})),
    rosette:renderGeometry(growPlant('eryngium',{seed:713}))};
  const plantMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});

  const tileLoader=new T.TextureLoader();
  const tiles=tileURLs.map(url=>{
    const tex=tileLoader.load(url,()=>{if(field)render();});
    tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
  });
  const rockMat=new T.MeshLambertMaterial({vertexColors:true});
  rockMat.onBeforeCompile=s=>{
    s.uniforms.stoneMap={value:tiles[1]};
    s.vertexShader='varying vec3 rockP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrockP=position;');
    s.fragmentShader='uniform sampler2D stoneMap;varying vec3 rockP;\n'+s.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\nfloat dust=texture2D(stoneMap,rockP.xz*2.+rockP.y*vec2(.37,.8)).r;diffuseColor.rgb*=.56+.94*dust;');
  };
  const terrainMat=groundMaterial(tiles), waterMat=waterMaterial();
  const llaviucu=bankBuilder();
  let group, bed, water, field, angle=.14, pitch=.29, distance=13, focusZ=.6;
  function assignCamera(){
    const x=field.center(focusZ),y=field.level(focusZ)+.42;
    camera.position.set(x+distance*Math.sin(angle)*Math.cos(pitch),y+distance*Math.sin(pitch),focusZ+distance*Math.cos(angle)*Math.cos(pitch));
    camera.position.y=Math.max(camera.position.y,field.ground(camera.position.x,camera.position.z)+.6);
    camera.lookAt(x,y,focusZ);render();
  }
  function cameraView(view){
    angle=view==='above'?.01:.15; pitch=view==='above'?1.37:.28;
    distance=view==='above'?25:13;assignCamera();
  }
  function render(){renderer.render(scene,camera);}
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(field)render();
  }
  new ResizeObserver(resize).observe(canvas);
  function rebuild(p){
    field=channel(p);
    llaviucu.clear();
    const bankRocks=p.bankRocks===false?[]:bankPlacements(field);
    if(group){
      scene.remove(group);bed.dispose();water.dispose();
      for(const child of group.children)if(child.isInstancedMesh)child.dispose();
    }
    group=new T.Group();
    const rng=random(p.seed), {ground,width,center,surface,grade}=field;
    const meadow=p.seed===315, shelf=p.seed===122, steps=p.seed===91;
    const samples={}, obstructions=[];
    function place(type,x,y,z,sx,sy,sz,shade=1){
      const o=new T.Object3D();
      o.position.set(x,y,z);o.rotation.y=rng()*Math.PI*2;o.scale.set(sx,sy,sz);o.updateMatrix();
      // Keep the same RNG sequence in the two views. Leave space for the
      // new stones inside each patch, including their hand-built grass margin.
      if(bankRocks.some(r=>Math.hypot(x-r.x,z-r.z)<.52*r.size+.46*sx)) return false;
      (samples[type]??=[]).push([o.matrix,new T.Color().setScalar(shade)]);return true;
    }
    // Concentrate blocks along a few lines of failure, leaving gaps for the main flow.
    for(const [at] of p.lips){
      if(meadow)continue;
      for(const side of [-1,1])for(let i=0;i<(shelf?3:4);i++){
        const z=at+(rng()-.5)*(steps?2.5:.9),u=side*(.48+rng()*1.32);
        const x=center(z)+width(z)*u, s=(shelf?1.5:.8)+rng()*1.2;
        const toe=Math.min(ground(x,z),ground(x,z+s*.32),ground(x-width(z)*Math.sign(u)*.23,z));
        const form=shelf?'shelf':(i%3===0?'block':'moraine');
        const placed=place(form,x,toe-s*.12,z,s*1.24,s*(shelf?.78:.59),s*.93,.66+rng()*.29);
        if(placed && Math.abs(u)<1.1)obstructions.push([x,z,s*.43]);
      }
    }
    for(let i=0;i<205;i++){
      const z=rng()*56-35,side=rng()<.5?-1:1;
      const u=side*(rng()**1.4*3.6+.14),x=center(z)+u*width(z);
      const s=(meadow?.09:.14)+rng()**3*(meadow?.48:1.3);
      const type=s<.5?'cobble':(rng()>.52?'shelf':'moraine');
      if(meadow && s>.31 && Math.abs(u)>1.28)continue;
      const placed=place(type,x,Math.min(ground(x,z),ground(x,z+s*.27))-s*.14,z,s,s*.82,s*(.7+rng()*.38),.57+.42*rng());
      if(placed && s>.48 && Math.abs(u)<1.1)obstructions.push([x,z,s*.4]);
    }
    for(let i=0;i<2800;i++){
      const z=rng()*62-39, offset=(rng()<.5?-1:1)*(.82+rng()**1.38*17);
      const x=center(z)+offset, y=ground(x,z), u=offset/width(z);
      if(Math.abs(u)<1 || y<surface(z,u)+.07)continue;
      const exposedShelf=shelf && Math.abs(z-1)<2.1 && Math.abs(u)<2.25;
      if(exposedShelf)continue;
      const patch=.55+.38*Math.sin(x*1.2+z*.51)*Math.sin(z*.81);
      if(rng()>patch+.2)continue;
      const choice=rng(), size=.71+rng()*1.08;
      const type=choice<.014?'shrub':choice<.023 && !meadow?'puya':choice<.044?'rosette':rng()<.5?'grass':'grass2';
      const height=(type.startsWith('grass') && meadow?.4:1)*size;
      place(type,x,y-.045,z,size,height,size,.75+.25*rng());
    }
    for(const [type,entries] of Object.entries(samples)){
      const stone=['block','cobble','shelf','moraine'].includes(type);
      const obj=new T.InstancedMesh(assets[type],stone?rockMat:plantMat,entries.length);
      entries.forEach(([matrix,color],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,color);});
      obj.castShadow=stone||type==='shrub'||type==='puya';obj.receiveShadow=true;
      group.add(obj);
    }
    const blend=[];
    const soil=new T.Color('#50473b'),turf=new T.Color(meadow?'#849052':'#92835e');
    const moss=new T.Color('#666c3c'), stone=new T.Color('#58585a'), c=new T.Color();
    bed=grid(90,345,(i,j)=>{
      const z=-40+j*64, k=2*i-1;
      const dx=Math.sign(k)*(3*Math.abs(k)+28*Math.abs(k)**2.35);
      const x=center(z)+dx, a=Math.abs(dx)/width(z),y=ground(x,z);
      const patch=.5+.27*Math.sin(x*1.45+z*.75)+.18*Math.cos(x*1.8-z*.92);
      const bareShelf=shelf?(1-smooth(.6,3.6,Math.abs(z-1)))*(1-smooth(1.8,3.4,a)):0;
      c.copy(meadow?soil:stone).lerp(moss,smooth(.88,1.65,a)*patch);
      c.lerp(turf,smooth(1.17,2.04,a)*(.52+patch*.45)).multiplyScalar(.78+.41*patch);
      if(meadow && a<1.18 && y>surface(z,dx/width(z))-.04)c.set('#a89c85').multiplyScalar(.82+.35*patch);
      c.lerp(stone,bareShelf*.94);
      blend.push(smooth(1.08,1.83,a)*(1-bareShelf));
      return [x,y,z,c];
    });
    bed.setAttribute('soilBlend',new T.Float32BufferAttribute(blend,1));
    const terrain=new T.Mesh(bed,terrainMat);terrain.receiveShadow=true;group.add(terrain);
    if(bankRocks.length) {
      group.add(llaviucu.build(bankRocks,field,bankTerrain(bed,90,345)));
      for(const r of bankRocks) {
        if(Math.abs(r.x-center(r.z))-width(r.z)<r.size*.42) obstructions.push([r.x,r.z,r.size*.42]);
      }
    }
    water=grid(20,420,(i,j)=>{
      const z=-40+j*64,u=(2*i-1)*1.33,x=center(z)+u*width(z);
      const slope=grade(z,u);
      const impact=clamp((grade(z-.57,u)-slope)*.82);
      let wake=0;
      for(const [rx,rz,r] of obstructions){
        const dz=z-rz;
        if(dz<0||dz>r*3)continue;
        const spread=Math.abs(Math.abs(x-rx)-r*(.65+.38*dz/r));
        wake=Math.max(wake,(1-smooth(.02,r*.7,spread))*(1-dz/(r*3)));
      }
      return [x,surface(z,u),z,null,[u,slope,impact,wake]];
    });
    group.add(new T.Mesh(water,waterMat));scene.add(group);
    renderer.shadowMap.needsUpdate=true;assignCamera();
  }
  let drag;
  canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    angle=clamp(angle-(e.clientX-drag[0])*.006,-1.25,1.25);
    pitch=clamp(pitch+(e.clientY-drag[1])*.005,.10,1.47);drag=[e.clientX,e.clientY];assignCamera();
  });
  canvas.addEventListener('lostpointercapture',()=>{drag=null;});
  function zoom(factor){distance=clamp(distance*factor,5,32);assignCamera();}
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
  let playing=false,frame,last;
  function tick(now){
    waterMat.uniforms.time.value+=Math.min(.08,(now-last)/1000);last=now;
    render();frame=requestAnimationFrame(tick);
  }
  function animate(on){cancelAnimationFrame(frame);playing=on;if(playing){last=performance.now();frame=requestAnimationFrame(tick);}}
  resize();return {rebuild,cameraView,zoom,animate};
}
