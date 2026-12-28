import * as T from '../terrain/cajas/experiments/flight/vendor/three.module.js';
import {weatherLighting} from '../terrain/cajas/experiments/flight/js/weather.js';
import {sampleSequence,station} from '../terrain/cajas/experiments/flight/js/satellite-weather.js';

export async function createViewer(canvas, progress) {
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
  if(!gl)throw Error('The 3D view needs WebGL 2. The satellite scans are still available.');
  // A preview-only device does not need the terrain or its module tree.
  const {createWorld}=await import('../terrain/cajas/experiments/flight/js/world.js');
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  renderer.debug.onShaderError=(gl,p,v,f)=>{
    console.error(gl.getProgramInfoLog(p),gl.getShaderInfoLog(v),gl.getShaderInfoLog(f));
    throw Error('The sky shader could not compile on this device.');
  };
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.07;
  const scene=new T.Scene();
  scene.background=new T.Color();
  scene.fog=new T.Fog(0xc4dce3,1500,22000);
  const camera=new T.PerspectiveCamera(52,1,.35,70000);
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight(),ambient=new T.AmbientLight();
  scene.add(hemi,sun,ambient);
  const light=weatherLighting({scene,hemi,sun,ambient,sunDirection:new T.Vector3(),
    reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,software:false});
  const trailData=fetch(new URL('../terrain/cajas/experiments/flight/data/routes.json',import.meta.url)).then(r=>r.json());
  const world=await createWorld(scene,{trailData,withFieldSites:true,withMappedReaches:true,withPlantTextures:true,rockDensity:'off',
    terrainTextureSize:renderer.capabilities.maxTextureSize,onProgress:progress});
  const small=matchMedia('(pointer:coarse)').matches || innerWidth<700;
  world.setRenderDistances({viewDistance:17500,forestDistance:small?400:850});
  let lastQuality;
  function draw({sequence,seconds,view,reference=false,yaw=0,tilt=0,zoom=1,quality=small?'medium':'high'}) {
    const limit=quality==='high'?1680:quality==='medium'?1170:860;
    const width=canvas.clientWidth,height=canvas.clientHeight;
    if(!width || !height)return;
    const dpr=Math.min(1.5,devicePixelRatio,limit/Math.max(width,height));
    const w=Math.round(width*dpr),h=Math.round(height*dpr);
    if(canvas.width!==w || canvas.height!==h)renderer.setSize(w,h,false);
    if(lastQuality!==quality)world.setQuality(lastQuality=quality);
    const pose=station(view,world,sequence.name);
    camera.position.set(pose.x,pose.y,pose.z);
    camera.rotation.set(T.MathUtils.clamp(pose.pitch+tilt,-1.52,1.52),-pose.heading-yaw,0,'YXZ');
    camera.aspect=w/h;
    camera.fov=T.MathUtils.clamp(54/Math.sqrt(camera.aspect*.81),44,74);
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const frame=sampleSequence(sequence,seconds,pose,reference);
    frame.shelter=0;
    light.apply(world,frame,24000,reference?null:sequence.map);
    world.update(0,seconds,camera,false,0);
    renderer.render(scene,camera);
    return {x:pose.x,z:pose.z,altitude:Math.round(pose.y+3000),heading:(Math.round((pose.heading+yaw)*180/Math.PI)%360+360)%360,
      fov:camera.getEffectiveFOV(),aspect:camera.aspect,quality};
  }
  return {draw,dispose(){world.dispose();renderer.dispose();}};
}
