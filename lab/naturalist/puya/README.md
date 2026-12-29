# Achupilla · Puya clava-herculis

[Open both Estrellascocha plants](http://127.0.0.1:8796/lab/naturalist/?id=study:puya) · [Botanical walk](http://127.0.0.1:8796/experiments/flight/botanical/index.html?plant=puya-clava-herculis) · [Metaltail study](http://127.0.0.1:8796/experiments/flight/?watch=puya) · [Field encounter](http://127.0.0.1:8796/experiments/flight/?watch=puya-field)

The [Patoquinoas voucher](https://herbario.uazuay.edu.ec/muestras/puya-clavaherculis-8522) records a leathery rosette with black marginal spines, a metre-long scape, white-haired bracts and a blue-green corolla. [Flora del páramo del Cajas, p. 27](https://dspace.uazuay.edu.ec/bitstream/datos/8786/1/uazuay_LibroFloradelParamodelCajas.pdf#page=27) gives dimensions up to 1.5 m tall overall, a metre across at the base and flowers up to 25 mm long, with yellow-orange stamens. [Plantas del Parque Nacional Cajas](https://www.mobot.org/MOBOT/research/paramo/pdf/GuiaPlantas.pdf#page=67) records hummingbird visits and spectacled bear feeding. The [field photograph](../../../examples/plants/puya-clava-herculis/reference.webp) shows off-white curls, dark points rising from the wool, narrow gaps around the individual blue flowers and a taper at the top of the head.

I used the [original study](../../../experiments/puya/README.md) and these observations to choose where to spend close-up detail. Three separate petals, six filaments and a central style are a genus-informed reconstruction. [Zizka and colleagues](https://plants.sdsu.edu/chile/pdfs/Zizka_etal2013-Puya-Bromeliac.pdf) provide comparative morphology from Chile. Dimensions and colour of those other species were not transferred here. Fiber curvature, gland and anther contours, individual flower timing, weathering, growth pressure and the path of a feeding metaltail are simulated. No new reference image was copied into a material.

## Read the plates

The two columns in a plant plate show different seeds. Top row uses warm direct light. The bottom row looks from the other side, with stronger diffuse sky. The camera and light for each cell stay fixed across versions. The walk models use 2611 and 6404. The Estrellascocha models use 2611 and 7319 with a different reproductive grammar. Each feeding plate has one row per plant and one column per target. The motion, mouths and contact criterion are fixed. Changes to the optical study camera are identified below.

| Pass | Images | Finding |
| --- | --- | --- |
| 00 | [Whole plant](00-habit.webp) · [walk spike](00-head.webp) · [Estrellascocha](00-spike.webp) · [leaf](00-leaf.webp) · [flower](00-flower.webp) · [visits](00-watch.webp) | Two separate compact head constructions. The basal leaves have a good silhouette, with little evidence of the dark marginal teeth. The feeding plant already carries many fine strands. |
| 01 | Leaf · raw flower · spike | Roll the leaf along its midrib, shrivel spent tips and grow individual backwards hooks. Fit separate petals and stamens to the authored lip. Without the fiber shader, the strips look like opaque curtains. |
| 02 | Tufts · tube | Eight drawn variations on a shared 640 px sheet give the strips fine tips. Looking from underneath exposes a bare central stalk. |
| 03 | Sheaths · visit failure | The turtle takes the width of a branch as its diameter. Some outward moves reach past the surface. Grow a flared sheath from inside the stalk to every bract. The denser form blocks three visit angles. |
| 04 | Openings · visits | Bend neighbouring locks around all open flowers in plant space. Adjust close profile directions for the new tube. The compact study keeps its original angles. |
| 05 | Contact light · [leaf folds](05-leaf.webp) | Twenty-four surrounding depth images at bake time separate layers and shade the leaf sheath. From a distance the head still resembles a pile of sharp scales. |
| 06 | Fuller crown · hidden mouths | Drape extra twisting locks from the lateral edges. They hide five contact points. Rejected. |
| 07 | Separated lips · visit check | Include the whole bract in the aperture calculation. Match the actual advance into the flower from each of the two grammars. Still too dense. |
| 08 | Side · visits | Narrow the hood and clumps, shorten their reach and solve for strip width at each station. All six contacts visible. Some locks still look coarse. |
| 09 | Curled wool · [on the walk](09-walk.jpg) | Add loose looping hairs around a waved core, vary the silhouette along the bundle, and preserve underlying shadow. |
| 10 | Rims · walk spike | The hood itself carries a narrow brown rib and a frayed edge. Unbroken blue petals and dark angular flower bases now stand out. |
| 11 | Stamens · overlap | Wrap the base in three sepals, separate the anthers and give the perianth a rounded opening. One lip now blocks a side view. |
| 12 | [Walk habit](12-habit.webp) · [spike](12-spike.webp) · [flower](12-flower.webp) · [feeding](12-watch.webp) | Close the bottom of the flower, simplify the small lower sheaths and hidden tubes. On seed 2611 move the third optical profile from 15° / 22° to 20° / 25°. Verify the moving bill from all six profiles. |

### Preserve the contact

Keep the old random draws, even when the old sliver never reaches the screen. The drawing stream once chose the next open flower. The replacement [surface observer](../../../scripts/plant_lsystem3d_puya.mjs) gets independent streams for the rosette, bract and flower. The [baker](../../../../cajas-expedition/tools/build-naturalist-puya.mjs) reconstructs four original files byte for byte, then matches all 100 open flower positions and orientations. The two Estrellascocha plants also match the in-game visit JSON. The original position and dimensions drive gameplay and coarse views.

The threaded openings are physical geometry. A ray beginning 2 mm from the animated bill must leave the flower without hitting any bract, fiber strip or wing. The [regression](../../../../cajas-expedition/experiments/flight/tests/naturalist-puya.test.mjs) checks the moving plant, each target and compact fallback. In the plate renderer the four samples per target are 221, 234, 249 and 260 at 60 samples per second.

### Rebuild and inspect

```sh
cd ~/Projects/cajas-expedition
node tools/build-naturalist-puya.mjs --check
node --test experiments/flight/tests/{naturalist-puya,close-ups}.test.mjs
cd ../taller-del-paramo
node lab/naturalist/puya/render.mjs current spike,flower,head,habit,leaf,watch /tmp/puya-review
```

Remove `--check` only to replace these four optional bakes. The default compact controls stay in the original locations. Set `PLAYWRIGHT_MODULE` to the local installation for the browser checks if needed. Assumes the workshop server is running. Pass `00` as the render label to read the historical models and shaders from Git. For an uninstalled trial, append an alternative bake directory to the capture command.

One inspection mesh uses a single material. The Estrellascocha heads have 68,430 and 73,010 triangles. The two walk plants have 84,906 and 86,980. Most hair comes from the sheet, with the outer contour carried by true curved strips. A grazing view can still reveal a flat strip. A single flower can disappear behind a neighbour from an arbitrary direction. The interactive study guarantees clear views at the six authored visits only.

