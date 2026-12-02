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

Read `report.json` for the imported attribute checks, hashes, contact measurements and hardware details. `cajas-render-handoff.png` is the generated composite. The same files can be regenerated without applying a game patch. The original generated assets have no blanket reuse license. [Taller credits](../../CREDITS.md)
