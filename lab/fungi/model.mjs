// Visual forms from seven field photos. None is a species identification.
export const VERSION = 3;
export const PRESETS = {
  'red-litter': {photo:{title:'Red mushroom cluster in moss',place:'Quillotuñi',id:'a9605cd63cbea25b6afcbf7f4d43a4e6d16db7f4d43a4e6d16db7f457075e1b1bfc0ebbe30238e2'},name:'Scarlet litter caps',support:'floor',form:'cap',colors:['#672124','#aa272a','#dd3531','#ee6047'],size:.034,count:3,note:'Quillotuñi · low scarlet caps on curved red stems, with smaller neighbors in mossy litter.'},
  'brown-ground': {photo:{title:'Brown Agaricus mushroom on mossy ground',place:'Corazón de Jesús',id:'c2c7d3b8f95ba850e1da9558f384c9137fd6a46df904bf62cbac4c58d17f7136'},name:'Dimpled brown cap',support:'floor',form:'cap',colors:['#503932','#826152','#ab897c','#d4b9a4'],size:.046,count:1,note:'Corazón de Jesús · broad brown cap with a dimple, scattered pale flecks and litter around its foot.'},
  'pale-wood': {photo:{title:'Pale yellow shelf fungi on fallen wood',place:'Guagrahuma',id:'15e0a94665fb55cf5b66f3ef1b966443323a2433c11a951bbd8d4a61faa8ce02'},name:'Folded cream shelves',support:'log',form:'shelf',colors:['#81522a','#b68a44','#dbc589','#f4e8bd'],size:.069,count:7,folds:.33,cup:.21,bands:7,note:'Guagrahuma · thin cream folds overlap in a broken row along the bark, with ochre edges and undersides.'},
  'rust-trunk': {name:'Rust rosettes on bark', support:'trunk', form:'shelf', colors:['#472018','#8c4023','#c87328','#efae48'], size:.059, count:12, folds:.34, cup:.26, bands:6, note:'Photo 1 · stacked, tightly ruffled rust-orange fans with warm margins.'},
  'ochre-log': {name:'Ochre log shelves', support:'trunk', form:'shelf', colors:['#725033','#af834b','#d5b783','#f3dfaf'], size:.073, count:8, folds:.17, cup:.15, bands:5, note:'Photo 2 · broad pale shelves along a log seam, with pressed folds and pale rims.'},
  'amber-fans': {name:'Amber banded fans', support:'trunk', form:'shelf', colors:['#632e16','#9f5019','#d68a29','#ffd66b'], size:.082, count:5, folds:.13, cup:.12, bands:5, note:'Photo 3 · shallow golden fans with strong, rounded concentric bands.'},
  'tan-puffballs': {name:'Tan forest-floor puffballs', support:'floor', form:'puff', colors:['#6a4934','#a58262','#c3a488','#e5cfb0'], size:.027, count:10, note:'Photo 4 · tan rounded bodies close to the soil, with small dark apical openings.'},
  'ash-puffballs': {name:'Ash puffballs', support:'floor', form:'puff', colors:['#564b43','#8e8476','#b8b2a5','#ddd9cc'], size:.033, count:8, note:'Photo 5 · taller ashy bodies, with granular skins and more visible weathered pores.'},
  'silver-fans': {name:'Silver litter rosettes', support:'floor', form:'shelf', colors:['#33373a','#656d74','#959ca0','#d4d7d2'], size:.049, count:11, folds:.27, cup:.36, bands:5, note:'Photo 6 · grey, curled fan lobes among moss and litter; the underlying substrate is not certain.'},
  'gold-cups': {name:'Deep gold wood cups', support:'trunk', form:'shelf', colors:['#693711','#a25714','#d08b25','#ffcc65'], size:.062, count:6, folds:.27, cup:.62, bands:4, note:'Photo 7 · strongly lifted, wavy golden cups, with a satin underside.'},
};
export const SUPPORTS = ['trunk','floor','rock','log'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
function rgb(hex) {
  return hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255)
    .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
}
function random(seed) {
  let a=seed>>>0;
  return ()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
}
function settings(o) {
  const preset=Object.hasOwn(PRESETS,o.preset)?o.preset:'rust-trunk';
  const p=PRESETS[preset];
  const number=(v,f)=>v==null||v===''||!Number.isFinite(Number(v))?f:Number(v);
  return {preset, seed:clamp(Math.trunc(number(o.seed,4182)),0,4294967295),
    support:SUPPORTS.includes(o.support)?o.support:p.support,
    count:clamp(Math.trunc(number(o.count,p.count)),1,16),
    scale:clamp(number(o.scale,1),.4,2.5), lod:o.lod==='game'?'game':'detail'};
}
export function generateFungi(options={}) {
  const recipe=settings(options), p=PRESETS[recipe.preset], rng=random(recipe.seed);
  const palette=p.colors.map(rgb), P=[], C=[], I=[], roots=[];
  const color=(level,shade=1)=>{const v=clamp(level,0,3),k=Math.min(2,Math.floor(v));return palette[k].map((c,i)=>clamp(mix(c,palette[k+1][i],v-k)*shade,0,1));};
  const add=(point,c)=>{const id=P.length/3;P.push(...point);C.push(...c);return id;};
  const quad=(a,b,c,d,flip=false)=>flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d);
  const detail=recipe.lod==='detail', s=p.size*recipe.scale;
  const trunk=recipe.support==='trunk'||recipe.support==='log';
  for(let n=0;n<recipe.count;n++){
    const phase=rng()*TAU, phase2=rng()*TAU, ax=rng(), ay=rng(), az=rng(), rs=rng(), turn=rng();
    const r=s*(.58+rs*.65), yaw=trunk?(turn-.5)*.48:turn*TAU;
    let X, Y, Z;
    if(trunk){
      X=(ax-.5)*s*(p.form==='puff'?4.0:4.8);
      Y=((n-(recipe.count-1)/2)*.24+(ay-.5)*.47)*s;
      if(recipe.preset==='rust-trunk'){
        // Two crowded, overlapping colonies separated by a strip of bark.
        const row=n<Math.ceil(recipe.count/2)?1:-1;
        X=(ax-.5)*s*2.45+row*s*.16;
        Y=(row*.66+(ay-.5)*.61)*s;
      }else if(recipe.preset==='ochre-log'||recipe.preset==='amber-fans'||recipe.preset==='pale-wood'){
        // Log seam: specimens spread laterally, not a regular vertical stack.
        X=((n-(recipe.count-1)/2)*.62+(ax-.5)*.48)*s;
        Y=(ay-.5)*s*.66;
      }
      Z=0;
    }else{
      const constellation=recipe.count===1?0:Math.sqrt((n+.25)/recipe.count);
      const angle=n*2.39996+ax*.62;
      const spread=p.form==='cap'?2.05:p.form==='puff'?3.7:1.55;
      X=Math.cos(angle)*s*spread*constellation;Z=Math.sin(angle)*s*spread*constellation;Y=0;
    }
    roots.push({first:P.length/3, point:[X,Y,Z]});
    const at=(x,y,z)=>trunk&&p.form!=='shelf'
      ?[X+Math.cos(yaw)*x+Math.sin(yaw)*z,Y+Math.sin(yaw)*x-Math.cos(yaw)*z,y]
      :[X+Math.cos(yaw)*x+Math.sin(yaw)*z,Y+y,Z-Math.sin(yaw)*x+Math.cos(yaw)*z];
    if(p.form==='cap'){
      const red=recipe.preset==='red-litter', steps=detail?96:32;
      const scale=r*(red && n>0 ? .45+.27*ay : 1), stem=red?1.04:.83;
      // Trace the stem, radial gills, rolled margin and upper cuticle in one shell.
      const profile=[[.08,0],[.16,.04],[.13,stem*.48],[.10,stem],[.28,stem+.04],
        [.62,stem+.08],[.90,stem+.06],[1,stem+.13],[.96,stem+.22],[.80,stem+.33],
        [.55,stem+.41],[.30,stem+.42],[.14,stem+(red?.39:.31)],[.035,stem+(red?.37:.26)]];
      if(detail) {
        // Closely spaced cap rings keep flecks local instead of stretching color down the cap.
        for(let row=profile.length-2;row>=7;row--) {
          const [w,h]=profile[row],[nw,nh]=profile[row+1];
          profile.splice(row+1,0,...[.2,.4,.6,.8].map(t=>[mix(w,nw,t),mix(h,nh,t)]));
        }
      }
      const base=P.length/3;
      for(let row=0;row<profile.length;row++)for(let i=0;i<steps;i++){
        const [w,h]=profile[row],t=i*TAU/steps;
        const growth=Math.min(1,h/stem), gill=row>=4&&row<=6;
        const rr=w*(1+.038*Math.sin(t*3+phase)+.021*Math.sin(t*7-phase2));
        const ridge=gill && i%2 ? .035 : 0;
        const grain=Math.sin(t*17+phase+3*w)*Math.cos(29*w-t*4+phase2);
        const bloom=.14*Math.sin(4*t+phase2+3*w)+.075*grain;
        const level=row<4 ? (red?1.0:2.7) : gill ? (i%2?.9:1.7) :
          red ? 1.95+.38*Math.cos(t+phase)+bloom : 1.42+bloom-.60*(w<.19 && row>7);
        add(at(scale*(Math.cos(t)*rr+.22*Math.sin(growth*2+phase)*growth),
          scale*(h-ridge+.075*w*Math.sin(t+phase)),scale*Math.sin(t)*rr*.93),color(level));
      }
      // Inlay pigment into the cap triangles. Both rings lie on the original
      // plane, so a fleck cannot move the cap silhouette or its attachment.
      const pigment=random((recipe.seed^Math.imul(n+1,2654435761))>>>0);
      function paintTriangle(a,b,c,density) {
        if(pigment()>density){I.push(a,b,c);return;}
        const corners=[a,b,c];
        const weights=corners.map(()=>.25+pigment()), sum=weights.reduce((x,y)=>x+y);
        const center=[0,1,2].map(k=>corners.reduce((v,id,j)=>v+P[3*id+k]*weights[j]/sum,0));
        const ground=[0,1,2].map(k=>corners.reduce((v,id,j)=>v+C[3*id+k]*weights[j]/sum,0));
        const width=(detail?.17:.062)*(1+1.25*pigment());
        const tint=red ? color(pigment()<.75?2.85:.85) : color(2.55+.45*pigment());
        const rim=[],spot=[];
        for(const id of corners){
          const f=width*(.65+.65*pigment());
          const point=factor=>center.map((v,k)=>mix(v,P[id*3+k],f*factor));
          rim.push(add(point(1.25),ground));spot.push(add(point(.78),tint));
        }
        for(let j=0;j<3;j++){
          const k=(j+1)%3;
          quad(corners[j],corners[k],rim[k],rim[j]);
          quad(rim[j],rim[k],spot[k],spot[j]);
        }
        I.push(...spot);
      }
      for(let row=0;row<profile.length-1;row++)for(let i=0;i<steps;i++){
        const a=base+row*steps+i,b=base+row*steps+(i+1)%steps;
        if(row<7){quad(a,a+steps,b+steps,b);continue;}
        const w=profile[row][0],t=i*TAU/steps;
        const patch=.85+.34*Math.sin(w*12+phase+Math.sin(t*3))+.26*Math.cos(t*5-w*9+phase2);
        const density=clamp((red?.36:.56)*w*patch*(detail?1:2),.02,.86);
        paintTriangle(a,a+steps,b+steps,density);
        paintTriangle(a,b+steps,b,density);
      }
      for(const row of [0,profile.length-1]){
        const top=row>0,first=base+row*steps;
        const middle=[0,1,2].map(k=>(P[first*3+k]+P[(first+steps/2)*3+k])/2);
        const center=add(middle,color(top?1.1:1.8));
        for(let i=0;i<steps;i++){
          const a=first+i,b=first+(i+1)%steps;I.push(center,top?b:a,top?a:b);
        }
      }
    }else if(p.form==='puff'){
      // A rounded lathe profile that folds back into a dark apical crater.
      const ash=recipe.preset==='ash-puffballs', wide=ash?1:1.12;
      const h=r*(1.66+ay*.39+(ash?.38:0)), pore=.10+az*.14;
      const full=[[.04,.002],[.31,.025],[.57,.095],[.78,.20],[.94,.34],[1,.49],[.94,.65],[.76,.81],[.54,.91],[.33,.974],[pore,.993],[pore*.63,.956],[pore*.41,.898],[.008,.868]];
      const profile=detail?full:full.filter((_,i)=>![1,3,6,8,11].includes(i));
      const steps=detail?36:24, base=P.length/3;
      for(let row=0;row<profile.length;row++){
        const [w,hh]=profile[row];
        for(let i=0;i<steps;i++){
          const t=i/steps*TAU;
          // Irregular flecks across the skin, including the seam. Keep the
          // pigment coarser than the physical dimples so pores stay legible.
          const hash=Math.sin(i*127.1+row*311.7+phase2)*43758.5453;
          const granular=2*(hash-Math.floor(hash))-1;
          const skin=1+.036*Math.sin(t*3+hh*4+phase)+.012*Math.sin(t*7+phase2)+.009*granular;
          const rr=r*w*skin;
          const level=hh>.895&&w<=pore*.64?(.989-hh)*-2+.13:1.15+hh*.88+granular*(ash?1.02:.68);
          const c=hh>.84&&w<=pore*.63?color(level,.20+w*4):color(level,.93+granular*.13);
          add(at(Math.cos(t)*rr*wide+hh*r*(ax-.5)*.29,hh*h,Math.sin(t)*rr*(.91+az*.13)),c);
        }
      }
      for(let row=0;row<profile.length-1;row++)for(let i=0;i<steps;i++){
        const a=base+row*steps+i,b=base+row*steps+(i+1)%steps;
        quad(a,a+steps,b+steps,b);
      }
      for(const row of [0,profile.length-1]){
        const top=row>0;
        const c=add(at(top?r*(ax-.5)*.29*.868:0,profile[row][1]*h,0),top?color(0,.17):color(0));
        for(let i=0;i<steps;i++){
          const a=base+row*steps+i,b=base+row*steps+(i+1)%steps;
          I.push(c,top?b:a,top?a:b);
        }
      }
    }else{
      const rays=detail?45:25, ribs=detail?18:10, stride=rays+1, layer=stride*(ribs+1), base=P.length/3;
      const halfAngle=mix(1.26,1.54,az)+(p.support==='floor'?.17:0);
      for(let side=0;side<2;side++)for(let j=0;j<=ribs;j++)for(let i=0;i<=rays;i++){
        const u=j/ribs, t=(i/rays*2-1)*halfAngle;
        const ripple=Math.sin(t*9+phase)*.56+Math.sin(t*17+phase2)*.25+Math.sin(t*4-phase)*.38;
        const reach=r*(.075+u*(.925+p.folds*ripple*u*.33));
        const spread=1.11+ax*.26;
        const x=Math.sin(t)*reach*spread;
        const z=trunk?Math.max(0,Math.cos(t)*reach)-.004*s/.06:Math.cos(t)*reach;
        const lip=(p.cup*.90+p.folds*ripple*.54)*u**2;
        const fold=recipe.preset==='pale-wood' ? .18*Math.cos(t*3+phase)*u**1.45 : 0;
        const y=r*(fold+lip-.11*u+Math.sin(t*2+phase2)*.11*u+(side?-.037-.04*(1-u):.014));
        const band=Math.sin((u*p.bands+.13*Math.sin(t*3+phase)+.13*Math.sin(t*7+phase2))*TAU);
        const fleck=Math.sin(i*3.23+j*2.77+phase)*Math.sin(j*4.17-i*1.37+phase2);
        const level=side?1.4+.52*band+fleck*.22:1.13+u*.59+band*.55+fleck*.23;
        const invRim=clamp((1-u)*22,0,1);
        add(at(x,y+(trunk?0:r*.100),z),color(mix(2.95,recipe.preset==='pale-wood' ? (side?.85:2.08)+band*.34+fleck*.16 : level,invRim),side?.86:1));
      }
      for(let j=0;j<ribs;j++)for(let i=0;i<rays;i++){
        const a=base+j*stride+i,b=a+stride;
        quad(a,b,b+1,a+1);
        quad(a+layer,b+layer,b+layer+1,a+layer+1,true);
      }
      const edge=[];
      for(let i=0;i<=rays;i++)edge.push(i);
      for(let j=1;j<=ribs;j++)edge.push(j*stride+rays);
      for(let i=rays-1;i>=0;i--)edge.push(ribs*stride+i);
      for(let j=ribs-1;j>0;j--)edge.push(j*stride);
      for(let i=0;i<edge.length;i++){
        const a=base+edge[i], b=base+edge[(i+1)%edge.length];
        quad(a,b,b+layer,a+layer);
      }
    }
    const root=roots.at(-1);
    if(!trunk){
      let lowest=Infinity;
      for(let i=root.first*3+1;i<P.length;i+=3) lowest=Math.min(lowest,P[i]);
      for(let i=root.first*3+1;i<P.length;i+=3) P[i]-=lowest;
    }
  }
  return {positions:new Float32Array(P), colors:new Float32Array(C), indices:P.length/3>65535?new Uint32Array(I):new Uint16Array(I), recipe, roots};
}
