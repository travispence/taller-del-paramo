// Compare candidate bakes under a fixed reconstruction of the Ruta 1
// perspective, plus a side view. No terrain, HUD or ground clipping.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const game=resolve(import.meta.dirname,'../../../../cajas-expedition');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stages='current',out='.',input=out]=process.argv.slice(2);
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/*',async route=>{
    const {pathname,origin}=new URL(route.request().url());
    if(origin!=='http://127.0.0.1')return route.abort();
    if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Bark</title>'});
    const model=pathname.match(/^\/(O\d+|current)\/(polylepis-3d-[01]\.glb)$/);
    if(model){
      const root=model[1]==='current'?game+'/experiments/flight/data/flora/optical':resolve(input,model[1]);
      return route.fulfill({contentType:'model/gltf-binary',body:await readFile(resolve(root,model[2]))});
    }
    if(/^\/experiments\/flight\/data\/polylepis\/(bark|moss)\.webp$/.test(pathname)){
      return route.fulfill({contentType:'image/webp',body:await readFile(game+pathname)});
    }
    if(!/^\/experiments\/flight\/(js\/(plant-geometry|optical-[a-z]+)|vendor\/three[\w.]+)\.js$/.test(pathname))return route.abort();
    await route.fulfill({contentType:'text/javascript',body:await readFile(game+pathname)});
  });
  await page.goto('http://127.0.0.1/');
  const plates=await page.evaluate(async stages=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {loadInspection,opticalBark,specimenSurface}=await import('/experiments/flight/js/optical-plants.js');
    const loader=new T.TextureLoader();
    const maps=await Promise.all(['bark','moss'].map(async name=>{
      const map=await loader.loadAsync('/experiments/flight/data/polylepis/'+name+'.webp');
      map.colorSpace=T.SRGBColorSpace;
      map.wrapS=map.wrapT=T.RepeatWrapping;
      map.anisotropy=name==='moss'?2:4;
      return map;
    }));
    const renderer=new T.WebGLRenderer({antialias:true});
    const w=688,h=462;
    renderer.setSize(w,h);
    const canvas=document.createElement('canvas');
    canvas.width=w*2;canvas.height=(h+24)*2;
    const c=canvas.getContext('2d');
    const scene=new T.Scene();
    scene.background=new T.Color(0xbabfa6);
    const sun=new T.DirectionalLight(0xffe4bf,1.8);
    sun.position.set(-5,7,-4);
    scene.add(sun,new T.HemisphereLight(0xdce9ee,0xab987a,1.7));
    const material=opticalBark(specimenSurface(),{bark:maps[0],moss:maps[1]});
    const plates={};
    for(const stage of stages){
      const geos=await Promise.all([0,1].map(i=>loadInspection('/'+stage+'/polylepis-3d-'+i+'.glb')));
      c.fillStyle='#23312a';c.fillRect(0,0,canvas.width,canvas.height);
      const angles=[
        [0,[.086,.444,-.062],2.6418,.19,1.47],
        [0,[.382,.323,-.717],2.52,.12,.48],
        [0,[.06,.28,-.06],1.29,.076,.83],
        [1,[.03,.31,.02],-.44,.04,.89],
      ];
      for(const [i,[v,at,a,b,r]] of angles.entries()){
        const g=geos[v],obj=new T.Mesh(g,material);
        scene.add(obj);
        const camera=new T.PerspectiveCamera(49,w/h,.032,8);
        camera.position.set(r*Math.cos(b)*Math.sin(a),r*Math.sin(b),r*Math.cos(b)*Math.cos(a)).add(new T.Vector3(...at));
        camera.lookAt(...at);
        renderer.render(scene,camera);
        const X=w*(i%2),Y=(h+24)*Math.floor(i/2);
        c.drawImage(renderer.domElement,X,Y,w,h);
        c.fillStyle='#ffffee';c.font='13px system-ui';
        c.fillText([stage,v?7700:3907,r+' m',g.index.count/3+' △'].join('   ·   '),X+10,Y+h+18);
        scene.remove(obj);
      }
      for(const g of geos)g.dispose();
      plates[stage]=canvas.toDataURL('image/webp',.9).split(',')[1];
    }
    renderer.dispose();
    return plates;
  },stages.split(','));
  if(errors.length)throw Error(errors.join('\n'));
  for(const [name,b64] of Object.entries(plates)){
    await writeFile(resolve(out,name+'-bark.webp'),Buffer.from(b64,'base64'));
    console.log(name,b64.length);
  }
}finally{await browser.close();}
