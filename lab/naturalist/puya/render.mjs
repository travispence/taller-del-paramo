// Side by side optical bakes and all six playable flower targets.
// The test-only export runs in a Playwright context. The game is unchanged.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='current',series='spike,head,habit,leaf,watch',dest='output/puya']=process.argv.slice(2);
const root=(label==='00'?'/control':'')+'/experiments/flight/';
const dir=resolve(dest);
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 const issues=[];
 page.on('pageerror',e=>issues.push(e.message));
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-990))});
 const preview=process.argv[5];
 if(preview)await page.route('**/data/flora/optical/*.glb',r=>r.fulfill({
   path:resolve(preview,new URL(r.request().url()).pathname.split('/').at(-1)),contentType:'model/gltf-binary'}));
 await page.route('**/js/close-up/puya.js',async r=>{
   const response=await r.fetch();
   const code=await response.text();
   const lensCode=label==='01'?code.replace('puyaFleece(material);',''):code;
   await r.fulfill({response,body:lensCode+'\nexport {lens};\n'});
 });
 await page.goto('http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/lab/naturalist/README.md');
 await page.evaluate(async({root,control,fibres})=>{
   const T=await import(root+'vendor/three.module.js');
   const {loadPlantGeometry}=await import(root+'js/plant-geometry.js');
   const {sample}=await import(root+'js/close-up/watch.mjs');
   const {lens,loadSpike}=await import(root+'js/close-up/puya.js');
   const optical=!control&&await import(root+'js/optical-plants.js');
   const pub=fibres&&await import(root+'js/optical-puya.js');
   const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   render.setPixelRatio(1);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   const seeds=[2611,7319],v=(...a)=>new T.Vector3(...a),id='puya-clava-herculis';
   const spikes=await Promise.all(seeds.map(seed=>loadSpike(seed)));
   const herb=await Promise.all([0,1].map(async variant=>{
     const url=variant?root+'data/flora/'+id+'.glb':(control?'/control':'')+'/examples/plants/'+id+'/model.glb';
     const high=optical&&optical.inspectionURL(id,variant);
     const geometry=high?await optical.loadInspection(high):await loadPlantGeometry(url);
     if(!high)geometry.computeVertexNormals();
     return {geometry,high};
   }));
   window.plate=type=>{
     const watch=type==='watch'||type==='probe';
     const width=watch?606:516,height=watch?400:532;
     const cols=watch?3:2,rows=2;
     canvas.width=width*cols;canvas.height=height*rows;
     const report=[];
     if(watch){
       const plate=document.createElement('canvas'),view=lens(plate);
       view.resize(width,height);
       for(const [n,spike] of spikes.entries()){
         view.show(spike);
         for(let i=0;i<3;i++){
           const trial=spike.route.find(r=>r.target===i)??{...spike.route[0],target:i,hover:(i+1)%3};
           const state=sample(spike.spec,trial,type==='probe'?198:234);
           view.draw(state,trial);
           ctx.drawImage(plate,i*width,n*height);
           const log=[];
           for(const f of [221,234,249,260]){
             const hit=sample(spike.spec,trial,f);view.draw(hit,trial);
             log.push(Number(view.clear(hit)));
           }
           report.push([spike.spec.seed,i,log.join('')]);
         }
       }
       view.dispose();
     }else{
       const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,8);
       const sun=new T.DirectionalLight(0xfff3da,1.95);
       sun.position.set(-2,3,2.6);
       const ambient=new T.HemisphereLight(0xe8f8ff,0xe0c696,1.79);
       scene.add(sun,ambient);render.setSize(width,height,false);
       for(let n=0;n<cols*rows;n++){
         const cloud=n>=cols,i=n%2,field=type==='spike'||type==='flower';
         const plant=field?spikes[i]:herb[i];
         const material=field?new T.MeshLambertMaterial({vertexColors:true,flatShading:!plant.optical,side:T.DoubleSide}):
           plant.high?optical.specimenSurface():new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide});
         if(pub&&plant.geometry.attributes.puyaSurface)pub.puyaFleece(material);
         const mesh=new T.Mesh(plant.geometry,material);
         scene.add(mesh);
         let aim=v(0,1.16,0),size=.62,yaw=(i?65:30)+(cloud?174:0),pitch=cloud?-11:8;
         if(type==='habit'){aim.y=.652;size=1.62;pitch=cloud?57:4;}
         if(type==='leaf'){aim.set(.16,.127,.089);size=.235;pitch=cloud?28:15;}
         if(type==='flower'){
           const site=plant.spec.sites[cloud?1:0];
           mesh.rotation.y=plant.spec.rotation;
           aim=v(...site.mouth);size=.089;
           yaw=Math.atan2(site.outward[0],site.outward[2])*180/Math.PI+(cloud?44:7);
           pitch=Math.asin(site.outward[1])*180/Math.PI-11;
         }
         const a=yaw*Math.PI/180,b=pitch*Math.PI/180;
         camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(2).add(aim);
         camera.left=-(camera.right=size*width/height*.5);camera.bottom=-(camera.top=size*.5);
         camera.lookAt(aim);camera.updateProjectionMatrix();
         sun.intensity=cloud?.31:1.95;ambient.intensity=cloud?2.41:1.79;
         render.setClearColor(cloud?0x78878a:0x6d7363);render.render(scene,camera);
         ctx.drawImage(render.domElement,n%cols*width,Math.floor(n/cols)*height);
         report.push(render.info.render.triangles);scene.remove(mesh);material.dispose();
       }
     }
     return [canvas.toDataURL('image/webp',.94).split(',')[1],report];
   };
 },{root,control:label==='00',fibres:!['00','01'].includes(label)});
 for(const type of series.split(',')){
   const [bytes,report]=await page.evaluate(type=>window.plate(type),type);
   await writeFile(dir+'/'+label+'-'+type+'.webp',Buffer.from(bytes,'base64'));
   console.log(label,type,JSON.stringify(report));
 }
 if(issues.length)throw Error(issues.slice(0,2).join('\n'));
}finally{await browser.close()}
