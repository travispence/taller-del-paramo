// Offline WebGL and canvas contact sheets from the actual Cajas generators.
// node plates.mjs before baseline [frog bee spider bat butterfly dragon skimmer caller lake fishing amph atlas]
// node plates.mjs live study [frog ...]. 1978a4e is the read-only reference.
// Expects the sibling game checkout and Playwright + local Chrome.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_PATH||'playwright');
const game=fileURLToPath(new URL('../../../../cajas-expedition/',import.meta.url));
const [mode='live',prefix='study',...selected]=process.argv.slice(2);
if(!['before','live'].includes(mode)||!/^[a-z0-9-]+$/.test(prefix))throw Error('Use before/live and a short label');
const names=selected.length?selected:['frog','bee','spider','bat','butterfly','dragon','lake','fishing','amph'];
const chrome=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--disable-gpu-shader-disk-cache','--disk-cache-size=7000000']});
try{
 const page=await chrome.newPage({viewport:{width:1200,height:600}});
 page.on('pageerror',e=>console.error(e.message));
 await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.hostname!=='studio.invalid')return route.abort();
   if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="en"><title>Study</title></html>'});
   if(!/^\/experiments\/flight\/(?:[\w-]+\/)+[\w.-]+\.m?js$/.test(u.pathname))return route.abort();
   const path=u.pathname.slice(1);
   const body=mode==='before'?execFileSync('git',['show','1978a4e:'+path],{cwd:game,maxBuffer:2000000}):await readFile(game+path);
   // Only in the isolated studio, expose the private static backdrop painter.
   return route.fulfill({contentType:'text/javascript',body:path.endsWith('/chorus.js')?body+'\nexport {pond}':body});
 });
 await page.goto('https://studio.invalid');
 const {sheets,report}=await page.evaluate(async names=>{
   const js='/experiments/flight/js/';
   const T=await import('/experiments/flight/vendor/three.module.js');
   const {makeValleyAnimal}=await import(js+'llaviucu/fauna-models.js');
   const {makeButterflies}=await import(js+'butterflies.js');
   const {makeSkimmer}=!(names.includes('dragon')||names.includes('skimmer'))?{}:await import(js+'close-up/field.js');
   const {perch}=!(names.includes('dragon')||names.includes('skimmer'))?{}:await import(js+'close-up/flight.mjs');
   const {dragonfly}=!(names.includes('dragon')||names.includes('skimmer'))?{}:await import(js+'close-up/plate.mjs');
   const {drawFish}=!names.includes('fishing')?{}:await import(js+'fishing/fish.js');
   const {drawLife}=!(names.includes('lake')||names.includes('atlas'))?{}:await import(js+'llaviucu/lake-life.js');
   const {lakeLife}=!(names.includes('lake')||names.includes('atlas'))?{}:await import(js+'llaviucu/lake-transect.js');
   const {drawAmphipod}=!(names.includes('lake')||names.includes('amph'))?{}:await import(js+'illincocha/amphipod.js');
   const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
   const w=440,h=326,sheets={},report={};
   renderer.setSize(w*2,h*2);
   const scene=new T.Scene(),hemi=new T.HemisphereLight(0xc8dcdf,0x655638,2),sun=new T.DirectionalLight(0xffe2b0,2.3);
   sun.position.set(.54,.8,.42);
   scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
   const opts={
     frog:['zurucucho-frog',.067,[0,.014,0],'Resting','Watching'],
     bee:['red-bumblebee',.024,[0,0,0],'Visiting flowers','In flight'],
     bat:['tailless-bat',.285,[0,0,0],'Hovering','In flight'],
     spider:['priscula',.043,[0,0,0],'Hanging','Testing silk'],
     butterfly:['butterfly',.154,[0,0,0]],
     dragon:['dragon',.146,[-.023,.017,0]],
     skimmer:['dragon',.043,[.003,.015,0]]
   };
   for(const name of names){
     const sheet=document.createElement('canvas'),c=sheet.getContext('2d');
     sheet.width=w*3;sheet.height=h*(name==='lake'?3:2);
     c.fillStyle='#334642';c.fillRect(0,0,sheet.width,sheet.height);
     if(name==='caller'){
       sheet.width=1140;sheet.height=650;
       const {pond}=await import(js+'close-up/chorus.js');
       pond(c,sheet.width,sheet.height);
     }else if(name==='atlas'){
       // Match the six areas published by lake-guide.js. Leave a clear
       // gutter on all sides so adjacent subjects cannot leak into view.
       sheet.width=1920;sheet.height=1280;
       const t=1.92,actors=lakeLife(t);
       const tiles=[
         ['helicopsyche',5.18,.04,0,.64],
         ['andesiops',5.18,-.41,-6.4,1.1],
         ['plant:potamogeton-paramoanus',5.2,0,0,0],
         ['daphnia',5.36,-.26,-.22,-.08],
         ['bosmina',5.35,.076,.16,0],
         ['boeckella',5.21,.50,.65,0],
       ];
       for(const [i,[id,size,angle,x,y]] of tiles.entries()){
         const actor=actors.find(p=>p.id===id);
         c.save();c.translate((i%3+.5)*640,(Math.floor(i/3)+.5)*640);
         c.scale(size,size);c.translate(x,y);
         drawLife(c,{...actor,angle,w:100,h:100},t);
         c.restore();
       }
       const pixels=c.getImageData(0,0,1920,1280).data;
       for(let y=0;y<1280;y++)for(let x=0;x<1920;x++){
         if((x%640<3||x%640>636||y%640<3||y%640>636)&&pixels[(y*1920+x)*4+3])
           throw Error('Crop overlap at '+x+','+y);
       }
     }else if(name==='amph'){
       const poses=[[-1,0,.43],[-.68,0,.68],[0,0,.71],[.49,0,1.06],[1,1,1.29],[1,.87,1.58]];
       for(const [i,[turn,swim,time]] of poses.entries()){
         c.save();c.translate((i%3+.5)*w,(Math.floor(i/3)+.5)*h);
         c.beginPath();c.rect(-w/2,-h/2,w-1,h-1);c.clip();
         const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#729688');g.addColorStop(1,'#315650');
         c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
         const size=[49,61,77,61,43,86][i];c.scale(size,size);
         c.translate(i===5?-1.49:-.31*turn,-.83);
         drawAmphipod(c,time,swim,false,turn);c.restore();
       }
     }else if(name==='fishing'){
       for(let i=0;i<6;i++){
         c.save();c.translate((i%3+.5)*w,(Math.floor(i/3)+.5)*h);
         c.beginPath();c.rect(-w/2,-h/2,w-1,h-1);c.clip();
         const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#798e85');g.addColorStop(1,'#2d605d');
         c.fillStyle=g;c.fillRect(-w/2,-h/2,w,h);
         const close=i>=3;
         drawFish(c,['rainbow','brown','catfish'][i%3],close?293:0,0,close?990:388,close?4.68:1.28,close?-.025:.031);
         c.restore();
       }
     }else if(name==='lake'){
       const t=1.92;
       for(const [i,p] of [...lakeLife(t),{id:'amphipod'}].entries()){
         c.save();c.translate((i%3+.5)*w,(Math.floor(i/3)+.5)*h);
         const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#5c9084');g.addColorStop(1,'#284e47');
         c.fillStyle=g;c.fillRect(-w/2,-h/2,w-1,h-1);
         if(p.id==='amphipod'){c.scale(39,39);c.translate(.52,-.87);drawAmphipod(c,t,.4);}
         else{
           const size=Math.min(w*.81/p.w,h*.82/p.h);c.scale(size,size);
           drawLife(c,{...p,angle:0},t);
         }
         c.restore();
       }
     }else{
       const [id,fovHeight,centre,rest,active]=opts[name];
       const views=[[.66,.41,.43,1],[.01,.088,.43,1],[.14,1.43,.43,1],[1.52,.17,4.43,607],[-.56,.65,4.53,997],[.92,.29,.55,1]];
       if(name==='butterfly')views.splice(0,6,[.12,1.41,.1,1],[1.42,.47,.35,2],[.3,.69,.6,3],[.32,.59,1.2,4],[.8,.24,.65,1],[.62,.09,.7,1]);
       if(name==='bat')views.splice(0,6,[1.4,.49,0,1],[0,.4,.04,1],[1.52,1.35,.066,1],[1.51,-.29,.51,69],[.68,1.2,1.32,972],[.19,.08,.38,1]);
       if(name==='skimmer')views.splice(0,6,[.09,.04,.43,1],[1.52,.02,.43,1],[.14,1.41,.43,1],[.47,.12,.31,1],[-.21,.41,.52,1],[.75,.16,.43,1]);
       if(name==='spider')views[5]=[.35,.29,.45,1];
       for(const [i,[az,el,t,seed]] of views.entries()){
         const cloudy=i===3||i===4, action=cloudy?active:rest;
         if(name==='dragon'&&i>=4){
           c.save();c.translate((i%3+.5)*w,h*1.5);
           dragonfly(c,{x:69,y:118,flying:i===4?1:0,pitch:0,facing:1},t,1.59);c.restore();continue;
         }
         let rig;
         if(name==='butterfly'){
           [rig]=makeButterflies(1);rig.fold(i===0?.12:.42+.23*Math.sin(t*10),seed-1,true,i===5?1:0);
         }else if(id==='dragon'){
           rig=makeSkimmer();rig.pose({dragon:{...perch,pitch:0,flying:i===3?1:0,facing:1},t,elapsed:0,conceal:0,midgeVisible:false},{midges:0},null);
         }else{
           rig=makeValleyAnimal(id,seed);
           rig.animate(t,action,.8,cloudy?0:1);
         }
         if(name==='skimmer')rig.group=rig.root;
         scene.add(rig.group);
         hemi.intensity=cloudy?3:2;sun.intensity=cloudy?.25:2.3;
         scene.background=new T.Color(cloudy?0x73807d:0x334842);
         const look=new T.Vector3(...centre);
         if(name==='skimmer'&&i===4)look.x=-.051;
         const close=i===5;
         if(close){
           if(name==='frog')look.set(.015,.018,0);
           if(name==='bee')look.set(.005,0,0);
           if(name==='skimmer')look.set(.015,.018,0);
           if(name==='bat')look.set(.016,0,0);
           if(name==='butterfly')look.set(0,0,-.01);
         }
         const camera=new T.PerspectiveCamera(16,w/h,.001,8);
         const focus=close?({frog:.50,bee:.59,spider:.23,bat:.235,butterfly:.46}[name]??.51):1;
         camera.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
           .multiplyScalar(fovHeight*focus/(2*Math.tan(8*Math.PI/180))).add(look);
         camera.lookAt(look);
         renderer.render(scene,camera);
         if(i===0)report[name]=[renderer.info.render.triangles,renderer.info.render.calls];
         c.imageSmoothingQuality='high';
         c.drawImage(renderer.domElement,(i%3)*w,Math.floor(i/3)*h,w-1,h-1);
         rig.group.removeFromParent();rig.dispose?.();
       }
     }
     sheets[name]=sheet.toDataURL('image/webp',.92).split(',')[1];
   }
   renderer.dispose();
   return {sheets,report};
 },names);
 for(const [name,data] of Object.entries(sheets))await writeFile(new URL(prefix+'-'+name+'.webp',import.meta.url),Buffer.from(data,'base64'));
 console.log(prefix,report);
}finally{await chrome.close();}
