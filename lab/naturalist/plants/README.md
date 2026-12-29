# Cajas plant bench

All panels below are local renders of the Expedition generators. The botanical geometry and markings are procedural. Reference photographs informed the shapes and supplied no textures. Placements and pollination events are illustrative. See the live guide in `js/llaviucu/flora-list.js` for local, regional and inferred records. The chamber here shows structural work in isolation. The field views include the host tree, lighting, zoom, visitors, occlusion and field-camera materials.

[Hanging garden](#the-hanging-garden) · [Later tests in the forest](forest/README.md) · [Meadow close-ups](composites/README.md) · [Valley and wetland notes](#individual-readings) · [Geometry cost](#geometry-cost) · [Ruta 1](#recovering-the-ruta-1-growth-models) · [24×](#the-botanical-walk-at-high-magnification) · [Ruta 7](#four-plants-on-the-montane-forest-floor)

## The hanging garden

| Baseline at revision 1978a4e | After pass 39 |
| --- | --- |
| ![Original Tacsonia view](00-field-passiflora-24.jpg) | ![Long tube and reduced corona at the same lens setting](39-visit-passiflora-24.jpg) |
| ![Original orchid view](00-field-orchid-24.jpg) | ![Orchid with spots cut into the tepal surface](39-visit-orchid-24.jpg) |
| ![Original obstructed bromeliad](00-field-bromeliad-24.jpg) | ![The spike through the new gap in the canopy](38-bell-bromeliad-24.jpg) |

The 24× field frames use the same stops and magnification. The new bromeliad visit aims at the flower and the host tree has a clearer sightline. Those field frames show the combined effect of framing, vegetation and new surfaces. The chamber keeps the original target, distance and light for both revisions.

![Original habit and floral views](00-flower.webp)

### Recovered rules

The earlier Polylepis work tests a silhouette in context before adding tissue detail. The Puya studies fit rosette form to position in the spiral. The Gynoxys work separates shoot topology from its leaf treatment. Three refinements proved particularly useful here.

1. **Separate the stream controlling growth from the stream consumed by triangles.** Adding a side to a twig otherwise moves later growth. Draw an organ's position and dimensions first and keep the same backbone across lens transitions. The bee and swordbill use explicit points in metres.
2. **Interpolate on the actual support.** A frond's smooth equation departs from the chords of its coarse mesh. Put the pinna on a chord. Use barycentric interpolation on the actual moss mat, even at the rim.
3. **Keep a single skin where depth matters.** The frog stands on a vein following the same height function as its leaf. The orchid spots split the original triangles along a sampled pigment boundary. There is no duplicate surface for the depth buffer to sort. Use signed UV flags on whole faces so the forest shader can give petals and the backs of blades distinct light responses.

### Vine and floral axis

The [first perch correction](70-nectar-reduce-29.webp) moved most of the wood behind the feet. The old right-angled support obscured the tail. The shorter twig gave clearance, though its end still looked hooked at this angle. A second pass bowed the support farther back. [The deep probe](72-nectar-reduce-89.webp) illustrates the flower angle from the same field camera at 24×. The bird study records the measured approach. The top of the wood lies within one millimetre of the contact point under a 24 mm span across both feet on the walking, close and inspection models. All three tubes remain within 1.5 mm either side of their insertion plane. The visitor can use any of them. The curved upper stems vary independently.

Pass 74 kept a 5 mm radius under the feet, tapered the twig across the toes and softened the last bend. A smaller kink remains just beyond the grip. Behind the bird, the broad green backing still looks like a solid mass of oval leaves.

Pass 75 ties small clusters of opposite leaves to the support and folds the larger leaves along the midrib. Replacing three planes per branch with three anchored shoots opens gaps at the bird’s back. The brighter young leaves give the green subject a distinct edge. The change also exposes a large flat green patch behind its head. [The corresponding plant in isolation](76-sprays.webp) shows no such patch. The host uses the workshop’s Arrayán shoot sheet as a visual comparison. Its species remains unspecified.

Casting rays from the recorded camera through pixels 805–844 across the patch found faces 76–77 of a coarse Axinaea 24.13 m away. [Pass 77](77-nectar-reduce-29.webp) replaces the seven solid root-to-tip surfaces with seven transparent shoots. The three distant leaf shapes draw on broad or slender tree foliage according to the shrub's proportions. The silhouette opens behind the bird. A slim stem lines up with its head at this angle. The nearby individual leaves still show facets at high magnification. All 11 shrubs retain their own close forms, flower positions and 98-triangle distant budget. Canvas keeps the solid outline.

Use the [bird feeding study](../birds/feeding.mjs) with a fresh label and `nectar reduce` for the real-camera view. Frame 29 uses the seated pose. It shares the same simulated day, lens and bird position across passes 74, 75 and 77. A software comparison drops the shoot sheet, and a regression test checks every remaining vertex and pigment in both tiers.

The [Passiflora tripartita account and plates](https://passiflorasociety.org/wp-content/uploads/CH_tripartita.pdf) informed the leaf lobes, long tube and reduced crown. [Abrahamczyk and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC4213610/) describe a much wider range of Andean tubes. The model uses about 11 cm. The valley encounter remains a Tacsonia comparison, with no species or site identification implied.

| Pass | Observation and decision |
| --- | --- |
| 01 · tube | The old wand ended in a flat disc. Revolving the wall back into the opening gave a dark throat. Five filaments and three styles now follow the floral axis. |
| 02 · rim | A short crenellated rim leaves space for the bill. The upper lobes needed lighter folds to read against the shade. |
| [03 · shoot](03-shoot.webp) and held seed | Three-lobed leaves and coils made the vine legible. The outer support still competed with the flowers. Its broad cards also hid part of the held specimen. |
| 04 · climber | Brought the climbing stem against the support. Bent the hanging pedicel, added unopened buds and reduced the supporting foliage. The walking and lens budgets now fit. |
| 09 · field | The hanging column and tube survive real light. The visitor can enter and leave frame during lock acquisition. Check insertion from the side and in motion, not just the still. |

### Orchid and tank

The local study of [orchid roots at Llaviucu](https://dspace.uazuay.edu.ec/bitstream/datos/4239/1/10798.pdf) supplies the project name *Odontoglossum pardinum*. Kew accepts [*Cyrtochilum pardinum*](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A321442-2). The [historical description](https://archive.bsbi.org/Journal_of_Botany_1834.pdf#page=20) and [habit account](https://www.orchidspecies.com/cyrtpardinum.htm) inform the compressed pseudobulbs, narrow sepals, wavy lip, raised callus and dark markings. Only one flowering branch is modelled. The tank remains a family-level interpretation. The [Azuay bract specimen](https://herbario.uazuay.edu.ec/muestras/tillandsia-porphyrocraspeda-6436) and [lilac flower specimen](https://herbario.uazuay.edu.ec/muestras/tillandsia-incarnata-6915) are colour comparisons from different taxa.

| Pass | Observation and decision |
| --- | --- |
| 05 · lip | A directional face with one unequal lip and raised column replaced radial yellow discs. The two lateral petals still looked alike from most angles. |
| 06 · spots and 07 · callus | Projected brown spots onto the curled surfaces. The lip read more clearly but the angular waves broke its outline. |
| 08 · raceme and [09 · arch](09-arch.webp) | Split the supporting arch from the pedicels. Added bulbs, pleated leaves, buds and roots. Reduced the longest leaves after they clipped the bottom bloom on two seeds. |
| 10 · spike | Sheathing bracts and lilac tubes read distinctly. All flowers stepped up one side. |
| 11 · pigment and 12 · restraint | The first spotted orchid flickered against itself in the game. Cutting pigment boundaries solved that failure. Large connected patches then needed smaller, less regular marks. |
| 13 · ranks and [14 · tank](14-tank.webp) | The intermediate orchid and bromeliad field views helped check the approach. Rotated the upper bracts into two loose ranks. Recovered age-dependent rosette curvature, old dry straps and a cluster of clinging roots. |
| [15 · shelter](15-piper.webp) and [frog toe check](15-field-piper-24.jpg) | Changed the Piper grid to follow each major vein. The [original leaf](00-piper.webp) had little structure. Early raised tubes passed through three toes at 24×. Pigment now carries the vein and the centre surface stays at the old height. |
| 16 · rims | Independent tree review found repeated mid-spike bracts and a hidden orchid arch. Recessed the upper bracts, turned over spent rims, changed pedicel depth and gave the flowers a wider spread of face angles. |

Orchid and bromeliad pass 16

### Living surfaces

The [Australian National Botanic Gardens](https://anbg.gov.au/bryophyte/what-is-moss.html) distinguish living moss shoots, older lower tissue and capsule-bearing stalks. The pale hanging form is a beard-lichen analogy. No species of either is asserted here.

[Baseline](00-cover.webp) → 17 · forks → 18 · carpet → [19 · shoot bases](19-shoots.webp). The old moss underside was a row of angular boxes. A continuous irregular mat removed the gaps but initially looked bald. More narrow leaves per patch, a darker underlayer and offset capsules broke the smooth dome. A separate host-tree review showed a saucer from below. The underside now sags into the fork and the tree supplies a second support. The lichen changed from hanging spikes into tapering forked strands. Reduced the large alternating bends after the early branchlets looked kinked.

Surface comparison

### Flowering shrubs

The [Azuay collection](https://herbario.uazuay.edu.ec/muestras/calceolaria-nivalis-619) supports the slipper's alternate serrated leaves. [Another collection](https://herbario.uazuay.edu.ec/muestras/calceolaria-nivalis-6268) records cream-brown anthers. The [local Fuchsia](https://herbario.uazuay.edu.ec/muestras/fuchsia-loxensis-676) bears solitary scarlet flowers. The deeper inner colour is inferred. [Axinaea](https://uco.edu.co/herbario/axinaea-macrophylla/) has partly open bell-like flowers with dark anthers. Compare the [Monnina label](https://herbario.uazuay.edu.ec/muestras/monnina-salicifolia-667), the [Palicourea leaves](https://herbario.uazuay.edu.ec/muestras/palicourea-heterochroma-1048) and the [Andean Viburnum account](https://efloras.org/florataxon.aspx?flora_id=201&taxon_id=134551). Counts and exact spacing are illustrative. Genus records such as Baccharis remain at that rank.

| Pass | Observation and decision |
| --- | --- |
| [Before · heads](00-bouquet.webp) → 20 · heads | The meadow bee needed a continuous surface. The centre now has a cream disc about 11 mm in radius, with many separate florets reaching 10 mm above the target. The related Gynoxys uses a golden disc and short rays. |
| 21 · shoots | Moved the fork and leaves onto the rendered stem. Laterals inherit each shrub's arrangement. The blunt ends and large angular leaves could still distract at maximum zoom. |
| [Before · bells](00-cups.webp) → [22 · pendants](22-bells.webp) | Exchanged the common diamond for an inward-turning slipper pouch, a pink urn, a six-part yellow lantern and a scarlet tube with four spreading sepals. The upper lip of the slipper needed to sit lower. |
| [Before · stamens](00-stamen.webp) → [23 · racemes](23-raceme.webp) | Split the narrow blue raceme, forked yellow axes, flattened white clusters, spreading stars and partly opened pink cups. Observation revealed the dark anthers could disappear from the walking direction. The first yellow spray exceeded the near budget. |
| [24 · tilt](24-tilt.webp) | Tilted the pink cups outward, lowered the slipper's hood and simplified the small tubes one tier down. The large leaves still need more subtle side veins in the backlit close view. |

![Pouches, urns, pendants and lanterns](22-bells.webp)

### Fronds

[Andean Cyathea](https://www.efloras.org/florataxon.aspx?flora_id=201&taxon_id=108774) is a reference for divided blades and scales at the bases of developing fronds. The tall fern in the valley remains an inferred growth form. [Baseline](00-fronds.webp) → 25 · rachis → [26 · scales](26-scales.webp). The pinnae now alternate on an actual arched rachis. The second pass distinguished the two seeded whorls, gave the elevated stem a spiral of spent petiole bases, changed the over-regular coil and separated it from the young fronds. A low rhizome then closed the gap under the terrestrial fern's hub.

### Reed margins and short turf

[27 · tuft, hooked spike, iris and meadow disc](27-tuft.webp). The old totora spikelets were loose brown diamonds. Their short side stalks now meet the culm below its projecting bract, and a tapered cluster carries the small scales. The dark Uncinia spike bends into the stem and the hooks rise on individual fruits. The iris has a folded fan of blades, two whorls of violet tepals and three separate yellow anthers on pale filaments. Compare the local [totora label](https://herbario.uazuay.edu.ec/muestras/schoenoplectus-californicus-681), the [higher-elevation Uncinia collection](https://herbario.uazuay.edu.ec/muestras/uncinia-phleoides-11097) and a [Colombian Orthrosanthus specimen](https://colecciones.jbb.gov.co/herbario/especimen/30905) for the latter's flower colours and counts. The iris meadow remains illustrative. In the bee's view the secondary heads still read as white diamonds, so this pass extended separate tubular florets to the surrounding heads too. A vertical probe then caught a small hole under the centre. The landing disc is now capped.

### Wetland and Illincocha

The illustrated [ETAPA Cajas guide](https://www.mobot.org/mobot/research/paramo/pdf/GuiaPlantas.pdf) describes the firmoss under *Huperzia crassa* on p. 23, Chuquiraga on p. 48 and Plantago rigida on p. 68. Firmoss has scales up to a centimetre and small green-yellow sporangia near their bases. The cushion has hard rosettes with leaves to 3 cm. Neither is given a flower or pollination event. The [Chuquiraga account](https://www.mobot.org/mobot/research/paramo/pdf/GuiaPlantas.pdf#page=50) describes 20–45 narrow florets, a compact orange head about 5 cm long, short alternate leaves and hillstar visits. The model's 24 florets share one feeding point. Individual widths and onset of colour are approximations. The distant Canvas silhouette uses fewer, larger marks for readability.

![Old wetland and exposed-edge growth](00-wet.webp)

| Pass | Observation and decision |
| --- | --- |
| [28 · head](28-head.webp) | The original 4–8 cm paired leaves overwhelmed each head. Correcting them to approximately 1.2 cm revealed another weakness. Thick wood swallowed much of each leaf and the bush looked bare. |
| [29 · keel](29-keel.webp) | Moved the leaf bases onto the perimeter, increased the number of nodes and folded the blades on alternate positions. Added a separate inspection tier with curved bracts, tubes and protruding styles. |
| [30 · rosettes](30-rosettes.webp) | The first denser Plantago still lost whole rosettes under large surface triangles. The firmoss improved after varying where it forked and adding a transition from green through ochre to red. |
| [31 · surface](31-surface.webp) | Transferred the triangle sampling from moss to the cushion's actual lobed skirt. The red scales on upper shoots now carry paired lobes approximating kidney-shaped sporangia. |
| 32 · sleeves | Green upper growth and an uneven distribution of young leaves improved the stems. A strong vertical shoot covered the test bloom. |
| [33 · fans](33-fans.webp) | A second rank of laterals and lower forks widened the crown. The contact points stayed fixed. Added an upright central blade where older cushion rosettes still appeared empty. |
| [34 · actual field camera](34-visit-chuquiraga-24.jpg) | The two open heads framed the perched hillstar. The perch elbow read too straight against the bright grass. A separate low-setting field test also caught the wetland pair exceeding the shared 40,000-triangle allowance. |
| [35 · sweep](35-sweep.webp) | Rounded the lookout approach and leaned the flower axes around fixed feeding points. Bent the supporting leader on the vine and shortened the wood behind the bill. Removed hidden sides from the firmoss shaft and simplified each sporangium. The largest wetland pair now fits at 39,337 triangles. |
| [36 · throat](36-throat.webp) | Lengthened the purple tubes and added projecting organs. At the upper end of the spike one tube pierced the red bract. Sampling the distance between meshes exposed a 0.5 mm near miss between a tip and the nearest bract vertex. |
| [37 · matched lenses](37-detail-lens.webp) and [original](00-37-detail-lens.webp) | Laid the bloom along the spike’s actual tilt. Shorter bracts let the tube clear the opening. Across five seeds the nearest sampled tip to a bract vertex was 7.6 mm. This is a clearance diagnostic and does not rule out every intersection. Compared the [25 new habits](37-detail-survey.webp) with the [25 original forms](00-37-detail-survey.webp) as well. |
| [38 · spike](38-bell-bromeliad-24.jpg) | The forest camera can hold the bloom through the host fork at 6×, 12× and 24×. Aged tips now arch below the tank. |
| [39 · vine](39-visit-passiflora-24.jpg) and [orchid](39-visit-orchid-24.jpg) | Repeated both visits after the host, bee, swordbill and canopy revisions. At 24× the flower lock survives the approaching bill. Orchid buds, spots and capsule-like column are legible. The stem still lines up behind the right-hand flowers. |

![Exposure at the Illincocha flower stop](34-visit-chuquiraga-24.jpg)

## Individual readings

These are qualitative judgments from the panels and selected field encounters. Evidence for one shrub variant should not be generalized to all sites or every lens setting.

| Subject | What reads now | Remaining constraint |
| --- | --- | --- |
| Tacsonia passionflower | Long tube, low crown and three-lobed leaves. The tendril holds its shape under zoom. | Some supporting branches are stiff. The bill and style need checking from side views throughout the visit. |
| Spotted orchid | Dark markings survive close oblique views and the lip remains distinct. | Five open flowers represent a branch within a larger inflorescence. The arch still disappears at some yaw angles. |
| Tank bromeliad | The two ranks of bracts frame tubes above age-graded, arched blades. | A family comparison. Retained water, trichomes and habitat-dependent leaf markings remain undeveloped. |
| Moss | The dark mat carries many light new shoots and scattered inclined capsules. | The underside can still look too rounded on narrow forks. |
| Beard lichen | A single attachment divides repeatedly into slender pale branches. | Some terminal branches still end abruptly against a bright sky. |
| Piper andreanum | The robber frog stands on a continuous, veined blade. | The occupied leaf is finer than the surrounding leaves. |
| Forest fern | The lower whorl, pale young fronds and low stock read together. | Separate pinnules are stylized. No underside sori. |
| Tree fern | A tilted shaft, scale scars and a coiled emerging frond distinguish the elevated crown. | The whorl remains too regular on some seeds. |
| Axinaea macrophylla | Short dark anthers now show against a partly open pink cup. | Lateral veins are weak in shade. |
| Viburnum triphyllum | Flat white clusters now separate from the taller yellow axes of Palicourea. | Small flowers appear sparser than in large mature clusters. |
| Monnina salicifolia | Narrow foliage and blue wing-like flowers line an upright axis. | No fruiting stage. |
| Berberis conferta | Spines and six-part yellow lanterns read in profile. | Stalks emerge too uniformly from the same node. |
| Baccharis | The meadow bee can land on a central disc surrounded by separate floret heads. | Adjacent leaves are still angular if the camera is tight on the bee. |
| Hypericum | Five broad yellow petals and a spray of stamens hold at three-quarter view. | The height and width of the spray vary little between shrubs. |
| Gaultheria | Pink bells have a real inward-turning rim. | The opening can disappear from above. |
| Gynoxys corymbs | Gold disc florets contrast with paired green blades. | The valley comparison lacks the older high-elevation specimen's woolly surface. |
| Calceolaria nivalis | A shaded pouch and smaller hood break the old angular silhouette. | The lip is still rounder than some slipper flowers. |
| Fuchsia loxensis | Four scarlet sepals open around a darker inner whorl and projecting style. | The axis hangs almost vertically on every stem. |
| Palicourea heterochroma | Fine yellow axes fork twice and bear narrow pale tubes. | Uniform upright tube direction remains visible in profile. |
| Orthrosanthus | Three yellow anthers stand out against two violet whorls. | Tepals are similar between the two flowers. |
| Totora | Spikelets meet a shared stalk below the projecting bract. | The culm edges are still smooth at the closest distance. |
| Uncinia | Arching narrow leaves frame a dark spike with many small hooks. | Hooks disappear against a busy background. |
| Chuquiraga | Orange imbricate bracts, narrow florets and stiff leaves hold around the bird's lookout. | The exposed shrub is still more open than a dense mature thicket. |
| Plantago rigida | Stiff leaves radiate from attached small centres across a lobed mat. | The interior can reveal a regular spacing pattern from above. |
| Phlegmariurus crassus | Forked and unbranched shoots carry tight overlapping scales and red tips. | Sporangia are a simplified pair of lobes. |

## Geometry cost

Each count is triangles per individual. The last three columns give median build times in milliseconds from Node 25.8.0 on the local Mac while other work was running. The [measurement](bench.mjs) used two warmups and nine rotating runs per version. These include buffer and normal construction. In play, the wetland meshes come from disk, so those rows measure the offline generator twice. Moss, the tree fern and the vine were measured again after the attachment revisions. The times exclude downloads, shader compilation, placement, instancing and GPU frame time.

| Subject | Original | Near | Optics | Original ms | Near ms | Optics ms |
| --- | --- | --- | --- | --- | --- | --- |
| axinaea | 4784 | 4672 | 15984 | 3.85 | 3.39 | 12.31 |
| viburnum-triphyllum | 4644 | 5624 | 18854 | 3.27 | 4.24 | 13.55 |
| monnina | 4028 | 4714 | 14654 | 2.49 | 3.52 | 11.13 |
| berberis-conferta | 4084 | 3706 | 15424 | 2.80 | 2.72 | 10.81 |
| baccharis | 4490 | 4252 | 18175 | 3.44 | 3.09 | 12.11 |
| hypericum | 4784 | 4308 | 17552 | 3.32 | 3.20 | 12.11 |
| gaultheria-shoots | 3678 | 5582 | 15942 | 2.52 | 3.31 | 10.06 |
| gynoxys-corymbs | 4644 | 4882 | 17489 | 3.78 | 3.52 | 11.81 |
| passiflora | 5068 | 5996 | 19980 | 5.67 | 5.61 | 16.50 |
| piper | 1526 | 3848 | 9608 | 1.00 | 1.78 | 4.15 |
| orthrosanthus-fan | 358 | 1472 | 5932 | 0.28 | 1.14 | 4.07 |
| bromeliad | 1092 | 4548 | 17428 | 0.64 | 3.30 | 9.45 |
| orchid | 1886 | 5628 | 15958 | 1.23 | 4.67 | 12.93 |
| moss | 2484 | 5904 | 19665 | 2.66 | 8.87 | 30.81 |
| lichen | 1034 | 4142 | 16238 | 0.72 | 2.10 | 8.97 |
| forest-fern | 3440 | 5458 | 14334 | 2.45 | 3.62 | 11.97 |
| tree-fern | 3708 | 5984 | 18097 | 2.62 | 4.50 | 12.51 |
| totora | 532 | 2668 | 6008 | 0.34 | 1.38 | 4.25 |
| uncinia | 2588 | 3764 | 14152 | 1.38 | 2.75 | 6.30 |
| calceolaria | 2992 | 4070 | 12064 | 1.82 | 2.40 | 7.84 |
| fuchsia-loxensis | 3804 | 4882 | 16068 | 2.58 | 3.34 | 10.12 |
| palicourea | 4644 | 5442 | 15494 | 3.10 | 4.36 | 11.51 |
| chuquiraga | 3176 | 14318 | 33958 | 2.30 | 16.12 | 29.35 |
| plantago-rigida | 17001 | 22761 | 22761 | 16.53 | 22.96 | 23.89 |
| firmoss | 15436 | 15296 | 15296 | 9.74 | 9.53 | 9.13 |

[Later foliage, flower and attachment studies](forest/README.md) supersede these vine and orchid measurements. The vine moved from 5,068 triangles to 5,996 at walking distance and 19,980 when studied. The new near-generator time differs by less than a tenth of a millisecond from the original on this run. The largest construction costs here are the flowering Chuquiraga and mat of moss. The camera should generate these once and reuse them.

## Reproducing the review

Run the following in this directory with the two projects checked out as siblings. The scripts accept `PLAYWRIGHT_MODULE` and `CHROME_CHANNEL`. The defaults use Travis's local Codex Playwright install and Chrome. A name beginning with `00-` selects the immutable baseline. The comparison chamber resolves the game modules directly from Git or the local checkout. It uses a fixed metric frame, the original atlas plus the new host shoots where available, a two-light setup and a simplified double-sided material. In a portrait row the left specimen is the near model, then a close optical detail, then a second seed in softer light at a different angle. The lens strip uses a 56-degree base field of view at 1×, 6×, 12× and 24×. The wetland pair uses the same baked geometry at both distances and a different variant in the last column.

```sh
node plate.mjs 00-flower passiflora,orchid,bromeliad portrait
node plate.mjs current passiflora,orchid,bromeliad portrait
node plate.mjs focus passiflora,orchid,bromeliad lens
node plate.mjs held moss,lichen,tree-fern rotation
node bench.mjs
```

The separate field capture script needs the shared local Naturalist server with the game at `/experiments/flight/` and the baseline under `/before/`. Set `NATURALIST_PORT` if the server uses a different port from 8796. It opens a temporary browser context and changes the camera through the real controls. The default output directory is `/private/tmp/cajas-florets`. Pass the fourth argument to change that location.

```sh
node field.mjs current orchid,bromeliad 6,12,24
node field.mjs 00-original passiflora 6,12,24
```

The wetland bakes used the existing `tools/build-wild-flora.mjs` export to a temporary directory. The four records, GLBs and atlas cells 44 through 47 were compared before copying. All other form records and decoded atlas pixels matched. The scoped game tests cover finite meshes, indices, contact coordinates, the Piper height profile, the bee's disc, the Chuquiraga tiers and both roots in the low wetland budget.

## Recovering the Ruta 1 growth models

[All 18 original walk models and four montane neighbours](00-canonical.webp) establish the habit and close-view baseline. View the [actual walk before the changes](00-walk.webp) at the default distance and after two and four presses of the zoom button. Rows follow the shrubs, canes, star, urn, lavender cups, fan and rose spike. Thick grasses could block the urns at the 737 m stop. Zooming in on the Epidendrum cropped the flower head entirely.

The first seven weak close views received separate optical treatments. A second group of eight followed the trail checks. The chamber compares the primary plant then the new mesh in the first two columns. The second two columns repeat the pair for the independently grown landscape variant under softer light. The target and framing are derived from the primary geometry in both cases.

![First detailed heads, bells and fans](40-optical.webp)

| Pass | Observation and decision |
| --- | --- |
| [40 · first three](40-optical.webp) | Separated Eryngium florets, gave Gentianella a hollow bell and five anthers and built both tepal whorls on Orthrosanthus. Eryngium’s dark dome still showed too clearly between the small flowers. The Gentianella lobes extended 3.8 mm too far from the original tips. |
| [41 · second four](41-optical.webp) | Epidendrum’s lip and column, the Pedicularis hood and curved tube, Gaultheria’s hollow urn and ripe fruit and Chuquiraga’s layered bracts became readable. The shrub's closed buds still ended abruptly. |
| 42 · bell wall | Moved the distal Gentianella tips back to the original arc and held the lobe bases near the tube wall. Greatest visitor gap dropped below 0.8 mm. Increased small-flower coverage on Eryngium. Calmer tepal folds read as veins on the fan. |
| [43 · overhead](43-in-plan.webp) | Looking down on the two fan variants exposed spathes crossing the tepals. Gaultheria also had a white corolla poking through a leaf. An independent triangle check counted 18 fan contacts and 46 Gaultheria contacts in total. |
| [44 · clearance](44-avoid.webp) | Tested small bends and twists in order of severity. Keep a bend only if it reduces intersections. First trial left four contacts. Adding oblique poses left just one terminal bud meeting its sheath at the same node. |
| [45 · habit](45-habits.webp) | Verified stem positions and phenology on both variants. The star’s foliage still appeared striped. The compact woody habit of the trail Chuquiraga contrasts with the much taller scrub at Illincocha. |
| [46 · profile](46-calyx.webp) | Recalibrated blade curvature, attached the Gentianella calyx outside the tube wall, varied hood curvature on Pedicularis, gave the three orchid lip lobes a stronger fringe and narrowed the closed Chuquiraga bracts toward the apex. |
| [47 · the fork](47-skirt-contact.webp) and [line of sight](47-skirt-watch.webp) | A peer review of the tree revealed the dark horizontal shelf below the moss. We were subtracting its surface displacement again on the underside. Retaining it around the bend, narrowing the underside around the fork and hanging a few uneven trails of older growth over the edge broke the shelf up. |
| 48 · trail zoom | The first integrated walk verified all seven new loads and all seven journal saves in a fresh browser profile. Raising the aim as the lens closes recovered the Epidendrum head. The meadow still hid Gaultheria and the orange heads read too dark. |
| [49 · walk surfaces](49-walk-light.webp) | Tested the current smooth-patch optical material against the flat original on the bench. Light now follows individual lobes. The underside of an iris petal is still pale in oblique sun. |
| [50 · fringe](50-fringe-contact.webp) and [upper view](50-fringe-watch.webp) | More short shoots tucked under the mat and a gentler terminal curve on trailing stems. The original line of sight towards the spotted orchid stays clear. The skirt is still visibly round on the outside of this fork. |
| [51 · return to the trail](51-walk.webp) | Refined Chuquiraga’s leaf keel, curved the exposed styles and lightened the golden bracts. A wider grass opening and brighter skylight in the walk cleared all seven views. Measured 7 successful optical requests and 7 correctly named journal photos in a fresh temporary browser profile. |

![Reverse view of the seven treated forms](46-calyx.webp)

### Photographs from the walk

These are unretouched screenshots of the local game at 1000 × 680 after four presses of the + control. The route, stop, orientation and zoom inputs match. Illumination, meadow clearance and the vertical aiming curve changed, so use the chamber pair above to compare mesh changes in isolation.

| Original | After pass 51 |
| --- | --- |
| ![Old compact Chuquiraga](00-walk-chuquiraga-shrub-4.jpg) | ![Orange bracts, closed buds and projecting styles](51-walk-chuquiraga-shrub-4.jpg) |
| ![Old Gaultheria behind turf](00-walk-gaultheria-shoots-4.jpg) | ![Gaultheria, urns distinct from fruit](51-walk-gaultheria-shoots-4.jpg) |
| ![Old silver star](00-walk-eryngium-humile-4.jpg) | ![Eryngium florets and silvery bracts](51-walk-eryngium-humile-4.jpg) |

The full row sequence for all seven is available [before](00-walk.webp) and [after](51-walk.webp). The opening at the edge of a dense tussock stand can still look abrupt. Flower and shoot proportions remain estimates.

### What carries through the lens

[The original grammar](../../../scripts/plant_lsystem3d_plants.mjs) still chooses every stem, shoot, leaf base and reproductive stage. An optional callback can replace a named surface immediately before interpretation. The [optical painter](../../../scripts/plant_lsystem3d_optics.mjs) uses [shared blade and tube sections](../../../scripts/plant_lsystem3d_petals.mjs) and [a second set of corollas](../../../scripts/plant_lsystem3d_corollas.mjs). It records the exact random values consumed by the original organ on a scratch mesh. It uses those values for dimensions, then uses an independent stream for additional folds, colour and age. Only the final surface goes into the file.

[The clearance check](../../../scripts/plant_lsystem3d_clearance.mjs) compares actual triangles rather than nominal head radii. It runs offline on Orthrosanthus, Gaultheria and Brachyotum. No solver runs at frame time. A separate [test using Three.js](../../../scripts/plant_lsystem3d_optics.test.mjs) checks both directions of edge crossings. Its exception is a terminal bud and sheath sharing a single origin. It also compares every turtle frame and development parameter on a third seed.

The normal walk model, other landscape variant, atlas, habitat placement and visitor targets all retain their primary data. Build verification re-exports and checks all 36 pre-existing Ruta 1 files byte for byte, then compares the new surfaces at the same organ frames before writing any optional mesh. In the 30 high-magnification meshes all 90 original high-contrast visitor sites are within 2.50 mm of a rendered triangle. The maximum change to a bounding box corner is 5.56 mm. The sites are geometric proxies. These distances cannot verify an animal’s movement or pollination.

### Field evidence and limits

* [Eryngium and Pedicularis in the Loja páramo guide](https://biblio.flacsoandes.edu.ec/libros/digital/56546.pdf) inform the spiny rosette, silver-green bracts and blue head in one, and finely divided upper leaves with reddish-purple floral bracts in the other. Floret packing and hood posture are approximations. The sparse three-stalk habit is inherited.
* [Herbario Azuay’s Gentianella cerastioides voucher](https://herbario.uazuay.edu.ec/muestras/gentianella-cerastioides-604) anchors the local comparison. The lavender pigment follows the original plant. The compact stand still has visible gaps between shoots.
* The [Bogotá Botanical Garden Orthrosanthus specimen](https://colecciones.jbb.gov.co/herbario/especimen/30905) informed six violet segments, three light filaments and yellow anthers. Veins and the blue-purple bud gradient are stylized. Leaves can overlap other leaves.
* The reed-like Epidendrum is a photographic genus comparison. [Herbario Azuay’s E. tenuicaule voucher](https://herbario.uazuay.edu.ec/muestras/epidendrum-tenuicaule-8364) describes yellow flowers, so it does not justify assigning that name to the pink model. The open head’s ovaries still read as radial spokes from above.
* The arching Gaultheria retains the original photographic comparison at genus level. The pale bell teeth, persistent fruit crown and bronze margins are illustrative. Fruit and bell stages occur on different racemes. The close view can still reveal facets.
* Chuquiraga follows the guide cited above. The walk model retains 22 or 36 florets per open head according to stage. The larger Illincocha shrub has 24 and its own perch and feeding contacts. These are distinct growth models.

### What remains visible in the original forms

These are readings of [the original gallery](00-canonical.webp). The separate tree and spike studies cover the more developed Polylepis, Gynoxys and Puya generators. Eight other treatments now address these findings.

| Original subject | Strongest cue | Visible limitation at inspection distance |
| --- | --- | --- |
| Berberis rigida | Airy branching, warm hanging bells | Triangular foliage and thinly attached flowers |
| Brachyotum | Crimson pairs at the shoot tips | Folded, opaque bells with few colour transitions |
| Gentianella hirculus | Red seams on the globular yellow head | Sparse necks, uniform transparency and spacing |
| Gentianella hyssopifolia | Warm paired buds stacked on a stem | Repeated identical bud shapes |
| Lupinus | Many distinct violet racemes | Faces read as the same folded paper shape |
| Oreocallis | Long styles along the tip | The sparse crown buries tiny terminal flowers |
| Pinguicula | Thin stalk and projecting spur | Flat corolla from the side and simple rosette |
| Valeriana | Clear pale sprays | Tiny disconnected-looking stars over nearly bare stems |
| Gynoxys | Flat yellow corymbs | Thick folded pairs of leaves repeat on the original crown |
| Polylepis | Kinked, open woody habit | Bare-looking terminal shoots and visible cut ends |
| Puya | The basal star and tapering spike | Angular bracts obscure most blue-green flowers on this old model |
| Montane Vallea | Pink pendants and leafy sapling | Large orange leaf planes mask the delicate pedicels |
| Montane Salvia | Opposite purple flowers in tiers | The open lip looks like two small wedges |
| Montane forest fern | Arching fronds with a fresh coil | Long straight edges and abrupt leaflet tips. The valley treatment is a separate generator |
| Montane Barnadesia | Rose-coloured heads on a branching shrub | Dark, thin floral tips merge against the background |

### Completing the flowering stops

[The other eight trail stops before the work](00-route.webp) revealed problems a chamber had concealed. At Valeriana, all the flower heads left the view at close range. The butterwort faced away from the camera. Walking right up to the two closed gentians showed dead-straight facets around a cut-off opening.

![First treatments of the butterwort, Proteaceae, Brachyotum and Valeriana](52-calyces.webp)

| Pass | Observation and decision |
| --- | --- |
| [52 · small tubes](52-calyces.webp) | Rolled the butterwort's reddish margins, gave the face two upper and three lower lobes, and placed gland highlights on actual leaf vertices. Fitted four flaring perianth segments around the style on Oreocallis. Added the calyx and hair to Brachyotum and reattached every Valeriana floret. The butterwort’s two bright ridges looked like beads. |
| [53 · folded petals](53-lanterns.webp) | Added pedicels to Lupinus and put a folded keel between the wings. On Berberis, separated berries, buds and bells using the exact original draws. Distinguished a globular red-seamed gentian from a narrower species with more red on the exposed petal. The banner on Lupinus still read as a single broad pale triangle. |
| [54 · opening](54-opening.webp) | Lowered the two ridges to blend into the pale throat. The distinct two-lobed upper lip placed an old contact 3.2 mm from new tissue. Lengthening the upper lobes by 0.85 mm and rotating them inwards restored the clearance margin. Curved the style and reduced the size of its disc on Oreocallis. |
| [55 · second walk](55-route.webp) | All eight optical requests and journal photographs succeeded. The cluster at the top of Valeriana came into frame. At the deepest zoom the Pinguicula flower had been lost over the lower edge. Its bud and five rosettes remained visible. |
| [56 · both seeds](56-corollas-field.webp) · [plan](56-corollas-top.webp) · [habit](56-corollas-wide.webp) | Held the framing fixed between original and optical meshes for each seed. The five-lobed butterwort and rolled yellow gentian seams survived the change of light. The raised styles separate most clearly against a dark gap between leaves. At whole-plant scale, the branch outlines agree but Berberis leaves catch more light. |
| [57 · flower focus](57-focus.webp) | The adjusted aim centred the butterwort and kept its bud in frame. The pink brush occupied a gap between two racemes. Both optical requests succeeded, but the photograph of the brush failed identification. |
| [58 · returning to both](58-focus.webp) | The camera now follows the raceme and verifies visible flower pixels at the adjusted centre. Both photographs yielded named entries. The saved records after four zoom steps reported 2.44× on [Pinguicula](58-focus-pinguicula-rosettes-4.jpg) and 10.00× on [Oreocallis](58-focus-oreocallis-racemes-4.jpg) to two decimal places. |

In the walk, compare Brachyotum [before](00-route-brachyotum-bells-4.jpg) and [after](55-route-brachyotum-bells-4.jpg), then the globular gentian [before](00-route-gentianella-globito-4.jpg) and [after](55-route-gentianella-globito-4.jpg). The trail images repeat the same four presses of the zoom button. The revised camera, grass clearance and lighting change the composition. Use the chamber pairs above to isolate the models.


The local botanical records guided several revisions.

* [ETAPA’s guide](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_PLANTAS_2012_FINAL-edited.pdf?ver=2018-11-07-074825-823#page=31) and the [Alpine Garden Society](https://encyclopaedia.alpinegardensociety.net/plants/Pinguicula/calyptrata) describe the rolled, glandular leaves and pale throat of Pinguicula calyptrata. The drops here suggest light reflected from glands. No liquid motion or insect capture is simulated.
* [Trees and Shrubs of the Andes](https://www.efloras.org/florataxon.aspx?flora_id=201&taxon_id=123101) describes Oreocallis and its unusual style apex. This plant keeps the original density, which is still sparse for a full brush in bloom.
* The [Virgen del Cajas specimen](https://herbario.uazuay.edu.ec/muestras/brachyotum-jamesonii-5137) and [a woodland specimen](https://herbario.uazuay.edu.ec/muestras/brachyotum-jamesonii-7452) agree on Brachyotum jamesonii. A hairy red-pink base surrounds a deep purple corolla. This corrects the placement of those pigments in the older model. The original terminal angles are retained even where bells face upward.
* [ETAPA’s Valeriana entry](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_PLANTAS_2012_FINAL-edited.pdf?ver=2018-11-07-074825-823#page=16) describes small tubular flowers ending in five lobes. The tiny pink stars were moved onto short pale tubes with attached radial stalks. Their equal spacing still shows in plan.
* [An Azuay Lupinus voucher](https://herbario.uazuay.edu.ec/muestras/lupinus-tauris-11359) and the [Cajas flora account](https://dspace.uazuay.edu.ec/bitstream/datos/8786/1/uazuay_LibroFloradelParamodelCajas.pdf#page=34) informed leaf counts, hue and pea-flower structure. This remains a genus comparison. The wings and keel are individually shaped but still angular at the nearest distance.
* [The Cucheros Berberis voucher](https://herbario.uazuay.edu.ec/muestras/berberis-rigida-5103) and [the Cajas flora](https://www.missouribotanicalgarden.org/Portals/0/staff/PDFs/ulloa/FloraParamoCajas_Libro.pdf#page=145) support the contrasting pale veins, rosy stalks, orange-yellow bells and purple bloom on ripe fruit. The short cluster axes remain an inherited simplification.
* [ETAPA’s globito](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_PLANTAS_2012_FINAL-edited.pdf?ver=2018-11-07-074825-823#page=24) and [an Azuay G. hyssopifolia voucher](https://herbario.uazuay.edu.ec/muestras/gentianella-hyssopifolia-5307) support the difference in size and exposed pigments. The degree of twist, exact aperture and variation between flowers are inferred. The distinction between a smaller plant with comparatively large flowers and a tall plant with many small blooms matters as much as individual petals.

## The botanical walk at high magnification

The longer lens exposed problems that a normal approach concealed. The first live contact print showed a brown stump through the butterwort, detached stars on Valeriana and bare bars in the centre of each Chuquiraga. The [return visit](115-walk.webp) shows the revised plants at the same 18 stops. Both include the field, ground light and walk controls. The power is 24× in each case. Automatic aim changed between visits. These frames precede the later work on ambient shading. Taller's woody-plant and Puya studies cover the three other walk records.

For direct comparison, the browser exposures below hold the root transform, tilt, camera, light and lens constant inside each pair. They use the flat primary mesh and the separate optical mesh. The primary is still available at the root. A normal walk player never sees it this closely once the higher-resolution asset is loaded. The two columns on the left show 12× and the two on the right show 24×.

![Matched lens views of the butterwort, silver star, open gentian, Chuquiraga, lupine, barberry, Brachyotum and Valeriana](114-lens.webp)

![Matched lens views of two closed gentians, Gaultheria, Pedicularis, Epidendrum, Oreocallis and Orthrosanthus](115-others.webp)

### From one petal to a complete throat

The [initial near studies](78-earlier.webp) show Pinguicula, Brachyotum, Valeriana, Lupinus, Berberis and the two closed gentians. The first two columns follow a single selected organ from the face and side. The third uses the second growth variant in diffuse light. The simpler CPU lighting makes it easy to distinguish the geometry itself from material changes in the browser.

* **79–82.** [An angled spur and a yellow palate](79-palate.webp) hid the cut end of the scape. An early adjustment to the petal bases left [five visible gaps](81-join.webp). The [Cajas flora](https://www.missouribotanicalgarden.org/Portals/0/staff/PDFs/ulloa/FloraParamoCajas_Libro.pdf#page=76) gives the brown-purple calyx and the two upper and three lower lobes. [Casper and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC7066261/) describe a yellowish palate and two rows of white hairs. The [revision of Ecuadorian butterworts](https://pmc.ncbi.nlm.nih.gov/articles/PMC10209607/) also distinguishes this feature. The number, spacing and lengths of the individual hairs here are inferred.
* **83–86.** The [first continuous Valeriana funnel](83-cyma.webp) resolved the pointed stars but left a square brown neck visible behind the flowers. A [fixed-camera return to both species](85-retake.webp) still showed gaps between the butterwort's lobes. I made them share a circular throat. Each petal takes on its own pitch only as the margins diverge. The first join was too wide and put an older target 3.26 mm from tissue on the second seed. Broadening the two upper lobes restored that distance to 2.50 mm.
* **87–91.** At [the new Valeriana junction](87-junction.webp) the cluster rises out of an olive collar. The existing stem rings have lighter growing tips. The [INABIO account](https://inabio.biodiversidad.gob.ec/wp-content/uploads/2018/12/P15_PlantasdelosPramosdelDMQ_vers.pdf#page=28) informed the five joined lobes, three stamens and lilac to white tones. The [Loja flora](https://biblio.flacsoandes.edu.ec/libros/digital/56546.pdf#page=135) describes an exserted style ending in a three-part stigma. These minute parts remain schematic. On Brachyotum the [pink hairy calyx](88-hairs.webp) still showed a leaf emerging through its wall. I added a [wider range of postures](90-fold.webp) for the short leaves. The left-hand bell cleared, while four and three crossings respectively remain in the full plants. The [butterwort return](91-crown.webp) shows the same upper petals and two white tracks through all three powers.

### What changed on the remaining shoots

| Pass | What the lens showed |
| --- | --- |
| [92 · anthers](92-anthers.webp) · [93 · attachment](93-funnel.webp) · [94 · profile](94-silver.webp) | The paired pollen sacs carry pale grains on a bowed filament. The first version seemed to float in the lavender cup. I brought the base of each filament into a new receptacle. Orthrosanthus gets three divided anthers. A single folded rim instead of a pentagon gives the silver Eryngium head a visible sequence of florets. The small, pale lilac flowers and spiny green to silver bracts follow [INABIO](https://inabio.biodiversidad.gob.ec/wp-content/uploads/2018/12/L_PLANTAS-DE-LOS-PARAMOS-DEL-DMQ-1.pdf#page=17). |
| [95 · first sightline](95-tele.webp) · [97 · tips](97-ends.webp) and [plan](97-side.webp) | The initial cone looked like a bundle of rods. The earlier floret ring occupied only the centre of the head. Wider spacing, fluted tubes, variable lengths and forked tips brought the gold colour into the orange bracts. A few broad bracts still dominate at low angles. |
| [98 · apex](98-apex.webp) · [101 · edge](101-suture.webp) and [both species](101-folds.webp) | The red edge originally ended in a sharp step. I sampled the folded margin more densely and turned it in over the next petal. The two gentians now differ in breadth and colour distribution. The tip can still look pointed from the side. A photograph does not establish whether every adjacent pair of flowers clears its neighbour. |
| [102 · keel](102-keel.webp) · [104 · wings](104-wings.webp) | The first folded wings of Lupinus read as two flat fins. The wings now cup over the keel, while the banner has a paler patch and varies in angle down the spike. The dense tiers still produce overlaps and some leaflet tips remain angular. |
| [106 · barberry](106-honey.webp) | Rounded fruit, orange buds and deeper bells share the original red stalks. The six alternating petal positions are clearer in a frontal exposure. Minute anther shapes remain simplified. |
| [107 · remaining four](107-before.webp) · [108 · lobes](108-bells.webp) · [109 · continuous rim](109-rim.webp) | Gaultheria has separate fruiting and flowering sprays. The first pale teeth looked detached from the pink bells. The rim grows directly out of the cup now. The dark, puckered spot on a berry is a persistent calyx. The earlier locked camera in the comparison points at fruit. |
| [110 · hoods](110-hood.webp) · [111 · tips](111-tongue.webp) | Pedicularis has a curved hood over a shorter striped lip. The upward-facing tips and nearby closed buds are rounder. The pink reed orchid has deeper colour on the folded lip and a brighter column. Crowded flowers still overlap at the back of the head. |
| [113 · style apex](113-presenter.webp) | The long style of Oreocallis now bends gradually through the divided perianth before the pale apex thickens. Individual flower structure reads better when isolated. The original sparse branching and bare lower stem still show at walking scale. |

### Working at a fixed magnification

[The macro bench](macro.mjs) renders the authored surfaces with a CPU rasterizer before any GLB is written. No route or habitat is loaded. The first argument names the output, then come the model keys, output directory and optionally the rank of the organ by height. The side column looks across its heading. A saved camera file instead produces a 6×, 12× and 24× sequence for the same point and orientation. This approximates the lens in isolation, with simplified lighting and smooth vertex interpolation. Use browser pairs and field frames for final judgement.

[The camera file](lens.json) keeps measurements from local runs 03 and 04 of the 24× walk. The latter supplies the higher aim on Chuquiraga and the golden globe. It contains camera, projection and object matrices from the 24× view. The bench scales the focal length and leaves the plant and eye in place. The browser pair uses the same saved poses, game loader, game materials and a fixed two-light chamber. Run the following from this directory.

```sh
node macro.mjs oblique brachyotum,pinguicula,valeriana /tmp/cajas-flowers 2
node macro.mjs studies cerastioides,eryngium /tmp/cajas-flowers lens.json
node plate.mjs matched pinguicula-rosettes,eryngium-humile,gentianella-cerastioides optical-pose /tmp/cajas-flowers
```

The [shared whorl](../../../scripts/plant_lsystem3d_petals.mjs) uses unequal rings. Give a small basal tube only a few points and put extra samples where the ring folds into a flaring lip. Join the rings in angular order so there are no duplicate vertices on the seam. [A topology check](../../../scripts/plant_lsystem3d_optics.test.mjs) counts edge incidences in both directions. Only the two intended open ends remain. Welding the seam helped keep all 30 meshes below the 16-bit index limit even with 432 separate Valeriana flowers per shrub. The optional flower limit rose from 42,000 to 68,000 triangles for one observed plant. The standing vegetation retains the previous meshes and texture budget.

### Rebuild and compare

From the Expedition checkout, run the build without flags to write just these 30 additional GLBs. The check mode performs the same two provenance checks and also verifies every output without writing. The optional studio path allows another checkout. The output directory and specimen filter let you review a smaller trial separately.

```sh
node tools/build-naturalist-flowers.mjs --check
node tools/build-naturalist-flowers.mjs --studio ../taller-del-paramo --only eryngium-humile --out /tmp/eryngium
node --test experiments/flight/tests/naturalist-plants-optics.test.mjs
```

From this directory in Taller, use the following commands. The plate also accepts optical-wide, optical-rotation, optical-detail, optical-top and optical-field. The last uses the actual walk material for both models. The survey runs the field, top and wide views together. The walk script needs the server described above. It takes a journal photo at each selected stop in an isolated browser context.

```sh
node plate.mjs detail eryngium-humile,gentianella-cerastioides,orthrosanthus-fan optical
node plate.mjs survey pinguicula-rosettes,oreocallis-racemes,brachyotum-bells,valeriana-microphylla,lupine-shrub,berberis-shrub,gentianella-globito,gentianella-hyssopifolia optical-survey
node walk.mjs walk
node decode.mjs
```

[The timed decoder](decode.mjs) alternates original and new resident GLB bytes using the game loader. Values are the median of 17 timed runs after four warmups. They include bounding volumes and, for the optical mesh, the same normal computation as the walk. They exclude disk, network, rendering and GPU upload. Background work was substantial during this run. The difference between the two columns includes the cost of building normals. The last bench run with the camera spans and revised flowers used 34,643,984 bytes for 30 optional meshes. At pass 58 they had used 20,932,484 bytes. These measurements precede later ambient shading work. There are separate data and budgets for woody and Puya treatments.

| Specimen | Variant | Base △ | New △ | Base B | New B | Base ms | New ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| eryngium-humile | 0 | 684 | 51354 | 23324 | 1025968 | 0.056 | 5.363 |
| eryngium-humile | 1 | 684 | 51354 | 23172 | 1025968 | 0.058 | 5.477 |
| gentianella-cerastioides | 0 | 1029 | 36652 | 30860 | 685400 | 0.043 | 3.776 |
| gentianella-cerastioides | 1 | 946 | 31800 | 28292 | 595564 | 0.040 | 3.218 |
| orthrosanthus-fan | 0 | 2315 | 43782 | 62348 | 785296 | 0.092 | 4.437 |
| orthrosanthus-fan | 1 | 2105 | 30594 | 55468 | 551880 | 0.065 | 3.358 |
| epidendrum-canes | 0 | 3384 | 60180 | 99356 | 1127104 | 0.131 | 7.154 |
| epidendrum-canes | 1 | 3304 | 55852 | 95840 | 1045760 | 0.108 | 5.938 |
| pedicularis-incurva | 0 | 1932 | 56154 | 60416 | 1044304 | 0.067 | 5.844 |
| pedicularis-incurva | 1 | 1932 | 56154 | 60256 | 1044300 | 0.059 | 5.303 |
| gaultheria-shoots | 0 | 6090 | 67057 | 145116 | 1223516 | 0.113 | 6.763 |
| gaultheria-shoots | 1 | 4818 | 51096 | 115968 | 933416 | 0.093 | 4.979 |
| chuquiraga-shrub | 0 | 21164 | 66682 | 608624 | 1493948 | 1.091 | 8.668 |
| chuquiraga-shrub | 1 | 18064 | 59672 | 521564 | 1330804 | 0.901 | 7.405 |
| pinguicula-rosettes | 0 | 1285 | 36458 | 29788 | 700440 | 0.070 | 4.205 |
| pinguicula-rosettes | 1 | 1349 | 37688 | 31236 | 723820 | 0.064 | 4.323 |
| oreocallis-racemes | 0 | 7620 | 59040 | 201016 | 1177044 | 0.359 | 6.975 |
| oreocallis-racemes | 1 | 8352 | 66600 | 220212 | 1329156 | 0.422 | 7.868 |
| brachyotum-bells | 0 | 10112 | 63256 | 296608 | 1430884 | 0.700 | 9.176 |
| brachyotum-bells | 1 | 8308 | 49944 | 241748 | 1134900 | 0.580 | 8.537 |
| valeriana-microphylla | 0 | 7200 | 65952 | 315236 | 1556328 | 1.219 | 14.458 |
| valeriana-microphylla | 1 | 7200 | 65952 | 315076 | 1556328 | 0.904 | 11.692 |
| lupine-shrub | 0 | 21168 | 58714 | 599968 | 1457108 | 1.106 | 8.395 |
| lupine-shrub | 1 | 23716 | 66418 | 671804 | 1647576 | 1.266 | 9.372 |
| berberis-shrub | 0 | 25766 | 64320 | 698280 | 1532192 | 1.319 | 9.212 |
| berberis-shrub | 1 | 23796 | 57825 | 646572 | 1370840 | 1.159 | 7.633 |
| gentianella-globito | 0 | 25720 | 65320 | 617232 | 1333468 | 1.053 | 7.751 |
| gentianella-globito | 1 | 26026 | 65626 | 625028 | 1341432 | 1.030 | 7.730 |
| gentianella-hyssopifolia | 0 | 8256 | 61488 | 209024 | 1219620 | 0.384 | 7.313 |
| gentianella-hyssopifolia | 1 | 8256 | 61488 | 208860 | 1219620 | 0.377 | 7.173 |

## Four plants on the montane forest floor

Ruta 7 has four local forest companions. The chamber images below compare the primary geometry with a separate inspection mesh, followed by the second variant under diffuse light. The real forest frames come from the same four roots in Bosque de San Antonio. These are illustrative placements within the existing habitat map.

[Original field survey](00-forest.webp) · [1× context](66-forest-step.webp) · [Revised survey](66-forest.webp)

![Field camera at 6×, 12× and 24× on fern, Vallea, Salvia and Barnadesia](66-forest.webp)

### Observations and sources

* **Forest fern**. The [American Fern Society](https://www.amerfernsoc.org/about-ferns/) distinguishes separate pinnae, subdivided pinnae and emerging curled fronds. An [Azuay record](https://herbario.uazuay.edu.ec/muestras/elaphoglossum-ovatum-5495) describes brown sori on a different fern from a forest in Cajas. Here the second-order cuts leave a continuous strip down each blade. Sparse spore clusters attach to the underside of the older fronds. The branching pattern, placement of the scales and timing of emergence are illustrative. This fern has no species assignment and no nectar sites. The tip still forms a conspicuously regular spiral.
* **Vallea stipularis**. [Kew](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A836044-1/general-information) records five petals with three lobes each, a bell-like flower and heart-shaped leaves. A [local specimen](https://herbario.uazuay.edu.ec/muestras/vallea-stipularis-616) supports the alternate pale green foliage and branching pink sprays. The existing bloom size is exaggerated for visibility. The new lip, yellow anthers and lobed shoulders help at 12×. Some stems and tips still overlap in projection.
* **Salvia corrugata**. The [Universidad del Azuay shrub guide](https://dspace.uazuay.edu.ec/bitstream/datos/8784/1/Uazuay_Libro_GuiaArboles.pdf#page=61) describes opposite wrinkled leaves, a curved blue-violet tube, hood and three-lobed lower lip. The upper pairs remain closed in the model. The distinct lip reads best from the side. A nectar indicator hid it at [24×](66-forest-salvia-24.jpg). In the visitor retake the hood and stigma are visible again.
* **Barnadesia arborea**. An [Azuay collection](https://herbario.uazuay.edu.ec/muestras/barnadesia-arborea-6273) and the [FONAG riverside guide](https://www.fonag.org.ec/web/wp-content/uploads/2024/06/Guia-practica-de-identificacion-de-plantas-de-ribera.pdf#page=32) support the spines, pink florets, pale hairs and terminal heads. The inferred hairs and minute projecting styles now separate the head from the nearby leaves at [24×](66-forest-barnadesia-24.jpg). The bracts still appear stiff from underneath.

### Iterations

| Pass | Observation and decision |
| --- | --- |
| [59 · first divided blade](59-crozier-top.webp) | Alternating deep incisions changed the fern's outline but created two rows of sharp teeth. The fertile patches underneath were too close to the tips. |
| [60 · asymmetry](60-veins-field.webp) | Angled consecutive lobes towards the tip, varied sinus depth and attached the spore clusters partway along real triangle edges. Simplified the width grid. The first Vallea rim looked as though it had been cut with pinking shears. |
| [61 · two flowering shrubs](61-spike-field.webp) | Added a curved tube, hood, stamens and divided lip on the sage. The first Barnadesia heads had pale hairs standing away from the tilted cup. |
| [62 · first field run](62-forest-forest-fern-24.jpg) | The upper curl escaped the framing check in deep zoom. The exposure also revealed small gaps on the outer bend. |
| [63 · finer relief](63-pinnae-field.webp) | Adjusted the position of the hairy bracts relative to the cup and lifted the lower lip of Salvia. Broadened the young leaves on the coiled tip. |
| 64 · exact roots | The fern's reticle recovered, but Salvia stayed angular. The selected optical site shared its variant and species but was 82 cm from the plant under the reticle. Logging the actual mesh and site offsets revealed this. |
| [65 · alternative angle](65-pasture-forest-fern-24.jpg) | A continuous tube removed ring gaps around the curve. A colour break remained where the curve joined its stalk. A second sage site faced a tree. |
| [66 · flowering tip](66-forest.webp) | Reticle selection using actual surface points recovered the intended root at all 12 magnified settings across four subjects. At 1×, Salvia still chose the adjacent shoot. The butterfly and nectar marks are independent of this choice. |
| [67 · paired controls](67-roll-field.webp) · [above](67-roll-top.webp) · [habit](67-roll-wide.webp) | Shared the stipe and curl cross-section. Reallocated triangles from the Vallea calyx to more fluid shoulders, edge variation, raised veins and a less even wash of pigment in the petals. |
| 68 · fern · [Vallea](68-forest-vallea-12.jpg) | The old seam disappears. The angular brown patches behind the fern belong to background vegetation. A leaf in front of the flowers is still too straight. |

[69 · rolled shoulders](69-forest-vallea-12.jpg) follows the same Vallea from the same bearing after tapering the upper blades and lifting the tips of downward-curving leaves. One leaf still partly overlaps a bell. A branch turning away from the camera becomes quite thin.

The model can also regenerate the openings of each hanging bell and the first five tiers of Salvia tubes from only the variant index. The forest test in Expedition compares every mouth with its originating shoot. This keeps visitor targets available before the detailed model arrives. Retaining an original coloured vertex as a target is still useful for broad framing. A feeding insect needs the direction of the opening as well. The Vallea retake shows the pale nectar marks inside the lower rim. The [visitor at Salvia](../small/13-salvia-24.jpg) faces into the lateral tube while the [visitor at Vallea](../small/13-vallea-24.jpg) hangs below the bell.

### The trunk behind the curl

Hiding the tall fern in a private render isolated the dark projecting polygons behind the subject. The lower shaft and the upper whorl use different types of old stipe. The [University of Auckland stem guide](https://www.nzplants.auckland.ac.nz/en/about/ferns/structure/stem.html) and [Flora of Australia](https://profiles.ala.org.au/opus/foa/profile/Cyathea) informed a general treatment of the fibrous mantle, leaf scars and spent stipes. They describe structural examples from elsewhere. They provide no local species identification.

[71 · first revision](71-forest-forest-fern-12.jpg) removed most of the projecting tabs but left dark diamond shapes. [Pass 73 at 12×](73-forest-forest-fern-12.jpg) and [24×](73-forest-forest-fern-24.jpg) kept each scar near the surface and carried the surrounding bark texture over its rim. The camera recognised the same fern at all three magnified settings.

### Reproduce the local forest study

Run from Expedition. The build uses the existing GLB writer in Taller and the game's own vendored three.js. It adds no package dependency and requires no texture conversion. The primary generator determines every stem, branch and inflorescence. An optional callback paints the detailed organs and leaves its structural random stream untouched. Both the original and the inspection bakes are checked byte for byte.

```sh
node tools/build-naturalist-montane.mjs --check
node tools/build-naturalist-montane.mjs --only forest-fern --out /tmp/fern
node --test experiments/flight/tests/naturalist-plants-optics.test.mjs
```

From this directory in Taller, [the forest harness](montane.mjs) runs the actual game against the Naturalist server. It reads the original scatter in an isolated local browser session, aims the field camera and reports the selected species, variant, target mesh and distance in metres between requested and selected roots. The temporary camera positions are test tripods. Terrain, visibility, lighting, scene placement and the simulation still come from the game. The seed and time of day are held fixed. Moving visitors can occupy different poses.

```sh
node plate.mjs forest forest-fern,vallea,salvia,barnadesia optical-survey
node montane.mjs 00-forest
node montane.mjs forest forest-fern,vallea,salvia,barnadesia 1,6,12,24
WATCH='watch=montane-edge' node montane.mjs edge barnadesia:0:0.65:2.9
node decode.mjs --montane
```

The optional row fields are rank by distance from the initial viewpoint, additional yaw in radians, unscaled camera distance in metres and the vertical offset below the highest-contrast bloom. Zero rank chooses the nearest plant. The forest fern uses a fixed point at the curl. Use a label starting with `00-` for the archived control. A different `WATCH` query selects other habitats, including `watch=cushions`.

The two approved variants and one additional seed keep all axis segments and all 336 original fern pinna tips per plant. Every pinna origin was checked on its supporting segment. The 18 flower samples and two fern references are within 1.83 mm of tissue, the largest change in a bounding corner is 5.40 mm and the eight optional files total 7,161,252 bytes. These decoder medians use the same alternating resident-byte method as the trail measurements. They exclude file access, rendering and GPU transfer.

| Specimen | Variant | Base △ | New △ | Base B | New B | Base ms | New ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| vallea | 0 | 12152 | 41360 | 333216 | 953076 | 0.302 | 4.980 |
| vallea | 1 | 11616 | 39444 | 317680 | 908240 | 0.271 | 4.419 |
| salvia | 0 | 11368 | 37464 | 279872 | 780324 | 0.253 | 4.380 |
| salvia | 1 | 11368 | 37464 | 279868 | 780320 | 0.255 | 4.276 |
| forest-fern | 0 | 4130 | 41504 | 108496 | 967220 | 0.103 | 4.555 |
| forest-fern | 1 | 4130 | 38924 | 108492 | 908416 | 0.108 | 4.312 |
| barnadesia | 0 | 19724 | 41564 | 513940 | 994612 | 0.420 | 4.700 |
| barnadesia | 1 | 17196 | 36396 | 448212 | 869044 | 0.376 | 4.341 |

## Three flowers revisited

![Vallea from below, a Salvia whorl and an Oreocallis raceme, earlier above and kept below](116-closing.webp)

* **Vallea.** Each anther was a pointed double cone that pinched before its tip. It is now an oblong with a dark slit and an open pore. The landing face at the tip did not move, so all 1,152 butterfly foot contacts still hold.
* **Salvia.** Opposite flowers were mirror images. The bow, sway and twist of the tube, the hood and the lower lip now vary with each flower's position. The nectar opening stays at the same point.
* **Oreocallis.** Each node carries a pair of flowers instead of one, with a longer tube, four rolled segments and a small bract. Lower flowers have rolled back furthest. The leaves use fewer columns to pay for this. The largest bake has 65,400 triangles, down from 66,600. [At 24× beside Ruta 1](117-focus-oreocallis-racemes.jpg).

## What to check next

1. Follow the same pollinator over several full visits from the side and from underneath. The ranked colour samples are suitable for finding a conspicuous flower but can fall on the outside of a closed bud. Prefer explicit openings and approach directions for subsequent species.
2. Inspect the backs of overlapping leaves and flowers in motion. The centring checks establish which root received the optical mesh. At 1×, another shoot may still win. Stress-test that handover while walking through a dense colony and while changing the field of view continuously.
3. Develop additional growth stages at constant contact positions. The original crown architecture remains sparse on Oreocallis and unusually regular on Valeriana. A density adjustment needs new primary bakes, placement checks and companion silhouettes. Keep that change separate from the optical organs.
4. Repeat a small field subset on lower-memory hardware. Node generation and decode costs are diagnostic only. Smooth close observation depends on subject acquisition, memory pressure, upload time and sustained frame pacing.
