// Compare the four real bakes through Expedition's own GLB decoder.
// Fixed metre scale and camera target across iterations, including the
// canonical controls. Draw with a plain double-sided material, as in game.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
const game=resolve(import.meta.dirname,'../../../../cajas-expedition');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||
  homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',out='.',views='habit,tip,base',input=game+'/experiments/flight/data/flora/optical']=process.argv.slice(2);
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage();
  page.on('pageerror',e=>console.error(e));
  await page.route('**/*',async route=>{
    const {pathname,origin}=new URL(route.request().url());
    if(origin!=='http://127.0.0.1')return route.abort();
    if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Tree studio</title>'});
    const model=pathname.match(/^\/(gynoxys-corymbs|polylepis-3d)-([01])\.glb$/);
    if(model){
      const [,id,v]=model;
      const file=stage==='00'?(v==='0'?game+'/examples/plants/'+id+'/model.glb':
        game+'/experiments/flight/data/flora/'+id+'.glb'):resolve(input,id+'-'+v+'.glb');
      return route.fulfill({contentType:'model/gltf-binary',body:await readFile(file)});
    }
    if(!/^\/experiments\/flight\/(js\/plant-geometry|vendor\/three[\w.]+)\.js$/.test(pathname))return route.abort();
    await route.fulfill({contentType:'text/javascript',body:await readFile(game+pathname)});
  });
  await page.goto('http://127.0.0.1/');
  const plates=await page.evaluate(async ({views,smooth})=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {loadPlantGeometry}=await import('/experiments/flight/js/plant-geometry.js');
    const renderer=new T.WebGLRenderer({antialias:true});
    const w=504,h=423;
    renderer.setSize(w*2,h*2);
    const canvas=document.createElement('canvas');
    canvas.width=w*2;canvas.height=(h+26)*2;
    const c=canvas.getContext('2d');
    const scene=new T.Scene();
    scene.background=new T.Color(0xebece5);
    const sun=new T.DirectionalLight(0xffefd2,2.08);
    sun.position.set(1,2,1);
    scene.add(sun,new T.HemisphereLight(0xfffffd,0xc3bfb4,2));
    const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:!smooth,roughness:smooth?.93:1});
    const subjects=[
      ['gynoxys-corymbs',0,4477,[.207,.624,.418]],
      ['gynoxys-corymbs',1,8270,[.129,.641,.439]],
      ['polylepis-3d',0,3907,[.252,1.215,1.017]],
      ['polylepis-3d',1,7700,[.021,1.185,.924]],
    ];
    const plates={};
    for(const view of views){
      c.fillStyle='#23312a';c.fillRect(0,0,canvas.width,canvas.height);
      for(const [i,[id,v,seed,tip]] of subjects.entries()){
        const g=await loadPlantGeometry('/'+id+'-'+v+'.glb');
        g.computeVertexNormals();
        const tree=i>=2;
        const obj=new T.Mesh(g,m);scene.add(obj);
        const focus={
          habit:[tree?[.07,.74,-.06]:[.03,.438,.046],tree?2.59:1.04,18,9],
          cross:[tree?[.07,.74,-.06]:[.03,.438,.046],tree?2.59:1.04,118,23],
          tip:[tip,tree?.177:.117,23,tree?21:53],
          tissue:[tip,tree?.122:.093,23,tree?21:53],
          edge:[tip,tree?.106:.101,-16,tree?-15:2],
          base:[[0,tree?.27:.128,0],tree?.67:.367,25,6],
          heart:[tip,tree?.083:.074,4,tree?17:44],
          outer:[tip,tree?.74:.39,18,32],
        }[view];
        if(!focus)throw Error(view);
        const [at,span,yaw,pitch]=focus;
        const x=span*w/h*.5,y=span*.5;
        const camera=new T.OrthographicCamera(-x,x,y,-y,.001,view==='tissue'?6.129:15);
        const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
        camera.position.set(6*Math.cos(b)*Math.sin(a),6*Math.sin(b),6*Math.cos(b)*Math.cos(a)).add(new T.Vector3(...at));
        camera.lookAt(...at);
        renderer.render(scene,camera);
        const X=w*(i%2),Y=(h+26)*Math.floor(i/2);
        c.drawImage(renderer.domElement,X,Y,w,h);
        c.fillStyle='#ffffee';c.font='13px system-ui';
        c.fillText([id,seed,view,span+' m',g.index.count/3+' △'].join('   ·   '),X+10,Y+h+18);
        scene.remove(obj);g.dispose();
      }
      plates[view]=canvas.toDataURL('image/webp',.9).split(',')[1];
    }
    renderer.dispose();
    return plates;
  },{views:views.split(','),smooth:!['00','04','07'].includes(stage)});
  for(const [name,b64] of Object.entries(plates)){
    await writeFile(resolve(out,'O'+stage+'-'+name+'.webp'),Buffer.from(b64,'base64'));
    console.log(stage,name,b64.length);
  }
}finally{await browser.close();}
