# Algorithm laboratory

Open `lab/index.html` through GitHub Pages or any local static HTTP server. No build, external libraries or new dependencies are required beyond the existing plant generator. The studies are deliberately small and independent; they do not change exported plants or Cajas Expedition.

## Polylepis workshop

Open the [field study](polylepis.html) to rotate a seeded tree, inspect its wood and leaves, or view it among neighboring trees. The [original branching experiment](polylepis-branching.html) compares the fork generator with attraction-guided branching on the same trunk. [Field photographs, experiments and render history](../experiments/polylepis/iteration-log.md) · [Taxonomic comparison for Ecuador](../experiments/polylepis/references/ecuador-species.md)

## Observation-driven studies

[The river remembers](river-memory/) compares two tributaries at Quebrada Osohuaycu. Change the west headwaters, then compare visits at the same level on either side of the peak. [Field guide](learn.html#river-memory) · [Storm model](river-memory/README.md)

[After the rain](after-rain/) follows the 107 cells above the Toreadora inspection point into a simulated ford. Compare the same storm on wet and dry ground, then float a leaf on either side of the flood peak. [Field guide](learn.html#rain-to-game) · [Timing and flow tests](after-rain/README.md)

Start with a photograph in the [Field Notebook](field-notebook/) or [record a new local observation](field-notebook/local/). Follow a landmark into the [Taitachugo reconstruction](inlet/), or study how a [jointed rock](rock-surface/) carries surface cover at close range and appears in the inlet. The [Toreadora drainage study](drainage/) uses a fixed window of the 40 m DEM. The [Estrellascocha Puya](../experiments/puya/) and [terminal spray comparison](../experiments/polylepis/terminal-forks.md) hold cameras and seeds fixed for shape review.

See the [research record](research/manager.md) for selections and open questions, the [capability inventory](research/capabilities.md) for the 19 original study implementations and the [asset handoff](research/asset-handoff.md) for revision-specific downstream contracts.

## Learning guide

Read [Field guide to procedural worlds](learn.html) for graphics foundations, math intuition, exercises and all 19 experiment explanations. It is ordinary HTML, works offline via the local HTTP server, and uses stable experiment IDs. When adding or changing a study, keep its corresponding lesson, limits, research link and exercise synchronized. Use `npm start` and open `/lab/learn.html` or `/lab/`.

## Research and implementation queue

### 1. Space colonization — 2007

[Research reference](https://algorithmicbotany.org/papers/colonization.egwnp2007.html) · [Open study](index.html#colonization)

- **Explore:** Step through branches growing toward a set of crown points. Increase the radius to let branches detect more targets.
- **Scope and next step:** 2D nearest-node attraction, averaged direction, point removal. Next: 3D crown volumes, spatial indexing and branch radii.
- **Application:** Polylepis and irregular shrub crowns
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 2. Mesh and rendering — 1990

[Research reference](https://algorithmicbotany.org/papers/) · [Open study](index.html#rendering)

- **Explore:** Inspect the actual Gynoxys mesh with triangle edges overlaid. Compare the generated triangle count with the count for 1,000 copies.
- **Scope and next step:** Actual repository generator; Canvas orthographic projection, not GPU benchmarking. Next: same-individual LOD, Three.js instancing, FPS and draw calls.
- **Application:** Game vegetation budget
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 3. Plant communities — 2002

[Research reference](https://algorithmicbotany.org/papers/eco.gi2002.html) · [Open study](index.html#community)

- Switch between the synthetic patch and Laguna Toreadora. In the terrain view, step through the same proposals, show rejected locations and vary spacing in meters. Compare wet-margin and upland forms against the 40 m lake mask. [Method and field-scale views](community-study.md)
- The real grid constrains where plants can occur. Slope and distance from mapped water supply illustrative suitability weights. The next comparison needs observed growth forms and a transect with known sampling effort.
- **Application:** Pajonal, wet cushions and woodland patches
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 4. Leaf venation — 2005

[Research reference](https://algorithmicbotany.org/papers/venation.sig2005.html) · [Open study](index.html#venation)

- **Explore:** Grow a network toward sources within a leaf silhouette.
- **Scope and next step:** 2D open network using shared colonization; no auxin dynamics or closed vein loops. Next: growing outline and reticulate connections.
- **Application:** Leaf textures and SVG botanical plates
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 5. Leaf shape — 2017

[Research reference](https://algorithmicbotany.org/papers/leaves2017.html) · [Open study](index.html#leaf)

- **Explore:** Compare a smooth blade with lobed or serrated margins as it expands.
- **Scope and next step:** Parametric outline, not the paper's developmental model. Next: vascular-guided growth and compound leaves.
- **Application:** Reusable leaf profiles
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 6. Plant mechanics — 2023

[Research reference](https://algorithmicbotany.org/papers/#theses) · [Open study](index.html#physics)

- **Explore:** Watch a flexible stalk bend and oscillate under a periodic wind load.
- **Scope and next step:** Damped spring approximation with a bent centerline; no fracture or full mechanics. Next: segment constraints and contact, breakage and detached pieces.
- **Application:** Puya wind and animal contact
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 7. Reaction–diffusion — 2021

[Research reference](https://algorithmicbotany.org/papers/pigmentation_patterns.sigasia2021.html) · [Open study](index.html#pigment)

- **Explore:** Observe a Gray–Scott reaction–diffusion field evolve; change feed rate to explore patterns.
- **Scope and next step:** Small explicit finite-difference grid; not calibrated flower pigmentation. Next: map to petal UVs and combine with veins.
- **Application:** Orchid and flower textures
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 8. Dense inflorescences — 2016

[Research reference](https://algorithmicbotany.org/papers/inflorescence.sig16.html) · [Open study](index.html#flowers)

- **Explore:** Place florets first, then connect supporting stalks; compare angle and development.
- **Scope and next step:** Golden-angle sampling and direct stalks; not the full self-organizing branching or petal collision algorithm. Next: branching support graph and collision relaxation.
- **Application:** Gynoxys corymbs and valeriana
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 9. Tree sketching — 2012

[Research reference](https://algorithmicbotany.org/papers/TreeSketch.SBM2012.html) · [Open study](index.html#sketch)

- **Explore:** Click or drag on the canvas to add attraction targets. Grow toward your sketch.
- **Scope and next step:** Interactive 2D attraction brush; not TreeSketch itself. Next: pruning, 3D brushes and editing constraints.
- **Application:** Art-directed Polylepis crowns
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 10. Scientific illustration — 2003

[Research reference](https://algorithmicbotany.org/papers/goodlines.eg2003.html) · [Open study](index.html#illustration)

- **Explore:** Compare sparse contours and increasing internal detail on a generated leaf.
- **Scope and next step:** Stylized parametric contour and vein lines, not mesh feature extraction. Next: silhouette, crease and suggestive contour extraction from meshes.
- **Application:** Botanical SVG export
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 11. Plant development — 1993

[Research reference](https://algorithmicbotany.org/papers/animdev.sig93.html) · [Open study](index.html#development)

- **Explore:** Scrub a timeline from rosette to flowering spike, including staged flower opening.
- **Scope and next step:** Explicit illustrative stages, not a developmental reproduction. Next: time-parametric L-system modules and persistent organ IDs.
- **Application:** Puya lifecycle animation
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 12. Plant–animal interaction — 2002

[Research reference](https://algorithmicbotany.org/papers/insect.cea2002.html) · [Open study](index.html#interaction)

- **Explore:** Watch a small insect traverse a branch graph instead of individual triangles.
- **Scope and next step:** Deterministic depth-first traversal, not a behavioral foraging model. Next: food, branch diameter, path selection and animation.
- **Application:** Beetle movement and bird perches
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

[The next flower](puya-watch/) extends this lesson with individual flower positions, development and environmental feedback. Follow a hovering bird through five visits, then compare its route with a bird that ignores depletion. [Worked example](learn.html#puya-to-game) · [Cajas trial](puya-watch/README.md)

### 13. Environmental growth — 1996

[Research reference](https://algorithmicbotany.org/papers/enviro.sig96.html) · [Open study](index.html#environment)

- **Explore:** Grow branches toward light while avoiding a rock in their path.
- **Scope and next step:** 2D local attraction and obstacle rejection; not bidirectional physiology. Next: light queries, wind bias and neighboring plants.
- **Application:** Cliff and ravine vegetation
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 14. Self-organizing trees — 2009

[Research reference](https://algorithmicbotany.org/papers/selforg.sig2009.html) · [Open study](index.html#selforg)

- **Explore:** Compare branches competing for space, with crowded growth points suppressed.
- **Scope and next step:** Toy local competition using attraction points; no internal signaling or validated light model. Next: bud fate, resource allocation and light exposure.
- **Application:** Asymmetric shrub and forest crowns
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 15. Hairy plants — 2004

[Research reference](https://algorithmicbotany.org/papers/hairy.pg2004.html) · [Open study](index.html#hair)

- **Explore:** Generate short fibers along a leaf margin and compare density.
- **Scope and next step:** Procedural 2D slivers; not the full paper model. Next: surface sampling, hair cards and LOD.
- **Application:** Woolly Puya and pale Gynoxys
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 16. Terrain and rivers — 1993

[Research reference](https://algorithmicbotany.org/papers/mountains.gi93.html) · [Open study](index.html#terrain)

- **Explore:** Explore a seeded height field and trace downslope flow from high points.
- **Scope and next step:** Synthetic multi-frequency height field and steepest-descent paths; not the paper's fractal river model. Next: terrain-aware hydrology and real DEM overlays.
- **Application:** Supplementary Cajas terrain details
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 17. Variation through growth — 2005

[Research reference](https://algorithmicbotany.org/papers/variation.eg2005.html) · [Open study](index.html#variation)

- **Explore:** Compare related individuals grown with the same rules and different local exposure.
- **Scope and next step:** Recursive branches with seeded variation and directional bias; not a biological growth calibration. Next: share plant topology and use field observations.
- **Application:** Wind-exposed versus sheltered shrubs
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 18. Ecosystem rendering — 1998

[Research reference](https://algorithmicbotany.org/papers/ecosys.sig98.html) · [Open study](index.html#ecosystems)

- **Explore:** Compare many repeated plant silhouettes against reusable representative shapes.
- **Scope and next step:** 2D representative geometry visualization; no GPU timing. Next: Three.js instancing, culling, impostors and measured performance.
- **Application:** Landscape-scale asset reuse
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

### 19. Spirals and phyllotaxis — 2026

[Research reference](https://algorithmicbotany.org/papers/GoldenAngle2026.html) · [Open study](index.html#phyllotaxis)

- **Explore:** Change the angle between successive organs and watch spiral packing emerge.
- **Scope and next step:** Fermat spiral with fixed divergence, not a developmental mechanism. Next: inhibition fields and variable angle.
- **Application:** Puya rosettes and composite flower heads
- **Before promotion:** compare fixed-seed output with the source method, record parameter limits and performance, and document any biological assumptions. Do not claim scientific validation without evidence.

## Run checks locally

From the repository root: `node lab/check.mjs` exercises all study render functions against a mock Canvas context, including the real Gynoxys generator. For a visual check, run `python3 -m http.server 8000` from the repository root and open `http://localhost:8000/lab/`. Try every control, sketch input, playback and narrow viewport. Smoke tests are not a substitute for browser checks.

## Working agreement

Each study should remain reproducible with a seed, offer a step or timeline control, explain the intuition and the math, show intermediate state, and distinguish a teaching approximation from a paper reproduction. Prefer portable JS modules and bounded CPU work. Add quantitative tests when promoting an algorithm into the production generator. Preserve branch/organ identity for LOD and animation. Research source code and figures are not copied here; review licensing before reuse. Record field provenance separately from illustrative results.

## Suggested order

1. Space colonization → mesh/LOD → ecosystem placement.
2. Venation → leaf morphology → floral geometry → pigmentation/hair.
3. Mechanics → development → insect graph → environmental growth.
4. Artistic controls, terrain and illustration. Promote proven modules only after review.
