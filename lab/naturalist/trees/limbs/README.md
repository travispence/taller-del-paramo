# The trogon’s perch and the sarar’s low arms

The [two perches](feet.webp) show why a joint that looks right in the round can fail from the trail. The camera looks along one fork, compresses a second and lines up the trogon with a third limb on a different tree. Earlier views are on the left of each pair. [Walking and then using the camera at San Antonio](shade.webp) and [doing the same at the travelling flock](flock.webp) give the approach, 6×, 12× and 24× at each stop. Both stations use plant seed 155.

[Two more bearings](critique.webp) revisit the middle images in the [mature tree study](../mature/README.md) from 5.6 horizontal metres at 3×. The jigua's low branch now grows out of a flared base. The exposed length between the saddle and foot curves as it narrows. The sarar has a darker, slender return and light growth on the upward surfaces. I kept the relatively straight *Ocotea heterochroma* stem and grey, cylindrical *Weinmannia fagaroides* form from the [Azuay guide and herbarium records](../mature/README.md#walking-out-of-the-shade). Load, scars, competition for light and the precise pattern of the canes are visual interpretations. Neither species gets the torn, rolled bark of a mature Polylepis.

## Where the first attempts fell short

* [R00–03, two rows in reading order](tension.webp). R00 is the previous local woodland. The first curve removed the square step but also hid most of the rising arm against the trunk. R02 separated the two in depth, leaving a rather tubular bend. R03 broadened the underside where the branch meets the stem, added a raised lip and [small broken side buds](cuffs.webp). Each block shows jigua above sarar, with seeds 155, 526 and 897. See [the reverse face](reaching.webp) for R00, R01, R02 and R06 at another bearing on 155 and 897.
* R04 moved the last climbing samples towards the level 8 cm run under the foot and eased lateral deflection. With four game seeds and 720 additional seeds, the largest turn *before* the foot in the sarar inspection mesh fell from 56.9° to 37.4°. A [look down the last shoot in R04 and R06](taper.webp) still makes some limbs appear abruptly clipped when the viewer looks along the thin return. The smaller terminal axes now carry the bases of their leaf blades on the actual curved wood.
* [Behind the trogon](hook.webp), in reading order, R02, R05, R06 and the retained form. A ray above its head met Miconia wood about 22 m from the lens. Two individually softened joints still gave a squared hook in R05. R06 used a single sweeping arc, but ended abruptly under the panicle. R07 turned the final tangent towards the seat. These changes apply only to the three non-watch forms at middle detail. Hashes of the indices and attributes on the feeding specimen matched at all four levels. The other forms save 12 triangles each at that level.
* R07 moved the lowest crown collars apart and gave their inner runs unequal dips. One generated sarar, seed 774553834, put a crown arm just 14.2 cm from the test point 13 cm above a perch. R08 capped the downward displacement of the sarar's first crown arm. The rear shoots also vary in reach and fan size across the stand. A second sweep of 7,204 seeds per species found no crown arm centreline within 19 cm of a test point. The nearest was 22.8 cm on another sarar. This clearance probe does not check every twig, blade or possible bird pose.

## What crosses the whitestart's face?

In the 24× flock view, a dark bar goes straight across the yellow face. The [same frame with selected layers hidden](face.webp) shows the live view, then the scene without the body mesh, then the scene without the nearby Polylepis foliage. The stripe vanished with the body and remained when the foliage went away. A layer probe at (608,369) in the 1280 × 800 frame also identified the bird's own body material. The apparent obstruction belongs to the bird. Its face and bill remain hard to separate at that particular angle.

## Form through the stand

[The same three seeds](angle.webp) · [Walking, middle and close detail](axis.webp) · [Wood exposed](leaders.webp) · [Looking up](overhead.webp) · [Four whole trees per species at walking detail](rhythm.webp). The last plate adds seed 1268. The leaders and outer silhouette still come from the established scaffold. Across all three detailed levels the same forks support the birds. Each branch between them follows the same control points. On 724 seeds, the inspected centreline remained within 6.9 cm of the walking one and within 3.9 cm of the intermediate one. Positions at the seat itself stay fixed.

[Across San Antonio](gap.webp) and [further back at both trees](distant.webp) show what these changes can do at a distance. The last view of the sarar still contains sharp, repeated branches. At image positions (432,625) and (681,277) in the 1216 × 760 capture the front wood belonged to two *Polylepis* layers at 4.05 and 7.91 m respectively. Neither is part of this branch generator. The shared contact layout and small pool of seeds limit how much neighbouring trees can differ.

## Repeat the checks

With the Cajas Expedition and Taller repositories alongside each other, run the following from this page’s parent directory. Start the game server with `npm run naturalist` in Taller. The game views expect port 8796, configurable through `NATURALIST_PORT`. Use `PLAYWRIGHT_MODULE` to select a local installation. `BOUGH_RAYS=1` adds private layer checks. The camera sequence uses high vegetation, fixed date and random seed 82943. It steps through frames 12, 30, 46 and 63 in order. The controlled plates use the game materials with a neutral light rig. The game images preserve the actual environment. Other ongoing scene edits can affect foliage and animal poses.

```sh
node render.mjs study flank,slant,rest,cuffs,role,leaders,shoulder,rhythm /tmp/branches
node transect.mjs study /tmp/branches joints
node understory.mjs study shade,flock /tmp/branches perches
```

In Cajas, `experiments/flight/tests/naturalist-trees-forks.test.mjs` checks the centreline, reserved perch space and the woodland Miconia. The main tree test reads the bark rings to check the actual terminal centres, including the repeated seam on the coarse trunk texture. UV seams, mount windows and animal contacts remain separate checks. Across 728 sampled seeds the maximum triangle counts by detail after the silhouette were 966, 4,610 and 22,399 for jigua, and 978, 5,984 and 24,825 for sarar. The new shapes stay in the same instance batches.
