import {model,point} from "./relief.mjs";
import {makeTrailFootprint} from "../terrain/cajas/experiments/flight/js/trail-surface.js";
import * as T from '../terrain/cajas/experiments/flight/vendor/three.module.js';
import {createWorld} from '../terrain/cajas/experiments/flight/js/world.js';
import {light,lighting} from '../terrain/landscape.mjs';

export async function openLandscape(progress) {
  const renderer = new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(45,1,.35,70000);
  const trailData=fetch(new URL('../terrain/cajas/experiments/flight/data/routes.json',import.meta.url)).then(r=>r.json());
  const world=await createWorld(scene,{trailData,withEastValley:true,withFieldSites:true,
    withMappedReaches:true,withWildFlora:true,withPlantTextures:true,rockDensity:'extreme',
    terrainTextureSize:renderer.capabilities.maxTextureSize,onProgress:progress});
  const illuminate=lighting(scene,world);
  world.setQuality('high');
  world.setRenderDistances({viewDistance:14000,forestDistance:1000});
  function frame({x,y,z,heading,pitch,fov},sky,width,height){
    renderer.setSize(width,height,false);
    illuminate(sky);
    renderer.toneMappingExposure=light[sky][7];
    camera.aspect=width/height;
    camera.fov=fov;
    camera.updateProjectionMatrix();
    camera.position.set(x,y,z);
    camera.rotation.set(pitch*Math.PI/180,-heading*Math.PI/180,0,'YXZ');
    camera.updateMatrixWorld();
    world.update(0,10,camera,true,0);
  }
  function draw(target) {
    renderer.render(scene,camera);
    const ctx=target.getContext('2d',{alpha:false});
    target.width=renderer.domElement.width;
    target.height=renderer.domElement.height;
    ctx.drawImage(renderer.domElement,0,0);
  }
  const trails=await trailData;
  const near=makeTrailFootprint([...trails.network,...trails.etapa],23);
  const material=cliffMaterial();
  const protection=new Map();
  let patch;
  function render(target,site,values){
    if(patch){
      scene.remove(patch);
      for(const mesh of patch.children)mesh.geometry.dispose();
    }
    patch=new T.Group();
    if(!protection.has(site))protection.set(site,mask(site,world,near));
    const {patches,...stats}=model(site,values,world.sampleBase,protection.get(site));
    for(const data of patches){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(data.positions,3));
      g.setAttribute('weathering',new T.BufferAttribute(data.tones,3));
      g.setIndex(new T.BufferAttribute(data.indices,1));
      g.computeVertexNormals();
      patch.add(new T.Mesh(g,material));
    }
    scene.add(patch);
    draw(target);
    return stats;
  }
  return {frame,render,stats:world.stats};
}

// The four small masks are cached separately. Fade away from water and
// trails rather than cutting a vertical edge through a new rock face.
function mask(site,world,near){
  const guides=site.guides.flat().map(([u,d])=>point(site,u,d));
  const xs=guides.map(p=>p[0]),zs=guides.map(p=>p[1]);
  const x0=Math.min(...xs)-300,z0=Math.min(...zs)-300;
  const nx=Math.ceil((Math.max(...xs)+300-x0)/5)+1,nz=Math.ceil((Math.max(...zs)+300-z0)/5)+1;
  const dist=new Uint8Array(nx*nz).fill(10);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=x0+i*5,z=z0+j*5,k=j*nx+i;
    if(!i||!j||i===nx-1||j===nz-1||near(x,z)||world.sampleWater(x,z)||world.streams?.contains(x,z))dist[k]=0;
    else dist[k]=Math.min(dist[k],dist[k-1]+1,dist[k-nx]+1);
  }
  for(let k=dist.length-nx-2;k>=0;k--)dist[k]=Math.min(dist[k],dist[k+1]+1,dist[k+nx]+1);
  return (x,z)=>{
    const u=(x-x0)/5,v=(z-z0)/5,i=Math.floor(u),j=Math.floor(v),k=i+j*nx;
    const a=u-i,b=v-j;
    const d=(1-b)*((1-a)*dist[k]+a*dist[k+1])+b*((1-a)*dist[k+nx]+a*dist[k+nx+1]);
    const t=Math.max(0,Math.min(1,(d-3)/7));
    return t*t*(3-2*t);
  };
}

function cliffMaterial(){
  const stone=new T.MeshLambertMaterial({emissive:0x212326});
  stone.onBeforeCompile=shader=>{
    const shared='varying vec3 cliffPos,cliffTone,cliffNorm;\n';
    shader.vertexShader=shared+'attribute vec3 weathering;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      cliffPos=position; cliffNorm=normal; cliffTone=weathering;
    `);
    shader.fragmentShader=shared+`
      float grit(vec2 p){
        vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        r+=dot(r,r.yzx+33.33);
        return fract((r.x+r.y)*r.z);
      }
      float wear(vec2 p){
        vec2 a=floor(p),b=fract(p); b=b*b*(3.-2.*b);
        return mix(mix(grit(a),grit(a+vec2(1,0)),b.x),mix(grit(a+vec2(0,1)),grit(a+vec2(1)),b.x),b.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 p=cliffPos;
      vec2 face=vec2(dot(p.xz,vec2(.78,.63)),p.y);
      vec2 uv=p.xz+vec2(.41,-.66)*p.y;
      float broad=wear(uv*.045), chip=wear(uv*.84), dust=wear(uv*2.9);
      float strata=abs(fract(p.y*.123+dot(p.xz,vec2(.012,-.026))+.25*broad+.11*chip)-.5);
      float joint=abs(fract(dot(p.xz,vec2(-.103,.084))+.013*p.y+.34*wear(face*.14)+.06*dust)-.5);
      float opening=(1.-smoothstep(.005,.065,joint))+.65*(1.-smoothstep(.01,.10,strata));
      vec3 rock=mix(vec3(.078,.085,.097),vec3(.29,.261,.223),.48*broad+.52*wear(face*vec2(.35,.10)));
      rock*=.58+.46*chip+.38*dust-.37*opening;
      vec3 turf=mix(vec3(.075,.084,.046),vec3(.34,.264,.131),.54*broad+.46*chip);
      float steep=1.-smoothstep(.49,.92,normalize(cliffNorm).y);
      float bare=clamp(.64*cliffTone.r+.66*steep+.47*(broad-.5),0.,1.);
      diffuseColor.rgb=mix(turf,rock,bare)*cliffTone.g*(.73+.27*cliffTone.b);
      totalEmissiveRadiance+=diffuseColor.rgb*.16;
    `);
  };
  return stone;
}
