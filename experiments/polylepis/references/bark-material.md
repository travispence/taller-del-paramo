# Field 01 bark swatches

The stage 27 bark atlas uses three wood-only crops from Travis Pence's supplied 2048 × 1152 PNG of the reclining tree. All three come from the foreground trunk left of the seated figure. The lossless 240 × 180 WebP preserves the original crop pixels. The rectangles below give the source coordinates from the top left, in pixels.

| Swatch | Left | Top | Width | Height | Atlas top |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 290 | 768 | 240 | 77 | 0 |
| B | 471 | 788 | 170 | 65 | 77 |
| C | 96 | 833 | 136 | 38 | 142 |

The renderer runs the horizontal grain along the tree axis. It offsets, flips and crossfades the crops into a repeating cylindrical texture. Stage 17 samples the same rectangles from the 1400-pixel review copy. Stage 27 retains the original-resolution pixels, increases local lighting contrast at existing flake edges and filters fine detail by viewing distance. The lighting adjustment approximates relief from photograph tones. The source supplies one view of the bark surface and has no measured height or normal map.
