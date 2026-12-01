import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { convertBuffer } from '@visioncortex/vtracer';
import { optimize } from 'svgo';

export const tracePresets = {
  balanced: { preset: 'poster', mode: 'spline', maxColors: 12, filterSpeckle: 18, simplify: 1.8 },
  detailed: { preset: 'photo', mode: 'spline', filterSpeckle: 8, simplify: 1 },
  silhouette: { preset: 'bw', mode: 'spline', filterSpeckle: 12, simplify: 1.8 },
};

export function traceSvg(input, preset) {
  if (!Object.hasOwn(tracePresets, preset)) throw new Error('Choose a supported trace preset.');
  const svg = convertBuffer(input, { ...tracePresets[preset], pathPrecision: 2 });
  return svg.replace(/<svg[^>]* width="(\d+)" height="(\d+)"[^>]*>/, (_, width, height) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Raster trace">
<title>Raster trace</title>
<g id="traced-artwork" aria-label="Traced artwork">`
  ).replace('</svg>', '</g>\n</svg>');
}

export function optimizeSvg(source) {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error('Remove XML document type and entity declarations first.');
  const overrides = { cleanupIds: false, collapseGroups: false };
  if (/@(?:-webkit-)?keyframes\s|<(?:[\w-]+:)?(?:animate(?:Motion|Transform)?|set)(?:\s|>)/i.test(source)) {
    // Animated groups can replace inherited transforms or become visible after the first frame.
    overrides.moveGroupAttrsToElems = false;
    overrides.removeHiddenElems = { opacity0: false, displayNone: false };
  }
  return optimize(source, {
    multipass: true,
    plugins: [
      { name: 'preset-default', params: { overrides } },
    ],
  }).data;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , command, input, output, preset = 'balanced'] = process.argv;
  try {
    if (!input || !output || !['trace', 'optimize'].includes(command)) {
      throw new Error('Usage: npm run svg -- trace INPUT OUTPUT [balanced|detailed|silhouette]\n       npm run svg -- optimize INPUT OUTPUT');
    }
    const result = command === 'trace'
      ? traceSvg(await readFile(input), preset)
      : optimizeSvg(await readFile(input, 'utf8'));
    await writeFile(output, result + '\n', { flag: 'wx' });
    console.log(`${output} (${Buffer.byteLength(result).toLocaleString()} bytes)`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
