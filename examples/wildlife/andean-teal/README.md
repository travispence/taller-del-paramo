# Andean teal

Standalone 3D asset for an adult Andean teal (*Anas andium*, cerceta andina). The GLB has articulated feet, a skinned neck, folding wings, and four materials. It is about 42 cm from tail to bill, with **+Y up**, **+X forward**, and **Y = 0** at the waterline.

Run `npm ci` and `npm start` at the repository root and open the [Andean teal viewer](http://127.0.0.1:8788/examples/wildlife/andean-teal/). Choose **Take off** to see the teal climb and leave the scene, or **Flight loop** to inspect the wingbeat from any angle. To regenerate the model, run `python3 examples/wildlife/andean-teal/build-model.py` with NumPy installed.

## GLB animation clips

| Clip | Playback | Root motion |
| --- | --- | --- |
| `Swim` | 2.16 s loop. Alternating strokes, webbing folds on recovery, slight head turns and body bob. | Small cyclic changes. Apply travel separately. |
| `Takeoff` | 1.32 s one-shot. The bird dips, pushes off the water, extends the wings, and climbs. | +0.58 m forward and +0.28 m up on the `Bird` joint. |
| `Flight` | 1.04 s loop. Repeating flaps with extended neck and tucked feet. | Small cyclic changes. Keep takeoff’s terminal offset if chaining the clips and apply travel separately. |
| `Landing` | 1.25 s one-shot. The bird flares, extends its feet, then folds its wings and settles into the first swimming pose. | Apply the approach, deceleration and waterline in the game. |

An animated wing morph target opens each set of folded feathers. Importers need both skinning and morph animation. The preview adds the water surface, wake and onward flight path.

## Landing on water

Choose **Land on water** in the viewer. Scrubbing pauses the clip, including the first 0.85 seconds of swimming after the wings fold. The original GLB contributes limb motion. The viewer moves the rig forward and down along a quadratic approach, then checks each transformed foot mesh against the water plane. It brackets the first crossing in 32 intervals and bisects that interval nine times. An expanding ring stays at each contact point while the bird glides ahead. The water tint uses the posed height of each visible surface.

![Six frames from approach through swimming](landing-study.webp)

For this model and approach, the two feet cross at about 0.44 seconds, roughly 0.085 m apart. These are properties of the animated mesh. Field landing speeds, ripple travel and underwater visibility were not measured. A useful exercise is to pause at the first ring and follow its center as you advance the clip. Clear water and the fixed camera keep the legs visible beneath the surface.

Run `node examples/wildlife/andean-teal/check-landing.mjs` from the repository root to check the contacts against the shipped GLB. With the studio running and Playwright available, `node examples/wildlife/andean-teal/capture-landing.mjs` renders the six frames to `out/teal-landing.webp`. Set `PLAYWRIGHT_MODULE` to a local Playwright installation when needed. The published asset and its four clips retain their existing geometry, timings and axes.

Use `--game-detail` for the close-range mesh, `--flock-detail` for larger flocks, or `--canvas-detail` for the software renderer.

## Shoreline group study

Open **Shoreline group study** from the viewer or go to [the replay](group.html). Press **Play replay** or scrub to a frame. **Show paths** draws each duck’s recent track, the shallow edge and the closest pair. The seed selector restarts the sequence. Links with `?seed=2611` or `?seed=7319` open the corresponding run.

The same adult GLB and its `Swim` clip provide the three articulated bodies. Each bird has a different starting position, cruise speed and stroke phase. Pair steering uses projected distances over 0.65 seconds. The shore response steers away from a shallow boundary set 0.24 m into the water in the positive Z direction. Fixed 60 Hz steps provide the trajectories. Rendering interpolates between steps and seeks the original clip directly. The wake is drawn from each bird’s pose.

The Cajas and Mazán survey records teal in lakes and streams. Roger Ahlman’s photograph records two birds together on the water in Azuay. The bank, swim speeds, turns and clearances belong to this simulation. The group size was chosen to show how three tracks develop. [Astudillo, Tinoco and Siddons, 2015, Table 1](https://neotropicalbirdingandconservation.org/wp-content/uploads/2025/07/37-cotinga-01-the-avifauna-of-cajas-national-park-and-mazan-reserve-southern-ecuador-with-notes-on-new-records.pdf#page=3) · [Ahlman, Macaulay Library ML204996891](https://macaulaylibrary.org/asset/204996891)

| Seed | Closest pair | Shoreline | Shallow edge | Closest pair, steering off | Shoreline, steering off | Shallow edge, steering off |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 2611 | 0.493 m | 0.574 m | 0.340 m | 0.120 m | 0.477 m | 0.237 m |
| 7319 | 0.490 m | 0.575 m | 0.340 m | 0.108 m | 0.435 m | 0.206 m |

Distances run from the rig origins to each other or to the nearest point on the modeled boundary. Each minimum spans all 12 seconds and may occur at a different time. The steering-off control preserves the seed, initial states and cruise inputs.

![Four frames from the seeded group replay](group-sequence.webp)

Run `node examples/wildlife/andean-teal/check-group.mjs` to repeat the two-seed check and compare seeking, interpolated clearances and the steering-off controls.

## References and audio credit

- Field photographs informed the swimming posture and proportions. A Cajas photo by Frank Dietze, helped establish the dark head, spotted breast, and buff-edged folded wing feathers. The plumage was authored as vertex colours. [Reference observation](https://www.inaturalist.org/observations/257496582)
- The water push and leg recovery are artist approximations informed by mallard takeoff and webbed-foot studies. [Aquatic takeoff](https://pubmed.ncbi.nlm.nih.gov/32587070/) · [Webbed-foot hydrodynamics](https://www.nature.com/articles/s41598-023-42784-w)
- Ian Davies recorded the call at Cajas National Park, Azuay, Ecuador on December 30, 2010. Listen to the original on xeno-canto. [XC76269 recording](https://xeno-canto.org/76269) · [Audio license](https://creativecommons.org/licenses/by-nc-nd/2.5/)
