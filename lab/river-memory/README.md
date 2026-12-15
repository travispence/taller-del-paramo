# The river remembers

[Open the study](./) · [Field guide](../learn.html#river-memory) · [Earlier ford](../after-rain/)

The west and north branches of Quebrada Osohuaycu inspire the illustration. The bends, rocks, headwater types and crossing in this plate are invented. The Cajas game places the experiment on its reconstructed confluence. Neither the water levels nor the gravel bar describe field conditions.

## Two tributaries

Both branches receive the 23 mm pulse from *After the rain*. The rain ends at minute 13. Each branch delays that input and routes it through two stores in series. At each one-minute step, a store with time constant τ releases a fraction 1 − exp(−1/τ) of its contents. The remainder stays in that store. The illustration omits infiltration and uses equal-area inputs to isolate the effect of storage.

| Scenario | Delay (min) | First store (min) | Second store (min) | Peak minute |
| --- | ---: | ---: | ---: | ---: |
| Steep slope | 2 | 1.65 | 3.2 | 11 |
| Hillside | 5 | 3 | 6 | 16 |
| Wetland | 9 | 6 | 11 | 23 |
| Lake | 10 | 12 | 19 | 31 |

The default west branch drains a steep slope. The north branch always uses the wetland response. After a minute of travel the outlet receives 42% of the western release and 58% of the northern release. These are illustrative weights. The plotted stage is the square root of release relative to the steep branch's peak. The plot has no depth or discharge units.

## Two visits

The paired buttons interpolate the two times the west branch reaches 0.34 on this scale. In the default run they are about 4 min 52 s and 21 min 01 s. During recession the model retains moisture with a 33-minute decay time, pools with a 14-minute decay time, and stranded litter based on the difference from the previous peak. Drying blends the banks back to their original state by minute 75 for the next loop. Scrubbing reconstructs the history from the start of the storm.

The game uses the same memory.mjs and exposes its west gravel bar below 0.43. On the way down this happens between minutes 19 and 20. The study's lake and wetland alternatives are comparisons. Only the default pairing transfers its selected time to Cajas. The local game link expects the standalone player on port 8795.

## Check the model

Run `node --test lab/river-memory/memory.test.mjs` from the Taller root. For a game handoff, compare the copies and exercise the crossing with the game’s own inputs. Set `CAJAS_GAME` to that checkout.

```sh
cmp lab/river-memory/memory.mjs "${CAJAS_GAME:?Set the game checkout}/experiments/flight/js/after-rain/memory.mjs"
node --test "$CAJAS_GAME/experiments/flight/tests/after-rain.test.mjs"
```
