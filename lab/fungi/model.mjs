// Visual forms from seven field photos. None is a species identification.
export const VERSION = 1;
export const PRESETS = {
  'rust-trunk': {name:'Rust rosettes on bark', support:'trunk', form:'shelf', colors:['#472018','#8c4023','#c87328','#efae48'], size:.059, count:12, folds:.34, cup:.26, bands:6, note:'Photo 1 · stacked, tightly ruffled rust-orange fans with warm margins.'},
  'ochre-log': {name:'Ochre log shelves', support:'trunk', form:'shelf', colors:['#725033','#af834b','#d5b783','#f3dfaf'], size:.073, count:8, folds:.17, cup:.15, bands:5, note:'Photo 2 · broad pale shelves along a log seam, with pressed folds and pale rims.'},
  'amber-fans': {name:'Amber banded fans', support:'trunk', form:'shelf', colors:['#632e16','#9f5019','#d68a29','#ffd66b'], size:.082, count:5, folds:.13, cup:.12, bands:5, note:'Photo 3 · shallow golden fans with strong, rounded concentric bands.'},
  'tan-puffballs': {name:'Tan forest-floor puffballs', support:'floor', form:'puff', colors:['#6a4934','#a58262','#c3a488','#e5cfb0'], size:.027, count:10, note:'Photo 4 · tan rounded bodies close to the soil, with small dark apical openings.'},
  'ash-puffballs': {name:'Ash puffballs', support:'floor', form:'puff', colors:['#564b43','#8e8476','#b8b2a5','#ddd9cc'], size:.033, count:8, note:'Photo 5 · taller ashy bodies, with granular skins and more visible weathered pores.'},
  'silver-fans': {name:'Silver litter rosettes', support:'floor', form:'shelf', colors:['#33373a','#656d74','#959ca0','#d4d7d2'], size:.049, count:11, folds:.27, cup:.36, bands:5, note:'Photo 6 · grey, curled fan lobes among moss and litter; the underlying substrate is not certain.'},
  'gold-cups': {name:'Deep gold wood cups', support:'trunk', form:'shelf', colors:['#693711','#a25714','#d08b25','#ffcc65'], size:.062, count:6, folds:.27, cup:.62, bands:4, note:'Photo 7 · strongly lifted, wavy golden cups, with a satin underside.'},
};
export const SUPPORTS = ['trunk','floor','rock'];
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
  const palette=p.colors.map(rgb), P=[], C=[], I=[];
  const color=(level,shade=1)=>{const v=clamp(level,0,3),k=Math.min(2,Math.floor(v));return palette[k].map((c,i)=>clamp(mix(c,palette[k+1][i],v-k)*shade,0,1));};
  const add=(point,c)=>{const id=P.length/3;P.push(...point);C.push(...c);return id;};
  const quad=(a,b,c,d,flip=false)=>flip?I.push(a,c,b,a,d,c):I.push(a,b,c,a,c,d);
  const detail=recipe.lod==='detail', s=p.size*recipe.scale;
  const trunk=recipe.support==='trunk';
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
      }else if(recipe.preset==='ochre-log'||recipe.preset==='amber-fans'){
        // Log seam: specimens spread laterally, not a regular vertical stack.
        X=((n-(recipe.count-1)/2)*.62+(ax-.5)*.48)*s;
        Y=(ay-.5)*s*.66;
      }
      Z=0;
    }else{
      const constellation=recipe.count===1?0:Math.sqrt((n+.25)/recipe.count);
      const angle=n*2.39996+ax*.62;
      const spread=p.form==='puff'?3.7:1.55;
      X=Math.cos(angle)*s*spread*constellation;Z=Math.sin(angle)*s*spread*constellation;Y=0;
    }
    const at=(x,y,z)=>trunk&&p.form==='puff'
      ?[X+Math.cos(yaw)*x+Math.sin(yaw)*z,Y-Math.sin(yaw)*x+Math.cos(yaw)*z,y]
      :[X+Math.cos(yaw)*x+Math.sin(yaw)*z,Y+y,Z-Math.sin(yaw)*x+Math.cos(yaw)*z];
    if(p.form==='puff'){
      // A rounded lathe profile that folds back into a dark apical crater.
      const ash=recipe.preset==='ash-puffballs', wide=ash?1:1.12;
      const h=r*(1.66+ay*.39+(ash?.38:0)), pore=.10+az*.14;
      const full=[[.04,.002],[.31,.025],[.57,.095],[.78,.20],[.94,.34],[1,.49],[.94,.65],[.76,.81],[.54,.91],[.33,.974],[pore,.993],[pore*.63,.956],[pore*.41,.898],[.008,.868]];
      const profile=detail?full:full.filter((_,i)=>![1,3,6,8,11].includes(i));
      const steps=detail?36:16, base=P.length/3;
      for(let row=0;row<profile.length;row++){
        const [w,hh]=profile[row];
        for(let i=0;i<steps;i++){
          const t=i/steps*TAU;
          const granular=Math.sin(i*2.31+row*4.17+phase)*Math.sin(row*2.73-i*1.37+phase2);
          const skin=1+.036*Math.sin(t*3+hh*4+phase)+.012*Math.sin(t*7+phase2)+.023*granular;
          const rr=r*w*skin;
          const level=hh>.895&&w<=pore*.64?(.989-hh)*-2+.13:1.26+hh*1.14+granular*(ash?.85:.53);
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
      const rays=detail?45:17, ribs=detail?18:7, stride=rays+1, layer=stride*(ribs+1), base=P.length/3;
      const halfAngle=mix(1.26,1.54,az)+(p.support==='floor'?.17:0);
      for(let side=0;side<2;side++)for(let j=0;j<=ribs;j++)for(let i=0;i<=rays;i++){
        const u=j/ribs, t=(i/rays*2-1)*halfAngle;
        const ripple=Math.sin(t*9+phase)*.56+Math.sin(t*17+phase2)*.25+Math.sin(t*4-phase)*.38;
        const reach=r*(.075+u*(.925+p.folds*ripple*u*.33));
        const spread=1.11+ax*.26;
        const x=Math.sin(t)*reach*spread;
        const z=trunk?Math.max(0,Math.cos(t)*reach)-.004*s/.06:Math.cos(t)*reach;
        const lip=(p.cup*.90+p.folds*ripple*.54)*u**2;
        const y=r*(lip-.11*u+Math.sin(t*2+phase2)*.11*u+(side?-.037-.04*(1-u):.014));
        const band=Math.sin((u*p.bands+.13*Math.sin(t*3+phase)+.13*Math.sin(t*7+phase2))*TAU);
        const fleck=Math.sin(i*3.23+j*2.77+phase)*Math.sin(j*4.17-i*1.37+phase2);
        const level=side?1.4+.52*band+fleck*.22:1.13+u*.59+band*.55+fleck*.23;
        const invRim=clamp((1-u)*22,0,1);
        add(at(x,y+(trunk?0:r*.100),z),color(mix(2.95,level,invRim),side?.86:1));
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
  }
  // Keep the underside of a floor cluster at its placement plane.
  if(!trunk){let lowest=Infinity;for(let i=1;i<P.length;i+=3)lowest=Math.min(lowest,P[i]);for(let i=1;i<P.length;i+=3)P[i]-=lowest;}
  return {positions:new Float32Array(P), colors:new Float32Array(C), indices:new Uint16Array(I), recipe};
}
