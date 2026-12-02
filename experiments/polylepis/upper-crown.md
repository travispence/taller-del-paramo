# Polylepis upper crown

[Selected stage 34](../../lab/polylepis.html?stage=34&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90) · [Terminal spray stage 37](../../lab/polylepis.html?stage=37&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90) · [Upper crown stage 39](../../lab/polylepis.html?stage=39&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90&ref=reclining)

![Matching quarter-turn crops of seed 5113 at stages 34, 36, 37, 38 and 39](renders/39-forks/elbow-5113-upper-crown.jpg)

[Field photo 5](references/field-05.webp) shows upper crowns with irregular, inclined tips above large openings. [Field photo 1](references/field-01.webp) also shows rounded foliage in the rear. Preserve some round mass and the visible branch shoulders. These images cannot resolve individual spray measurements or identify the foliage to species.

| Stage | Trial | Review |
| --- | --- | --- |
| 38 | Spread each eligible upper spray along its woody heading and compress its vertical contour. | The upper-left crown on 5113 is wider, but the top two clumps form a horizontal shelf. Seed 55 and the held-out leaning tree 15787 show related flattening. Reject this treatment. |
| 39 | Vary the spread by branch, incline the sprays with the support and compress the lower part less. | On both 5113 bearings the upper-left clump reads as a smaller inclined fan. In the quarter turn its outer edge rises beside the stem. The upper-right crown is still rounded. The leafy shoulders remain at the fork and under the high clumps, reducing the pronounced bare interval seen in 36. Accept as opt-in. |

Held-out 15787 keeps its diagonal scaffold and open lower fork. Its right crown gains a slant in the front view and stays full at a quarter turn. Held-out 28019 keeps the low arch, distinct crowns and opening under the beam at both bearings. The wider trail entrance and woodland edge retain the overlapping canopies seen in 37. The difference is smaller at woodland distance. Seed 28 remains the workshop's selected specimen at stage 34. This trial does not assign a new resemblance score.

## Reproduce

The [fixed fork preset](presets/forks.json) supplies both 5113 bearings, its structure view, the 55 and 217 elbows, young 8441, selected 28, two held-out pairs and the trail and edge cameras. From the checkout root, open the running Taller workshop and capture the same render settings at each stage.

```sh
node experiments/polylepis/run-iteration.mjs 34 36 37 38 39 --preset forks --out /tmp/polylepis-upper --url http://127.0.0.1:8788
node experiments/polylepis/run-iteration.mjs 37 38 39 --preset forks --time-forks --out /tmp/polylepis-upper --url http://127.0.0.1:8788
```

The saved crop uses the generated `elbow-5113.jpg` captures, at `445x410+198+8` in source pixels. Stages 38 and 39 keep the tree axes, all lobe counts and each spray's start position from stage 37. Sapling 5113 has 80 of 114 upper lobes reshaped. The held-out trees have 123 of 474 and 249 of 550, respectively. Seven specimens reproduced their woody coordinates, lobe values and shoot positions at eight earlier stages. Twelve new stage 34 and stage 37 captures matched the corresponding earlier JPEGs byte for byte. The stage 39 link and structure view opened in desktop and phone layouts. The optional Three.js woodland renderer also displayed the stage 39 tree mesh.

## Rendering cost

Median milliseconds for a complete 840 × 620 Canvas render plus pixel readback in headless Chrome on the same Mac. Stages were interleaved at each viewpoint. Each median uses five renders after two warm-ups. The sample ranges overlap for both candidates at all four viewpoints, so they do not establish a speed change. The timings do not measure live interaction or Three.js. [Raw samples](renders/39-forks/forks-timings.json)

| View | 37 | 38 | 39 |
| --- | ---: | ---: | ---: |
| 5113 · quarter turn | 54 | 54 | 51 |
| 28 · reclining front | 115 | 118 | 123 |
| 405879763 · trail entrance | 777 | 819 | 727 |
| 10961 · woodland edge | 663 | 753 | 702 |
