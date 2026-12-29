// Matched vantage sheets with a cross-fall, small undulations, planted contact
// samples and natural light. The animal, body controller and shaders are real.
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [name='review',list='rabbit:56:graze,bear:7:sniff',yawInput='0',quality='350000']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const browser=await chromium.launch({channel:'chrome',timeout:55000,args:['--use-angle=metal','--disable-gpu-shader-disk-cache']});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto(root+'data/fauna/models.json');
  for(const item of list.split(',')){
    const [id,s,action,slopeIn='0']=item.split(':');
    const result=await page.evaluate(async ({root,id,seed,action,slope,yaw,budget})=>{
      let state=3749; Math.random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
      const T=await import(root+'vendor/three.module.js');
      const {createVisual}=await import(root+'js/fauna/visuals.js');
      const base=root+'data/fauna/',book=await (await fetch(base+'models.json')).json();
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
      const scene=new T.Scene(),w=344,h=208,camera=new T.PerspectiveCamera(18,w/h,.003,90);
      const hemi=new T.HemisphereLight(0xe2ebff,0x918579,2);
      const sun=new T.DirectionalLight(0xffedcf,2.3);
      sun.position.set(.36,1,-.75);
      scene.add(hemi,sun,new T.AmbientLight(0xffffff,.15));
      scene.background=new T.Color(0xb9c6cc);
      const rabbit=id==='rabbit',horse=id==='horse',fawn=id==='fawn';
      const member=['fawn','doe','buck'].includes(id)?{
        sex:id==='buck'?'male':'female',age:fawn?'juvenile':'adult',
        variant:id==='buck'?'winter':undefined}:undefined;
      const hoof=horse||member,span=rabbit?.17:fawn?.49:horse?1.65:member?1:.86;
      const ground=(x,z)=>slope?.091*x-slope*z+span*.019*Math.sin((x*3+z*5)/span):0;
      // Refine the bed around the track. A metre-wide strip between
      // samples bridged over the crossfall ripples under the outer paws.
      const pg=new T.PlaneGeometry(10,24,slope?64:1,slope?(rabbit?1200:600):1);
      pg.rotateX(-Math.PI/2);pg.translate(0,0,-9);
      const pos=pg.attributes.position;
      for(let i=0;i<pos.count;i++){
        const u=pos.getX(i)/5,z=pos.getZ(i);
        const x=(rabbit?.16:.72)*u+(rabbit?4.84:4.28)*u**7;
        pos.setXYZ(i,x,ground(x,z)-.0001,z);
      }
      pg.computeVertexNormals();
      scene.add(new T.Mesh(pg,new T.MeshLambertMaterial({color:0xa7aa92})));
      const config=book[member?'deer':id].providers.procedural;
      const model=createVisual(config,{base,seed,member,position:{x:0,y:0,z:0},heading:0,
        meshQuality:rabbit||member?'medium':'low',quality:'low',ground,water:()=>null,canGraze:()=>true});
      await model.ready;
      scene.add(model.object);
      const sheet=document.createElement('canvas');sheet.width=w*4;sheet.height=h*3;
      const ctx=sheet.getContext('2d');ctx.imageSmoothingQuality='high';renderer.setSize(2*w,2*h);
      const feet=action==='step',bend=action==='hips',flag=action==='tail';
      const speed=action==='walk'||feet||flag?1:action==='run'?(rabbit?3.5:member?4.3:5.5):0;
      const isFace=['bite','clean','scent','snout','mask','turn','pluck','face'].includes(action);
      const lids=action==='lids',single=lids||action==='face'||action==='mask'||action==='snout';
      const phase={face:'idle',hips:'rest',pluck:'graze',rise:'rest',lids:'idle',bite:'graze',clean:'groom',scent:'sniff',snout:'idle',mask:'idle',turn:'alert',rake:'manipulate'}[action]||action;
      const frames=speed?Array.from({length:12},(_,i)=>(rabbit?76:105)+i*(rabbit?(speed>1?2:3):(speed>1?3:7))):
        action==='rise'||bend?[137,145,152,157,162,167,172,177,182,189,199,225]:
        action==='pluck'?[33,45,52,60,75,90,96,104,113,125,133,140]:
        action==='rake'?[64,69,73,76,79,82,85,88,91,94,97,100]:
        action==='thump'?[12,21,25,28,31,34,46,50,56,59,64,76]:
        action==='alert'?[2,12,22,28,35,43,71,110,152,169,186,208]:
        isFace?[58,63,68,73,77,81,86,91,99,108,129,149]:
        [4,15,24,34,47,65,80,98,133,164,182,209];
      const a=model.animal;
      model.setQuality('crowd',budget);
      if(speed)a.move({speed,heading:Math.PI});else model.act(phase,{loop:phase==='graze'});
      let frame=0;
      for(let j=0;j<12;j++){
        while(frame<(single?31:frames[j])){
          if(frame===143&&!speed&&!isFace&&action!=='thump'&&action!=='alert')model.act('idle');
          model.update(1/60);frame++;
        }
        const height=hoof?(fawn?.367:horse?1.22:.708):rabbit?(action==='alert'?.181:.131):action==='standup'?.914:.532;
        const target=model.position.clone();target.y+=height;
        if(isFace){
          const head=model.attachment('head',new T.Vector3()),mouth=model.attachment('mouth',new T.Vector3());
          target.copy(head).lerp(mouth,action==='pluck'||action==='snout'?.81:action==='mask'?.18:.51);
          if(action==='face')target.lerp(head,.29);
          if(action==='mask'&&rabbit)target.y+=.018;
        }
        if(action==='rake'){
          target.z-=.529;
          target.y=ground(target.x,target.z)+.204;
        }
        if(feet||bend){
          target.z-=feet?span*.31:.025;
          target.y=ground(target.x,target.z)+span*(feet?.143:.22);
        }
        if(flag){
          target.z+=horse?1.04:.723;
          target.y=ground(target.x,target.z)+(horse?.919:.725);
        }
        if(lids){
          target.setFromMatrixPosition(a.render.eyes[1].matrixWorld);
          a.render.eyeUniforms.uBlink.value=[0,.45,.8,1][j%4];
        }
        const size=flag?(horse?2.44:.923):feet?span*1.05:bend?span*1.67:hoof&&!lids?(isFace?(action==='mask'?.89:action==='snout'?.294:action==='face'?.429:.542)*(fawn?.658:horse?2.1:1):
          (fawn?1.63:horse?5.2:3.08)):lids?(rabbit?.051:.096):action==='rake'?.975:single?(action==='mask'?(rabbit?.238:.732):(rabbit?.073:.28)):
          isFace?(rabbit?.134:.502):rabbit?(action==='alert'?.76:.648):action==='standup'?3.77:2.73;
        const d=size*.5/Math.tan(9*Math.PI/180)/(w/h);
        const y=lids?(rabbit?[.13,.73,.54]:[.64,1.1,.81])[j>>2]:single?[0,.71,1.57,2.19,-.14,.45,1.42,1.8,.52,1.08,1.64,2.94][j]:yaw;
        const angle=feet||bend||action==='pluck'?.27:single?[.08,-.18,.18][j>>2]:.092;
        camera.position.set(Math.cos(y)*Math.cos(angle),Math.sin(angle),-Math.sin(y)*Math.cos(angle)).multiplyScalar(d).add(target);
        camera.lookAt(target);
        sun.intensity=single&&j>=8?.18:2.3;hemi.intensity=single&&j>=8?2.8:2;
        renderer.render(scene,camera);
        const col=(j%4)*w,row=(j>>2)*h;
        ctx.drawImage(renderer.domElement,col,row,w,h);
        if(!single){
          const lip=model.attachment('mouth',new T.Vector3());
          const label=(frame/60).toFixed(2)+' s   '+(speed?a.speed.toFixed(2)+' m/s':Math.round(1000*(lip.y-ground(lip.x,lip.z)))+' mm');
          ctx.fillStyle='rgba(21,26,23,.80)';ctx.fillRect(col,row+h-17,105,17);
          ctx.fillStyle='white';ctx.font='12px system-ui';ctx.fillText(label,col+5,row+h-5);
        }
      }
      const tris=renderer.info.render.triangles-pg.index.count/3,draws=renderer.info.render.calls-1;
      model.dispose();renderer.dispose();
      return {data:sheet.toDataURL('image/webp',.90).split(',')[1],tris,draws};
    },{root,id,seed:Number(s),action,slope:Number(slopeIn),yaw:Number(yawInput),budget:Number(quality)});
    if(errors.length)throw Error(errors.join('\n'));
    await writeFile(name+'-'+id+'-'+s+'-'+action+'.webp',Buffer.from(result.data,'base64'));
    console.log(item,result.tris,result.draws);
  }
}finally{await browser.close();}
