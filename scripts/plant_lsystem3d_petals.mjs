// Metric turtle-space surfaces shared by the original walk’s optional close-up painters.
import {hex,mix,patch,orient,local} from './plant_lsystem3d.mjs';

const tau=2*Math.PI;
const {sin,cos,PI}=Math;
const buff=hex('#efe3c4'),ivory=hex('#fff8e7'),shadow=hex('#462b32');
const amber=hex('#eeaf28'),olive=hex('#657338'),straw=hex('#b1a365');
const tint=(c,x)=>mix(c,x<0?shadow:ivory,Math.abs(x));
const arch=t=>Math.max(0,sin(PI*t));
const along=(frame,h)=>orient(frame,[['f',h]]);
const aim=(frame,a,tilt)=>orient(frame,[['/',a],['&',tilt]]);
// Follow the approved blade's non-linear curvature. Integrate once per
// station so the ribs, teeth and distal tip all share its drooping midline.
function arc(length,bend,rows){
  const points=[[0,0]];
  let h=0,d=0;
  for(let i=0;i<rows;i++){
    const a=bend*((i+.5)/rows)**1.5;
    h+=length*cos(a)/rows;d+=length*sin(a)/rows;
    points.push([h,d]);
  }
  return t=>points[Math.round(t*rows)];
}

const polar=(f,a,r,h)=>orient(f,[['/',a],['&',90],['f',r],['^',90],['f',h]]);

// The frame at the lip has H pointing out of the flower. The first and
// last samples need not close, so an urn can turn inward past its rim.
// Weld the seam and let a tube gain samples towards its flared lip.
// Consecutive rows may have different counts. Advance the side whose
// next spoke comes first instead of skipping across one of the folds.
function whorl(mesh,f,counts,point){
  if(counts.length>=5)mesh.onWhorl?.(mesh.pos.length/3,counts);
  let prev,old;
  for(let row=0;row<counts.length;row++){
    const n=counts[row],ring=[];
    for(let k=0;k<n;k++){
      const {p,c}=point(row,k/n,k);
      ring.push(mesh.vertex(local(f,...p),c));
    }
    if(row>0){
      let a=0,b=0;
      while(a<old||b<n){
        const v=prev[a%old],w=ring[b%n];
        if((a+1)*n<=(b+1)*old)mesh.tri(v,prev[++a%old],w);
        else mesh.tri(v,ring[++b%n],w);
      }
    }
    prev=ring;old=n;
  }
}

function shell(mesh,f,rows,sides=8,corrugation=0){
  whorl(mesh,f,rows.map(()=>sides),(row,u)=>{
    const [h,w,c,b=0]=rows[row],v=row/(rows.length-1);
    const a=u*tau,r=w*(1+corrugation*cos(5*a+v));
    return {p:[cos(a)*r,h,sin(a)*r+b],c:tint(c,.075*cos(a-.79))};
  });
}
function dart(mesh,f,len,r,c,cap=c,sides=5){
  shell(mesh,f,[[0,r,c],[len,.61*r,cap]],sides);
}

function kernel(mesh,f,len,r,c,mark,sides=6){
  shell(mesh,f,[[-.5*len,.1*r,tint(c,-.17)],[-.27*len,r,c],[.28*len,r,c],[.5*len,.03*r,mark]],sides);
}

// The anther is carried on the filament. Its two lobes swell end to
// end around a paler connective, then split along their exposed face.
function pollen(mesh,axis,len,r,gold,rich=true){
  const tip=hex('#fff2a9'),ochre=hex('#aa6326');
  const caps=rich?[4,8,10,10,8,4]:[3,5,6,5,3];
  for(const sign of [-1,1]){
    whorl(mesh,axis,caps,(row,u)=>{
      const a=u*tau,t=row/(caps.length-1),s=(t-.5)*PI;
      const w=r*(.05+.95*cos(s)**.74);
      const marking=Math.max(0,cos(a-.64))**4;
      const x=sign*(.31*r+.16*w)+.55*w*cos(a);
      const z=w*(.62*sin(a)-.11*marking)+.28*r*(1-cos(s));
      const c=mix(ochre,gold,.42+.48*cos(s)+.07*sin(4*a));
      return {p:[x,.49*len*sin(s)+sign*.034*len,z],c:mix(c,tip,.34*marking+Math.max(0,t-.67))};
    });
  }
  if(rich)for(let i=0;i<16;i++){
    const a=i*2.4,s=(i/16-.5)*PI;
    const w=r*(.05+.95*cos(s)**.74);
    const x=(i%2?1:-1)*(.31*r+.16*w)+.5*w*cos(a);
    const y=.45*len*sin(s),z=.57*w*sin(a)+.28*r*(1-cos(s));
    const at={...axis,pos:local(axis,x,y,z)};
    const grain=aim(at,a*180/PI,80);
    dart(mesh,grain,.19*r,.09*r,gold,tip,3);
  }
}

function blade(mesh,f,len,w,base,edge,options={}){
  const {bend=0,cup=.26,twist=0,shape=.74,rows=8,cols=4,teeth=0,vein=.08}=options;
  patch(mesh,f,cols,rows,(s,t)=>{
    const u=s*2-1;
    const width=w*(.024+arch(t)**shape)*(1+.2*(t-.5))*(1-teeth*(Math.round(t*rows)%2));
    const depth=arch(t)*bend+width*(u*u*cup+twist*u*t);
    const pigment=mix(base,edge,.12+.88*t);
    return {p:[width*u,t*len,depth],c:tint(pigment,u===0?vein:.075*u+.036*u*u)};
  });
}

export {tau,buff,ivory,amber,olive,straw,tint,arch,along,aim,polar,arc,shell,whorl,dart,kernel,pollen,blade};
