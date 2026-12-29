// Run from either repository with the local workshop server available.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='current',series='habit,bark,crown',dest='output/paperwood',seed='28']=process.argv.slice(2);
const root=(label==='00'?'/before':'')+'/experiments/flight/';
const dir=resolve(dest);
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 const issues=[];
 page.on('pageerror',e=>issues.push(e.message));
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(-990))});
 await page.goto('http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/lab/naturalist/README.md');
 await page.evaluate(async({root,seed})=>{
   const T=await import(root+'vendor/three.module.js');
   const {loadPolylepis,woodlandDetail}=await import(root+'js/polylepis.js');
   const sun={value:new T.Vector3(-.46,.64,.61).normalize()},strength={value:1};
   const tree=await loadPolylepis(sun,strength);
   const render=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   render.setPixelRatio(1);
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   const cache=new Map(),v=(...a)=>new T.Vector3(...a);
   function create(i,seed){
     const key=i+':'+seed;
     if(cache.has(key))return cache.get(key);
     const scene=new T.Scene(),start=performance.now();
     const [stem,leaves]=woodlandDetail(tree.forms[i]);
     const wood=new T.Mesh(stem,tree.wood),crown=new T.Mesh(leaves,tree.paperCrown??tree.crown);
     scene.add(wood,crown);
     const detail=tree.observation?.(i,seed);
     if(detail)scene.add(detail);
     const ms=performance.now()-start;
     const box=new T.Box3().setFromObject(scene),size=box.getSize(v()),center=box.getCenter(v());
     const entry={scene,size,center,wood,crown,detail,ms};
     cache.set(key,entry);return entry;
   }
   const habits=['zigzag','leaning','reclining'];
   window.plate=type=>{
     const width=type==='habit'?590:684,height=type==='habit'?440:446;
     const cols=type==='habit'?3:2,rows=2;
     canvas.width=width*cols;canvas.height=height*rows;
     const camera=new T.PerspectiveCamera(40,width/height,.003,25);
     render.setSize(width,height,false);
     const report=[];
     for(let n=0;n<cols*rows;n++){
       const cloud=n>=cols;
       const i=type==='habit'?n%3:type==='trial'?[0,1,1,0][n]:2;
       const build=type==='trial'?[155,526,897,1268][n]:seed;
       const {scene,center,size,wood,crown,ms,detail}=create(i,build);
       let aimArray,aim=center.clone(),d=1.86,zoom=1.0,yaw=cloud?2.68:.2,tilt=.07;
       if(type==='bark'){
         [yaw,tilt,zoom,...aimArray]=[[.25,.02,5,.04,.154,.002],[-.24,.21,7,-.252,.178,.015],[2.74,.1,7,-.007,.103,.011],[-.01,-.19,12,.061,.299,.025]][n];
         aim.set(...aimArray);d=1.5;
       }else if(type==='trunk'){
         [yaw,tilt,zoom,...aimArray]=[[.25,.12,1.87,-.52,.155,.11],[.18,.04,3.4,-.542,.157,.137],[3.36,-.09,2.42,-.5,.149,.15],[3.36,.11,5.5,-.496,.147,.133]][n];
         aim.set(...aimArray);d=1.35;
       }else if(type==='crown'){
         [yaw,tilt,zoom,...aimArray]=[[.32,-.04,6,-1.006,.44,.401],[.11,.02,12,-.202,.474,-.07],[3.32,.03,12,-.202,.474,-.07],[.02,-.24,20,.383,.678,.211]][n];
         aim.set(...aimArray);d=1.5;
       }else if(type==='trial'){
         [yaw,tilt,zoom]=[[.38,.13,6],[1.2,.27,5],[-1,.18,9],[2.36,-.1,8]][n];
         aim.set(0,.158,0);d=1.5;
       }else if(type==='shoot'){
         const a=detail?.userData?.study?.[n];
         if(a)aim.fromArray(a);
         d=.32;zoom=n%2===0?6:15;yaw=[.25,.82,2.8,1.65][n];tilt=[.13,.37,-.22,.19][n];
       }else if(type==='structure'){
         crown.visible=false;
         yaw=[.11,1.2,-1,3.1][n];zoom=n%2===0?1:3;
         if(zoom>1)aim.set(-.14,.2,.02);
       }else{
         d=Math.max(1.9,size.x*1.31);
         aim.y=.468;
       }
       camera.fov=360/Math.PI*Math.atan(Math.tan(20*Math.PI/180)/zoom);
       camera.updateProjectionMatrix();
       camera.position.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(d).add(aim);
       camera.lookAt(aim);
       strength.value=cloud?.08:.95;
       render.setClearColor(cloud?0xd6dedf:0xecece2);
       render.render(scene,camera);
       ctx.drawImage(render.domElement,n%cols*width,Math.floor(n/cols)*height);
       report.push([habits[i],build,render.info.render.triangles,Math.round(ms*10)/10]);
       crown.visible=wood.visible=true;
     }
     return [canvas.toDataURL('image/webp',.9).split(',')[1],report];
   };
 },{root,seed:Number(seed)});
 for(const type of series.split(',')){
   const [bytes,report]=await page.evaluate(type=>window.plate(type),type);
   await writeFile(dir+'/'+label+'-'+type+'.webp',Buffer.from(bytes,'base64'));
   console.log(label,type,JSON.stringify(report));
 }
 if(issues.length)throw Error(issues.slice(0,2).join('\n'));
}finally{await browser.close()}

