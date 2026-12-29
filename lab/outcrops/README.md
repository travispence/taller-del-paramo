# Rock outcrop review

Run `node server.mjs` from Taller and open `/lab/outcrops/` on that server. The local survey products live under `output/outcrops/`. The review uses those files without a mounted archive. The field photo pins also need the sibling Cajas Expedition checkout. No write endpoint, remote tile service or game modification is involved.

## Review a site

Start with the numbered manual lines at Togllacocha. Amber marks automatic detections. Cyan dashes mark field-photo and aerial interpretations. Select a number to zoom and click it again to return. A pale outline marks the current candidate. Use the aerial and shaded relief layers, then hide overlays to check the underlying signal. Select All Cajas, a named lake, or zoom in and choose Review this map extent. Named lake queues cover a 2.4 km square. The trail filter uses the centre of each candidate’s bounding box and a 100 m distance from the nine mapped route entries. A photo pin represents a camera location. It does not identify what the photographer was looking at.

The original score ranks candidates using shadow contrast (35 points), slope (25), length (25) and straightness (15). A score of 90 is a useful starting point for regional inspection. The number has no probability interpretation. Shadowed turf, drainage incisions, paths and canopy edges can pass the filters. Smooth exposed slabs with no shadow may be missed. Several short detections may describe a single outcrop.

Accept, Unsure and Reject save a decision with the current note and advance to the next line. Undo works for decisions and whole imports during the session. Adjust allows manual movement up to 50 m from each original point. Optional width and rise are user estimates in metres. Cancel discards a pending adjustment. The comparison and scores always use the original detections. The review file includes both the original game coordinates and any corrections. Its GeoJSON geometry uses corrected WGS84 longitude and latitude. The accepted export omits unsure and rejected lines. No height is inferred from the shadow length.

Reviews use local storage scoped to the server origin and inventory revision. Save review before switching ports, browsers or scans. Import merges matching decisions by ID after checking the inventory revision and original coordinates. A newer scan can have a different revision. Keep your exports if you rebuild.

## How it works

The main player’s 581 × 498 grid spans 23.2 × 19.88 km. The west edge is x = −10000 m and the north edge is z = −9940 m. Positive z points south. Across 132 tiles of 2 km with 72 pixels of overlap per side, the detector reads the regional ortho mosaic at approximately 1.49 m spacing. It uses the game’s metres-per-degree mapping. The image previews use bilinear resampling. Analysis runs on the original GeoTIFF samples resampled into the game grid, before JPEG compression.

Only aerial source pixels inside the game qualify. The dominant WorldCover classes for trees, buildings, water and wetlands are masked. A local contrast filter checks both shoulders of a dark pixel in four orientations. Nearby hits form components. Orthogonal regression provides a local axis for each elongated component. Bins along that axis supply contrast-weighted centreline points. Each trace belongs to the tile containing its centroid. Ground elevations and slopes come from the original Copernicus GLO-30 tile interpolated at 20 m spacing. This provides terrain context and cannot resolve the height of individual ledges.

The preparation pass rejects projected lines outside the playable bounds, lines longer than 350 m, paths more than 1.4 times the endpoint span and successive point gaps over 32 m. Near a tile boundary it checks for closely overlapping copies. The panel counts the remaining candidate lines, not distinct geological formations.

## Comparison

The 20 hand traces come from `lab/togllacocha/survey.json`. Detection has no access to those coordinates. After detection, the comparison samples each line at intervals up to 2 m. A manual trace counts as matched if at least half its samples fall within 10 m of any automatic segment. The reverse measure tests automatic samples inside x = 280…1120 m and z = −360…440 m against the manual segments. These are overlapping samples on a single selected ridge. They are neither regional accuracy estimates nor a complete catalogue of true and false exposures. Individual reference traces may be incomplete, including those based on the finer 40 cm image. Its pixels are not used by the regional scan.

## Regional review and game placements

Open [the 86 additions](./?area=region&filter=added&player=8986) or [all 113 game sites](./?area=region&filter=game&player=8986) on the local server. Fly here opens the game on port 8986. Change the player parameter if your local game uses another port. The original shortlist filter keeps the same 243 detections even as the order changes. The aerial review in `aerial-review.json` is an assistant interpretation of the municipal 2010 image crops with trace endpoints marked. Of 243 shadows, 115 plausibly follow rock, 88 are ambiguous and 40 resemble other features, including 10 road edges. Each ID stores a reason category. The browser layers your decisions over this baseline. The In the game filter always refers to the fixed game build, even if you change a decision or adjust a line here.

The second pass reads the 1.5 m mosaic at 24 stations per trace. Cross sections extend 24 m on either side. A regularized logistic fit ranks plausible lines against the combined uncertain and rejected group using slope, elevation, curvature, contrast, bright stripes, greenery, deep shade, continuity and brightness variation. The evidence score ranges from 0 to 100. The new priority multiplies the original score by `(100 + evidence) / 200`. The first pass still determines which traces exist.

Five folds grouped by 2 km tile keep each reviewed trace out of its own fit. Within those 243, the first 50 now include 34 plausible traces, up from 26. The model fitted to the original 243 labels ranks the rest of the region. The shortlist is biased toward strong shadows and the fit favors high elevations. Performance on lower slopes and weaker detections remains unknown. Use a separate sample from those areas before expanding automatically.

For the first pass on scan de586a14ab98 the game candidates had to be accepted, outside the reference area and trail filter, at most 240 m long, and score at least 70 on held-out evidence. Each segment must project at least 35% of its length onto the trace axis to avoid folded geometry. Of 34 candidates, 27 passed the game’s own terrain checks during the initial WebGL pass. Their IDs are pinned in `game-pass.json`. The game repeats its exclusions at load. Browser edits never rewrite this file.

## Second review

The assistant reviewed larger crops of the same orthophoto with the endpoints and a dotted trace overlaid. The two groups in `second-review.json` use the original reason codes. The 88 are the rest of the original 115 likely exposures, excluding the first 27 placements. The fresh group consists of the first 112 unreviewed detections in descending calibrated priority, with original scan order breaking ties. The model and the original decisions remain frozen to keep the test independent of this round. A fresh candidate here means a different trace, potentially on the same slope.

| Group | Plausible | Uncertain | Rejected | Added |
| --- | ---: | ---: | ---: | ---: |
| Second look | 60 | 26 | 2 | 38 |
| Fresh ranking | 60 | 50 | 2 | 48 |

Across both rounds, 147 of 355 distinct traces remain plausible. The fresh yield of 60/112 describes only the top of this queue. It cannot estimate the fraction of all outcrops found. Personal decisions take precedence over the baseline. The added and held filters describe the local game selection independently of browser overrides.

For this pass a visual decision on the larger crop replaces the initial evidence cutoff. The geometry, trail, reference-area and game exclusions still apply. Nine traces need splitting, four intersect the Togllacocha study, two are near surveyed paths and one runs within 10 m of another candidate. The WebGL trial excluded another seven intersecting existing rock, five on peat or wetlands, four within 9 m of game trails and two on tree cover. The held list retains these reasons. Placed trace lengths sum to 8,420 m for new placements and 11,561 m including the original 27. The length of visible stone is shorter.

The extra profile step reads the same municipal raster along each accepted second-pass trace. Roughly every 3 m it compares the darkest sample within 2 m of centre against the dimmer of two bright shoulders at offsets of 4–12 m. Smoothed contrast becomes an integer weight from 0 to 9. The game interpolates those weights in the direction of the trace to recess weak sections. Width and rise are scaled down for traces shorter than 90 m, to a minimum scale of 62%. Neither the weights nor the relief are physical measurements.

## Rebuild locally

Use Python 3, NumPy, SciPy, rasterio with GDAL JPEG support, Node 22+ and the existing sibling game. The archive argument is the directory containing `mosaic.tif` and `mosaic.source-index.tif` from the 2026-10-10 Cuenca combined build. The elevation argument is Copernicus DSM COG S03 W080, SHA-256 df26d4b46117ef2830fed7451cfbd7c0bc8e59b6337c5d0ee40ddd025b10a596. Work from this directory.

```sh
python3 -B detect.py /path/to/glo.tif --archive /path/to/cuenca-combined-2026-10-10
python3 -B detect.py /path/to/glo.tif --archive /path/to/cuenca-combined-2026-10-10 --region --resume
node prepare.mjs
# Only for the matching reviewed revision
python3 -B calibrate.py --archive /path/to/cuenca-combined-2026-10-10
python3 -B ledge-profiles.py --archive /path/to/cuenca-combined-2026-10-10
node bake-review.mjs
node --test review.test.mjs ../togllacocha/comparison.test.mjs
```

Use --resume only for the same inputs. Omit it when source data changes. The first command runs the test tile. The second writes the inventory, tile records, relief and aerial previews. The Python diagnostic compares sampled points. The final review computes distances to the line segments themselves. The server exposes only review.json, assessment.json and the named map images from the output directory. The data products are intentionally excluded from Git. Keep a local copy when moving to another machine.

The assessment is optional for a new scan. Use `--reuse` with calibrate.py only for an unchanged mosaic, scan and feature extraction. Use `node bake-review.mjs --trial` to generate trial-ledges.js in the ignored output directory for an isolated player check before pinning IDs. The normal bake writes assessment.json and aerial-review.geojson to the output directory. Only `node bake-review.mjs --game` replaces the sibling game’s js/terrain/reviewed-ledges.js from the pinned list. Check candidate IDs against the game after any terrain or clearance change.

## Credits

Fuente: [Portal de Datos Abiertos del Gobierno Autónomo Descentralizado Municipal del cantón Cuenca](https://cuencaendatos.cuenca.gob.ec/dataset/geoportal-catastro1). Ortofoto 2010, [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Nuevas celdas obtenidas el 2026-10-09. Fecha de adquisición del mosaico anterior no registrada. Recurso del catálogo 2025-03-20. Actualización de metadatos 2026-01-26. Fecha de actualización específica del ráster no publicada. Producto derivado mediante recorte, reproyección, remuestreo bilineal y análisis de sombras. El Gobierno Autónomo Descentralizado Municipal del cantón Cuenca no es responsable por la interpretación y aplicación de la información.

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. © ESA WorldCover project 2021, modified Copernicus Sentinel data (2021), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Small satellite fill areas in map previews may contain modified Copernicus Sentinel data 2025–2026. Trails © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Lake names from IGM via ETAPA. Field photography © Travis Pence. See the sibling game’s experiments/flight/DATA-SOURCES.md for manual trace provenance and the separate 40 cm layer review before redistribution.
