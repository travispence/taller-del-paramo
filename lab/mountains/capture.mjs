// Regenerate all four preset views from the sibling Cajas renderer.
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {sites,presets} from './relief.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base=new URL(process.argv[2] || 'http://127.0.0.1:8987/lab/');
if(!['localhost','127.0.0.1'].includes(base.hostname))throw Error('Use the local Taller server');
const folder=new URL('./views/',import.meta.url);
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:process.env.CAJAS_BROWSER_CHANNEL || undefined});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))});
  page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url())});
  await page.goto(base.href);
  await page.evaluate(async()=>{
    const {openLandscape}=await import('./mountains/landscape.mjs');
    const {cameraAt,sites,presets}=await import('./mountains/relief.mjs');
    const landscape=await openLandscape(()=>{});
    if(!landscape.stats.mountainGroups)throw Error('Missing Cajas desktop rock layer');
    const canvas=document.createElement('canvas');
    window.capture=([site,level])=>{
      const s=sites[site];
      landscape.frame(cameraAt(s),'daylight',1440,936);
      const stats=landscape.render(canvas,s,presets[level]);
      return {stats,img:canvas.toDataURL('image/jpeg',.94).split(',')[1]};
    };
  });
  const report={};
  for(const area of Object.keys(sites))for(const level of Object.keys(presets)){
    const {stats,img}=await page.evaluate(args=>window.capture(args),[area,level]);
    const key=area+'-'+level;
    console.log(key,Math.round(stats.maxRise),stats.triangles);
    if(errors.length)throw Error(errors.join('\n'));
    report[key]=stats;
    await writeFile(new URL(key+'.jpg',folder),Buffer.from(img,'base64'));
  }
  await writeFile(new URL('stats.json',folder),JSON.stringify(report,null,2)+'\n');
}finally{await browser.close()}
