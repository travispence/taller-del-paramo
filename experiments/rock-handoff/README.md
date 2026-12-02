# Boulder handoff to Cajas Expedition

The coarse export can enter a bounded WebGL visual trial through the game’s existing general GLB loader. Keep the procedural rock pipeline for wide scatters and the Canvas preview. Keep impassable or walkable contact attached to one independently verified collider across visual tiers. The candidate geometry already has one trail of real reuse in Taller. The [Taitachugo inlet study](../../lab/inlet/README.md) consumes the same generator at resolution 8, rescales its bounds and clips its indices against the water plane.

## Import and placement

The check pins Cajas Expedition to [`ca75b3f80c323daa2617e9f687a5f7e441b68ab8`](https://github.com/travispence/cajas-expedition/tree/ca75b3f80c323daa2617e9f687a5f7e441b68ab8) and Taller’s [boulder generator version 1.0.0](../../lab/rock-surface/README.md), introduced at [`838d7d1`](https://github.com/travispence/taller-del-paramo/tree/838d7d1a145fd8e7bd87eb9aa51d5a6a0d418294). The verifier imports files in the supplied Cajas checkout and records content hashes for the owning code. It writes the GLBs, report and optional render only to a new output directory outside Cajas.

| Route | Observed behavior |
| --- | --- |
| Cajas vendored `GLTFLoader` | Loading the unchanged GLBs preserved positions, normalized normals, triangle indices and linear `COLOR_0` exactly. The node has an identity scale and rotation, a local origin at (0, 0, 0) and a ground plane at y=0. Y points up and nominal meters map directly to game units at scale 1. |
| Plant GLB reader | Preserved positions, indices and colors. It creates a geometry directly and omits the authored normal attribute. |
| Ground contact | Cajas `createRockSurface` accepts the indexed geometry. Its top heights agreed with Three’s downward ray tests for each tier at the tested translation, yaw and nonuniform positive scale. |
| Canvas boulders | Its cache iterates positions in sequential triples and computes its own face normals. It never consults the GLB index or vertex colors. The untouched welded export ends in an incomplete final triple and throws. Expanding a copy beforehand renders the entire coarse shape with Cajas’s fixed gray palette. The fixture intentionally changes all colors and flips normals and verifies identical Canvas pixels. |

The seed controls the actual form and silhouette. Coarse and fine use the same support planes and relief functions, sampled at different resolutions. They have different cliff-edge coverage. The hold-out recipe changes seed, rounding, joint depth, dampness and exposure.

| Recipe and tier | Triangles | GLB bytes | Bounds size, X × Y × Z |
| --- | ---: | ---: | --- |
| Woodland 4477, coarse | 6,912 | 167,504 | 2.042 × 1.582 × 2.323 m |
| Woodland 4477, fine | 49,152 | 1,181,276 | 2.046 × 1.582 × 2.329 m |
| Held-out 12913, coarse | 6,912 | 167,504 | 2.560 × 1.524 × 1.964 m |
| Held-out 12913, fine | 49,152 | 1,181,280 | 2.569 × 1.529 × 1.970 m |

Across the 121 contact samples per recipe, the woodland tiers differed by 1.1 cm on average and by **97.9 cm** at one edge where the fine tier had rock and the coarse tier returned the floor. The held-out tiers differed by 3 mm on average and at most **3.6 cm**. These are tests of two recipes, one transform and a 22 cm sample grid. They cannot certify route traversal, transitions on a real shore, other seeds or other scales. The near-match in bounds alone is insufficient to choose a shared collider.

## Fixed collision proxy

**Reject resolution 48 for near-path or walkable placement with these visual tiers.** The fixed collider blocked an apparently clear step with the coarse mesh visible and missed some support present on the fine mesh. Keep the WebGL visual trial off-trail.

The [collision-only recipe](./contact-proxy.mjs) freezes the generator at resolution 48 and takes each specimen’s exact seed, rounding and joint depth. The game’s `createRockSurface` receives one fixed position-and-index mesh per recipe. Both visual tiers share the local pivot (0, 0, 0), ground-aligned y=0, Y-up meters, and identical instance matrix with the collider. The mesh has 27,648 triangles, of which the game indexes 14,243 upward faces for 4477 and 14,630 for 12913.

| Seed | Shape recipe, rounding / joint depth | Proxy local bounds, min → max XYZ in meters |
| --- | --- | --- |
| 4477 | 0.44 / 0.64 | (−0.977, 0, −1.334) → (1.068, 1.584, 0.995) |
| 12913 | 0.24 / 0.83 | (−1.270, 0, −0.955) → (1.303, 1.527, 1.015) |

The original transform uses yaw 0.51 rad, scale (0.83, 1.24, 1.07) and 12 cm burial. A second uses yaw −1.11 rad, scale (1.14, 0.91, 0.77) and 15 cm burial. Each stone and placement has 3,721 XZ samples on a 6 cm grid. A point is inside when the selected visual tier has rock support at every sample within 12 cm, outside when it has no support in that neighborhood, and on the edge otherwise. The report records support above the floor separately from differences in the two top heights when both surfaces support a point.

| Seed / placement / visual | Shared inside top Δ p95 / max | Shared edge top Δ p95 / max | Edge visual-only / proxy-only points | Highest one-sided support |
| --- | ---: | ---: | ---: | ---: |
| 4477 / original / coarse | 1.4 / 18.2 cm | 4.6 / 26.7 cm | 0 / 3 | 98.2 cm |
| 4477 / original / fine | 0.5 / 3.9 cm | 0.9 / 4.2 cm | 0 / 0 | — |
| 4477 / rotated / coarse | 1.1 / 12.5 cm | 4.1 / 18.7 cm | 0 / 5 | 82.0 cm |
| 4477 / rotated / fine | 0.3 / 9.6 cm | 0.9 / 1.7 cm | 1 / 0 | 25.1 cm |
| 12913 / original / coarse | 1.4 / 23.5 cm | 3.0 / 31.9 cm | 0 / 5 | 86.9 cm |
| 12913 / original / fine | 0.5 / 17.2 cm | 1.1 / 13.6 cm | 3 / 0 | 88.9 cm |
| 12913 / rotated / coarse | 0.9 / 10.7 cm | 2.4 / 22.5 cm | 0 / 7 | 98.9 cm |
| 12913 / rotated / fine | 0.4 / 11.4 cm | 0.8 / 10.5 cm | 2 / 1 | 73.1 cm |

All sampled inside and outside points agreed on the presence or absence of support. At the original 4477 point (13.66, 11.66), the coarse mesh returned floor, the fine mesh returned 0.979 m and the proxy returned 0.982 m above the floor. The actual Cajas guided walking step traveled all 0.165 m with the coarse collider. The fine collider and proxy both blocked the same step from ground level. The gate here is an observed behavioral difference in the pinned game code. This flat-ground fixture leaves real trail and uneven-terrain acceptance open.

## Shared-support candidate

Turn on **Shared support for both tiers** in [Boulder surfaces](../../lab/rock-surface/index.html). Both tiers and the collider use the same resolution-24 shape, snapped to a binary grid with roughly 4 µm spacing. The resolution-48 visual tier splits every triangle into four coplanar pieces with welded midpoints and resamples the existing stone and growth colors. The two visual bounds and the collider bounds are identical. The game can take positions and indices directly from the shared coarse geometry, with the same placement and Y-up, ground-level local pivot.

![The same boulder shapes rendered at both shared-support detail tiers](shared-support.webp)

The pinned Cajas movement and contact modules were byte-for-byte identical to the files read from checkout `a6b5e134`. The coarse, fine and collider surfaces agreed on presence of support at **all 14,884 samples** across the original and rotated transforms of seeds 4477 and 12913. The largest top-height difference between shared tiers and the collider was **2.84 × 10⁻¹⁴ m**, from floating-point height evaluation.

| Seed | Current shared dimensions, X × Y × Z | Previous fine dimensions, X × Y × Z | Upward faces in the shared collider |
| --- | --- | --- | ---: |
| 4477 | 2.042 × 1.582 × 2.323 m | 2.046 × 1.582 × 2.329 m | 3,571 |
| 12913 | 2.560 × 1.524 × 1.964 m | 2.569 × 1.529 × 1.970 m | 3,661 |

At (13.66, 11.66) the earlier fine boulder raised the contact surface by 0.979 m and blocked the guided step. In the new variant, both visuals and the collider left the floor exposed there. Cajas completed the full 0.165 m move for all three. It also completed the move at each of the six sites where the rejected proxy had missed old fine support. Those sites had old fine contact 0.248–0.889 m above the floor. Choosing the coarse footprint removes **25** old fine-only edge samples over the four placements. Among points still supported by both the old fine mesh and the shared collider, the largest height change was **0.296 m at an edge** and **0.231 m inside**. The small change in overall dimensions understates those local changes.

The fine shared export uses **27,648 triangles** instead of the independent fine tier’s 49,152. Coarse and collision each use 6,912 triangles. Both shared visual tiers still use indexed meshes, so the previous Canvas limitation applies. The result supports a targeted WebGL and contact trial on a chosen boulder site. The fixture uses a flat floor and two placements, with no stream bank, uneven terrain, full-world performance or walkability check.

| Seed and shared tier | Bytes | SHA-256 |
| --- | ---: | --- |
| 4477 coarse | 167,524 | `494a8246103e46e245c2173ded59f58443a40d31e482b02f6250fe5bd5143888` |
| 4477 fine | 665,196 | `512e70a697e61b2260fe4fb146281a757fae2961674e3dd0e036a04300d1cc08` |
| 12913 coarse | 167,528 | `cfc457c0dba2447bc92d7606ccd4c95b70b210040332a22469ca9a1c79845f1e` |
| 12913 fine | 665,200 | `e8d3006519e02bba5a9ad6f29e0dccb21d4a3ef68ba74c9ff352030c9a2787c8` |

## Two uneven Ruta 1 placements

![Terrain and boulder cross-sections, showing where the terrain-only walks continue and the collider walks stop](terrain-contact.webp)

The shared collider and both GLB tiers gave the same guided movement at both sites. The gentler site passed the local contact screen. The steeper boulder still intersects the terrain, but leaves a **36.9 cm gap under the central footprint** and fails the seating screen. A geometry match can preserve walking behavior while the placement still needs a different seat.

The test uses the public Flight World terrain at Cajas [`1872db8`](https://github.com/travispence/cajas-expedition/tree/1872db8dbdf130ff6f880672d6b58d288a9a852b). The verifier calls the game's `createWorld` with the bundled field and trail inputs, then uses its `sampleBase`, shoreline sampling and guided movement. The 40 m source grid is decoded, interpolated and fitted exactly as the game builds this terrain. Positions are test placements in the game, derived from the public Ruta 1 chainage. They do not identify boulders observed in the field. [Flight World terrain and route provenance](https://github.com/travispence/cajas-expedition/blob/1872db8dbdf130ff6f880672d6b58d288a9a852b/experiments/flight/DATA-SOURCES.md)

Both sites use seed 4477 and the same transform recipe. The stone sits 1.17 m downslope of the mapped trail, with 12 cm burial below the sampled centre height, scale (0.83, 1.24, 1.07) and yaw 0.51 rad relative to the downslope axis. The 37 × 37 sweep compares the installed height functions every 10 cm after taking the higher of terrain and rock. Upward and downward rays against the actual coarse GLB independently measure the shell and the gap under it. Terrain sample heights were also checked against the rendered terrain mesh at six walk and placement stations per site. In the chart, the dashed walk and stop symbols sit about 4 cm above their recorded heights so they remain visible against the terrain line.

| Site | Ruta 1 chainage | Cross-slope | Shell columns touching ground / fully buried / clear underneath | Largest central / whole-footprint gap | Maximum full burial |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gentle late approach | 1,728 m | 4.8% | 156 / 3 / 131 | 14.4 / 81.6 cm | 23.9 cm |
| Steep mid-route traverse | 1,496 m | 53.8% | 160 / 2 / 131 | 36.9 / 123.0 cm | 36.0 cm |

A shell column is clear underneath when its lowest rock is more than 2 cm above ground. It is fully buried when its highest rock is more than 2 cm below ground. The maximum edge gaps include the rock's overhanging sides. The seating screen requires some shell-ground intersection and at most 20 cm of vertical clearance anywhere sampled in the **central 0.5 m radius**. This is a chosen threshold for this pair. Both sites had zero support mismatches across the measured heights. The largest difference from the coarse GLB ray-cast top was 1.32 × 10⁻¹¹ m.

| Guided walk at either site | Terrain alone | Shared collider, coarse visual and fine visual |
| --- | ---: | ---: |
| On the existing tread | 4.95 m, completed | 4.95 m, completed |
| Cross-slope bypass, offset 1.75 m along the tread | 4.95 m, completed | 4.95 m, completed |
| Cross through the boulder, upper side to lower | 4.95 m, completed | 1.65 m, blocked |
| Cross through the boulder, lower side to upper | 4.95 m, completed | 1.485 m, blocked |

For the bounded pilot, require the simulated tread and bypass to stay passable, all three installed surfaces to stay within 0.1 mm, and the seating screen to pass. Keep the gentle placement as a candidate for a targeted WebGL review. Re-seat or avoid the steeper placement despite the successful tread walks. The experiment uses a fixed seed and two short locations with no native obstacle in either sampled footprint. It leaves wet ground, other orientations, walking with momentum and full-scene appearance open. These checks apply to the WebGL asset and the game’s contact sampler.

Source SHA-256 values are `c013bce64ff7012bb50c28f5d3b0c73efd63691eac219732cdab5ca35677f904` for the terrain grid and `4c7d5c6c16bbe39dbf5d90d40a917921b63d4572aa9da74204b11aae9b9b0d5c` for the route data. The GLBs matched the 4477 shared coarse and fine hashes above. The reproducible JSON records hashed terrain and movement inputs, placements and step outcomes. Its SHA-256 is `6f23067223cc9ea18d1b74e9d3896e756a319cb5d35c5c511d34ea2c48899f20`. The chart SHA-256 is `c56ffcaa2e088c79278c557d828213001d7c98a1b53fd8ce3c8af84fb42008ab`.

## Render budget and visual comparison

![Cajas WebGL and Canvas outputs comparing the native rock, authored boulder GLBs and index expansion](./cajas-render-handoff.webp)

All eight panels use the game’s 65° field of view at 1.7 m camera height and nine fixed placement slots. The WebGL captures use the game’s vendored renderer, daylight lights and tone mapping at 960 × 600 with pixel ratio 1. The native split rock and the candidate under native paint use the actual material retrieved from `createWorld`. On the same coarse geometry, that material darkens the authored colors and adds the game’s own surface pattern. Using the GLB material retains the authored ecology.

| Isolated WebGL draw | Submitted triangles including ground | Draw calls |
| --- | ---: | ---: |
| Native split rocks | 1,136 | 2 |
| Coarse GLB | 62,210 | 2 |
| Fine GLB | 442,370 | 2 |

On headless Chrome 158 with the Apple M1 Metal adapter, Canvas drew the native rocks in a median 3.8 ms and the expanded coarse rocks in 23.1 ms at its internal 640 × 400 resolution (21 warm renders per case, p95 5.0 ms and 25.5 ms). The WebGL draw times were within the browser timer’s tenths-of-a-millisecond granularity for this fixture. The submitted triangle counts are the informative comparison. These measurements omit the live terrain, vegetation, simulation, texture streaming and frame scheduling. They give an incremental geometry budget for nine visible instances rather than a game frame-rate forecast.

## Reproduce

Run the verifier from Taller with Node 22 or later. Pass a clean Cajas flight subtree and an unused output folder. It does not copy anything into the game or alter its manifest.

```sh
node experiments/rock-handoff/verify-cajas.mjs ../cajas-expedition \
  out/rock-import-check --revision ca75b3f
```

To repeat the renderer comparison, append `--playwright playwright` if Playwright and its Chromium are already installed. An absolute path to Playwright’s `index.mjs` also works. Use `--chrome "/path/to/chrome"` for an existing browser executable. The temporary loopback server serves the run’s candidates and the game’s manifest-listed flight files and DEM rendering module. It builds Cajas’s world once to obtain the existing split-rock material and then renders a fixed field-height fixture with that material and the GLB’s own material. The fixture also calls the Cajas software renderer.

Append `--collision` for the fixed-proxy sweep and guided-step replay. The `collision` report includes both transforms, exact local bounds, support counts and shared-top height statistics. This check runs through the pinned Cajas geometry and movement functions in Node without a browser.

For the shared-support candidate, run the same command with `--shared-support`. Pass the original checkout revision or a later one with matching pinned movement, contact and loader module bytes. The `sharedSupport` report records the exact module hashes, sampled contact comparisons, seven guided-step replays and four new GLB hashes. For the fixed-camera plate, open each shared tier in Surface view at azimuth 40° and elevation 17° with seed 4477’s defaults, or with seed 12913 at 24% rounding, 83% joint depth, 69% dampness and 79% exposure.

To replay the two seeded placements against Cajas and redraw the cross-sections, use Node 22 or later and Python with Matplotlib, NumPy and Pillow. Keep the output in Taller.

```sh
mkdir -p out/rock-terrain
node experiments/rock-handoff/verify-terrain-contact.mjs ../cajas-expedition 1872db8 \
  > out/rock-terrain/report.json
python3 experiments/rock-handoff/plot-terrain-contact.py \
  out/rock-terrain/report.json out/rock-terrain/terrain-contact.webp
```

Read `report.json` for the imported attribute checks, hashes, contact measurements and hardware details. `cajas-render-handoff.png` is the generated composite. The same files can be regenerated without applying a game patch. The original generated assets have no blanket reuse license. [Taller credits](../../CREDITS.md)
