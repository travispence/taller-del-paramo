// Private optical regression rig for real Cajas terrain. The only modified
// response is app.js in this Playwright context. Expose already-running
// objects, freeze the main clock, activate the existing Luspa herd
// and draw its actual scenery. No changes to shipped code, saves or routes.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {resolve} from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='current',list='0',out='.',bearing='.25',mode='wide']=process.argv.slice(2);
const name=resolve(out,stage+'-luspa-'+list);
const url='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:55000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
let movie;
try{
  const page=await browser.newPage({viewport:{width:960,height:600},reducedMotion:'reduce'});
  const errors=[];
  if(mode==='motion'){
    movie=spawn('ffmpeg',['-loglevel','error','-f','image2pipe','-framerate','15','-vcodec','mjpeg','-i','pipe:0',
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
  const result=await page.evaluate(async({slot,bearing,mode})=>{
    const {world,renderer,camera,scene,fauna}=window.bench;
    const meadow=(await import('./js/photo-wildlife.js')).portraitMeadow;
    let state=17351;
    Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    // Arrive within activation distance of the existing Luspa herd.
    const origin=camera.position.clone().set(-1936,world.sampleHeight(-1936,30)+1.63,30);
    camera.position.copy(origin);
    camera.lookAt(-1900,world.sampleHeight(-1900,30)+.86,30);camera.updateMatrixWorld(true);
    const view={observer:origin,high:false,camera,studying:false,detail:'high',frameDt:1/30};
    for(let j=0;j<3;j++)world.update(0,0,camera,true,0,null,null);
    await fauna.ready;
    for(let j=0;j<36;j++)fauna.update(1/30,view);
    const herd=()=>fauna.animals.filter(a=>a.rosterKey==='luspa-llamas'&&a.providerId!=='placeholder'&&!a.loadError);
    for(let j=0;j<180&&herd().length<3;j++)await new Promise(r=>setTimeout(r,40));
    const pack=herd();
    const a=pack[slot];
    if(!a)throw Error('Herd unavailable '+JSON.stringify(fauna.diagnostics()));
    const stats=[],sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
    const w=380,h=237,distance=21;
    sheet.width=4*w;sheet.height=4*h;
    ctx.imageSmoothingQuality='high';
    const commands=[];
    view.deferRoster=true;
    let tick=0;
    const fixed=mode==='motion';
    const times=fixed?Array.from({length:94},(_,i)=>(i+1)/15):[.2,.45,.72,1,1.48,1.98,2.46,2.9,3.47,3.78,4.08,4.44,4.78,5.16,5.69,6.12];
    for(const [j,t] of times.entries()){
      while(tick<Math.round(t*30)){
        const command=tick===7?'graze':tick===97?'alert':tick===126?'walk':null;
        if(command)commands.push([command,fauna.request(a,command)]);
        fauna.update(1/30,view);tick++;
      }
      const angle=a.heading+Math.PI/2-Number(bearing);
      const x=a.x+distance*Math.sin(angle),z=a.z-distance*Math.cos(angle);
      if(!fixed||!j)camera.position.set(x,world.sampleHeight(x,z)+1.63,z);
      const focus=camera.position.clone().set(a.x,a.y+.91,a.z);
      const head=a.visual.attachment('head',focus.clone());
      const lip=a.visual.attachment('mouth',focus.clone());
      const zoom=fixed?6:mode==='detail'&&j>=4&&j<11?24:j<4||j>10?6:12;
      if(!fixed||!j)camera.lookAt(j>=4&&j<8?lip.clone().lerp(head,.61):j>=8&&j<11?head:focus);
      camera.fov=2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI;
      camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      fauna.update(0,view);
      const subject=meadow(camera,world,fauna);
      for(let n=0;n<(fixed&&j?1:3);n++)world.update(0,0,camera,true,0,null,subject);
      renderer.render(scene,camera);
      if(fixed){
        await window.sendFrame(renderer.domElement.toDataURL('image/jpeg',.92).split(',')[1]);
        continue;
      }
      const col=(j%4)*w,row=(j>>2)*h;
      ctx.drawImage(renderer.domElement,col,row,w,h);
      const clearance=Math.round((lip.y-world.sampleHeight(lip.x,lip.z))*1000);
      const label=a.manual?.action??a.state;
      ctx.fillStyle='rgba(17,24,17,.82)';ctx.fillRect(col,row+h-18,225,18);
      ctx.fillStyle='white';ctx.font='12px system-ui';
      ctx.fillText(t.toFixed(2)+' s   '+zoom+'×   '+label+'   '+clearance+' mm',col+5,row+h-5);
      const legs=a.visual.object.getObjectByName('Llama legs');
      const pos=legs.geometry.attributes.position,feet=[Infinity,Infinity,Infinity,Infinity];
      const pt=head.clone();
      for(let k=0;k<pos.count;k++){
        pt.fromBufferAttribute(pos,k).applyMatrix4(legs.matrixWorld);
        const foot=Math.floor(k*4/pos.count);
        feet[foot]=Math.min(feet[foot],Math.round((pt.y-world.sampleHeight(pt.x,pt.z))*1000));
      }
      stats.push({t,zoom,label,clearance,feet,xyz:[a.x,a.y,a.z],heading:a.heading,pitch:a.pitch,roll:a.roll});
    }
    return {stats,commands,herd:pack.map(a=>[a.rosterKey,a.seed,a.providerId]),sheet:sheet.toDataURL('image/webp',.84).split(',')[1]};
  },{slot:Number(list),bearing,mode});
  const {sheet,...metrics}=result;
  console.log(metrics.commands,metrics.herd,metrics.stats.map(i=>i.clearance));
  if(movie){
    movie.stdin.end();
    const [code]=await once(movie,'close');
    if(code!==0)throw new Error('ffmpeg failed '+code);
  }else{
    await writeFile(name+'.webp',Buffer.from(sheet,'base64'));
    await writeFile(name+'.json',JSON.stringify(metrics));
  }
  if(errors.length)throw Error(errors.join('\n'));
}finally{movie?.stdin.end();await browser.close();}
