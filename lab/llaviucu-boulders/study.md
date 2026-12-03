# Llaviucu boulder study

[Open the study](./index.html)

## Field references

The two WebP files are copies of Travis’s supplied photographs in the Cajas Llaviucu field walk. The camera positions, rock dimensions, and species are unknown. The study models a patch of terrain in local metres. Its layout, burial depths, and substrate moisture are estimates.

- **Meadow erratic.** A large broken block occupies the right foreground. Two much lower stones emerge through short grass to its left, with a clear opening between them. The main rock has pale exposed faces and dark joints with localized green growth. The block is cut off at the frame edge, and grass hides part of its base. The photo supports a contrast in apparent size and cover. It cannot give a burial depth or establish a moraine crest line. [Meadow photograph](./erratic.webp)
- **Stony channel.** Several block-sized stones interrupt a narrow channel. Smaller pieces collect in the intervening spaces. The grass is taller at the margins. Three groups along a curved bed reproduce this contrast at patch scale. The study does not model discharge or reconstruct the individual stones. [Channel photograph](./streambed.webp)

## Comparison

Change **Placement** to compare the same shape seeds, sizes and orientations under two placement rules. The meadow groups have an isolated dominant block, smaller companions and grass openings between groups. The channel groups follow three sections of the bed. A clearance check keeps centers from collapsing onto one another. The independent scatter control draws positions across the same bounds. Both use the same triangulated ground and seating rule.

| Seed 4477 | Rocks | Median nearest neighbor, grouped | Median nearest neighbor, scatter | Main rock base below terrain at center |
| --- | ---: | ---: | ---: | ---: |
| Meadow | 18 | 1.01 m | 1.67 m | 0.55 m |
| Channel | 62 | 0.41 m | 0.65 m | 0.17 m |

These are generator outputs. The spacing statistic measures horizontal center distance, so differently sized stones can leave different visible gaps. At field burial, every basal vertex was below its local ground triangle and every stone retained an exposed top in both example groups. The lowest sampled terrain height under the rotated basal footprint sets the seat. The burial control then lowers it by a fraction of the rock height. A steep slope can still bury too much of a rock or leave a lip overhanging. Reject or relocate such a placement in a park-scale pass.

## Growth on the same hosts

In the meadow photo, pale mineral-colored projections alternate with dark gaps. Olive and yellow-green tufts stop and start along the edges of several small shelves, including near the crown. In the channel photo, pale upper faces contrast with darker lower margins, caught stems and intervening gravel. The photographs resolve these contrasts and their position on the rocks. Moisture, lichen identity and fungal presence remain unmeasured. Open **Exposed face** or **Moss pocket** to see a crop beside the generated host. Click the crop for its full frame.

The model retains bare mineral windows between thin, warm grey lichen islands. A dampness estimate combines the depth of the local fracture, proximity to terrain, and shelter from neighboring stones. Broken mats favor the lips of these pockets. Some deep cracks remain bare and dark. Cushions vary in thickness and tone with local cover. An exposed upper face can still have a small mossy ledge.

**Pocket model** treats fruiting bodies as an illustrative possibility where moss and trapped organic substrate could support them. It looks for upward-facing, unobstructed triangles with moss and pocket cover above terrain. A seeded occupancy rule leaves many eligible hosts empty. An occupied host has one to three tan or ash puffballs from the Taller fungi collection. The location of each body comes from its supporting triangle. Use the form overrides to examine a candidate pocket, or select **None** to inspect the moss alone. The exported recipe records the chosen mode and each mounted body.

## Reuse in Cajas

**Download patch recipe** saves the chosen setting, layout, seed, burial scale, and treatment, together with each rock’s stable ID, shape parameters, size, yaw, and seated position. Enabled fungi also carry the host-local point, normal, triangle index and individual body recipe. Distances are metres. Y is up and yaw is in radians. A generated recipe can be used independently of the reference photographs.

1. Use `arrange` and `specimen` from [placement.mjs](./placement.mjs) to recreate the local rock list and geometry. The fractured erratic scales the studio’s plane-sided boulder uniformly. The revised form key is `fractured-erratic-v2`. Pass revision 1 to `specimen` to regenerate the earlier geometry. The three principal rocks use the shared 24/48 support.
2. In a candidate Cajas patch, transform the rock XZ coordinates and yaw into the game frame. Call `seatRock` on the actual playable terrain, then keep that seated transform for rendering and collision. The exported absolute heights describe the workshop terrain.
3. Run `paintHost`, `pocketRoots`, and `cushionSites` from [growth.mjs](./growth.mjs) against the seated host and its neighbors. For a low-cost trial, bake the colors and cache a few fungal meshes by recipe. Local root coordinates refer to the exact exported geometry recipe and triangle ordering. Refit them when the mesh changes.
4. Inspect the first park patch from the valley floor and at arm’s length. Compare exposed heights, open ground, the contact between each fruiting body and the moss, and whether fine coverage survives the game's material and lighting.

Repeat the paired seed, ground contact, and root checks with `node --test lab/llaviucu-boulders/study.test.mjs`. The reference photos remain separate from the recipe export.

## Matched fracture and ground-contact pass

[Field photograph and matched renders](./index.html#fractures) · [Three-panel detail](./comparison.webp) · [Stream builder](../stream-reaches/#steps)

The reference is Travis’s Llaviucu meadow photo. Both model images use patch seed 4477, rock seed 4171015352, yaw 2.2577 rad, and the original fitted seat. The boulder camera stays at azimuth 0.35 and elevation 0.38 rad with the original 37° field of view. The photo’s actual camera pose and fracture depths are unknown.

The revised coarse mesh retracts the old joint and adds two terminating, oblique cuts. The finer mesh subdivides that revised support. The maximum corresponding vertex movement on boulder 1 was 0.214 m. The lower edge uses actual triangle crossings with the local ground to locate tufts. Moss coverage follows irregular damp patches at that boundary and the existing crevices. The controls for boulder burial, surface treatment and experimental fungi still use the seated host.

In the stream builder, **Llaviucu bank boulders** places the three seeded groups along the current reach. Each group follows the bank as a unit. The builder samples the rendered bed triangles to seat each specimen after edits to relief or fall. New grass roots must be above the local water surface. Legacy stones and plants give each new boulder room. The water shader receives nearby boulders as wake sources. Stream dimensions and vegetation are visual estimates.

## Matched lichen and crown-moss pass

[Photo and matched renders](./index.html#comparison) · [Full-size before](./cover-before.webp) · [Full-size after](./cover-after.webp)

The local Geo Workbench records *Armored harvestman on a lichen-covered rock* and *Pale branching lichen on a low rock* at Llulluchas show two different forms. One makes pale, irregular plates around windows of stone. The other rises in small, branched tufts. *Mossy boulders in the grass* at Racar shows cushions spilling from crowns onto shoulders. *Open puffballs on a mossy bank*, labeled Llulluchas, shows fruiting bodies among moss, soil and woody debris. The underlying Llaviucu photograph supplies the boulder reference. The comparison sites supply growth forms. Species and actual colonization of this boulder remain uncertain.

Surface recipe `llaviucu-microhabitats-v2` keeps the fractured host and camera. Moss accumulates on selected crown patches and damp lips. Flat crust leaves mineral gaps, with raised tufts confined to exposed upward-facing patches. Crown moss alone cannot qualify a bare ledge for a puffball. Automatic fruiting uses the existing tan and ash puffball forms on modeled organic pockets. Manual studio overrides remain available. Cajas uses surface colors on approach and adds branching relief to cluster anchors in the near WebGL view.
