import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { examples } from '../examples/catalog.js';
import { traceSvg } from './svg-tool.mjs';

// Pass scene ids to rebuild only those bases, for example `node scripts/build-photo-bases.mjs woodland-tunnel`.
const only = new Set(process.argv.slice(2));
const photoBases = examples.filter(item => item.url.startsWith('/examples/photo-scenes/'));
for (const id of only) {
  if (!photoBases.some(scene => scene.id === id)) throw new Error(`No photo study is registered as ${id}.`);
}

for (const scene of photoBases.filter(item => !only.size || only.has(item.id))) {
  const reference = fileURLToPath(new URL('..' + scene.reference.url, import.meta.url));
  const png = execFileSync('ffmpeg', [
    '-nostdin', '-loglevel', 'error', '-i', reference,
    '-vf', "scale='min(720,iw)':'min(720,ih)':force_original_aspect_ratio=decrease",
    '-frames:v', '1', '-c:v', 'png', '-threads', '1', '-f', 'image2pipe', 'pipe:1',
  ], { maxBuffer: 4 * 1024 * 1024 });
  const trace = traceSvg(png, 'balanced');
  const ink = trace.match(/<g id="traced-artwork" aria-label="Traced artwork">([\s\S]*)<\/g>\s*<\/svg>/)?.[1];
  if (!ink) throw new Error(`The trace for ${scene.id} has no artwork group.`);
  const [width, height] = [960, 540];
  const scaleX = width / png.readUInt32BE(16);
  const scaleY = height / png.readUInt32BE(20);
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description">
  <title id="title">${scene.name}</title>
  <desc id="description">A vector study based on the photograph ${scene.reference.name}.</desc>
  <defs>
    <g id="photo-field" transform="scale(${scaleX.toFixed(6)} ${scaleY.toFixed(6)})">
${ink.trim()}
    </g>
  </defs>
  <g id="photo-base" aria-label="Photo color regions"><use href="#photo-field"/></g>
</svg>
`;
  await writeFile(new URL('..' + scene.url, import.meta.url), source);
  console.log(scene.id, Buffer.byteLength(source));
}
