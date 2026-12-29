// Offline, local diffuse visibility. Accumulate projected triangles from
// the sky and surrounding ground on the final, posed individual. Preserve
// the original topology, vertex order, attachment points and material slots.
// A two-sided leaf can receive light from either side. Its own near-depth
// samples are deliberately excluded. No baked directional shadow.
const clamp=x=>Math.max(0,Math.min(1,x));

export function canopyShelter(mesh,{spacing=.003,reach=.16,samples=26,opacity}={}){
  if(!(spacing>0&&reach>0&&Number.isInteger(samples)&&samples>0))throw Error('Invalid sampling parameters');
  const {pos,idx}=mesh,count=pos.length/3;
  const u=new Float32Array(count),v=new Float32Array(count),z=new Float32Array(count);
  const sheltered=new Float32Array(count);
  let normalizer=0;
  for(let j=0;j<samples;j++){
    const a=2.399963229728653*j,high=2*(j+.5)/samples-1;
    const s=Math.sin(a),c=Math.cos(a),flat=Math.sqrt(1-high*high);
    const dx=c*flat,dz=s*flat;
    // Ambient light in the high Andes is strongest overhead. Keep a
    // ground bounce, avoiding a painted-black underside on curved leaves.
    const weight=.77+.49*high;
    normalizer+=weight;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(let i=0;i<count;i++){
      const x=pos[i*3],y=pos[i*3+1],w=pos[i*3+2];
      const px=(s*x-c*w)/spacing,py=(y*flat-high*(x*c+w*s))/spacing;
      u[i]=px;v[i]=py;z[i]=x*dx+y*high+w*dz;
      left=Math.min(left,px);right=Math.max(right,px);
      top=Math.min(top,py);bottom=Math.max(bottom,py);
    }
    const width=Math.ceil(right-left)+6,height=Math.ceil(bottom-top)+6;
    const depth=new Float32Array(width*height).fill(-Infinity);
    const coverage=new Float32Array(width*height);
    for(let i=0;i<count;i++){u[i]+=2-left;v[i]+=2-top;}
    for(let k=0;k<idx.length;k+=3){
      const p=idx[k],q=idx[k+1],r=idx[k+2];
      const x=u[p],y=v[p],x1=u[q],y1=v[q],x2=u[r],y2=v[r];
      const l=Math.ceil(Math.min(x,x1,x2)),w=Math.floor(Math.max(x,x1,x2));
      const t=Math.ceil(Math.min(y,y1,y2)),h=Math.floor(Math.max(y,y1,y2));
      if(l>w||t>h)continue;
      const area=(x1-x)*(y2-y)-(y1-y)*(x2-x);
      if(Math.abs(area)<1e-7)continue;
      const ax=(y2-y)/area,ay=(x-x2)/area,bx=(y-y1)/area,by=(x1-x)/area;
      const amount=opacity?.[p]??1;
      for(let iy=t;iy<=h;iy++){
        let a=(l-x)*ax+(iy-y)*ay,b=(l-x)*bx+(iy-y)*by;
        for(let ix=l;ix<=w;ix++,a+=ax,b+=bx){
          if(a<0||b<0||a+b>1)continue;
          const d=z[p]+a*(z[q]-z[p])+b*(z[r]-z[p]),pixel=iy*width+ix;
          if(d>depth[pixel]){depth[pixel]=d;coverage[pixel]=amount;}
        }
      }
    }
    const bias=.88*spacing;
    for(let i=0;i<count;i++){
      const x=Math.floor(u[i]),y=Math.floor(v[i]);
      let seen=0;
      for(let k=0;k<4;k++){
        const px=x+(k&1),py=y+(k>>1),at=py*width+px,dist=depth[at]-z[i];
        if(dist<=bias)continue;
        const filter=(1-Math.abs(px-u[i]))*(1-Math.abs(py-v[i]));
        seen+=filter*coverage[at]*clamp((dist-bias)/(1.33*bias))*(.29+.71*reach/(reach+dist));
      }
      sheltered[i]+=seen*weight;
    }
  }
  for(let i=0;i<count;i++)sheltered[i]/=normalizer;
  return sheltered;
}

export function shadePlant(mesh,options={}){
  const shade=canopyShelter(mesh,options);
  const {strength=.56,floor=.35,tissue}=options;
  for(let i=0;i<shade.length;i++){
    const t=clamp((shade[i]-.09)/.63);
    const dark=Math.min(1-floor,strength*t*t*(3-2*t)*(tissue?.[i]??1));
    // Stored colours are sRGB bytes in the turtle. Cooler bounce fills
    // the underside. toGLB converts this pigment to linear vertex colour.
    for(let k=0;k<3;k++)mesh.col[3*i+k]=Math.round(mesh.col[3*i+k]*(1-dark*(1-.035*k)));
  }
  return shade;
}

// Sample at the scale of one corolla. The 1.5 m raceme tree and a low
// rosette need different grids to resolve the spaces between petals.
// Values are in millimetres. This is a local lighting study, independent
// of the incident sun and sky that are evaluated in the game.
const bloomScale={
  eryngium:.19,cerastioides:.13,orthrosanthus:.53,epidendrum:.46,pedicularis:.23,
  gaultheria:.23,chuquiraga:.38,pinguicula:.16,oreocallis:1.24,brachyotum:.47,
  valeriana:.24,lupinus:.56,berberis:.6,gentianella:.16,hyssopifolia:.29,
};
export function flowerShelter(mesh,model){
  const spacing=bloomScale[model]/1000;
  if(!Number.isFinite(spacing))throw Error('Missing optical spacing for '+model);
  // Leave the pollen and illuminated lips luminous. Darken the heart
  // of a spike or an enclosed head more strongly than its outer rim.
  const tissue=new Float32Array(mesh.pos.length/3).fill(.6);
  for(const [first,w,h,kind] of mesh.surfacesAt){
    const count=w?w*h:h.reduce((a,b)=>a+b,0);
    const gain=kind===3?.65:kind<=2?.98:kind===5?.73:.81;
    tissue.fill(gain,first,first+count);
  }
  return shadePlant(mesh,{spacing,reach:spacing*37,samples:34,strength:.38,tissue});
}
