import { count, nx, dx, X, Z, makeBed, center, grade } from './bed.mjs';

// Local inertia on staggered faces, adapted from Bates, Horritt & Fewtrell
// (2010). Fluxes are per unit width (m²/s), depth is in metres. Advective
// acceleration and vertical jets are outside this shallow approximation.
const g = 9.81, dt = .014, rough = .061;
const scale = dt/dx, friction = dt*g*rough*rough;
function flux(h1,h2,b1,b2,prior) {
  if (h1 + h2 < 1e-6) return 0;
  const s1 = h1+b1, s2 = h2+b2;
  const h = Math.max(s1,s2)-Math.max(b1,b2);
  if(h<.0001) return 0;
  const q = (prior + g*h*scale*(s1-s2)) / (1 + friction*Math.abs(prior)/(h*h*Math.cbrt(h)));
  const bound = h*Math.min(3,Math.sqrt(g*h));
  return Math.min(bound,Math.max(-bound,q));
}

export function solver(bed=makeBed()) {
  const h=new Float64Array(count), right=h.slice(), down=h.slice(), limiter=h.slice();
  const inlet=Float64Array.from({length:nx},(_,i)=>Math.max(0,1-(X(i)-center(Z(i)))**2));
  const total=inlet.reduce((a,b)=>a+b);
  const volume = () => h.reduce((a,b)=>a+b)*dx*dx;
  const outlet = count-nx;
  function advance(q) {
    for(let i=0;i<count;i++) {
      if ((i+1)%nx) right[i]=flux(h[i],h[i+1],bed[i],bed[i+1],right[i]);
      if (i<outlet) down[i]=flux(h[i],h[i+nx],bed[i],bed[i+nx],down[i]);
      else down[i]=h[i]>0 ? h[i]*Math.min(2.6,Math.sqrt(g*h[i])*.91) : 0;
    }
    // Bound all outgoing faces by one common factor for each donor cell.
    for(let i=0;i<count;i++) {
      const demand=scale*(Math.max(0,right[i])+Math.max(0,down[i])
        -Math.min(0,i?right[i-1]:0)-Math.min(0,i>=nx?down[i-nx]:0));
      limiter[i]=demand>h[i] ? h[i]/demand : 1;
    }
    let out=0;
    for(let i=0;i<count;i++) {
      const x=right[i]*=limiter[right[i]<0?i+1:i];
      const z=down[i]*=limiter[down[i]<0?i+nx:i];
      h[i]-=scale*(x+z);
      if(x) h[i+1]+=scale*x;
      if(i<outlet) h[i+nx]+=scale*z;
      else out+=z*dx*dt;
    }
    // Apply the upstream boundary with the continuity update. Sampling
    // depth before this inflow would overstate velocity in the first row.
    for(let i=0;i<nx;i++) h[i]+=q*dt*inlet[i]/total/(dx*dx);
    for(let i=0;i<count;i++) if(h[i]<0) {
      if(h[i]<-1e-12) throw Error('Negative water depth');
      h[i]=0;
    }
    return out;
  }
  function settle(q,seconds) {
    const start=volume(), n=Math.ceil(seconds/dt), window=Math.min(160,n);
    const depth=new Float64Array(count), ux=depth.slice(), uz=depth.slice();
    let exit=0, last=0;
    for(let j=0;j<n;j++) {
      const out=advance(q);
      exit+=out;
      if(j<n-window) continue;
      last+=out;
      for(let i=0;i<count;i++) {
        depth[i]+=h[i];
        ux[i]+=(right[i]+(i?right[i-1]:0))*.5;
        uz[i]+=(down[i]+(i>=nx?down[i-nx]:down[i]))*.5;
      }
    }
    for(let i=0;i<count;i++) {
      const divisor=Math.max(depth[i],.012*window);
      ux[i]/=divisor;
      uz[i]/=divisor;
      depth[i]/=window;
    }
    return { q, depth, ux, uz, lastOut:last/(window*dt), stored:volume(), residual:start+n*q*dt-exit-volume() };
  }
  // Seed the spine at low flow to reduce the empty-channel transient.
  for(let i=0;i<count;i++) h[i]=Math.max(0,grade(Z(i))+.055-bed[i]);
  return { settle, h };
}
