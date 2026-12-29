// Manual image marks in the 1280 × 720 photographs, top-left origin.
// x, far edge y, near edge y. Span of the main lake, excluding the winding
// creek and little pools. Reflections make some edges approximate.
export const marks = {
  channel:[[0,257,442],[40,255,477],[80,253,481],[120,252,472],[160,249,455],
    [200,248,449],[240,247,403],[280,246,392],[320,245,337],[360,245,325],
    [400,245,334],[440,244,348],[480,244,347],[520,245,341],[560,252,326],
    [600,256,283],[640,260,272]],
  margins:[[0,417,465],[80,410,503],[160,402,587],[240,393,590],[320,387,596],
    [400,385,597],[480,384,572],[560,384,565],[640,384,566],[720,383,568],
    [800,386,566],[880,392,566],[960,397,541],[1040,410,542],[1120,420,541],
    [1200,432,543],[1279,450,544]],
};

// A pitched camera shifts projected x with depth. Interpolate each edge
// separately. Never draw through a gap in visibility or beyond an endpoint.
export function edges(rows){
  return [0,2].map(start=>rows.map(row=>row?.slice(start,start+2)??null));
}
function at(edge,x){
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1], b=edge[i];
    if(!a || !b || x<a[0] || x>b[0])continue;
    return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]||1);
  }
}
export function overlap(photo,rows){
  const [far,near]=edges(rows);
  let covered=0,total=0;
  for(const [x,top,bottom] of photo){
    const a=at(far,x),b=at(near,x);
    total+=bottom-top;
    if(a!=null && b!=null)covered+=Math.max(0,Math.min(b,bottom)-Math.max(a,top));
  }
  return Math.round(100*covered/total);
}

// Green margin photo, from the left shoulder to the foot of the right cliff.
// The camera and these landmarks are estimates. Distances here are pixels.
export const crest=[[330,165],[370,138],[420,126],[470,86],[505,87],[535,73],
  [582,92],[614,95],[646,115],[688,81],[728,82],[800,110],[830,138],[875,134],
  [924,150],[958,171],[985,223]];
export function skylineError(skyline){
  let total=0;
  for(const [x,y] of crest){
    const i=Math.floor(x/10), fraction=x/10-i;
    total+=Math.abs(skyline[i][1]*(1-fraction)+skyline[i+1][1]*fraction-y);
  }
  return +(total/crest.length).toFixed(1);
}
