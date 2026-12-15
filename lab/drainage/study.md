# Real DEM drainage at Laguna Toreadora

[Open the study](index.html) · [Synthetic terrain lesson](../learn.html#terrain)

In [After the rain](../after-rain/), the 107 contributing cells at the original inspection point supply a delayed runoff experiment. The raw directions and endpoints below remain the control. [Water balance and assumptions](../after-rain/README.md)

This experiment applies a single-receiver D8 method to the workshop's real Cajas elevation grid. The fixed Toreadora window is 64 by 53 cells, about 2.56 by 2.12 km. Columns 289–352 run east and rows 279–331 run north in the source grid. Elevations run from 3,798.25 to 4,251 m. The numeric resolution is quarter metres in the encoded file. That precision reflects encoding. The source elevation and lake boundaries still reflect the spatial resolution and accuracy of their inputs. Toreadora is named and outlined in the bundled metadata. The Cajas bathymetry survey identifies it as CJ-003. [Terrain metadata](../../examples/dem-scenes/cajas/terrain.json) · [Taller source credits](../../CREDITS.md#cajas-terrain-and-lakes) · [Cajas survey provenance](https://github.com/travispence/cajas-expedition/blob/f178d79/experiments/flight/DATA-SOURCES.md) · [Mosquera et al. dataset](https://doi.org/10.5061/dryad.sn058)

## From relief to contributing area

1. Read the existing grid with Taller's `decodeTerrain`. The low 15 bits encode elevation in quarter metres. Bit 15 identifies mapped lake cells. The relief view shades the terrain from finite differences in the east and north directions and displays the lake mask.
2. For each land cell, compute the slope to each lower neighbor as elevation drop divided by horizontal distance. A cardinal neighbor is 40 m away and a diagonal neighbor is (40 × √2) m away. Pick the greatest positive slope. The tie order is north, east, south, west, northeast, southeast, southwest and northwest. The Directions view draws a regular sample of those links as arrows and marks land endpoints with round dots.
3. Start each land cell at one unit, the cell's 1,600 m². Water cells start at zero. Process a cell after its upstream neighbors, then add its accumulated units to its receiver. Because every link drops strictly in elevation, the graph is acyclic. The Accumulation view draws links at or above the chosen contributing area. The threshold affects display only. The brown trace follows the selected path in both routing views.

The lab illustrates one D8 receiver on raw terrain. A production drainage model would normally inspect or condition depressions, flats, mapped valley lines and outlet geometry. [Routing source](routing.mjs) · [O’Callaghan and Mark 1984](https://doi.org/10.1016/S0734-189X(84)80011-0) · [Jenson and Domingue 1988](https://pubs.usgs.gov/publication/70142175)

## Verify the preset

Start the workshop and open [the local Toreadora study](http://127.0.0.1:8788/lab/drainage/). The Toreadora control opens the same window and uses no random seed. At the default threshold of 32 cells, 161 downhill links are visible. Select column 315, row 315. It sits at 3,938.25 m and its 107 contributing land cells route to mapped lake cell 318, 311. The initial selected point is a reproducible inspection target. It is a modeled route reaching the lake mask rather than a surveyed flow location.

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

## Compare two mapped reaches

Choose **Mapped streams** to compare the solid mapped way against the dashed raw D8 trace. Focus zooms the existing 40 m cells without resampling the data. Turning it off restores the full crop. The raw control uses its original area threshold and inspection point. [Open the west reach](./?view=mapped&reach=west) · [Open the northwest reach](./?view=mapped&reach=northwest)

Both mapped lines are unnamed OpenStreetMap ways marked `waterway=stream`. The study labels describe their position. Each is wholly inside the fixed Toreadora window, so the extract retains the full source node order without clipping, extra vertices, or shifting a line to the DEM. We checked the two individual API responses against the overlapping map extract on December 2, 2026. The west way first appears in 2017 and the northwest way in 2017. Their mapping methods and positional accuracy are unverified. [West way and history](https://www.openstreetmap.org/way/515704116/history) · [Northwest way and history](https://www.openstreetmap.org/way/515705522/history) · [OpenStreetMap mapping convention](https://wiki.openstreetmap.org/wiki/Key:waterway)

The two-line [download](mapped-reach.json) retains source IDs, way revisions, retrieval date and response checksums. © OpenStreetMap contributors. The downloadable extract uses ODbL 1.0. It is stored as separate source geometry from the DEM. [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

The extract coordinates are WGS 84 longitude and latitude in OGC:CRS84 order. For registration, subtract the DEM's southwest origin and multiply by the two recorded metres-per-degree factors (111,187.1 east and 110,574 north). Divide by 40 m to get fractional source columns and rows. Integer coordinates are elevation sample centers. The comparison uses the source grid's local linear scale throughout.

1. Start the raw trace in the first land cell crossed by each way. Follow its D8 receivers until the existing graph stops. Equal-length stations along the mapped line are spaced at most 10 m apart. Measure each station to the nearest point on that trace. Use 40 m as a one-cell screen for comparison.
2. Intersect the mapped line with each grid cell crossed for a positive length. Compare each land cell's D8 receiver direction with the net direction of the mapped pieces inside that cell. Solid arrows are within 45°. Dashed arrows are farther off. A crossed lake cell has no D8 receiver and is reported separately.
3. Follow D8 independently from each crossed land cell. Count how many paths end in pits or flats, and mark the distinct endpoints with a cross. A local direction can agree with the mapped line and still end in a pit farther downstream.

| Reach | Mapped length | Stations within 40 m | Maximum station distance | Local D8 directions within 45° | Crossed land cells with no receiver | Crossed land cells draining to a pit or flat |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| West reach toward Toreadora · OSM 515704116 v2 | 544 m | 50 / 55 | 45 m | 13 / 16 | 0 | 7 |
| Northwest reach below the tarn · OSM 515705522 v1 | 330 m | 6 / 33 | 203 m | 6 / 12 | 0 | 11 |

The west trace reaches the Toreadora mask at **318, 311**. Seven land cells on the mapped line drain to a different endpoint, the pit at **318, 307**. In the northwest case, the head trace moves one cell into the small lake mask at **300, 323**, while the mapped stream continues about 330 m toward the southeast. Eleven of its crossed land cells drain to the pit at **305, 320**. The line also crosses one lake cell. The second case checks the same setup on a separate mapped reach rather than using a single favorable result.

We screened the Geo Workbench archive for Toreadora, streams and cascades and examined three nearby previews. A shallow rocky stream by a pond and larger cascades show plausible local channel forms. They lack enough distinctive, independently matched landmarks to register either reach. The comparison uses no photographic coordinates or imagery.

[West reach, desktop](evidence/mapped-west.jpg) · [Northwest reach, desktop](evidence/mapped-northwest.jpg) · [West reach, phone](evidence/mapped-phone.jpg)

```sh
node --test lab/drainage/routing.test.mjs lab/drainage/channel.test.mjs
```

The spatial checks cover grid-axis order, corners touched for zero length, full registration inside the crop, one-cell station distances, direction counts and pit endpoints. Chrome verified both mapped reaches, keyboard mode switching, focus and overview, pixel-identical control canvases against the previously committed Relief, Directions and Accumulation views, 320 px and 390 px layouts, and continued access to the control if the mapped extract is unavailable.

## Limits

- Lake cells stop flow even when the mapped way shows a continuation. The lab retains the mask and models no outlet structure or water exchange.
- Strict descent leaves flats and pits unresolved. A flat endpoint has an equal-height neighbor. A pit is a land endpoint whose valid neighbors are all higher. Edge cells can still route to a lower cell inside the window. Inflow and downstream routing beyond the window are unknown.
- Area counts assume each land cell contributes equally. Rainfall, infiltration, stream widths, discharge, obstructions and microtopography are outside this method.
- Mapped ways, the lake mask and terrain each have separate spatial and temporal uncertainty. These two cases show where inputs and the raw algorithm agree or disagree. Comparing a conditioned graph would require a separate view with the raw control retained. Cajas Expedition's existing channel fitting uses a different source and serves a different purpose. [Cajas drainage audit](https://github.com/travispence/cajas-expedition/blob/f178d79/experiments/flight/DATA-SOURCES.md#drainage-fit-and-descent-audit)
