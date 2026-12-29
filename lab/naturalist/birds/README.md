# Birds of Cajas · field rig study

The [original silhouettes](proofs/before-flagship.webp) come from Cajas `1978a4e`. Both rows of sword-bills use the same bill reach and the same body pivots. We carried these measurements through the study because they also determine where the flower opens and where the berry hangs.

[After the dive · passes 90–96](water/wakes.md) · [Where the chisel lands · passes 78–89](bark/README.md) · [At the waterline · passes 65–77](water/README.md) · [Blind lineup · passes 60–64](lookalikes/README.md) · [At a shrub perch · passes 50–59](scrub/README.md) · [The Miconia grip · passes 45–49](grip/README.md) · [Field marks in motion · passes 38–44](flight.md) · [Field contact at 24×](feeding.md) · [Passes 20–35 · Condor, jay and guan](custom.md) · [Review all 145 species and 177 plumages](species.md) · [Studio triangle and draw counts](budget.tsv) · [Independent review](../peer-review.md)

![Three views of the revised mountain-toucan and male and female sword-bills](proofs/final-flagship.webp)

## Matched studies

| Study | Cajas 1978a4e | Working version | What to look for |
| --- | --- | --- | --- |
| Overall shape | [Original](proofs/before-flagship.webp) | [Current](proofs/final-flagship.webp) | Three directions, warm sun and softer sky lighting |
| Field distance | [Original](proofs/before-scale.webp) | [Current](proofs/final-scale.webp) | 1×, 6×, 12× and 24× from 15 guide lengths, using a 56° base vertical field of view |
| Individual variation | [Original](proofs/before-variation.webp) | [Current](proofs/final-variation.webp) | Seeds 29, 125 and 314. Small changes in breast fullness, warmth, wing tilt and stance |
| Face | [Original](proofs/before-face.webp) | [Current](proofs/final-face.webp) | Eye rim, gape, bill base and tract direction |
| Turned neck | [Original](proofs/before-backlit.webp) | [Current](proofs/final-backlit.webp) | Joint stress, crown and shoulder. The historical filename says backlit. This plate uses the two ordinary studio lights. |
| Tucked wing | [Original](proofs/before-wing.webp) | [Current](proofs/final-wing.webp) | Layer boundaries and speculum |
| Contact | [Original](proofs/before-grip.webp) | [Current](proofs/final-grip.webp) | Grip on an implied round branch versus flat ground |
| Ground birds | [Original](proofs/before-gait.webp) | [Current](proofs/final-gait.webp) | Four quarter-stride phases |
| Swimming birds | [Original](proofs/before-water.webp) | [Current](proofs/final-water.webp) | Side, turning, dipping and three-quarter poses |
| Flight | [Original](proofs/before-spread.webp) | [Current](proofs/final-spread.webp) | Above, from the side and below |
| Wingbeat | [Original](proofs/before-actions.webp) | [Current](proofs/final-actions.webp) | Four phase samples, including wing reversal |
| Feeding posture | [Original](proofs/before-hover.webp) | [Current](proofs/final-hover.webp) | Constant bill aim while the hands sweep forward |
| Folding | [Original](proofs/before-fold.webp) | [Current](proofs/final-fold.webp) | 34%, 61%, 78% and 82% folded. All rows exercise the grip at the last frame. |
| Ornaments | [Original](proofs/before-ornaments.webp) | [Current](proofs/final-ornaments.webp) | Leg tufts, train feathers and yellow crown |
| Early birds | [Original](proofs/before-island.webp) | [Current](proofs/final-island.webp) | Six of the eight original profiles |
| Mixed families | [Original](proofs/before-perch.webp) | [Current](proofs/final-perch.webp) | A broad side and front comparison |

## Observations and references

The early eight birds established inexpensive articulated wings and coherent behaviour. Later ETAPA families added a great deal of natural history in their colour functions and distinct part builders. Several of these details vanished beneath a plain oval when the wing folded, just when a walker could see the bird clearly. The best older techniques for this problem were the jay's blend from skull to mantle, the guan's sculpted feather groups and the independent anchors in the Puya visitor. The Polylepis workshop's most useful practice here was locking the view and keeping failed comparisons.

* [ETAPA's park guide](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_AVES_2012_FINAL-edited.pdf?ver=2018-11-07-074822-173) and the existing species notes in `docs/gameplay/birds/` anchor guide identities, colours and local context. [The Llaviucu study](https://doi.org/10.18272/reo.v10i1.2598) documents the mountain-toucan locally. No nest coordinates enter this work.
* In the [Glenn Bartley photograph](https://birdingblogs.com/2013/glennbartley/want-to-take-great-rainforest-photos-get-to-know-your-subjects/gray-breasted-mountain-toucan-andigena-hypoglauca) look especially at the dark transverse bill bar, blue-gray nape and chestnut-to-olive transition on the folded wing. [EcoMinga's account](https://ecomingafoundation.wordpress.com/2013/07/15/gray-breasted-mountain-toucan-andigena-hypoglauca/) provides another Ecuador reference.
* The [male and female reference photographs at Peru Aves](https://www.peruaves.org/trochilidae/sword-billed-hummingbird-ensifera-ensifera/) informed the raised bill and spotted female underparts. They are evidence for appearance in the species' range. The 100 mm model bill falls within the range in [the long-tube pollination study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6306261/). [X-ray work on hummingbird flight](https://pmc.ncbi.nlm.nih.gov/articles/PMC3311889/) motivated moving much of the supination to the hand. The simulated wrist angles and stroke cadence are illustrative.
* [Cornell's feather guide](https://academy.allaboutbirds.org/feathers-article/) informed vane direction and the rows covering the roots of the remiges. I inspected [threejs-procedural-animals](https://github.com/majidmanzarpour/threejs-procedural-animals) at the project's vendored revision for the asymmetric vane, grouped flight feathers and joint hierarchy. I also considered [Badger et al.'s articulated bird reconstruction](https://marcbadger.github.io/avian-mesh/). This project already has over a hundred calibrated rigs and species-specific contact points. We retained those with skin weights on moving seams, tapering luminous marks and indexed surfaces. These are original meshes and generated textures. No photographs, meshes, motion clips or trained models were incorporated.

## Iteration record

Each link opens a render of that step. The paired observer and flight sheets use the same historical camera for each corresponding cell. A plate showing a turned head tests the joint limits. It does not assert that every bird preens in that pose.

| Pass | What I changed and what I saw |
| --- | --- |
| [Baseline close](proofs/before-face.webp) · [early models](proofs/before-island.webp) | The skull, neck and chest form three distinct curves with deep seams. Under the toucan bill is a separate yellow bead. The cinclodes and finch show an exposed junction behind the cheek. |
| 01 · originals | A single axial mantle turns from the crop to the nape with the head pivot. This closed the gaps. It also exposed how the coarse female breast marks stretched and how much the forest thighs had depended on separate primitives. |
| 02 | A continuous blade with an inset cutting edge, patterned lower jaw and arched red hook removed the detached lower bead. A simultaneous reduction of leg height missed the fruit contact test. I restored the pivot and treated the hock separately. |
| 03 | A canted cornea with pupil, shaded iris and embedded lid stopped the eye from floating beyond the skull. The pale orbital skin still looked too bright against the mask. |
| 04 · other hummingbirds | Separate texture distances along throat and spine keep the tracts following the down. A shared mipmapped feather tile added dark subterminal marks to the female and a view-dependent flash to the male. I reduced that flash later. |
| 05 | Angled hocks, tapered tarsi and four padded, curved toes replaced the rods. The opposing pairs read particularly clearly on the woodpecker and toucan. The latter still stood too tall. |
| 06 | Independently swept primaries, secondaries and two rows of coverts eliminated yellow rump bleed through the olive fingers. The wing front formed too sharp a point. |
| 07 · three seeds | I moved the leading edge into the flank and varied the depth and warmth of the down with one shared morph. The first individual tail vanes looked like separated wires in profile, especially on the toucan. |
| 08 | Camber now follows the width across both adjacent vanes. The fan closed and the bird settled lower on its hocks. The bright crissum looked detached in profile. |
| 09 · flight | Moved the crissum roots forward into the belly and sharpened individual primary tips. A two-joint forearm keeps its outer edge on the moving wrist. The earlier hawk still has a visible opening. |
| 10 | Counter-pitching the hummingbird shoulders against the chest restores a fore-and-aft stroke. The wrist pitches independently and the toes disappear into the vent at hover. Compare the first flight study. |
| 11 | The new contour reached the 46 páramo and understory species. The calibrated spots, bars and streaks ride on the same skin. Tyrannulet wing bars dissolved into unrelated white patches. |
| 12 · faces | Anchoring the two pale bars to covert tips distinguished the rows. I broadened those tips again in the next plate. Buried the yellow fleck above the toucan's bill base and tapered the white hummingbird fleck into the cheek. |
| 13 · flight | The raptor hand retains the long slots, rolls the tips and now meets the skinned wrist. The hooked bill on the original caracara uses the same sculpt. The owl facial discs and facial rotation stay independent. |
| 14 · flight | I kept the duck, coot and snipe bill sections, coot toe lobes and existing five-station waterbird wrist. I brought the new neck, coverts, feet and eye to all nine water and stream profiles. The long hand now overhangs the tail of Baird’s Sandpiper. The older teal's pointed bill still broke the family resemblance. |
| 15 · walking · hover | Added a shoulder dip for dives and a lateral bend into the folded wing. The original ground caracara now has pale ventral streaks and a broad dark bib. I gave walkers a distinct support phase, but the forward foot tipped up like a ski. At part of the nectar stroke, one hummingbird wing disappeared edge on. |
| 16 · hover · teal | Sharing the duck bill profile gave the teal a blunt nail. Two relative morphs counter-rotate the pads as the tarsus swings. Travel follows the simulation's stride length. Expanded the hovering sweep across the throat and increased wrist rotation. |
| 17 · landing | The tail now comes closer to level in flight. The black stripe on the Variable Hawk still appears isolated at one angle where white feathers match the sky. Four steps across the folding threshold exposed a jump between spread and resting wings. |
| 18 · faces and backs | Drawing the closing hand behind its coverts over a short overlap makes the final two positions agree. Also deepened the shade on the hawk's white fan. The new and previous feather maps were each using memory. A shared half-float tile now carries all four signals with one allocation. |
| [19](proofs/final-ornaments.webp) · [older leg tufts](proofs/before-ornaments.webp) | Flared the white tibial down around the leg, broke the lower outline into tips and kept the puff visible on a hovering bird. The flared shape reads best from the front. The first overhead comparison clipped raised hummingbird hands. Both members of those pairs now use a wider camera. |

## Field checks during development

The [latest matched feeding sequences](feeding.md) show approach, contact and withdrawal with normal and reduced motion. The earlier views below record the work leading up to them.

I used the game's actual photo controls at 24× from the Llaviucu `fruit` and `nectar` watch sites. The [field harness](../tools/field.mjs) ran with a 1280 × 800 buffer, high vegetation, game hour 9.5, seed 82943 and a stepped 60 Hz simulation. I sampled extra frames after the first 24× capture. These are intermediate checks. The full landscape, lighting, vegetation and individual birds can all change during development. The studio comparisons above isolate the rig.

* At the berry bough [the toucan turns](proofs/13-fruit-24x.webp) and [looks toward the berries](proofs/13-fruit-motion6.webp) 84 simulation frames later. Watch the rear foot hook the perch below a tucked red thigh. Neither picture is the instant of plucking. A separate reach test guards that contact.
* The sword-bill [starts on a twig](proofs/14-nectar-24x.webp), [reaches the open tube](proofs/14-nectar-motion2.webp) and [holds its head back](proofs/14-nectar-motion5.webp) before [returning to the perch](proofs/14-nectar-motion11.webp). These are +0, +117, +150 and +216 simulation frames. From this angle the base of the bill remains clear of the anthers. At the stroke reversal, the open wing can appear much narrower than the folded one. These views cannot measure pollen transfer, insertion depth or real beat timing.
* Compare the steep upward feeding posture with [the vertical-tube trial, figure 2](https://animalflight.haifa.ac.il/wp-content/uploads/2015/05/Implications_of_oral_orientation_for_ight_kinematics.pdf#page=4) and fore-and-aft sweep with [Neal Lewis's NPS series](https://commons.wikimedia.org/wiki/File:Hummingbird_Flight_Sequence_(51834204181).jpg). These show other hummingbird species. The caracara study also uses [the Universidad del Azuay plate](https://publicaciones.uazuay.edu.ec/flip/books/libro/uazuay-libro-329.pdf#page=87).

The [face study](faces/README.md) covers bills, owl discs and a rounding fault that only appeared at the bird's real location.

## Reusing the rig

1. Preserve a measured body length, calibrated head pivot and the old branch or flower endpoint. Fit the changing surface around them. Measure guide plates alongside the independent full-size reach tests.
2. Skin only the places where articulated hard parts used to leave a crease. A closed ring surface blends from breast to nape. Its front and back need distinct UV distances. Keep bill and eyes rigidly on the head, then use a separate pair of bones for each forearm seam. Test the actual weighted vertices along both sides of that seam throughout a stroke.
3. Put the field mark on the part that hides it. Keep dorsal colours consistent between the open and folded wings. Fit different ventral marks to the reverse face. A shoulder patch on the mantle cannot identify a perched bird if the coverts are opaque.
4. Let a shared texture carry grain, dark tips, sheen and streak masks. Tint the masks with model data. A single view-dependent highlight should leave the identity intact in shade. The journal's software portrait needs its own low-resolution mark approximation.
5. Use one shared geometry per plumage. Vary down, feather placement and warmth with a repeatable seed. Preserve sex-specific and age-specific diagnostic marks and contact lengths. Put grip and foot motion on morph targets. Verify both the foot plane and the longitudinal drift through a complete step.
6. Keep a cheap fixed camera for diagnosis and verify the same change with a moving observer in habitat. Watch for the hiding of a wing or tail, accidental sky holes, near-black irises, contact slipping and a false improvement that only comes from auto-framing the subject.

## Cost, validation and limitations

The eight originals and five profile generators cover **142 species**. I revisited the three specialised rigs in [passes 20–35](custom.md), including the playable condor’s wing closure and the jay and guan tails. No camera-only substitute is needed for these changes. A bird carries one shared mantle mesh per plumage and up to three small skeletons per individual. The neutral grain and mark channels share a single 256 × 256 RGBA16F texture, about 683 KiB with mipmaps. Joint textures are disposed when an individual leaves. The game keeps its existing species caches and distance culling.

In the 177 paired resting views the median goes from 2,868 to 3,830 triangles. In the spread views it goes from 1,976 to 2,990. Median submissions remain seven in each case. The perched mountain-toucan uses 4,130 triangles and seven submissions. On the occupied Miconia the fitted grip adds 736 triangles. During feeding the pulp fragment adds 64 triangles and one submission. The sword-bill at hover uses 4,378 triangles and seven submissions after the [wing and eye studies](../thickets/README.md#from-the-first-stroke-to-the-last). A hummingbird probing a highland flower adds 120 triangles and one submission for its tongue. Close swimmers use two more submissions for the working feet than in the stationary catalogue. Separate tucked wings add one submission to the median resting páramo and water rigs. Both surfaces are drawn briefly during a landing. These figures measure the visible studio bird, including transparent passes. They are separate from whole-game frame time.

The Cajas test file `experiments/flight/tests/naturalist-birds.test.mjs` checks shared seeded assets, exact wrist seams, claw reach, clearance and longitudinal support during walking, and joint texture disposal. The companion naturalist-birds-flight tests cover both faces of the mirrored flight meshes, trailing feet, replanting and the two species-specific movement cues under both motion settings. Existing family, portrait, camera, bough, nectar, rock, guide and encounter tests remain in place.

The feet solve for the local support plane and an approximate perch curvature. Uneven terrain, an angled branch, sharp changes in speed and a change of heading can still introduce drift. The coot’s lobes follow the ankle, with the pads still rigid across each toe. The raised stifftail is also partly rigid. The upper-wing overlap can show a small dark edge close up. The light flash is illustrative. Seed differences are deliberately much subtler than the named colour variants. Many seedeaters and tyrannulets still share fairly uniform proportions. In the first comparison a number of hummingbird and toucan poses proved too extreme to represent plausible grooming. Treat the turned-neck column as a joint test. The hover, dip and landing plates also exercise common controls on every row, independently of the species' usual activity.

## Reproduction

Run [the local server](../README.md) from Taller. From this folder run the following with Node, Playwright and desktop Chrome available. If Playwright is installed outside the project, set `PLAYWRIGHT_PATH` to its module entry file. Use `BIRD_PROOFS` to keep a fresh comparison separate from the historical record. An optional `BIRD_STATS` file receives the Three.js submission counters for the selected run. Only the exact stage name `before` selects the historical code.

```sh
export BIRD_PROOFS=/tmp/cajas-bird-review
node review.mjs before flagship hover actions scale
node review.mjs candidate flagship hover actions scale
BIRD_STATS=/tmp/cajas-bird-counters.json node review.mjs candidate roster air
```

The [review script](review.mjs) uses the older rig to choose both camera transforms, with extra room in both overhead hummingbird series. The local reference and current pages use the same Three.js revision 180, ACES tone mapping, sRGB output and 1.5× sampling in WebGL. The recorded studio used Chrome through ANGLE Metal on Apple M1. `roster` and `air` each generate nine sheets. Individual pages can be requested as `roster-7` or `air-7`. For close detail use `face`, `wing`, `grip`, `spread`, `hover`, `actions`, `water`, `fold`, `gait`, `variation`, `ornaments`, `island`, `backlit` or `perch`.
