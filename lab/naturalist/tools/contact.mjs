// Render the actual workshop against the same camera for both revisions.
// A plate is also a test for broken adapters, unsafe bounds and blank panels.
// node lab/naturalist/tools/contact.mjs 00 out shrubs compare
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [tag='workshop',dir='output/naturalist',list='shrubs',mode='compare',dimensions='460x354',options='{}']=process.argv.slice(2);
const settings=JSON.parse(options);
// A camera series keeps the renderer and imports warm. Each entry
// supplies only the settings which differ from the shared recipe.
const series=settings.series??[{}];
if(!Array.isArray(series)||!series.length||series.some(s=>!s||s.tag&&!/^[\w-]+$/.test(s.tag)))throw Error('Invalid camera series');
const [width,height]=dimensions.split('x').map(Number);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/lab/naturalist/';
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:['--disable-gpu-shader-disk-cache','--use-angle=metal']});
const errors=[],records=[];
const shrubs=['fuchsia-vulcanica','ribes-lehmannii','miconia-salicifolia','hesperomeles-obtusifolia',
  'myriophyllum-quitense','ranunculus-limoselloides','viburnum-triphyllum'];
try{
  await mkdir(dir,{recursive:true});
  const page=await browser.newPage({viewport:{width:Math.max(width*2,900),height:Math.max(600,height)},reducedMotion:'reduce'});
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,250))});
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-290));}});
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  // No application, persistent state, or gallery DOM is needed for a plate.
  await page.goto(root+'catalogue.mjs');
  const selections=await page.evaluate(async({list,shrubs,mode,width,height,settings})=>{
    const {entries,byId,flags,variations,motions,edition,usesSeed,fixedSeeds}=await import('./catalogue.mjs');
    const {Viewer}=await import('./viewer.mjs');
    const {frameTissue}=await import('/experiments/flight/botanical/focus.js');
    const host=document.createElement('div');
    document.body.replaceChildren(host);
    host.innerHTML='<canvas id="gl"></canvas><canvas id="sheet"></canvas>';
    const paired=mode!=='current',w=paired?width*2:width;
    host.style.cssText='width:'+w+'px;height:'+height+'px;overflow:hidden';
    let stats;
    const view=new Viewer(host,r=>stats=r);
    const selected=list==='all'?entries:(list==='shrubs'?shrubs:list.split(',')).flatMap(key=>key==='flags'?
      flags.map(id=>byId.get(id)):entries.filter(e=>e.key===key||e.id===key||e.group===key));
    const runs=[];
    for(const e of new Set(selected)){
      const kinds=settings.kinds==='all'?e.kinds:[settings.kind??e.kinds[0]];
      for(const kind of kinds){
        if(!e.kinds.includes(kind))throw Error('Unknown form on '+e.key+' '+kind);
        for(let i=0;i<Math.max(1,settings.variants?variations(e,kind).length:1);i++)
          runs.push([e.id,kind,settings.variant??(settings.variants?i:kind==='paper'?2:0)]);
      }
    }
    if(!runs.length)throw Error('No matching studies');
    const shot=document.createElement('canvas');shot.width=w;shot.height=height;
    const ctx=shot.getContext('2d',{willReadFrequently:true});
    const draw=()=>{
      view.draw(performance.now());
      ctx.fillStyle='#edf0e5';ctx.fillRect(0,0,w,height);
      ctx.drawImage(view.plate?view.sheet:view.gl,0,0);
    };
    const layers=[],defaults=settings;
    const paint=(obj,shade)=>{obj.shade=shade;view.inspect();draw()};
    const log=(e,o,label)=>{
      const panels=[];
      for(let i=0;i<(paired?2:1);i++){
        const data=ctx.getImageData(i*width,0,width,height).data;
        let count=0;
        for(let j=4;j<data.length;j+=4)
          if(Math.abs(data[j]-data[0])+Math.abs(data[j+1]-data[1])+Math.abs(data[j+2]-data[2])>14)count++;
        if(!count)throw Error('Blank panel on '+e.id+' '+label+' '+i);
        panels.push({pixels:count,stats:stats.stats[i]});
      }
      const result={id:e.id,kind:o.kind,label,study:settings.tag,light:o.light,time:o.time,level:o.level,seed:o.seed,variant:o.variant,pose:o.motion,
        yaw:view.yaw,pitch:view.pitch,distance:view.distance,scale:view.scale,focus:view.frame.clone().add(view.offset).toArray(),panels};
      layers.push(result);
    };
    function detail(){
      const part=view.current;
      if(part.findDetail){view.target(-2);return;}
      const marks=part.markers;
      if(marks?.length&&(!['thicket','grove'].includes(view.o.kind)||marks.length>1)){
        const ix=settings.marker??0;
        view.target(Math.min(ix,marks.length-1));
        if(settings.bearing){[view.yaw,view.pitch]=settings.bearing;view.axes();}
        return;
      }
      if(view.plate){view.magnify(2);return;}
      const mesh=part.object.isMesh?part.object:part.object.children.find(p=>p.isMesh);
      const spot=mesh&&frameTissue(mesh,view.camera);
      if(spot)view.offset.copy(spot).sub(view.frame);
      view.magnify(6);
    }
    window.sample=async([id,kind,variant,take])=>{
      settings={...defaults,...take};
      const e=byId.get(id);
      const moves=motions(e,kind);
      let o=edition(e,{kind,variant,seed:settings.seed??e.seed,other:settings.other??526,
        time:settings.time??.64,motion:settings.motion??moves[0],mode,light:settings.light??'sun',shade:'colour',
        level:settings.level??3,mounts:true,lensType:26,height:5});
      if(mode==='seeds'&&!usesSeed(kind,e)&&!fixedSeeds(e,kind))return;
      layers.length=0;
      await view.open(e,o);
      if(settings.angle){
        view.yaw=settings.angle[0];view.pitch=settings.angle[1];view.reframe();
      }
      view.inspect();draw();
      log(e,o,'habit');
      if(settings.verify){
        for(const motion of moves){
          o.motion=motion;
          view.scrub(.41);
          for(const parts of view.models)if(parts.incremental)parts.animate(.41,motion,1/60);
          draw();log(e,o,motion);
        }
        if(view.current.structure){paint(o,'structure');log(e,o,'structure');}
        if(view.current.guides){paint(o,'rig');log(e,o,'rig');}
        paint(o,'colour');
        return {records:layers};
      }
      const multi=settings.detail!==false;
      const margin=4,title=36;
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=title+height*(multi?2:1)+(multi?margin:0);
      const c=canvas.getContext('2d');
      c.fillStyle='#fbf9f3';c.fillRect(0,0,w,canvas.height);
      c.fillStyle='#263b30';c.font='19px Georgia';c.fillText(e.name,10,24,w*.68);
      c.textAlign='right';c.font='14px system-ui';
      c.fillText((mode==='seeds'?'Seeds '+o.seed+'  /  '+edition(e,o,true).seed:mode==='compare'?'Earlier  /  Current':'Seed '+o.seed),w-10,23,w*.36);
      c.drawImage(shot,0,title);
      if(multi){
        detail();
        if(settings.zoom)view.magnify(settings.zoom);
        draw();log(e,o,'detail');c.drawImage(shot,0,title+height+margin);
      }
      if(paired){c.fillStyle='#fbf9f3';c.fillRect(width-2,title,4,canvas.height-title);}
      return {records:layers,pixels:canvas.toDataURL('image/webp',.94).split(',')[1]};
    };
    return runs;
  },{list,shrubs,mode,width,height,settings});
  for(const [i,take] of series.entries())for(const item of selections){
    try{
      const data=await page.evaluate(i=>window.sample(i),[...item,take]);
      if(!data)continue;
      const [id,kind,variant]=item;
      const base=tag+(take.tag??(series.length===1?'':'-'+i))+'-'+id.split(':').at(-1)+(settings.kinds==='all'?'-'+kind:'')+(settings.variants?'-'+variant:'');
      if(data.pixels)await writeFile(path.join(dir,base+'.webp'),Buffer.from(data.pixels,'base64'));
      records.push(...data.records);
      if(!settings.verify||records.length%30<3)console.log(id,kind,records.length);
    }catch(e){errors.push(item.join(' ')+' '+e.message.slice(0,250));}
  }
  await writeFile(path.join(dir,tag+'.json'),JSON.stringify({records,errors},null,2));
  console.log(selections.length+' selections, '+records.length+' angles and poses, '+errors.length+' errors');
  if(errors.length)throw Error(errors.slice(0,10).join('\n'));
}finally{await browser.close();}
