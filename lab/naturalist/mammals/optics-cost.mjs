// Paired isolated subjects under a neutral sky. Use the same three
// magnifications and world-space targets before and after. The older
// providers are forced into their normal crowd and high portrait tiers,
// respectively. Keep the image and timings separate from the game runs.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const prefix=process.argv[2]??'isolation',selected=process.argv[3]?.split(',');
const origin='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796);
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
  for(const stage of process.argv[4]?[process.argv[4]]:['before','current']){
    const root=origin+(stage==='before'?'/before':'')+'/experiments/flight/';
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto(root+'data/fauna/models.json');
    const {rows,image}=await page.evaluate(async ({root,stage,selected})=>{
      const T=await import(root+'vendor/three.module.js');
      const {makeMammal}=await import(root+'js/llaviucu/fauna-mammals.js');
      const {createVisual}=await import(root+'js/fauna/visuals.js');
      const base=root+'data/fauna/',book=await (await fetch(base+'models.json')).json();
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      const gl=renderer.getContext(),sample=new Uint8Array(4);
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
      renderer.setSize(960,600);
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1.6,.075,70000);
      const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2);
      const sun=new T.DirectionalLight(0xffedcf,2.3);
      scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
      scene.background=new T.Color(0xd8dbd4);
      const specs=[
        // id, distance, body height, portrait aim x and y, seed
        ['culpeo',10,.3,.377,.45,1],['mountain-coati',5,.19,.17,.15,1],
        ['mountain-paca',4.4,.15,.19,.17,1],['brocket',7,.32,.34,.54,1],
        ['llama',23,.96,.7,1.54,2],['bear',24,.58,.69,.68,7],
        ['rabbit',7,.17,.13,.22,56],['deer',20,.74,.51,1.08,7],['horse',29,1.05,1.39,1.88,39],
      ];
      const chosen=specs.filter(([id])=>!selected||selected.includes(id));
      const sheet=document.createElement('canvas'),ctx=sheet.getContext('2d');
      const w=336,h=210;
      sheet.width=w*3;sheet.height=h*chosen.length;
      ctx.imageSmoothingQuality='high';
      const rows=[];
      function serial(){
        const t=performance.now();
        renderer.render(scene,camera);
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
        return +(performance.now()-t).toFixed(2);
      }
      for(const [i,[id,dist,by,x,y,seed]] of chosen.entries()){
        let state=3749;Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
        const valley=specs.slice(0,4).some(s=>s[0]===id);
        const member=id==='deer'?{sex:'female',age:'adult'}:undefined;
        const model=valley?makeMammal(id,seed):createVisual(book[id].providers[book[id].default],
          {base,seed,position:{x:0,y:0,z:0},heading:0,member,
          meshQuality:member||id==='rabbit'?'medium':'low',quality:'low',ground:()=>0,water:()=>null});
        await model.ready;
        const obj=valley?model.group:model.object;
        scene.add(obj);
        model.setTransform?.(0,0,0,0);
        model.setQuality?.('crowd',stage==='current'?350000:0);
        const tick=i=>valley?model.animate(i/60,'Listening',0):model.update(1/60);
        for(let k=0;k<28;k++)tick(k);
        const stats=[];
        sun.position.set(...(valley?[.75,1,.36]:[.36,1,-.75]));
        for(const [j,zoom] of [6,12,24].entries()){
          const v=[0,.35,.93][j];
          const aim=new T.Vector3(valley?x*v:0,by+v*(y-by),valley?0:-x*v);
          camera.position.set(...(valley?[.41,.16,1]:[1,.16,-.41])).normalize().multiplyScalar(dist).add(aim);
          camera.lookAt(aim);
          camera.fov=2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI;
          camera.updateProjectionMatrix();
          const first=serial();
          const median=Array.from({length:7},serial).sort((a,b)=>a-b)[3];
          stats.push({zoom,first,median,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
          ctx.drawImage(renderer.domElement,j*w,i*h,w,h);
        }
        const t0=performance.now();
        for(let i=28;i<148;i++)tick(i);
        rows.push({id,seed,update:+((performance.now()-t0)/120).toFixed(3),stats});
        model.dispose();
      }
      renderer.dispose();
      return {rows,image:sheet.toDataURL('image/webp',.93).split(',')[1]};
    },{root,stage,selected});
    if(errors.length)throw Error(errors.join('\n'));
    const name=prefix+'-'+stage;
    await writeFile(name+'.json',JSON.stringify(rows,null,2)+'\n');
    await writeFile(name+'.webp',Buffer.from(image,'base64'));
    console.log(stage,rows.map(r=>[r.id,r.stats.at(-1).triangles,r.stats.at(-1).median]));
    await page.close();
  }
}finally{await browser.close();}
