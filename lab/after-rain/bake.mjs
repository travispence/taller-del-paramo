import { writeFile } from 'node:fs/promises';
import { levels, pack, reach } from './fields.mjs';
import { solver } from './solve.mjs';

const flow=solver();
const fields=levels.map((q,i)=>{
  const state=flow.settle(q,i===0?100:58);
  console.log(q,'out',state.lastOut.toFixed(4),'storage',state.stored.toFixed(3),'residual',state.residual.toExponential(2));
  if(!(Math.abs(state.residual)<1e-7 && Math.abs(state.lastOut-q)<.03*q)) throw Error('Unsettled reach');
  return state;
});
const field=reach(fields);
for(const q of levels) {
  const s=field.setFlow(q);
  console.log(q,s.exposed,'exposed · cm',s.stones.map(v=>Math.round(v*100)), 'side',Math.round(s.branch*100),'gauge',Math.round(s.channel*100));
}
await writeFile(new URL('flow.bin',import.meta.url),new Uint8Array(pack(fields)));
