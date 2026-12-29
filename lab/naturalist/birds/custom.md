# Condor, jay and guan

An independent review of the [whole collection](species.md) identified several weak shapes within the three bespoke rigs. I returned to them after the 19 passes on the shared rig.

## Evidence

[ETAPA's park guide, printed page 10](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_AVES_2012_FINAL-edited.pdf?ver=2018-11-07-074822-173#page=6) gives an Andean condor length of 102–127 cm and a wingspan reaching 3.5 m. The existing rig's 3.41 m design span was reasonable. Its tail extended well beyond a proportionate body. I preserved the open fingertip locations. With the new tail the model spans 3.38 m horizontally and 1.27 m from bill to tail in a level glide, as measured from the moving vertices. These are design proportions at the large end of the guide range.

I read the existing bare crown as an adult female and gave it a reddish iris. The lack of a comb and the eye colour are consistent with [San Diego Zoo's account](https://animals.sandiegozoo.org/animals/andean-condor). See [Peru Aves](https://www.peruaves.org/cathartidae/andean-condor-vultur-gryphus/) and [Audubon’s flight gallery](https://www.audubon.org/news/video-and-photo-gallery-andean-condors-soaring-peru) for the dark underside, broad upper white panel and left-to-right continuity of the open wing. For the jay I retained the pale turquoise crown, black mask, blue-green shoulder, curved bill and long blue tail. Compare [Callyn Yorke's Ecuador field list, page 42](https://leiothrichid.com/wp-content/uploads/2019/10/Spring-2019-Ecuador-Bird-Checklist-3.pdf#page=42). No field imagery enters the runtime.

| View | Original | Working tree |
| --- | --- | --- |
| Perched condor | [Side, front and rear](proofs/before-condor.webp) | [Same cameras](proofs/final-condor.webp) |
| Flight | [Above, chase, bank and dive](proofs/before-condorAir.webp) | [Same cameras](proofs/final-condorAir.webp) |
| Landing | [Seven poses](proofs/before-closure.webp) | [Seven poses](proofs/final-closure.webp) |
| Head | [Cere, eye and ruff](proofs/before-mask.webp) | [Same crops](proofs/final-mask.webp) |
| Three species | [At rest](proofs/before-custom.webp) | [At rest](proofs/final-custom.webp) |
| Three species | [Open wings](proofs/before-customAir.webp) | [Open wings](proofs/final-customAir.webp) |

These WebGL plates use the earlier rig and the same presentation controls as [the main study](README.md). The seven landing frames sample touchdown from 0 to 1 in sixths, tightening the view as the wing closes. The banking and dive frames pose the 3D player rig in the studio. They do not show a pilot's actual camera feed. The jay and guan use their close setting.

## Return to the three specialist rigs

The 33 m, 12× view exposed a second problem. In the [first WebGL render of pass 35](proofs/35-depth.webp) dark flecks break the white stripe. The journal showed no such breaks. At that distance a 1 mm near plane and a conventional 24-bit depth buffer can leave about 65 mm between adjacent depth values. I used the game’s 55 mm study near plane for these three birds on both sides of the WebGL comparison. At 33 m this gives a theoretical interval of about 1.2 mm. The camera position, lens, pose and lighting stay fixed. This change is confined to the review script.

The two-row intermediate sheets use Cajas's **actual software journal renderer** in three resting angles and three flight angles. The notebook fits each bird to its cell. Compare contour, visible connections, markings and proportions there. Use the fixed WebGL views above to judge scale and the transition into a perch.

| Pass | Decision |
| --- | --- |
| [20](proofs/20a-condor.webp) | The old rigid elbow swept a dark shelf above the back and a fan below the belly. I fitted every flight mesh to a shared curved flank in a folded target. The hand still projected above the rear of the bird like a second tail. |
| 21 | Each primary now has its own socket height on the flank. The seven tips tuck under the shorter vanes. The long, flat tail still split into two points in profile. |
| 22 · [WebGL](proofs/22-webgl-condor.webp) · [landing](proofs/22-webgl-closure.webp) · [neighbours](proofs/22-webgl-custom.webp) | Fitted an axial breast, tapering rump and shorter, cambered tail. Seven widely separated blades became twelve overlapping rectrices. The window of sky below the neck and white streaks through the wing needed attention. |
| 23 | Joined the dark cere, curved pale tip and short mandible. A continuous head and throat now include slight folds, nostrils and a red iris. The old collar looked like a row of white beads. |
| 24 | Replaced the torus and beads with a down collar and two staggered rows of tips. This worked in profile, but the nape stood too tall from the front. |
| 25 | Lowered the tallest ruff tips, fitted the row of leading feathers above the white roots and rebalanced the hand against the tail. The open bar no longer breaks into pale dots. |
| 26 | The perched bird draws its neck back over the chest, and each front toe ends in a gently turned nail. Three toes project ahead of a smaller rear toe. The feet remain on the old contact plane. |
| [27](proofs/27-turquoise-jay.webp) · [original](proofs/20a-turquoise-jay.webp) | Gave the jay six pairs of graduated rectrices and the flexible shared wrist. This eliminated the smooth triangular hand in the flying study. The next problem was dark flecks at the roots of the open remiges. |
| 28 | Rounded the outline of the folded shoulder. Repainting the open wing softened the colour step but failed to remove the dark flecks. |
| 29 · condor | Corrected the mirrored normal direction and lowered the shafts beneath the leading surface. The flecks vanished but the hand was too smooth. I also tried a higher folded shoulder on the condor and rejected the resulting ridge. |
| 30 | Narrowed the leading surface to expose the trailing vanes. The two groups now read separately, although a straight edge remained across the wing. |
| 31 · [guan](proofs/31-andean-guan.webp) · [original guan](proofs/20a-andean-guan.webp) | Added a short row of jay coverts. The guan already had strong wing construction. Extending the supporting surface inside its tail improved the edge but left an outer vane visible as a rod. |
| [32](proofs/32-turquoise-jay.webp) · [guan](proofs/32-andean-guan.webp) | Rolled both sets of tail vanes around their own fan's curve to close the side-view gap. Kept the guan's existing neck, crest, gape and feeding joints intact. |
| 33 | A vertex check revealed that one folded primary crossed the centreline by 16 mm. Fading the open fan angle through closure kept all tips on their own side. Wingtip references follow the actual morphed vertex, including throughout landing. |
| 34 · [earlier chase view](proofs/33-chase.webp) | In the rear camera a line of sky remained visible below the leading row. Recalculating its height from the wing’s camber and seating the ivory feathers on the same curve removed the split. Small dark spots still emerged through the wrist. |
| 35 · [chase view](proofs/final-condorAir.webp) | Lifted the overlying wrist bar by 7 mm. The white stripe now stays continuous in the journal, above the bird and on the folded shoulder. |

## Reproduction and checks

With the [Naturalist server](../README.md) running, use the same Playwright setup as the [bird review](README.md). The [CPU studies](journal.mjs) need Node and ImageMagick. The encoder receives the journal pixels directly.

```sh
export BIRD_PROOFS=/tmp/cajas-custom-birds
node review.mjs before custom customAir condor condorAir closure mask
node review.mjs candidate custom customAir condor condorAir closure mask
node journal.mjs candidate condor
node journal.mjs candidate turquoise-jay
node journal.mjs candidate andean-guan
```

The studio condor moved from 10,866 triangles and 73 submissions to 13,688 and 67. The jay adds 72 triangles perched and 1,272 in flight with the same submissions. The guan keeps its original counts. The [complete breakdown](budget.tsv) measures individual birds. These numbers cannot predict a device’s frame time in flight.

The new Cajas test `experiments/flight/tests/naturalist-birds-custom.test.mjs` checks the tips over 33 poses in each direction, the jay wrist seams at all three detail settings and the condor’s projected wing coverage across 25 cuts in a rear view. Existing animation tests check the ground plane, handoffs, reduced motion and banking. This study changes player artwork and pose interpolation. It leaves flight dynamics, controls, collision, landing selection, terrain and the hiker untouched.

The short-tuck mapping is a visual interpolation between the flying and folded envelopes. The skeleton does not simulate each bone of a real bird. Adjacent rows can still overlap in a deep fold. The jay study exposes its spread wing for the notebook. Perched jays in the valley retain their existing perch and hop behaviour.
