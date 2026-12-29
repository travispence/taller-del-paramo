# A close look at the birds in the shrubs

[Bird studies](../README.md) · [Species catalogue](../species.md) · [Geometry counts](../budget.tsv)

From [the Viburnum lookout](http://127.0.0.1:8796/experiments/flight/?notebook=plant:viburnum-triphyllum), follow the seam down the copper wing. Before, a line of black cracks cut across the shoulder. Now the short coverts overlap the next row. Compare the dark eye stripe with the much softer markings around the cheek and nape.

![Azara’s Spinetail at 24× before this pass on the left, revised on the right](viburnum.webp)

At the [Hesperomeles lookout](http://127.0.0.1:8796/experiments/flight/?notebook=plant:hesperomeles-obtusifolia), the rufous bars on the Brown-backed Chat-Tyrant should remain visible as it folds the wing against its darker back.

![Brown-backed Chat-Tyrant on the same perch at 12×](hesperomeles.webp)

Both pairs are crops from the running game at the plant’s tripod. The frame cuts through the crown on the second perch. The plant, background focus and the bird’s glance can differ between visits. [The crop check](plates.mjs) requires matching seed, camera position, heading, pitch, render size and renderer. Compare the studio pairs below for a fixed pose and light. The controls in this study start with the late working version, after the earlier flight studies.

## Why the wing split

![The same folded wing at passes 50, 51, 52 and the kept version](tips.webp)

* **50** — A notch at each feather tip displaced both sides by the same distance, even on the shortest feathers. Some tip triangles folded backwards. This created a narrow wedge of shadow on the lighted side.
* **51** — Scale the notch to the feather length. The wedge shrinks but persists where a short last interval meets the sweep of the trailing edge.
* **52** — Keep more space between the last two stations, reduce the sideways sweep at the tip and let the pointed primaries close without a notch. Check the actual winding in the side projection. This correction applies to every bird that uses these four rows of folded feathers.
* **59** — The bottom row also includes the changed flank, tail and thigh. The dark lower band is the underlying flight feathers.

## A brow that follows the eye

| Earlier reading | Kept reading | Look for |
|---|---|---|
| [Spinetails and allies](scrub-earlier.webp) | [Same six birds](scrub-kept.webp) | Long central tail feathers, a compact dark patch under the bill on 070, different eyebrow widths on 071 and 072, the white eye ring on 073 and pale crown streaks on 074. |
| [Cinclodes, gleaners and wrens](allies-earlier.webp) | [Same six birds](allies-kept.webp) | A smooth transition through the cheek feathers on 075, pale breast spots on 076 and the short barred tail of 111. The earlier sheet already has the corrected wing tips. |
| [Chat-tyrants and wood-wren](perchers-earlier.webp) | [Same six birds](perchers-kept.webp) | The long pale brow of 093, shorter brow of 095, yellow lores on 096 and white cheek against a dark mask on 112. |
| [Throat and lower edge](throat.webp) | [Turn, flight and opposite view](skyline.webp) | Look below the wing of 071 for a stray line of undertail feathers in the first trial. Follow the same tail from above as the wings open. |

* **53** — Three extra rings beneath the crown let the eyebrow follow the skull and share its fine feather grain. The old separate stripe could break into detached tips. The new first attempt lost almost all of the dark patch on 070 and left a very wide white rim around 073’s eye.
* **54** — Sample the dark patch over the chin and upper throat. Narrow the white rim. Use the existing feather tile to streak the crowns in opposite colours on 069 and 074. The first pale streaks on 074 were too bright.
* **55** — Temper the streaks and curve the graduated tail across its width. The first row of undertail coverts hung free below the rump. The brows could also join into one continuous band across the forehead.
* **56** — Lift the coverts back into the tail base, taper both brows into the forehead and check six more birds. The first Flammulated Treehunter trial revealed a white cap where a missing crown colour should have inherited the back.
* **57** — Restore the brown cap. Blend the underside through the neck, shade the narrow thigh feathers and apply the brow treatment to the five chat-tyrants and wood-wren. The Brown-backed Chat-Tyrant gets a lower crown, darker wings and a warmer cream belly.
* **58** — Add narrow nostrils, a ridge light and a dark meeting edge on the bill. Give the folded tail some depth in profile. In the field the long outer feathers of 070 still looked like parallel orange lines.
* **59** — Temper the bright outer vanes, bow the central feathers slightly more than the outer ones and stagger the worn tips. The small differences are fixed to the feathers throughout a beat. The very longest feathers can still converge to one narrow line edge-on.

## Field evidence and limits

The [Universidad del Azuay field guide, pages 90–92](https://biologia.uazuay.edu.ec/sites/biologia.uazuay.edu.ec/files/public/GUIA%20PRE%20IMPRENTA%20COMPLETA.pdf#page=90) informed the small dark gular patch and olive-brown back of Azara’s Spinetail. Compare [the White-browed Spinetail](https://cga.cuenca.gob.ec/sites/default/files/GUIA%20AVIFAUNA.pdf#page=91) and [the Line-cheeked Spinetail](https://cga.cuenca.gob.ec/sites/default/files/GUIA%20AVIFAUNA.pdf#page=92).

For local colours and markings see the Cajas accounts of [Many-striped Canastero](https://publicaciones.uazuay.edu.ec/flip/books/libro/uazuay-libro-329.pdf#page=95), [Mouse-colored Thistletail](https://publicaciones.uazuay.edu.ec/flip/books/libro/uazuay-libro-329.pdf#page=96), [Andean Tit-Spinetail](https://publicaciones.uazuay.edu.ec/flip/books/libro/uazuay-libro-329.pdf#page=97) and [Brown-backed Chat-Tyrant](https://publicaciones.uazuay.edu.ec/flip/books/libro/uazuay-libro-329.pdf#page=99). The [thistletail comparison at Peru Aves](https://www.peruaves.org/furnariidae/mouse-colored-thistletail-asthenes-griseomurina/) also supports the wispy, graduated tips. Dimensions and pigment mixtures remain illustrative. No external bird images are packaged.

## Repeating the study

From this directory with the [local server](../../README.md) running, use Node, desktop Chrome, Playwright and the sibling game checkout. The studio uses a 24× lens for the twig, ear and low rear views with seeds 29, 245 and 337. The 12× motion sheet uses a lifted tail, open wings from above and below, and the opposite side. [The studio harness](../review.mjs) records draw counts and uses the same reference geometry to set both camera distances.

```sh
node check.mjs
BIRD_PROOFS=/tmp/cajas-bird-scrub node ../review.mjs repeat scrub plumes throat skyline allies perchers
node ../../tools/field.mjs repeat shrub.viburnum-triphyllum,shrub.hesperomeles-obtusifolia /tmp/cajas-naturalist/shrubs plate
```

Use `PLAYWRIGHT_PATH` for the studio and `PLAYWRIGHT_MODULE` for the game if necessary. Queue browser runs on the shared Mac with `lockf -k -t 1800 /private/tmp/cajas-naturalist/webgl.lock` before `node`. The [plate assembly](plates.mjs) expects the historical raw captures from this session. The retained pairs here are the compact record of those earlier revisions.

The [geometry check](check.mjs) covers 348 tucked wings. Its projection follows the same index order on both sides of the body. The 18 birds with the revised faces each keep seven submissions in rest and spread poses. A perched Azara’s Spinetail changed from 3,642 to 3,890 triangles and the spread pose from 2,730 to 2,946. No new shader branch, texture or per-frame generator is required.
