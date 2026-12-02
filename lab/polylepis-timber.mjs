// Cut coordinates are fractional indices on the original growth axes. They
// survive repeated cuts, canopy LOD changes and replay from a saved forest.
export function sample(points, at) {
  const i=Math.min(Math.floor(at),points.length-2), f=at-i;
  return points[i].map((v,k)=>v+(points[i+1][k]-v)*f);
}

export function spansFor(tree) {
  return tree.axes.flatMap((a,i)=>a.points.length>=2 ? [{axis:i,lo:0,hi:a.points.length-1}] : []);
}

export function attachments(tree) {
  return tree.axes.map(({points,parent})=>{
    if(parent<0) return 0;
    const p=points[0], path=tree.axes[parent].points;
    let best=Infinity, at=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],d=b.slice(0,3).map((v,k)=>v-a[k]);
      const l=d.reduce((s,v)=>s+v*v,0);
      const f=Math.max(0,Math.min(1,d.reduce((s,v,k)=>s+v*(p[k]-a[k]),0)/(l||1)));
      const dist=d.reduce((s,v,k)=>s+(p[k]-a[k]-v*f)**2,0);
      if(dist<best){best=dist;at=i-1+f;}
    }
    return at;
  });
}

export function splitSpans(model, spans, axis, at) {
  const target=spans.find(s=>s.axis===axis);
  if(!target || !Number.isFinite(at) || at<=target.lo+.03 || at>=target.hi-.03) return null;
  const lower=[],upper=[];
  function followsCut(i) {
    let child=i;
    while(model.tree.axes[child].parent>=0){
      const p=model.tree.axes[child].parent;
      if(p===axis) return model.attach[child]>=at;
      child=p;
    }
    return false;
  }
  for(const s of spans){
    if(s.axis===axis){lower.push({...s,hi:at});upper.push({...s,lo:at});}
    else (followsCut(s.axis)?upper:lower).push(s);
  }
  return [lower,upper];
}

export function spanPoints(model,{axis,lo,hi}) {
  const points=model.tree.axes[axis].points;
  const out=[sample(points,lo)];
  for(let i=Math.floor(lo)+1;i<hi;i++) out.push(points[i]);
  out.push(sample(points,hi));
  return out;
}
