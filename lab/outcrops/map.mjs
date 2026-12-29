import {centre,intersects,distance} from './model.mjs';

const el=id=>document.getElementById(id);
const clamp=(x,min,max)=>Math.max(min,Math.min(x,max));
const teal='#65f1ee',gold='#ffbf57';
export function createMap(data,manual,pick,opened){
  const canvas=el('map'),ctx=canvas.getContext('2d');
  const cache=new Map(),contacts=new Map();
  const layers=['auto','manual','routes','photos'];
  let x=0,z=0,k=1,w,h,frame,rows=[],active,marked,clean=false,relief=false;
  let edits={},draft,handle=-1;
  const trace=r=>edits[r.id]?.adjusted||r.line;
  let clusters=[],photos=[],visible=[],drag,lastFit;
  const project=([a,b])=>[w/2+(a-x)*k,h/2+(b-z)*k];
  const unproject=([a,b])=>[x+(a-w/2)/k,z+(b-h/2)/k];
  const extent=()=>[...unproject([0,0]),...unproject([w,h])];
  const pointer=e=>{
    const r=canvas.getBoundingClientRect();
    return [e.clientX-r.left,e.clientY-r.top];
  };
  function schedule(){
    if(!frame)frame=requestAnimationFrame(draw);
  }
  function move(a,b,zoom){
    lastFit=null;
    k=clamp(zoom,.84*Math.min(w/23200,h/19880),5);
    x=clamp(a,data.bounds[0],data.bounds[2]);
    z=clamp(b,data.bounds[1],data.bounds[3]);
    schedule();
  }
  function fit(box,minSpan=150){
    move(...centre(box),.86*Math.min(w/Math.max(minSpan,box[2]-box[0]),h/Math.max(minSpan,box[3]-box[1])));
    lastFit=[box,minSpan];
  }
  function zoom(factor,at=[w/2,h/2]){
    const p=unproject(at);
    move(x,z,k*factor);
    const q=unproject(at);
    move(x+p[0]-q[0],z+p[1]-q[1],k);
  }
  function resize(){
    const ratio=Math.min(2,devicePixelRatio);
    w=canvas.clientWidth;h=canvas.clientHeight;
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    if(lastFit)fit(...lastFit);
    else move(x,z,k);
  }
  // Draw only images intersecting the current camera, even if older requests finish late.
  function tile(name,box){
    let img=cache.get(name);
    if(!img){
      img=new Image();
      img.onload=schedule;
      img.onerror=schedule;
      img.src=name+'.jpg?v='+data.version;
    }
    cache.delete(name);cache.set(name,img);
    if(!img.complete || !img.naturalWidth)return img.complete?'error':'pending';
    const [a,b]=project(box),[c,d]=project(box.slice(2));
    ctx.drawImage(img,a,b,c-a+.35,d-b+.35);
    return 'ready';
  }
  function basemap(box){
    const pending=[];
    const state=relief?tile('relief',data.bounds):tile('overview',[-10000,-11000,14000,11000]);
    if(!relief && k>.12){
      for(const [i,j] of data.tiles){
        const l=i*2000-10000,t=j*2000-11000;
        const rect=[l,t,l+2000,t+2000];
        if(intersects(box,rect))pending.push(tile(i+'-'+j,rect));
      }
    }else pending.push(state);
    while(cache.size>Math.max(16,pending.length+2))cache.delete(cache.keys().next().value);
    const msg=el('mapMsg');
    msg.hidden=pending.every(s=>s==='ready');
    msg.textContent=pending.includes('error')?'Map image unavailable · try another layer':'Loading imagery…';
    const length=[2000,1000,500,200,100,50,20,10].find(n=>n*k<=128)||10;
    el('scale').textContent=length>=1000?length/1000+' km':length+' m';
    el('scale').style.width=length*k+'px';
  }
  function stroke(line,color,width,dash=[]){
    ctx.beginPath();
    line.forEach((p,i)=>i?ctx.lineTo(...project(p)):ctx.moveTo(...project(p)));
    ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    ctx.setLineDash([]);
  }
  function badge(pos,text,radius,bg,fg){
    ctx.beginPath();ctx.arc(...pos,radius,0,2*Math.PI);
    ctx.fillStyle=bg;ctx.fill();ctx.lineWidth=1.4;ctx.strokeStyle=fg;ctx.stroke();
    ctx.fillStyle=fg;ctx.fillText(text,pos[0],pos[1]+.5);
  }
  function group(){
    const cells=new Map();
    // Merge adjacent survey tiles before drawing at small scales. Keep
    // group membership stable when the camera is panned.
    const span=2000*Math.max(1,Math.ceil(82/(k*2000)));
    for(const r of visible){
      const [a,b]=centre(r.box);
      const l=Math.floor((a+10000)/span)*span-10000;
      const t=Math.floor((b+11000)/span)*span-11000;
      const id=l+','+t;
      if(!cells.has(id))cells.set(id,{n:0,box:[l,Math.max(-9940,t),Math.min(l+span,13200),Math.min(t+span,9940)],a:0,b:0});
      const cell=cells.get(id);
      cell.n++;cell.a+=a;cell.b+=b;
    }
    clusters=[...cells.values()];
    for(const c of clusters){
      c.pos=project([c.a/c.n,c.b/c.n]);
      badge(c.pos,c.n,clamp(11+Math.log2(c.n),13,23),'#1c342bd9','#ffdb96');
    }
  }
  function draw(){
    frame=null;
    const box=extent();
    ctx.clearRect(0,0,w,h);
    ctx.save();
    const [l,t]=project(data.bounds);
    ctx.beginPath();ctx.rect(l,t,23200*k,19880*k);ctx.clip();
    basemap(box);
    ctx.restore();
    ctx.save();
    ctx.lineCap='round';ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='600 12px system-ui';
    clusters=[];photos=[];visible=[];
    if(!clean){
      if(el('routes').checked)for(const line of data.trails){
        stroke(line,'#263a2f99',4);stroke(line,'#ffffff',1.7,[6,4]);
      }
      if(el('auto').checked){
        visible=rows.filter(r=>intersects(r.box,box));
        if(k<.085 && visible.length>100)group();
        else{
          for(const r of visible){
            const color={accepted:'#b4f5a2',unsure:'#f1c9ff',rejected:'#c8c4b9'}[edits[r.id]?.status]||gold;
            stroke(trace(r),'#231d16bd',4);
            stroke(trace(r),color,1.9);
          }
          if(active){
            stroke(trace(active),'#14291f',9);
            stroke(trace(active),'#fff',6.5);
            stroke(trace(active),'#f29118',3);
          }
        }
      }
      if(el('manual').checked && k>.08){
        manual.forEach((line,i)=>{
          const on=i===marked;
          stroke(line,'#092329ab',on?7:4,[6,6]);
          stroke(line,teal,on?4:2.1,[6,6]);
          if(on)badge(project(line[0]),i+1,13,'#103d3e',teal);
        });
      }
      if(k>.15){
        ctx.font='italic 16px Georgia';
        const placed=[];
        for(const [name,a,b] of data.places){
          if(name.length>34 || (name==='Toglla Cocha' && k<.32))continue;
          const pos=project([a,b]);
          if(pos[0]<ctx.measureText(name).width/2+10 || pos[0]>w-ctx.measureText(name).width/2-10 || pos[1]<12 || pos[1]>h-12)continue;
          if(placed.some(p=>Math.abs(p[0]-pos[0])<155 && Math.abs(p[1]-pos[1])<28))continue;
          placed.push(pos);
          ctx.strokeStyle='#13251bc4';ctx.lineWidth=3;ctx.fillStyle='white';
          ctx.strokeText(name,...pos);ctx.fillText(name,...pos);
        }
      }
      if(el('photos').checked){
        ctx.font='600 12px system-ui';
        photos=data.photos.map(p=>({p,pos:project([p.x,p.z])}));
        for(const marker of photos)badge(marker.pos,'◉',10,'white','#173a34');
      }
    }
    if(draft){
      stroke(draft,'#143f39',5);stroke(draft,'white',2);
      for(const p of draft)badge(project(p),'',5,'white','#123b33');
    }
    ctx.restore();
    el('hint').textContent=clusters.length?'Numbers group detections. Select a circle to zoom, then review this map extent.':
      'Select a line to inspect it. Drag to pan and scroll or pinch to zoom.';
  }
  function hit(pt){
    if(clean||draft)return;
    const near=p=>Math.hypot(p.pos[0]-pt[0],p.pos[1]-pt[1]);
    const photo=photos.sort((a,b)=>near(a)-near(b))[0];
    if(photo && near(photo)<=15)return opened(photo.p);
    if(clusters.length){
      const c=clusters.sort((a,b)=>near(a)-near(b))[0];
      if(near(c)<24)fit(c.box);
      return;
    }
    let nearest,d=19/k;
    for(const r of visible){
      const gap=distance(unproject(pt),trace(r));
      if(gap<d){nearest=r;d=gap}
    }
    if(nearest)pick(nearest);
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    const pt=pointer(e);
    if(draft && !contacts.size){
      let best=18;
      draft.forEach((p,i)=>{
        const at=project(p),d=Math.hypot(at[0]-pt[0],at[1]-pt[1]);
        if(d<best){handle=i;best=d}
      });
    }
    contacts.set(e.pointerId,pt);
    drag=contacts.size===1?pt:null;
  };
  canvas.onpointermove=e=>{
    if(!contacts.has(e.pointerId))return;
    const at=pointer(e),prev=contacts.get(e.pointerId);
    if(handle>=0 && draft){
      draft[handle]=unproject(at).map(Math.round);
      schedule();return;
    }
    if(drag && Math.hypot(at[0]-drag[0],at[1]-drag[1])>5)drag=null;
    if(contacts.size===2){
      const other=[...contacts.entries()].find(([id])=>id!==e.pointerId)[1];
      const separation=p=>Math.max(4,Math.hypot(p[0]-other[0],p[1]-other[1]));
      zoom(separation(at)/separation(prev),other);
    }else move(x+(prev[0]-at[0])/k,z+(prev[1]-at[1])/k,k);
    contacts.set(e.pointerId,at);
  };
  canvas.onpointerup=e=>{
    if(drag && contacts.has(e.pointerId))hit(pointer(e));
    contacts.delete(e.pointerId);drag=null;handle=-1;
  };
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{contacts.delete(e.pointerId);drag=null;handle=-1};
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-180,180)*.003),pointer(e));
  },{passive:false});
  canvas.onkeydown=e=>{
    const step=75/k;
    const action={ArrowLeft:()=>move(x-step,z,k),ArrowRight:()=>move(x+step,z,k),
      ArrowDown:()=>move(x,z+step,k),ArrowUp:()=>move(x,z-step,k),
      '+':()=>zoom(1.6),'=':()=>zoom(1.6),'-':()=>zoom(1/1.6)}[e.key];
    if(action){action();e.preventDefault()}
  };
  for(const id of layers)el(id).onchange=schedule;
  el('plus').onclick=()=>zoom(1.7);
  el('minus').onclick=()=>zoom(1/1.7);
  el('clean').onclick=()=>{
    clean=!clean;el('clean').textContent=clean?'Show overlays':'Hide overlays';
    el('clean').setAttribute('aria-pressed',clean);schedule();
  };
  for(const id of ['aerial','relief'])el(id).onclick=()=>{
    relief=id==='relief';el('credit').textContent=relief?'Copernicus · 30 m':'Cuenca · 2010';
    el('aerial').setAttribute('aria-pressed',!relief);
    el('relief').setAttribute('aria-pressed',relief);schedule();
  };
  resize();
  new ResizeObserver(resize).observe(canvas);
  return {fit,extent,edit(points){draft=points;handle=-1;schedule()},update(items,selected,reference,records){
    edits=records;
    rows=items;active=selected;marked=reference;schedule();
  }};
}
