# Three barks under the Llaviucu canopy

Start with [the same nine trunks before and after](trunks.webp). Rows show arrayán, jigua and sarar. Columns sample seeds 155, 526 and 897. Each column changes the bearing, and the middle one uses softer light. The [earlier canopy study](../stand/README.md) opened the view behind the animals and left a common streaked grain visible across the woodland.

## Walking out of the shade

Each game strip starts near a tree at 3×. Step back and around it at 3×, then across a gap at 1×. The three eyes sit about 2.6, 5.6 and 11 horizontal metres from the stem. Brush or a neighbouring tree can block the final sightline. The [three San Antonio views](grove.webp) turn up through the light gap, look into the stand at 6×, then look back from the far side.

* [Arrayán and its orchid](myrcianthes.webp). Universidad del Azuay describes *Myrcianthes rhopaloides* with a winding stem and [reddish bark that sheds](https://dspace.uazuay.edu.ec/bitstream/datos/8784/1/Uazuay_Libro_GuiaArboles.pdf#page=32). A [second Ecuadorian guide](https://www.missouribotanicalgarden.org/Portals/0/staff/PDFs/ulloa/PintoEtAl2018Arbolesnoroccidente_Pichincha.pdf#page=85) describes cream-coloured plates. I kept the rust-red local appearance and gave the newly exposed areas a lighter, warmer edge.
* [Jigua by the trogon](ocotea.webp). The [Cuenca tree guide](https://dspace.uazuay.edu.ec/bitstream/datos/8784/1/Uazuay_Libro_GuiaArboles.pdf#page=29) describes *Ocotea heterochroma* with a nearly straight trunk, reddish-yellow scales and lenticels. A field of small irregular scales fades into worn patches. Short pale marks interrupt those patches. The broad branch leaves retain their yellowish stalks.
* [Sarar beside the flock](weinmannia.webp). Azuay records [smooth grey bark](https://herbario.uazuay.edu.ec/muestras/weinmannia-fagaroides-420), [a smooth cylindrical trunk](https://herbario.uazuay.edu.ec/muestras/weinmannia-fagaroides-3069) and [a nearly black outer surface](https://herbario.uazuay.edu.ec/muestras/weinmannia-fagaroides-367) for *Weinmannia fagaroides*. Its finer charcoal mottling carries small, pale lichen islands. These help it read separately from the taller brown stems behind it.

The [three pigment channels](channels.webp) follow this order. The patterns, relative amount of weathering, locations of old wounds and exact host associations are artistic inferences. The [mature Polylepis study](../../paperwood/README.md) suggested ways to break up the edge and shade the wood. Its torn paper would misrepresent these three surfaces.

## What changed between views

| Pass | Visible issue and response |
| --- | --- |
| B00 | [Looking up](under.webp) exposed angular turns, abrupt narrow branches and the same long green streaks across very different species. The paired images here and below put the earlier state at left. |
| B01–02 | The first new bark still had stretched moss, and flat pieces of painted geometry masked the pattern. [The same three views](streaks.webp) show the effect of changing the moss scale, taking away those patches and letting the sleeve turn with the wood. |
| B03 | [Three bearings around each fork](arms.webp) show the narrow rectangular returns. Sweep extra sections through the turn while keeping the mounted part of the elbow within its collar. The [mounted study](watch.webp) checks the orchid, bromeliad, hanging lichen and moss from the observer’s side. |
| B04–05 | Real leaves disappeared inside the existing canopy. Move a [short shoot](shoot.webp) to the underside of an exposed low branch. The [closer views](leaf.webp) show the petioles, folds and compound sarar leaves. Some bearings still look into the parent trunk. The camera follows the moved shoot in this comparison. |
| B06–07 | [Root shoulders](feet.webp) spread at unequal heights and shorten into the ground. The [old branch study](callus.webp) reads left to right through B05, B06, B07 and B11. A flat cap became a hollow tube, then gained wayward splits. Moss crossed the broken face, so a final band uses the grain of exposed wood and keeps the inside dark. |
| B08–09 | Looking directly at a trunk sometimes sharpened the perch behind it. Test the actual two leaders of the seeded tree against the camera ray at close range. Added wider lower branch junctions, a darker turning edge and a shared normal across texture seams. |
| B10–11 | [Backing away](gap.webp) still revealed straight elbows on the walking model. Two short bends keep its outline closer to the detailed arm. A new seam check caught opposing normals on the wide jigua where the grain goes twice around the trunk. The extra seam now shares its own pair of normals. One upper sarar shoot gave way to the budget for the small leaflets on the lower ones. |

## The animal view

Compare the [F10 and B11 feeding visit](visit.webp) at frame 89. The camera and animation frame number match, while the moving wings and surrounding flowers can differ. In [three passes behind the swordbill](nectar.webp), the sharp elbow on the left and the trunk behind the bird belong to different vegetation layers. A probe that removed one rendering layer at a time identified the central stem as a montane sarar. The older brown wood, the over-speckled B03 version and the more restrained B10 version use the same 24× camera. A separate [mounted pair](mounted.webp) checks a 6× bromeliad and a 24× orchid. Foliage, lighting and the animals can change independently during these studies.

At 3×, [the field report](field.csv) records the intended tree in three of six close positions before B08 and six of six afterward. The initial fix also favoured a trunk 20 m behind the passionflower. B10 limits that preference to trunks within 16 m, tapering after 8 m. The 6× and 24× checks returned to the vine and the nearer arrayán. The mounted subjects retain their own host priority. All three unzoomed views release inspection. The selector keeps at most one tree and one smaller subject.

## Holding the close model during a pan

A [12× view at the base of the orchid](selector.webp) exposed a blind spot in the camera. With the aiming point 12.5 cm above the fork, the closest flower marker belonged to the blue *Orthrosanthus* behind the wood. Both frames use the same position, direction, zoom and 4.152 m range in the [plant camera study](../../plants/forest/field.mjs). The right-hand frame also includes the ongoing botanical modelling. The two selected subjects changed from arrayán and *Orthrosanthus* to arrayán and orchid. Both frames drew 27 valley instances. The more detailed foreground required 93,999 stand triangles in 16 draws, up from 87,203 in 17.

The camera now checks small volumes across the pseudobulbs, folded leaves, flower arch, tank and spike. The moss below the orchid and the hanging lichen have separate lower samples. At 24×, the ordinary 1.62° turning threshold spans most of the vertical frame. A short pan between moss and orchid could leave the old model selected. Near a mount the camera now checks for a change of subject within that interval. It can do that against the current visible list, without building geometry or repopulating the scene if the target stays the same.

The [scan script](../mount-scan.mjs) samples the game's forest update with the live camera at the same eye position. Each plant has 75 poses, increasing from 3× to 24×, aiming down at the lower leaves, crossing a blade, returning to the flowers and backing out. Four more positions check the guide’s direct links to the mounted subjects. [Earlier readings](P00-scan.csv) missed 36 orchid poses and the hanging lichen. [After the change](P01-scan.csv) all 154 positions selected the intended subject and its host. The [close views](scan.webp) show the tip at 24×, lower growth at 12× and a leaf at 24×. The paired runs record foliage geometry as it evolved during the study. The same regression is also isolated in a synthetic test with a background flower directly on the ray. Two short pans across the moss and orchid’s common fork test both directions of travel. The final nine P01 entries in the [field report](field.csv) repeat the earlier trunk bearings. All six close trees held, and all three unzoomed views released inspection. Both close arrayán views also found a mounted plant.

## Cost and checks

One 512 × 512 linear texture holds the three independent masks. Its encoded size is 109,554 bytes and its expected RGBA allocation with mipmaps is about 1.33 MiB. Only tagged timber uses it. Missing textures leave the earlier bark map available. No new geometry layer or draw pass is needed. The whole valley can submit more triangles when a tree is selected for inspection. Draw counts in the CSV describe the stand, not frame rate.

The original 51 scoped tests and the subsequent mounted pan test passed. They include duplicated seam normals, fallback shader construction, actual mounting gaps, unchanged perch and fork coordinates, plus competing background perches. The largest sampled distance from a contact centre to the mesh is 4.63 mm. The balanced walk peaks stayed at 59 tiles, 212 visible plants, 77,808 triangles and 94 draws. A separate sweep used seeds from the low 32 bits of the index times 2,654,435,761 for indices 0–71.

| Species | Walking maximum | Close maximum | Inspection maximum |
| --- | ---: | ---: | ---: |
| Arrayán | 928 | 5,906 | 22,919 |
| Jigua | 934 | 4,622 | 20,753 |
| Sarar | 936 | 5,932 | 24,031 |

The scar is still a simplified model of damage. Some upper arms read as straight segments against an open sky, and tangential views can expose a spray’s flat support. The trials used desktop Chrome. No physical phone was profiled.

## Reproduce

Use the [shared setup](../README.md#reproduce) and run from the trees lab directory. The first command writes a temporary texture and optional preview. The game sheet regenerated byte for byte in the same runtime.

```sh
node arbor-grain.mjs /tmp/grain.webp /tmp/channels.webp
node render.mjs current trunk,cut,feet,watch,bend,margin,under,gap /tmp/trees
node transect.mjs current /tmp/trees gaps
node mount-scan.mjs current /tmp/trees
node understory.mjs current nectar,epiphyte.orchid /tmp/trees check
node understory.mjs sources nectar /tmp/trees probe
node understory.mjs visit nectar /tmp/trees compare
```
