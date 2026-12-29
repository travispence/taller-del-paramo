// Exercise a real multisampled drawing buffer. Slightly offset top edge
// catches a vertically inverted crop. Resize, occlude, release during read.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--use-angle=metal']});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_'))errors.push(m.text());});
  await page.goto('http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/js/camera-meter.js');
  const checks=await page.evaluate(async()=>{
    const T=await import('../vendor/three.module.js');
    const {createCameraMeter}=await import('./camera-meter.js');
    const {inspectFrame,viewfinderCandidates}=await import('./photo-wildlife.js');
    const check=(value,label)=>{if(!value)throw Error(label);};
    const results=[];
    for(const antialias of [false,true]){
      const renderer=new T.WebGLRenderer({antialias});
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,1,.05,100);
      const target=new T.Mesh(new T.SphereGeometry(.29,32,24),new T.MeshBasicMaterial({color:0xecd99c}));
      target.position.set(-.067,.33,-3);
      scene.add(target);
      const cover=new T.Mesh(new T.PlaneGeometry(.85,.84),new T.MeshBasicMaterial({color:0x482911}));
      scene.add(cover);
      const meter=createCameraMeter(renderer);
      const subject={objects:[target],species:{id:'test'},center:target.position.clone(),radius:.3};
      const redraw=()=>renderer.render(scene,camera);
      const frame={x:.05,y:.122,width:.82,height:.731};
      for(const [width,height] of [[1280,800],[390,844]]){
        renderer.setSize(width,height);
        camera.aspect=width/height;camera.updateProjectionMatrix();
        for(const mode of ['visible','partial','hidden']){
          cover.visible=mode!=='visible';
          cover.position.set(mode==='partial'?.34:0,.2,-2.2);
          redraw();
          const candidates=viewfinderCandidates([subject],camera,frame);
          check(candidates.length===1,'Subject projection');
          const direct=inspectFrame({candidates,camera,frame,redraw,source:renderer.domElement});
          const finish=meter.start(candidates[0],frame,redraw);
          check(target.visible&&finish,'Something was left hidden');
          redraw();
          const read=finish();
          check(!meter.start(candidates[0],frame,redraw),'Overlapping readings');
          if(width===390&&mode==='hidden')meter.dispose();
          const delayed=await read;
          check(direct?.ready===delayed?.ready,'Visibility mismatch '+mode);
          check((mode!=='hidden')===!!delayed,'Occlusion '+mode);
          check(renderer.getContext().getError()===0,'WebGL error');
          check(renderer.autoClear&&renderer.info.autoReset&&renderer.getRenderTarget()===null,'Draw state');
          if(delayed)for(const key of ['x','y','width','height'])
            check(Math.abs(direct.bounds[key]-delayed.bounds[key])<.017,'Crop mismatch '+key);
          results.push([width,antialias,mode,direct?.coverage,delayed?.coverage]);
        }
      }
      renderer.dispose();
    }
    return results;
  });
  console.table(checks);
  if(errors.length)throw Error(errors.join('\n'));
}finally{await browser.close()}
