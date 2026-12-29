# Naturalist workshop · Cajas Expedition

Begin with [the paper forest](http://127.0.0.1:8796/lab/naturalist/?id=plant:polylepis-3d&mode=compare), [the culpeo](http://127.0.0.1:8796/lab/naturalist/?id=culpeo&mode=compare) or [a bird on rañas in the actual game](http://127.0.0.1:8796/lab/naturalist/?page=field&site=shrub.viburnum-triphyllum&lens=12x). The workshop uses the code in the sibling Cajas checkout. The playable game is mounted on the same local server.

```sh
cd ~/Projects/taller-del-paramo
npm run naturalist
```

Use Node 22 or newer and the normal Taller dependencies. The optional original workshop links open the existing Taller server on port 8788, started separately with `npm start`. Start the new server on port 8796 or set `NATURALIST_PORT`. Both repositories should be siblings on disk. Keep the two reference Git revisions available for the live comparisons.

## What to look for

| Stop | Try this |
| --- | --- |
| [Specimens](http://127.0.0.1:8796/lab/naturalist/) | Search by a journal name, number, habitat or scientific name. Turn the specimen, double-click a detail, then use 6×, 12× or 24×. Compare the previous build or change the second seed. Switch the lighting. The menu changes with the generator. |
| [In the field](http://127.0.0.1:8796/lab/naturalist/?page=field&site=epiphyte&lens=24x) | Watch the spotted lip of an orchid emerge from the earlier yellow form. Step back to see what holds the plant. Slide between visits, inspect the specimen or open its real habitat. |
| [Iterations](http://127.0.0.1:8796/lab/naturalist/?page=history&family=puya&set=spike) | Compare the stages of one feature, including experiments that were superseded. A plate can contain multiple angles or phases. Open it at full size to check edges. |
| [Field films](http://127.0.0.1:8796/lab/naturalist/?page=history&family=motion) | Follow two birds to their flowers or watch a llama, rabbit and bear on the hillside. Select another subject or use the previous and next arrows. Each film opens paused. Use “Inspect model” to examine the same species. |
| [Explore](http://127.0.0.1:8796/experiments/flight/?watch=llaviucu-valley&site=fruit) | Start in Llaviucu by the fruiting tree. Open the field camera with P or the camera control. A visitor may turn away or leave. The notebook and shutter use the game's usual discovery rules. |
| [Walk](http://127.0.0.1:8796/experiments/flight/botanical/index.html?plant=pinguicula-rosettes) | Move through the Ruta 1 botanical stops. Choose a plant and follow it all the way into its flower. Inspect how the ground changes around a very small rosette. |

Read the **[species register](SPECIES.md)** for an assessment, evidence and remaining work on each of 225 journal entries plus five studies. The 145 bird entries have 177 guide forms. The workshop also includes alternate flowering, perched and planted versions of a single species. Some entries in the lake study use the original illustrated views. The number of journal entries stays the same.

[Keep a specimen and export a reviewed model](workbench/README.md) explains the difference between a PNG, a repeatable recipe, static geometry and a local inspection bake.

## Working record · 29 December 2026

The [modelling guide](MODELING.md) records what carried across from the original [Polylepis](../../experiments/polylepis/iteration-log.md), [Gynoxys](../../experiments/gynoxys/README.md) and [Puya](../../experiments/puya/README.md) experiments. The [reference notes](field-evidence.md), [motion sources](motion-evidence.md), [cross-family review](peer-review.md) and [in-game review](field-verdict.md) describe the evidence and the limits of these interpretations.

| Work in the game | Illustrated record and remaining difficulty |
| --- | --- |
| Polylepis | [Paperwood](paperwood/README.md) follows the three existing Stage 34 forms from the five-sided wood through lifting sheets, wet shoulders and compound terminal foliage. Look under a curved leader against the sky. An underlying fork or a distant spray can still show its original flat section. |
| Woodland | [Architecture](trees/README.md), [Llaviucu and San Antonio](trees/stand/README.md) and [three mature barks](trees/mature/README.md) cover root shoulders, variable crowns, broken wood and selecting a mounted subject through a moving lens. A nearby tree can hide a substantial part of another tree. |
| Flowers | [Field and trail plants](plants/README.md), [passionflower and orchids](plants/forest/README.md), [Puya](puya/README.md), [seven highland shrubs](thickets/README.md), [Miconia and toucan](trees/panicle/README.md) and [composite heads](plants/composites/README.md) cover the contacts between stems, pollinators, tentatively identified plants and their hosts. The exact depths of nectar visits and several flowering stages remain inferred. |
| Ground and water | [Grass, fern and litter](sward/README.md) and [the Illincocha shallows](shallows/README.md) show how much of a photograph comes from around a subject. Floating foliage needs a convincing intersection with the water. Small exposed tops can still disappear in dense grass. |
| Mammals | [Nine sets of proportions and coats](mammals/README.md), [feeding and foot placement](mammals/feeding/README.md), [Luspa grazers](mammals/llama/README.md) and [bear and rabbit](mammals/highlands/README.md). The low feeding poses can take a muzzle out of a tight 24× frame. |
| Birds | [Generators](birds/README.md), [specialist rigs](birds/custom.md), [perching feet](birds/grip/README.md), [scrub birds](birds/scrub/README.md), [bills and owl faces](birds/faces/README.md), [blind comparisons](birds/lookalikes/README.md), [waterbirds](birds/water/README.md), [hover and trainbearers](thickets/README.md#from-the-first-stroke-to-the-last) and the [individual roster](birds/species.md). Watch the direction of the folded primaries, the wrist in flight and how the toes meet the perch. Some small flycatchers remain hard to separate. |
| Small wildlife | [Frog, insects, spider, bat and lake life](small/README.md), [Piper as a perch](streambank/README.md) and [flight studies](small/visits/README.md) cover joint motion, toe pads, wing structure, membranes, silk, small swimming forms and their portrait views. A still can hide a poor landing or a momentary intersection. |

## Reading the evidence

The starting game was sampled at 15 stops. The specimens and early family studies read `1978a4e`. The flight work that landed during the study is held constant in the later paired game visits using `d0654fa`. The server reads these revisions with Git without switching branches. The Cajas manifest controls which local game assets it serves. The server binds to loopback and accepts reads only.

A **specimen plate** uses a real generator on controlled ground. A **field plate** is a frame from the running exploration game. The comparison script checks the same visit, position, view angles, lens, seed, light setting, drawing buffer and renderer before accepting a pair. Dynamic pose, canopy cover, focus, a moving subject and the artist's specific aim interventions are described in the appropriate study. A guided view of a shrub repeats the original camera choice. The bromeliad comparison gives the earlier build the current flower aim. A **motion study** can use a controlled pose sweep or a visit to the actual location. Read its caption before comparing speed.

Original field photographs by Travis Pence are local references under [Taller's credits](../../CREDITS.md). Other records are linked to their owners. The simulated encounters do not establish wild sightings, locations or host preferences. The project remains local.

## Next work in order

The December study stopped partway through its last bird, tree and small-wildlife passes. The listed bird and flower faults were corrected afterwards. [Two small bird marks remain](birds/faces/README.md#still-open).

The plates here are reduced copies. Each sequence keeps its first and last stage, and a pass without a link had its picture removed to save space. The full set is in `output/originals/` on the Mac where the study was made. Git ignores that folder.

1. Keep the subject in sight through approach, a feeding pause and departure. Check actual shutter results and how steadily the finder refreshes in the densest part of the forest.
2. Revisit tight botanical views with the exposure fixed. Inspect a flower from below, the dark side of a turn and an entire supporting stem. Check the waterline at Illincocha and the exposed grass just behind a short plant.
3. Compare the least differentiated birds without their names. Preserve subtle distinctions in diffuse light, on the open wing and in the journal.
4. Test the expensive first change of detail and warm visits separately. Extend measured device coverage beyond Chrome on the development Mac when other hardware is available.

