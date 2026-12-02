export const experiments = [
  {
    "id": "colonization",
    "title": "Space colonization",
    "year": "2007",
    "paper": "https://algorithmicbotany.org/papers/colonization.egwnp2007.html",
    "param": "Attraction radius",
    "min": 20,
    "max": 120,
    "initial": 65,
    "explain": "Step through branches growing toward a set of crown points. Increase the radius to let branches detect more targets.",
    "limits": "2D nearest-node attraction, averaged direction, point removal. Next: 3D crown volumes, spatial indexing and branch radii.",
    "application": "Polylepis and irregular shrub crowns"
  },
  {
    "id": "rendering",
    "title": "Mesh and rendering",
    "year": "1990",
    "paper": "https://algorithmicbotany.org/papers/",
    "param": "Branching order",
    "min": 1,
    "max": 4,
    "initial": 3,
    "explain": "Inspect the actual Gynoxys mesh with triangle edges overlaid. Compare the generated triangle count with the count for 1,000 copies.",
    "limits": "Actual repository generator; Canvas orthographic projection, not GPU benchmarking. Next: same-individual LOD, Three.js instancing, FPS and draw calls.",
    "application": "Game vegetation budget"
  },
  {
    "id": "community",
    "title": "Plant communities",
    "year": "2002",
    "paper": "https://algorithmicbotany.org/papers/eco.gi2002.html",
    "param": "Competition distance",
    "min": 3,
    "max": 35,
    "initial": 13,
    "explain": "Compare clustering, moisture preference and minimum spacing in a synthetic habitat.",
    "limits": "Seeded rejection sampling; synthetic habitat, not a calibrated species distribution. Next: use DEM, land cover, field records and spatial indexes.",
    "application": "Pajonal, wet cushions and woodland patches"
  },
  {
    "id": "venation",
    "title": "Leaf venation",
    "year": "2005",
    "paper": "https://algorithmicbotany.org/papers/venation.sig2005.html",
    "param": "Vein attraction radius",
    "min": 15,
    "max": 100,
    "initial": 50,
    "explain": "Grow a network toward sources within a leaf silhouette.",
    "limits": "2D open network using shared colonization; no auxin dynamics or closed vein loops. Next: growing outline and reticulate connections.",
    "application": "Leaf textures and SVG botanical plates"
  },
  {
    "id": "leaf",
    "title": "Leaf shape",
    "year": "2017",
    "paper": "https://algorithmicbotany.org/papers/leaves2017.html",
    "param": "Margin lobing",
    "min": 0,
    "max": 100,
    "initial": 30,
    "explain": "Compare a smooth blade with lobed or serrated margins as it expands.",
    "limits": "Parametric outline, not the paper's developmental model. Next: vascular-guided growth and compound leaves.",
    "application": "Reusable leaf profiles"
  },
  {
    "id": "physics",
    "title": "Plant mechanics",
    "year": "2023",
    "paper": "https://algorithmicbotany.org/papers/#theses",
    "param": "Stiffness",
    "min": 10,
    "max": 100,
    "initial": 50,
    "explain": "Watch a flexible stalk bend and oscillate under a periodic wind load.",
    "limits": "Damped spring approximation with a bent centerline; no fracture or full mechanics. Next: segment constraints and contact, breakage and detached pieces.",
    "application": "Puya wind and animal contact"
  },
  {
    "id": "pigment",
    "title": "Reaction–diffusion",
    "year": "2021",
    "paper": "https://algorithmicbotany.org/papers/pigmentation_patterns.sigasia2021.html",
    "param": "Feed rate ×1000",
    "min": 15,
    "max": 60,
    "initial": 36,
    "explain": "Observe a Gray–Scott reaction–diffusion field evolve; change feed rate to explore patterns.",
    "limits": "Small explicit finite-difference grid; not calibrated flower pigmentation. Next: map to petal UVs and combine with veins.",
    "application": "Orchid and flower textures"
  },
  {
    "id": "flowers",
    "title": "Dense inflorescences",
    "year": "2016",
    "paper": "https://algorithmicbotany.org/papers/inflorescence.sig16.html",
    "param": "Divergence angle",
    "min": 90,
    "max": 160,
    "initial": 137.5,
    "explain": "Place florets first, then connect supporting stalks; compare angle and development.",
    "limits": "Golden-angle sampling and direct stalks; not the full self-organizing branching or petal collision algorithm. Next: branching support graph and collision relaxation.",
    "application": "Gynoxys corymbs and valeriana"
  },
  {
    "id": "sketch",
    "title": "Tree sketching",
    "year": "2012",
    "paper": "https://algorithmicbotany.org/papers/TreeSketch.SBM2012.html",
    "param": "Brush radius",
    "min": 10,
    "max": 80,
    "initial": 32,
    "explain": "Click or drag on the canvas to add attraction targets. Grow toward your sketch.",
    "limits": "Interactive 2D attraction brush; not TreeSketch itself. Next: pruning, 3D brushes and editing constraints.",
    "application": "Art-directed Polylepis crowns"
  },
  {
    "id": "illustration",
    "title": "Scientific illustration",
    "year": "2003",
    "paper": "https://algorithmicbotany.org/papers/goodlines.eg2003.html",
    "param": "Line density",
    "min": 1,
    "max": 12,
    "initial": 6,
    "explain": "Compare sparse contours and increasing internal detail on a generated leaf.",
    "limits": "Stylized parametric contour and vein lines, not mesh feature extraction. Next: silhouette, crease and suggestive contour extraction from meshes.",
    "application": "Botanical SVG export"
  },
  {
    "id": "development",
    "title": "Plant development",
    "year": "1993",
    "paper": "https://algorithmicbotany.org/papers/animdev.sig93.html",
    "param": "Growth rate",
    "min": 20,
    "max": 100,
    "initial": 65,
    "explain": "Scrub a timeline from rosette to flowering spike, including staged flower opening.",
    "limits": "Explicit illustrative stages, not a developmental reproduction. Next: time-parametric L-system modules and persistent organ IDs.",
    "application": "Puya lifecycle animation"
  },
  {
    "id": "interaction",
    "title": "Plant–animal interaction",
    "year": "2002",
    "paper": "https://algorithmicbotany.org/papers/insect.cea2002.html",
    "param": "Branch depth",
    "min": 1,
    "max": 5,
    "initial": 3,
    "explain": "Watch a small insect traverse a branch graph instead of individual triangles.",
    "limits": "Deterministic depth-first traversal, not a behavioral foraging model. Next: food, branch diameter, path selection and animation.",
    "application": "Beetle movement and bird perches"
  },
  {
    "id": "environment",
    "title": "Environmental growth",
    "year": "1996",
    "paper": "https://algorithmicbotany.org/papers/enviro.sig96.html",
    "param": "Obstacle radius",
    "min": 15,
    "max": 95,
    "initial": 55,
    "explain": "Grow branches toward light while avoiding a rock in their path.",
    "limits": "2D local attraction and obstacle rejection; not bidirectional physiology. Next: light queries, wind bias and neighboring plants.",
    "application": "Cliff and ravine vegetation"
  },
  {
    "id": "selforg",
    "title": "Self-organizing trees",
    "year": "2009",
    "paper": "https://algorithmicbotany.org/papers/selforg.sig2009.html",
    "param": "Crowding threshold",
    "min": 5,
    "max": 50,
    "initial": 20,
    "explain": "Compare branches competing for space, with crowded growth points suppressed.",
    "limits": "Toy local competition using attraction points; no internal signaling or validated light model. Next: bud fate, resource allocation and light exposure.",
    "application": "Asymmetric shrub and forest crowns"
  },
  {
    "id": "hair",
    "title": "Hairy plants",
    "year": "2004",
    "paper": "https://algorithmicbotany.org/papers/hairy.pg2004.html",
    "param": "Hair density",
    "min": 10,
    "max": 180,
    "initial": 80,
    "explain": "Generate short fibers along a leaf margin and compare density.",
    "limits": "Procedural 2D slivers; not the full paper model. Next: surface sampling, hair cards and LOD.",
    "application": "Woolly Puya and pale Gynoxys"
  },
  {
    "id": "terrain",
    "title": "Terrain and rivers",
    "year": "1993",
    "paper": "https://algorithmicbotany.org/papers/mountains.gi93.html",
    "param": "Terrain roughness",
    "min": 5,
    "max": 90,
    "initial": 45,
    "explain": "Explore a seeded height field and trace downslope flow from high points.",
    "limits": "Synthetic multi-frequency height field and steepest-descent paths; not the paper's fractal river model. Next: terrain-aware hydrology and real DEM overlays.",
    "application": "Supplementary Cajas terrain details"
  },
  {
    "id": "variation",
    "title": "Variation through growth",
    "year": "2005",
    "paper": "https://algorithmicbotany.org/papers/variation.eg2005.html",
    "param": "Wind exposure",
    "min": 0,
    "max": 100,
    "initial": 50,
    "explain": "Compare related individuals grown with the same rules and different local exposure.",
    "limits": "Recursive branches with seeded variation and directional bias; not a biological growth calibration. Next: share plant topology and use field observations.",
    "application": "Wind-exposed versus sheltered shrubs"
  },
  {
    "id": "ecosystems",
    "title": "Ecosystem rendering",
    "year": "1998",
    "paper": "https://algorithmicbotany.org/papers/ecosys.sig98.html",
    "param": "Population",
    "min": 20,
    "max": 500,
    "initial": 150,
    "explain": "Compare many repeated plant silhouettes against reusable representative shapes.",
    "limits": "2D representative geometry visualization; no GPU timing. Next: Three.js instancing, culling, impostors and measured performance.",
    "application": "Landscape-scale asset reuse"
  },
  {
    "id": "phyllotaxis",
    "title": "Spirals and phyllotaxis",
    "year": "2026",
    "paper": "https://algorithmicbotany.org/papers/GoldenAngle2026.html",
    "param": "Divergence angle",
    "min": 90,
    "max": 160,
    "initial": 137.5,
    "explain": "Change the angle between successive organs and watch spiral packing emerge.",
    "limits": "Fermat spiral with fixed divergence, not a developmental mechanism. Next: inhibition fields and variable angle.",
    "application": "Puya rosettes and composite flower heads"
  }
];
export function seeded(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function colonize(points,steps,radius,{root=[400,430],obstacle=null,spacing=0}={}){
 let nodes=[{x:root[0],y:root[1],p:-1}],targets=points.map(p=>p.slice());
 for(let step=0;step<steps&&targets.length&&nodes.length<1500;step++){
  let sums=new Map(),remaining=[];
  for(const [x,y] of targets){let d=Infinity,nearest=0;for(let i=0;i<nodes.length;i++){const n=nodes[i],v=Math.hypot(x-n.x,y-n.y);if(v<d){d=v;nearest=i}}
   if(d<9)continue;remaining.push([x,y]);if(d>radius&&nodes.length>1)continue;const n=nodes[nearest],s=sums.get(nearest)||[0,0];s[0]+=(x-n.x)/d;s[1]+=(y-n.y)/d;sums.set(nearest,s)}
  targets=remaining;
  if(!sums.size&&targets.length){let n=nodes[nodes.length-1],p=targets.reduce((best,p)=>Math.hypot(p[0]-n.x,p[1]-n.y)<Math.hypot(best[0]-n.x,best[1]-n.y)?p:best,targets[0]);sums.set(nodes.length-1,[p[0]-n.x,p[1]-n.y])}
  let added=[];for(const [i,s] of sums){const n=nodes[i],d=Math.hypot(...s);if(!d)continue;let x=n.x+9*s[0]/d,y=n.y+9*s[1]/d;if(obstacle&&Math.hypot(x-obstacle[0],y-obstacle[1])<obstacle[2]){const side=x<obstacle[0]?-1:1;x=n.x+side*9;y=n.y-2;if(Math.hypot(x-obstacle[0],y-obstacle[1])<obstacle[2])continue}if(nodes.concat(added).some(v=>Math.hypot(v.x-x,v.y-y)<Math.max(3,spacing)))continue;added.push({x,y,p:i})}if(!added.length)break;nodes.push(...added)
 }return {nodes,targets};
}
function reaction(seed,feed,steps){const n=64,size=n*n,r=seeded(seed);let a=new Float32Array(size).fill(1),b=new Float32Array(size),aa=new Float32Array(size),bb=new Float32Array(size);for(let k=0;k<12;k++){let x=8+Math.floor(r()*48),y=8+Math.floor(r()*48);for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){a[(y+j)*n+x+i]=.5;b[(y+j)*n+x+i]=.25}}
 for(let t=0;t<steps;t++){for(let y=0;y<n;y++)for(let x=0;x<n;x++){let i=y*n+x,l=y*n+(x+n-1)%n,rr=y*n+(x+1)%n,u=((y+n-1)%n)*n+x,d=((y+1)%n)*n+x;let v=a[i]*b[i]*b[i];aa[i]=Math.max(0,Math.min(1,a[i]+.2*(a[l]+a[rr]+a[u]+a[d]-4*a[i])-v+feed*(1-a[i])));bb[i]=Math.max(0,Math.min(1,b[i]+.1*(b[l]+b[rr]+b[u]+b[d]-4*b[i])+v-(feed+.061)*b[i]))} [a,aa]=[aa,a];[b,bb]=[bb,b]}return {n,b};
}
export function draw(ctx,id,value,progress,seed,brush,mesh){
 const r=seeded(seed),W=800,H=480,t=progress/100;ctx.clearRect(0,0,W,H);ctx.fillStyle="#eef1e7";ctx.fillRect(0,0,W,H);
 const line=(x,y,X,Y,c="#75654d",w=2)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()};
 const dot=(x,y,s,c)=>{ctx.beginPath();ctx.arc(x,y,s,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 const leaf=(x,y,a=0,s=1)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-22,-22,0,-47);ctx.quadraticCurveTo(22,-22,0,0);ctx.fillStyle="#6c8753";ctx.fill();ctx.restore()};
 const tree=(x,y,angle,len,depth,wind=0,edges=[])=>{if(depth<0||len<2)return edges;const X=x+Math.sin(angle)*len,Y=y-Math.cos(angle)*len;edges.push([x,y,X,Y]);line(x,y,X,Y,"#76614a",1+depth*1.4);if(depth===0){leaf(X,Y,angle,.55);return edges}for(const side of [-1,1])tree(X,Y,angle+side*(.38+r()*.2)+wind,len*.69,depth-1,wind,edges);return edges};
 if(["colonization","venation","sketch","environment","selforg"].includes(id)){
  let pts=[];for(let i=0;i<160;i++){const a=r()*Math.PI*2,d=Math.sqrt(r());pts.push([400+Math.cos(a)*d*(id==="venation"?145:210),220+Math.sin(a)*d*165])}
  if(id==="sketch"&&brush.length)pts=brush;
  if(id==="venation"){ctx.beginPath();ctx.moveTo(400,415);ctx.quadraticCurveTo(95,200,400,45);ctx.quadraticCurveTo(705,200,400,415);ctx.fillStyle="#bed09e";ctx.fill();pts=pts.filter(([x,y])=>Math.abs(x-400)<145*Math.sin(Math.PI*(y-45)/370))}
  const obstacle=id==="environment"?[400,300,value]:null;if(obstacle)dot(...obstacle,"#91958b");
  const result=colonize(pts,Math.round(t*75),id==="selforg"||id==="environment"||id==="sketch"?100:value,{obstacle,spacing:id==="selforg"?value/5:0});
  for(const p of result.targets)dot(p[0],p[1],2,"#90a86b");for(const n of result.nodes)if(n.p>=0){const p=result.nodes[n.p];line(p.x,p.y,n.x,n.y,id==="venation"?"#4d7044":"#76614a",id==="venation"?1.3:2)}
  return result.nodes.length+" nodes · "+result.targets.length+" remaining targets";
 }
 if(id==="rendering"){
  if(!mesh)return "Mesh unavailable";
  const p=mesh.pos,idx=mesh.idx,verts=[];let max=0;for(let i=0;i<p.length;i+=3)max=Math.max(max,Math.abs(p[i]),Math.abs(p[i+1]),Math.abs(p[i+2]));const scale=350/Math.max(max,.01),a=t*Math.PI*2;
  for(let i=0;i<p.length;i+=3){let x=p[i]*Math.cos(a)-p[i+2]*Math.sin(a),z=p[i]*Math.sin(a)+p[i+2]*Math.cos(a);verts.push([400+x*scale,430-p[i+1]*scale+z*scale*.15,z])}
  let faces=[];for(let i=0;i<idx.length;i+=3)faces.push([idx[i],idx[i+1],idx[i+2]]);faces.sort((a,b)=>a.reduce((s,i)=>s+verts[i][2],0)-b.reduce((s,i)=>s+verts[i][2],0));
  for(let f of faces){let [a,b,c]=f.map(i=>verts[i]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c[0],c[1]);ctx.closePath();let k=f[2]*3;ctx.fillStyle="rgb("+mesh.col.slice(k,k+3).join(",")+")";ctx.fill();ctx.strokeStyle="#34463255";ctx.lineWidth=.35;ctx.stroke()}
  return (idx.length/3).toLocaleString()+" triangles · "+(idx.length/3*1000).toLocaleString()+" for 1,000 copies (not FPS)";
 }
 if(id==="pigment"){const {n,b}=reaction(seed,value/1000,Math.round(t*900));for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=Math.min(1,b[y*n+x]*3);ctx.fillStyle="rgb("+Math.round(238-123*v)+","+Math.round(218-150*v)+","+Math.round(177-57*v)+")";ctx.fillRect(160+x*7,16+y*7,7,7)}return Math.round(t*900)+" simulation steps · 64 × 64 cells"}
 if(id==="flowers"||id==="phyllotaxis"){const n=Math.max(1,Math.floor(t*150));for(let i=0;i<n;i++){const a=i*value*Math.PI/180,d=Math.sqrt(i/150)*190,x=400+Math.cos(a)*d,y=225+Math.sin(a)*d*.8;if(id==="flowers")line(400,435,x,y,"#7a8960",.8);dot(x,y,id==="flowers"?7:5,id==="flowers"?"#d9ac39":"#66834e");if(id==="flowers")dot(x,y,2.3,"#865f25")}return n+" organs · "+value+"° divergence"}
 if(id==="leaf"||id==="illustration"||id==="hair"){let p=[];const n=120,sz=.25+.75*t;for(let i=0;i<=n;i++){let a=i/n*Math.PI*2,s=Math.sin(a),y=240-Math.cos(a)*190*sz;let x=400+s*120*sz*(1+(id==="leaf"?value/100*.25*Math.cos(a*12):0));p.push([x,y])}ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=id==="illustration"?"#f6f3e8":"#93ad71";ctx.fill();ctx.strokeStyle="#4b6244";ctx.lineWidth=2;ctx.stroke();line(400,240+190*sz,400,240-190*sz,"#526b48",2);const count=id==="illustration"?value:8;for(let i=1;i<=count;i++){let y=240+190*sz-380*sz*i/(count+1),x=100*sz*Math.sin(Math.PI*i/(count+1));line(400,y,400-x,y-25*sz,"#637d52",1);line(400,y,400+x,y-25*sz,"#637d52",1)}if(id==="hair")for(let i=0;i<value;i++){let k=Math.floor(r()*n),[x,y]=p[k],dx=x-400,dy=y-240,d=Math.hypot(dx,dy);line(x,y,x+dx/d*(5+9*r()),y+dy/d*(5+9*r()),"#c4c4ae",.9)}return id==="hair"?value+" margin fibers":count+" vein pairs"}
 if(id==="physics"){let last=[400,435],k=value/100, displacement=0, velocity=0;for(let j=0;j<Math.round(t*600);j++){const dt=.02,force=100*Math.sin(j*dt*1.7);velocity+=(force-(2+10*k)*displacement-2*velocity)*dt;displacement+=velocity*dt}for(let i=1;i<=30;i++){let f=i/30,x=400+displacement*4*f*f,y=435-f*350;line(...last,x,y,"#617d4e",10-7*f);if(i%4===0){leaf(x,y,i%8===0?-.9:.9,.9)}last=[x,y]}return "Stiffness "+value+" · damped spring under periodic load"}
 if(id==="development"){for(let i=0;i<14;i++){let a=(i-6.5)*.18;leaf(400,425,a,1.5*(.3+Math.min(1,t*3)))}let h=Math.max(0,t-.32)/.68*320*value/70;line(400,425,400,425-h,"#72825a",8);for(let i=0;i<18;i++)if(h>i*12+35){let y=425-h+i*12;dot(400+(i%2?1:-1)*12,y,7,"#c2b577");if(t>.68)dot(400+(i%2?1:-1)*20,y,4,"#d7aa42")}return "Development "+progress+"% · illustrative lifecycle"}
 if(id==="interaction"){let edges=tree(400,430,0,100,value,0,[]);let walk=[];function traverse(i){let e=edges[i];walk.push(e);for(let j=i+1;j<edges.length;j++)if(edges[j][0]===e[2]&&edges[j][1]===e[3]){traverse(j);walk.push([edges[j][2],edges[j][3],e[2],e[3]])}}traverse(0);let u=t*(walk.length-1),e=walk[Math.floor(u)],f=u%1;dot(e[0]+(e[2]-e[0])*f,e[1]+(e[3]-e[1])*f,7,"#292b26");return edges.length+" branch edges · depth-first traversal"}
 if(id==="variation"){for(let i=0;i<3;i++)tree(135+i*265,430,0,100,Math.floor(2+t*2),value/100*(i-1)*.23);return "3 individuals · exposure "+value}
 if(id==="community"||id==="ecosystems"){let pts=[],n=id==="ecosystems"?value:350;for(let i=0;i<Math.floor(n*t);i++){let x=20+r()*760,y=20+r()*440,wet=Math.exp(-((x-400-Math.sin(y/80)*100)**2)/9000);if(id==="community"&&pts.some(p=>Math.hypot(p[0]-x,p[1]-y)<value))continue;pts.push([x,y]);let type=r()<wet?"#638b88":"#6a854d";dot(x,y,id==="ecosystems"?4:5,type);if(id==="ecosystems"&&i%4===0){line(x,y,x,y-9,"#816e52",1);dot(x,y-10,5,"#50774a")}}return pts.length+" placed plants · "+(id==="ecosystems"?"2 representative shapes":"minimum spacing")}
 if(id==="terrain"){let n=40,phase=r()*6,h=(x,y)=>.5+.23*Math.sin(x*.18+phase)+.15*Math.cos(y*.21)+value/100*.12*Math.sin(x*.63+y*.51+phase);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let z=h(x,y);ctx.fillStyle="hsl("+Math.round(80+z*35)+",22%,"+Math.round(80-z*44)+"%)";ctx.fillRect(200+x*10,40+y*10,10,10)}for(let i=0;i<Math.floor(t*14);i++){let x=Math.floor(r()*n),y=Math.floor(r()*n);for(let j=0;j<60;j++){let best=[x,y],v=h(x,y);for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]])if(x+dx>=0&&x+dx<n&&y+dy>=0&&y+dy<n&&h(x+dx,y+dy)<v){best=[x+dx,y+dy];v=h(...best)}if(best[0]===x&&best[1]===y)break;line(205+x*10,45+y*10,205+best[0]*10,45+best[1]*10,"#477f9b",2);[x,y]=best}}return "40 × 40 synthetic terrain cells"}
 return "Unknown experiment";
}
