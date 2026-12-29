// Offline WebGL proof sheets for the five bird families and the original birds.
// Run from the sibling Naturalist server. Does not open the game or alter saves.
import {writeFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

const [stage='preview', ...requests]=process.argv.slice(2);
if(!/^[\w-]+$/.test(stage)) throw Error('Use a revision label, e.g. before, 03 or final');
const out=process.env.BIRD_PROOFS || 'proofs';
await mkdir(out,{recursive:true});
const {chromium}=await import(process.env.PLAYWRIGHT_PATH
  ?pathToFileURL(process.env.PLAYWRIGHT_PATH):'playwright');
const port=Number(process.env.NATURALIST_PORT??8796);
const browser=await chromium.launch({channel:'chrome', timeout:80000,
  args:['--disable-gpu-shader-disk-cache',...(process.platform==='darwin'?['--use-angle=metal']:[])]});
try{
  const page=await browser.newPage();
  page.on('pageerror',console.error);
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())});
  await page.goto('http://127.0.0.1:'+port+'/lab/naturalist/birds/review.mjs');
  const info=await page.evaluate(async baseline=>{
    async function modules(prefix){
      const root=prefix+'/experiments/flight/';
      const [B,G,J,C,guide]=await Promise.all(['birds','montane/guan','montane/jay','characters','avifauna/guide'].map(n=>import(root+'js/'+n+'.js')));
      return {B,G,J,C,guide};
    }
    const T=await import('/experiments/flight/vendor/three.module.js');
    const reference=await modules('/before');
    const current=baseline?reference:await modules('');
    const stage=new T.Scene();
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const gl=renderer.getContext(), debug=gl.getExtension('WEBGL_debug_renderer_info');
    const sun=new T.DirectionalLight(0xffe2b0,2.3);sun.position.set(-60,90,-40);
    const sky=new T.HemisphereLight(0xc8dcdf,0x655638,2);
    stage.add(sun,sky,new T.AmbientLight(0xffffff,.15));
    const book=current.guide.birdGuide.flatMap(row=>Array.from({length:current.B.SPECIES[row.id]?.variants?.length??1},(_,variant)=>({...row,variant})));
    function model({B,G,J,C},rec,view,seed,p=0){
      const {id,variant}=rec;
      if(id==='condor'){
        const condor=C.createCondor();
        const phase=view==='flight'?'glide':view==='rest'?'perched':view;
        const bank=phase==='soar'?.48:0;
        condor.update(.016,0,{phase,phaseProgress:p,bank,reducedMotion:true});
        condor.group.rotation.z=bank;
        return condor.group;
      }
      if(id==='andean-guan'){
        const guan=G.createGuan('close');
        guan.pose(0,view==='flight'?{tuck:1,spread:1,flap:.25}:{});
        return guan.group;
      }
      const jay=id==='turquoise-jay' && J.createJay('close');
      const bird=jay?jay.bird:B.createBird(id,variant,undefined,seed);
      if(jay){
        jay.scan(0,{glance:{yaw:-.1,pitch:.03,weight:1}});
        if(view!=='flight')return bird.group;
        for(const name of ['Left wing','Right wing'])bird.group.getObjectByName(name).visible=true;
        bird.group.getObjectByName('Folded wings').visible=false;
      }
      const sp=bird.profile, pose=B.neutralPose();
      pose.bodyPitch=sp.stance ?? .18;
      if((sp.brain==='percher'||sp.blurWings)&&view!=='flight')pose.perch=1;
      if(view==='glide'||view==='bank'){
        Object.assign(pose,{bodyPitch:.082,fold:0,legTuck:1,dihedral:.09,
          bodyRoll:view==='bank'?.525:0,tailSpread:.25});
      }else if(view==='flight'){
        Object.assign(pose,{bodyPitch:.1,fold:0,wingPhase:p,flapAmp:.55,legTuck:1,tailSpread:.42});
        if(sp.blurWings)Object.assign(pose,{hover:1,bodyPitch:.85,legTuck:.7});
      }else if(sp.swimmer)pose.hideLegs=1;
      if(view==='fold')Object.assign(pose,{fold:p,bodyPitch:.14+.2*p,wingPhase:.42,
        flapAmp:.55*(1-p),legTuck:Math.max(0,1-p*1.9),tailSpread:.36,perch:p>.79?1:0});
      if(view==='step')Object.assign(pose,{legSwing:.55,legPhase:p,
        bodyLift:Math.abs(Math.sin(p))*sp.length*.025,headPitch:Math.sin(p*2)*.08});
      if(view==='dive')Object.assign(pose,{bodyPitch:-.9*p,headPitch:-.5*p,hideLegs:1});
      if(view==='alight')Object.assign(pose,{hideLegs:0,bodyPitch:.1+.43*p,fold:0,legTuck:1-p,legReach:p*.92,
        flapAmp:.42,wingPhase:1.6,tailSpread:.22+p*.65});
      if(view==='tracking')Object.assign(pose,p);
      if(view==='cue'){
        if(sp.guide===19)sp.teeter?.(pose,p,false);
        if(sp.guide===124)sp.reveal?.(pose,p,false);
      }
      if(view==='probe')Object.assign(pose,{hover:1,bodyPitch:.85,headPitch:.9275,
        fold:0,wingPhase:p,legTuck:.7,tailSpread:.5,perch:0});
      if(view==='preen')Object.assign(pose,{headYaw:1.87,headPitch:-.43,crouch:.19});
      if(view==='pluck')Object.assign(pose,{bodyPitch:.13,headPitch:-.09,crouch:.21});
      bird.apply(pose);
      return bird.group;
    }
    const records=(...ids)=>ids.flatMap(n=>book.filter(r=>r.number===n&&(!r.variant||n===48)));
    const styles={
      perchers:{rows:records(93,94,95,96,97,112),views:['twig','ear','three'],w:360,h:229},
      allies:{rows:records(68,75,76,77,110,111),views:['twig','ear','three'],w:360,h:223},      throat:{rows:records(70,71,72,73),views:['front','vent','ear'],w:430,h:278},
      scrub:{rows:records(69,70,71,72,73,74),views:['twig','ear','rear'],w:428,h:245},
      plumes:{rows:records(70,71,72),views:['bead','mantlefold','tailward'],w:465,h:280},
      sparrows:{rows:records(85,111,120,124,68,75),views:['twig','ear','rear'],w:374,h:215},
      skyline:{rows:records(69,70,71,72,73,74),views:['turn','flight','below','three'],w:312,h:190},
      flightmarks:{rows:records(7,8,9,11,13),views:['profile','above','below','rolling'],w:380,h:241},
      waterflight:{rows:records(5,18),views:['broadside','rolling','below','above'],w:370,h:281},
      engraving:{rows:records(41,44,64,65).flatMap(r=>book.filter(a=>a.number===r.number)),views:['profile','three','back','below'],w:352,h:232},
      tracking:{rows:book.filter(r=>[19,124].includes(r.number)),views:['t0','t140','t280','t440','t660'],w:308,h:223},
      cues:{rows:book.filter(r=>[19,124,22].includes(r.number)),views:['cue0','cue1','cue2','cue3'],w:320,h:232},
      fieldmarks:{rows:records(110,111,85,103,65,92,44),views:['profile','top','flight'],w:362,h:231},
      hunter:{rows:records(7,8,11,13),views:['stroke1','stroke2','stroke3','stroke4'],w:345,h:202},
      brakes:{rows:records(5,18),views:['coast','landfall','brake','stand'],w:365,h:261},
      custom:{rows:records(6,104,17),views:['profile','three','rearStudy','topView'],w:434,h:310},
      customAir:{rows:records(6,104,17),views:['flight','under','chase'],w:498,h:285},
      condor:{rows:records(6),views:['perchLeft','perchFront','perchBack'],w:490,h:403},
      condorAir:{rows:records(6),views:['flyTop','flyChase','flyBank','flyDive'],w:430,h:321},
      closure:{rows:records(6),views:['land0','land1','land2','land3','land4','land5','land6'],w:319,h:295},
      mask:{rows:records(6),views:['condorHead','condorEye','condorNape'],w:436,h:337},
      flagship:{rows:records(63,48),views:['profile','three','back'],w:510,h:375},
      face:{rows:records(63,48),views:['head','front'],w:615,h:390},
      spread:{rows:records(63,48,12,41,22,121),views:['flight','slant','under'],w:420,h:237},
      wing:{rows:records(63,48,12,41,2,121),views:['coverts','top'],w:435,h:243},
      grip:{rows:records(63,48,64,130,13,80),views:['feet','frontFeet'],w:352,h:212},
      scale:{rows:records(63,48,121),views:[1,6,12,24],w:398,h:253},
      perch:{rows:records(1,2,3,12,13,24,26,57,67,79,107,122),views:['profile','three'],w:343,h:234},
      actions:{rows:records(48,63,12,22),views:['stroke1','stroke2','stroke3','stroke4'],w:382,h:234},
      ornaments:{rows:records(51,52,53,54,134),views:['profile','three','under','back'],w:369,h:225},
      fold:{rows:records(63,48,12,67),views:['fold1','fold2','fold3','fold4'],w:376,h:245},
      gait:{rows:records(13,19,22,67),views:['step1','step2','step3','step4'],w:356,h:214},
      water:{rows:records(1,2,3,4,18),views:['profile','preen','dive','three'],w:347,h:228},
      hover:{rows:records(48,57),views:['beat1','beat2','beat3','beat4'],w:332,h:292},
      variation:{rows:records(63,48,121),views:['seed29','seed125','seed314'],w:432,h:272},
      backlit:{rows:records(63,48,120,139),views:['head','back','preen'],w:380,h:274},
      island:{rows:records(57,139,22,67,23,13),views:['profile','three','flight'],w:360,h:212},
    };
    function viewOptions(view){
      if(typeof view==='number')return {zoom:view,yaw:-1.29,dist:15};
      if(view.match(/^land[0-9]$/))return {yaw:-.65,elev:.18,action:'touchdown',p:+view.slice(-1)/6,zoom:7,range:[19,19,18,16,14,13,12][+view.slice(-1)],center:[0,0,.01]};
      if(view.startsWith('fold'))return {yaw:1.69,elev:.45,action:'fold',p:[0,.34,.61,.78,.82][+view.slice(-1)]};
      if(view.startsWith('step'))return {yaw:-1.11,elev:.07,action:'step',p:(Number(view.slice(-1))-.96)*Math.PI/2};
      if(view.startsWith('beat'))return {yaw:-1.22,elev:.13,action:'probe',p:(Number(view.slice(-1))-.90)*Math.PI/2};
      if(view==='dive')return {yaw:-1.31,elev:.12,action:'dive',p:.68};
      if(/^t[0-9]+$/.test(view))return {yaw:-1.47,elev:.1,action:'tracking',p:Number(view.slice(1))};
      if(view.startsWith('cue'))return {yaw:[-1.47,-1.52,-1.39,-1.26][+view.slice(-1)],
        elev:.1,action:'cue',p:[0,.115,.229,.394][+view.slice(-1)]};
      if(view.startsWith('stroke'))return {yaw:-.46,elev:.55,action:'flight',p:(Number(view.slice(-1))-.89)*Math.PI/2};
      if(view.startsWith('seed'))return {yaw:-1.13,elev:.12,seed:Number(view.slice(4))};
      return ({
        twig:{yaw:-1.41,elev:.055,zoom:24,scale:1.06},
        vent:{yaw:-1.89,elev:-.24,zoom:24,scale:.65,target:'Body',cloud:true,seed:317},
        ear:{yaw:1.145,elev:.19,zoom:24,scale:.45,target:'Head',cloud:true,seed:245},
        bead:{yaw:-1.64,elev:.14,zoom:24,scale:.39,target:'Head'},
        mantlefold:{yaw:1.66,elev:.3,zoom:24,scale:.57,target:'Body',seed:109},
        tailward:{yaw:2.41,elev:.47,zoom:24,scale:1.04,seed:1},
        rear:{yaw:-2.32,elev:-.46,zoom:24,scale:1.02,seed:337},
        turn:{yaw:-1.38,elev:.54,zoom:12,scale:1.05,action:'tracking',p:{headYaw:-.82,headPitch:.088,tailPitch:.34,crouch:.22}},
        above:{yaw:.06,elev:1.47,action:'glide'},
        below:{yaw:-.08,elev:-1.29,action:'glide',cloud:true},
        rolling:{yaw:-2.68,elev:.14,action:'bank'},
        broadside:{yaw:-1.44,elev:.103,action:'flight',p:1.78},
        coast:{yaw:-1.25,elev:-.18,action:'alight',p:0},
        landfall:{yaw:-1.25,elev:-.18,action:'alight',p:.38},
        brake:{yaw:-1.25,elev:-.18,action:'alight',p:.86},
        stand:{yaw:-1.25,elev:.068},
        rearStudy:{yaw:2.73,elev:.36,cloud:true},
        topView:{yaw:-1.15,elev:.84},
        chase:{yaw:3.14,elev:.36,action:'flight',p:.25,cloud:true},
        perchLeft:{yaw:-1.42,elev:.03,zoom:8,range:10.95,center:[0,-.07,-.005]},
        perchFront:{yaw:.54,elev:.03,zoom:8,range:10.3,center:[0,-.07,-.005],cloud:true},
        perchBack:{yaw:2.65,elev:.51,zoom:8,range:10.6,center:[0,-.045,-.025]},
        flyTop:{yaw:.03,elev:1.47,action:'flight',range:33,zoom:12,center:[0,0,0]},
        flyChase:{yaw:3.14,elev:.22,action:'flight',range:33,zoom:12,center:[0,.06,0],cloud:true},
        flyBank:{yaw:-2.94,elev:.37,action:'soar',range:34,zoom:12,center:[0,0,.035]},
        flyDive:{yaw:-.67,elev:.48,action:'dive',range:32,zoom:12,center:[0,.015,.44],cloud:true},
        condorHead:{yaw:-1.38,elev:.10,target:'Condor head',scale:.34},
        condorEye:{yaw:.61,elev:-.04,target:'Condor head',scale:.34,cloud:true},
        condorNape:{yaw:2.12,elev:.57,target:'White neck ruff',scale:.46},
        head:{yaw:-1.45,elev:.06,target:'Head',scale:.48},
        front:{yaw:-.53,elev:.02,target:'Head',scale:.48,cloud:true},
        back:{yaw:2.37,elev:.47,cloud:true},
        three:{yaw:.69,elev:.11,cloud:true},
        flight:{yaw:-.14,elev:1.42,action:'flight',p:.38},
        slant:{yaw:-1.04,elev:.38,action:'flight',p:1.02},
        under:{yaw:.28,elev:-.83,action:'flight',p:-.34,cloud:true},
        top:{yaw:.45,elev:1.3},
        feet:{yaw:-1.47,elev:.03,target:'Leg',scale:.34},
        frontFeet:{yaw:-.46,elev:.11,target:'Leg',scale:.34,cloud:true},
        coverts:{yaw:-1.8,elev:.32,target:'Body',scale:.52},
        preen:{yaw:-1.42,elev:.15,action:'preen'},
        profile:{yaw:-1.49,elev:.068},
      })[view];
    }
    function frame(group){
      group.updateMatrixWorld(true);
      const bounds=new T.Box3();
      group.traverseVisible(m=>{if(m.isMesh)bounds.expandByObject(m,true)});
      return bounds;
    }
    // Take a short pose trace from the production wildlife update. Hold
    // the look action and eye direction to isolate the recognition cue.
    // Species variants share identical timing in this encounter.
    async function trace(views,reducedMotion) {
      const {createWildlife}=await import('/experiments/flight/js/wildlife.js');
      const {world}=await import('/experiments/flight/js/bird-valley.js');
      const traces={};
      for(const [id,x,z] of [['spotted-sandpiper',30,14],['white-sided-flowerpiercer',-60,10]]){
        const life=createWildlife(new T.Scene(),world,{autoPopulate:false,condors:false});
        const [b]=life.spawnGroup(id,x,z,{cell:{props:[],birds:[]},rng:()=>.09,spots:[{x,z}]});
        Object.assign(b,{act:'look',actT:0,dur:10,think:10,wingPhase:.07,aux:{next:10,pitch:0,yaw:0}});
        const ctx={observer:{x:x+13,y:b.y,z:z+6},reducedMotion};
        b.pose.bodyPitch=b.sp.stance+(b.mode==='ground'?0:.06);
        if(b.mode==='perch')Object.assign(b.pose,{perch:1,crouch:.25,legTuck:.1});
        traces[id]={};
        let t=0;
        for(const v of views){
          const end=Number(v.slice(1));
          while(t<end)life.update(.02,(t+=20)*.001,ctx);
          traces[id][end]={...b.pose};
        }
        life.dispose();
      }
      return traces;
    }
    window.proof=async function(name){
      const [set,num]=name.split('-');
      const batch=set==='roster'||set==='air';
      const style=batch?{rows:book.slice(20*(+num-1),20*num),views:[set==='roster'?'profile':'flight'],w:300,h:190}:styles[set];
      if(!style)throw Error('Unknown bird proof '+name);
      const {w,h,rows,views}=style, cols=batch?4:views.length;
      const capture=set==='tracking'?await trace(views,num==='reduced'):null;
      renderer.setSize(w*1.5,Math.floor(1.5*h),false);
      const sheet=document.createElement('canvas');
      sheet.width=cols*w;sheet.height=Math.ceil(rows.length*views.length/cols)*(h+26);
      const ctx=sheet.getContext('2d');ctx.fillStyle='#162a2b';ctx.fillRect(0,0,sheet.width,sheet.height);
      ctx.font='13px system-ui';ctx.textBaseline='middle';ctx.fillStyle='#f3f1dc';
      const stats=[];
      let i=0;
      for(const rec of rows)for(const view of views){
        const {yaw,elev=.13,scale=1,range:distance,center:aim,zoom=12,dist,action='rest',p=.3,target,cloud=false,seed=29}=viewOptions(view);
        const control=model(reference,rec,action,seed,capture?capture[rec.id][0]:p);
        const item=model(current,rec,action,seed,capture?capture[rec.id][p]:p);
        const box=frame(control),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
        const projected=Math.abs(size.y*Math.cos(elev))+
          Math.abs(Math.sin(elev))*(size.z*Math.abs(Math.cos(yaw))+size.x*Math.abs(Math.sin(yaw)));
        // The old hummingbird's flight stroke was much flatter than the
        // new one. Give both sides the same extra room for its wingtips.
        const margin=batch&&action==='flight'&&reference.B.SPECIES[rec.id]?.blurWings ? 1.31 :
          (name==='ornaments'||name==='engraving')&&view==='back' ? 1.22 : 1;
        if(aim)center.fromArray(aim);
        const range=distance?distance:dist?dist*rec.length:margin*scale*zoom*Math.max(size.z*h/w,size.y,size.x*h/w,
          (action==='flight'||view==='top') ? .82*projected:0)*1.31;
        const part=target&&control.getObjectByName(target);
        if(part) {
          part.getWorldPosition(center);
          const sp=reference.B.SPECIES[rec.id];
          if(target==='Head'&&sp){
            const h=sp.head;
            center.copy(part.localToWorld(new T.Vector3(0,h.up,-h.forward-h.r*.42)));
          }
          if(target==='Leg')center.set(0,sp.legHeight*.22,sp.body[2]*.05);
        }
        stage.background=new T.Color(cloud?'#a5b2b2':'#b7bdac');
        sky.intensity=cloud?2.85:2;sun.intensity=cloud ? .46:2.3;
        // Match the game's study depth precision for these larger birds.
        // The 1 mm plane used for tiny bills loses several centimetres of
        // depth separation at 33 m in the condor flight views.
        const near=['scrub','perchers','throat','allies','plumes','skyline','sparrows','flightmarks','waterflight','fieldmarks','hunter','brakes','engraving','cues'].includes(name) ? .05 : ['condor','andean-guan','turquoise-jay'].includes(rec.id) ? .055 : .001;
        const camera=new T.PerspectiveCamera(2*Math.atan(Math.tan(28*Math.PI/180)/zoom)*180/Math.PI,w/h,near,100);
        camera.position.set(Math.sin(yaw)*Math.cos(elev),Math.sin(elev),-Math.cos(yaw)*Math.cos(elev)).multiplyScalar(range).add(center);
        camera.lookAt(center);
        stage.add(item);renderer.render(stage,camera);
        const x=(i%cols)*w,y=Math.floor(i++/cols)*(h+26);
        ctx.drawImage(renderer.domElement,x,y,w,h);
        ctx.fillText([String(rec.number).padStart(3,'0')+(rec.variant?String.fromCharCode(97+rec.variant):''),rec.name,batch?'':typeof view==='number'?view+'×':view].filter(Boolean).join('  ·  '),x+8,y+h+12,w-16);
        stats.push({id:rec.id,n:rec.number,v:rec.variant,view,tri:renderer.info.render.triangles,calls:renderer.info.render.calls});
        stage.remove(item);
      }
      return {stats,data:sheet.toDataURL('image/webp',.918).split(',')[1]};
    };
    return {version:T.REVISION,renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'',birds:book.length};
  },stage==='before');
  const jobs=(requests.length?requests:['flagship']).flatMap(job=>['roster','air'].includes(job)?Array.from({length:9},(_,i)=>job+'-'+(i+1)):[job]);
  console.log(info);
  let sample=[];
  for(const job of jobs){
    const {data,stats}=await page.evaluate(name=>window.proof(name),job);
    sample.push(...stats);
    await writeFile(join(out,stage+'-'+job+'.webp'),Buffer.from(data,'base64'));
    console.log(job,stats.length,Math.round(stats.reduce((n,r)=>n+r.tri,0)/stats.length));
  }
  if(process.env.BIRD_STATS)await writeFile(process.env.BIRD_STATS,JSON.stringify({info,sample},null,2));
}finally{await browser.close()}
