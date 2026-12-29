// Paired specimen exposures. Draw the live game geometries at fixed metric scale,
// keeping even the small floral targets fixed when the scaffold changes.
import path from 'node:path';
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

const require=createRequire(import.meta.url);
const playwright=process.env.PLAYWRIGHT_MODULE || path.join(homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {chromium}=require(playwright);
const project=path.resolve(import.meta.dirname,'../../../../cajas-expedition');
const [label='current',list='passiflora,orchid,bromeliad',format='portrait',root='/private/tmp/cajas-florets']=process.argv.slice(2);
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
async function renderPlate(name,ids,mode){
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  page.on('console',e=>{if(e.type()==='error')console.error(e.text());});
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url());
    const file=url.pathname.slice(1);
    if(url.origin!=='http://plants.local')return route.abort();
    if(!file)return route.fulfill({body:'<!doctype html><title>Plants</title>',contentType:'text/html'});
    if(file==='experiments/flight/data/flora/arbor-sprays.webp'){
      return route.fulfill({contentType:'image/webp',body:await readFile(path.join(project,file))});
    }
    if(/^experiments\/flight\/data\/flora\/(?:optical\/)?[a-z0-9-]+\.glb$/.test(file)){
      return route.fulfill({contentType:'model/gltf-binary',body:await readFile(path.join(project,file))});
    }
    if(/^examples\/plants\/[a-z0-9-]+\/model\.glb$/.test(file)){
      const body=execFileSync('git',['show','1978a4e:'+file],{cwd:project,maxBuffer:32e6});
      return route.fulfill({contentType:'model/gltf-binary',body});
    }
    if(!/^(?:studio\/dem-render|experiments\/flight\/(?:js|vendor|botanical)\/[\w/-]+(?:\.\w+)?)\.m?js$/.test(file))return route.abort();
    const body=name.startsWith('00-')?execFileSync('git',['show','1978a4e:'+file],{cwd:project,maxBuffer:2e6}):await readFile(path.join(project,file));
    return route.fulfill({contentType:'text/javascript',body});
  });
  await page.goto('http://plants.local/');
  // Optional paired exposures use the exact projection, tilted plant and
  // camera matrices at Ruta 1 stops before further focus changes.
  const poses=mode==='optical-pose'?JSON.parse(await readFile(new URL('./lens.json',import.meta.url))):null;
  const data=await page.evaluate(async({before,ids,mode,poses})=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {makeValleyPlant,valleyFlora}=await import('/experiments/flight/js/llaviucu/flora.js');
    const {wetlandPlant}=await import('/experiments/flight/js/montane/wetland.js');
    const {chuquiraga}=await import('/experiments/flight/js/illincocha/flowers.js');
    const {createLandscapePlants}=await import('/experiments/flight/js/plant-art.js');
    const texture=createLandscapePlants(true).texture;
    const {loadPlantGeometry}=await import('/experiments/flight/js/plant-geometry.js');
    const {forestPlant}=await import('/experiments/flight/js/montane/plants.js');
    const production=mode==='optical-field'||poses!==null;
    const optical=mode.startsWith('optical');
    const inspection=production?await import('/experiments/flight/js/optical-plants.js'):null;
    const originalSurface=production?new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}):null;
    const detailSurface=inspection?.specimenSurface();
    const legacy=mode==='canonical'||optical;
    const local=['salvia','vallea','barnadesia','forest-fern'];
    const render=new T.WebGLRenderer({antialias:true});
    const scene=new T.Scene();
    const cloud=new T.HemisphereLight(0xfffefa,0xb7b4a2,2);
    const sun=new T.DirectionalLight(0xffebbe,1.6);
    sun.position.set(-1,2,1);
    scene.add(cloud,sun);
    const profiles={
      passiflora:[[0,1.1,0],2.66,[.55,1.685,.42],.233,49,-12],
      orchid:[[.035,.193,.048],.61,[.14,.31,.13],.091,-46,2],
      bromeliad:[[.03,.22,.035],.91,[.074,.44,.065],.326,33,5],
      moss:[[0,.057,0],.5,[0,.064,.115],.15,20,17],
      lichen:[[0,-.19,0],.55,[0,-.16,.054],.23,20,9],
      piper:[[0,.46,.073],1.18,[.34,.79,.36],.33,25,41],
      'tree-fern':[[0,1.55,0],3.68,[0,2.6,.075],1.56,24,24],
      'forest-fern':[[0,.16,0],1.35,[0,.32,.075],.69,24,27],
      chuquiraga:[[0,.665,0],1.64,null,.165,32,13],
      'plantago-rigida':[[0,.06,0],.86,[.052,.174,.121],.15,12,48],
      firmoss:[[0,.089,0],.32,null,.087,15,5],
    };
    const low=mode==='survey'||legacy&&!optical,paired=mode==='lens',extra=mode==='rotation';
    const cols=optical?4:legacy?6:low?4:paired?4:extra?3:3;
    const rows=optical?ids.length:legacy?Math.ceil(ids.length/3):low?Math.ceil(ids.length/cols):ids.length;
    const W=poses?438:optical?380:low?300:paired?365:460,H=poses?313:optical?306:low?260:paired?330:390;
    const out=document.createElement('canvas');
    out.width=W*cols;out.height=H*rows;
    const ctx=out.getContext('2d');
    ctx.fillStyle='#1e2e2a';ctx.fillRect(0,0,out.width,out.height);
    render.setSize(W*2,(H-26)*2);
    const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,map:texture,alphaTest:.26});
    const arbor=!before&&!legacy&&ids.includes('passiflora')
      ?await new T.TextureLoader().loadAsync('/experiments/flight/data/flora/arbor-sprays.webp'):null;
    if(arbor){
      arbor.colorSpace=T.SRGBColorSpace;
      arbor.anisotropy=4;
    }
    material.onBeforeCompile=shader=>{
      if(arbor){
        shader.uniforms.valleyArbor={value:arbor};
        shader.fragmentShader='uniform sampler2D valleyArbor;\n'+shader.fragmentShader;
      }
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        if(vMapUv.x>=0.&&vMapUv.x<.125) diffuseColor*=texture2D(map,vMapUv);
        ${arbor?'if(vMapUv.x>3.75) diffuseColor*=texture2D(valleyArbor,vMapUv-vec2(4.,0.));':''}
        if(vMapUv.x< -1.5 && vMapUv.x> -2.5 && !gl_FrontFacing)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.34,.15),.29);
      `);
    };
    const camera=new T.PerspectiveCamera(20,W/(H-26),.002,40);
    const values={};
    for(const [i,id] of ids.entries()){
      const item=valleyFlora.find(p=>p.id===id);
      const wet=['plantago-rigida','firmoss'].includes(id);
      const panels=optical?[0,1,2,3]:legacy?[0,1]:low?[0]:Array.from({length:cols},(_,j)=>j);
      for(const j of panels){
        const high=paired?j!==0:low||j>0;
        const held=poses?false:optical?j>=2:extra || (!paired&&j===2);
        const seed=held?526:155;
        const d=before||!high||mode==='walk'?2:3;
        const old=optical?await loadPlantGeometry(local.includes(id)?'/experiments/flight/data/flora/'+id+'-'+Number(held)+'.glb':held?'/experiments/flight/data/flora/'+id+'.glb':'/examples/plants/'+id+'/model.glb'):null;
        const {geometry,flowers}=optical?{geometry:j%2?await (production?inspection.loadInspection:loadPlantGeometry)('/experiments/flight/data/flora/optical/'+id+'-'+Number(held)+'.glb'):old}:legacy?{geometry:local.includes(id)?forestPlant(id,0):await loadPlantGeometry('/examples/plants/'+id+'/model.glb')}:wet?{geometry:wetlandPlant(id,Number(held))}:
          id==='chuquiraga'?chuquiraga(held?54:51,false,d===3):makeValleyPlant(id,seed,d);
        if(!geometry.attributes.uv)geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(2*geometry.attributes.position.count).fill(-1),2));
        if(legacy){geometry.computeVertexNormals();material.flatShading=true;}
        const mesh=new T.Mesh(geometry,production?(j%2?detailSurface:originalSurface):material);
        scene.add(mesh);
        let [base,H0,target,H1,bearing,angle]=legacy?[[0,0,0],1,null,.085,38,24]:profiles[id]??[[0,item.height*.46,0],Math.max(item.height*1.4,item.radius*2.05),null,
          id==='uncinia'||id==='totora'?.23:.19,55,16];
        if(legacy){
          const bounds=(old??geometry).boundingBox;
          const size=bounds.getSize(new T.Vector3());
          base=bounds.getCenter(new T.Vector3()).toArray();
          H0=1.18*Math.max(size.x,size.y,size.z);
          H1=Math.min(.17,Math.max(.047,H0*.15));
          const {position, color}=(old??geometry).attributes;
          let high=-Infinity;
          for(let n=0;n<position.count;n++){
            const r=color.getX(n),g=color.getY(n),b=color.getZ(n);
            const score=position.getY(n)/bounds.max.y+Math.min(1.4,2.5*Math.max(b-g,r-g,.5*Math.min(r,g,b)));
            if(score>high){high=score;target=new T.Vector3().fromBufferAttribute(position,n).toArray();}
          }
        }
        let centre=new T.Vector3(...(target??flowers?.[0]?.toArray()??base));
        if(id==='firmoss'){
          const pos=geometry.attributes.position;
          let peak=0;
          for(let j=1;j<pos.count;j++)if(pos.getY(j)>pos.getY(peak))peak=j;
          centre.fromBufferAttribute(pos,peak);centre.y-=.024;
        }
        if(optical){
          H1=({vallea:.142,barnadesia:.106,salvia:.111,'forest-fern':.218,'eryngium-humile':.037,'gentianella-cerastioides':.035,'epidendrum-canes':.052,
            'pinguicula-rosettes':.031,'oreocallis-racemes':.083,'brachyotum-bells':.071,
            'valeriana-microphylla':.051,'lupine-shrub':.086,'berberis-shrub':.081,
            'gentianella-hyssopifolia':.052,'gentianella-globito':.043,
            'pedicularis-incurva':.046,'gaultheria-shoots':.042,'orthrosanthus-fan':.061,'chuquiraga-shrub':.103})[id];
          if(id==='pinguicula-rosettes'){
            bearing=held?-117:-79;angle=14;
            centre.fromArray(held?[-.052286,.039205,.00322]:[-.055826,.043719,.00239]);
          }
          if(id==='forest-fern'){
            centre.set(.018,.637,.026);bearing=138;angle=5;
          }
          if(id==='vallea'){angle=-17;centre.y-=.012;}
          if(id==='barnadesia')centre.y-=.022;
          if(id==='salvia')centre.y-=.017;
          if(production){
            if(id==='brachyotum-bells')centre.y-=.019;
            if(id==='berberis-shrub')centre.y-=.017;
            if(id==='lupine-shrub')centre.y-=.025;
            if(id==='pedicularis-incurva')centre.y-=.015;
            if(id==='chuquiraga-shrub')centre.y-=.021;
          }
          if(mode==='optical-rotation'){bearing+=144;angle=22;}
          if(mode==='optical-top'){bearing+=77;angle=64;}
          if(mode==='optical-detail')H1*=.56;
        }
        const wide=optical?mode==='optical-wide':legacy?j===0:(!high||low) && !paired;
        const yaw=(bearing+(extra?j*106:wide?0:held?(id==='orchid'?51:72):0))*Math.PI/180;
        const pitch=(wide?Math.max(angle,7):extra?angle+j*14-15:held?(id==='passiflora'?-64:angle+19):angle)*Math.PI/180;
        if(wide)centre.fromArray(base);
        if(mode==='macro'&&id==='passiflora'&&high)centre.set(.55,1.635,.42);
        if(mode==='macro'&&id==='bromeliad'&&high)centre.set(.08,.497,.07);
        const zoom=paired?[1,6,12,24][j]:null;
        camera.fov=paired?Math.atan(Math.tan(28*Math.PI/180)/zoom)*360/Math.PI:wide?29:6;
        const range=paired?H1*24/1.06342:(wide?H0:mode==='macro'?H1*.48:H1)/(2*Math.tan(camera.fov*Math.PI/360));
        camera.position.copy(centre).addScaledVector(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),range);
        camera.lookAt(centre);
        camera.updateProjectionMatrix();
        if(poses){
          const {view}=poses.find(p=>p.id===id);
          mesh.matrixAutoUpdate=false;
          mesh.matrix.fromArray(view.mesh);
          mesh.matrixWorldNeedsUpdate=true;
          camera.matrix.fromArray(view.camera);
          camera.matrix.decompose(camera.position,camera.quaternion,camera.scale);
          camera.projectionMatrix.fromArray(view.projection);
          if(j<2){
            camera.projectionMatrix.elements[0]*=.5;
            camera.projectionMatrix.elements[5]*=.5;
          }
          camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        }
        const soft=held;
        cloud.intensity=soft?3.04:2.15;
        sun.intensity=soft?.24:1.66;
        scene.background=new T.Color(soft?0x546659:0x263b35);
        render.render(scene,camera);
        const x=(optical?j:legacy?2*(i%3)+j:low?i%cols:j)*W,y=(optical?i:legacy?Math.floor(i/3):low?Math.floor(i/cols):i)*H;
        const triangles=geometry.index.count/3;
        values[id]??=[];values[id].push(triangles);
        ctx.drawImage(render.domElement,x+1,y+1,W-2,H-27);
        ctx.fillStyle='#dce3d8';ctx.font=low?'12px system-ui':'14px system-ui';
        const n=optical?Number(held)+(j%2?' optical':' original'):legacy?0:wet?Number(held):id==='chuquiraga'?held?54:51:seed;
        ctx.fillText([id,n,poses?(j<2?'12×':'24×'):paired?zoom+'×':wide?'habit':Math.round(yaw*180/Math.PI)+'°',triangles+' △'].join('   ·   '),x+9,y+H-8,W-18);
        scene.remove(mesh);geometry.dispose();if(old&&old!==geometry)old.dispose();
      }
    }
    originalSurface?.dispose();detailSurface?.dispose();
    render.dispose();
    return {image:out.toDataURL('image/webp',.91),values};
  },{ids,mode,poses,before:name.startsWith('00-')});
  await mkdir(root,{recursive:true});
  await writeFile(path.join(root,name+'.webp'),Buffer.from(data.image.split(',')[1],'base64'));
  console.log(name,data.values);
  await page.close();
}
try{
  const ids=list.split(',');
  if(format==='optical-survey'){
    for(const mode of ['field','top','wide'])await renderPlate(label+'-'+mode,ids,'optical-'+mode);
  }else if(format==='pair'){
    for(const name of ['00-'+label,label]){
      await renderPlate(name+'-survey',ids,'survey');
      await renderPlate(name+'-lens',['passiflora','orchid','bromeliad','chuquiraga'],'lens');
    }
  }else await renderPlate(label,ids,format);
}finally{await browser.close();}
