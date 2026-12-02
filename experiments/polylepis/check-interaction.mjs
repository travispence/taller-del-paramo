// Run with the Taller server running and Playwright installed locally, or set
// PLAYWRIGHT_MODULE to an existing installation and CHROME_CHANNEL if needed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({channel: process.env.CHROME_CHANNEL});
try {
  const page = await browser.newPage({viewport: {width: 1280, height: 850}});
  const base = process.argv[2] || 'http://127.0.0.1:8789';
  await page.goto(new URL('/lab/polylepis.html?stage=34&seed=28&habit=reclining', base).href);
  await page.waitForFunction(() => window.fieldReady);
  const result = await page.evaluate(async () => {
    const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
    const settled = async () => {
      const limit = performance.now() + 15000;
      while (!window.fieldReady) {
        if (performance.now() > limit) throw Error('Render did not settle');
        await pause(8);
      }
    };
    let last = performance.now(), longestGap = 0;
    const heartbeat = setInterval(() => {
      const now = performance.now();
      longestGap = Math.max(longestGap, now - last);
      last = now;
    }, 16);
    try {
      document.getElementById('view-woodland').click();
      await settled();
      const yaw = document.getElementById('yaw');
      for (const degrees of [10, 30, 45]) {
        yaw.value = degrees;
        yaw.dispatchEvent(new Event('input'));
        await pause(24);
      }
      document.getElementById('view-foliage').click();
      await settled();
      await pause(32);
      const params = new URLSearchParams(location.search);
      return {longestGap, view: params.get('view'), yaw: params.get('yaw')};
    } finally {
      clearInterval(heartbeat);
    }
  });
  assert.equal(result.view, 'foliage');
  // Leaving the trail restores the specimen camera.
  assert.equal(result.yaw, '0');
  assert.ok(result.longestGap < 150, 'UI stalled for ' + Math.round(result.longestGap) + ' ms');
  console.log('Woodland, rotation and foliage kept the UI responsive (' + Math.round(result.longestGap) + ' ms maximum gap).');
  const moss = await page.evaluate(async () => {
    const {drawField} = await import('/lab/polylepis-field.mjs');
    const {prepareBark} = await import('/lab/polylepis-bark.mjs');
    await prepareBark(34);
    const canvas = document.createElement('canvas');
    const normalized = document.createElement('canvas');
    normalized.width=640; normalized.height=360;
    const ctx=normalized.getContext('2d', {willReadFrequently:true});
    const settings={stage:34,seed:28,habit:'reclining',age:.83,exposure:.55,view:'tree',fitView:true};
    function mask(yaw, preview, zoom=1) {
      drawField(canvas,{...settings,yaw,preview},{width:640*zoom,height:360*zoom,density:1});
      ctx.drawImage(canvas,0,0,640,360);
      const rgba=ctx.getImageData(0,0,640,360).data;
      // The olive moss palette separates from reddish wood and blue-green leaves.
      return Uint8Array.from({length:640*360}, (_,i) => {
        const r=rgba[4*i], g=rgba[4*i+1], b=rgba[4*i+2];
        return g>46 && g>.94*r && g<1.085*r && b<.81*g && b>.30*g;
      });
    }
    function agreement(a,b) {
      let intersection=0, union=0;
      for(let i=0;i<a.length;i++) {
        intersection+=a[i]&b[i]; union+=a[i]|b[i];
      }
      return union>500 ? intersection/union : 0;
    }
    return [-159,0,90].map(yaw=>{
      const fixed=mask(yaw,false);
      return {yaw,moving:agreement(fixed,mask(yaw,true)),scaled:agreement(fixed,mask(yaw,false,1.5)),
        orbit:agreement(fixed,mask(yaw+360,false))};
    });
  });
  for (const sample of moss) {
    assert.ok(sample.moving>.55 && sample.scaled>.65 && sample.orbit>.98,
      'Moss changed location: '+JSON.stringify(sample));
  }
  console.log('Moss remained aligned during dragging, resizing and full turns at three bearings.');
} finally {
  await browser.close();
}
