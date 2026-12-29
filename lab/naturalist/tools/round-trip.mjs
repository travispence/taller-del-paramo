// The shipping materials and controllers stay in the generator. Check
// that saved *static* poses actually reopen with the intended vertices.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [tag='pose',out='output/poses',list='rabbit,deer,horse,bear,llama,culpeo,mountain-coati,mountain-paca,brocket,red-dragonfly,zurucucho-frog,mountain-toucan,sword-billed-hummingbird,plant:polylepis-3d,plant:myrcianthes,plant:puya-clava-herculis,plant:gaultheria-shoots']=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/lab/naturalist/';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
const errors=[],results=[];
try{
  await mkdir(out,{recursive:true});
  const page=await browser.newPage({viewport:{width:1200,height:550},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-300));});
  await page.goto(root+'catalogue.mjs');
  await page.evaluate(async()=>{
    const {Viewer}=await import('./viewer.mjs');
    const {toGLB}=await import('./export.mjs');
    const {covering,skinReader}=await import('./skin-reader.mjs');
    const {byId,edition,motions}=await import('./catalogue.mjs');
    const T=await import('/experiments/flight/vendor/three.module.js');
    const {GLTFLoader}=await import('/experiments/flight/vendor/addons/loaders/GLTFLoader.js');
    const {build}=await import('./models.mjs');
    const host=document.createElement('div');host.style.cssText='width:584px;height:446px;overflow:hidden';
    document.body.replaceChildren(host);host.innerHTML='<canvas id="gl"></canvas><canvas id="sheet"></canvas>';
    const v=new Viewer(host,()=>{});
    function sample(object){
      object.updateMatrixWorld(true);
      const records=[];
      object.traverseVisible(mesh=>{
        if(!(mesh.isMesh||mesh.isLine)||covering(mesh)||!mesh.material.visible)return;
        const p=new T.Vector3(),read=skinReader(mesh);
        const a=mesh.geometry.attributes.position;
        const points=[];
        for(let i=0;i<a.count;i+=Math.max(1,Math.floor(a.count/200))){
          if(read)read(i,p);else if(mesh.getVertexPosition)mesh.getVertexPosition(i,p);else p.fromBufferAttribute(a,i);
          points.push(p.clone().applyMatrix4(mesh.matrixWorld));
        }
        records.push({name:mesh.name,points});
      });
      return records;
    }
    function compare(previous,next){
      if(next.length!==previous.length)throw Error(previous.length+' parts became '+next.length);
      let d=0;
      previous.forEach(({name,points},i)=>{
        if(points.length!==next[i].points.length)throw Error('Vertex layout changed in '+name);
        points.forEach((p,j)=>{d=Math.max(d,p.distanceTo(next[i].points[j]));});
      });
      if(!Number.isFinite(d)||d>2e-5)throw Error('Vertex error of '+d+' m');
      return d;
    }
    window.capture=async(id)=>{
      const e=byId.get(id);
      if(!e)throw Error('Unknown specimen '+id);
      const kind=e.kinds[0],moves=motions(e,kind);
      const motion=['Walk','Walking','Flight','Flying','Feeding','Calling'].find(m=>moves.includes(m))??moves[0];
      const o=edition(e,{kind,variant:kind==='paper'?2:0,seed:e.seed,level:3,time:.64,motion,mode:'current',
        height:5,lensType:26,light:'sun',shade:'colour',mounts:true});
      await v.open(e,o);v.draw(0);
      for(const t of [.712,.82,.876,1.14,1.148,1.29,1.435])v.scrub(t);
      v.draw(100);
      const obj=v.current.object;
      const canvas=document.createElement('canvas');canvas.width=1168;canvas.height=446;
      const g=canvas.getContext('2d');g.drawImage(v.gl,0,0);
      const live=sample(obj),base=live[0];
      const data=await toGLB(obj,e,o);
      const model=await new GLTFLoader().parseAsync(data,'');
      if(model.scene.children[0].userData.species!==id)throw Error('Lost species identity');
      const delta=compare(live,sample(model.scene));
      let repeat;
      if(kind==='original'){
        const again=await build(e,o);
        try{repeat=compare(live,sample(again.object));}finally{again.dispose?.();}
      }
      const scene=v.current.scene;
      scene.remove(obj);scene.add(model.scene);
      v.draw(100);g.drawImage(v.gl,584,0);
      scene.remove(model.scene);scene.add(obj);
      model.scene.traverse(p=>{p.geometry?.dispose();p.material?.map?.dispose();p.material?.dispose();});
      return {id,motion,parts:live.length,delta,repeat,size:data.byteLength,pixels:canvas.toDataURL('image/webp',.94).split(',')[1]};
    };
  });
  for(const id of list.split(',')){
    try{
      const {pixels,...record}=await page.evaluate(id=>window.capture(id),id);
      await writeFile(path.join(out,tag+'-'+id.split(':').at(-1)+'.webp'),Buffer.from(pixels,'base64'));
      results.push(record); console.log(id,record.parts,record.size,record.delta,record.repeat??'');
    }catch(err){errors.push(id+' '+err.message.slice(0,400));}
  }
  await writeFile(path.join(out,tag+'.json'),JSON.stringify({results,errors},null,2));
  if(errors.length)throw Error(errors.slice(0,10).join('\n'));
}finally{await browser.close();}
