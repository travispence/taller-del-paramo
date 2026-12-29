# At the stream · Tililín and the Zurucucho robber frog

[Visit the real game](http://127.0.0.1:8796/experiments/flight/?watch=llaviucu-valley&site=stream) · [Examine the host](http://127.0.0.1:8796/lab/naturalist/?id=plant:piper&mode=seeds) · [Examine the frog](http://127.0.0.1:8796/lab/naturalist/?id=zurucucho-frog&mode=compare)

[Herbario Azuay 8594](https://herbario.uazuay.edu.ec/muestras/piper-andreanum-8594) indexes *Piper andreanum* at Llaviucu. An [Ecuadorian account, species 9 on pp. 580–581](https://revistadigital.uce.edu.ec/index.php/anales/article/download/6291/7667/34881#page=14) describes a scrambling shrub, leaves to about 13 × 5 cm, a slightly asymmetric base, a drawn-out tip, a rough upper face, a softer underside and about twelve lateral veins to either side. A 6–7 mm petiole sits opposite a short stalk with a blunt cylindrical spike. The account concerns collections farther north. It supplies a morphological reference, not measurements taken at this bend of the stream. Compare the [FONAG riparian guide](https://www.fonag.org.ec/web/wp-content/uploads/2024/06/Guia-practica-de-identificacion-de-plantas-de-ribera.pdf#page=18).

For the frog see the [PUCE diagnosis](https://biowebecuador.azurewebsites.net/faunaweb/amphibiaweb/FichaEspecie/Pristimantis%20w-nigrum) and [amphibian evidence](../field-evidence.md). The visit to this particular leaf, pose, weight on the blade, precise leaf ages, angles and weathering are invented for the game.

## Following a foot to the ground

| Trial | Field observation |
| --- | --- |
| [00 · earlier study](../plants/15-field-piper-24.jpg) | Tubular veins once poked through the digits. The [leaf grid](../plants/README.md) and [frog](../small/visits/README.md) share the contact surface. |
| [01 · 6×](01-leaf.webp) and [24×](01-ribs.webp) | Fine venation drawn along the actual secondary curves. The leaf was 315 × 194 mm and read as a large shield. |
| [02 · 24×](02-lip.webp) | Rotate the blade beneath the existing frog. The animal keeps its world heading and placement. The footprint of the eighteen discs spans roughly 34 mm across the new vein. Set the occupied blade to 130 × 50 mm, adjust the contact slope and refit the shade. The distances were right but the camera broke the edge and the midrib. |
| [03 · same camera](03-lip.webp) | At x = 10,624 m an ordinary 32-bit float steps by 0.977 mm. The shader added these fine vertices to the full world position before returning to camera space. Translate each inspected batch at its first stem and supply short offsets to the GPU. The contact reads cleanly at precisely the same triangle and draw counts. |

![Same geometry before and after moving the origin to the plant](precision.webp)

## The rest of the shrub

| Pass | What changed in the pictures |
| --- | --- |
| [04](04-axis.webp) | Give the supporting leaf a petiole. Replace the large neighbouring foliage with alternate, tapered blades. A long bowed axis looks like a handle under the animal. |
| [05](05-axis.webp) | Follow a sequence of shortening internodes from the older stem. Model raised nodes, two blunt spikes with separate bracts and the attachment of each blade. The surrounding leaves have a distinct base, arch and twist. The low dawn background is still nearly black. |
| [06](06-relief.webp) | Compare the same early visit before and after adding a little skylight in deep ridge shadow. Restrict it by distance and forest cover and let rock exposure and the existing contact shadow attenuate it. A close turf sample helps read what lies between the stems. |
| [07](07-speckle.webp) | Let the highlight fall along one side of a secondary vein. Vary the enclosing mesh of small veins. The [second plant](07-spots.webp) has a leaf cutting across the support. |
| [08](08-space.webp) | Raise the descending crown shoot and turn the last lateral blade to the outside of the bend. The [same seeds](08-edge.webp) show a clear gap but the weathering repeats. |
| [09](09-edge.webp) | Vary the depth of weathering, spacing and curvature of the veins, asymmetry at the base, ripple near the edge and curl beyond the feet. The [24× blade](09-leaf.webp) keeps its crease. |
| [10](10-bud.webp) | Stagger the two sides. Fold a growing tip into the last swollen node. Root fine hairs along the short curved petiole. The crease breaks into a dotted line in an oblique view. |
| [11](11-midrib.webp) | Replace the bright line at the centre vertices with a filtered rib in tissue coordinates. Keep the bold approximation on distant forms. Move the other high-detail blades with the wind from their own hinges. Keep the animal's support still. [Alternate angle](11-stalk.webp). |

![Frog and stem through the field camera at 12×](11-leaf.webp)

[6×](11-shrub.webp) · [24×](11-frog.webp) · [Two discoveries in one exposure](11-photo.jpg)

## Repeating the checks

Open the stream stop, press **P** and turn the lens towards the small brown animal. Look at the near toes as the frog raises its head. In the [workshop](http://127.0.0.1:8796/lab/naturalist/?id=plant:piper&mode=seeds) compare seeds 155 and 526. Select the perch and turn the leaf nearly edge-on.

From Cajas, run `PIPER_SEEDS=1024 node --test experiments/flight/tests/naturalist-piper.test.mjs`. A conservative 83 × 44 × 39 mm space above and around the occupied blade intersected another leaf or stem on 95 of the first 320 shrubs. It remained clear in all 1,024 final trials at inspection detail. This is a clearance check against the static model. In a separate pair of 6× and 24× field exposures, moving only the foliar wind clock from 0.21 to 2.7 s left the central 129 × 111 pixels over the frog unchanged. In reduced motion the full frames matched.

`llaviucu-flora.test.mjs` probes 119 points across the rotated blade at both approach levels. `naturalist-plants.test.mjs` checks 77 heights at inspection detail. `naturalist-small-visits.test.mjs` fits the eighteen discs on the real triangles for two frog seeds. Their placement assumes this oblique pose.

The shrub uses 100, 890, 4,034 and 19,154 triangles in its four forms, one draw in the bench. The distant form intentionally drops most lateral blades. The highest has individually modelled bracts and petiole hairs. At 24× the oldest shoot still bends abruptly through two joints, and some very fine features disappear in the shallow focus. The green shoot is an inferred growth stage.
