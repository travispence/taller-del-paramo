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
