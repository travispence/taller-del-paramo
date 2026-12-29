# At the waterline · Illincocha

Open [Beneath the watermilfoil](/experiments/flight/?watch=illincocha&site=shallows), return to shore, walk straight ahead until the lake stops you and press **P**. Aim down at the patch in front of you. Try 6×, 12× and 24×. Turn a little right to find the white buttercups. Photographs taken by the player use the field camera. The separate underwater study follows the amphipod in an illustration. It does not render this patch.

[Latest waterline comparison](#later-field-tests-on-the-water-surface)

## Evidence for the models

* [Flora del páramo del Cajas, pp. 249–250](https://dspace.uazuay.edu.ec/bitstream/datos/8786/1/uazuay_LibroFloradelParamodelCajas.pdf#page=125). The paired photographs of *Myriophyllum quitense* show wine-coloured stems bending at the surface, finely divided submerged foliage and dense lemon-green tips with reddish margins. Leaves emerge in groups of four or five, up to 15 mm long. Above water they have teeth along a single blade. Below it they divide into fine segments. The [Washington aquatic plant guide](https://fortress.wa.gov/ecy/gisresources/lakes/AquaticPlantGuide/descriptions/myrqui.html) and [Flora de Colombia illustration, fig. 28](https://www.biovirtual.unal.edu.co/floradecolombia/en/description/183/) help interpret the transition. I followed the shorter dimensions and leaf counts in the local account. The journal represents a vegetative shoot, so the uppermost pale whorl is young foliage.
* [The same Cajas guide, pp. 260–261](https://dspace.uazuay.edu.ec/bitstream/datos/8786/1/uazuay_LibroFloradelParamodelCajas.pdf#page=131). The photograph of *Ranunculus limoselloides* pairs a white flower with a green fruiting head. The adjacent spread gives context for the web of creeping shoots and slender petioles. Elliptical to ovate blades measure 10–15 by 5–8 mm, petioles reach 15 cm and the flowers measure up to 7 mm across. Five white petals surround numerous yellow pistils. Both plants occur at Illincocha.
* Dimensions refer to the generator at unit scale. The game retains its existing 0.78–1.27 patch scale, roots and headings. This varies the apparent size of every organ. The specific groupings, counts of pistils and developing achenes, blade pigment, surface relief and simulated stages are interpretations. No reference photographs are included in either model.

## Illustrated trials

Each workshop plate shows a whole patch and a marked organ, using the same level of detail as the field lens. Paired panels in 01 compare the control with the first trial. In 02 they compare two seeds with a shared camera, so the right-hand subject can be off centre. The game panels have different backgrounds because the field uses the live lake. Compare like with like.

| Pass | Watermilfoil | Buttercup |
|---|---|---|
| Control · field | [24×](before-milfoil-24x.webp). Flat red forks, leaf axes physically detached from tilted stalks, no distinction between water and air. | [24×](before-buttercup-24x.webp). Detached angular leaves and a pyramidal disk. Flowers are about 24 mm across, over three times the size described by the park flora. |
| 01 · scale and attachment | [Seed 155](01-myriophyllum-quitense.webp) and 24×. Put the feather leaves under the surface. The opaque water hides them, leaving a grid of sparse isolated stems. | [Seed 155](01-ranunculus-limoselloides.webp) and 24×. Float many small leaves on three runners. Straight, mostly submerged petioles disappear under their tips. |
| 02 · angled view | Seeds 155 and 526. Move the highest divided leaves up to the waterline and bend the shoots. Smooth upper leaves still look like broad paddles. | Seeds 155 and 526. Spread the runners and bend the petioles. Flowers are small enough for a separate target. The yellow centre still looks plasticky. |
| 03 · lens | Simple serrations. The leaf edge now reads clearly, but each tooth is equally pronounced. | Individual pistils. The square corners of the yellow parts are distracting. Sepals intrude above the near petals. |
| 04 · overcast | Seed 13 and field. Gather shoots at submerged stem junctions and soften the leaf teeth. The bases now read together, but each group still looks isolated. | Seed 13 and field. Round the pistils, curl fan-shaped petals over the calyx and add the fruiting stalk. The petioles at the surface still stop short of the flowering stems. |
| 05 · actual shutter | Milfoil. Raise the dividing leaf axis just enough to see both its margins. More variation in shoot height and bearing is needed. | Buttercup. Bring living nodes to the surface and add paired leaves to each flowering node. Recut the floating blades with a narrow central vein and a darker edge. |
| 06 · spreading stems | Seed 87 and 24×. Taper into buds, broaden nodes and trail side shoots along the surface. The feather leaves are stiff. The largest spread runs off the bottom of this photograph. | Seed 87. The white corolla is now recognisable edge to edge. Long petioles still show hard elbows in close view. |
| 07 · texture and posture | Tip, seed 155. Bend each lateral segment towards the direction of growth. Tiny isolated tips break the surface at the end of some branches. | Fruit, seed 155. Change to continuous curved petioles, finish their blades at the same fidelity as the longer leaves, inspect the nascent achenes. |
| 08 · pairing | Same view as the control. Compact the spread, sink the trailing ends and add unequal shade on each margin. At 12× most of the old foliage is outside the new frame. | Same camera. Round the fruit, add the short styles and a basal sheath. The new flower fits in the space of the old stalk. |
| 09 · comparison angle | [Same whorl framing](09-myriophyllum-quitense.webp). From above and behind, both revisions show an aerial tip at 18×. The seed and geometry are unchanged from 08. | [Same corolla framing](09-ranunculus-limoselloides.webp). Aligning both panels to the same view shows the scale correction particularly well. The new flower is much less obvious at walking distance. |
| 10 · surface connection | After a field review, let three partial stems cross the surface between groups of whorls. Their wet edges catch a narrow highlight. Compare 08 at 12× with [10 at 12×](10-milfoil-12x.webp). | The stalk ends in the upper third of 08 looked severed. Keep the end nodes at the surface and let only the tips trail below the shader, seen in [10](10-buttercup-24x.webp). |

## At the lake through pass 10

[Stepped camera records](camera.json) contain the position and direction for every shot, triangle and draw counts, RAF intervals and shutter identifications. At each power the measured camera positions and viewing directions agree within 1e-10. The test timer runs the simulation at 20 steps per second, with each step drawn on a real browser callback. For each lens position, the script allowed six steps for the change in zoom before recording 44 real callback intervals. Median interval was 16.7 ms in both runs at all tested powers. The 95th percentiles ranged from 16.7 to 16.8 ms. This measures cadence on this Mac at the display limit. It cannot measure remaining GPU capacity. The counts below compare the control with pass 10 and include the rest of the changing game. The timestamps include display and browser scheduling, and the first shader upload is outside this sample.

For the previous surface treatment, the pass 08 sequence is also available. Start with the waterline, compare milfoil at 6×, 12×, 24× and shutter, then buttercup at 6×, 12×, 24× and shutter.

| Position | Control | Revision | Whole frame, triangles and draws |
|---|---|---|---|
| Waterline | [Walk](before-walk.webp) | [Walk](10-walk.webp) | 1,269,410 / 224 → 1,291,302 / 218 |
| Milfoil | [6×](before-milfoil-6x.webp) | [6×](10-milfoil-6x.webp) | 367,079 / 33 → 388,392 / 35 |
| | [12×](before-milfoil-12x.webp) | [12×](10-milfoil-12x.webp) | 313,175 / 30 → 336,719 / 32 |
| | [24×](before-milfoil-24x.webp) | [24×](10-milfoil-24x.webp) | 259,146 / 29 → 281,301 / 31 |
| | [Shutter](before-milfoil-photo.webp) | [Shutter](10-milfoil-photo.webp) | Both notebooks identify *Myriophyllum quitense* at three stars. |
| Buttercup | [6×](before-buttercup-6x.webp) | [6×](10-buttercup-6x.webp) | 403,433 / 37 → 434,318 / 39 |
| | [12×](before-buttercup-12x.webp) | [12×](10-buttercup-12x.webp) | 404,371 / 37 → 433,567 / 39 |
| | [24×](before-buttercup-24x.webp) | [24×](10-buttercup-24x.webp) | 404,860 / 37 → 433,350 / 39 |
| | [Shutter](before-buttercup-photo.webp) | [Shutter](10-buttercup-photo.webp) | Both notebooks identify *Ranunculus limoselloides* at three stars. |

At 6× the buttercup is still difficult to find. Follow the white points, which stand clear of the lake at 12×. At 24× the flower and fruit separate and the leaf ribs are visible. The watermilfoil gives the better long-range signal. At 24× its arched stems support both groups of foliage. A few isolated tips still peek through at the edges.

## Repeating the check

Start the naturalist server. From this directory run the following with Chrome and Playwright installed. The contact tool calls the workshop, while lake.mjs drives the real game in a disposable browser profile. The profile uses quality high, reduced motion, seed 82943, a 1,280 × 800 viewport and the same date for every capture. It leaves the amphipod view, walks 36 simulation steps of 50 ms each and points the ordinary camera at fixed positions on the two original patches. Its only test hook exposes the scene and camera controls to that isolated browser. The game shutter saves each 24× photograph to the temporary journal. An exported WebP copy preserves the crop.

```sh
node ../tools/contact.mjs study output myriophyllum-quitense,ranunculus-limoselloides compare 580x395 '{"seed":155,"angle":[2.76,1.043],"zoom":18}'
node lake.mjs before output 36 6,12,24 timing
node lake.mjs candidate output 36 6,12,24 timing
node cost.mjs before
node cost.mjs live
```

## Rendering budget through pass 10

The [cost tool](cost.mjs) constructs 52 patches per tier after 12 warmups in a fresh Node process. It alternates seeds 87 and 13 on the eleven field subjects. Batches use seed 25. Each patch is one indexed geometry and one material. Counts include surfaces that are normally below the lake. Buffer sizes include positions, normals, colour, UV and indices. They exclude JavaScript objects and driver overhead.

| Species and sampling | Control triangles | Revised triangles | KiB per geometry | CPU median, control to revised (ms) | Revised p95 (ms) |
|---|---:|---:|---:|---:|---:|
| Milfoil · distant or Canvas | 266 | 294 | 20 | 0.221 to 0.237 | 0.517 |
| Milfoil · shore | 2,490 | 2,636 | 139 | 1.107 to 1.160 | 1.799 |
| Milfoil · lens | 2,490 | 33,286 | 1,640 | reused to 11.475 | 13.434 |
| Buttercup · distant or Canvas | 732 | 684 | 32 | 0.238 to 0.310 | 0.362 |
| Buttercup · shore | 1,512 | 2,826 | 118 | 0.416 to 0.990 | 2.151 |
| Buttercup · lens | 1,512 | 40,116 | 1,229 | reused to 11.648 | 15.483 |

Only one bed under the lens receives the finer geometry. At most four shared shapes are cached, about 5.6 MiB of extra buffers. The first visit to a new seed can take a frame to generate, plus first upload. Host contention matters. A separate busy run reached 75 ms at the 95th percentile for milfoil and 38 ms for buttercup. At pass 10 no additional draw was required. The photograph retains the walking tier's bounding sphere. Releasing the lens restores the existing walking geometry. Disabling vegetation, choosing a simple quality level or using the Canvas fallback suppresses promotion.

The game tests compare the positions of marked whorls, fronds, leaves, flowers and fruit across tiers on seeds 13, 25, 87, 155 and 526. They check finite vertices, nonzero surface area, normal lengths, maximum spread against the lake footprint, the camera switch, object identity, cache reuse and disposal. The model is a small section at the waterline. The submerged ends continue into the opaque shared lake layer. They do not attempt to model a root reaching the floor of a lake with unknown local depth. In the workshop those cut ends are visible. Pass 10 had no detailed contact reflection, refraction or meniscus around each stalk. The contact lines use darker pigment in the tissue itself. Outlying tips can appear interrupted where they dip below the surface. The geometry is stationary.

## Later field tests on the water surface

The 24× journal crops from pass 10 still showed flat brown-green water between the runners. There was no evidence of depth at the foot of a shoot. W0 repeats that state under the current daylight camera. W10 shows the same plants with contact shading, a few millimetres of visible submerged tissue and reflections.

![W0 · milfoil and buttercup before adding the surface](shore-start.webp)

![W10 · milfoil at 24×, including the reflection of the inclined red shoots](shore-milfoil.webp)

![W10 · buttercup at 24×, with broken light around the pads](shore-buttercup.webp)

![W1 to W4 · cut shadow, excessive clarity, rigid stems and unwanted white halos](shore-trial.webp)

- **W1–2** The first shade strips ended abruptly. Following the actual stems below the surface removed those cuts, but revealed a fork like a black letter V. I used [Snell’s law](https://openstax.org/books/physics/pages/16-2-refraction) to offset the submerged geometry towards the eye and faded it by 5 mm. That depth is an artistic choice.
- **W3–5** Turning the view now moves the reflection. Undisturbed upright stalks looked too straight. The first distortion introduced regular dashes and bright rings. I reduced both and tied the narrow light edge to the existing sun and wave clock.
- **W6–7** Long slashes of reflected sky looked like falling rain. Two crossing trains of finer crests taken from the lake’s wave map break up those marks.
- **W8–10** At 36× in golden light, the reflected milfoil leaves looked like diamonds. The reflection now samples three sections of each real upper blade. The buttercup uses its lighter shore model. The plant itself stays still.

![W6 and W7 · looking across the buttercup runners at 24×](shore-glint.webp)

![W9 and W8 · the two warm-light checks at 36×](shore-warm.webp)

![W10 · daylight journal crops at 6×, then 12×](shore-scale.webp)

![W10 · the same beds in mist at 24×](shore-mist.webp)

![Alternate beds under normal motion · the reflection changes over 0.9 seconds](shore-waves.webp)

The simulation clock stayed fixed under reduced motion. With motion enabled, the waves and reflections changed around a fixed plant. The two rows follow the alternate seed from two survey tripods. Even on the higher tripod three reed blades cross the milfoil, while the buttercup is clear. At an [earlier obstructed angle](shore-reeds.webp), a screen of foreground reeds hid much of the milfoil and the journal still awarded three stars. The score alone cannot establish a clear view.

W0 in daylight and W10 in daylight and mist matched camera positions, directions, plant IDs and stars at all six shared shutters. Milfoil earned two stars at 6× and three at 12× and 24×. Buttercup earned three at all three powers. Both also saved at 36×. At 6× the small white flowers remain hard to find. The projected reflections are local approximations, especially at grazing angles. The lake is still opaque outside these silhouettes.

The nearby plant meshes, anchors and photo bounds are unchanged. The selected bed adds one transparent draw, with depth writes and picking disabled. At 24× that adds 7,740 triangles for milfoil or 3,902 for buttercup. The four cached contact meshes cost about 0.92 MiB together. The walking pass adds no draw. Across 64 more seeds per species the combined plant and surface peaked at 41,062 and 44,022 triangles respectively. The Canvas fallback and simple quality retain the previous models.

The [shutter records](waterline.json) include view directions, clock readings and recorded scores. For W10, use the current server with the following calls from this directory. The last call moves the camera for the second seed and records three observations 0.45 seconds apart. The regular game path remains the walk described above.

```sh
node lake.mjs daylight output 36 6,12,24,36 shutters
node lake.mjs overcast output 36 6,12,24 shutters mist
node lake.mjs alternate output 36 24 waves daylight
```
