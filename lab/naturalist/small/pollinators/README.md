# Six feet on a flower

The [earlier iris visit](../visits/sip.webp) left a tiny dark fragment under the nearest elbow, and a hind foot seemed to hang beyond the blue petal. I revisited the same butterfly from the game’s field camera, then watched the animal from beneath a Vallea bell.

The four butterfly colours are the game’s illustrative patterns. The full forelegs follow a six-legged feeding form, unlike butterflies with reduced brush feet. References include the [Cambridge Butterfly Conservatory anatomy diagram](https://www.cambridgebutterfly.com/all-about-butterflies/), [European Butterflies, introductory anatomy](https://0501.nccdn.net/4_2/000/000/017/e75/general-introduction-provisional.pdf#page=5) for the tarsal sections and [Krenn’s feeding review](https://pmc.ncbi.nlm.nih.gov/articles/PMC4040413/) for uncoiling and flower handling. These references inform anatomy. The chosen flowers, timings and game colours establish no wild pollinator association or species record for the park.

## Iris, through the same 12× finder

![Initial pose, with the sharp leg angles, isolated dot and long backward hook](00-iris-12.webp)

Tracing the dot from the camera returned triangles on the far middle foot. The butterfly was showing a slice of that leg through the gap below the front one. The back hook had a separate problem. One average pose across six blooms put some claws as much as 0.523 mm from the optical mesh, and others through its surface.

![First fitted pose, with the rear leg arcing back towards the petal and the far foot now readable](01-iris-12.webp)

The first pass divided the leg into a shorter tapering femur, a slender tibia and a foot with five sections. [feet.mjs](feet.mjs) casts down from the relaxed claw positions into each optical bake. The six measured corrections per opening supplement the [original attachment fit](../iris.mjs). Applied at the foot, they diminish towards the leg base. The corrections stay with their plant through changes of heading and slope. The forelegs now read thinner, but the eye and face still looked like a dark bead next to the wing.

![Second pass at 24× showing the hooked tips, palps and an obvious streak across the compound eye](02-iris-24.webp)

The second pass added labial palps around the tube, split the antennae into independently moving arcs and narrowed their shafts below the clubs. At this distance the angular colouring of the eye converged on a conspicuous crease. The late pass grades by height on the cornea, narrows the proboscis at the base and lays small overlapping scale tips along the thorax.

![Late matching 12× view, with narrow forelegs and the antennae leaning independently](05-iris-12.webp)

![Same frame at 24×, including the near heel and the far foot behind the chest](05-iris-24.webp)

![Four views at 24×, with the top and face views separating the two forelegs](05-iris-side.webp)

In the side views, a leg appears to emerge from the head. The frontal view separates the elbow from the palps. The two front tibiae pass more than 2.35 mm above the mesh at the four measured stations on each leg. All 36 claw centres on the two optical plants are within 0.01 mm of a triangle. Viewed from above, the chest was surprisingly bare. The final pass follows the same curvature at the roots and tips of each short scale, leaving the canopy of the eye clear.

## Hanging bells and a false positive

![Four views below the same Vallea bell, with drifting contact, a diagnostic and the corrected approach](vallea-wind.webp)

From top to bottom, each is the third camera station in a survey of the actual game plant. The first view follows the earlier heading. The others use the new support frame and the same lens position.

1. A generic butterfly had nothing to hold onto underneath. Its legs were posed as if resting on a flat surface.
2. The revised feet reached the five actual stamen ends in the mesh. Here the game still showed them passing through empty space. The plant was bending in a gust independently of the visitor.
3. A temporary diagnostic held the observed plant still. It immediately restored the contacts.
4. The game now eases out wind and hiker displacement on just the visited stem over half a second while the visitor approaches. The original lens specimen and its pollen state remain independent. Leaving the host reverses the easing. The golden tips shown here belong to that iteration of the plant.

The two hind feet share opposite sides of one supporting cap. The other four feet each have a cap of their own. Their positions come from the same procedural calculation as the stamen ends in the optical bakes. This permits testing even the flowers the game doesn’t choose on a given walk. The normal walking mesh is coarser.

## Motion

A test caught another failure between poses. Simple point interpolation shortened the drinking tube from 16.31 to 10.50 model millimetres at different stages, with one segment shrinking to just 0.043 mm. Each section now changes its bend while keeping its length. The distal turns unroll last. The resulting centreline measures 13.81 model millimetres at all 41 sampled positions before the additional small head nod. The body holds its position through the probe, the coil reforms before lift, and the feet separate before lateral flight. The butterfly’s scale still varies with the size of the host.

![First pass inside the new hanging bell, with a floating amber nectar cue visible before arrival](05-vallea-watch.webp)

The first twelve-frame sequence through the deeper coloured, two-ranked stamens exposed a remaining flaw. The nectar indicator hung below the bell and the probe stopped in line with the opening. For this game encounter the small pollen and nectar markers now sit on one of the five supporting tips. They signal resources. They do not locate a nectary. Once braced, the visitor straightens a longer bend into the open centre. It returns to the initial point before recoiling. At the nominal shrub scale this search reaches about 1.5–2.2 mm past the opening. The two lengths either side of the bend total 18.00 model millimetres throughout.

## Checking what reaches the screen

The game’s two optical Vallea variants contain 100 and 92 bells respectively. The test simulates three at a time, compares the transformed claw tips with actual cap triangles and checks that each fore and middle leg has its own support. All 1,152 placements were within 0.01 mm in CPU mesh space. These measurements do not imply subpixel precision on the GPU. The simulator covers kilometres and the renderer uses floating-point instance matrices. The wind experiment is why the photographs remain necessary.

The full visitor now costs 9,470 triangles in four mesh draws. The earlier near visitor had 7,222 in four. The far visitor remains at 230 in two, with wing geometry shared across the swarm. The throat and claw position buffers change only during their movements. After the visitor clears a plant, the wind easing also releases it. No additional texture, lighting pass or camera control is required.

The close views show a stylised iris and illustrated wings. A more detailed treatment of the iris reproductive parts could improve the perception of depth around the probe. A lower-priority study would be grasping the separate sage flower lip, which still uses the previous aperture alignment and a generic stance. The camera in a thicket can also look through a leaf or a twig on the way to the butterfly.

## Repeating the study

Use the current local game server on port 8796, Chrome and Playwright. Run these from this directory. The survey uses seed 82943, high settings, the same 920 × 575 viewport for both hosts and a stepped 20 Hz game clock. The iris pauses in its habitat finder. The Vallea camera keeps running beneath the bell. The separate earlier encounter script takes the larger 1280 × 800 camera portraits and tracks the extent of the wings throughout flight. The exposure samples are simulation steps, not device frame rates.

```sh
node feet.mjs
node feeding.mjs repeat iris,vallea /tmp/flowers side
node feeding.mjs repeat vallea /tmp/flowers watch
node feeding.mjs repeat vallea /tmp/flowers steady
IRIS_TURN=22 node ../encounters.mjs repeat bf /tmp/flowers portrait
node ../encounters.mjs repeat bf /tmp/flowers visit
```

Use the `naturalist-small*.test.mjs` suites in Cajas Expedition for the opening, reach and contact checks. The timing checks run at 20 and 60 Hz with standard and reduced motion. Each of the two gripping phases includes a measured interval with no probing. The first contact still triggers the existing pollen transfer rules.
