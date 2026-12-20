// One displacement field for the camera, the static meshes and detail that
// streams in later. A point is a weighted sum of nearby lake offsets. Compute
// those coefficients once, before the slider starts sending input events.
function smooth(t) {
  t = Math.min(1, Math.max(0, t));
  return t*t*(3-2*t);
}

// Small dry islands can lie wholly inside one elevation cell.
export function insideRing(ring, x, y) {
  let result = false;
  for (let i=0, j=ring.length-1; i<ring.length; j=i++) {
    const [ax,ay] = ring[j], [bx,by] = ring[i];
    if ((ay>y) !== (by>y) && x < ax+(y-ay)*(bx-ax)/(by-ay)) result = !result;
  }
  return result;
}

// SHL2 splits the two triangles of a DEM cell along the actual shoreline.
// Keep those cuts. A cell can contain two lakes, or a dry island with no
// grid node at all. Each clipped vertex belongs to the lake or a DEM corner.
function shorelineFaces({ nx, ny, cell, lakes }, patches, gridCount, pin) {
  const edges = new Map(), faces = new Map(), islands = [];
  const integer = Number.isInteger;
  const key = (x,y) => x+','+y;
  for (const { water, waterLakes } of patches) for (let i=0; i<water.length; i+=3) {
    const id = waterLakes[Math.floor(i/9)], x = water[i], y = water[i+1];
    if (integer(x) && integer(y)) pin(y*nx+x,id);
    else edges.set(key(x,y),id);
  }
  for (const [id,lake] of lakes.entries()) for (const ring of lake.islands ?? []) {
    const xs=ring.map(p=>p[0]), ys=ring.map(p=>p[1]);
    const island = { id,ring, left:Math.min(...xs),right:Math.max(...xs),bottom:Math.min(...ys),top:Math.max(...ys) };
    islands.push(island);
    for (let y=Math.ceil(island.bottom); y<=island.top; y++) for (let x=Math.ceil(island.left); x<=island.right; x++) {
      if (insideRing(ring,x,y)) pin(y*nx+x,id);
    }
  }
  function corner(x,y,waterLakes) {
    if (integer(x) && integer(y)) return y*nx+x;
    const id = edges.get(key(x,y));
    if (id!==undefined) return gridCount+id;
    // Island shoulders sometimes end a float32 step outside the source
    // ring. There is no ambiguity when only one lake clips this triangle.
    if (waterLakes.length && waterLakes.every(id=>id===waterLakes[0])) return gridCount+waterLakes[0];
    for (const island of islands) {
      if (x>=island.left && x<=island.right && y>=island.bottom && y<=island.top && insideRing(island.ring,x,y))
        return gridCount+island.id;
    }
    throw Error('Unrecognized vertex in the fitted Cajas shoreline.');
  }
  for (const { key, water, land, waterLakes, waterHeight } of patches) {
    if (waterHeight!==undefined) {
      faces.set(key,gridCount+waterLakes[0]);
      continue;
    }
    const triangles = new Float64Array(water.length+land.length);
    for (const vertices of [water,land]) {
      const wet = vertices===water;
      for (let i=0; i<vertices.length; i+=3) {
        const j = i + (wet ? 0 : water.length), x = vertices[i], y = vertices[i+1];
        // Match the GPU positions, which are rounded in metres after the
        // grid coordinates were already quantized by the shoreline file.
        triangles[j] = (nx-1)/2 + Math.fround((x-(nx-1)/2)*cell)/cell;
        triangles[j+1] = (ny-1)/2 + Math.fround((y-(ny-1)/2)*cell)/cell;
        triangles[j+2] = wet ? gridCount+waterLakes[Math.floor(i/9)] : corner(x,y,waterLakes);
      }
    }
    faces.set(key,triangles);
  }
  return faces;
}

export function lakeField({ meta, shoreData }, { columns, nearest, second, d1, d2 }) {
  const { nx, ny, cell, lakes } = meta;
  const stride = nx-1, count = nx*ny, length = count+lakes.length;
  const firstId = new Int16Array(length).fill(-1), nextId = firstId.slice();
  const firstWeight = new Float32Array(length), nextWeight = new Float32Array(length);
  const heights = new Float64Array(length+1); // Last slot is fixed outside the DEM.
  const affected = lakes.map(()=>[]);
  function pin(i,id) {
    firstId[i] = id;
    firstWeight[i] = 1;
    nextId[i] = -1;
    nextWeight[i] = 0;
  }
  // The two nearest shores share a divide. Fade a change into the hillside
  // over roughly four cells, without translating a neighbouring waterline.
  for (let y=0; y<ny; y++) for (let x=0; x<nx; x++) {
    const i = y*nx+x, j = 2*(y*columns+x);
    if (nearest[j]<0) continue;
    const d = Math.sqrt(d1[j])*cell/2, other = Math.sqrt(d2[j])*cell/2;
    const radius = 166 + 18*Math.sin(.37*x+.47*y) + 12*Math.cos(.61*x-.24*y);
    const mix = other>0 ? .5*smooth((d/other-.25)/.75) : .5;
    if (d<radius) {
      firstId[i] = nearest[j];
      firstWeight[i] = (1-mix)*(1-smooth((d-5)/(radius-5)));
    }
    if (mix && other<radius && second[j]>=0) {
      nextId[i] = second[j];
      nextWeight[i] = mix*(1-smooth((other-5)/(radius-5)));
    }
  }
  const faces = shorelineFaces(meta,shoreData.triangulatedPatches,count,pin);
  for (let i=0; i<lakes.length; i++) pin(count+i,i);
  for (let i=0; i<length; i++) {
    if (firstId[i]>=0) affected[firstId[i]].push(i,firstWeight[i]);
    if (nextId[i]>=0) affected[nextId[i]].push(i,nextWeight[i]);
  }
  function move(id,delta) {
    const points = affected[id];
    for (let i=0; i<points.length; i+=2) heights[points[i]] += delta*points[i+1];
  }

  // In plain cells interpolate across the same diagonal as the source DEM.
  // In clipped cells interpolate the actual water/land face, including banks
  // inserted between two differently elevated water surfaces.
  const x0=stride/2, y0=(ny-1)/2;
  function node(i,f,visit) {
    if (visit && f!==0) {
      if (firstId[i]>=0) visit(firstId[i],f*firstWeight[i]);
      if (nextId[i]>=0) visit(nextId[i],f*nextWeight[i]);
    }
    return f*heights[i];
  }
  function triangle(out, j, a, b=a, c=a, u=0, v=0) {
    out[j] = a; out[j+1] = b; out[j+2] = c;
    out[j+3] = u; out[j+4] = v;
  }
  function locate(x,z,out,index) {
    const gx = x0+x/cell, gy = y0-z/cell;
    if (gx<0 || gy<0 || gx>stride || gy>ny-1) return triangle(out,index,length);
    const ix=Math.min(stride-1,Math.floor(gx)), iy=Math.min(ny-2,Math.floor(gy));
    const fx=gx-ix, fy=gy-iy, side = fx+fy>1 ? 1 : 0;
    const face=faces.get(2*(iy*stride+ix)+side);
    if (face!==undefined) {
      if (typeof face==='number') return triangle(out,index,face);
      for (let j=0; j<face.length; j+=9) {
        const ax=face[j], ay=face[j+1], bx=face[j+3]-ax, by=face[j+4]-ay;
        const cx=face[j+6]-ax, cy=face[j+7]-ay, det=bx*cy-by*cx;
        if (!det) continue;
        const u=((gx-ax)*cy-(gy-ay)*cx)/det, v=(bx*(gy-ay)-by*(gx-ax))/det;
        if (u>=-1e-6 && v>=-1e-6 && u+v<=1.000001) {
          return triangle(out,index,face[j+2],face[j+5],face[j+8],u,v);
        }
      }
    }
    const i = iy*nx+ix;
    if (side) return triangle(out,index,i+nx+1,i+1,i+nx,1-fy,1-fx);
    return triangle(out,index,i,i+1,i+nx,fx,fy);
  }
  // Batches keep their triangle coordinates until a root is replaced.
  // The same five numbers work across all levels and both sides of a split.
  function interpolate(points,j) {
    const a = heights[points[j]], b = heights[points[j+1]], c = heights[points[j+2]];
    return a+(b-a)*points[j+3]+(c-a)*points[j+4];
  }
  const point = new Float64Array(5);
  function sample(x,z,visit) {
    locate(x,z,point,0);
    if (!visit) return interpolate(point,0);
    const u = point[3], v = point[4];
    return node(point[0],1-u-v,visit)+node(point[1],u,visit)+node(point[2],v,visit);
  }
  return { sample, move, locate, interpolate };
}
