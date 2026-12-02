# Taitachugo inlet reconstruction

Open [the study](./index.html) through the Taller server or any static server. The field photo, registered model and seeded model use the same 960 × 540 image frame. The generated frame is drawn by Canvas 2D from the scene model, independently of the photo and its vector trace.

## Field inputs and interpretation

[Travis Pence’s field photograph](../../examples/photo-scenes/taitachugo-inlet/reference.webp) shows a reedy inlet of Laguna Taitachugo–Mamamag. [Earlier traced study](../../examples/photo-scenes/taitachugo-inlet/master.svg) · [Photo and comparison notes](../field-notebook/?case=taitachugo-inlet) · [Project credits](../../CREDITS.md)

The fitted seed is **483**. Pixel coordinates in the bundled frame, measured visually from the upper-left, were used to register the following relationships.

| Landmark | Photo position | Relationship retained in the model |
| --- | --- | --- |
| Left bank point | 500, 147 | A shoulder enters the water below the descending slope. |
| Far opening | 747, 128 | A band of water runs behind the right point toward the distant ridge. |
| Right bank point | 692, 152 | The nearer bank overlaps the opening in the image. |
| Exposed rock | 673, 163 | The intervening rock sits in open water off the right point. |
| Reed fringe | 586, 380 | Broken clumps rise above the near shallow shelf. |
| Backdrop summit | 810, 23 | The highest visible summit crowns the right side of the opening. |

The registration uses a small set of bank, foreground and ridge profile handles, chosen by eye. Projection and back-projection use an authored single camera with a horizontal water plane, image-space horizon of 101 px and focal length of 690 px. The resulting lake dimensions, relative depth, hill cross-sections and camera calibration are synthetic. The photo contributes no bathymetry, DEM, map coordinates, flow measurements or species identification. The separate terrain credit elsewhere in the repository does not apply here.

## Scene rules

- Bank profiles are monotone cubic interpolants in synthetic world coordinates. Seeded mode shifts the throat, terrain profiles, shoreline and rock while enforcing an open water gap. Seed **4477** narrows the throat and shifts the right bank point inward. Seed **73642** retains a broad opening and moves the rock nearer the camera.
- The water plane spans signed side-bank and near-shore slopes. Raising it floods more of the same terrain. Individual plant roots stay fixed when the level changes. Depth limits and seeded avoidance provide irregular patches of reeds, wet-margin sedges and dry tussocks. Shoreline overlays show the habitat bands for the current level.
- The foreground is a shallow shelf with broken reeds and a modeled bank. Blades originate from projected root positions. Visible water truncates flooded stems and breaks their reflections into streaks. The protruding rock uses the laboratory’s [shared welded rock geometry](../rock-surface/rock.mjs), scaled and cut by the current water plane.
- Flow arrows follow a hypothesis of movement toward the far opening. They are sample paths biased by bank width with clearance around the rock. The model does not infer direction from ripples or compute velocities, discharge or erosion. The arrow size varies with width to call attention to constrictions.

Try the baseline against the photo with Landmarks enabled. Then lower Water level to −0.28 and compare the band and the same plant clumps. Finally enable Flow hypothesis and compare 483 and 4477 at level 0. Switch to Field photo to check which relationships were visible and which were authored.

## Presets and review

[Version 1 example preset](./preset-v1.json) stores mode, seed, synthetic water level and visible layers. The download contains the displayed state. Re-import it to reproduce the frame on the same renderer and revision. PNG export saves the generated frame with its enabled teaching layers. Potential differences between Canvas implementations include antialiasing, font rendering and gradient texture.

Run `node lab/inlet/check.mjs` for registration, deterministic plant placement, monotonic inundation, open water around the rock and flow clearance across six seed-and-mode combinations and three levels. The **5.1 px** maximum registration residual describes a handful of visually registered landmarks at the bundled frame size. It is a regression check for the chosen fit.

Review frames are local in `output/inlet-review/`.

| Pass | Frames and reviewed changes |
| --- | --- |
| Composition | `v1-fitted.png`, `v1-seed-73642.png`. The opening, bank points, summit, and rock became legible. The near left contour clipped into the water and the foreground had no community. |
| Water and community | `v2-fitted.png`, `v2-teaching.png`, `v2-low-water.png`. Relaxed the foreground clipping bounds, added root-based plant communities and levels, cut the shared rock mesh at the water plane and drew the habitat and flow hypotheses. A fill seam remained in the right point. |
| Shore transition | `final-fitted.png`, `final-seed-4477.png`, `final-low-water.png`, `final-teaching.png`, `final-phone.png`. Removed the fill seam, added low banks and sediment ribbons, broke up reed clumps, kept the fitted landmarks, and checked the mode controls on a phone. |

The background ridges still read as layered silhouettes. The waterside shrubs and reeds use illustrative plant forms and no species assignment. Calibrating the camera or interpreting the slopes would require another viewpoint and field measurements.

## Reed transect

Compare the photograph and model in the same image-space band. The fitted and seeded scenes can switch between clustered proposals and an independent control while keeping the selected shoreline and camera. [Open the fitted transect](./?view=transect) · [Sampling method, replay and rendered evidence](transect-study.md)
