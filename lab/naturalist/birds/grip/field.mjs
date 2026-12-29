// Camera inspection of real Llaviucu sites and a journal bark study.
// The normal game update finishes first. A second render at the game's
// existing 24× FOV from a test-only tripod reveals the side against bark.
// The actors, vegetation, support, clock and weather are left in place.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

const [label='study',sites='fruit,nectar,bark',rng='82943',ticks='29',out='/tmp/cajas-bird-grip']=process.argv.slice(2);
if(!/^[\w-]+$/.test(label)||!/^\d+$/.test(rng))throw Error('Use a label and integer seed');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const seed=Number(rng),hz=24;
const dest=resolve(out);
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  for(const site of sites.split(',')){
    const bark=site==='bark'||site==='barred'||site==='powerful';
    if(!bark&&!['fruit','nectar'].includes(site))throw Error('Use fruit, nectar, bark, barred or powerful');
    const path=dest+'/'+label+'-'+site+'-'+rng;
    const page=await browser.newPage({viewport:{width:1032,height:672},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/js/app.js*',async route=>{
      const response=await route.fetch(),code=await response.text();
      const marker="Object.defineProperty(window,'cajasExplorer'";
      if(!code.includes(marker))throw Error('Missing game observability hook');
      await route.fulfill({response,body:code.replace(marker,
        'window.readPerch=()=>({camera,birds:wildlife.birds,scene,renderer,target:birdStudy?.target,world,THREE}); '+
        'window.openSnag=(id)=>prepareBirdCamera(birdById.get(id),()=>"journal tripod")(); '+marker)});
    });
    await page.addInitScript(({site,seed,hz})=>{
      localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false,soundCaptions:false}));
      Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
      window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
      const real=window.requestAnimationFrame.bind(window);
      let f=0,waiter;
      window.requestAnimationFrame=cb=>{
        if(cb.name==='animate'&&window.cajasExplorer){waiter=cb;return -1;}
        return real(cb);
      };
      window.toFrame=async end=>{
        while(f<end)await new Promise((done,fail)=>real(()=>{
          try{
            if(!waiter||document.hidden)throw Error('Game clock unavailable');
            const draw=waiter;waiter=null;
            draw(1000+(f++)*1000/hz);
            done();
          }catch(e){fail(e)}
        }));
      };
      window.inspectFeet=async views=>{
        const {camera,birds,renderer,scene,target,world,THREE}=window.readPerch();
        const bird=target??[...birds].find(b=>b.home.valley===site);
        if(!bird)throw Error('No target at '+site);
        const {model,pose,slot,act,mode,actT,heading,kind,variant}=bird;
        const group=model.group,sp=model.profile,L=sp.length;
        const c=renderer.domElement,s=document.createElement('canvas');
        s.width=c.width;s.height=c.height;
        const ctx=s.getContext('2d'),shots=[];
        const a=sp.barkReach??0;
        const v=(x,y,z)=>new THREE.Vector3(x,y,z);
        const legs=group.children.filter(o=>o.name==='Leg');
        const foot=group.localToWorld(v(0,a?sp.legHeight:0,-a));
        const pitch=+pose.bodyPitch.toFixed(5);
        const round=x=>+x.toFixed(6);
        const head=group.getObjectByName('Head');
        const eye=head.localToWorld(v(0,sp.head.up,-sp.head.forward));
        const tip=group.getObjectByName('Head').children[0],pos=tip.geometry.attributes.position;
        let ix=0;
        for(let i=1;i<pos.count;i++)if(pos.getZ(i)<pos.getZ(ix))ix=i;
        const contact=tip.getVertexPosition(ix,v(0,0,0)).applyMatrix4(tip.matrixWorld);
        const billGap=a?1000*(group.worldToLocal(contact.clone()).z+a):null;
        const feet=legs.map(l=>{
          const vertex=l.children[0],p=vertex.geometry.attributes.position;
          const local=group.matrixWorld.clone().invert().multiply(vertex.matrixWorld);
          const bb=new THREE.Box3();
          for(let i=0;i<p.count;i++)bb.expandByPoint(vertex.getVertexPosition(i,v(0,0,0)).applyMatrix4(local));
          return [bb.min.toArray().map(round),bb.max.toArray().map(round)];
        });
        for(const view of views){
          const [name,yaw,rise,width,focus]=view;
          const aim=focus==='face'?eye:focus==='profile'?
            group.localToWorld(v(0,model.restBodyY,a?-.025*L:.02*L)):foot;
          const lens=camera.clone();
          const range=L*width/(2*lens.aspect*Math.tan(lens.fov*Math.PI/360));
          const dir=v(Math.sin(yaw),rise,Math.cos(yaw)).normalize().applyQuaternion(group.getWorldQuaternion(new THREE.Quaternion()));
          lens.position.copy(aim).addScaledVector(dir,range);
          if(name==='ground')lens.position.y=Math.max(lens.position.y,world.sampleHeight(lens.position.x,lens.position.z)+.12);
          lens.lookAt(aim);lens.updateMatrixWorld(true);
          renderer.render(scene,lens);
          ctx.drawImage(c,0,0);
          const image=s.toDataURL('image/webp',.925).split(',')[1];
          shots.push({name,image,eye:lens.position.toArray().map(round),aim:aim.toArray().map(round),fov:lens.fov,
            calls:renderer.info.render.calls,tri:renderer.info.render.triangles});
        }
        return {f,kind,variant,mode,act,actT,pitch,heading,feet,billGap,shots};
      };
    },{site,seed,hz});
    try{
      await page.goto(root+'?watch=llaviucu-valley&site='+(bark?'fruit':site),{waitUntil:'domcontentloaded',timeout:120000});
      await page.bringToFront();
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:145000});
      const step=f=>page.evaluate(n=>window.toFrame(n),f);
      await step(12);
      await page.waitForTimeout(280);
      if(bark)await page.evaluate(id=>window.openSnag(id),({bark:'crimson-woodpecker',barred:'bar-bellied-woodpecker',powerful:'powerful-woodpecker'})[site]);
      else{
        await page.locator('#world-canvas').focus();
        await page.keyboard.press('p');
      }
      await step(15);
      await page.locator('#photo-shutter').waitFor({timeout:12000});
      await page.locator('[data-photo-zoom="24"]').evaluate(el=>el.click());
      const frames=ticks.split(',').map(Number);
      const log=[];
      const d=bark?.55:site==='fruit'?.42:.28;
      const views=[['profile',1.5,.075,1.44,'profile'],['left',1.36,.014,d],['right',-1.27,-.087,d],
        ['ground',.6,-1.8,d],['face',-1.94,.07,bark?.79:.68,'face'],
        ['opposite',-1.54,.18,1.32,'profile'],['other',-1.046,-.46,d*.84]];
      for(const f of frames){
        await step(f);
        const zoom=await page.locator('#photo-zoom-value').innerText();
        if(zoom!=='24×')throw Error('Invalid zoom '+zoom);
        const sample=await page.evaluate(a=>window.inspectFeet(a),views);
        for(const shot of sample.shots){
          await writeFile(path+'-'+f+'-'+shot.name+'.webp',Buffer.from(shot.image,'base64'));
          delete shot.image;
        }
        log.push(sample);
        console.log(label,site,f,sample.kind,sample.mode,sample.act,sample.actT,sample.billGap,sample.shots[0].fov);
      }
      await writeFile(path+'.json',JSON.stringify(log,null,1)+'\n');
      if(errors.length)throw Error(errors.join('\n'));
    }finally{await page.close()}
  }
}finally{await browser.close()}
