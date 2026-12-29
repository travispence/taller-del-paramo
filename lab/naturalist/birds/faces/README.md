# Bills, owl faces and a brow that sank

[Bird studies](../README.md) · [Scrub birds](../scrub/README.md) · [Workshop](../../README.md)

These changes affect the detailed head that loads when a bird fills the viewfinder. The small head keeps its old bill and owl face. Only the coloured cheek and brow patches changed at both distances. In each studio pair the earlier head is on the left, with the same bird, pose, camera and light on the right.

## Two halves to a bill

![Trogon, cacique, grosbeak, thrush, conebill and pigeon, earlier and kept](bills.webp)

Thirty-six species still carried an eight-sided cone at 24×. The kept bill has an upper and lower half, a line where they meet and nostrils. The upper edge arches more on a stout seed eater than on a thin probe. Its point stays where the cone's was, to within two micrometres, so feeding contacts and the change of detail do not move. The depth of the arch and the drop of the gape are visual interpretations scaled from each profile's length and radius. They were not measured from specimens.

White brows, cheeks and tear marks used to be flattened ellipsoids that stood off the head. They are now thin patches that follow the cheek.

## Discs in place of goggles

![Pygmy-owl, screech-owl, horned owl and rufous-banded owl, earlier and kept](owls.webp)

The first faces put each eye in a raised oval. The kept discs lie on the skull, meet at the midline and darken at the rim. Fine rays spread from the eye. The large pale hexagons on the pygmy-owl's crown came from colouring whole faces of a coarse sphere. Small separate spots replace them.

## Why a brow vanished in the park

![Cinereous Conebill at 24× in the game, before and after the joint correction](joints.webp)

The studio never showed this fault. In the game the same conebill lost most of its brow and part of its eye. A skinned mesh normally sends its joints to the graphics card in world coordinates. This bird stands 12 km from the map's origin, where 32-bit numbers step by about 1 mm. Its brow is raised only 0.27 mm. The head skin moved by a visible fraction of that step and covered the brow.

`NearSkin` in `js/avifauna/anatomy.js` keeps every joint in the frame of its own bird. It covers the bird bodies, forearms, jay and guan. A test repeats the shader arithmetic with 32-bit uniforms at that location and allows one micrometre of error. **Check new skinned animals at their real location. A model at the origin cannot show this.** The walker (`js/hiker-rig.js`) and the older teal model (`js/teal-model.js`) still use the ordinary skeleton.

## In the park

![Masked Trogon, Yellow-billed Cacique, Andean Pygmy-Owl and Páramo Horned Owl at 12×](field.webp)

I opened nine species from the notebook, stepped through 3×, 6×, 12× and 24×, and pressed the shutter: trogon, cacique, conebill, sword-bill, jay, guan and three owls. All nine photographs were saved to the journal. The horned owl frame here and the screech-owl visit predate the joint correction. Owl faces do not use the skinned head.

## Edges that follow the feathers

![Cinclodes, plushcap, Golden-plumed Parakeet and horned owl, earlier on the left and kept on the right](edges.webp)

Head colours were sampled only at the corners of a 24-column skin, so a brow or cap ended in steps. A close view now swaps in a skin with three times the columns and up to four times the rows from the neck forward. It lies on the same surface. Each corner near a colour change averages 25 samples with a slight ruffle, and the plain skin returns when the bird is small again. The cinclodes brow, the plushcap's cap, the parakeet's stripe, the shared throat line and the pigeon's nape were also redrawn as tapered marks.

The horned owl has a tawnier disc and a slate bill. Both stay readable in the dusk visit near Ankas.

## Finding the face

![Turquoise Jay and Andean Guan at 6×, earlier on the left and kept on the right](framing.webp)

The zoom helper looks for a head on the bird model. The jay and guan have their own rigs and kept that information elsewhere, so 6× and above showed a flank. They now pass it on, and turn toward the face earlier than other birds because their opening view is already tight. The shutter named both at 24× and saved them to the journal.

## Faces without corners

![Caracara, three woodpeckers and guan, earlier on the left and kept on the right](marks.webp)

The caracara's bare skin and the woodpecker cheeks were cut off by a straight line behind the ear. The caracara's skin now rounds off behind the eye and narrows to a folded chin. The Crimson-mantled Woodpecker's cheek closes in a curve. Two pale lines cross the Bar-bellied Woodpecker's dusky cheek and taper to points. The Powerful Woodpecker's white line drops behind the cheek and meets the stripe on its neck.

The guan's pale cheek and crown feathers were three-sided sticks standing off the head. They are now flat, overlapping feathers that follow the skin and lift only at the tip. They use 1,780 triangles in the close model, up from 696, and the whole bird stays inside its 43,000 limit.

The first version of the close-up skin also left bright patches on some birds. It recalculated the plain skin's colour at each corner, and a corner exactly on a boundary could land on the other side. The plain skin now stores its own colour. A test checks that no close-up skin is brighter than the bird's own pigments.

## Cost and checks

A bird with one of the new bills uses about 1,374 triangles in its detailed head, up from 750. Owls use 7,602 to 9,638, up from 1,576 to 4,896. The close-up body skin averages 8,898 triangles over 138 birds, up from 1,186, and never exceeds 9,120. Both load only when the head covers enough of the frame. `experiments/flight/tests/naturalist-portraits.test.mjs` checks the bill's shape and reach, both faces of each patch, the owl discs and the joint precision.
