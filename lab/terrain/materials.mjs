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
    src = insert(src, 'float grassy=', `
      meadow=mix(meadow,vec3(.075,.117,.054)*(.6+.7*hummock),max(0.,uStudio.y));
      meadow=mix(meadow,vec3(.42,.27,.10)*(.6+.7*tuft),max(0.,-uStudio.y));
      float grassy=`);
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

// Sample the same distance on both sides of a shoreline. Tile borders hold
// one extra pixel of the adjacent field for uninterrupted linear filtering.
export function bankTextures(world, atlas) {
  const { lookup, values, width, height, size, step, side, pitch } = atlas;
  const tiles = new T.DataTexture(lookup, width, height, T.RGFormat);
  const coast = new T.DataTexture(values, size, size, T.RGFormat);
  coast.minFilter = coast.magFilter = T.LinearFilter;
  tiles.needsUpdate = coast.needsUpdate = true;
  const uniforms = {
    uCoastTiles: { value: tiles }, uCoast: { value: coast },
    uCoastOrigin: { value: new T.Vector2(world.width/2,world.depth/2) },
    uCoastTilesSize: { value: new T.Vector2(width,height) },
    uCoastScale: { value: new T.Vector4(step,side,pitch,size) },
  };
  const source = `
    uniform sampler2D uCoastTiles,uCoast;
    uniform vec2 uCoastOrigin,uCoastTilesSize;
    uniform vec4 uCoastScale;
    vec2 bankDistances(vec2 p) {
      vec2 pixel=(p*vec2(1.,-1.)+uCoastOrigin)/uCoastScale.x;
      vec2 tile=floor(pixel/uCoastScale.y);
      vec2 slot=floor(texture2D(uCoastTiles,(tile+.5)/uCoastTilesSize).rg*255.+.5)-1.;
      if(slot.x<0.) return vec2(16.);
      vec2 uv=(slot*uCoastScale.z+mod(pixel,uCoastScale.y)+1.5)/uCoastScale.w;
      return 16.*(1.-texture2D(uCoast,uv).rg);
    }
  `;
  function add(shader) {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = source + shader.fragmentShader;
  }
  return { add, dispose() { tiles.dispose(); coast.dispose(); } };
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
function shoreline(world, maps) {
  const water = world.waterGroup.getObjectByName('Mapped Cajas lakes');
  extend(water.material, 'shallows', shader => {
    maps.add(shader);
    const anchor = 'col=valleyLight(col,vWorld,uSun,uTime);';
    shader.fragmentShader = insert(shader.fragmentShader, anchor, `
      float coast=bankDistances(p).x;
      if(coast<15.) {
        float shallows=1.-smoothstep(.35,5.+5.1*gust+2.4*drift,coast);
        float contact=1.-smoothstep(.1,1.16+1.4*sediment,coast);
        vec3 bottom=mix(vec3(.068,.158,.142),vec3(.132,.159,.086),sediment);
        bottom*=sqrt(uSky)*(.62+.24*gust+.28*streak+.13*chop);
        col=mix(col,bottom,shallows*(.32+.35*smoothstep(24.,210.,d)));
        col*=1.-contact*(.24+.17*smoothstep(20.,145.,d));
      }
      ` + anchor);
  });
}

const shoreSoil = `
  float coast=toBanks.x;
  if(coast<15.){
    float damp=1.-smoothstep(.3,3.2+6.4*broad+3.2*hummock,coast+1.9*(tuft-.5));
    float bare=1.-smoothstep(.24,1.35+2.1*hummock,coast+.86*(tuft-.5));
    vec3 peat=mix(ground,vec3(.088,.107,.052)*(.45+.76*tuft+.32*hummock),.46);
    vec3 silt=mix(vec3(.075,.061,.041),vec3(.23,.195,.132),tuft)*(.58+.48*hummock);
    ground=mix(ground,mix(peat,silt,bare*.76),damp*(.42+.52*smoothstep(25.,88.,groundDistance)));
    ground*=1.-.24*bare;
  }
`;

const streamSoil = `
  if(toBanks.y<15.) {
    float bankEdge=toBanks.y+1.22*(tuft-.5)+2.16*(hummock-.5);
    float lush=1.-smoothstep(.23,3.8+6.*broad+2.8*hummock,bankEdge);
    float damp=1.-smoothstep(.23,1.86+1.66*hummock,bankEdge);
    vec3 sedge=mix(ground*vec3(.71,.94,.81),vec3(.063,.104,.052)*(.58+.75*tuft),.38);
    vec3 stones=mix(vec3(.054,.049,.037),vec3(.126,.129,.099),tuft);
    ground=mix(ground,mix(sedge,stones,damp*.77),lush*(.27+.55*smoothstep(14.,100.,groundDistance)));
  }
`;

const treadAndBanks = `
  if(vContact>.001 && (vFit.z>.001 || vFit.x>.001)) {
    vec3 baseGround=ground;
    float rough=n2(p*8.3)+.47*n2(p*22.6)+.31*n2(p*2.18);
    vec3 grit=texture2D(uStone,p*.83+.047*tuft).rgb;
    float smoothBed=smoothstep(.54,1.14,vFit.z+.36*(hummock-.5)+.12*(rough-.85));
    vec3 peat=mix(vec3(.094,.069,.046),grit*.67,.32+.42*smoothBed);
    ground=mix(ground,peat*(.47+.56*rough),smoothBed*(.8-.43*smoothstep(17.,72.,groundDistance)));
    ground*=1.-.13*vFit.z;
    float wear=vFit.x+(.29*rough+.35*tuft+.36*hummock-.64);
    float fringe=smoothstep(.52,1.3,wear);
    float compact=smoothstep(.89,1.65,wear);
    vec3 dirt=mix(vec3(.162,.095,.046),vec3(.38,.251,.132),.20+.66*hummock);
    vec3 track=mix(dirt,grit*.88,.065+.25*vFit.y);
    track*=(.52+.52*rough)*(.72+.43*compact);
    // Irregular embedded chips with a bright face and a shadowed lip.
    // Fade small details at distance before their edges start to shimmer.
    vec2 zone=p*mix(8.2,4.7,vFit.y)+.25*vec2(hummock,tuft);
    vec2 cell=floor(zone);
    float scatter=hash21(cell+12.4);
    vec2 q=fract(zone)-.24-.51*vec2(hash21(cell-5.),hash21(cell+7.6));
    float chip=max(abs(q.x-.32*q.y),abs(q.y)*1.17+abs(q.x)*.39);
    float size=.076+.19*hash21(cell-6.2);
    float fleck=(1.-smoothstep(.76*size,size,chip))*step(.81-.46*vFit.y,scatter);
    vec3 flint=mix(vec3(.143,.122,.092),vec3(.48,.425,.333),hash21(cell+5.));
    flint*=.52+.77*smoothstep(-size,size,q.x+.86*q.y);
    track=mix(track,flint,fleck*(1.-smoothstep(6.,22.,groundDistance)));
    track*=1.-.145*(1.-smoothstep(.02,.225,abs(vFit.x-1.54)));
    ground=mix(ground,track,fringe*.94);
    ground=mix(baseGround,ground,vContact);
  }
`;

// Keep the original map-sized ribbons for distant views. At eye level the
// tread is shaded directly on the graded ground. Only water keeps a free
// surface, and its outer gravel apron terminates inside the sloping bank.
export function blendGround(world, routes, fit, maps) {
  const banks = fit.lakes || fit.streams;
  if (fit.lakes) shoreline(world, maps);
  const detail = fit.trails || fit.streams;
  const material = world.terrainMaterial;
  extend(material, 'live-banks', shader => {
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
  if (detail) material.defaultAttributeValues.studyFit = [0,0,0,0];
  if (detail || banks) extend(material, 'grade-' + [fit.trails, fit.streams, fit.lakes].join('-'), shader => {
    if (banks) maps.add(shader);
    if (detail) {
      const fields = 'varying vec3 vFit; varying float vContact;\n';
      shader.vertexShader = 'attribute vec4 studyFit; ' + fields + insert(shader.vertexShader,
        'vGroundWorld=(modelMatrix*vec4(position,1.0)).xyz;', `
          vContact=1.-smoothstep(60.,104.,distance(cameraPosition,position));
          transformed.y-=studyFit.x*(1.-vContact);
          vFit=studyFit.yzw;
          vGroundWorld=(modelMatrix*vec4(transformed,1.0)).xyz;`);
      const normal = 'normal=normalize(mix(normal,polygonNormal,uStudio.w));';
      shader.fragmentShader = fields + insert(shader.fragmentShader, normal, normal + `
        normal=normalize(mix(normal,polygonNormal,.72*vContact*clamp(max(vFit.x*.81,vFit.z),0.,1.)));`);
    }
    const anchor = 'vec2 skyCell=p*.00155';
    shader.fragmentShader = insert(shader.fragmentShader, anchor,
      (banks ? 'vec2 toBanks=bankDistances(p);' : '') + (fit.lakes ? shoreSoil : '') +
      (fit.streams ? streamSoil : '') + (detail ? treadAndBanks : '') + anchor);
  });
  if (fit.trails) routes.traverse(mesh => {
    if (mesh.name !== 'Dirt and rock trail surface') return;
    mesh.position.y = -.025;
    extend(mesh.material, 'far-path', shader => {
      shader.fragmentShader = insert(shader.fragmentShader, 'float wornEdge =', `
        float farPath=smoothstep(61.,93.,length(vViewPosition));
        if(farPath<=0.) discard;
        diffuseColor.a*=farPath;
        float wornEdge =`);
      shader.fragmentShader = insert(shader.fragmentShader, 'diffuseColor.rgb *= soil;', `
        diffuseColor.rgb*=soil*(.63+.41*broad);
        diffuseColor.a*=1.-.44*smoothstep(.22,.97,across);
      `);
    });
  });
  if (fit.streams && world.streamMesh) extend(world.streamMesh.material, 'apron', shader => {
    shader.vertexShader = 'attribute float studyCut;\n' + insert(shader.vertexShader, 'point=position;', `
      point=position;
      float nearby=1.-smoothstep(60.,104.,distance(cameraPosition,position));
      point.y-=studyCut*nearby+margin*.115*(1.-junction);`);
    shader.fragmentShader = insert(shader.fragmentShader, 'float detail=1.-smoothstep(35.,100.,dist);',
      'float detail=1.-smoothstep(45.,158.,dist);');
    shader.fragmentShader = insert(shader.fragmentShader, 'gl_FragColor=vec4(surface,1.);', `
      float distanceFade=smoothstep(23.,122.,dist);
      float mineralEdge=smoothstep(.38,1.,edge+.27*(ragged-.5));
      vec3 reflection=mix(vec3(.23,.39,.37),vec3(.51,.64,.67),ragged)*light;
      vec3 stone=mix(vec3(.27,.27,.21),vec3(.54,.48,.31),pattern)*light;
      vec3 farStream=mix(reflection,stone,mineralEdge);
      farStream+=light*.22*rapids*smoothstep(.3,.9,pattern);
      surface=mix(surface,farStream,distanceFade*(.67+.21*mineralEdge));
      surface*=1.-dry*(.14+.18*bank.y)*(1.-distanceFade);
      gl_FragColor=vec4(surface,1.);`);
  });
}
