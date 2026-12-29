# Where the vine takes hold

At Llaviucu’s nectar stop, the green wedges on the right belong to the passionflower’s support. Rays through the 24× view reached its leaves at 8.5 m. The apparent graft behind the bill is a line of sight across separate plants. The bark behind the vine is about 3 m farther away.

| First field check | V07 |
| --- | --- |
| ![Sharp elbow, plain bud and broad wedges near a feeding swordbill](start.webp) | ![Curved pedicel, lobed leaves and bud enclosed by bracts](detail.webp) |

Both use [the same feeding camera](../../trees/understory.mjs) at frame 89. Other work on the bird and woodland was in progress. The vine keeps the three flower mouths, the 105 mm vertical and 34 mm horizontal reach of the tube and the little twig under the toes. The bill and the column overlap in projection. The view alone cannot establish insertion depth.

## Six decisions at the lens

![V01 through V03, then V05 at the nectar stop](stepping.webp)

1. **V01** kept the tips of 162 support leaves and folded each along a raised vein. A sharp stem bend still interrupted the line of the flower.
2. **V02** curved each run through its existing nodes. The short internode limits the tangent at each corner. Leaves grow from sampled points on the curve.
3. **V03** joined the three basal portions of each blade. Separate primary veins, lateral veins, teeth and twist break up the green surface beside the flower.
4. **V04** continued the runner to the highest flower and let one tendril grip wood on each shoot. [The closer side view](studies.webp) exposed a gap round that first bend. On the widest sample the centreline missed the wood by nearly 5 mm beyond the tendril’s radius.
5. **V05** enclosed immature buds in three spreading bracts with folded sepals between them. Pleats and staggered shoulders on older support leaves made the lower right less uniform.
6. **V06–07** moved the coils onto a straighter taper. Tests sampled 28 cross sections per coil on four seeds. The largest positive gap from the nominal radius to the actual wood triangles fell below 0.08 mm. The flowering stage gains raised keels, small sepal tips, curved filaments and a tapered column. Young leaf stalks carry paired glands. A narrower V08 trial lost some of the older leaves’ relief, so the V07 form remains.

The [Flora of New Zealand account of banana passionfruit](https://www.nzflora.info/factsheet/Taxon/Passiflora-tripartita-var-mollissima.html) describes toothed lobes, stalk glands, short sepal horns and a low crown. These traits informed the comparison. The in-game plant remains an inferred member of Tacsonia. Its long tube follows the [broader Andean group](https://pmc.ncbi.nlm.nih.gov/articles/PMC4213610/).

![A 6× check from 13.5 m, then 6× and 12× at 8 m, then a 24× mist view](approach.webp)

At 13.5 m the foreground screens most of the plant. Back at 8 m, the 6× and 12× views separate the two lower flowers from the perch. The last view recentres on the blossom in the game’s mist setting.

![Two 24× tripod checks at 7.3 m](flanks.webp)

Opposite flanks separate the throat, the returning stem and the bark. Some broad host blades still make angular silhouettes when seen nearly edge-on.

## The orchid above the moss

| O00 | O03 |
| --- | --- |
| ![Flat strap leaves and an almost invisible pseudobulb](first.webp) | ![Lengthwise pleats, curved tips, sheaths and compressed pseudobulbs](sheath.webp) |

**O00–01.** Aiming below the blooms selected a distant blue flower. The forest selector now follows the orchid to its leaves. New parallel ridges twist with each blade. **O02** curved [the raceme behind its five flowers](stem.webp) and wrapped the necks of the pseudobulbs. Their wide sheaths made conspicuous flat patches. **O03** narrowed the sheaths round each compressed bulb and varied the arch and wear of the leaf tips. Bracts and pedicels still cross part of a flower when seen from behind.

![Orchid at 6×, 12×, 24× and then 24× in mist](orchid.webp)

[Kew’s Cyrtochilum pardinum record](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A321442-2) supports the pseudobulbous habit and the older Odontoglossum name. The leaf relief and age differences are modelling choices.

## Reproduction and cost

[Field script](field.mjs) uses the naturalist comparison server on port 8796, an isolated browser profile and the game’s lens. Numeric steps use its zoom buttons. Named views use private survey tripods. The shots show live habitat and can vary with animation. The synchronized comparison above uses the trees script.

```sh
lockf -k -t 600 /private/tmp/cajas-naturalist/webgl.lock node field.mjs check nectar 1,6,12,24,left,right,wide,mist
lockf -k -t 600 /private/tmp/cajas-naturalist/webgl.lock node field.mjs check orchid 6,12,24,root,left,right,mist
node cost.mjs
```

| Seed 155 | Walking triangles | Initial inspection | Current inspection | Current geometry bytes |
| --- | ---: | ---: | ---: | ---: |
| Vine | 5,996 | 19,980 | 39,618 | 1,466,804 |
| Orchid | 5,676 | 15,958 | 19,098 | 883,048 |

[Construction timing](cost.mjs) takes the median first optical build after growing the two lower levels in seven fresh Node processes. Two local runs gave 39–45 ms for the vine and 16–32 ms for the orchid. V00 took 21 ms and O00 took 22 ms in the comparison run. Processor contention varied. These numbers exclude shaders, placement and frame rendering. The nursery caches the selected form. The inspection budget now allows 40,000 triangles on the single selected vine, while the walking cap remains 6,000. The number of stand draws at the 24× stop changed from 50 to 49 in the survey. Stand triangles rose from 136,889 to 137,417 as the forest reduced detail on other plants.

A separate sweep of 142 seeds at each of the two closest levels found 5,580–5,840 and 19,122–19,474 triangles for the orchid. The vine count was constant. The Expedition plant tests check the three probing axes, the perch crest, stem and coil contacts, five pedicels and the centres of all six tepals on each orchid flower.
