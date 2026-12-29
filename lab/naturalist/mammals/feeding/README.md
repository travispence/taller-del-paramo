# A bite, a scrape and a scent

The most revealing comparison is row three of the paca sequence. The paca gets its nose down to the fruit in [the earlier visit](29-paca-bite.webp). In [the revision](37-paca-bite.webp), the same small fruit comes up with the lips, turns to show a patch of flesh and falls back into the litter.

![A paca approaching, lifting and turning a fruit at dusk through the 24× field camera](37-paca-bite.webp)

## Follow a visit

These are frames from the game. Read left to right, top to bottom. The numbers give seconds from arrival and lens magnification. The tight sequences pan down with the arrow key to follow the mouth. The full visits deliberately leave the lens where it started, so the limits of a tight crop are visible. The [capture script](../visit.mjs) uses the ordinary landmark, hour, approach, field camera and plants at each site. Its only source instrumentation exposes the camera, world and renderer for measurement. It sets a repeatable browser clock, frame steps and random sequence, then samples the canvas without the camera interface.

| Animal | Earlier 24× | Revised 24× | Full visit through 24×, 6×, 12× and 6× | What to watch |
|---|---|---|---|---|
| Mountain paca | [29](29-paca-bite.webp) | [37](37-paca-bite.webp) | [Dusk at the log](37-paca-full.webp) | The small calyx turns with the fruit. Follow the second pick-up from the opposite side of the log. |
| Dwarf red brocket | [29](29-log-bite.webp) | [37](37-log-bite.webp) | [Dawn at the log](37-log-full.webp) | A young leaf flexes at the lips from about 1.87 to 2.67 seconds. The stem stays rooted as the head lifts. |
| Mountain coati | [29](29-coati-bite.webp) | [39](39-coati-bite.webp) | [Midday in the scrub](37-coati-full.webp) | The nearer foreleg reaches, folds the ochre leaf and draws back. The haunches stay in place. The nose tests the patch twice. Trial 39 refines the sideways drag after the walk study in 37. |
| Culpeo | [37](37-pasture-bite.webp) | [38](38-pasture-bite.webp) | [Pasture edge](38-pasture-full.webp) | The fox checks the air, sweeps down, half raises its head with an ear turning back, then takes one last close sniff. |

For the coati, the later plate samples the reach more often. Compare times printed on each frame. In the other pairs the sample times match. The detailed series uses 20 Hz game steps and a 1024 × 640 viewport. The walk covers 24.12 seconds at 10 Hz and 768 × 480. High graphics and vegetation detail are enabled, with browser seed 82943. This game clock helps compare poses. It does not measure the achievable frame rate. The world was under concurrent development. Compare the animals and their local patches, especially where the outer grass differs.

## Decisions from the close views

![The four muzzles at the scale of a leaf, on the workshop's sloping test plane](39-grip.webp)

This second plate uses a sloping workshop plane and a camera following the muzzle. Read down for culpeo, coati, paca and brocket. The fruit in row three turns outward after the bite. In the bottom row the mouth pulls a terminal leaf. The exposed ground around the animals makes the geometry easier to inspect. At this scale some of the dry leaves look angular and a stalk can briefly go through the lip. The narrow blade at the front of the paca's cheek also crosses the line of sight. Compare the [resting lip and nose in three views](37-face.webp).

| Trial | Observation and change |
|---|---|
| 29–30 | Captured full visits before revising contact. Separate shaders were compiling for closely related coats. Shared the programs and kept the traits in uniforms. |
| 31 | The lifting fruit worked on a 12.7% test slope and missed on the log's real grade. Measured the distance from the posed bite, including jaw motion, to the two nearest fruit centres. |
| 32 | Moved the resting fruit 9 mm inward within the existing litter. The brocket reached a different part of the shoot on the real slope and missed the first flexible tip. |
| 33 | Gave the rooted sprig a short outer fork, so the lip could find a terminal leaf on both grades. Made the bitten rind yield to a scallop of flesh. An early release was visible on the rising part of the chew. |
| 34 | Solved the coati’s wrist above the planted path. Its claw reached forward but missed the flexible leaves by several centimetres. |
| 35 | Folded two curled leaves across the measured path of the front feet. Waited for the paca to finish raising its bite before letting go. Verified at several frame steps. |
| 36 | Redistributed existing rings to make a fixed upper lip, a recessed crease and a moving lower lip. The first recess made a heavy black line at rest. The litter needed a rounder fold too. |
| 37 | Reduced the depth and shadow of the lip crease. The fruit now turns the gnawed side away from the mouth. Checked the opposite side after the animal walks across the patch. |
| 38 | Eased the culpeo's first dive. At 1.42 seconds its nose was already within 55 mm of the ground. It now passes through 238 mm, reaches the litter, briefly turns and drops again. The nasal wings spread a little with each sniff. |
| 39 | Limited the leaf drag to the coati's actual stroke and reversed it for the other forepaw. At 2.42 seconds on the pasture terrain the middle claw came within 1.8 mm of a flexible leaf vertex. |

The paca takes a fruit only within 16 mm of its grip point. On the 10 Hz visit it held one from 1.52 to 3.02 seconds and another from 12.42 to 13.62. The two objects retain their changed rinds and land at the sampled ground height. A new encounter clears any suspended bite. The brocket’s mouth searches within 21 mm of a tip. Its pull slips free after 37 mm or on leaving the feeding pose. In the 20 Hz log capture the nearest flexible vertex stayed within 3 mm of the lip for 17 consecutive samples. The tests also check that three feet stay planted through a coati scrape and that the fourth returns to its original point. These distances describe the model's contacts. A small overlap at the mouth is intentional. There is no tooth collision solver, swallowing animation, detached leaf or permanent hole in the terrain.

The two existing patches remain local scenery. No named plant, placement anchor, route, encounter time, alarm, discovery or identification logic changed in this pass. The log now uses four draws and 8,392 triangles, including two separately movable fruit meshes. Dry litter uses two draws and 2,496 triangles. The animals retain the previous triangle budgets. At 24× a fixed camera will crop a lowered head, especially on the fox and brocket. Pan down before the dip, or use 12× for the entire head movement.

## What informed the action

* [Pessano-Serrat and colleagues, 2024, Table 1](https://rua.ua.es/dspace/bitstream/10045/147340/1/Pessano-Serrat_etal_2024_FoodWebs.pdf#page=3) supports fruit as part of a mountain paca's varied diet. [Kraus, Gihr and Pilleri, 1970](https://doi.org/10.5962/bhl.part.75902) describe gripping, carrying and turning food in captive **lowland** pacas. The small generic fruit, colour, handling sequence, timing and exposed flesh are interpretations. A close field sequence of a wild mountain paca feeding would be the best next reference.
* [The mountain coati account](https://animaldiversity.org/accounts/Nasuella_olivacea/) describes sniffing and digging for small prey. [The Chía trail camera](https://www.youtube.com/watch?v=DIvO4__BuhQ&t=15s) shows the low forebody, relatively still hindquarters and small muzzle sweep. The paws are partly hidden. The reach and alternating side are animation choices.
* [The park mammal guide](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_MAMIFEROS_2012_FINAL-edited.pdf?ver=2018-11-07-074817-740#page=13) and [the earlier field notes](../README.md) inform the brocket and culpeo. The release of a leaf and the brief pause in the fox's sweep are model decisions. The evidence does not establish a chewing or sniffing rate at this site.

## First look through the lens

The [isolated bench](../acquire.mjs) builds the four game models in order, keeps them resident and draws one at a time. First sight uses 1×, followed by 6×, 24×, 1× and 24×. Each view begins with one measured draw, then six more draws for the median. A one-pixel readback includes graphics queue time. The viewport is 960 × 600 in headless Chrome using Metal. The same light, view, specimen seed, browser flags and order apply throughout. Chrome's shader disk cache was disabled. Driver caches and machine load remained uncontrolled.

| Subject | First 1×, ms, [29](29-acquire.json) → [37](37-acquire.json) | First 6×, ms, 29 → 37 | Median 24×, ms, trial 37 | Cumulative programs, 29 → 37 |
|---|---:|---:|---:|---:|
| Culpeo | 109.2 → 93.7 | 6.2 → 7.0 | 5.9 | 6 → 4 |
| Coati | 18.9 → 3.1 | 2.5 → 1.8 | 4.9 | 7 → 4 |
| Paca | 43.0 → 7.3 | 2.1 → 1.5 | 4.8 | 9 → 4 |
| Brocket | 59.2 → 16.7 | 2.8 → 2.2 | 4.3 | 12 → 5 |

Shared shaders helped when a second species appeared. The first animal can still stall while the driver compiles a new program. On the [first run after changing the shader](30-acquire.json), the fox took 732.4 ms at 1× and another 105.8 ms at 6×. A [fresh browser retry](31-acquire.json) measured 85.3 and 4.6 ms. These results cannot distinguish compiler caches from other system effects or predict phone performance. Leave the coat budget alone until a lower-powered device can be checked.

## Repeat

From the mammals directory with the local [workshop server](../../serve.mjs) running on port 8796, choose an output directory that exists. Each field run writes a WebP and frame measurements. The workshop camera uses the real encounter driver and a synthetic grade of 12.7% and −7.1% on the world axes.

```sh
node visit.mjs review paca . bite
node visit.mjs review log . full
node visit.mjs review coati . bite
node visit.mjs review pasture . full
node capture.mjs review contact grip face
node acquire.mjs review .
```

Run `node --test experiments/flight/tests/naturalist-mammals-contact.test.mjs` from the Cajas root for the repeatable terrain, bite, release and re-entry checks.
