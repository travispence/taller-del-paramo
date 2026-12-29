# Which side of the wing?

[Bird studies](README.md) · [All 145 species](species.md) · [Independent reading](../peer-review.md)

Turn the light over the bird. A pale palm on a Black Vulture, silver flight feathers on a Turkey Vulture and the lining of a Swallow-tailed Kite should come into view as the bird banks overhead. The first comparison revealed an error that a single portrait could disguise. The same pigment had been painted on *both* sides of the wing.

![After the change, five perched birds, seen in flight from above, below and banking](proofs/41-flightmarks.webp)

Rows 007, 008, 009, 011 and 013. The third column uses low ground bounce, so the whites look warm and dim in shadow. Check the same reversal in [the Canvas renderer](proofs/41-canvas.webp), where each row is viewed from above, below, then above again using the same colour cache. The first and last frames must agree pixel for pixel. The [journal dial](proofs/39-black-vulture.webp) independently projects its own mesh colours.

## What changed between the readings

| Study | Inspection | Decision |
|---|---|---|
| 38 | [Glide control](proofs/38-flightmarks.webp) · [Beat control](proofs/38-hunter.webp) | The two vultures had conspicuous white on their folded wings. Both looked similar as they banked. The caracara had the lightest feathers in the wrong place underneath. |
| 39 | First separation · Four beat phases | Keep the dark folded hands and the Turkey Vulture’s higher V. The caracara’s upper feather tips made a ragged row of white teeth. The eagle’s shoulder became too white. |
| 40 | [Original flight](proofs/38-waterflight.webp) · First extension · [Original landing](proofs/38-brakes.webp) · Ankle rotation | The heron and coot finally trail their feet. A near-side view reveals a protruding thigh below the coot. The toes hang too low under both birds. |
| 41 | [Raised ankles](proofs/41-waterflight.webp) · [Legs forward](proofs/41-brakes.webp) · [Revised gliders](proofs/41-flightmarks.webp) | Nest the thigh into the rump and bring the toes closer to the tail. The heron’s toes just pass the short fan and the coot’s lobes follow the toes. Keep the caracara’s connected white fringe, red-orange legs, and the restored grey barring on 011. |
| 42 | [Original small birds](proofs/38-fieldmarks.webp) · First field marks · [Original pairs](proofs/38-engraving.webp) · First pairs | Clearer relative tail lengths, separate Hillstar sexes and a readable barred breast. The Grass Wren looks spotted, the Elaenia’s white crown is nearly buried and the golden woodpecker looks too regularly printed. |
| 43 | Nape and mantle · [First movement trace](proofs/43-tracking.webp) | Keep the longer dorsal streaks, a glimpse of white emerging through the crown and irregular, red-edged scales on 064. The real shoulder response is damped enough to hide much of the female’s flank tuft. |
| 44 | [Flight feathers](proofs/final-hunter.webp) · [Final marks](proofs/final-fieldmarks.webp) · [Revised pairs](proofs/final-engraving.webp) · [Motion](proofs/44-tracking.webp) · [Reduced motion](proofs/44-tracking-reduced.webp) | Compare the shallower Hillstar forks with the broader, dark-tipped white tail on 044. Check the pale flank while the folded wing lifts in both flowerpiercer plumages. |

Compare the earlier walking poses and concealed flank tuft with the later [walking poses](proofs/final-gait.webp) and [perched pair](proofs/final-roster-8.webp). The [unaltered cue poses](proofs/38-cues.webp) and [first gesture targets](proofs/42-cues.webp) include the Andean Lapwing. Its grey breast, redder legs and pink-red bill base now separate it more clearly from shorebirds with yellow legs. Those plates exercise the pose targets directly. For the movement trace, each row shows the wildlife simulation at **0, 140, 280, 440 and 660 ms** in the same lighting. The harness holds the look action and viewing direction and lets the normal pose smoothing operate in 20 ms steps. Both flowerpiercer variants use the same timing. This directly tests the guide clues *A teeter on the mud* and *Hidden under the wing*. The first row shows a teeter on planted feet, with the head partially compensating for the trunk motion. The bottom rows lift the folded wing. The reduced-motion option narrows both excursions. None of these periods are measured beat frequencies.

## What the renderer submitted

The [177-plumage count](budget.tsv) still has a median of seven draws at rest and in flight. The reoriented gliders use the same count and geometry. Exposing both legs adds two draws and 640 visible triangles for the flying heron or 1,288 for the flying coot with lobes. The two crests cost another 86 triangles per bird and the Mountain Wren's finer tail costs 240. The other targeted changes leave the counts unchanged. These numbers are for the visible mesh and exclude shader time.

## Notes for the next model

* Sample dorsal pigment on the tucked wing. For a species with distinct ventral pigment, add a second colour attribute to the spread mesh. The first patch is built along the span and the individual vanes in the opposite direction. Orient all triangles once in the spread bind pose, including the mirrored hand, then let skinning and perspective determine which face the observer sees. A left/right test or the current world up direction gives the wrong answer in a bank. The five gliders use the existing surfaces and draw counts.
* For long-legged birds, reuse the two ankle rotation offsets that level the toes through a walking step. Rotate every lobe about the same ankle in flight. Leave the foot visible through braking and rejoin the existing planted leg at rest. In the straight test pose the longest toe projects roughly 33 mm beyond the heron’s tail and 39 mm behind the coot’s. The latter is an illustrative choice based on related coots. These projections are measurements of the rigs.
* A narrow mark sampled at only a few vertices can turn into a dark block. Put the pattern in coordinates that move with the feather tract. Wren streaks belong above the scapulars. The woodpeckers have different bar density and shape, both wrapping around the flanks. At notebook scale these marks still use coarser vertex approximations. An edge-on tail and a shoulder viewed directly from behind can hide a valid mark.

## Field comparisons

The [Black Vulture](https://www.allaboutbirds.org/guide/Black_Vulture/id/), [Turkey Vulture](https://www.allaboutbirds.org/guide/turkey_vulture/id/) and [Swallow-tailed Kite](https://www.allaboutbirds.org/guide/Swallow-tailed_Kite/id) accounts distinguish the exposed faces of the wings. Compare [the adult eagle’s grey shoulders](https://www.oiseaux-birds.com/card-black-chested-buzzard-eagle.html), [caracara trailing edge and wing lining](https://www.oiseaux-birds.com/card-carunculated-caracara.html) and [reddish legs](https://peregrinefund.org/explore-raptors-species/falcons/carunculated-caracara).

The [night-heron description](https://mdc.mo.gov/discover-nature/field-guide/black-crowned-night-heron) identifies the feet extending just past the tail. The [American Coot comparison](https://houstonaudubon.org/file_download/inline/2984f3dd-fc4e-4344-9c3c-1dbe2528356a#page=86) is a relative. The [lapwing](https://www.peruaves.org/charadriidae/andean-lapwing-vanellus-resplendens/), [sandpiper](https://www.allaboutbirds.org/guide/Spotted_Sandpiper/lifehistory) and [flowerpiercer](https://www.peruaves.org/thraupidae/white-sided-flowerpiercer-diglossa-albilatera/) accounts guide the second set of comparisons.

For the paired plumages see the Ecuador accounts for [064](https://bioweb.bio/aves/taxa/card?name=Colaptes+rivolii&rank=species), [065](https://bioweb.bio/aves/taxa/card?lang=en&name=Veniliornis+nigriceps&rank=species), [110](https://bioweb.bio/aves/taxa/card?lang=en&name=Cistothorus+platensis&rank=species) and [111](https://bioweb.bio/aves/taxa/card?lang=en&name=Troglodytes+solstitialis&rank=species). Compare [Hillstar tail and hood variation](https://www.oiseaux-birds.com/card-ecuadorian-hillstar.html), [the Velvetbreast fork](https://biologia.uazuay.edu.ec/sites/biologia.uazuay.edu.ec/files/public/GUIA%20PRE%20IMPRENTA%20COMPLETA.pdf#page=75) and [Andean Black Phoebe wing edges](https://vorstman.com/vogelgids_andw/en/species/black-phoebe.html).

## Repeat a check

Run from this directory with the [same settings](README.md#reproduction) as the earlier study. The Canvas and notebook checks use Node and ImageMagick. The portrait turntable and flight surfaces are separate render paths.

```sh
export BIRD_PROOFS=/tmp/cajas-bird-flight
node review.mjs study flightmarks hunter waterflight brakes
node review.mjs study fieldmarks engraving cues tracking tracking-reduced
node canvas.mjs study
node journal.mjs study black-vulture
```
