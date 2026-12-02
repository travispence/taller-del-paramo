import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const output = process.argv[2] ?? 'out/teal-landing.webp';
const base = process.env.TALLER_BASE_URL ?? 'http://127.0.0.1:8788/';
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 980, height: 740 }, reducedMotion: 'reduce' });
  await page.goto(new URL('examples/wildlife/andean-teal/', base).href);
  await page.getByRole('button', { name: 'Land on water' }).click();
  const frames = [];
  for (const [time, name] of [[0,'Approach'], [.34,'Flare'], [.54,'First rings'], [.87,'Glide'], [1.11,'Fold'], [1.65,'Swim']]) {
    await page.locator('#landing-time').evaluate((input, time) => {
      input.valueAsNumber = time;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, time);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const bytes = await page.locator('#model').screenshot({ style: '.viewer figcaption, .view-actions { visibility: hidden; }' });
    frames.push({ src: bytes.toString('base64'), label: name + ' · ' + time.toFixed(2) + ' s' });
  }
  const proof = await browser.newPage();
  const encoded = await proof.evaluate(async frames => {
    const canvas = document.createElement('canvas');
    const width = 384, height = 248;
    canvas.width = 3 * width;
    canvas.height = 2 * (height + 30);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f6f5ee';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (const [index, frame] of frames.entries()) {
      const image = new Image();
      image.src = 'data:image/png;base64,' + frame.src;
      await image.decode();
      const scale = Math.min((width - 4) / image.width, height / image.height);
      const x = (index % 3) * width, y = Math.floor(index / 3) * (height + 30);
      ctx.drawImage(image, x + (width - image.width * scale) / 2, y, image.width * scale, image.height * scale);
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#263b30';
      ctx.fillText(frame.label, x + 6, y + image.height * scale + 20);
    }
    return canvas.toDataURL('image/webp', .88).split(',')[1];
  }, frames);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, Buffer.from(encoded, 'base64'));
} finally {
  await browser.close();
}
