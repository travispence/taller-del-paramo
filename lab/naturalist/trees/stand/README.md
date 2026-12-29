# Beneath the Llaviucu canopy

The original [tree trials](../README.md) concentrated detail on the branches carrying animals, flowers and lichens. A 24× photograph also shows the tops behind those branches. That changes the apparent scale of the foliage.

Compare the [swordbill at the flower](nectar.webp) and the [toucan taking fruit](fruit.webp) before and after the work on surrounding trees. The left and right frames use the same camera, zoom and animation frame number. The birds and other plants also evolved between studies. At the [bromeliad](bromeliad.webp) the opening between two limbs now reveals small branching shoots below the distant trunks.

## What the bird sees

The [swordbill](nectar-mask.webp) and [toucan](fruit-mask.webp) pairs show the game frame at left, then a diagnostic material in the same pose. Red marks the painted oval clouds, blue the older fine sprays, yellow the wood and green the modelled plants. The animal and the rest of the terrain retain normal colours. The oval clump beside the swordbill belongs to its vine's support. At the berry perch the dark background combines both sorts of leaf card.

The [epiphyte comparison](edge.webp) shows the patch at upper left even after removing the valley planting. Hiding a mesh by toggling its visibility gave a misleading reading because the view system can reinstate it on the next draw. A second check used layer masks across every active material batch. Two probes, at pixels (114, 138) and (355, 145) on the 1,280 × 800 frame, identified the native montane arrayán crown. [Removing that crown](remove.webp) isolates it. The bromeliad's supporting tree is a separate specimen.

## Changes under the lens

| Study | Observation |
| --- | --- |
| 01–02 | In the [first two geometry studies](reach.webp), the same berry perch sits under leaves that point mostly upward, then under unequal sprays that also droop past the wood. The first tree leaves too little overhead cover. The second keeps a clear path to the berries. These two are isolated CPU projections with approximate lighting. |
| 03 | At walking distance, bind three sprays to the parent limb. In the close model, distribute fourteen on the final section of each daughter, keeping the previous number of planes. A [middle-distance arrayán](arrayan.webp) keeps its divided crown. [The live swordbill frame](nectar-03.webp) resolves the front shoots, but exposes a distant shrub face that had been hidden by the old ellipses. The [berry tree](fruit-03.webp) has too much dark diagonal repetition behind the bird. |
| 04–06 | [Three sheet trials](sheets.webp) move daughter groups from a single fan to unequal joints on a bent leader. Lowering the side spread and leaving clearance around every tile prevents truncated margins. Rotate each plane about its own growing axis instead of shearing the leaf shape. Soften grazing edges before they become streaks. The distant shrub now uses the same spray helper. |
| 07 | Give the two montane stands their own poses of the same arrayán and sarar sprays. Match their cast shadows to the correct texture. Preserve the old projected heights as the scale reference. The [garden at 6×](mounted.webp) is still open between the two branches. |
| 08 | The upper-left black patch is gone, but a screen of dark ovals still fills the right of the [24× comparison](infill.webp). Masking only the middle-distance arrayán material in the centre frame reveals a second tree model underneath. Both levels contribute to the final picture across the transition. |
| 09 | In the right-hand frame each simplified branch carries three shoots on the same sheet as the closer crown. Each starts on the straight middle-distance stem. The closer curved stems and their simplified counterparts follow different paths, so the two models need distinct attachment points. |
| 10 | Check the [nectar visit](nectar.webp) on frame 89 and the [berry contact](fruit.webp) on frame 73. The feeding flower and bill are clear. The right edge still shows some angular broad leaves outside the spray layer. Behind the toucan the new canopy is dense but lets in points of light and small views of the farther tree. |

The [procedural sheet](../arbor-atlas.mjs) fits sixteen tiles in 1,792 × 1,792 pixels. From upper left it shows full and lateral branches for Miconia, arrayán, palo de rosa, Vallea, Hedyosmum, jigua, trensa and sarar. The branching, opposite or alternate presentation, main nerves, smaller leaflets and felted backs draw on the [models and references in the first study](../README.md). These are illustrative brush shapes. The close botanical specimens retain their detailed leaf geometry. Reusing the arrayán-style tile for a leafy support does not identify that support to species.

## San Antonio

The [June transect](walk.webp) reads across each row. First, face the canopy watch from eye height at 1× and 6×. Then look upward from under the crown and back from the neighbouring slope. Finally look down the trail toward the west and back toward the trogon from the side. The [higher viewpoint](rise.webp) shows the transition to distant woodland across the slope. These are in-game views from survey positions above the sampled surface, not access or navigation suggestions. The June check used seed 61461 and reduced motion. The December photographic checks used seed 82943 and normal motion. Calendar dates exercise wildlife availability. They do not introduce different seasonal foliage.

## Scope and cost

The shared sheet adds 574,644 bytes in transit when supplemental tree textures are enabled. Allow about 16.3 MiB for RGBA pixels and mipmaps on the GPU. Texture or download failure retains the earlier mapping as a fallback. No extra geometry tier, instance pool or draw pass was introduced. The mounted plants keep their geometry and contacts. The eight tree forms retain the same maximum sampled triangle counts of 1,000, 5,898 and 24,656 at the three active levels. Both montane crowns use 3,276 triangles each. The wood and epiphyte positions are byte-identical with and without the new sheet. The new tests check each projected stem base against the actual supporting shoot.

At the nectar stop the camera points between the feeding flower and resting perch. At 24× the earlier inspection selector picked an Axinaea shrub behind that gap. Adding the midpoint of the two local anchors to the existing vine samples restores the passionflower at 6× and 24×. The selector still promotes up to one tree and one other plant. The [regression test](../../../../../cajas-expedition/experiments/flight/tests/naturalist-trees.test.mjs) recreates the competition with a shrub just off the reticle.

These are submitted valley counts from the first in-game replacement. The final camera checks at 09 and 10 returned the same stand counts and inspection targets as 03. Draw counts are not frame timings.

| Observation at 24× | Earlier triangles | After 03 | Draws, both | Inspection after 03 |
| --- | ---: | ---: | ---: | --- |
| Nectar | 136,735 | 136,369 | 48 | Passiflora + arrayán |
| Fruit | 115,058 | 115,058 | 19 | Miconia |
| Epiphyte | 93,019 | 93,019 | 11 | Bromeliad + arrayán |

The 48 scoped tree, forest, flora, montane and Illincocha tests pass. Both montane forms have 234 simplified shoots each. Tests verify every new shoot meets its own support and that the wood vertices and index buffers remain unchanged. The balanced walk test peaked at 59 tiles, 212 instances, 77,808 triangles and 94 draws across the sampled frames. The sheet also regenerated byte for byte.

A shooting angle nearly parallel to a spray can still expose its flat support. From very close up it is possible to see where the illustrated foliage gives way to individually shaped leaves. The lighting and visibility checks used desktop Chrome. Physical phone performance and texture memory remain unmeasured.

## Reproduce

In the trees lab, run the shared comparison server as described in the [main notes](../README.md). The sheet generator uses `@napi-rs/canvas`, configured through `CANVAS_MODULE` if it is outside the local runtime. The example writes a preview only.

```sh
node arbor-atlas.mjs /tmp/arbor-sprays.webp
node understory.mjs current nectar,fruit,epiphyte.bromeliad /tmp/trees check
node understory.mjs sources epiphyte.bromeliad /tmp/trees probe
node understory.mjs visits nectar,fruit /tmp/trees compare
node understory.mjs materials fruit /tmp/trees mask
node transect.mjs current /tmp/trees under
```

Earlier stages are documented as images. Current diagnostic frames show the new sheet in cyan. The probes and fixed camera handles are injected into isolated Playwright pages only. The game stores neither the probes nor the test photographs.
