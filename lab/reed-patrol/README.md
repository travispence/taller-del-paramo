# Reed patrol

[Run the study](./) with the Taller server. Start with a steady midge, still air and a 2.60 s launch. Change the wind to **Headwind**. The dragonfly now misses because its reach shifts to the left. Move the launch later or choose **Find a launch time** to test the prediction. Scrub back and forth over **At strike** to see the two paths cross. **Save frame as PNG** exports just the drawing.

## What the experiment measures

The hunter leaves the reed, follows a cubic curve to the catch position at 1.15 s, circles back and settles after 3.45 s. A midge travels to the left with a small oscillation. The drift setting moves only the dragonfly's strike position. The three game courses use different midge speeds and catch radii. The diagram uses drawing units and slow-motion seconds. The flight, wind response and catch radius are invented for this game.

The catch is a two-dimensional distance test at a single instant. The helper chooses a launch that aligns the two horizontal positions. A small vertical gap may remain. The game uses the same distance for scoring. The red dragonfly is an original canvas drawing informed by the [Taller insect study](../../examples/dragonfly/). This is a staged scene with no claim of a species observation.

## Try it in the game

Start both local servers with `npm start` in their respective checkouts. **Link to this flight** preserves pace, drift and launch. **Try this wind in Cajas** sends those three parameters to a practice flight. Each site loads its own assets. Practice leaves the three standard course scores intact.

Run `node --test lab/reed-patrol/flight.test.mjs` from the Taller root. After editing the shared simulation or illustration, copy `flight.mjs` and `plate.mjs` together to the game's `experiments/flight/js/close-up/` directory, compare the copies and retry the same wind on both sides.
