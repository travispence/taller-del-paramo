// Portable fallbacks for the study exporter. Convert the packed forest UVs
// into a regular cutout sheet with a white swatch for modelled organs.
// In particular, keep the gaps between the leaves on a far shoot.
import {CanvasTexture,SRGBColorSpace,Float32BufferAttribute,Color} from '/experiments/flight/vendor/three.module.js';

const wrap=x=>x-Math.floor(x);
function readTile(texture){
  if(!texture)return;
  const canvas=document.createElement('canvas'),image=texture.image;
  const w=canvas.width=image.width,h=canvas.height=image.height;
  const context=canvas.getContext('2d');context.drawImage(image,0,0);
  const pixels=context.getImageData(0,0,w,h).data;
  return (u,v,c)=>{
    const i=4*(Math.floor(wrap(u)*w)+Math.floor(wrap(texture.flipY?-v:v)*h)*w);
    c.setRGB(pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255);
    if(texture.colorSpace===SRGBColorSpace)c.convertSRGBToLinear();
    return c;
  };
}

function sheets(maps,uv,part,temps){
  if(!maps.length)return null;
  const c=document.createElement('canvas');
  c.width=Math.max(...maps.map(m=>m.texture.image.width));
  c.height=maps.reduce((s,m)=>s+m.texture.image.height,0)+128;
  const ctx=c.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,c.height-128,c.width,128);
  let y=0;
  for(const m of maps){
    const image=m.texture.image;
    ctx.drawImage(image,0,y);
    m.w=image.width/c.width;m.h=image.height/c.height;m.top=1-y/c.height;
    y+=image.height;
  }
  const atlas=new CanvasTexture(c);atlas.colorSpace=SRGBColorSpace;
  atlas.name='Leaf masks and neutral tissue';temps.push(atlas);
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i),k=part(i,u);
    const m=maps.find(m=>m.slot===k);
    if(m)uv.setXY(i,(u-m.offset)*m.w,m.top-(m.texture.flipY?1-v:v)*m.h);
    else uv.setXY(i,.5,64/c.height);
  }
  return atlas;
}

export function staticBark(mesh,g,temps){
  const {uv,position,tissue,_cover}=g.attributes;
  const material=mesh.material,maps=material.userData.studioWood;
  if(!uv||!maps)return;
  const colour=g.attributes.color??new Float32BufferAttribute(new Float32Array(3*uv.count).fill(1),3);
  g.setAttribute('color',colour);
  const bark=readTile(maps.bark),moss=readTile(maps.moss);
  const c=new Color(),grain=new Color(),green=new Color();
  const paper=!!_cover;
  const tile=(i,u)=>paper?tissue?.getX(i)===2?'felt':null:
      u<0?null:u<.125?'scenery':u<1.75?null:u<3.75?'leaves':'arbor';
  const slots=new Set();
  for(let i=0;i<uv.count;i++){
    const u=uv.getX(i),v=uv.getY(i),slot=tile(i,u);
    if(slot)slots.add(slot);
    c.fromBufferAttribute(colour,i);
    if(paper){
      const type=tissue?.getX(i)??0;
      if(type<.5){
        bark(u*3+.06*Math.sin(v*8),v*.73,grain);
        moss(u*3,v*9,green);
        const cover=Math.min(1,Math.max(0,(_cover.getX(i)-.12+1.32*(green.g-.15))/.72));
        c.multiply(grain.lerp(green,cover)).multiplyScalar(1.31);
      }else if(type<1.5)c.multiplyScalar(.47+3.3*bark(u,v,grain).g);
      else if(type<2.5)c.multiplyScalar(.86);
    }else if(u>.125&&u<1.75){
      const b=u>.4?u-.5:8*u-1;
      const y=u>.4?v:position.getY(i)*1.37+position.getX(i)*.53+position.getZ(i)*.61;
      const kind=Math.floor((y+8)/64);
      bark(b,y,grain);moss(2*b,y*8.5,green);
      c.multiplyScalar(.48+3.42*grain.g).add(grain.multiplyScalar(.10));
      if(kind>=3&&kind<4)c.lerp(green,.43);
      else if(kind<4)c.lerp(green,Math.max(0,Math.min(.69,(green.g-.17)*4.)));
    }
    colour.setXYZ(i,Math.min(1,c.r),Math.min(1,c.g),Math.min(1,c.b));
  }
  const tiles=[['arbor',maps.arbor,4],['leaves',maps.leaves,2],['scenery',material.map,0],['felt',material.userData.felt,0]]
    .filter(([slot,texture])=>texture&&slots.has(slot)).map(([slot,texture,offset])=>({slot,texture,offset}));
  return sheets(tiles,uv,tile,temps);
}
