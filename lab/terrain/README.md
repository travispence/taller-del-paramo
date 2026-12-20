# Terrain Studio

[Open locally](http://127.0.0.1:8788/lab/terrain/) or choose **Explore → Terrain Studio** from Taller’s local editor. Run `npm start` in Taller with the current `cajas-expedition` folder next to `taller-del-paramo`. Only Taller’s server needs to run. Use a browser with WebGL 2 and hardware acceleration.

## Change a lake’s elevation

1. In **Fly**, click or tap the water. The studio pauses your glide, highlights that lake and opens **Relief → Lake elevation**. Drag to steer as usual. Clicking either side of a comparison selects the lake for the editable right side.
2. Drag the slider and watch the water, banks and islands move together. You can also type an elevation in metres above sea level. Each lake has a range of ±50 m in 0.1 m steps. The mapped outline stays fixed.
3. Release the slider to leave the lake at that level. Pick another lake to adjust it independently. The reset arrow restores one lake. **Reset all** restores every mapped level, including Charco 1. All these changes are live.
4. Choose **Save preset** to keep the elevations and viewpoint. In **Compare**, set **Left reference** to **Mapped levels**. The left side holds the original levels as you edit the right. You can also use **Pin current** to compare two heights you choose.

The lake list also works with a keyboard. Adjusted lakes appear first. Repeated names and unnamed lakes include a source ID. Choose a lake and press the target button to fly to it. Press Escape to remove the highlight.

Only changes to hill strengths or fitting switches need **Rebuild terrain**. If you open a preset with **Lakes** off, the first elevation edit checks **Lakes** and previews the change on the existing ground. Rebuild once to fit those banks and enable saving, or choose **Discard** to restore the unfitted view.

## Check the fit

Start with [Charco 1 at two heights](http://127.0.0.1:8788/lab/terrain/?site=charco&compare=levels). Both halves use the same bank treatment. The left holds the mapped elevation of 4,046 m. The preview on the right lowers Charco 1 anexo Ingacocha 1 by 30 m to 4,016 m. Try [Los Zharos 15 m lower](http://127.0.0.1:8788/lab/terrain/?site=zharos&lower=15&compare=levels) to see a change from 4,253 to 4,238 m.

Open [Los Zharos in flight](http://127.0.0.1:8788/lab/terrain/?site=zharos&compare=ground). Drag the divider across the near shore, then choose **Walk** to look out from the bank. The left side uses the original ground. The right side applies the studio fitting choices. The first comparison builds a second landscape and needs extra time and memory.

Under **Relief**, check the features you want to fit and choose **Rebuild terrain**. **Discard** drops pending changes. **Compare original ground** keeps a copy of your current style and hill strengths with all three fitting switches off. The left side stays fixed as you edit the right. Try these starting points.

| View | What to look for |
| --- | --- |
| [Charco 1](http://127.0.0.1:8788/lab/terrain/?site=charco&compare=ground) | Compare the original high rim with the lower, fitted basin on the right. |
| [Los Zharos](http://127.0.0.1:8788/lab/terrain/?site=zharos) | The dry bank rises from the lake before descending toward Laguna Negra. |
| [Ruta 1 hillside](http://127.0.0.1:8788/lab/terrain/?site=traverse&mode=walk) | A worn path cuts into the uphill side. Choose Play to follow it through the junction. |
| [Hillside stream](http://127.0.0.1:8788/lab/terrain/?site=watercourse&mode=walk) | Water sits between damp gravel banks with a path immediately downhill. Switch to Fly to inspect the bend. |

Terrain Studio and Cajas Expedition both start with all three adjustments enabled. Only Charco 1 starts below its mapped level. That 30 m drop is a modeling choice. The original elevation and outline remain in the source data. **Pin current** lets you compare any pair of settings. A version 1 preset saved before fitting opens with all three switches off. Earlier Charco 1 and Los Zharos settings are read as individual lake edits. Presets without height edits retain mapped levels.

## Compare a walk or flight

1. Start at Toreadora. Pick **Gouache** and choose **Compare**. The game’s aerial surface is on the left, and the editable style is on the right. Drag the divider, or focus it and use the arrow keys. Tap a style name on the landscape to view that side alone and tap again to restore the split.
2. Try **Walk → Ruta 1 → Play**. The camera follows the trail, and you can drag to look around. On open ground Play walks straight ahead. Use W and S to walk, A and D to sidestep and Shift to run. A movement key leaves the guided trail. Choose the curved arrow to return to the starting viewpoint.
3. Switch to **Fly → Eastern ridge → Glide**. Drag or use the arrow keys to steer. W flies while held, S brakes, A and D bank, and E and Q lift and descend in motion. Shift boosts speed. Space toggles movement when the landscape has focus. Escape stops movement.
4. Choose **Pin current** to make a copy of your edit on the left. Pick another style, change lighting for both sides, or try **Relief → No added hills → Rebuild terrain** on the right.

Walk and Fly use paired starting positions for each place. The edit guides motion in a split. Both cameras share position on the map and direction. Walking stays 1.85 m above each surface, and flight preserves altitude where ground clearance permits. An altered hill can change the horizon or block the view. The readout follows the edit, or the reference when it fills the view.

## What changes

- **Cajas**, **Sentinel-2** and **Illustrated** use the game’s ground sources. Surface controls adjust the imagery blend, exposed stone, moisture tint and texture scale. Imagery strength is relative to the game’s distance-dependent blend. At 100% the camera still sees local grass and stone up close.
- **Gouache** smooths similar colors while retaining edges. **Faceted** lights the existing triangles by face. **Pixel art** samples the rendered frame on a grid with a stepped color palette. Mix those treatments under **Color**.
- **Plants** thins the existing grass, woodland and loose scree placements for visual comparison. Terrain contact and solid climbing rocks stay in place. Ground moisture is a visual treatment. It does not flood banks.
- **Relief** changes the game’s three seeded noise coefficients. The defaults are 46, 17 and 6 m. They scale the noise, so a setting of 46 m does not raise every point by 46 m. Zero removes that contribution. The 40 m grid, fitted shores, stream beds and other corrections remain. Rebuilding regenerates the mesh, walking surface, trails and placements together. Changing the style preserves the applied relief. Two different shapes can be resident at once and need more memory than comparing colors alone.

**Save preset** stores the edit, light and viewpoint locally or downloads a versioned JSON file. In **Presets**, Open restores them together. Compare uses the saved terrain at your current viewpoint. Import JSON opens a file without adding it to browser storage until you save it. Save before leaving the page. Neither the source data nor game saves are written.

## How fitting works

Both projects use the terrain modules in Cajas Expedition’s `experiments/flight/js/terrain/`. The game loads the fitted surface by default. Taller supplies the active settings and adds the comparison views and lake editor. Dragging a slider or saving a preset affects only your local studio session and saved presets.

- **Lakes** preserves every mapped outline. The studio casts a ray through the clicked pixel against the rendered water and checks for closer terrain. The water triangle identifies a lake in the source data. Presets store the elevation difference by source ID. At build time, `ground.js` fits the starting basins, raises low ground and uses 5 m triangles to close smaller gaps along the banks.
- **Live elevation** uses `lake-field.mjs` to calculate how strongly each lake affects nearby ground. Each waterline and its islands move by the full amount. The change fades into the hillside, blending between nearby lakes. `live-lakes.mjs` updates the affected parts of the existing meshes and moves local vegetation, routes, streams and the walking surface with them. The studio draws the latest slider position once per frame. A paused comparison reuses the left image during the drag. Large differences between close lakes can still make steep banks.
- **Trails** uses the actual route segments. `contact.mjs` blends the grade across the tread and its shoulders while retaining the climb along the route. Wear, gravel and shallow ruts are part of the ground at walking distance.
- **Streams** gives pinched channels room inside the existing corridor before tapering and joining the water mesh. It lowers ordinary water and its bed together, blends the banks into the hillside and tapers the cut away at crossings, mapped cascades and lake mouths. Lake fitting also checks downstream grades along affected channels and smooths humps caused by a raised bank.

Close to the camera, `landscape.mjs` subdivides only terrain cells near the paths and channels. The detail fades into the original triangles between 60 and 104 m. `materials.mjs` uses a shared distance map for wet ground, shallows and bank color beyond the walking view. These are illustrative grades for a visual study. They do not provide surveyed elevations, water depths or a flow simulation.

## Renderer and sources

The local server reads an allowlisted subset of Cajas’s public `files.json` manifest. No second copy of imagery or game assets is included here. The viewer uses `createWorld`, `createRoutes`, `advancePilot` and `followHike` from Cajas. Preview-only material extensions and the frame effects live in Taller. This is a first-person terrain study with static lighting presets. Characters, encounters, sound and the game menus are omitted.

[Local source notes and credits](http://127.0.0.1:8788/lab/terrain/cajas/experiments/flight/DATA-SOURCES.md) cover Copernicus GLO-30, IGM and ETAPA water, © OpenStreetMap contributors, ESA WorldCover 2021, Cuenca municipal orthophotography (CC BY-NC 2.0) and modified Copernicus Sentinel data. The game’s noncommercial imagery terms still apply. The live preview needs both local checkouts and is absent from the static workshop navigation.

## Verification

Run `node --test "lab/terrain/*.test.mjs"` for the editor and live mesh tests. The shared ground and contact tests run with `npm test` in Cajas Expedition. With Node 22.15 or later and the neighboring game checkout, run `node lab/terrain/verify-ground.mjs` to check the heights and outlines of the water meshes, sample dry lake approaches, check channel grades and bank heights, measure trail crossfall and walk the first kilometre of Ruta 1. It also alternates +50 m and −50 m edits across all lakes in a single world, checks the water vertices and island crowns, and resets the mesh. These checks run without WebGL or plant artwork.

With Taller running and Playwright available, run `node lab/terrain/verify-browser.mjs`. It checks the rendered lake during a drag before releasing the pointer, the fixed comparison, walking height and preset round trips. Optional arguments are `--playwright /path/to/playwright/index.mjs`, `--chrome /path/to/chrome`, `--output /path/to/screenshots` and `--url http://127.0.0.1:8788/`. The test uses a separate browser profile.
