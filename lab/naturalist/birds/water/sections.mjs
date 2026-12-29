// The same bird, scheduler and surfaces as in pond.mjs, viewed broadside
// and in section. The translucent lower fill is a datum, not a lake render.
import {createRequire} from 'node:module';
import {comparison} from './control.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [label='preview',sets='body,dive,bill,dabble,feed',seed='203',out='/tmp/cajas-water']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(seed))throw Error('Choose label and seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796);
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  const page=await browser.newPage();
  await comparison(page);
  page.on('pageerror',console.error);
  await page.goto(root+'/lab/naturalist/birds/water/sections.mjs');
  await page.evaluate(async seed=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {createWildlife}=await import('/experiments/flight/js/wildlife.js');
    const {world,POND}=await import('/experiments/flight/js/bird-valley.js');
    const {trial,station,swimmers,shore}=await import('./pond.mjs');
    const source={T,createWildlife,world,POND};
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const scene=new T.Scene();
    const key=new T.DirectionalLight(0xffe2b9,2.58);key.position.set(-4,6,-3.5);
    const sky=new T.HemisphereLight(0xcce2f1,0x94a49d,2.18);
    scene.add(key,sky);
    const divers=['grebe','andean-duck','andean-coot'];
    const dabblers=['teal','yellow-billed-pintail'];
    const variants=['andean-duck','andean-duck.1','andean-coot','andean-coot.1','andean-coot.2'];
    const face=[['swim',.77,'face'],['swim',.77,'beak'],['swim',.77,'wing']];
    const views=[['swim',.86],['preen',1.02],['rest',2.2],['swim',1.36,'rear']];
    const bank=[['look',.52],['look',1.6,'face'],['forage',.7],['peck',.72]];
    const series=(act,values,name)=>values.map(t=>[act,t,name]);
    const all={
      body:[swimmers,views],var:[variants,views],bill:[swimmers,face],shields:[variants,face],
      dive:[divers,series('dive',[.033,.117,.183,.233,.30,.367,.417])],
      rise:[divers,series('surface',[.267,.333,.4,.467,.517,.60])],
      dabble:[dabblers,series('dabble',[.233,.466,.75,1.47,2.3,3.77],'deep')],
      paddle:[swimmers,series('swim',[1,1.15,1.3,1.45],'under')],
      feet:[swimmers,series('swim',[.84,.96,1.09,1.22],'feet')],
      shore:[shore,bank],
      strike:[shore,series('peck',[.15,.34,.455,.63,.81,.98],'beat')],
      ankles:[shore,[['look',.7,'ankle'],['forage',.45,'ankle'],['forage',.516,'ankle'],['peck',.225,'ankle']]],
      feed:[shore,series('peck',[.333,.433,.55,.625,.733,.85])],
      steps:[shore,series('forage',[.33,.4,.467,.533,.6])],
      tucked:[swimmers,[['preen',.168,'preen'],['preen',.437,'preen'],['rest',.5,'rear'],['rest',1.27,'wing']]],
      groom:[swimmers,series('preen',[.68,.89,1.15,1.38],'preen')],
      look:[shore,face.map(([,t,c])=>['look',t,c])],
      wake:[swimmers,series('swim',[.88,1,1.25,1.47])],
    };
    window.renderSet=name=>{
      const [records,frames]=all[name],count=frames.length;
      const w=count<4?422:count<6?326:258,h=count<4?242:name==='dive'?326:name==='rise'?264:count<6?240:212;
      const canvas=document.createElement('canvas');
      canvas.width=w*count;canvas.height=h*records.length;
      const ctx=canvas.getContext('2d'),capture=[];
      renderer.setSize(w,h,false);
      for(const [j,record] of records.entries()){
        const [id,v]=record.split('.');
        for(const [i,[choice,slice,view]] of frames.entries()){
          const period={'night-heron':.94,'spotted-sandpiper':.52,'bairds-sandpiper':.61,'andean-snipe':.88,lapwing:.51};
          const time=view==='beat'?slice*period[id]:slice;
          const act=id==='gull'&&choice==='rest'?'preen':choice;
          const run=trial(source,id,Number(v??0),seed);
          const {bird:b,subject,reference}=run,sp=b.sp;
          if(!run.life.behaviours(b).some(a=>a.id===act)&&act!=='surface'){
            run.dispose();
            continue;
          }
          for(let k=0;k<24;k++)run.advance(1/60);
          if(act==='surface'){
            run.start('dive');
            for(let k=0;k<37;k++)run.advance(1/60);
          }
          run.start(act);
          for(let k=0;k<Math.round(time*60);k++)run.advance(1/60);
          const observation=station(T,run);
          capture.push({record,act,time,view,...observation});
          const L=b.sp.length,level=reference();
          const centre=new T.Vector3(b.x,level,b.z);
          const water=swimmers.includes(id);
          const profile=!view||view==='beat'||view==='deep'||view==='ankle',foot=view==='feet';
          let span=L*(view==='deep'?1.72:act==='dive'||act==='surface'?1.65:1.42),yaw=-Math.PI/2,elevation=0;
          if(view==='face'||view==='beak'){
            const {up,forward,r}=sp.head;
            const head=subject.getObjectByName('Head');
            centre.copy(head.localToWorld(new T.Vector3(0,up,-forward-.47*r)));
            span=5.6*r;
            yaw=(view==='beak'?.59:-1.37)-head.rotation.y;elevation=view==='beak'?.28:.08;
          }else if(view==='rear'){
            centre.y+=L*.106;
            yaw=2.18;elevation=.389;
          }else if(view==='ankle'){
            centre.y+=sp.legHeight*.45;
            span=Math.max(sp.legHeight*2.12,L*.632);
          }else if(view==='under'||foot){
            centre.y+=L*(foot?-.121:.050);
            if(foot)centre.add(new T.Vector3(0,0,sp.body[2]*(id==='grebe'?.81:.44)).applyQuaternion(subject.quaternion));
            yaw=foot?2.62:-1.594;elevation=foot?-.523:-.35;
            if(foot)span=L*(id==='grebe'?1.11:.92);
          }else if(view==='wing'){
            centre.y+=water?L*.065:.37*L;
            yaw=1.637;elevation=.596;span=.92*L;
          }else if(view==='preen'){
            yaw=b.aux.side<0?1.78:-1.78;elevation=.35;centre.y+=L*.146;span=L*1.05;
          }else if(water){
            centre.y+=L*(view==='deep'?-.036:act==='dive'?-.34:act==='surface'?-.096:.15);
          }else{
            span=L*1.71;
            centre.y+=.42*L;
          }
          const camera=new T.OrthographicCamera(-span/2,span/2,span*h/w/2,-span*h/w/2,.001,8);
          camera.position.copy(new T.Vector3(Math.sin(yaw)*Math.cos(elevation),Math.sin(elevation),-Math.cos(yaw)*Math.cos(elevation))
            .applyQuaternion(subject.quaternion)).multiplyScalar(1.6).add(centre);
          camera.lookAt(centre);
          scene.add(subject);
          scene.background=new T.Color(foot||view==='under'?0x97b7bb:water?0xc9c9bb:0xc7baa2);
          renderer.render(scene,camera);
          const x=i*w,y=j*h;
          ctx.drawImage(renderer.domElement,x,y,w,h);
          if(profile){
            ctx.save();
            ctx.beginPath();
            ctx.rect(x,y,w,h);
            ctx.clip();
            ctx.beginPath();
            for(let u=0;u<=32;u++){
              const d=span*(.5-u/32);
              const z=reference(b.x+d*Math.sin(b.heading),b.z-d*Math.cos(b.heading));
              ctx.lineTo(x+w*u/32,y+h/2+(centre.y-z)*w/span);
            }
            ctx.strokeStyle=water?'rgba(216,249,247,.83)':'rgba(78,58,43,.7)';
            ctx.lineWidth=1.45;
            ctx.stroke();
            ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();
            ctx.fillStyle=water?'rgba(26,115,135,.285)':'rgba(89,76,48,.39)';
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle='#e2e5dd';ctx.fillRect(x,y,w,1);ctx.fillRect(x,y,1,h);
          ctx.fillStyle='#223839';ctx.font='bold 12px system-ui';
          ctx.fillText(record.replaceAll('-',' ')+(view&&view!=='deep'&&view!=='beat'?' · '+view:' · '+act)+' '+time.toFixed(2)+'s',x+10,y+17);
          scene.remove(subject);run.dispose();
        }
      }
      return {image:canvas.toDataURL('image/webp',.938).split(',')[1],capture};
    };
  },Number(seed));
  for(const name of sets.split(',')){
    const {image,capture}=await page.evaluate(name=>window.renderSet(name),name);
    const path=resolve(out,label+'-'+name);
    await writeFile(path+'.webp',Buffer.from(image,'base64'));
    await writeFile(path+'.json',JSON.stringify(capture)+'\n');
    console.log(label,name,capture.length);
  }
}finally{await browser.close()}
