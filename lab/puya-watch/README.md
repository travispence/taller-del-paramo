# The next flower · Wave 9

**Can a player learn something about a plant by watching a bird come back to it?**

[Watch plant 2611](./) or [try plant 7319](./?seed=7319). Choose a flower with a tap or keys 1–3. Take a photograph with the shutter or C. Pause at 1.20 seconds for the hover, then photograph the touch at 3.90. Choose **Compare photos**. The first bill tip is 47 mm from A on plant 2611. The second reaches C. Which photo would you use as evidence of a visit?

A correct prediction and a photograph of bill contact are separate achievements. Only a contact advances the watch. Keep the last photo of the first hover on each pass, or skip it. Rewind a missed photograph without changing the route. Reduced motion starts each flight paused. **Next moment** steps through seven poses. Each plant’s contact sheet holds five downloadable contact photos and up to five companion hovers until reload.

[Lesson](../learn.html#puya-to-game) · [Evidence and original papers](sources.md) · [Estrellascocha reference](../../experiments/puya/) · [Shot at 3.90 seconds](contact.webp)

## The experiment

The [insect study](../index.html#interaction) gives an animal a path through the plant. Here the animal changes the cost of coming back. Like the [teal landing](../../examples/wildlife/andean-teal/README.md#landing-on-water), the event comes from a moving body part. Like the [Puya detail study](../../experiments/puya/README.md), the same individual survives a change in triangle count.

The generator emits a lip position and outward unit vector where it creates the three petals of each open flower. The seed and bract number identify that flower through both detail levels. We choose three from the camera-facing side of each plant. This selection, the views, the values below and the landscape are authored. Both plants use one field reference.

| Seed | A, B, C by bract | Initial fullness | Refill per interval |
| --- | --- | --- | --- |
| 2611 | 198, 166, 197 | 96%, 72%, 84% | 21%, 46%, 33% |
| 7319 | 167, 185, 166 | 83%, 96%, 64% | 44%, 24%, 32% |

The bird skips the last flower. Each remaining flower scores its fullness plus 0.19 times the horizontal component of its outward direction along the wind, minus 0.52 times the straight distance in metres from the previous lip. Travel cost starts at zero. Wind blows right, left, right, pauses and blows left. The runner-up gets a hover, the winner a probe. The flight arcs around the spike while wind rocks the stalk. The contact window uses the three-dimensional gap to the moving lip, with 2 mm of tolerance. Hovering at 1.20 seconds leaves over 40 mm of clearance in all ten default visits. A contact lasts 52–53 samples at 60 Hz in the five-second slow-motion replay.

The bird empties its destination. Each flower then recovers its refill fraction up to one unit. A visit interval represents a jump in time. Replaying a frame, moving the slider or pressing the shutter does not advance that clock. The simulation knows the exact supply. It cannot establish a bird’s learning strategy, the plant’s nectar production, pollination or local abundance.

## Two matched comparisons

| Seed | Fullness and wind | Assume full | Still air |
| --- | --- | --- | --- |
| 2611 | C A B C B · 4.75 | C A C B A · 4.13 | A B C B A · 4.72 |
| 7319 | B A C A B · 4.80 | C A C B A · 4.28 | B A C A B · 4.80 |

Each total is nectar collected in units of a full flower. The second run ignores depletion when choosing but still accounts for it at contact. The third removes wind. Each starts again from the same plant. After the first different choice the histories diverge, so later differences can be consequences of earlier visits.

On 2611 a change from [47%](./?seed=2611&refill=47) to [48%](./?seed=2611&refill=48) refill at C changes the third choice. After C and A, B scores 0.971. C scores 0.969 or 0.989 because it has refilled twice. The route changes from **C A B C B** to **C A C B C**. The totals barely move, from 4.75 to 4.76. A single end score would hide three different photo opportunities. On 7319, change A from 36% to 37% to see a split on the fourth choice. The two settings are examples, not estimates of a biological threshold.

## Cajas trial · December 13, 2026

Run from the Taller root with Node 22 or newer. The first two checks need no game checkout. The exporter writes to the existing ignored Puya output folders. The final check reads the adjacent Cajas source and the four generated GLBs.

```sh
node --test lab/puya-watch/watch.test.mjs
node experiments/puya/verify.mjs
for view in reference variation; do
  node experiments/puya/export.mjs "$view" full
  node experiments/puya/export.mjs "$view" mid
done
node lab/puya-watch/check-cajas.mjs ../cajas-expedition
```

Alongside each pair of models, `flowers.json` version 1 records preset, seed, metres, +Y up, and a list of bract numbers, lip positions (`mouth`) and directions (`outward`). It uses the GLB’s local plant base as origin. Transform the lip with the exact displayed plant matrix. Rotate and normalize the direction. Include the instance ID in a game record, since a mesh can be reused. Only these two seeds have a reviewed camera selection. The ordinary Botanical Walk model and the schematic grassland rosettes have different geometry.

| Seed | Open lips | JSON bytes | Full / mid triangles | Largest gap difference, both tiers |
| --- | ---: | ---: | ---: | ---: |
| 2611 | 13 | 2,091 | 41,067 / 25,347 | 0.050 µm or less |
| 7319 | 19 | 3,040 | 41,287 / 25,547 | 0.059 µm or less |

Taller started at `bdab264`. The four GLBs and four SVGs matched their pre-study SHA-256 digests. [The fixture](check-cajas.mjs) used local Cajas `5ad1f826c4bfb9723371cf37bd751d5f05d0ac81`, specifically `experiments/flight/js/plant-geometry.js`, `birds.js` and the game’s Three.js. The loader recovered a vertex at every lip in each tier. The default hover offsets in `wildlife.js`, at maximum extension without bob, lag or yaw jitter, left a 43.594 mm tip gap in one static control. This does not measure misses during ordinary play.

The [trial adapter](cajas-visitor.mjs) uses the most forward head vertex of the posed metaltail and solves for the root translation. We placed the bird and plant under a translated, rotated parent and compared distances to the loaded petal vertices with the Taller replay. All 6,020 samples agreed on contact and flower, including 263 contacts per seed per tier. These are samples of ten repeated visits across two detail levels. The tiny residuals quantify numerical agreement of the two transforms. Field accuracy and in-game visibility remain open.

[Six mid-detail close-ups using the game rig](rig-check.webp) show A, B and C on 2611 followed by A, B and C on 7319, read across rows. A local Chromium replay substituted the game’s `createBird('metaltail')` through the adapter in the Taller scene at 3.90 seconds. The bird’s short bill is harder to distinguish behind wool at A on 7319. At B the wing can cross the flower in projection. The default study keeps its own articulated visitor. WebGL uses per-flower camera angles. The Canvas fallback sorts the bird’s faces in front of a fixed head illustration and cannot verify occlusion.

## A first outing to try in the game

Use a single patch discoverable from the air. Let a hiker wait at the edge and find the same pale spike through the field camera. Leave the first hover photograph in the gallery even if the bill is clear of the petals. Offer an additional notebook observation only when the bird, the flower and their contact are visible in the same frame. Preserve a pair of photographs so the player can compare the hover with the return. Keep the ordinary guided outing independent of this activity.

Try one mid-detail plant at walking distance before adding a population. Compare a side view and a partially hidden visit on the second plant. Check that leaving camera mode restores the walk, that a hidden bill earns no contact entry and that a different rendering tier preserves the same flower. Inspect wing clearance, profile frame cost on the target device and retain the ordinary photograph if close detail is unavailable. No Cajas source, saves, asset pins or deployed files changed in this study.

## Play a refill experiment in Cajas

In the local game checkout, Hummingbird watch uses the mid-detail spikes and the game's metaltail. Choose **Photograph this route in Cajas** in the comparison panel with both local servers running. Only the numeric seed and refill percentage travel in the link. The experiment keeps its own visit sequence and leaves standard visit totals intact. Photographs can still go into the field notebook. Use the [trail camera](http://127.0.0.1:8794/experiments/flight/?watch=puya-field) to find the pair in a regular walking scene.
