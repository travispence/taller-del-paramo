# The two woody Ruta 1 specimens

These are optional inspection meshes for the older botanical walk and its corresponding wild plants. Both species IDs remain at genus level. The Gynoxys shrub, the tucshi host trees by Illincocha and the young Polylepis here represent different subjects. This work leaves the mature Polylepis bakes, the atlas and the original four GLBs intact.

## Which features transferred

* [Compact terminal study](../../../../experiments/gynoxys/README.md) compared the same two seeds at a fixed 1.62 m and 32 cm scale. The [original](../../../../experiments/gynoxys/renders/8127-shoots-baseline.webp) and [candidate](../../../../experiments/gynoxys/renders/8127-shoots-candidate.webp) make the useful intervention visible. Put short accessory shoots near the ends of the actual parent axes, turn leaves in opposing pairs and let a pale underside reveal their roll. The study's provisional small-leaved identification and five-ray heads do not fit the broad-leaved excursion model.
* For the genus-level corymbs, the [Cajas flora, page 142](https://www.missouribotanicalgarden.org/Portals/0/staff/PDFs/ulloa/FloraParamoCajas_Libro.pdf#page=142) illustrates **Gynoxys buxifolia**. This comparison supports broader elliptic blades, dark faces and pale backs, and about eight three-toothed outer rays around ten disc flowers. Each model head has eight notched ligules, a central point and nine raised disc tips on a folded receptacle. The disc is simplified at this scale. Each branch retains its original nine pedicel sites.
* The [Cajas account of **Polylepis reticulata**](https://www.mobot.org/mobot/ParamoCajas/results.aspx?taxname=Polylepis+reticulata) informs the three-leaflet sprays and young orange-brown wood. The [field images](../../../../experiments/polylepis/references/README.md), [bark study](../../../../experiments/polylepis/references/bark-material.md) and [stage 34 review](../../../../experiments/polylepis/review.md) are useful for the changing reach of daughters, overlap of adjacent sprays, grain direction and spacing between exposed flakes. The young tree now reuses the existing bark and moss maps from the mature specimen. The raised paper, openings and shadowed creases belong to the geometry.

## Process

Rows show Gynoxys 4477 and 8270 across the top, then Polylepis 3907 and 7700 across the bottom. The first column is the walk and the second the wild variant. The numbered WebGL plates use a common orthographic camera, warm key and pale hemisphere with the game's own decoder. Plates marked CPU are quick intermediate rasterisations of the same GLBs with a local triangle rasterizer, approximate lighting and no antialiasing. They test form, never performance or precise shading.

| Pass | Reading and response |
| --- | --- |
| [00](O00-habit.webp) | The [old tips](O00-tip.webp) have tiny uniformly flat stars and isolated triples with an empty gap where the rachis belongs. A broad, nearly bare Polylepis has exposed [straight tubular bases](O00-base.webp) and branch ends. One low shoot on 3907 already descends below the nominal ground. |
| 01 CPU | Reconstruct the centre of each pair of internode rings. Sweep the new stem through those centres with a transported basis. Attach the three leaflets by their original rachis positions. Taper improves, but from the trail there is almost no crown. |
| [02 CPU](cpu02-outer.webp) | Add six short laterals to the last two intervals of each terminal shoot. Ground them on the existing axis. Distinct tufts appear, still too far apart. |
| [03 CPU](cpu03-edge.webp) | Spread smaller, more frequent axillary groups through the third interval as well. Roll both faces of Gynoxys leaves into the same rim. The silver side improves separation, but a sharp diamond dominates several secondary leaves. |
| 04 | Replace the stars with raised discs and eight toothed rays. Fit rust-coloured plates to actual trunk triangles. The flakes sit too close to the old wood, and the broad shrub crosses the 16-bit index boundary. |
| 05 CPU | Join leaf fans at the apex and base. Add short opposite pairs at a fraction of the flowering nodes. The first attempt exceeds the budget at 73,788 triangles. Sparser emerging buds bring it under the limit. |
| 06 CPU | Widen the terminal leaflet, split selected branches and return light to the outer foliage. The first exposed root collars look like claws. |
| 07 | Relax the knees of the roots, return them to ground earlier, increase relief on the large wood and group muted moss among the lifts. The [tissue plate](O07-tissue.webp) isolates short sections by placing the far plane 12.9 cm behind the subject. The cut edges here are deliberate. |
| 08 | Keep the two leaf faces separate through the petiole and tip, repair the face winding where a triangular end meets a folded blade, and render with the actual inspection material's smooth per-patch normals. Compare the [second direction](O08-cross.webp), working tips, outer branches, stem bases and [isolated tissue](O08-tissue.webp). |
| [09](focus.webp) | Test through the walk after changing focus. At maximum zoom the original aim passed below the flower heads and into the nearest Polylepis foliage. Raising the shrub aim to 82% of its height and lowering the tree aim to 36% restores the subjects. |
| [10 CPU](cpu10-tip.webp) | A later test separated lateral leaflet bases and gave each five vertices. Shapes improve under a lens, but there is too much exposed twig in the [whole form](cpu10-habit.webp). Keep the denser canopy of 08. |
| [11 CPU](cpu11-base.webp) | The walk shows the exposed second-order limbs more prominently than the root collar. Redistribute the lifted bark over the [lower forks](cpu11-outer.webp) and spend fewer sections on the shorter papers. Keep the upright axis and compact shoot pattern from 08. In the live view, the split across the centre of the photograph now carries dry lifts and green patches. |

## Second look at the young tree

The [565 m photograph from 11](O11-walk-polylepis-3d-4.jpg) exposed a weakness missed in the whole-plant views. The main fork and its daughters nearly fill the photograph, yet their sides are flat fields of paint. The following comparisons use [one perspective rig](../bark.mjs) and the actual decoder and material. Upper left approximates the walk, upper right looks past the leaves to the fork at 48 cm. Below are a side angle on 3907 and the other seed, 7700. The background is neutral and the tree is deliberately visible below ground.

| Pass | Observed result |
| --- | --- |
| [11](O11-bark.webp) | At this distance the short paper marks float visually against flat bark and the branch on the right takes a square turn. |
| 12 | Wrap two frequencies of the mature tree's grain over each shoot following the direction of growth. Break the grain at lifted flakes and restore continuous normals at the texture seam. Texture improves, the elbow remains. |
| 13 | Reconstruct a curve through each original node using the parent direction as the starting tangent. Vary the width around each collar and the lobes of each cross section. The right-hand elbow softens. Against the more believable fork the nearest leaflets look like squares. |
| 14 | Run narrow rifts up the trunk and daughters. Sample the actual two triangles of each section to place a shadowed split, amber inner layer and curled lip at the right depth. Long pale openings catch the light. The same number on the upper shoots would crowd the finer branchwork. |
| 15 | Thin out the upper rifts and use those sections for folded blades and a pale underside in the low crown. The shaft and lateral veins read, but the outlines are angular. A fixed elevation leaves very little detail on the taller seed. |
| 16 | Add fine marginal teeth and round the corners between the blade sections. Rank the lowest visible sprays independently on each tree. The close view improves. The live composition still shows square leaves at the upper left. |
| [17](O17-bark.webp) | Keep the same triangle count and rank the 505 nearest three-leaflet sprays around a horizontal circle below the crown. Rotating past the trunk can expose individual leaflets around either side. The low group by the bark stays detailed while the upper-left group now receives the same treatment. |

The [shared material extension](../../../../../cajas-expedition/experiments/flight/js/optical-trees.js) uses one strip record per surface. A positive third coordinate distinguishes closed wood from open flakes and splits, a negative one marks a folded blade and zero leaves the surface untouched. The strips expand only for a requested young tree. The subsequent flowering plants share the existing inspection material and receive a neutral attribute. The shader chains the current wind and lighting setup. No additional texture download is needed.

## In the actual walk

The [focus comparison](focus.webp) shows both stops after four clicks of the plus button. The top row uses the earlier aim, the bottom the adjusted aim. The checks used a fresh local test profile on each run, with two photographs per profile. The two entries appeared as Gynoxys and Polylepis, and both inspection GLBs loaded through the regular game requests.

[Flower heads at 444 m](O09-walk-gynoxys-corymbs-4.jpg) · [Earlier bark](O11-walk-polylepis-3d-4.jpg) · [Revised bark at 565 m](O17-walk-polylepis-3d-4.jpg)

A separate three-photo check switched directly from the young tree to [Gynoxys and Epidendrum](handoff.webp) on the same page. Both kept their own colours. All three records returned the requested plant IDs.

## Checks and costs

The [generator](../../../../scripts/plant_lsystem3d_trees.mjs) consumes the original grammar's draws for each named surface. The [builder](../../../../../cajas-expedition/tools/build-naturalist-trees.mjs) checks both main and companion GLBs byte for byte and verifies the full ordered sequence of 1,158 frames and organ parameters before writing the four dedicated files. Additional buds and root relief follow separate seeded streams.

| Subject | Seed | Original triangles | Close triangles | Close bytes | Retained frames |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gynoxys | 4477 | 18,720 | 69,946 | 1,731,076 | 556 |
| Gynoxys | 8270 | 15,912 | 59,250 | 1,465,700 | 476 |
| Polylepis | 3907 | 9,432 | 112,870 | 3,837,604 | 71 |
| Polylepis | 7700 | 7,380 | 93,839 | 3,157,464 | 55 |

Only one specimen is promoted at a time in each view. The ordinary model retains placement, recorded identity, animal landing points and camera bounds. [Decoder tests](../../../../../cajas-expedition/experiments/flight/tests/naturalist-trees-optics.test.mjs) exercise the paired variants, finite geometry and manifest. The six Gynoxys landing points are within 2.43 mm of a surface. A small crown branch can extend a few centimetres outside the previous envelope. All original tuft centres remain on their old axes. The low 3907 shoot still passes through the ground. Changing its emergence would mean changing the original botanical plan.

The small tree retains its open crown. At extreme magnification, the higher secondary leaves still have straight edges and some finer forks meet sharply. The main branches now carry real curled edges, but the youngest shoots do not have the complex coverage and fine fissures of the mature stage 34 tree. The Gynoxys disc also simplifies the individual tubes and filaments. The walk check used desktop Chrome on the local build.

## Reproduce

From Cajas, with Taller in the adjacent directory, verify the existing files or write previews into a new folder.

```sh
node tools/build-naturalist-trees.mjs --check
node tools/build-naturalist-trees.mjs --out /tmp/woody-forms
node --test experiments/flight/tests/naturalist-trees-optics.test.mjs
```

From Taller, use the same Chrome and Playwright settings as the [main tree studies](../README.md). The label 00 reads the canonical assets. The other labels read the generated files. The optional last argument can name an alternate input folder. The original optical rig tests the vertex-colour geometry alone. Use the bark rig for the additional grain and leaf shader. Earlier trials are recorded as images.

```sh
cd lab/naturalist/trees
node optical.mjs 00 /tmp/tree-check habit,cross,base,tip
node optical.mjs current /tmp/tree-check habit,cross,base,tip,tissue,outer /tmp/woody-forms
node bark.mjs current /tmp/tree-check
node ../plants/walk.mjs current-walk polylepis-3d,gynoxys-corymbs,epidendrum-canes /tmp/tree-check
```
