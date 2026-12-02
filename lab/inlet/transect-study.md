# Reed and open-water transect at Taitachugo

[Open the fitted transect](./?view=transect) · [Field photograph by Travis Pence](../../examples/photo-scenes/taitachugo-inlet/reference.webp) · [Photo terms](../../CREDITS.md#photographs-and-artwork)

Turn on **Reed transect** directly below the photograph or reconstruction. It overlays the same strip on the field photo, the reference-fitted scene and every seeded variation. Level 0 uses the original fitted shoreline and 960 × 540 camera. The strip is in image coordinates. It supplies neither a ground distance nor a georeferenced vegetation boundary, and it is independent of the Toreadora grid.

## What is measured

- **Photo.** Read 17 adjacent 24 × 22 pixel bins across the upper foreground fringe. The window starts at x = 480, y = 342 and ends at x = 888, y = 364, exclusive. I assigned the bins manually on an enlarged view of the original. Reed fringe indicates clustered upright reed-like strokes. Mostly open water indicates essentially open background, which can include an isolated faint strand. Unclear covers sparse or overlapping stems, reflections and the large out-of-focus foreground stalk. The clearest contiguous reeds are at x = 528–671, followed by a smaller visible run at x = 696–719. The clearest long open section is x = 816–887. Five bins remain unclear.
- **Model.** Sample the projected quadratic strokes actually used to draw emerged reeds. Count the fraction of each bin's image columns touched by the stems. This uses the same per-stem width and waterline clipping as the image. A trace is classed as reed at 24% or more column support. The model calls a bin mostly open water at 6% or less support when at least 75% of 18 regular sample points lie inside the projected water mask. Everything between those conditions is unclear. Reflections, seed heads and other forms do not contribute to the stem metric. Occlusion by other drawn elements is unresolved.
- **Comparison.** A reed run is neighboring reed bins without a break. A clear-water gap is neighboring bins classified as mostly open water. Unclear bins split runs and do not enter agreement. The fit is evaluated only in the 12 clear photo bins. Image-space width depends on camera and crop. [Transect implementation](transect.mjs)

## Clustered versus independent

The default clustered mode retains the original artist-positioned proposal groups. The independent mode draws horizontal and vertical positions uniformly across the combined bounding window of those groups. Both make 2,200 proposals and use the same terrain checks, coarse root-bin exclusion and stem drawing. The shoreline, rock and viewpoint stay constant when switching proposal method at a fixed seed. Final rooted reed counts can differ because the proposals meet the depth and spacing checks at different locations. Changing water level clips the drawn reeds where they meet the water, while the roots stay fixed against the bed. [Placement and stem geometry](model.mjs)

| Scene and seed | Proposals | Reed roots | Reed runs | Mostly open bins | Longest clear-water gap | Clear photo bins agreeing |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Field photograph | Manual reading | — | 2 | 5 | 72 px | — |
| Reference-fitted 483 | Clustered | 513 | 1 | 6 | 144 px | 11/12 |
| Reference-fitted 483 | Independent | 483 | 3 | 0 | 0 px | 4/12 |
| Variation 4477 | Clustered | 480 | 1 | 6 | 120 px | 11/12 |
| Variation 4477 | Independent | 499 | 1 | 0 | 0 px | 7/12 |
| Variation 6913 | Clustered | 491 | 1 | 5 | 96 px | 10/12 |
| Variation 6913 | Independent | 550 | 4 | 1 | 24 px | 7/12 |

The original fitted clusters capture most clear bins, but they produce one continuous run in the strip and a clear-water gap twice as wide as in the photo. The gap separating the two photo runs includes an unclear bin. Its width and even whether it separates individual plants remain uncertain. Independent proposals cover more of the frame with stems, including most of the right-side open-water area. The two alternate seeds hold the screen coordinates fixed and test sensitivity to shore shape and variation. They reuse the same source photograph, so they test model behavior. They cannot establish how often this pattern occurs in the lake.

## Archive and evidence

A read-only review of the 10 lake-linked Geo Workbench photographs included the bundled fit source. Two other low views of the lake show the contrast between foreground tufts and open water beneath the dark ridge. They show different angles and do not resolve the same shallow band without obscuring foreground plants. That comparison supports retaining an open basin behind the shore fringe. It provides no second transect or evidence for individual plant identity, density or spacing. The private archive images and their capture metadata stay in Workbench.

[Marked field photo, desktop](transect-evidence/photo-desktop.jpg) · [Fitted clustered view, desktop](transect-evidence/fitted-desktop.jpg) · [Seed 6913 independent proposals, desktop](transect-evidence/independent-desktop.jpg) · [Fitted clustered view, phone](transect-evidence/fitted-phone.jpg)

The browser evidence uses 1440 × 1120 desktop and 390 × 844 phone viewports. With the layer off, rendering the previous and current default fits in the same browser document produced identical root coordinates and equal Canvas pixels. The phone keeps the image and transect together, with the placement and water-level controls below them.

Run the checks from the repository root.

```sh
node lab/inlet/check.mjs
node --test lab/inlet/transect.test.mjs
```

The checks cover the original shoreline fit, rooted stems at different water levels, exact bin bounds and replayed runs, gaps and agreement for all six modeled comparisons. Browser review covered the three view tabs, both proposal modes, retention of the model behind the photo view, preset export and reload, and 320 px reflow.

For another field review, use an approved low-angle frame that clearly resolves a comparable wet fringe. Annotate it independently before adjusting any proposed placement. Treat a same-view capture as a repeat of the view and another shoreline angle as an independent observation. Species and wetland bounds need separate evidence.
