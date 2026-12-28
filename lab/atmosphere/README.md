# Cajas Atmospheric Observatory

Start `npm start` in Taller del Páramo with `cajas-expedition` next to this checkout. Open [the observatory](http://127.0.0.1:8788/lab/atmosphere/) or select it from **Explore**. This is a local study. Its server reads the allowed assets from the game and serves the five archived replays without online requests.

## Compare the sky

1. Choose **Sunset → Shore**. The first view is a still captured with the game renderer. The interactive view replaces it as soon as the terrain is ready. Drag or use the arrow keys to turn, use + and − to zoom and Home to reset. Expand the landscape and press Escape to return.
2. Press **Original sky** to compare the game’s procedural clouds with the satellite reconstruction. The camera, time, sun, base lighting and weather settings stay fixed. The sky scattering, cloud volume, shadows and reflections respond to the selected model.
3. Press **Play** or drag the time slider. Each minute covers 20 minutes in mainland Ecuador time (UTC−5). The landscape interpolates between three scans while the map steps to the closest observation. Pausing restores still quality in automatic mode. Choose a fixed resolution under **How to read the sky**.
4. Try **Inversion → Condor**, **Ridge cloud → Summit** and **Storm → Shore**. Condor flight stays below the simulated storm base in the storm study. The standing and summit cameras use the game’s terrain. Heights and access are illustrative.
5. Pick **Cloud mask** or **Cloud tops**. The square marks the central 20 × 20 km used for the statistics. The full image spans 100 × 100 km, north up. The camera and fan show the direction being viewed. Hover, tap or use the arrow keys to inspect individual samples. Pink hatching marks missing and rejected pixels. Home on the map returns to the centre.
6. **Copy link** preserves the camera, time, layer and sky comparison on this local server. The link does not upload observations or open a public site.

Without WebGL 2 the five archived studies still have their midpoint previews and readable measurements. The optional local scan has no stored preview. It needs WebGL 2 for the simulated view.

## Observations and interpretation

The input is NOAA GOES-19 ABI Level 2 full-disk data. The selected layer’s **NOAA source file** opens the original NetCDF object for the displayed scan. These full-disk files can be large. The [game data notes](../terrain/cajas/experiments/flight/DATA-SOURCES.md#satellite-skies) list the dates and limitations. The [NOAA overview](https://www.nesdis.noaa.gov/our-satellites/currently-flying/goes-east-west/goes-r-series-data-products) describes the satellite products.

The comparison image uses nearest-neighbour samples on a 500 m grid, quantized for storage. The visible layer stretches the brightness of each scan for display. Infrared shows colder brightness temperatures in white. Neither view has the renderer’s cloud smoothing. The coloured height ramp covers 0–15 km above sea level and the optical depth ramp uses logarithmic spacing. A missing retrieval stays missing on this map even where the simulated sky fills a gap.

Brightness temperature, cloud-top height and the cloud mask constrain a visual reconstruction. They cannot resolve the trail, confirm a thermal inversion or tell us how rain felt at the water’s edge. Fog pooling, cloud bases, small billows, lighting, precipitation and near-surface winds are modeled. The map’s camera fan is a horizontal bearing guide. Multiple decks, cloud parallax and fine terrain can shift or hide features.

**Local scan** reads only `output/atmosphere/recent.bin` from this checkout. It is a manually refreshed snapshot. Check the date beside the map. The night view defaults to infrared when visible imagery was omitted. The original dated replays remain available if there is no local snapshot.

## Reproduce

Use the instructions in `cajas-expedition/tools/atmosphere/README.md` to rebuild a study or refresh the local snapshot. No Python packages are required to view the included replays.

With the studio running and Playwright available in Node, use the following command from the Taller checkout.

```sh
CAJAS_BROWSER_CHANNEL=chrome node lab/atmosphere/verify.mjs /tmp/cajas-sky-views
```

The script checks WebGL errors, saves 15 matched pairs of WebP stills and compares moving views at three quality settings. Set `PLAYWRIGHT_MODULE` to the path of an existing Playwright installation if needed. To regenerate loading previews, copy just the 15 satellite views to `views/`. The local benchmark is sensitive to renderer, system load and thermal conditions.
