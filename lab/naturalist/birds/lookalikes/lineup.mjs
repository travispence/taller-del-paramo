// Fixed-distance field identification trials. The bird remains in metres.
// Cropping the centre with setViewOffset keeps the lens and pixel pitch of
// the original 1280 × 800 sensor. Each row receives the same sun and sky.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {homedir} from 'node:os';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [name='trial',seed='1',requests='sun,shade,flight',output='/tmp/cajas-finch',paired]=process.argv.slice(2);
if(!/^[\w-]+$/.test(name)||!/^\d+$/.test(seed))throw Error('Use a label and integer for the card order');
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796);
if(paired&&!/^\d+$/.test(paired))throw Error('Optional second order must be an integer');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  const page=await browser.newPage();
  page.on('pageerror',console.error);
  await page.goto(root+'/lab/naturalist/birds/lookalikes/lineup.mjs');
  await page.evaluate(async ()=>{
    const T=await import('/experiments/flight/vendor/three.module.js');
    const B=await import('/experiments/flight/js/birds.js');
    const ids=[83,84,85,86,87,88,89,90,110,111,136,137,138];
    const birds=ids.flatMap(n=>Array.from({length:n>135?2:1},(_,v)=>({n,v,id:B.GUIDE_IDS[n]})));
    const original=birds.slice();
    window.cardOrder=seed=>{
      birds.splice(0,birds.length,...original);
      if(seed){
        for(let i=birds.length-1;i>0;i--){
          seed=(Math.imul(seed,1664525)+1013904223)>>>0;
          const j=Math.floor((i+1)*seed/4294967296);
          [birds[i],birds[j]]=[birds[j],birds[i]];
        }
      }
      return birds.map(({id,n,v},i)=>[i+1,n,id,n>135?(v?'F':'M'):''].join('\t')).join('\n')+'\n';
    };
    const scene=new T.Scene();
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const sun=new T.DirectionalLight(0xffe2bb,2.3);sun.position.set(-38,60,-40);
    const sky=new T.HemisphereLight(0xc5d6ef,0x776e44,2);
    scene.add(sun,sky,new T.AmbientLight(0xffffff,.15));
    window.drawTrial=name=>{
      const shade=['shade','flight','cloud'].includes(name),flight=['flight','overhead'].includes(name);
      const close=['portrait','cloud'].includes(name),zoom=close?24:12;
      const w=close?387:292,h=close?248:172;
      const yaw=flight?.43:shade?2.12:-1.41;
      const elev=flight?(shade?-1.04:1.32):shade?.32:.077;
      const camera=new T.PerspectiveCamera(2*Math.atan(Math.tan(28.4*Math.PI/180)/zoom)*180/Math.PI,1.6,.05,40);
      camera.setViewOffset(1280,800,(1280-w)/2,(800-h)/2,w,h);
      scene.background=new T.Color(shade?0x9badab:0xb4b89e);
      sun.intensity=shade?.6:2.33;sky.intensity=shade?2.74:2.06;
      const canvas=document.createElement('canvas');
      canvas.width=w*4;canvas.height=h*4;
      const ctx=canvas.getContext('2d');
      const stats=[];
      renderer.setSize(w,h,false);
      for(const [i,{id,n,v}] of birds.entries()){
        const bird=B.createBird(id,v,undefined,shade?471:203);
        const pose=B.neutralPose();
        Object.assign(pose,flight?{bodyPitch:.075,fold:0,wingPhase:.48,flapAmp:.52,legTuck:1,tailSpread:.4}:
          {bodyPitch:bird.profile.stance,perch:+(bird.profile.brain==='percher'),crouch:.15,headYaw:shade?-.38:.08});
        bird.apply(pose);
        const group=bird.group;
        group.updateMatrixWorld(true);
        const centre=new T.Vector3(0,bird.restBodyY,0);
        // Centre the visible adult by its extremities. Do not fit its size.
        const box=new T.Box3();
        group.traverseVisible(m=>{
          if(!m.isMesh)return;
          const p=new T.Vector3();
          for(let j=0;j<m.geometry.attributes.position.count;j++)box.expandByPoint(m.getVertexPosition(j,p).applyMatrix4(m.matrixWorld));
        });
        box.getCenter(centre);
        camera.position.set(Math.sin(yaw)*Math.cos(elev),Math.sin(elev),-Math.cos(yaw)*Math.cos(elev)).multiplyScalar(8.5).add(centre);
        camera.lookAt(centre);
        scene.add(group);renderer.render(scene,camera);
        const x=(i%4)*w,y=Math.floor(i/4)*h;
        ctx.drawImage(renderer.domElement,x,y,w,h);
        ctx.fillStyle=shade?'#dce4da':'#e2e4d0';ctx.fillRect(x,y,w,1);ctx.fillRect(x,y,1,h);
        ctx.font='bold 15px system-ui';ctx.fillStyle='#182e2b';
        ctx.fillText(String(i+1).padStart(2,'0'),x+10,y+21);
        stats.push([n,v,renderer.info.render.calls,renderer.info.render.triangles]);
        scene.remove(group);
      }
      return {data:canvas.toDataURL('image/webp',.94).split(',')[1],stats};
    };
  });
  for(const [label,keySeed] of (paired?[[name,seed],[name+'-matched',paired]]:[[name,seed]])){
    const key=await page.evaluate(n=>window.cardOrder(n),Number(keySeed));
    const base=resolve(output,label);
    await writeFile(base+'.tsv',key);
    for(const view of requests.split(',')){
      const {data,stats}=await page.evaluate(label=>window.drawTrial(label),view);
      await writeFile(base+'-'+view+'.webp',Buffer.from(data,'base64'));
      await writeFile(base+'-'+view+'.json',JSON.stringify(stats));
      console.log(label,view,stats.length);
    }
  }
}finally{await browser.close()}
