# Plant communities on the Toreadora DEM

[Open the Plant communities study](index.html#community) · [Learning guide](learn.html#community)

The existing **Synthetic patch** is the control. Its fixed wet band affects the two dot colors, and its spacing slider uses screen-space coordinates. The **Laguna Toreadora** option follows the same idea on the 64 × 53 terrain window from the drainage study. Its lakes and elevation come from the stored 40 m Cajas grid. Water cells are drawn from the mask and exclude all candidate roots. The growth forms and placements are procedural illustrations. [Grid and lake provenance](../CREDITS.md#cajas-terrain-and-lakes) · [Toreadora preset](drainage/study.md)

## What the model calculates

1. For every mapped lake cell, scan all offsets whose squared distance lies within a six-cell radius. Keep the nearest distance for each visited cell, in metres. Cells farther than 240 m from a lake **inside this window** receive zero proximity. These are distances between grid-cell centers. The shoreline itself and its water level are unchanged.
2. Estimate land grade from east and north elevation differences, using the in-window neighbor at an edge. Proximity falls from one at the lake center to zero at 240 m. Wet-margin suitability is proximity multiplied by a slope penalty that reaches zero at a grade of 0.6. Upland suitability falls toward a lake and on steeper ground, with a 0.15 minimum slope factor. Both scores are illustrative.
3. Use the shared seeded sequence to propose positions and two probability rolls. Compare the first roll with the larger of the two suitability scores, then apply minimum spacing. An accepted proposal's second roll chooses a growth form in proportion to the two scores. [Habitat and spacing calculations](community-habitat.mjs)
4. Check spacing in the candidate's own grid bucket and eight neighboring buckets. Bucket width is one spacing radius, so a point in any more distant bucket cannot be too close. Progress shows a prefix of the same 750 proposals. The checkbox marks rejected sites from the last 60 proposals with crosses. Counts cover all attempts shown at that progress. [Display code](community-view.mjs)

## Replay the comparison

| Source | Seed | Progress | Spacing | Accepted |
| --- | ---: | ---: | ---: | --- |
| Synthetic patch | 4477 | 70% | 13 screen units | 215 dots |
| Laguna Toreadora | 4477 | 70% | 40 m | 49 wet-margin · 212 upland |
| Laguna Toreadora | 4477 | 70% | 100 m | 29 wet-margin · 137 upland |
| Laguna Toreadora | 4477 | 70% | 220 m | 11 wet-margin · 49 upland |
| Laguna Toreadora, held-out seed | 6913 | 70% | 100 m | 21 wet-margin · 128 upland |

At 70%, the Toreadora study tries 525 sites. With seed 4477 the 40 water rejections and 185 suitability rejections remain constant across the spacing settings. Spacing rejects 39, 134 and 240 more candidates respectively. Because each accepted point changes what later points can do, a set at one spacing need not be a strict subset of the set at another.

[Synthetic control, 1440 × 970](community-evidence/synthetic-desktop.jpg) · [Toreadora with recent rejections, 1440 × 970](community-evidence/toreadora-desktop.jpg) · [Toreadora, 390 × 844](community-evidence/toreadora-phone.jpg)

```sh
node --test lab/community-habitat.test.mjs
```

The tests cover diagonal distance, lake exclusion, slope weights, equivalent placement with an exhaustive distance scan, deterministic replay and fixed prefixes. Chrome checks covered the existing synthetic default, the new mode, keyboard sliders, held-out seed, switching studies, failed asset loading and reflow down to 320 px.

The wet-margin score does not incorporate measured soil moisture, wetlands beyond the lake mask, water table, trail disturbance or a vegetation survey. A useful next comparison would fit one approved photograph of a lake margin to the map, mark an observed vegetation boundary, and compare clumping and gaps under multiple seeds. The authoring code assigns no species or individual identity. Lane and Prusinkiewicz describe both density-driven placement and individual-based succession. This study tests a basic density-driven rule and static local spacing. [Lane and Prusinkiewicz 2002](https://algorithmicbotany.org/papers/eco.gi2002.html)
