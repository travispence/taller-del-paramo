// Read a local full-expedition session without changing the game's sources.
import {mkdir,writeFile} from 'node:fs/promises';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url=new URL(process.argv[2]||'http://127.0.0.1:8986/experiments/flight/');
if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Local game only');
const browser=await chromium.launch({channel:'chrome'});
try{
  const page=await browser.newPage({viewport:{width:980,height:620}});
  page.setDefaultTimeout(150000);
  page.on('pageerror',e=>console.error(e.message));
  await page.route('**/js/app.js*',async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:await response.text()+'\n;window.studyWorld=()=>world;'});
  });
  await page.goto(new URL('?watch=groves&site=unidas',url).href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.studyWorld?.()?.wetlands);
  const result=await page.evaluate(async()=>{
    const {wetlands,sampleWater,width,depth,centerX}=window.studyWorld();
    if(width!==23200||depth!==19880||centerX!==1600)throw Error('Check game extent');
    const {mappedWetland}=await import('./js/hydrology/wetlands.js');
    const bytes=new Uint8Array(2320*1988);
    let j=0;
    for(let z=-9935;z<9940;z+=10)for(let x=-9995;x<13200;x+=10){
      bytes[j++]=sampleWater(x,z)?255:Math.round(wetlands.at(x,z)*100)+(mappedWetland(x,z)?128:0);
    }
    let s='';
    for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(s);
  });
  const bytes=Buffer.from(result,'base64');
  await mkdir(new URL('../../output/wetlands/',import.meta.url),{recursive:true});
  await writeFile(new URL('../../output/wetlands/game.bin',import.meta.url),bytes);
  console.log(bytes.length,'samples,',bytes.filter(v=>v===255).length,'open water');
}finally{await browser.close()}
