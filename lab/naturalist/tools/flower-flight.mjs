// A silent observation from the actual notebook camera. Only skip the
// initial pause on the twig or the distant lead-in to the frame. All
// visible movement uses the ordinary
// game's guided-watch clock, including the bird's approach and departure.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFile} from 'node:fs/promises';

export async function flowerFlight(page,dest,plant,opts={}){
  const fps=30;
  const start=await page.evaluate(({plant,fps,opts})=>{
    const {camera,fieldCamera,study,updateWildlife}=localView;
    const {plant:p,target:b}=study();
    for(let i=0;b.mode==='perch' && i<100;i++)updateWildlife(1/60);
    const {shrub,flower}=b.target??{};
    if(shrub?.mesh!==p)throw Error('No visit to '+plant);
    const index=shrub.flowers.indexOf(flower),axis=shrub.axes[index];
    const sword=plant==='fuchsia-vulcanica';
    const aim=flower.clone().addScaledVector(axis,(opts.along??(sword?.57:.72))*b.sp.probe.reach);
    aim.y-=opts.drop??(sword?.008:.016);
    const ray=aim.clone().sub(camera.position).normalize();
    fieldCamera.setZoom(1);
    fieldCamera.turn(Math.atan2(ray.x,-ray.z)+camera.rotation.y,Math.asin(ray.y)-camera.rotation.x);
    const zoom=opts.zoom??(sword?10.6:8);
    fieldCamera.setZoom(zoom);
    const route=b.path?.route;
    let leadIn=0;
    if(route && opts.lead)while(route.duration-route.elapsed>opts.lead && leadIn<fps*30){
      updateWildlife(1/fps);
      leadIn++;
    }
    window.motionFPS=fps;
    return {bird:b.kind,index,zoom,leadIn,duration:route?.duration,axis:axis.toArray(),flower:flower.toArray(),aim:aim.toArray(),eye:camera.position.toArray()};
  },{plant,fps,opts});
  // Stream to avoid storing a directory full of near-identical frames.
  const child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-pix_fmt','yuv420p','-preset','fast','-crf',String(opts.crf??18),'-an','-c:v','libx264',
    '-movflags','+faststart',dest+'.mp4'],{stdio:['pipe','ignore','inherit']});
  const complete=once(child,'close');
  const frames=[];
  let last=0,change=0;
  let failure;
  child.stdin.on('error',e=>{failure=e});
  try{
    for(let i=0;i<fps*30;i++){
      const {image,...state}=await page.evaluate(async()=>{
        const {study,fieldCamera}=localView;
        const image=await window.nextFrame(1,'jpeg');
        const b=study().target;
        return {image,t:b.actT,mode:b.mode,wing:b.pose.wingPhase,focus:fieldCamera.focusDistance(),
          heading:b.heading,head:b.pose.headPitch,tilt:b.pose.bodyPitch,roll:b.pose.bodyRoll,
          position:[b.x,b.y,b.z],probed:!!b.target?.probed};
      });
      if(failure)throw failure;
      if(!child.stdin.write(Buffer.from(image,'base64')))await once(child.stdin,'drain');
      if(!i || frames.at(-1).mode!==state.mode){
        console.log(i,state.mode);
        if(state.mode==='hover')change++;
        else if(change)last=i;
      }
      frames.push(state);
      if((last && i-last>=fps*(opts.tail??1.86))||i>=opts.limit)break;
    }
  }finally{child.stdin.end()}
  const [exit]=await complete;
  if(exit)throw Error('Video encoder exited with '+exit);
  await writeFile(dest+'-motion.json',JSON.stringify({fps,start,frames})+'\n');
  if(!frames.some(q=>q.probed))throw Error('Recording never reached the flower');
  return {start,frames:frames.length,duration:frames.length/fps};
}
