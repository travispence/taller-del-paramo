// First visible frame vs the next six. One unmodified specimen, one
// camera with three zoom levels and a readback to flush the GPU queue.
// Surface generation, submission and browser compositing are different.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [name='trial',out='.',order='culpeo,mountain-coati,mountain-paca,brocket']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:90000,args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
try{
  const page=await browser.newPage({viewport:{width:960,height:600}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))});
  await page.goto(root+'data/fauna/models.json');
  const rows=await page.evaluate(async({root,order})=>{
    const T=await import(root+'vendor/three.module.js');
    const {makeMammal}=await import(root+'js/llaviucu/fauna-mammals.js');
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    const gl=renderer.getContext(),sample=new Uint8Array(4);
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    renderer.setSize(960,600);
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1.6,.075,70000);
    const sun=new T.DirectionalLight(0xffedcf,2.3);
    sun.position.set(.75,1,.36);
    scene.add(new T.HemisphereLight(0xe2ebff,0x918579,2),sun,new T.AmbientLight(0xffffff,.15));
    const now=()=>performance.now(),draw=()=>{
      const start=now();
      renderer.render(scene,camera);
      gl.readPixels(480,300,1,1,gl.RGBA,gl.UNSIGNED_BYTE,sample);
      return +(now()-start).toFixed(2);
    };
    const rows=[],models=[];
    draw();draw();
    for(const id of order.split(',')){
      const start=now(),m=makeMammal(id,29);
      models.push(m);
      m.animate(.51,'Listening',0);
      const build=+(now()-start).toFixed(2);
      scene.add(m.group);
      for(const zoom of [1,6,24,1,24]){
        camera.zoom=zoom;
        camera.updateProjectionMatrix();
        const aim=m.portrait(new T.Vector3());
        camera.position.copy(aim).add(new T.Vector3(.36,.75,id==='culpeo'?10:7.8));
        camera.lookAt(aim);
        const first=draw(),warm=Array.from({length:6},draw).sort((a,b)=>a-b);
        rows.push({id,zoom,build,programs:renderer.info.programs.length,first,median:+((warm[2]+warm[3])*.5).toFixed(2),
          draws:renderer.info.render.calls,triangles:renderer.info.render.triangles});
      }
      scene.remove(m.group);
    }
    for(const m of models)m.dispose();
    renderer.dispose();
    return rows;
  },{root,order});
  if(errors.length)throw Error(errors.join('\n'));
  await writeFile(out+'/'+name+'-acquire.json',JSON.stringify(rows,null,1)+'\n');
  for(const r of rows)console.log(r.id,r.zoom,r.first,r.median,r.programs);
}finally{await browser.close();}
