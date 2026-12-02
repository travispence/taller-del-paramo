# Polylepis terminal forks and foliage

[Stage 34 at the comparison camera](../../lab/polylepis.html?stage=34&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90&ref=reclining) · [Stage 37 terminal spray study](../../lab/polylepis.html?stage=37&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90&ref=reclining) · [Stage 37 structure view](../../lab/polylepis.html?stage=37&seed=5113&habit=zigzag&age=0.19&exposure=0.51&yaw=90&view=structure)

![Four matching close views of the crown and branching wood on seed 5113, labeled by stage](renders/37-forks/elbow-5113-comparison.jpg)

[Field photo 5](references/field-05.webp) shows uneven foliage spreading beside ascending twigs, short overlapping sprays and comparatively large gaps between major limbs. [Field photo 1](references/field-01.webp) also shows denser rounded crowns. The two photographs guide forms and scale. Individual fine forks are too small and overlapping to measure their dimensions or identify the plant to species from these frames.

## Findings

| Stage | Change | Review |
| --- | --- | --- |
| 35 | A short daughter forks from some long fine twigs. Radius is shared at the node, and the lobe count stays fixed. | The young elbowed 5113 keeps open lower limbs. Its main crown and isolated left clump still read almost the same. Use as a structure trial. |
| 36 | The first lobe of a very short twig moves onto the distal part of its parent. Several lobes shrink. | Upper crowns read more thinly, but the small left tuft on 5113 remains round and the upper centre exposes too much bare wood. The woodland edge also loses some density. Reject the treatment. |
| 37 | Oversized lobes on short fine twigs keep their spray count and distribute shoots along up to 44 cm of connected wood. The tile profile becomes narrower and longer on those sprays. | The left quarter-turn tuft on 5113 reaches back toward the branch and has a less even margin. The high brush-shaped crowns remain, and the large windows stay legible. On young 8441 a separate small ball becomes a slanted shoulder. The 55 and 217 elbows retain their main openings. Accept as an opt-in study. |

Held-out seeds 15787 and 28019 retain their fixture-specific openings, trunk contacts and main crown envelope from the front and at a quarter turn. On 15787 the narrow foliage next to the climbing scaffold spreads along that scaffold. On 28019 the low arch and distinct crowns on either end still read from both viewpoints. The woodland trail entrance and edge do not show the general thinning seen in 36. At woodland distance the difference is small, and several upper clusters still look round at specimen scale. Stage 34 remains selected in `best.json` and in the downstream forest. This review does not assign a new full resemblance score.

## Reproduce

Run the Taller server, then capture from the checkout root. The preset fixes 5113, 55, 8441, 217, 28, two holdouts, two stand views, and the comparison photo. `PLAYWRIGHT_MODULE` and `CHROME_CHANNEL` can point to an existing browser installation. The saved crop uses only generated frames from the 5113 quarter turn.

```sh
node experiments/polylepis/run-iteration.mjs 34 35 36 37 --preset forks --out /tmp/polylepis-forks --url http://127.0.0.1:8788
```

Seven specimens were checked at seven earlier stages against the pretrial code. Woody coordinates, lobe values and spray geometry matched. The six stage 34 comparison JPEGs were also byte-identical before and after the changes in the same Chrome session environment. Stages 35–37 share fork geometry. New axes meet the parent at an existing node, their daughter radii fit inside the parent cross section, and their total lobe counts match stage 34. In stage 37, 26 of 114 lobes follow the extended wood on 5113, 138 of 474 on held-out 15787, and 75 of 550 on held-out 28019.

## Rendering cost

These are median milliseconds per complete Canvas render with pixel readback in headless Chrome 158 on this Mac. The stages were interleaved at each viewpoint, with five measured renders after two warm-up renders. The woodland and edge readings varied substantially within each stage. These timings do not measure interaction latency or the separate Three.js renderer.

| Fixed view, 840 × 620 | 34 | 35 | 36 | 37 |
| --- | ---: | ---: | ---: | ---: |
| 5113 · quarter turn | 79 | 75 | 77 | 78 |
| 28 · reclining front | 179 | 182 | 175 | 180 |
| 405879763 · trail entrance | 1121 | 1110 | 1139 | 1140 |
| 10961 · woodland edge | 685 | 682 | 632 | 809 |

The final edge median rose by roughly 18%. The five readings overlap the selected stage's range, so this warrants remeasurement before any default change. The candidate link and return to the selected stage were verified on desktop and phone layouts, including the structure view.
