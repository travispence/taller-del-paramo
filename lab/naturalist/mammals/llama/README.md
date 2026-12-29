# A grazing llama on the Luspa hillside

[Main mammal study](../README.md) · [Fixed 6× field clip](14-luspa-1.mp4) · [Brown llama at 6× and 24×](07-luspa-0.webp) · [White llama at 6× and 24×](12-luspa-1.webp) · [Three coats](06-crown.webp)

![The standing llama lowers its head, feeds among the flowers, raises its head and walks past the herd](12-luspa-1.webp)

The fixed clip holds a 6× frame through the full visit, recorded silently at 15 fps. The field sequence uses the existing Luspa herd in the local game. The clock and random seed are fixed. A private test calls the wildlife lab's graze, alert and walk requests. The camera starts 21 m from the animal. The labelled sheets follow the subject, showing simulated time, zoom, action and the distance from the mouth attachment to sampled ground. Individual grass blades and petals have their own heights.

[Same bearing before](00-luspa-0.webp) · After. The original foreground stalk and a rise in the ground hide most of the brown animal's mouth. At the four 12× grazing frames its mouth clearance changed from 138–167 mm to 63–77 mm. Moving round to the [other side](07-luspa-0.webp) reveals the lip, ears and feet. Both camera positions leave the terrain and animal alone. [Brown measurements](06-luspa-0.json) · [White measurements](12-luspa-1.json). Both runs start with the same three herd members. Neighbours can take different actions as their assets finish loading.

## What changed under the coat

Trial 00 here starts with the first fitted fleece. See the [original low-poly animal](../old-00-body.webp) for the starting point of the wider project.

| Trial | Inspection | Decision |
|---|---|---|
| 00–01 | [Walk before](00-walk.webp) · [Walk now](12-walk.webp) | The CC0 Walk tracks hold their last pose from 32/24 s to 64/24 s. The animal kept travelling. Loop just the moving section on a per-instance clip and drive the phase from path length. |
| 02 | [Original fold](00-graze.webp) · First reach | The muzzle was tucked against the forelegs. Transfer some weight forward, settle the brisket and extend the neck. Use the terrain sample below the muzzle to finish the reach. Move the shoulder bone itself so the mouth marker stays on the lip. |
| 03–04 | [First eyes and darker muzzle](03-faces.webp) · [Original lips](00-lips.webp) · [Moving lips](11-lips.webp) | A solid black muzzle lost the mouth in shade. Keep a warm dark face, broaden the nostril, add a fold around the moving lids and recess the rail between two soft lips. Transfer the chew to the chin, sideways as well as down. |
| 05–06 | [Early hanging fleece](05-slope.webp) · [Revised](06-variety.webp) · [Ear and brow profiles](06-crown.webp) | The first locks made a spiky fringe. Shorten the longest ends and lengthen the shell coat underneath. Each root follows a triangle of the animated trunk. Leave these ends out of the repeated shell draws. |
| 11–12 | [Braking](12-stop.webp) · [Forefoot reach](11-graze.webp) · [Slow downhill](12-slow.webp) · [Toes](12-feet.webp) | A stance pad jumped 39 cm as speed hit zero. Finish the last step before bracing. A regression caught a second overlap with only one supporting foot. Settle one side and then its partner. At slow speed the original pelvis was static, so carry the body over the supporting flank. |

[Earlier film with a sharp turn](12-luspa-1.mp4) · [Final forward walk](14-luspa-1.mp4) · [Half turn on the test slope](14-turn.webp). The final correction predicts the midpoint of stance on a circular path. The outside pad gets a shorter time on the ground to avoid trailing behind the pelvis on tight turns. The films use the same herd and view. The wildlife manager chose different walking targets between runs, so use the measured path below for a matched comparison.

The [walking study](https://onlinelibrary.wiley.com/doi/10.1111/j.1469-7998.2010.00739.x) reports mean llama speed 1.13 m/s, stride 1.18 m and a mean 10% lag between same-side limbs. Those values guided the centre of the gait curve. Stride length varies with speed. At 1.13 m/s the model uses a slightly longer support phase of about 62.5% against the study's mean 58.9%. Step height, braking, turn limits, sway and chewing timing are simulations.

The [Ingapirca grazing photograph](https://commons.wikimedia.org/wiki/File:Llama_in_Ecuador.jpg) helped place the head well forward of the chest, put one forefoot behind the other and break up the hanging fleece. The [side close-up](https://commons.wikimedia.org/wiki/File:Llama_face_closeup.jpg) and [Cafayate portrait](https://commons.wikimedia.org/wiki/File:Llama_closeup.jpg) informed the soft split lip, eyebrow, forelock and patch boundaries. See also [Animal Diversity Web](https://animaldiversity.org/accounts/Lama_glama/). Reference images remain external. The model keeps the Quaternius CC0 glTF, the Cajas procedural skin and the MIT procedural-animals coat and eyes.

## Measured contact

The [probe](../llama-track.mjs) advances the real visual at 60 Hz on a plane or an uneven slope with 8.7% cross grade and 21 mm sinusoidal relief. A foot is counted in contact if its lowest submitted vertex is within 5 mm of ground. For consecutive contacts the horizontal displacement is measured at the same pad vertex chosen at rest. This includes toe roll. It is a check of visible slip rather than ground reaction force. [Before](00-track.jsonl) · [After](14-track.jsonl)

| Path | Median drift before → after, mm/frame | 95th percentile before → after | Minimum supports after |
|---|---:|---:|---:|
| 1 m/s uphill, 13.5% | 16.77 → 0.01 | 30.37 → 0.23 | 2 |
| 0.37 m/s downhill, 16% | 6.00 → 0.00 | 10.36 → 0.08 | 2 |
| 0.59 m/s on level ground | 9.83 → 0.00 | 18.04 → 0.03 | 2 |
| Turning at 0.59 rad/s | 13.35 → 0.47 | 19.43 → 0.75 | 2 |

The [intermediate turn](12-track.jsonl) still had 4.23 mm/frame at the 95th percentile on the gentle bend. An additional check at the species' maximum turn rate of 2 rad/s gave 1.82, 3.55 and 8.56 mm/frame on the finished rig at 60, 30 and 15 Hz respectively. This tracks a vertex offset from the contact centre, so it moves with the rotation of the sole.

On the flat and both ±20% grazing slopes the lowest face vertices moved about 7–72 mm above the substrate over the settled part of the simulated bite. The rig has finite reach. Very steep ground, abrupt changes of heading and dense plants remain the difficult cases. A fast walk substitutes for running. The lip does not remove blades of grass.

## Adjacent subjects

**White-tailed deer.** The [doe, buck and fawn](00-muzzle.webp) all wore a ruler-straight white band. In the [páramo deer](https://commons.wikimedia.org/wiki/File:Venado_de_p%C3%A1ramo.jpg) and the [second frontal view](https://commons.wikimedia.org/wiki/File:Odocoileus_virginianus_ustus.jpg) the pale edge over the dark nose is much less conspicuous than the chin. A first narrow version hooked up at the mouth corners. [The retained rim](09-muzzle.webp) follows the bridge with a soft, broken margin. The pale lower jaw still has a blunt end.

**Bay horses.** [Original profiles](00-photo.webp) · [Longer outer fibres](07-mane.webp) · Comb and light · Overlong tips · [Shortening and curving the ends](10-mane.webp) · [Grazing](10-specimen.webp). Long shells alone left a dark, cropped outline. Use the existing skin weights of the lowest mane vertices for small bunches of loose hair. The [backlit close-up](https://commons.wikimedia.org/wiki/File:Horse-head-closeup-0A.jpg) and [forelock study](https://commons.wikimedia.org/wiki/File:Horse_close_up_face.jpg) are comparative references. The ends follow the neck, with no independent hair dynamics.

## Cost and repeatability

[6×, 12× and 24×](11-optics-current.webp) · [Run data](11-optics-current.json). On the isolated Chrome/Metal bench the 24× llama rose from 27,146 to 34,344 submitted triangles at 11 draws. The horse rose from 243,836 to 244,970 at eight draws, one more than before. Deer cost stayed at 361,180 and seven draws. Warm median times were 4.6, 7.7 and 7.6 ms respectively. First use took 60–69 ms for the first 6× frames, including compilation and readback. The [earlier cost table](../README.md#cost-under-a-long-lens) gives context. This run precedes the final pelvis and turning corrections. They change the movement of existing vertices and add some CPU work on bends. These are single-subject timings on this Mac under variable load.

Start the [local server](../../serve.mjs) for browser checks. Run the following from the parent mammals folder with Playwright and Chrome available. Output goes to a new review prefix. The field test accepts the herd slot and camera bearing in radians, with optional tighter framing or fixed video capture via FFmpeg.

```sh
node llama-track.mjs 60
node llama-track.mjs 60 2 turn
node llama-study.mjs review llama walk slow feet stop turn graze slope lips faces crown variety
node llama-field.mjs review 0 llama 2.39 detail
node llama-field.mjs review 1 llama .58 detail
node llama-field.mjs review 1 llama .58 motion
node legacy.mjs llama/review-deer deer:7,deer:24:buck,deer:11:fawn photo muzzle
node legacy.mjs llama/review-bay horse:39,horse:13,horse:27 mane specimen
node optics-cost.mjs llama/review llama,deer,horse current
```
