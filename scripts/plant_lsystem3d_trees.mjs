// Optional botanical-walk detail for the original rooted L-system forms.
// Run the approved rules once. Retain their turtle frames and every sample
// that determined an organ. The resulting bare internodes form a skeleton.
import { Mesh, hex, mix, orient, local, random } from './plant_lsystem3d.mjs';
import { PLANT_MODELS } from './plant_lsystem3d_plants.mjs';

const tau=Math.PI*2;
const {sin,cos,PI}=Math;
const add=(p,q,s=1)=>p.map((x,i)=>x+s*q[i]);
const sub=(p,q)=>add(p,q,-1);
const lerp=(p,q,t)=>add(p,sub(q,p),t);
const norm=p=>p.map(x=>x/(Math.hypot(...p)||1));
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const white=hex('#fff5d1'),dark=hex('#23171a');
const tint=(c,s)=>mix(c,s<0?dark:white,Math.abs(s));
const ray=(f,a,b)=>orient(f,[['/',a],['&',b]]);
const along=(f,d)=>orient(f,[['f',d]]);
const quad=(m,a,b,c,d)=>{m.tri(a,b,c);m.tri(a,c,d);};

function recover(model,options,visit){
  const organs=[];
  let settings;
  const bare=PLANT_MODELS[model](options,(surfaces,o)=>{
    settings=o;
    for(const [name,draw] of Object.entries(surfaces)){
      surfaces[name]=(_,f,args,rng)=>{
        const draws=[];
        draw(new Mesh(),f,args,()=>{const u=rng();draws.push(u);return u;});
        organs.push({name,f,draws});
        visit?.(name,f,args);
      };
    }
  });
  if(!settings||!organs.length)throw Error('Missing L-system surfaces for '+model);
  // interpret() emits one isolated pair of regular rings per F command.
  const paths=[],sides=model==='gynoxys'?5:6,n=3*sides;
  if(bare.pos.length%(2*n))throw Error('Unexpected internode layout');
  function ring(start){
    const p=[0,0,0];
    for(let i=0;i<n;i++)p[i%3]+=bare.pos[start+i]/sides;
    return {p,r:Math.hypot(...sub(p,bare.pos.slice(start,start+3)))};
  }
  // Both approved productions emit one full uninterrupted shoot between
  // forks. The origins and final apices of every such run stay in metres.
  const steps=model==='gynoxys'?settings.leafPairs:3;
  for(let start=0;start<bare.pos.length;start+=steps*2*n){
    const path=[ring(start)];
    for(let j=0;j<steps;j++){
      const k=start+j*2*n;
      if(Math.hypot(...sub(ring(k).p,path.at(-1).p))>1e-8)throw Error('Unexpected fork inside a shoot');
      path.push(ring(k+n));
    }
    paths.push(path);
  }
  return {settings,organs,paths};
}

// Export one coordinate run per sleeve. The runtime expands these tiny
// records only on the inspection tree, avoiding UVs on thousands of leaves.
function track(m,columns,rows,u,v,du,dv,tissue){
  m.woodRuns.push([m.pos.length/3,columns,rows,...[u,v,du,dv,tissue].map(z=>Math.round(z*10000)/10000)]);
}

function stem(m,path,n,base,tip,phase){
  const rows=[];
  const paper=!!m.woodRuns;
  const stride=paper?n+1:n;
  if(paper){
    const length=path.slice(1).reduce((l,{p},j)=>l+Math.hypot(...sub(p,path[j].p)),0);
    const r=path[1].r;
    track(m,stride,path.length,phase%1,(phase*11.75)%1,r>.028?2:1,length/(.25+r*8),.23+.14*sin(phase));
  }
  let side;
  for(let i=0;i<path.length;i++){
    const {p,r}=path[i];
    const direction=norm(sub((path[i+1]??path[i]).p,(path[i-1]??path[i]).p));
    side??=cross(direction,Math.abs(direction[1])>.8?[1,0,0]:[0,1,0]);
    const up=norm(cross(direction,side));
    side=cross(up,direction);
    const row=[];
    const c=mix(base,tip,i/(path.length-1));
    for(let j=0;j<stride;j++){
      const t=tau*(j%n)/n;
      const f=3*i/(path.length-1);
      const fluting=paper?.093*cos(3*t+phase+.29*f)+.066*sin(5*t+phase-.18*f)+
        .048*sin(7*t+phase*3+f*1.47)+.021*sin(9*t-f*3.8):
        .13*cos(3*t+phase+.29*i)+.075*sin(5*t+phase-.18*i);
      const d=r*(1+fluting);
      const q=add(add(p,side,d*cos(t)),up,d*sin(t));
      const k=m.vertex(q,tint(c,.29*fluting+.086*cos(t+phase)));
      if(j<n){
        const next=!paper&&j===n-1?k-n+1:k+1;
        if(i)quad(m,k-stride,next-stride,next,k);
        row.push(q);
      }
    }
    rows.push(row);
  }
  const k=m.vertex(path.at(-1).p,tint(tip,-.1));
  for(let j=0;j<n;j++)m.tri(k,k-stride+j,k-stride+(j+1)%n);
  return rows;
}

function roots(m,roll,paper){
  const n=paper?7:4;
  const size=paper?.051:.012;
  const color=paper?hex('#663925'):hex('#493525');
  const green=paper?hex('#646633'):hex('#665539');
  for(let i=0;i<n;i++){
    const t=i*2.4+roll()*.62;
    const p=(u,d,h)=>({p:[size*cos(u)*d,size*h,size*sin(u)*d]});
    const heel={...p(t,.17,1.26+roll()),r:size*.62};
    const knee={...p(t,.97+.23*roll(),.61),r:size*.48};
    const foot={...p(t+.61*roll(),1.39+.43*roll(),.14),r:size*.32};
    const toe={...p(t+.08,2.03+roll()*.78,-.24),r:size*.068};
    stem(m,[heel,knee,foot,toe],5,i%3===0?green:color,color,t);
  }
}
// The skeleton retains the exact nodes of the grammar. Smooth the
// centreline between them, letting the parent's direction influence the
// beginning of a daughter. The first and last sections swell into collars.
function leader(path,parent,subdivisions,phase){
  const samples=[],tip=path.at(-1).r;
  const axes=path.map(({p},i)=>{
    const previous=path[i-1]?.p??parent?.at(-2).p??p;
    return norm(sub(path[i+1]?.p??p,previous));
  });
  const collar=parent?.at(-1).r??0;
  const mature=tip>.024;
  const basal=parent?Math.min(collar*.89,tip*1.39):path[0].r*1.37;
  const apex=tip*(mature?.82:.67);
  for(let i=0;i<path.length-1;i++){
    const a=path[i].p,b=path[i+1].p;
    const span=Math.hypot(...sub(b,a));
    for(let k=0;k<subdivisions;k++){
      const t=k/subdivisions,u=1-t;
      const f=(i+t)/(path.length-1);
      const p=lerp(a,b,t*t*(3-2*t));
      const q=add(add(p,axes[i],t*u*u*span),axes[i+1],-t*t*u*span);
      const knee=parent?.11:.23;
      const width=basal+(apex-basal)*(f*(1.43-.43*f));
      const lip=1+knee*Math.exp(-((f-.076)**2)/.0078)+.076*f**8;
      const twist=.068*cos(phase+9*f)-.05*cos(phase*.72+17*f);
      samples.push({p:q,r:width*lip*(1+twist)});
    }
  }
  samples.push({p:path.at(-1).p,r:apex*1.078});
  return samples;
}

function bark(mesh,path,roll,paper,parent){
  const phase=roll()*tau;
  const r=path.at(-1).r;
  const c=paper?hex('#80442d'):hex('#554331');
  const d=paper?hex('#693927'):hex('#766548');
  const thick=r>.04,medium=r>.024,twig=r<.013;
  const n=!paper?6:thick?22:medium?16:twig?6:11;
  let profile;
  if(paper&&!twig){
    profile=leader(path,parent,thick?5:medium?4:3,phase);
  }else{
    profile=path.map(({p,r},i)=>{
      const f=i/(path.length-1);
      const root=path[0].p.every(x=>Math.abs(x)<.00001);
      return {p,r:r*(paper?.68-.52*f:.93)*(root&&i===0?1.3:1)};
    });
  }
  const rows=stem(mesh,profile,n,c,d,phase);
  if(paper&&!twig)paperBark(mesh,rows,profile,phase,roll);
}

// A lifted lip must start on the real interpolated surface, including
// where the trunk turns and the two diagonals of a panel differ.
function paperBark(m,rows,path,phase,roll){
  const n=rows[0].length;
  function surface(u,v,r){
    const i=Math.floor(v),j=Math.floor(u);
    const x=u-j,y=v-i;
    const a=((j%n)+n)%n,b=(a+1)%n;
    const p=lerp(rows[i][a],rows[i+1][b],Math.min(x,y));
    const q=add(p,sub(x>y?rows[i][b]:rows[i+1][a],rows[i][a]),Math.abs(x-y));
    return add(q,norm(sub(q,lerp(path[i].p,path[i+1].p,y))),r);
  }
  const thick=path.at(-1).r>.021;
  const c=[hex('#a65434'),hex('#773619'),hex('#bb7241'),hex('#61331e')];
  const moss=hex('#69673d');
  const root=path[0].p.every(x=>Math.abs(x)<.00001);
  const low=path[0].p[1]<.82;
  const count=root?57:thick?low?26:12:low?15:5;
  const steps=root?3:2;
  for(let j=0;j<count;j++){
    const u=j*2.41+phase,v=.28+2.4*roll();
    const h=.156+.46*roll(),w=(.26+.41*roll())*n/10;
    track(m,3,steps+1,(u*.32)%1,v%1,.085,.118,2);
    for(let k=0;k<=steps;k++){
      const t=k/steps;
      const y=Math.min(2.99,Math.max(.01,v+(2*t-1)*h))*(rows.length-1)/3;
      const width=w*(.41+sin(t*PI)*.73);
      const x=u+t*.33+roll()*.41;
      const layer=(root||low)&&j>8&&sin(u+v*2.74)>.54?moss:c[j%4];
      const i=m.vertex(surface(x-width,y,-.00032),tint(layer,-.24));
      m.vertex(surface(x,y,.00072+.0014*t),tint(layer,.086));
      m.vertex(surface(x+width,y,.00018+(thick?.0081:.0049)*t*t),tint(layer,j%3===0?.28:.077));
      if(k){quad(m,i-3,i-2,i+1,i);quad(m,i-2,i-1,i+2,i+1);}
    }
  }
  // The periderm splits lengthwise. A dark tear and a thin layer of
  // exposed tissue sit underneath a projecting, folded ochre curl.
  const damage=random((phase*1e7)|0);
  const tears=root?12:n>15?5:low?2:1;
  const amber=hex('#c4753b'),cut=hex('#361815'),paper=hex('#e8a569');
  for(let j=0;j<tears;j++){
    const u=damage()*n,v=.09+.44*damage();
    const length=.21+(.97-v-.21)*damage();
    const w=(.12+.18*damage())*n/10;
    const tip=damage()>.5?1:-1;
    const turn=(damage()-.44)*1.9;
    const edge=c[j%4];
    const scale=n>15?.011:.006;
    const cuts=5;
    track(m,6,cuts+1,damage(),damage(),.13,.28,3);
    for(let k=0;k<=cuts;k++){
      const f=k/cuts,t=tip>0?f:1-f;
      const y=(v+f*length)*(rows.length-1);
      const width=w*(.16+.74*sin(f*PI)+.25*damage());
      const x=u+f*turn+.17*sin(f*10+u)+damage()*.091;
      const lift=scale*(.1+t*t)*(.58+.36*damage());
      const a=m.vertex(surface(x-width*1.56,y,-.00016),edge);
      m.vertex(surface(x-width*.98,y,.00076),amber);
      m.vertex(surface(x-width*.16,y,.00062),cut);
      m.vertex(surface(x-width*.41,y,lift),paper);
      m.vertex(surface(x+width*.52,y,lift*.42),edge);
      m.vertex(surface(x+width*1.8,y,-.00041),tint(edge,-.17));
      if(k)for(let q=a;q<a+5;q++)quad(m,q-6,q-5,q+1,q);
    }
  }
}
function twig(m,p,q,r,c){
  const axis=norm(sub(q,p));
  const up=norm(cross(axis,Math.abs(axis[1])>.8?[1,0,0]:[0,1,0]));
  const left=cross(axis,up);
  for(let j=0;j<3;j++){
    const a=j*tau/3;
    const n=add(add([0,0,0],up,r*cos(a)),left,r*sin(a));
    const i=m.vertex(add(p,n),tint(c,-.07));
    m.vertex(add(q,n,.72),c);
    const next=j===2?i-4:i+2;
    quad(m,i,next,next+1,i+1);
  }
}
const green=hex('#4b622e'),pewter=hex('#a2ad9b');
function blade(m,f,len,w,c,rows,bend){
  const k=m.vertex(f.pos,tint(c,-.14));
  for(let j=1;j<rows;j++){
    const v=j/rows;
    const width=w*sin(PI*v)**.72;
    const rise=-bend*v*v;
    const i=m.vertex(local(f,-width,v*len,rise+width*.24),tint(c,-.04));
    m.vertex(local(f,0,v*len,rise),tint(c,.095));
    m.vertex(local(f,width,v*len,rise+width*.24),tint(c,.022));
    if(j===1){m.tri(k,i,i+1);m.tri(k,i+1,i+2);}
    else{quad(m,i-3,i,i+1,i-2);quad(m,i-2,i+1,i+2,i-1);}
  }
  const i=m.vertex(local(f,0,len,-bend),tint(c,.045));
  m.tri(i-3,i,i-2);m.tri(i-2,i,i-1);
}
function tuft(m,f,draws,roll){
  for(const [j,u] of draws.entries()){
    const leaf=orient(f,[['/',j*137.5],['&',40+35*u],['$']]);
    twig(m,f.pos,along(leaf,.016).pos,.00076,green);
    for(const a of [-35,0,35]){
      const b=orient(leaf,[['f',a?.012:.016],['+',a]]);
      blade(m,b,.022,.0063,tint(green,.06*(roll()-.6)),4,.003);
    }
  }
}
// Additional buds below each terminal tuft. Broadside secondary blades
// share a central rachis with one terminal leaflet and a lateral pair.
// Low shoots can cross the near plane on the way to a fork. Their
// folded blades carry a vein coordinate, distinct from the bark wrap.
function leaflet(m,q,len,w,c,side){
  track(m,3,5,0,0,1,1,-1);
  const curl=side?side*.0012:-.0009;
  for(let j=0;j<5;j++){
    const t=[0,.233,.586,.879,1][j];
    const a=w*[.056,.69,.93,.61,.072][j];
    const X=t*t*curl;
    const Y=t*len;
    const Z=.0018*sin(t*PI)-t*t*.0021;
    const h=a*.27;
    const i=m.vertex(local(q,X-a,Y,Z+h+curl*t*.29),tint(c,-.096));
    m.vertex(local(q,X,Y,Z),tint(c,.082));
    m.vertex(local(q,X+a,Y,Z+h-curl*t*.29),tint(c,-.016));
    if(j){
      quad(m,i-3,i,i+1,i-2);
      quad(m,i-2,i+1,i+2,i-1);
    }
  }
}
function spurLeaf(m,f,roll,detailed){
  const dye=roll()<.24?hex('#718042'):hex('#364f31');
  const b=local(f,0,.014,0);
  const k=m.vertex(local(f,-.00074,0,0),dye);
  m.vertex(local(f,.00074,0,0),dye);
  m.vertex(b,tint(dye,.062));
  m.tri(k,k+1,k+2);
  for(const side of [-1,0,1]){
    const q=orient({...f,pos:b},[['+',side*56]]);
    const width=.0078+.0024*roll();
    const len=.021+.004*roll();
    if(detailed){
      leaflet(m,q,len*(side?.94:1.11),width*.82,dye,side);
      continue;
    }
    const i=m.vertex(local(q,-width,len*.59,.0021),dye);
    m.vertex(local(q,width,len*.52,.0012),tint(dye,.03));
    m.tri(k+2,i,i+1);
    if(side){
      m.vertex(local(q,0,len,-.0018),dye);
      m.tri(i,i+2,i+1);
    }else{
      m.vertex(local(q,-width*.61,len*.91,-.00086),dye);
      m.vertex(local(q,width*.47,len,-.0018),tint(dye,.083));
      quad(m,i,i+2,i+3,i+1);
    }
  }
}
function spur(m,path,roll,emit){
  const axis=norm(sub(path.at(-1).p,path[0].p));
  const across=norm(cross(axis,Math.abs(axis[1])>.9?[0,0,1]:[0,1,0]));
  const up=cross(axis,across);
  const phase=roll()*360;
  for(let j=0;j<7;j++){
    const i=j<3?0:j<5?1:2;
    const root=lerp(path[i].p,path[i+1].p,.09+.32*(j%3)+.14*roll());
    const d=ray({H:axis,L:across,U:up,pos:root},phase+137.5*j,39+roll()*33);
    const foot=along(d,.028+.029*roll()).pos;
    const tip=add(along(d,.056+.049*roll()).pos,[0,.025+roll()*.044,0]);
    const wood=hex('#6e4932');
    twig(m,root,foot,.0021,wood);twig(m,foot,tip,.0014,wood);
    const H=norm(sub(tip,foot)),L=norm(cross(d.U,H));
    for(let k=0;k<7;k++){
      const pos=lerp(foot,tip,1-k*.116);
      const frame=orient({H,L,U:cross(H,L),pos},[['/',137.5*k],['&',36+45*roll()],['$']]);
      emit(frame);
    }
    if(j===1||j===5){
      const fork=ray({pos:foot,H,L,U:cross(H,L)},phase+137.5*j,57+12*roll());
      const b=along(fork,.052+.024*roll());
      twig(m,foot,b.pos,.0011,wood);
      for(let k=0;k<5;k++){
        const leaf=orient(b,[['f',-.003*k],['/',128*k],['&',41+28*roll()],['$']]);
        emit(leaf);
      }
    }
  }
}
function broadBlade(m,f,draw,roll){
  const len=.04*(.8+.3*draw),wide=len*.29;
  const tintLeaf=mix(hex('#27462a'),hex('#657036'),roll());
  const rollAngle=.51*(roll()-.5),bend=len*(roll()*.31+.074);
  const n=5;
  const k=m.vertex(f.pos,tint(tintLeaf,-.074));
  m.vertex(f.pos,tint(pewter,-.23));
  for(let j=1;j<n;j++){
    const t=j/n,width=wide*(.057+.98*sin(t*PI)**.69);
    const y=t*len;
    const h=-bend*t*t;
    const left=local(f,-width,y,h+width*(.27+rollAngle));
    const right=local(f,width,y,h+width*(.27-rollAngle));
    const middle=local(f,0,y,h);
    const i=m.vertex(left,tint(tintLeaf,-.04+.08*t));
    m.vertex(middle,tint(tintLeaf,.16-.09*t));
    m.vertex(right,tint(tintLeaf,.037));
    m.vertex(left,pewter);
    m.vertex(add(middle,f.U,-.00037),tint(pewter,-.09));
    m.vertex(right,mix(pewter,green,.2));
    // The lower sheet has its own fan, including independent normals
    // at the petiole and apex. Smoothing the two sides together would
    // cancel the normals where the rolled edges meet.
    if(j===1){
      m.tri(k,i,i+1);m.tri(k,i+1,i+2);
      m.tri(k+1,i+4,i+3);m.tri(k+1,i+5,i+4);
    }else{
      quad(m,i-6,i,i+1,i-5);quad(m,i-5,i+1,i+2,i-4);
      quad(m,i-3,i-2,i+4,i+3);quad(m,i-2,i-1,i+5,i+4);
    }
  }
  const tip=m.vertex(local(f,0,len,-bend),tintLeaf);
  m.vertex(local(f,0,len,-bend),pewter);
  m.tri(tip-6,tip,tip-5);m.tri(tip-5,tip,tip-4);
  m.tri(tip-3,tip-2,tip+1);m.tri(tip-2,tip-1,tip+1);
  // Short, decussate axillary pairs below the corymb.
  if(f.w<.005&&roll()<.37){
    const bud=ray(f,roll()*360,27+roll()*12);
    const end=along(bud,.015+.008*roll()).pos;
    twig(m,f.pos,end,.00084,hex('#847345'));
    for(const side of [0,180]){
      const b=orient({...bud,pos:end},[['/',side],['&',51],['$']]);
      blade(m,b,len*.66,.0064,side?tintLeaf:mix(tintLeaf,pewter,.38),3,.002);
    }
  }
}
function corymb(m,f,o,roll){
  const yellow=hex('#ffce15'),saffron=hex('#cd7013'),pollen=hex('#ffde37');
  m.studySpans??=[];
  for(let k=0;k<o.heads;k++){
    const out=Math.sqrt(k/o.heads);
    const stalk=ray(f,k*137.5,55*out);
    const head=orient(stalk,[['f',.012+.025*out],['^',55*out]]);
    const foot=along(head,-.0026).pos;
    twig(m,f.pos,foot,.00053,hex('#81804c'));
    const start=m.idx.length;
    const root=m.vertex(foot,hex('#667334'));
    const phase=roll()*45,opened=.63+.39*roll();
    const crown=m.vertex(local(head,0,.00188,0),saffron);
    for(let j=0;j<9;j++){
      const t=j*tau/9;
      const i=m.vertex(local(head,.00236*cos(t),0,.00236*sin(t)),hex('#947827'));
      m.vertex(local(head,.00166*cos(t+.31),.00213+.00088*roll(),.00166*sin(t+.31)),pollen);
      const next=j===8?i-16:i+2;
      m.tri(root,i,next);m.tri(crown,i,i+1);m.tri(crown,i+1,next);m.tri(i,next,i+1);
    }
    const centre=m.vertex(local(head,0,.00342,0),pollen);
    m.tri(centre,crown+1,crown+7);m.tri(centre,crown+7,crown+13);m.tri(centre,crown+13,crown+1);
    for(let j=0;j<8;j++){
      const b=ray(head,phase+j*45,74*opened+11*roll());
      const len=.00533+.00156*roll(),width=.00083+.00043*roll();
      const left=m.vertex(local(b,-width*.47,.00133,.00043),saffron);
      m.vertex(local(b,width*.47,.00133,.00043),saffron);
      m.vertex(local(b,-width,len*.71,-.00008),yellow);
      m.vertex(local(b,width,len*.71,-.00008),yellow);
      quad(m,left,left+2,left+3,left+1);
      for(let l=0;l<5;l++){
        const s=(l-2)/2;
        const i=m.vertex(local(b,width*s*.9,len*(l%2?.92:1)-.00021*s*s,-.00012+.00021*opened+.00028*s*s),l%2?yellow:pollen);
        if(l>0)m.tri(l<3?left+2:left+3,i-1,i);
        if(l===2)m.tri(left+2,i,left+3);
      }
    }
    m.studySpans.push([start,m.idx.length,'head']);
  }
}

export function growTreeDetailV1(model,options={},visit){
  if(!['polylepis','gynoxys'].includes(model))throw Error('No tree detail for '+model);
  const {settings,organs,paths}=recover(model,options,visit);
  const mesh=new Mesh(),wood=random(settings.seed^65073),shoot=random(settings.seed^51607);
  if(model==='polylepis')mesh.woodRuns=[];
  const key=p=>p.map(x=>Math.round(x*1e7)).join(',');
  const parents=new Map();
  for(const path of paths){
    bark(mesh,path,wood,model==='polylepis',parents.get(key(path[0].p)));
    parents.set(key(path.at(-1).p),path);
  }
  for(const {name,f,draws} of organs){
    if(name==='leaf')broadBlade(mesh,f,draws[0],shoot);
    else if(name==='tuft')tuft(mesh,f,draws,shoot);
    else corymb(mesh,f,settings,shoot);
  }
  if(model==='polylepis'){
    // Spend the same leaflet budget around the open belt below the
    // crown. Score a whole orbit, so turning past the stem can expose
    // fine leaves on either side. The higher seed has few low shoots.
    const sprays=[];
    function queue(f){
      // Keep the grammar's random stream unchanged by the choice of detail.
      const [x,y,z]=f.pos;
      const distance=Math.hypot(y-.58,Math.hypot(x,z)-1.04);
      sprays.push({f,distance,draws:Array.from({length:7},()=>shoot())});
    }
    for(const path of paths)if(path.at(-1).r<.013)spur(mesh,path,shoot,queue);
    const low=sprays.filter(({f})=>f.pos[1]>.01).sort((a,b)=>a.distance-b.distance);
    for(const entry of low.slice(0,505))entry.detailed=true;
    for(const {f,draws,detailed} of sprays){
      let k=0;
      spurLeaf(mesh,f,()=>draws[k++],detailed);
    }
  }
  roots(mesh,wood,model==='polylepis');
  return mesh;
}
