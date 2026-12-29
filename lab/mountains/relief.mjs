// Study coordinates are game metres. Each guide follows a crest in a fixed
// local frame (along, depth, prominence weight), independent of the camera.
// Guides were fitted by inspecting sections of the existing Cajas mesh.
// All finer structure is invented. No survey is written back to the game.
export const sites={
  togllacocha:{name:'Togllacocha',origin:[-137.7,-188.6,110],eye:[0,0,877.4,0,10,39],seed:5,
    note:'The broad east summit above the wetland breaks into two crowns and a lower spur.',
    guides:[
      [[-560,1060,0],[-410,1105,.34],[-296,1090,.66],[-206,1040,1],[-122,976,.9],[-44,925,.42],[24,887,.32],[100,845,.91],[163,802,.78],[225,767,.33],[307,716,.57],[400,690,0]],
      [[-376,833,0],[-254,830,.52],[-168,811,.42],[-80,742,.55],[48,681,0]],
      [[-5,697,0],[82,688,.32],[148,639,.61],[222,612,.23],[294,616,0]]
    ]},
  west:{name:'Western wall',origin:[-4380,-1900,263],eye:[0,0,1365,4,-2,43],seed:83,
    note:'Long bands climb to the right. Look for changes in the crest and the depth of the gullies below it.',
    guides:[
      [[-461,1321,0],[-312,1184,.36],[-220,1102,.78],[-115,993,1],[4,963,.6],[127,923,.93],[212,858,.82],[275,804,.42],[369,748,.85],[465,714,.91],[577,690,.6],[668,706,.83],[818,750,0]],
      [[-300,893,0],[-152,839,.48],[-78,802,.74],[48,764,.68],[157,779,.25],[288,659,.61],[419,622,.45],[590,601,0]],
      [[-270,665,0],[-142,652,.41],[2,620,.49],[78,599,0]]
    ]},
  north:{name:'Northern ridges',origin:[-3500,-3400,330],eye:[0,545,1360,1,-1,38],seed:41,
    note:'Watch the saddle between the two peaks. A broken skyline should still leave room for the pass.',
    guides:[
      [[-867,1512,0],[-614,1516,.52],[-467,1473,.41],[-310,1400,.84],[-171,1376,.45],[-71,1350,.74],[29,1356,1],[125,1384,.91],[217,1387,.68],[351,1360,.32],[475,1358,.15],[627,1335,.86],[820,1278,0]],
      [[-604,1338,0],[-385,1264,.42],[-287,1245,.43],[-145,1197,.19],[-45,1183,.65],[98,1193,.7],[181,1180,.24],[310,1209,.5],[472,1248,0]]
    ]},
  diablo:{name:'Del Diablo',origin:[-5164,4909,300],eye:[0,125,1205,-7,0,38],seed:74,
    note:'The headwall rises behind the lake. Follow the lower benches where exposed stone meets grass.',
    guides:[
      [[-1180,1101,0],[-1010,1148,.6],[-813,1304,.94],[-677,1370,.68],[-538,1433,.94],[-406,1480,.76],[-312,1586,.25],[-237,1680,.42],[-112,1837,0]],
      [[-810,1110,0],[-696,1162,.26],[-525,1246,.67],[-385,1322,.44],[-203,1467,0]],
      [[-506,1180,0],[-331,1284,.36],[-227,1373,.55],[-175,1492,.38],[-110,1671,0]],
      [[-401,2031,0],[-275,2125,.57],[-100,2150,.72],[12,2105,.92],[121,2141,.52],[278,2161,0]]
    ]}
};

export const presets={
  current:[0,0,0,0,0],
  rugged:[23,15,32,38,44],
  fractured:[43,37,76,64,71],
  dramatic:[76,62,94,83,91]
};
export const controls=[
  ['Crest lift',100,'m'],['Cliff rise',90,'m'],['Joint depth',100,'%'],
  ['Erosion',100,'%'],['Ridge sharpness',100,'%']
];
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
function noise(x,seed){
  const n=Math.floor(x),u=x-n;
  function hash(i){
    const v=Math.sin(i*71.753+seed*101.38)*92645.167;
    return (v-Math.floor(v))*2-1;
  }
  return mix(hash(n),hash(n+1),mix(u,smooth(u),.45));
}
export function point(site,u,d){
  const [x,z,az]=site.origin,h=az*Math.PI/180;
  return [x+u*Math.cos(h)+d*Math.sin(h),z+u*Math.sin(h)-d*Math.cos(h)];
}
export function cameraAt(site){
  const [u,d,y,turn,pitch,fov]=site.eye;
  const [x,z]=point(site,u,d);
  return {x,y,z,heading:site.origin[2]+turn,pitch,fov};
}

// A strip spans the whole landform. Concentrate vertices near the lip
// and the steps in its face. The long rear slope returns to the base mesh.
// Local depth is strictly increasing, even where the exposed wall is steep.
export function model(site,values,ground,clearance){
  const [lift,rise,joints,erosion,sharp]=values;
  const F=joints/100,E=erosion/100,S=sharp/100;
  const patches=[];
  let maxRise=0,triangles=0,length=0;
  if(lift+rise===0)return {patches,maxRise,triangles,length};
  site.guides.forEach((line,band)=>{
    const start=line[0][0],span=line.at(-1)[0]-start;
    const columns=Math.ceil(span/2.4),rows=88;
    const count=(columns+1)*(rows+1);
    const positions=new Float32Array(count*3),tones=new Float32Array(count*3);
    const indices=new Uint32Array(columns*rows*6);
    let k=0,seg=1;
    for(let i=0;i<=columns;i++){
      const u=start+span*i/columns;
      while(seg<line.length-1 && line[seg][0]<u)seg++;
      const [ua,da,wa]=line[seg-1],[ub,db,wb]=line[seg],t=(u-ua)/(ub-ua);
      if(i)length+=Math.hypot(1,(db-da)/(ub-ua))*span/columns;
      const n=(s,id)=>noise(u/s,site.seed+id+19*band);
      const massif=n(90,1),rib=n(27,2),fissure=n(9,3);
      const notch=Math.pow(1-Math.abs(n(51,8)),5);
      const slot=Math.pow(1-Math.abs(n(15,7)),4);
      const peak=mix(wa,wb,smooth(t));
      const weight=peak*smooth(i/22)*smooth((columns-i)/22);
      const cut=E*(.62*notch+.32*slot);
      const depth=mix(da,db,t)+massif*25+rib*13+F*(fissure*5+slot*6+notch*23);
      // Offset joints along the same bedding plane. Short, steep steps
      // interrupt longer sloping roofs and form occasional isolated teeth.
      const fault=n(38,22);
      const ledge=Math.round(fault*2)*.5;
      const crown=lift*(.73+.25*massif+S*(.16*rib+.19*ledge+.11*fissure+.07*n(4,9)));
      const face=rise*(.62+.21*n(62,11)+.12*rib+.18*ledge);
      const prominence=weight*(1-cut);
      const upper=prominence*Math.max(0,crown),lower=prominence*Math.max(0,face);
      const offset=upper+lower;
      const flank=n(76,33);
      const setback=7*F*n(34,42);
      const width=15+(1-S)*32+6*massif+3*rib;
      const apron=81+28*massif+24*n(42,5);
      const back=108+24*rib+22*massif;
      const step=.48+.17*n(80,15);
      const gap=.12+.14*(1-S);
      for(let j=0;j<=rows;j++){
        let v,h,rock,shade;
        if(j<23){
          // Scree and low projecting shoulders merge into the grass.
          const a=j/23;
          v=-width-apron*(1-a)+setback;
          h=smooth(a)*(.23+.07*n(22,13)+.06*Math.sin(a*14+rib*3)*F);
          rock=smooth(a)*.71;
          shade=.69+.21*a;
        }else if(j<55){
          const a=(j-23)/32;
          v=(-width+setback)*(1-a);
          const stair=.54*smooth((a-step+gap)/gap)+.46*smooth((a-step-.12)/gap);
          h=mix(.23+.07*n(22,13)+.06*Math.sin(14+rib*3)*F,1,a*.48+stair*.52);
          rock=1;
          shade=.84-.18*smooth(1-Math.abs(a-step)*10)+.12*a;
        }else{
          const a=(j-55)/(rows-55);
          v=back*a;
          h=(1-smooth(a))*(1-.55*S*Math.pow(a,.62));
          rock=.95-.81*smooth(a*3);
          shade=1;
        }
        const [x,z]=point(site,u,depth+v);
        const base=ground(x,z),safe=clearance(x,z);
        const chip=F*(noise(u/5+v*.087,site.seed)*1.55+noise(u/2.8-v*.2,site.seed+4)*.64);
        // The broader summit folds persist on the back slope, while
        // the cliff uplift falls away quickly behind its exposed lip.
        const cap=v>0 ? lower*smooth(v/back*1.85)*.68 : 0;
        const shelf=v<0 ? h*(1-h)*(.5*upper-.39*lower)*flank : 0;
        const delta=((offset-cap)*h+shelf+chip*weight*h)*safe-2.4;
        maxRise=Math.max(maxRise,delta);
        const idx=i*(rows+1)+j;
        positions.set([x,base+delta,z],idx*3);
        tones.set([rock,shade*(1-F*(.31*slot+.22*notch))+.09*fissure,clamp(delta/8)],idx*3);
        if(i&&j){
          const a=idx-rows-2,b=idx-1,c=idx-rows-1;
          indices[k++]=a;indices[k++]=b;indices[k++]=c;
          indices[k++]=c;indices[k++]=b;indices[k++]=idx;
        }
      }
    }
    triangles+=indices.length/3;
    patches.push({positions,tones,indices});
  });
  return {patches,maxRise,triangles,length};
}
