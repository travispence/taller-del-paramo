# The spur beneath the berry

[Bird studies](../README.md) · [Feeding visits](../feeding.md) · [All 145 species](../species.md)

In the [Llaviucu fruit stop](http://127.0.0.1:8796/experiments/flight/?watch=llaviucu-valley&site=fruit), follow the nearest foot as the toucan takes a berry. The toes stay across the crown of the narrow bough. The hock swings forward and the rear leg straightens. When the head comes back up, both legs settle into their earlier angle.

![Watch, reach and lift on the same Miconia spur](pluck.webp)

The face camera follows the eye. The raised tip leaves its frame on the last row. Look at the left profile there for the lifted fragment and at the middle panel for the toes.

## What was slipping

A standard grip curled across an imaginary transverse perch. This bough runs **along** the bird. Below, alternate the old and revised stance, then the old and revised reach. The opposite profile catches daylight under the old claws. The low angle shows how the feet used to extend clear of the wood. All four rows use the running game, simulation seed 41703 and the same three cameras.

![Before and after standing, then before and after leaning](balance.webp)

The two feet now overlap in profile. One is 12 mm ahead of the perch marker and the other 12 mm behind it. The short inner toes come over the ridge. Longer outer toes hook the sloping sides. The [Ramphastidae anatomy account](https://lafeber.com/vet/basic-information-sheet-ramphastidae/) describes toes II and III forward and I and IV behind. The chestnut feathering around the legs is separate from the [red undertail coverts](https://animaldiversity.org/accounts/Andigena_hypoglauca/). The dimensions and joint travel come from the game’s bird and tree. They are an artistic fit to a known support, without a general physics solver.

## Field inspections

![Earlier game controls at 24×, from the side, both feet angles, underneath and at the face](survey.webp)

**45** · Five views at frame 29 with simulation seed 82943. At this angle the toucan’s eye ring, bill seam and red vent read more clearly than its grip. On the swordbill the narrow toes arch over the crosswise twig. The wing hides most of the leg and the nearest foliage obscures the profile in this direction. The Crimson-mantled Woodpecker holds the trunk convincingly from across the clearing. At this distance its straight legs and hard-edged tail resemble a brace.

[Second seed and opposite sightlines](angles.webp) · At frame 43 with seed 41703, the swordbill’s feet are planted and the long bill projects clear of its cheek. The woodpecker’s visible claws meet the bark but foliage hides the reverse side. Its tail and almost parallel toes deserve a separate climbing study. The [woodpecker foot study](https://bdml.stanford.edu/twiki/pub/Main/PerchingPapers/BockAndMiller.pdf#page=16) illustrates lateral support and the role of the fourth toe. This pass concentrated on the measurable toe error at the toucan’s feeding stop.

![Successive grip and hock studies on the same game frame](search.webp)

* **46 · A** — Fit two opposed pairs per foot. The outer nails sit much closer to the wood, but the pads arch high above it. The shin and thigh still meet abruptly.
* **47 · B** — Curve each digit through its own pad and hook. Check against both close tree meshes. The nail tips stay in place during the reach. The cuff still looks like a block.
* **48 · C** — Add individual chestnut tips over the hock. Sharp triangular ends looked prickly in software. Round the ends, then inspect in the game. Even the shorter feathers look pasted onto the leg in grazing light.
* **49 · D** — Recess the lower tips, grade the feather roots into the leg and use the wing’s fine grain on the cuff. Shorten the repeat on the bare shank and keep the nails dark. The rear hock now travels about 3 mm farther forward than the near hock during a bite.

## Contact and cost

In a posed comparison with bird seed 41703, the largest distance from a nail tip to the nearest wood triangle was 19.85 mm with the earlier ordinary perch. The revised maximum measured 0.65 mm across all eight tips and tree detail levels 2 and 3. The check uses the first vertex of each terminal ring, which has a 0.08 mm radius. It measures distance to the surface, without distinguishing slight penetration from a small gap. The Cajas test `naturalist-birds-grip.test.mjs` repeats the measurement with two bird seeds across seven phases and checks that releasing the perch restores the original geometry. The [feeding tests](../feeding.md) check the berry, jaw and pulp through the wildlife state machine.

**Later check, 29 December 2026.** During the [waterbird contact study](../water/README.md), I remeasured the fruit grip against the current close tree meshes. I moved two claw heights by less than a millimetre each. The greatest distance to either current wood surface is 0.78 mm. All eight nails still stay fixed through the pluck. The earlier measurement above belongs to the tree and bird shown in pass 49.

The game builds the pair once for the occupied feeding slot, reuses the leg meshes and returns to ordinary feet in flight. The two new feet contribute 736 more triangles together. All ten matching frame-and-angle pairs had identical scene draw counts, including 74 in profile and 63 from below. The rest of the [studio counts](../budget.tsv) still apply. The two simulation seeds sample different times in the same actions. All three birds retain their adult plumage throughout. Both stop trees share the same seeded branch shape.

## Repeating the inspection

The [tripod harness](field.mjs) advances normal game updates at 24 Hz, selects 24×, then renders the running scene again through a copy of that lens. The viewpoints are diagnostic, including an upward angle constrained above the local ground. Some are inside the stand. Nothing clears the leaves or poses the feet. The two feeding stops use the natural residents. The woodpecker uses the journal study inside the game, with its slower action clock. The [earlier visit sheets](../feeding.md) record the ordinary player camera.

With the [local server](../../README.md) up, run these from this directory with desktop Chrome and Playwright. On a shared Mac, prefix each browser run with `lockf -k -t 600 /private/tmp/cajas-naturalist/webgl.lock`.

```sh
node field.mjs kept fruit 41703 38,73,99
node field.mjs angles bark,nectar 41703 43
node field.mjs survey fruit,nectar,bark 82943 29
node model.mjs kept
```

[model.mjs](model.mjs) renders only the bird and a short section of the same bough through the software renderer. [sheets.mjs](sheets.mjs) uses ImageMagick to compare the recorded versions and rejects mismatched views, actions and timestamps. The earlier revisions survive as plates here. Running the current code again produces the kept grip.
