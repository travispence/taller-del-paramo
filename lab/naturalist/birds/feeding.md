# Feeding in the valley

At the Llaviucu [hanging flowers](http://127.0.0.1:8796/experiments/flight/?watch=llaviucu-valley&site=nectar) and [berry branches](http://127.0.0.1:8796/experiments/flight/?watch=llaviucu-valley&site=fruit), press P, choose 24× and leave the camera still. Watch the first five seconds after arriving. The field camera shows an initial feeding opportunity before the birds work other parts of the plant. A second look may find an empty flower or a different crown.

These field sequences record the bill and flower alignment pass. The [later study of the Miconia grip](grip/README.md) inspects the toucan’s feet during the same bite.

## The same camera through the visit

| Bird and motion | Control | Current |
| --- | --- | --- |
| Sword-bill | [Arrival to return](proofs/before-visit-nectar-normal.webp) | [Arrival to return](proofs/final-visit-nectar-normal.webp) |
| Sword-bill, reduced motion | [Same frames](proofs/before-visit-nectar-reduce.webp) | [Same frames](proofs/final-visit-nectar-reduce.webp) |
| Mountain-toucan | [Approach to toss](proofs/before-visit-fruit-normal.webp) | [Approach to toss](proofs/final-visit-fruit-normal.webp) |
| Mountain-toucan, reduced motion | [Same frames](proofs/before-visit-fruit-reduce.webp) | [Same frames](proofs/final-visit-fruit-reduce.webp) |

Each frame is the actual game canvas. The controls use this workshop’s /control/ build with the older wildlife and plants. Both sides have the same camera, time of day at each site, seed and quality settings. The reduced-motion run preceded a parallel forest revision. Foliage is denser in the later normal-motion frames. The perch and first contact point stayed fixed. Read the sheets left to right, then down. The clock starts with the first animation callback. Head positions, active flowers and the time of the first bite can differ between versions even when the camera is identical. The [measurements at these frames](proofs/feeding.tsv) use game coordinates in metres and distances in millimetres. The tube depth is the tip's projection along the stem from the opening. A negative value lies outside the flower. In the fruit study the gap is the distance from the upper hook to the **centre** of the berry, whose radius is 5.9 mm.

Across the complete sampled first bouts, the previous tip entered the tube by at most **4.5 mm**. The revised tip reached **66.0 mm**. The toucan’s closest approach to the berry centre changed from **8.14 mm** to **3.69 mm**. The revised hook was inside the berry radius from 2.792 to 3.417 seconds. The same comparisons held with reduced motion.

At the original 1280 × 800 resolution, compare the sword-bill [standing with the bill lifted](proofs/visit-nectar-29.webp) with [its crown near the stamens](proofs/visit-nectar-89.webp). Check the toucan [taking a berry](proofs/visit-fruit-73.webp) and [lifting a piece of pulp from the cluster](proofs/visit-fruit-92.webp).

## What changed

Earlier the sword-bill frequently turned its bill almost directly away from the visitor, leaving a short dark line. A blocky turn in the wooden support also obscured the feet and lower tail. A second problem was visible only in motion. The normal flight arc took the bird well above the entrance before it turned, and the probe barely passed the opening.

The previous toucan test used the target pose with a 10 mm tolerance. At full extension its tip was about 7.75 mm from the centre. In the running game the joints were still catching up when the bird pulled away. The first berry was small enough for both poses to miss.

* **36**. The revised twig meets the feet crosswise. The bird raises its bill to rest, [turns under the vine](proofs/36-turn.webp) and lifts along the tube. Nectar is debited once, during insertion. The toucan leans over two planted feet and brings back a dark fragment. The first pass still tucked the sword-bill tip among the stamens on withdrawal. The [fragment](proofs/36-morsel.webp) also looked precariously attached beneath a closed bill.
* **37**. The sword-bill now makes its turn below the flower, steadies about 42 mm outside the opening, probes twice within a single visit and clears the stamens before turning away. The toucan has a separate hinged lower mandible. Both cutting edges are part of the head mesh. The upper hook retains the measured endpoint and the lower jaw closes around a small fragment, then opens again as the bird lifts its head.
* **38**. In a longer simulation the first visit could end with the bird chasing insects for tens of seconds instead of carrying pollen onward. If a neighbouring flower has nectar, the bird now rests on its twig, then visits a different opening. All three use the same alignment and the longer transfers have a little more time to brake. The game still chooses later flights, lookouts and insect pursuits.

The [Llaviucu nesting report](https://revistas.usfq.edu.ec/index.php/reo/es/article/view/2598) documents the toucan and feeding locally. [Animal Diversity Web](https://animaldiversity.org/accounts/Andigena_hypoglauca/) describes its fruit diet. The [Ramphastidae account](https://www.harrisonsbirdfoods.com/wp-content/uploads/2024/03/1276-1283-Ch47-Ramphastidae.pdf#page=4) supports grasping with the tip and tipping back to swallow. Miconia here is an illustrative food, and the berry cluster remains on the tree. The small fragment follows a short animated path into the bill.

For flower fit, see the [Tacsonia study](https://pmc.ncbi.nlm.nih.gov/articles/PMC4213610/) and [the long-flowered guild](https://pmc.ncbi.nlm.nih.gov/articles/PMC6306261/). The flower and bird share an axis based on a 105 mm rise and a 34 mm setback. The tip follows a path about 3 mm to one side of the central column. Lateral variation at the far end of each tube is limited to 1.5 mm. These are illustrative poses and timings. The model does not calculate tissue contact, tongue extension or pollen on individual feathers. Reduced motion holds the fast hover stroke still and softens the glance and tail flick. A full-speed sequence recorded at 24 frames per second will alias the wingbeat.

## Reproduce the check

Start the [Naturalist server](../README.md), then run these commands from this directory with Node, desktop Chrome, Playwright and ImageMagick. Set PLAYWRIGHT_MODULE and BIRD_FONT if needed. Each call uses a fresh browser context. The harness fixes the seed at 82943 and sets a 24 Hz clock. It opens the stock game route, uses P and the stock zoom control, then reads the bill vertex and camera transforms. It does not set an animation state, move a plant or hide scenery.

```sh
for mode in normal reduce
do
  node feeding.mjs control nectar,fruit "$mode"
  node feeding.mjs candidate nectar,fruit "$mode"
done
node feeding-sheets.mjs /tmp/cajas-feeding candidate /tmp/cajas-feeding/plates
```

[Capture code](feeding.mjs) · [Comparison and camera checks](feeding-sheets.mjs) · [Main bird study](README.md)

Cajas tests in `experiments/flight/tests/naturalist-birds-feeding.test.mjs` step the running wildlife system at 10, 24 and 60 Hz. Other tests cover the subsequent flock, shelter, nectar, alarm and photo behaviours. The tests check geometry and events, independent of the artistic reading of the pictures.
