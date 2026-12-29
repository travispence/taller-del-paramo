import * as T from './cajas/experiments/flight/vendor/three.module.js';
import { barkForms } from './cajas/experiments/flight/js/rock-habitat.js';

// Keep these additions local to the preview, after Cajas has installed its own
// material callbacks. Do not silently ignore a control if a game shader changes.
function extend(material, key, apply) {
  const compile = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  material.customProgramCacheKey = () => cacheKey + '-taller-' + key;
  material.onBeforeCompile = function(shader, renderer) {
    compile.call(this, shader, renderer);
    apply(shader);
  };
}
function insert(src, anchor, replacement) {
  if (!src.includes(anchor)) throw new Error('Cajas shader changed. Missing ' + anchor);
  return src.replace(anchor, replacement);
}

export function terrainControls(world, textures) {
  const surface = { value: new T.Vector4() };
  const image = { value: null }, strength = { value: 0 };
  extend(world.terrainMaterial, 'surface', shader => {
    Object.assign(shader.uniforms, { uStudio: surface, uGroundImagery: image, uGroundImageryMix: strength });
    let src = 'uniform vec4 uStudio;\n' + shader.fragmentShader;
    src = insert(src, 'texture2D(uTurf,p*.21', 'texture2D(uTurf,p*uStudio.z*.21');
    for (const axis of ['vGroundWorld.zy', 'p', 'vGroundWorld.xy']) {
      src = insert(src, `texture2D(uStone,${axis}*.14)`, `texture2D(uStone,${axis}*uStudio.z*.14)`);
    }
    src = insert(src, 'vec3 ground=mix(diffuseColor.rgb,meadow,', `
      meadow=mix(meadow,vec3(.075,.117,.054)*(.6+.7*hummock),max(0.,uStudio.y));
      meadow=mix(meadow,vec3(.42,.27,.10)*(.6+.7*tuft),max(0.,-uStudio.y));
      vec3 ground=mix(diffuseColor.rgb,meadow,`);
    src = insert(src, '#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      vec3 polygonNormal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      normal=normalize(mix(normal,polygonNormal,uStudio.w));`);
    src = insert(src, 'float exposure=max(cover.r,wall*.91);', `
      float planeLight=max(0.,dot(faceNormal,uWeatherSun));
      vec3 plane=mix(vec3(.055,.102,.086),vec3(.39,.31,.13),smoothstep(.16,.9,planeLight));
      ground=mix(ground,plane,.68*uStudio.w);
      float exposure=clamp(max(cover.r,wall*.91)+uStudio.x*.6,0.,1.);`);
    shader.fragmentShader = src;
  });

  // Keep near and distant trees (and their trunks and crowns) together by
  // thinning on root position, never on their changing batch order.
  const density = { grass: { value: 1 }, trees: { value: 1 }, scree: { value: 1 } };
  const done = new Set(), fungi = [];
  world.terrainGroup.traverse(thin);
  world.vegetationGroup.traverse(thin);
  function thin(mesh) {
    if (!mesh.isInstancedMesh) return;
    if (barkForms.includes(mesh.name)) fungi.push(mesh);
    const key = /^(Páramo ground plants|Windblown grass|Meadow undergrowth|Shore tussocks)/.test(mesh.name)
      ? 'grass' : /^(Woodland silhouettes|Distant woodland|Forked Polylepis|Taller Polylepis)/.test(mesh.name)
        ? 'trees' : mesh.name === 'Loose scree' ? 'scree' : null;
    if (!key || done.has(mesh.material)) return;
    done.add(mesh.material);
    extend(mesh.material, key, shader => {
      shader.uniforms.uDensity = density[key];
      shader.vertexShader = 'uniform float uDensity;\n' + insert(shader.vertexShader,
        '#include <project_vertex>', `
          #include <project_vertex>
          #ifdef USE_INSTANCING
            vec2 site=floor(instanceMatrix[3].xz*10.);
            vec3 hash3=fract(vec3(site.xyx)*.1031);
            hash3+=dot(hash3,hash3.yzx+33.33);
            if(fract((hash3.x+hash3.y)*hash3.z)>=uDensity) gl_Position=vec4(2.,2.,2.,1.);
          #endif`);
    });
  }
  extend(world.terrainMaterial, 'live-banks', shader => {
    // Transform the smooth source normal by the local gradient of the
    // displacement. Distant faces get new lighting without rebuilding normals.
    const varying = 'varying float vLakeLift;\n';
    shader.vertexShader = varying + 'attribute float studyLift;\n' + insert(shader.vertexShader,
      '#include <begin_vertex>', '#include <begin_vertex>\n vLakeLift=studyLift;');
    shader.fragmentShader = varying + insert(shader.fragmentShader, '#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      vec2 liftX=dFdx(vGroundWorld.xz), liftY=dFdy(vGroundWorld.xz);
      float det=liftX.x*liftY.y-liftX.y*liftY.x;
      vec2 deltaLift=vec2(dFdx(vLakeLift),dFdy(vLakeLift));
      if(abs(det)>.00000001 && abs(vLakeLift)>.00001) {
        vec2 slope=vec2(dot(deltaLift,vec2(liftY.y,-liftX.y)), dot(deltaLift,vec2(-liftY.x,liftX.x)))/det;
        normal=normalize(normal-dot(normal,viewMatrix[1].xyz)*(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)));
      }`);
  });
  return settings => {
    image.value = textures[settings.source] ?? null;
    strength.value = image.value ? settings.mix / 100 : 0;
    surface.value.set(settings.rock / 100, settings.wet / 100, 100 / settings.scale, settings.facets / 100);
    for (const key of Object.keys(density)) density[key].value = settings[key] / 100;
    // Avoid leaving colonies suspended where a host tree was removed.
    for (const mesh of fungi) mesh.visible = settings.trees === 100 && mesh.parent.visible;
  };
}

// Work on the already tone-mapped game frame. A neighbourhood with the least
// variance preserves the mountain silhouette when smoothing the grass and sky.
const finish = `
uniform sampler2D frame;
uniform vec2 size, bounds;
uniform float saturation, warmth, paint, block;
varying vec2 vUv;
vec3 readAt(vec2 p) {
  p.x=clamp(p.x,bounds.x+.5,bounds.y-.5);
  return texture2D(frame,p/size).rgb;
}
vec4 paintPatch(vec2 p, vec2 stepSize) {
  vec3 sum=vec3(0.), square=vec3(0.);
  for(int i=0;i<3;i++) for(int j=0;j<3;j++) {
    vec3 rgb=readAt(p+stepSize*vec2(float(i),float(j)));
    sum+=rgb;
    square+=rgb*rgb;
  }
  vec3 mean=sum/9.;
  return vec4(mean,dot(abs(square/9.-mean*mean),vec3(1.)));
}
void main(){
  vec2 p=vUv*size;
  if(block>1.) p=floor(p/block)*block+floor(block*.5)+.5;
  vec3 color=readAt(p);
  if(paint>0.) {
    float r=1.+paint*1.8;
    vec4 best=paintPatch(p,vec2(r,r*.68));
    vec4 next=paintPatch(p,vec2(-r,r*.68)); if(next.w<best.w) best=next;
    next=paintPatch(p,vec2(-r,-r*.68)); if(next.w<best.w) best=next;
    next=paintPatch(p,vec2(r,-r*.68)); if(next.w<best.w) best=next;
    vec3 pigment=floor(best.rgb*17.+.5)/17.;
    color=mix(color,mix(best.rgb,pigment,.65),min(1.,paint*1.35));
    color+=paint*(vec3(.08,.026,-.035)*smoothstep(.4,.85,color.r)
        +vec3(-.025,.025,.07)*(1.-smoothstep(.12,.5,color.r)));
  }
  float grey=dot(color,vec3(.2126,.7152,.0722));
  color=mix(vec3(grey),color,saturation);
  color+=warmth*vec3(.23,.045,-.2)*sin(3.14159*grey);
  if(block>1.) {
    vec2 cell=mod(floor(p/block),2.);
    float dither=(cell.x+cell.y*2.-1.5)*.16;
    color=floor(color*12.+.5+dither)/12.;
  }
  gl_FragColor=vec4(color,1.);
}`;

export function makeFinish(renderer) {
  const scene = new T.Scene(), camera = new T.Camera();
  const uniforms = {
    size: { value: new T.Vector2() }, bounds: { value: new T.Vector2() }, frame: { value: null },
    saturation: { value: 1 }, warmth: { value: 0 }, paint: { value: 0 }, block: { value: 1 },
  };
  const material = new T.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: finish,
  });
  const plane = new T.PlaneGeometry(2, 2);
  scene.add(new T.Mesh(plane, material));
  let frozen;
  return {
    freeze(w,h) {
      if (frozen?.image.width!==w || frozen?.image.height!==h) {
        frozen?.dispose();
        frozen = new T.FramebufferTexture(w,h);
      }
      renderer.copyFramebufferToTexture(frozen);
    },
    replay(cut,w,h) {
      renderer.setScissor(0,0,cut,h);
      const { size, frame, bounds, saturation, warmth, paint, block } = uniforms;
      const source = frame.value;
      frame.value = frozen;
      size.value.set(w,h);
      bounds.value.set(0,cut);
      saturation.value = block.value = 1;
      warmth.value = paint.value = 0;
      renderer.render(scene,camera);
      frame.value = source;
    },
    draw(settings, w, h, left, right) {
      if (!settings.ink && settings.pixels === 1 && settings.saturation === 100 && !settings.warmth) return;
      const { size, frame, bounds, saturation, warmth, paint, block } = uniforms;
      if (frame.value?.image.width !== w || frame.value?.image.height !== h) {
        frame.value?.dispose();
        frame.value = new T.FramebufferTexture(w, h);
      }
      size.value.set(w, h);
      bounds.value.set(left, right);
      saturation.value = settings.saturation / 100;
      warmth.value = settings.warmth / 100;
      paint.value = settings.ink / 100;
      block.value = settings.pixels;
      renderer.copyFramebufferToTexture(frame.value);
      renderer.render(scene, camera);
    },
    dispose() { plane.dispose(); material.dispose(); uniforms.frame.value?.dispose(); frozen?.dispose(); },
  };
}

// Tint only fragments belonging to the selected lake. The existing bank
// distance texture follows islands and the depth test hides distant shores.
export function lakeSelection(water, lakes) {
  const selected = { value:-1 };
  const count = lakes.length;
  extend(water.material, 'selection-' + count, shader => {
    shader.uniforms.uSelectedLake = selected;
    shader.fragmentShader = 'uniform float uSelectedLake;\n' +
      insert(shader.fragmentShader, '#include <fog_fragment>', `
        if (abs(vLake.z - uSelectedLake) < ${.25/count}) {
          float width = clamp(1.65*fwidth(bank),.014,.29);
          float rim = 1. - smoothstep(.45*width,1.55*width,bank);
          gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(.76,.91,.64),.055+.85*rim);
        }
        #include <fog_fragment>`);
  });
  const ids = new Map(lakes.map(lake => [lake.sourceId, (lake.index+.5)/count]));
  return id => { selected.value = ids.get(id) ?? -1; };
}
