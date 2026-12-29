# What stays behind after a dive

[Bird studies](../README.md) · [Feet and posture](README.md) · [Watch a Silvery Grebe](http://127.0.0.1:8796/experiments/flight/?notebook=grebe) · [Watch an Andean Teal](http://127.0.0.1:8796/experiments/flight/?notebook=teal)

Silvery Grebe · 3.67 seconds in Watch · Andean Teal · 5 seconds in Watch

Watch the bill as the bird rolls forward. One small wave begins there. A second leaves the round stern just before the last feathers go under. The centres stay where the bird touched the water. Follow them even as the grebe moves away.

*Andean Teal and Silvery Grebe in the lake. Earlier contact above, current below.*

The top row is the working game just before pass 90. The teal is 333 milliseconds into a four-second upend. The grebe has just disappeared, 483 milliseconds after starting its dive. The old twenty-eight-sided ring floated 30 mm above the lake. At an oblique angle you could see it cross the plumage. Before it appeared there was hardly any indication of contact.

The two motion studies keep the normal 6× watch camera and omit the controls by recording the live game canvas. They sample the animation loop at 24 frames per second, retaining alternate frames and their playback duration. Watch runs these actions at 15% speed. In five seconds of viewing the teal advances 750 milliseconds into its upend. The grebe passes the left frame edge before the last of the water settles. These are clocked replays, independent of actual display speed.

*A grebe dives and rises, shown from the side in eight frames.*

The first four inspection frames are at 167, 300, 483 and 750 ms. The next three show the return command after 133, 283 and 567 ms, then the initial swimming silhouette for reference. A tighter view makes the [upended posture](https://www.bto.org/sites/default/files/fieldcraft_how_to_identify_drab_dabbling_ducks.pdf#page=1) of the feeding duck easier to distinguish from the grebe's brief roll.

## What changes between strokes

The [shape of a swimming wake](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/getting-the-ducks-in-a-row/377C201FC5E85988D0B2C5392BF67F47) depends on speed and length. Here the body leaves a short spreading wake that fades as it slows. The feet disturb the surface in bursts. The same leg clock that opens the toes under water places a little curved front behind the working side. See the [grebe stroke study](https://pubmed.ncbi.nlm.nih.gov/11316488/) and [duck foot experiments](https://pmc.ncbi.nlm.nih.gov/articles/PMC10533810/). Using a paired sweep for the grebe and an alternating stroke for a cruising duck is an illustrative distinction. The evidence concerns related species and includes underwater swimming. The spacing and speed of the crests in this game are artistic estimates.

*Andean Coot, Andean Duck, Yellow-billed Pintail and Andean Gull in the golden light setting*

Read down the rows for coot, stiff-tail, pintail and gull. The first column shows a bill tucked into the feathers, except for the gull which is already swimming. At the close flank a different colour catches on the broken surface in each row. The third column looks down over the wake. The last shows two divers disappearing, a raised tail and the gull cruising. These are aimed at the waterline, so a head sometimes passes out of frame.

## Where to draw the edge

*Four iterations of the teal stern, rising grebe neck and swimming grebe breast*

Read down for 90, 91, 93 and the retained contact. The last column shows the edge around the grebe's breast.

**90.** I cut the moving body with a horizontal plane, then put the water response along that cut. A very clear failure appeared beside the tail of the feeding teal. A dark disk remained above its submerged head.

**91.** I limited the head contact to its time in the surface and let the water catch pieces of the plumage. The apparent reflection comes from testing the reflected view direction against a soft approximation to the head and breast. Ripples tilt that direction. The bright lip now comes and goes with the water, though it still read like a continuous rim in the first close views.

**92.** I separated the two foot motions and tied the return wave to the rising crown. The grebe's head came up more convincingly. As the neck rose, the head was already clear but the breast still under water. That left a brief sharp edge.

**93.** An additional contact follows the sloping neck between those two points. I interrupted the bright line further and lowered the contrast of the wake. A shadow and intermittent gleam give the impression of a meniscus. The lake mesh stays level.

**94.** In the third row the extra contact projected well ahead of the grebe's breast. Shortening the fore-and-aft radius near the shoulder put the dark line back against the bird.

**95–96.** A crowded inlet now gives the watched bird the first contact slot and lets a new dive or landing replace an old kick when the pool fills. I also found a depth error in the high view of the gull. Part of the wake disappeared in rectangular pieces. The local surface now lies 0.76 mm above the lake, with a slightly larger rendering depth bias. Inspect that angle before and after.

## When the waves start

At 60 simulation steps per second, measured in milliseconds from each command. Return includes the step leaving the hidden swimming route. Each value records creation of a front. The tiny first glint may be hard to see against the sky.

| Species | Bill enters | Stern rolls under | Crown returns |
| --- | ---: | ---: | ---: |
| Silvery Grebe | 117 | 300 | 217 |
| Andean Duck | 117 | 300 | 200 |
| Andean Coot | 167 | 317 | 167 |
| Andean Teal | 267 | stays up | stays up |
| Yellow-billed Pintail | 267 | stays up | stays up |

The order held at 24 and 120 steps per second. These are measurements of the animation. The values differ slightly from the [earlier feather measurements](README.md#the-order-of-contact) because the wave starts while the stern is still rolling and a little down remains above water. Test again from `experiments/flight/` with `WAKE_TIMINGS=1 node --test tests/naturalist-birds-wakes.test.mjs`.

*Daylight with normal motion above, mist with reduced motion below*

The second row combines mist with reduced motion. The lake clock stays still, the feet hold a quieter pose and detached impulses are suppressed. The waterline still follows breathing, pitch and forward motion. This comparison changes two settings at once. The separate simulation checks confirm that reduced motion alone suppresses the pulses.

## Cost and limits

The contact layer uses one instanced transparent draw for nearby swimming birds, up to twelve body patches and twenty-two detached fronts, two triangles per patch. It uses the existing lake waves, sky colour and sun. No extra reflection render or texture is required. The near layer stops at 45 m horizontally and has no shutter intersection. It is absent in software rendering and in isolated model studies without a lake. The ordinary lake disturbances along the established wildlife routes still operate. A busy flock can exhaust the front pool and skip secondary ripples.

At the closest zoom the approximation can slip slightly against a folded wing. The crest shapes use the lake texture and an analytic contact outline. They do not displace the lake or reproduce every feather in a reflection.

## Repeating a pass

[Capture script](surface.mjs) · [Plate assembly and comparison](fronts.mjs)

Use a fresh output folder and a local Cajas game on port 8796. Set `NATURALIST_PORT` or `PLAYWRIGHT_MODULE` for a different local setup. The script uses Chrome, Playwright and ImageMagick. The motion strip also needs `webpmux`. On this shared Mac run the following from the study folder.

```sh
lockf -k -t 1800 /private/tmp/cajas-naturalist/webgl.lock node surface.mjs 95 teal,grebe 1589 /tmp/watch-pond quick+quick-reduce-mist+live
lockf -k -t 1800 /private/tmp/cajas-naturalist/webgl.lock node surface.mjs 96 andean-coot,andean-duck,yellow-billed-pintail,gull 617 /tmp/watch-pond survey-dusk
node fronts.mjs /tmp/watch-pond 95 96 /tmp/watch-pond/plates
```

For another revision, keep the first set of files and set `WATER_TRIPOD` to its label to reuse its initial bearing. A run named `base` supplies the comparison row if available. Assembly checks the two optical positions, target, action time, body position, bearing, field of view and lake clock before joining the paired study. Historical passes need their own original captures.

The harness opens Watch through the notebook, then enters the other studies through the game's own camera preparation. Its three inspection positions are copies of the 24× camera aimed at the bird's waterline from the side, high astern and close to the flank. They hold the image scale in bird lengths across species. These diagnostic crops are different from the unmodified journal view. The harness asks the wildlife system for each action, favours a straight first swimming destination and lets it run every 1/60 s step between stills. During those steps it advances the sampled lake clock to the same instant. For the return it requests the usual surface action early, so a long underwater swim is omitted.
