# Mountain Terrain Studio

Open **Explore → Mountain Terrain Studio** in Taller. For local editing, start Taller with `npm start` and keep the Cajas Expedition checkout beside it. The 16 daylight renders also work without a WebGL context. Live 3D editing and alternate lighting require WebGL 2, the sibling game and the local Taller server.

## Comparing the landscape

Choose a mountain, then **All four** for its complete daylight comparison. Select a view to put it on the right. Use **Left** to change the reference. The divider accepts a drag or the arrow keys. Click either view label to isolate it and **Split** to return. Zoom and pan together for a close inspection.

The five sliders build a custom rock surface. The first edit loads a full Cajas world and may take a while. Reset returns to the selected preset. **Copy link** includes both levels, the area, the divider, the lighting and the edited shape. **Save terrain settings** downloads a JSON record with the fixed camera and a link for reopening the comparison on this server. Zoom and pan are temporary.

## What changes

Current shows the Cajas Expedition landscape at desktop Maximum. All four levels share the same camera and lighting within a comparison. The three sculpted levels add a connected mesh over each of several ridge sections. Guide lines in game metres follow sections sampled from the existing terrain. The local coordinate system stays fixed as settings change. Along each guide the mesh samples a cross section at intervals of about 2.4 m along the study axis. Extra rows concentrate detail at stepped faces. Seeded profiles break up the crown, cut gullies into the new rock and taper the base into the hillside. A clearance field suppresses uplift near mapped water and trails.

The cliff rise and crest lift sliders control separate contributions to the profile. Peak uplift is the largest modeled vertex offset above the game's ground surface in the entire study area, including points obscured by other rock. Added triangle counts cover the new meshes only. The original elevation grid and existing game scenery remain intact. Some original blocks can still protrude through the new surface. No walking contacts, game exports or regional deployment are included.

## Sources and checks

The daylight views use Cajas Expedition `1b9374c`, with Copernicus GLO-30 fitted to its 40 m grid, the Togllacocha study and reviewed outcrops. See the [game's data and attribution notes](https://github.com/travispence/cajas-expedition/blob/1b9374c/experiments/flight/DATA-SOURCES.md). Reviewed ledges include interpretations of the 2010 GAD Municipal del cantón Cuenca orthophoto under [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). The Lagunas Unidas reference guided the artistic treatment. The generated rock profiles supply no new measurements.

Run `node --test lab/mountains/relief.test.mjs`. To regenerate all daylight views against a deliberately chosen game checkout, run `node lab/mountains/capture.mjs http://127.0.0.1:8788/lab/` with the local server running. Set PLAYWRIGHT_MODULE to the installed Playwright module path if needed and CAJAS_BROWSER_CHANNEL to chrome for system Chrome. Regeneration replaces the 16 JPEGs and the measurements in views/stats.json.
