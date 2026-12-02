# Estrellascocha woolly Puya

[Open the comparison](index.html) or start from the [Field Notebook record](../../lab/field-notebook/?case=puya-clava-herculis). The experimental preset is `estrellascocha-wool-v1`.

The bundled photo shows an uneven pale-wool outline, strands draped over overlapping bracts, dark pockets and sparse turquoise flowers. The catalog places the crop near Estrellascocha and identifies it as *Puya clava-herculis*. The in-frame subject is the flowering head. Camera pose, measurements and the rosette below this individual remain unknown. [Reference photograph by Travis Pence](../../examples/plants/puya-clava-herculis/reference.webp) · [Reuse terms](../../CREDITS.md)

## Comparison

| View | Seed | Azimuth / elevation | Whole-plant triangles, baseline / candidate |
| --- | ---: | --- | ---: |
| [Field view](index.html?view=reference) | 2611 | 30° / 8° | 10,915 / 41,067 |
| [Second seed](index.html?view=variation) | 7319 | 65° / 8° | 10,920 / 41,287 |

Each baseline and candidate pair uses the same orthographic crop, lighting and base plant settings. The photo is an approximate crop match. The second seed and viewing angle check whether the appearance survives variation with the same photo as reference.

The first render added long curves and reduced visible flowers, but left broad smooth areas along the spike. A second pass layered short downward fibers across the faces of the bracts, narrowing the underlying spike. The final pass widened the shoulders and varied the bract roll and keel. Across both views it better captures the broken pale wool and interrupted turquoise flowers. It still looks narrower and more upright through the lower half, and large angular bracts and bare dark patches remain visible. The wool adds roughly 30,000 triangles to each whole plant. This preset serves close visual study and would need a cheaper representation for use at population scale.

## Reconstruct and export

The candidate retains the Puya L-system’s rosette and spiral. The head applies an azimuth-and-height field that varies bract reach, rotation and wool coverage. A seeded short layer drapes across the bracts, with longer tapered ribbons breaking the edge. A separate deterministic stream controls flower placement so changing the wool fibers cannot shift the blooms. These are image-guided choices for a plausible model.

```sh
node experiments/puya/verify.mjs
node experiments/puya/export.mjs
node experiments/puya/export.mjs variation
```

The viewer draws the orthographic head plates from the preset in the browser. The export recipe writes complete plant SVG and GLB files under `out/puya/estrellascocha-wool-v1-<seed>/`. The fixture checks mesh determinism for both seeds and confirms that the current default generator reproduces the bundled SVG and GLB bytes.

## Mid-distance export

The mid-detail export grows the same individual once. It retains the largest 31% of felt ribbons and 55% of outer fringe ribbons per bract, rounding each quota up and ranking by length × width. All retained triangles keep their exact positions and colors. The bloom schedule, bracts, core and rosette are shared with the full-detail mesh. The verification fixture checks the ordered triangle subset, deterministic output and byte equality for the original default and both full-detail GLBs.

| Seed | Triangles, full → mid | GLB bytes, full → mid | SVG bytes, full → mid |
| --- | ---: | ---: | ---: |
| 2611 | 41,067 → 25,347 | 1,148,572 → 677,000 | 385,513 → 293,449 |
| 7319 | 41,287 → 25,547 | 1,155,412 → 683,240 | 401,233 → 303,731 |

[Seed 2611 contact sheet](detail-2611.webp) · [Seed 7319 contact sheet](detail-7319.webp)

The close crop shows the cost of thinning. Bare bract faces become broader and the felt looks flatter. At 3 m the pale head, irregular edge and small turquoise blooms persist, with a few thinner patches. At 8 m both variants read similarly at this framing. The perspective views use a 48° vertical field of view, a 1.55 m camera elevation in model space and the same light. These are simulated views with plants around 203 and 75 pixels high at 3 m and 8 m, respectively.

Keep the candidate export-only. The figures support the mid-detail asset at these projected sizes. A live switch needs evaluation for visible transitions, other angles, forest lighting and game frame cost.

```sh
node experiments/puya/export.mjs reference mid
node experiments/puya/export.mjs variation mid
```

These commands write `candidate-mid.svg` and `candidate-mid.glb` beside the full exports. To regenerate a sheet, serve the repository with a static HTTP server and run this in the browser console on `experiments/puya/index.html`. Use `variation` for the second seed.

```js
const { renderDetailSheet } = await import('./detail-review.mjs');
const sheet = renderDetailSheet('reference');
sheet.toBlob(blob => {
  const file = document.createElement('a');
  file.download = 'detail-2611.webp';
  file.href = URL.createObjectURL(blob);
  file.click();
}, 'image/webp', 0.91);
```
