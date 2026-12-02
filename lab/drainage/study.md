# Real DEM drainage at Laguna Toreadora

[Open the study](index.html) · [Synthetic terrain lesson](../learn.html#terrain)

This experiment applies a single-receiver D8 method to the workshop's real Cajas elevation grid. The fixed Toreadora window is 64 by 53 cells, about 2.56 by 2.12 km. Columns 289–352 run east and rows 279–331 run north in the source grid. Elevations run from 3,798.25 to 4,251 m. The numeric resolution is quarter metres in the encoded file. That precision reflects encoding. The source elevation and lake boundaries still reflect the spatial resolution and accuracy of their inputs. Toreadora is named and outlined in the bundled metadata. The Cajas bathymetry survey identifies it as CJ-003. [Terrain metadata](../../examples/dem-scenes/cajas/terrain.json) · [Taller source credits](../../CREDITS.md#cajas-terrain-and-lakes) · [Cajas survey provenance](https://github.com/travispence/cajas-expedition/blob/f178d79/experiments/flight/DATA-SOURCES.md) · [Mosquera et al. dataset](https://doi.org/10.5061/dryad.sn058)

## From relief to contributing area

1. Read the existing grid with Taller's `decodeTerrain`. The low 15 bits encode elevation in quarter metres. Bit 15 identifies mapped lake cells. The relief view shades the terrain from finite differences in the east and north directions and displays the lake mask.
2. For each land cell, compute the slope to each lower neighbor as elevation drop divided by horizontal distance. A cardinal neighbor is 40 m away and a diagonal neighbor is (40 × √2) m away. Pick the greatest positive slope. The tie order is north, east, south, west, northeast, southeast, southwest and northwest. The Directions view draws a regular sample of those links as arrows and marks land endpoints with round dots.
3. Start each land cell at one unit, the cell's 1,600 m². Water cells start at zero. Process a cell after its upstream neighbors, then add its accumulated units to its receiver. Because every link drops strictly in elevation, the graph is acyclic. The Accumulation view draws links at or above the chosen contributing area. The threshold affects display only. The brown trace follows the selected path in both routing views.

The lab illustrates one D8 receiver on raw terrain. A production drainage model would normally inspect or condition depressions, flats, mapped valley lines and outlet geometry. [Routing source](routing.mjs) · [O’Callaghan and Mark 1984](https://doi.org/10.1016/S0734-189X(84)80011-0) · [Jenson and Domingue 1988](https://pubs.usgs.gov/publication/70142175)

## Verify the preset

Start the workshop and open [the local Toreadora study](http://127.0.0.1:8788/lab/drainage/). The URL always loads the same window and uses no random seed. At the default threshold of 32 cells, 161 downhill links are visible. Select column 315, row 315. It sits at 3,938.25 m and its 107 contributing land cells route to mapped lake cell 318, 311. The initial selected point is a reproducible inspection target. It is a modeled route reaching the lake mask rather than a surveyed flow location.

```sh
node --test lab/drainage/routing.test.mjs
```

The test compares physical cardinal and diagonal distances, tie order, lake terminal behavior, flat and pit handling and the deterministic graph and conservation on the named window. The 3,159 land cells all end in one category.

| Endpoint type | Land cells contributing |
| --- | ---: |
| Mapped lake cells | 887 |
| Window edge | 764 |
| Unrouted flats | 158 |
| Unfilled pits | 1,350 |

[Desktop accumulation](evidence/accumulation-desktop.jpg) and [desktop directions](evidence/directions-desktop.jpg) show the same inspection point at 1440 × 900. [Phone accumulation](evidence/accumulation-phone.jpg) uses a 390 × 844 viewport. The study was exercised in Chrome by switching map layers, using the threshold with a keyboard, selecting the canvas and entering grid coordinates, checking 320 px reflow and simulating an unavailable terrain file.

## Limits and next experiment

- Lake cells stop flow even when the source dataset shows an apparent path across water. The lab retains the whole mask and models no outlets or water levels beyond the input.
- Strict descent leaves flats and pits unresolved. A flat endpoint has an equal-height neighbor. A pit is a land endpoint whose valid neighbors are all higher. On the edge, a land cell can still route to a lower in-window neighbor. Edge cells with no such neighbor are recorded separately. Inflow and downstream routing beyond the window are unknown.
- Area counts assume each land cell contributes equally. Rainfall, infiltration, stream widths, discharge, obstructions and microtopography are outside this method.
- A useful follow-up would compare this raw drainage against a terrain-conditioned version and an authorized small set of mapped or observed inlet positions. Document disagreements and add an outlet only where source evidence warrants it. Keep this raw-view preset as a control. Cajas Expedition's existing channel fitting has a different source and purpose. [Cajas drainage audit](https://github.com/travispence/cajas-expedition/blob/f178d79/experiments/flight/DATA-SOURCES.md#drainage-fit-and-descent-audit)
