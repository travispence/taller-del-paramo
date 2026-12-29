// End-to-end check using public controls. Each species gets a disposable
// browser context. Stop the frame clock between actions, leaving the
// rendered game and the normal photograph and notebook handlers intact.
import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import {writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {visitLink} from '../../../../cajas-expedition/experiments/flight/js/llaviucu/site.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||homedir()+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const [stage='webgl',list='pasture,coati,paca,log',out='.',lens]=process.argv.slice(2);
const root='http://127.0.0.1:'+(process.env.NATURALIST_PORT||8796)+'/experiments/flight/';
const software=stage.startsWith('software');
const targets={pasture:[6,/culpeo/i],coati:[12,/mountain coati/i],paca:[12,/mountain paca/i],log:[6,/brocket/i]};
const browser=await chromium.launch({channel:'chrome',timeout:90000,
  args:['--disable-gpu-shader-disk-cache',software?'--disable-webgl':'--use-angle=metal']});
try{
  for(const key of list.split(',')){
    const [usual,expect]=targets[key],errors=[];
    const zoom=Number(lens??usual);
    const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:'reduce'});
    try{
      page.setDefaultTimeout(16000);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{
        if(m.type()!=='error')return;
        if(software&&/^THREE\.WebGLRenderer: (A WebGL context could not be created|Error creating WebGL context)/.test(m.text()))return;
        errors.push(m.text().slice(0,360));
      });
      await page.addInitScript(()=>{
        localStorage.setItem('cajas-explorer-preferences-v2',JSON.stringify({quality:'high',vegetationDetail:'high',sound:false}));
        let seed=82943;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
        const Native=Date,instant=Date.parse('2026-12-29T15:00:00Z');
        window.Date=class extends Native{constructor(...a){super(...(a.length?a:[instant]));}static now(){return instant;}};
        const real=requestAnimationFrame.bind(window);
        let step,frame=0;
        window.requestAnimationFrame=fn=>{
          if(fn.name==='animate'&&window.cajasExplorer){step=fn;return -1;}
          return real(fn);
        };
        window.advanceGame=async n=>{
          for(let j=0;j<n;j++)await new Promise((ok,fail)=>real(()=>{
            try{const f=step;step=null;f(1000+1000*frame++/60);ok();}
            catch(e){fail(e);}
          }));
        };
      });
      const advance=n=>page.evaluate(n=>advanceGame(n),n);
      await page.goto(root+visitLink(key),{waitUntil:'domcontentloaded',timeout:90000});
      await page.waitForFunction(()=>window.cajasExplorer?.getState().ready,null,{timeout:90000});
      await advance(18);
      await page.locator('#world-canvas').focus();
      await page.keyboard.press('p');await advance(3);
      await page.locator('#photo-shutter').waitFor();
      await page.keyboard.press(zoom===24?'5':zoom===12?'4':'3');await advance(12);
      // The viewfinder throttles its costly pixel probe on wall time.
      // Let that probe run after the lens finishes changing focal length.
      await page.waitForTimeout(software?495:330);await advance(3);
      const status=await page.evaluate(()=>({
        lens:document.querySelector('#photo-zoom-value').innerText,
        focus:document.querySelector('#focus-caption').innerText,
        renderer:cajasExplorer.getState().renderer,
      }));
      assert.equal(status.renderer,software?'software':'webgl');
      assert.equal(status.lens,zoom+'×');
      assert.match(status.focus,/unidentified animal/i);
      await page.keyboard.press('Space');await advance(3);
      await page.locator('#discovery-title').waitFor();
      assert.match(await page.locator('#discovery-title').innerText(),expect);
      await page.keyboard.press('j');await advance(3);
      await page.locator('#notebook-note').waitFor();
      const name=await page.locator('#notebook-name').innerText();
      assert.match(name,expect);
      assert.match(await page.locator('#notebook-place-note').innerText(),/Llaviucu/);
      const saved=await page.locator('#notebook-image').evaluate(async img=>{
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=Math.min(850,img.naturalWidth);
        canvas.height=Math.round(canvas.width*img.naturalHeight/img.naturalWidth);
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/webp',.92).split(',')[1];
      });
      await writeFile(out+'/'+stage+'-'+key+'-note.webp',Buffer.from(saved,'base64'));
      console.log(key,status,name);
      assert.deepEqual(errors,[]);
    }catch(e){
      console.error(key,errors);
      await page.screenshot({path:out+'/'+stage+'-'+key+'-failure.jpg',quality:86});
      throw e;
    }finally{await page.close();}
  }
}finally{await browser.close();}
