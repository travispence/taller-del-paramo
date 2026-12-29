// Private optical regression rig for real Cajas terrain. The only modified
// response is app.js in this Playwright context. Expose already-running
// objects, freeze the main clock, activate the existing páramo residents
// and draw its actual scenery. No changes to shipped code, saves or routes.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',id='rabbit',out='.',bearing='1.05',mode='watch',slot='0',motionZoom,motion,range]=process.argv.slice(2);
const name=resolve(out,stage+'-'+id+'-visit');
const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:55000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
let movie;
try{
  const page=await browser.newPage({viewport:{width:960,height:600},reducedMotion:motion==='on'?'no-preference':'reduce'});
  const errors=[];
  if(mode.endsWith('motion')){
    movie=spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-framerate',mode.includes('pull')?'30':'15','-vcodec','mjpeg','-i','pipe:0',
      '-an','-vcodec','libx264','-threads','2','-preset','veryfast','-crf','24','-pix_fmt','yuv420p','-movflags','+faststart','-y',name+'.mp4'],
      {stdio:['pipe','ignore','inherit']});
    await once(movie,'spawn');
    await page.exposeFunction('sendFrame',async data=>{
      if(!movie.stdin.write(Buffer.from(data,'base64')))await once(movie.stdin,'drain');
    });
  }
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('**/js/app.js*',async route=>{
    const r=await route.fetch();
    const body=(await r.text()).replace("Object.defineProperty(window,'cajasExplorer'",
      "window.bench={world,renderer,camera,scene,fauna}; Object.defineProperty(window,'cajasExplorer'");
    await route.fulfill({response:r,body});
  });
  await page.addInitScript(()=>{
    localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false}));
    let seed=82943;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
    window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
    const frame=requestAnimationFrame;
    window.requestAnimationFrame=fn=>fn.name==='animate'&&window.bench?-1:frame(fn);
  });
  await page.goto(url+'?watch=toreadora-stones',{waitUntil:'domcontentloaded',timeout:60000});
  await page.waitForFunction(()=>window.bench?.fauna&&window.cajasExplorer?.getState().ready,null,{timeout:70000});
  const result=await page.evaluate(async({id,slot,bearing,mode,motionZoom,range})=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const {world,renderer,camera,scene,fauna}=window.bench;
    const meadow=(await import('./js/photo-wildlife.js')).portraitMeadow;
    let state=17351;
    Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    // Arrive within activation distance of the existing páramo residents.
    const rabbit=id==='rabbit',deer=['doe','buck','fawn'].includes(id);
    const x0=deer?3047:rabbit?3025:6400,z0=deer?-2552:rabbit?-2540:3500;
    const origin=camera.position.clone().set(x0-58,world.sampleHeight(x0-58,z0)+1.63,z0);
    camera.position.copy(origin);
    camera.lookAt(x0,world.sampleHeight(x0,z0)+.7,z0);camera.updateMatrixWorld(true);
    const view={observer:origin,high:false,camera,studying:false,detail:'high',frameDt:1/30,reducedMotion:reduced};
    for(let j=0;j<3;j++)world.update(0,0,camera,true,0,null,null);
    await fauna.ready;
    fauna.update(1/30,view);
    const herd=()=>fauna.animals.filter(a=>a.rosterKey===(deer?'toreadora-deer':rabbit?'toreadora-rabbits':'mamamag-bear')&&a.providerId!=='placeholder'&&!a.loadError);
    for(let j=0;j<380&&herd().length<(deer?3:rabbit?2:1);j++)await new Promise(r=>setTimeout(r,40));
    const pack=herd(),a=deer?pack.find(o=>o.member?.role?.toLowerCase()===id):pack[slot];
    if(!a)throw Error('Resident unavailable '+JSON.stringify(fauna.diagnostics()));
    console.log(a.rosterKey,a.heading,a.x,a.z,a.seed);
    const stats=[],sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
    const w=380,h=237,distance=range||(deer?23:rabbit?8.6:24);
    sheet.width=4*w;sheet.height=4*h;
    ctx.imageSmoothingQuality='high';
    const commands=[];
    view.deferRoster=true;
    let tick=0;
    const grid=mode.includes('grid'),pull=mode.includes('pull'),rake=mode.includes('rake'),wash=mode.includes('wash'),full=mode.includes('full');
    const fixed=mode.endsWith('motion'),automatic=mode.startsWith('watch'),orbit=mode.includes('orbit'),study=mode.includes('detail')||orbit||rake||wash;
    // Hold the original vantage and let a free-play visit develop. A
    // late sheet shows several behaviour decisions beyond first contact.
    const follow=mode.includes('follow');
    let times;
    if(pull&&orbit)times=Array(16).fill(4.52);
    else if(pull&&fixed)times=Array.from({length:70},(_,i)=>3.6+i/30);
    else if(pull)times=Array.from({length:16},(_,i)=>4.36+i/15);
    else if(follow&&!fixed)times=[.25,2,4,6,8,9,10,11,12,13,14,15,16,18,20,22];
    else if(mode==='profile')times=[.28];
    else if(orbit)times=Array(16).fill(wash?4.73:rake||full?4.97:1.1);
    else if(wash||rake)times=Array.from({length:16},(_,i)=>(wash?4.2:4.36)+i*.0667);
    else if(fixed)times=Array.from({length:follow?286:automatic&&id==='fawn'?156:111},(_,i)=>(i+1)/15);
    else times=[.25,.52,.86,1.21,1.6,1.93,2.29,2.75,3.26,3.61,4.23,4.73,5.14,5.57,6.39,7.24];
    // Acquire the subject before the stroke so the live portrait
    // budget is active when a claw first touches the ground.
    const observed=pull&&!fixed?[.28]:pull?[.28,2.3,3,3.3,3.4,3.5]:[];
    const observations=[...observed,...times];
    for(const [idx,t] of observations.entries()){
      const j=idx-observed.length;
      while(tick<Math.round(t*30)){
        const command=automatic?null:deer?
          (tick===4?'graze':tick===103?'alert':tick===150?'walk':null):rabbit?
          (tick===86?'groom':tick===164?'alert':null):
          (tick===2?'sniff':tick===100?'manipulate':tick===174?'walk':null);
        if(command)commands.push([command,fauna.request(a,command)]);
        fauna.update(1/30,view);
        world.brush?.animals(fauna.animals,camera.position,1/30,reduced);tick++;
      }
      const theta=Number(bearing)+(grid?(j%4)*.132:orbit?j*Math.PI/8:0);
      const angle=a.heading+Math.PI/2-theta;
      const rad=grid?distance+(j>>2)*1.7:distance;
      const x=a.x+rad*Math.sin(angle),z=a.z-rad*Math.cos(angle);
      if(j<=0||(!fixed&&!(deer&&automatic)))camera.position.set(x,world.sampleHeight(x,z)+1.63,z);
      const focus=camera.position.clone().set(a.x,a.y+(deer?id==='fawn'?.38:.66:rabbit?.16:.54),a.z);
      const head=a.visual.attachment('head',focus.clone());
      const lip=a.visual.attachment('mouth',focus.clone());
      const zoom=deer||pull?(motionZoom||12):fixed||full||mode==='profile'?(motionZoom||(rabbit?12:6)):study?24:(rabbit?12:6);
      const aim=wash?head.clone():study&&!full?head.clone().lerp(lip,rabbit?.08:.21):focus;
      if(rake)aim.y=a.y+.218;
      if(pull){
        aim.copy(focus).addScaledVector(a.visual.animal.motion.fr.F,.52);
        aim.y=world.sampleHeight(aim.x,aim.z)+(fixed?.19:.145);
      }
      if(wash)aim.y-=.043;
      if(!fixed||j<=0||deer&&automatic)camera.lookAt(aim);
      if(deer)view.observer=camera.position;
      camera.fov=2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI;
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      fauna.update(0,view);
      const subject=meadow(camera,world,fauna);
      for(let n=0;n<(fixed&&j?1:3);n++)world.update(0,0,camera,reduced,0,null,subject);
      if(mode==='profile'){
        // One view and one pose. Separate the first draw of the meadow
        // from the cost of the skin and the transition to the lens.
        const gl=renderer.getContext(),pixel=new Uint8Array(4);
        const serial=()=>{
          const start=performance.now();
          renderer.render(scene,camera);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
          return +(performance.now()-start).toFixed(2);
        };
        for(const resident of fauna.animals)resident.visual.object.visible=false;
        for(const budget of [-1,0,350000,0,350000,50000,350000]){
          a.visual.object.visible=budget>=0;
          if(budget>=0)a.visual.setQuality('crowd',budget,reduced);
          const first=serial(),warm=Array.from({length:7},serial).sort((a,b)=>a-b)[3];
          const r=a.visual.animal.render;
          stats.push({zoom,budget,first,warm,programs:renderer.info.programs.length,
            draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
            eye:budget>=0&&r.eyes[0].visible,shells:budget>=0&&r.shells.visible?r.shells.geometry.instanceCount:0});
        }
        return {stats,commands,herd:pack.map(a=>[a.rosterKey,a.seed,a.providerId])};
      }
      if(j<0||follow&&fixed&&j<114)continue;
      renderer.render(scene,camera);
      if(fixed){
        if(!(j%5))stats.push({t,action:a.manual?.action??a.state,x:a.x,z:a.z,heading:a.heading});
        await window.sendFrame(renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]);
        continue;
      }
      const col=(j%4)*w,row=(j>>2)*h;
      ctx.drawImage(renderer.domElement,col,row,w,h);
      const clearance=Math.round((lip.y-world.sampleHeight(lip.x,lip.z))*1000);
      const label=a.manual?.action??a.state;
      ctx.fillStyle='rgba(17,24,17,.82)';ctx.fillRect(col,row+h-18,225,18);
      ctx.fillStyle='white';ctx.font='12px system-ui';
      ctx.fillText((orbit?theta.toFixed(2)+(grid?' / '+rad.toFixed(1)+' m ':' rad   '):t.toFixed(2)+' s   ')+zoom+'×   '+label+'   '+clearance+' mm',col+5,row+h-5);
      const feet=a.visual.animal.state.legs.map(l=>l.stance);
      const eye=a.visual.animal.render.eyes[0].visible;
      const stems=a.visual.object.getObjectByName('Raked stems'),litter=stems?.visible;
      let ends;
      if(pull&&litter){
        const vertices=stems.geometry.getAttribute('position');
        ends=[];
        for(let j=4;j<vertices.count;j+=5){
          const v=focus.clone().fromBufferAttribute(vertices,j).applyMatrix4(stems.matrixWorld).project(camera);
          ends.push([Math.round((1+v.x)*w/2),Math.round((1-v.y)*h/2)]);
        }
      }
      const claws=label==='manipulate'?a.visual.animal.motion.legs.slice(0,2).map(l=>{
        const p=l.jp[4];
        return {tip:Math.round(1000*(p.y-world.sampleHeight(p.x,p.z))),turf:world.canGraze(p.x,p.z)};
      }):undefined;
      stats.push({t,zoom,label,eye,acting:a.acting,clearance,feet,claws,litter,ends,xyz:[a.x,a.y,a.z],heading:a.heading,pitch:a.pitch,roll:a.roll});
    }
    return {stats,commands,herd:pack.map(a=>[a.rosterKey,a.seed,a.providerId]),sheet:sheet.toDataURL('image/webp',.84).split(',')[1]};
  },{id,slot:Number(slot),bearing,mode,motionZoom:Number(motionZoom),range:Number(range)});
  const {sheet,...metrics}=result;
  console.log(metrics.commands,metrics.herd,mode==='profile'?metrics.stats.map(i=>[i.budget,i.first,i.warm]):movie?metrics.stats.map(i=>i.action).filter((a,i,r)=>!i||a!==r[i-1]):metrics.stats.map(i=>i.clearance));
  if(movie){
    movie.stdin.end();
    const [code]=await once(movie,'close');
    if(code!==0)throw new Error('ffmpeg failed '+code);
  }else{
    if(sheet)await writeFile(name+'.webp',Buffer.from(sheet,'base64'));
    await writeFile(name+'.json',JSON.stringify(metrics));
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{movie?.stdin.end();await browser.close();}
