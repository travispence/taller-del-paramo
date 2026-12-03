// Positive z is downstream. The two endpoints of the review reach are 32 m apart.
export const reaches = {
  steps: {name:'Boulder staircase', bank:2.8, fall:5.2, steps:66, width:1.65, bend:1.55, seed:91,
    lips:[[-10,.22,.72],[-4,.31,.5],[2,.18,.4],[6,.29,.65]], photos:['steps','bank'],
    note:'Short falls thread between jointed blocks. Dark pools separate the white tongues.'},
  shelf: {name:'Bedrock curtain', bank:1.5, fall:3.6, steps:82, width:2.65, bend:.8, seed:122,
    lips:[[-5,.15,.6],[1,.75,.28],[6,.1,.55]], photos:['lip','mist'],
    note:'A broad shelf carries a thin sheet to a broken lip. The strongest whitewater sits at its foot.'},
  meadow: {name:'Meadow meander', bank:.7, fall:.5, steps:0, width:1.55, bend:3.35, seed:315,
    lips:[[-7,.4,1],[3,.6,1.3]], photos:['meander','bank','valley'],
    note:'A low turf bank follows the bend. Gravel collects on its inside edge and most of the water stays dark.'},
  run: {name:'Mossy slab run', bank:1.8, fall:2.2, steps:34, width:1.25, bend:1.3, seed:219,
    lips:[[-8,.35,1.15],[0,.45,.95],[5,.2,1.3]], photos:['moss','sheet'],
    note:'Water slides over sloping rock between grassy shelves. Small drops interrupt the long reflective runs.'},
};
export const photos = {
  steps:'An open boulder staircase through straw-coloured tussocks.',
  lip:'Two curtains spill over a broad, exposed rock lip.',
  mist:'A shallow sheet converges into a white chute on dark bedrock.',
  meander:'Turf banks and exposed gravel on the inside of meadow bends.',
  bank:'Dark mid-channel stones and low, sharply cut banks.',
  sheet:'Thin, reflective flow across an inclined slab.',
  moss:'A narrow run bounded by mossy rock shelves.',
  valley:'Workbench field photograph of a stream beside tussocks and a wooded bank.',
};
export const clamp = (n,lo=0,hi=1) => Math.min(hi,Math.max(lo,n));
export function smooth(a,b,x) {
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
export function channel(p) {
  const phase=p.seed*.024;
  const center=z=>p.bend*(Math.sin(z*.235+phase)+.36*Math.sin(z*.43+phase*.6))+7*smooth(-20,-36,z);
  const width=z=>p.width*(1+.21*Math.sin(z*.5+phase)+.11*Math.sin(z*.94-.2));
  const ledges=z=>p.lips.reduce((h,[at,share,span])=>h+share*(1-smooth(at-span,at+span,z)),0);
  function level(z) {
    return p.fall*((1-p.steps/100)*(16-z)/32+p.steps/100*ledges(z));
  }
  // Shift individual lips across the channel to break a straight curtain into tongues.
  const surface=(z,u)=>level(z+clamp(u,-1,1)*.34+.19*Math.sin(3*u+phase)*Math.min(1,Math.abs(u)));
  const grade=(z,u)=>(surface(z-.12,u)-surface(z+.12,u))/.24;
  function ground(x,z) {
    const dx=x-center(z), w=width(z), u=dx/w, a=Math.abs(u);
    const hummock=.5+.30*Math.sin(x*.63+z*.41)+.20*Math.sin(x*1.18-z*.53);
    const innerBar=p.name===reaches.meadow.name ?
      .35*smooth(.3,1,a)*Math.max(0,-Math.sign(dx)*Math.sin(z*.235+phase)) : 0;
    const shore=smooth(.72,1.35,a);
    const depth=.24+.17*Math.sin(z*.44+phase)**2;
    const ridge=p.bank*(.12*shore+smooth(1,12,Math.abs(dx)-w)*(.63+.5*hummock));
    // Regional hills carry a smooth grade. Only the stream corridor inherits the abrupt lips.
    const local=surface(z,u),regional=p.fall*(16-z)/32;
    const bench=(regional-local)*smooth(1.4,8,Math.abs(dx)-w);
    // An emergent rock rib divides the sheet at the broad lip.
    const rib=p.seed===122?.56*Math.exp(-((u+.44+.16*Math.sin(z*1.8))**2)/.062-((z-.72)**2)/.88):0;
    return local+bench+rib-depth+(depth+.1)*shore+ridge+innerBar
      +(.022+.2*shore)*hummock+.09*shore*Math.sin(x*.94-z*.64);
  }
  return {center,width,level,surface,grade,ground};
}
