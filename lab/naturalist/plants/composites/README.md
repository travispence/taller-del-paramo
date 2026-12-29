# Inside the Llaviucu flower heads

[Plant bench](../README.md) · [Repeat the views](field.mjs)

At 24× the bee landed on a broad white polygon. The peripheral flowers looked like chips of the same material and the pale leaves behind them had sharp corners. Both species in the valley's composite generator showed that pattern. These are in-game comparisons from the same meadow, including the work on the visitor by the [small wildlife study](../../small/README.md). Background softness also changed between C12 and C14 as the shared camera evolved. Compare the focused flower heads to see the modelling differences.

![C00 · The old cream heads at the meadow stop](first.webp)

![C14 · Same 24× camera after separating the florets](visit.webp)

## Which flowers?

The valley records identify both plants to genus. For the cream spray I used the staminate heads of *Baccharis latifolia* as a regional analogue. The [Universidad del Azuay account, p. 106](https://dspace.uazuay.edu.ec/bitstream/datos/8784/1/Uazuay_Libro_GuiaArboles.pdf#page=53) describes 20–30 tube flowers with five reflexed lobes, fused anthers and dark, alternate leaves. Pistillate heads have much finer flowers. I kept a single flowering state. The small golden projections on the outer heads suggest anther tubes, while the main head leaves the mouths open for the bee.

For the gold spray I chose a radiate form of *Gynoxys*. [Trees and shrubs of the Andes of Ecuador](https://efloras.org/florataxon.aspx?flora_id=201&taxon_id=114358) describes both radiate and discoid forms, a single row of bracts, three teeth at a ray tip and opposite leaves with a woolly underside. I used the green bracts with brown tips and the contrast between disc and rays recorded in [Lewis 2536, Loja](https://www.aubot.dk/show_entry.php?CatalogNumber=G.P.Lewis2536). These choices illustrate regional forms. Neither an exact species identification nor a local pollination observation is implied.

## What changed in the lens

![C02 and C07 · Openings first, then foliage and flower depth](stages.webp)

- **C01–02** gave every disc floret a shadowed throat and a folded lip. The five rim vertices surround the exact existing target. A lower receptacle lets the individual tubes emerge. In the first WebGL pass the surrounding heads still looked like little cups with a uniform sawtooth border.
- **C03–07** traded hidden surfaces for petioles, arched midribs, two lateral nerves and a lightly toothed margin on upper *Baccharis* leaves. Broader, smooth-edged *Gynoxys* leaves get shorter towards a young lateral tip. I discarded a 42,000-triangle trial and fixed an index error between rows before the second field pass. The darker leaves separated the heads from the background. The branch cutting across the yellow flowers was now conspicuous.
- **C08–10** added a scattering of pale hairs, different heights of opening and tapered flower stalks. A lateral twig now bends around a nearby *Gynoxys* head. Its ends stay fixed and the leaf insertions follow its curve. In the crossing case the nearest centreline point moved from 21.2 to 64.8 mm from the flower centre.
- **C11–12** carried the juvenile leaf proportions through the walking levels. The bracts get broader shoulders and uneven rims, the shoot tips turn green and the support under each landing pad rises by 0.4 mm. All main and secondary flower stalks keep their endpoints.
- **C13–14** exposed a trade in the smallest flowers. The pointed tips on the side heads broke into bright spikes at 36×. Collapsing each floret's buried base to one point freed five triangles. I put one back into each lobe, curved its edge and varied the roll between heads. The same triangle count now carries a wider lip. I muted the bright midribs on distant shoots and raised the bracts around the sides of the heads.

![Same outer head at 36× in C12 and C14 · pointed tips then folded rims](rims.webp)

![Gynoxys at 24× · C00, C07 with the crossing shoot, then C14](gold.webp)

![C14 · 6×, 12×, a side view at 24× and a second angle in mist](meadow.webp)

![C00 and C14 · Another cluster, the sixth flower anchor, from the far side](rear.webp)

![C14 · Bee at the highest 36× stop](bee.webp)

## Contacts, cost and limits

Each of seven central heads has 25 flowers on a roughly 22 mm landing area. The smaller heads use nine flowers each. The size of the landing area, the spacing between heads and the probe trajectory come from the existing visit. The widths are tuned for that interaction. Floret counts outside the central head and the number of fine hairs are abbreviated. At 36× individual lobes retain visible straight edges and adjoining heads can still look evenly spaced. The pale leaf backs suggest colour contrast without individually modelled hairs.

The visit tests place all six feet at distinct rims and check two other flowers for probing. The plant tests measure all 525 rim centres across three seeds, check the 0.99 mm grasp radius against the edges, and test the lateral clearance at both close levels. A separate before-and-after comparison matched 896 flowering-axis and side-stalk endpoint pairs exactly, across seeds 155, 526, 6891 and 7701 at levels 2 and 3 for both plants. A further 64 seeds had finite geometry and valid indices throughout levels 1–3.

| Inspection model | Triangles before → now | Buffer bytes now | First build before → now | Warm build now |
| --- | ---: | ---: | ---: | ---: |
| Baccharis | 18,175 → 39,546 | 1,775,560 | 18.7 → 54.6 ms | 24.9 ms |
| Gynoxys | 17,489 → 39,784 | 1,753,844 | 15.9 → 51.7 ms | 22.6 ms |

These supersede the earlier plant bench for the two selected subjects. The ordinary near levels use 4,252 and 4,882–4,900 triangles respectively. At the real meadow stop the five vegetation draws held 34,419 triangles before and 55,808 afterwards, with only the cream shrub selected. The [timing script](../forest/cost.mjs) takes the model ID and seed. Measurements are medians across seven fresh Node processes per version after levels 1 and 2, with five warm repeats per process. They include normals and omit GPU work. The extra cost is paid at first selection and could cause a visible hitch.

Run `node field.mjs review` from this directory against the local server on port 8796, or set `NATURALIST_PORT` and `PLAYWRIGHT_MODULE` for another setup. Numeric views use the field controls at the meadow stop. The remaining views move the test tripod around those same specimens. The script checks the actual lens angle and selected species before saving a frame.
