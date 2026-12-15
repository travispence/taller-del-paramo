# After the rain · Wave 10

[Play locally](http://127.0.0.1:8788/lab/after-rain/) · [Field guide](../learn.html#rain-to-game) · [Toreadora drainage](../drainage/study.md) · [Earlier stream shapes](../stream-reaches/)

![The simulated ford as the water recedes](ford.webp)

## A return visit to a familiar crossing

Play the storm. The rain bars fade to zero at minute 13. The stream keeps rising until minute 17. The sky is already clearing when the water reaches its highest level. Use **Before** and **Peak** to see what changes on the same patch of ground. The opening view is minute 30, when one of the five stone tops has emerged.

Choose **Above** and **Float a leaf**. That button always starts from the same point. At higher flows, the dotted line shows the low-flow reference. The gold line follows the new leaf. Tapping the water starts from a point of your choice and omits the reference. Time in the catchment holds still while the leaf moves. Press Enter with the view focused to release one, the arrow keys to orbit and + or − to change distance. Choose a named view to reset the camera. Sound starts on request.

| Observation | Before rain | Rain ends | Maximum | After 75 min |
| --- | ---: | ---: | ---: | ---: |
| Minute | 0 | 13 | 17 | 75 |
| Flow through the reach, m³/s | 0.105 | 2.391 | 3.492 | 0.113 |
| Exposed stone centres out of five | 5 | 0 | 0 | 5 |
| Depth in the side channel, cm | 0 | 30 | 40 | 0 |
| Leaf passes the large rock on the | left | right | right | left |

In the wet downpour the leaf reaches a line across the ford in 21.275 s before rain and 4.825 s at peak flow. These are discrete simulation times. A release at 0.42 m³/s sticks at a shallow edge. The model stops tracking a leaf if it reaches the end, grounds or exceeds 36 s. A short trace means we should check which of those happened.

## What the field data can tell us

The existing [40 m D8 study](../drainage/study.md) and [Cajas terrain credits](../../CREDITS.md#cajas-terrain-and-lakes) describe the elevation data and lake mask. [Basin code](basin.mjs) follows the original receiver chains from all cells in the window. Exactly 107 cells reach column 315, row 315. They cover 171,200 m². The raw pits, flats and lake endpoints remain in place. The small relief diagram shows the contributing cells in gold.

The cell size exceeds the length of this whole test site. We authored a separate 8 × 21 m channel inspired by the [stream photographs](../stream-reaches/), using the existing turf and stone texture tiles. The site, grades, rocks, storm, plants, route, sound and atmospheric effects are illustrative. No discharge survey, local infiltration calibration or site-specific geometry is implied. Do not use this experiment for a real crossing decision.

## A storm at two time scales

**Minutes on the slope.** The same pulse shape distributes 9 or 23 mm of rainfall. A store accepts the first 1 mm on wet ground or 10 mm on dry ground, plus a continuing loss of up to 0.11 mm per rain minute. We split each cell’s remaining volume between the two nearest arrival minutes. Travel time on a downhill link is its length divided by an assumed speed that increases with gradient and upstream cell count. The longest delay is about 15.5 min. Water then leaves a linear store with a nine-minute time constant. Add 0.105 m³/s of background flow after accounting for rain.

| Rain and soil | Rain volume | Retained or infiltrated | Past the point after 75 min | Remaining | Peak m³/s | Minute |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Shower, dry | 1,540.8 | 1,540.8 | 0 | 0 | 0.105 | Steady |
| Shower, wet | 1,540.8 | 378.4 | 1,161.1 | 1.3 | 1.233 | 18 |
| Downpour, dry | 3,937.6 | 1,919.2 | 2,015.8 | 2.6 | 2.118 | 19 |
| Downpour, wet | 3,937.6 | 378.4 | 3,555.3 | 3.9 | 3.492 | 17 |

Volumes are cubic metres rounded to one decimal place. The base flow is excluded from the balance. On dry ground this particular shower fills part of the soil store. A larger pulse exceeds its capacity. The no-response case is a useful control.

**Seconds in the channel.** [The local solver](solve.mjs) is a game adaptation of the local inertia approach described by [Bates, Horritt and Fewtrell, Journal of Hydrology 387 (2010), 33–45](https://doi.org/10.1016/j.jhydrol.2010.03.027). On a 65 × 169 grid at 12.5 cm spacing, each shared face carries a signed discharge per unit width. The difference in surface heights accelerates the water. The higher bed limits the connecting depth. Friction resists existing motion. All faces leaving a donor share a limiter so that together they cannot remove more than its available water. The downstream boundary releases water according to its depth. The long banks stay dry.

The model uses 0.014 s steps, roughness 0.061 and a face speed limit of the smaller of 3 m/s and the local square root of gravity times connecting depth. It omits advective acceleration, plunging jets, sediment transport, changing bed shape and real foam dynamics. Numerically stable water can still be an inaccurate representation of a steep cascade.

**Meeting in the viewer.** Nine runs at 0.105–3.6 m³/s settle offline. We average the final 160 steps of each. [The viewer](fields.mjs) interpolates depth and velocity between adjacent stored runs. That makes scrubbing reversible and avoids repeating the numerical solve on a phone. It approximates a succession of steady states. It cannot reproduce a flood front, hysteresis in the channel or water retained in disconnected depressions after recession. The live rain budget and the fixed-flow reach each have conservation checks. Their interpolation does not constitute a transient, volume-conserving simulation of the entire watershed.

**The leaf.** A midpoint step of 0.025 s follows the bilinear velocity field from x = 0.25, z = −3.9 m. We read the side at z = −0.625 and the ford at z = 2.25. The leaf is a tracer of depth-averaged motion. A visible leaf in nature could drift differently. Each stone is counted at its centre with a 3 mm wetting tolerance. The side-channel gauge is at x = −2.375, z = 0.

## Drawing water

The scene draws a bank colour and depth buffer when the camera, lighting or wet band changes. The moving mesh intersects the actual bank. A short reflected ray samples the bank buffer and falls back to a distant sky and ridge. Refraction reads the bed behind each visible water pixel. Two overlapping time offsets carry ripples along local velocity. Slope, cross-stream shear and an upstream sample concentrate white water and droplets at breaks. A dark band on rocks fades after peak flow. Rain rings, spray, highlights and the synthetic filtered-noise audio are visual and acoustic cues. They do not add water to the budget.

The Canvas fallback draws the same fields and tracer in plan view. It cannot show the perspective, reflected bank or spray.

## Reproduce

From the Taller root, use Node 22 or newer. The checked-in 593,198-byte flow file lets the viewer start immediately.

```sh
node --test lab/after-rain/water.test.mjs
npm start
```

After a deliberate change to the bed or numerical model, regenerate the nine flow levels and rerun the tests.

```sh
node lab/after-rain/bake.mjs
node --test lab/after-rain/water.test.mjs
```

The file contains an eight-byte header followed by signed little-endian 16-bit arrays of depth, X velocity and Z velocity in row order for each increasing discharge. Divide values by 5,000. The first run settles for 100 s and the others for 58 s from the previous state. In the December 13 run the largest absolute storage balance residual before encoding was below 5 × 10⁻¹³ m³. This is numerical bookkeeping, independent of field accuracy.

## For Cajas Expedition

Try one optional crossing viewed first from the air and then from the bank. Hide the graph, play the same weather sequence and ask which of two photographs was taken after the peak. The five stones, changing sound and side channel are independent visual and audio cues. Use the current level and simulated depth for the notebook. Keep foam and reflection out of the decision. A game trial needs its own terrain fit, walking-camera visibility, time persistence and frame budget. No game files or routes changed here.
