# A fruit within reach

[Earlier canopy studies](../README.md) · [Woodland evidence](../stand/README.md)

The mountain-toucan closes its bill on a single fixed point, just 25 cm along the first perch and 10 cm above it. Two modelled fruit clusters have to hold their positions when the camera changes the tree's detail. These trials begin with the field lens already installed and the earlier canopy work in place.

| First 24× trial | Revised subject at 24× |
| --- | --- |
| [![Earlier perch](first.webp)](first.webp) | [![Settled perch](perch.webp)](perch.webp) |

[Bill contact, native view](bite.webp) · [12× surroundings](near.webp) · [36× at the same stop](narrow.webp)

## What is identified

The tree stays **Miconia sp.** Several members of the genus occur in the local inventory. The records below are comparisons. The feeding encounter is staged.

* [Herbario Azuay 626](https://herbario.uazuay.edu.ec/muestras/miconia-theaezans-626) describes a six-metre tree with a red-brown trunk, paired stalked blades, three main veins with colour on the underside, and green immature fruit. [Record 3460](https://herbario.uazuay.edu.ec/muestras/miconia-sp-3460) documents purple berries on an unidentified Miconia from Sevilla de Oro.
* [Pinto and colleagues, Ecuadorian tree guide, pp. 72–73](https://www.missouribotanicalgarden.org/Portals/0/staff/PDFs/ulloa/PintoEtAl2018Arbolesnoroccidente_Pichincha.pdf#page=73) illustrates the contrast between long primary veins, transverse connections and dense panicles. [This Colombian close view](https://plantasdecolombia.com/2014/12/12/miconia-theaezans-melastomataceae/img_2497/) helps explain the persistent, recessed flower scars on a berry. No photographic texture was taken from the references.

The mixed ripeness, exact berry diameters, old lateral scar and placement of the feeding event are illustrative. The upper surface of the perch remains free of new offshoots.

## What changed at the lens

[![Fruiting shoot, fixed camera](shoots.webp)](shoots.webp)

Read left to right, 00–03 above and 04–07 below. The last change is visible in the [rear shoot comparison](riser.webp).

| Trial | Finding |
| --- | --- |
| 00 | Straight red pole, dots on sharp folded leaves, very heavy stripes on slim bark. The highest berry was hard to distinguish. |
| 01 | Grading colour across wider veins stopped most flicker but left broad painted strips, especially on blades turned away. |
| 02 | Each berry now faces along its own pedicel. The first raised collars looked like bright gold rings. The axis still kinked. |
| 03 | Sampled the three-veined surface along the same curved grid. The shader softens very fine veins as the blade recedes. Moved a pair of leaves to the bearing node, rounded the outer branch turns and leaned the panicle into the gap. |
| 04 | Darkened the recessed calyx and bowed the stalk. The green neighbour came too close to the bill. Bark across the upper fork looked like two different materials. |
| 05 | Held the leading fruit above its neighbours. Tracing the upper flare through the camera revealed two crossed limbs under an overlapping spray. Gave the high arm its own path and applied finer warm bark to the rising fork. A pronounced hinge persisted just beyond the fruit. |
| 06 | The bearing shoot bends under load, swells at the scar of a lost lateral, then levels out under the young leaves. Lengthened the rifts and added more radial sections to the berries. |
| 07 | Carried the bark to the visible main stem and eased the rear shoot. A further 2 mm of clearance above the lateral clusters keeps neighbouring berries below the centre of the feeding berry in the full rotation test. |
| [08](riser.webp) | The small backlit shoot on the left now follows the direction of the parent limb before bending into the gap. Opposite leaves grow from actual rings of the new arc. |

[![Contact comparisons](contacts.webp)](contacts.webp)

Contact crops at frame 73, moving left to right across trials 03, 04, 05 and 08. The larger field plates include changes to lens blur and precision in the surrounding project. The specimen studies fix the key light and camera to help distinguish the geometry changes.

[First panicle, seeds 155, 526 and 897, two angles](fruit.webp) · [Opposite side of the tree](opposite.webp) · [Full shoot on both sides](branch.webp) · [Walking, approach and inspection detail](steps.webp)

## Repeating the check

From this folder, point the studio at sibling Cajas Expedition and run the following. The field script expects a local copy served at http://127.0.0.1:8796/experiments/flight/ and supports NATURALIST_PORT. Both require the same Playwright environment as [the other tree studies](../README.md).

```sh
node ../render.mjs current panicle,opposite,pluck,bouquet /tmp/fruit-review
node ../understory.mjs current fruit /tmp/fruit-review feeding
```

The optics trial uses actual camera controls at high vegetation detail, seed 82943 and a fixed clock. Walk at frame 12, 12× at 34, 24× at 53, feeding at 73, 36× at 94. These are sampled frames, not a timing benchmark.

In the game checkout, run `node --test experiments/flight/tests/naturalist-trees*.test.mjs`. The fruit test measures pedicel ends and berry radii on both panicles at every whole degree, checks that the leading fruit stays fixed, and checks the filtered tissue coordinates. Wider tests check branch tip positions, clearance for the bill, support for the feet and render budgets.

At seed 155 the tree still costs 1,000 triangles when walking and 5,562 on approach. Inspection uses 24,630, down from 24,656, in the existing mesh. Among eight reference seeds and 230 additional seeds, maxima were 1,000, 5,598 and 24,630. Fine details on a berry only a few pixels across still merge at distance. The whole 24× frame used 1,201,129 triangles and 125 draws. The existing animation supplies the morsel at the bill. Berries remain on the tree during the feeding loop. The opposite cluster is partially screened by foliage from some angles.
