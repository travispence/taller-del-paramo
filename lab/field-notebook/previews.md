# Rebuild the Notebook comparison previews

The preview files contain generated pixels. Both can be reproduced from the same revision in Chromium. Serve the repository over HTTP and run the corresponding snippet in the browser console from the owning study. Browser rendering and WebP encoding can vary slightly.

## Taitachugo fitted inlet

[Inlet study](../inlet/) · [Camera and registration notes](../inlet/README.md)

Create the 960 × 540 `notebook-fitted-v1-483.webp` next to the inlet study. The version 1 fitted preset uses seed 483 with stage zero and disabled teaching overlays. The full-frame reconstruction uses the study’s authored camera.

```js
const { CAMERA, createInlet } = await import('./model.mjs');
const { renderInlet } = await import('./scene.mjs');
const inlet = Object.assign(document.createElement('canvas'), { width: CAMERA.width, height: CAMERA.height });
renderInlet(inlet, createInlet());
const link = document.createElement('a');
link.download = 'notebook-fitted-v1-483.webp';
link.href = inlet.toDataURL('image/webp', 0.91);
link.click();
```

## Estrellascocha woolly head

[Puya study](../../experiments/puya/) · [Camera and complete-plant export notes](../../experiments/puya/README.md)

Create the transparent 560 × 607 `notebook-estrellascocha-wool-v1-2611.webp` next to the Puya study. It uses preset `estrellascocha-wool-v1`, seed 2611 and the fixed orthographic crop at 30° azimuth and 8° elevation. The crop’s position in the Notebook is an authored image-space match. The whole-plant alternate retains the original two-landmark fit.

```js
const { growComparison, preset } = await import('./preset.mjs');
const { renderComparison } = await import('./render.mjs');
const [, , width, height] = preset.reference.crop;
const baseline = document.createElement('canvas');
const candidate = document.createElement('canvas');
renderComparison(growComparison('reference'), { baseline, candidate }, width / height, { transparent: true });
const link = document.createElement('a');
link.download = 'notebook-estrellascocha-wool-v1-2611.webp';
link.href = candidate.toDataURL('image/webp', 0.91);
link.click();
```
