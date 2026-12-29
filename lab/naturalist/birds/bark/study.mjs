// Inspect the same generated trunk with an ordinary wildlife actor.
import {createRequire} from 'node:module';

import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='preview',sets='stance,hit',seed='203',out='/tmp/cajas-snag']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(seed))throw Error('Choose label and seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  const page=await browser.newPage();

  page.on('pageerror',console.error);
  if(process.env.SNAG_CONTROL){
    for(const file of ['birds.js','wildlife.js','avifauna/forest.js','avifauna/bough.js']){
      const body=await readFile(resolve(process.env.SNAG_CONTROL,file),'utf8');
      await page.route('**/flight/js/'+file+'*',route=>route.fulfill({contentType:'text/javascript',body}));
    }
  }
  await page.goto(root+'/lab/naturalist/birds/bark/study.mjs');
  await page.evaluate(async ({seed,shade})=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {createWildlife}=await import('/experiments/flight/js/wildlife.js');
    const {world,POND}=await import('/experiments/flight/js/bird-valley.js');
    const {trial}=await import('./trial.mjs');
    const source={T,createWildlife,world,POND};
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene();
    const key=new T.DirectionalLight(0xffe2b9,2.58);key.position.set(-4,6,-3.5);
    const sky=new T.HemisphereLight(0xcce2f1,0x94a49d,2.18);
    if(shade){key.color.set(0xdbf1ff);key.position.set(4,4,3);key.intensity=.62;sky.intensity=1.93;}
    scene.add(key,sky);
    const {GUIDE_IDS}=await import('/experiments/flight/js/birds.js');
    const rows=[64,65,66],sexes=rows.flatMap(id=>[id,id+.5]);
    const hit=(seconds,view=1)=>[view,seconds];
    const sets={
      stance:[rows,[1,2,3,4]],faces:[sexes,[5,6,7]],tail:[rows,[8,9,10]],
      hit:[rows,[.1,.25,.284,.333,.417,.65].map(t=>hit(t))],
      up:[rows,[1.12,1.20,1.25,1.3,1.35,1.49].map(t=>hit(t,17))],
      steps:[rows,[1.12,1.20,1.25,1.3,1.35,1.49].map(t=>hit(t,16))],
      drill:[rows,[.12,.25,.317,.333,.418,.549].map(t=>hit(t,15))],
      feet:[rows,[3,4,11,12]],rear:[sexes,[2,13,14]],pair:[sexes,[1,5,13]],
      colour:[sexes,[1,5,13,14]],press:[rows,[.1,.33,.47,.65].map(t=>hit(t,3))]
    };
    // yaw, elevation, vertical field, height above the support origin,
    // depth relative to bark. All lengths in units of full bird length.
    const cameras=[
      null,[1.56,.05,1.046,.246,.133],[-.63,.235,1.046,.246,.15],
      [1.281,-.17,.306,.183,.063],[-1.51,-.035,.312,.182,.056],
      [1.475,.144,.404,.533,.161],[-1.89,.107,.404,.531,.105],
      [2.177,-.04,.546,.331,.131],[1.5,.148,.486,-.062,.079],
      [.49,-.623,.493,-.068,.091],[-1.26,-.13,.366,-.107,.065],
      [.34,-.95,.363,.151,.071],[1.965,.372,.517,.215,.105],
      [-.104,.267,1.09,.234,.15],[1.886,.013,.91,.264,.096],
      [1.536,.045,.472,.531,.122],[1.48,-.1,.471,.223,.075],[1.56,.051,1.18,.279,.133]
    ];
    window.renderSet=name=>{
      const [records,views]=sets[name];
      const many=views.length>4;
      const w=many?203:views.length===3?360:338,h=many?282:views.length===3?242:328;
      const canvas=document.createElement('canvas'),cost=[];
      canvas.width=w*views.length;canvas.height=h*records.length;
      const ctx=canvas.getContext('2d');
      renderer.setSize(w,h,false);
      for(const [j,no] of records.entries()){
        const id=GUIDE_IDS[Math.floor(no)],v=no%1?1:0;
        const run=trial(source,id,v,seed);
        const {subject,bird,stem}=run;
        for(let k=0;k<21;k++)run.advance(1/60);
        const L=bird.sp.length,d=bird.sp.barkReach;
        let tick=0;
        if(Array.isArray(views[0]))run.start('peck');
        for(const [i,view] of views.entries()){
          const [n,t]=Array.isArray(view)?view:[view,0];
          while(tick<Math.round(60*t)){run.advance(1/60);tick++}
          const [yaw,pitch,r,y,z]=cameras[n];
          const focus=subject.position.clone().add(new T.Vector3(0,y*L,z*L-d));
          const span=r*L;
          const cam=new T.OrthographicCamera(-span*w/h*.5,span*w/h*.5,span*.5,-span*.5,.001,8);
          cam.position.copy(new T.Vector3(Math.sin(yaw),pitch,Math.cos(yaw)).normalize().multiplyScalar(2).add(focus));
          cam.lookAt(focus);
          scene.background=new T.Color(0xb3bcac);
          scene.add(subject,stem);
          renderer.render(scene,cam);
          const x=i*w,y0=j*h;
          ctx.drawImage(renderer.domElement,x,y0,w,h);
          const count=renderer.info.render;
          cost.push({id,v,act:bird.act,t:bird.actT,calls:count.calls,tri:count.triangles-stem.geometry.index.count/3});
          ctx.fillStyle='#e2e5dd';ctx.fillRect(x,y0,w,1);ctx.fillRect(x,y0,1,h);
          ctx.fillStyle='#213b34';ctx.fillRect(x,y0+h-19,w,19);
          ctx.fillStyle='#f2eddc';ctx.font='12px system-ui';
          ctx.fillText('0'+Math.floor(no)+(v?' b':' a')+'   '+bird.act+'   '+bird.actT.toFixed(3)+' s',x+7,y0+h-5);
        }
        scene.remove(subject,stem);run.dispose();
      }
      return {image:canvas.toDataURL('image/webp',.89).split(',')[1],cost};
    };
  },{seed:Number(seed),shade:!!process.env.SNAG_SHADE});
  for(const name of sets.split(',')){
    const {image,cost}=await page.evaluate(name=>window.renderSet(name),name);
    const path=resolve(out,label+'-'+name);
    await writeFile(path+'.webp',Buffer.from(image,'base64'));
    console.log(label,name,cost.length,cost.filter((_,k)=>k%(cost.length/3)===0).map(a=>[a.calls,a.tri]));
  }
}finally{await browser.close()}
