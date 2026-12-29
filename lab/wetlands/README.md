# Wetland study

Open /lab/wetlands/ on the local Taller server. Switch between Aerial, In game and Study without moving the map. Drag or use the arrow keys to pan. Use the wheel or plus and minus to zoom. Select All Cajas for the full album. The white ring locates the camera. Select a pin or enlarge a photo to inspect the vegetation. The three aerial checks have no assigned photo.

## Reading the map

- Blue shows where the game's interpolated wetland potential rounds to at least 37 out of 100. This study threshold approximates the game's vegetation cutoff of 93 out of 255. Ground shaders, reeds, hand-made cushion mats, streams and weather can change the visible result independently.
- Mint shows candidate additions outside that threshold. A useful first trial would place low mats along the Mamamag drainage and broken reed clumps at sheltered inlets. Keep streams and existing open water clear.
- Amber shows less certain ground, including the roadside meadow and weaker stream shoulders. Treat bare mud, pasture and marsh separately.
- Pink marks part of the blue area where dark, smooth, blue-toned imagery near lakes suggests water or shadow. Check shoreline alignment, survey dates and local terrain before changing anything. At Togllacocha, compare the winding channel and the game’s existing fitted shore in the separate Togllacocha comparison.
- Uncoloured ground includes exclusions and missing evidence. Aerial colours cannot establish soil saturation, plant species or seasonal flooding.

Areas measure horizontal 10 m squares over the full 23.2 × 19.88 km game extent, including the eastern valley. Each photo reading uses a 300 m circle centred on the nearest study cell. Camera positions locate the photographer. Subjects can be hundreds of metres away. The photographs guided the visual interpretation of mats, reed fringes, exposed lake beds and false positives. They do not establish regional accuracy.

## How the screen works

The game supplies fitted lake water, wetland potential and mapped OpenStreetMap wetland membership at 4,612,160 cell centres. Potential includes WorldCover, drainage, terrain and other inputs, so agreement with those inputs is partly expected. The aerial evidence comes from 132 local tiles binned into 10 m mean RGB and brightness variation. Mixed satellite bins are excluded. The original elevation data remains at its existing resolution on the game's 40 m grid.

Start with gentle open ground in grass, shrub and wetland classes outside the canopy study. Look for green or locally darker patches near mapped wetlands, existing wet areas, low lake shelves and stream valleys. Reject steep walls, low-texture water colours and isolated specks. Connected patches need at least seven cells with three core cells. New additions also need stronger local support and a connected group of at least four cells including two vivid or mapped samples. After reviewing the five largest initial additions, hold the meadow within 380 m of the highway bend at x 8012, z −2482 and apply closer stream and shore distance tests. Registration differences, coarse slopes, season and shade can all move the inferred edges. The 2010 aerial survey and 2021 land cover capture different conditions.

## Repeat locally

Prepare the local inputs described in lab/groves/README.md. Start the sibling Cajas Expedition server. Use Python with NumPy, SciPy and rasterio, Node, Playwright and local Chrome. Set PLAYWRIGHT_MODULE to the absolute Playwright index.mjs path if necessary. From Taller run

```sh
node lab/wetlands/baseline.mjs http://127.0.0.1:8986/experiments/flight/
python3 -B lab/wetlands/study.py
python3 -B lab/wetlands/test_study.py
node server.mjs
```

The capture reads the local player through a temporary browser hook. It writes only to Taller. The ignored output/wetlands directory contains game.bin, cover.bin and study.json. Rows start at the north edge and proceed south from x −10000, z −9940. In game.bin, 255 means lake, bit 7 otherwise marks a mapped wetland, and the remaining bits record rounded potential. In cover.bin, 0 is unmarked, 1 existing, 2 existing with patch support, 3 proposed, 4 review, 5 lake and 6 existing with shoreline uncertainty. The game has no dependency on this study.

## Sources

Field photography © Travis Pence. Game and drainage sources are documented in [Cajas Expedition](https://github.com/travispence/cajas-expedition/blob/main/experiments/flight/DATA-SOURCES.md). Wetland outlines © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The local map uses the municipal mosaic. Analysis includes colour, texture and landscape interpretation.
Fuente: [Portal de Datos Abiertos del Gobierno Autónomo Descentralizado Municipal del cantón Cuenca](https://cuencaendatos.cuenca.gob.ec/dataset/geoportal-catastro1). Ortofoto 2010, [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Nuevas celdas obtenidas el 2026-10-09. Fecha de adquisición del mosaico anterior no registrada. Recurso del catálogo 2025-03-20. Actualización de metadatos 2026-01-26. Fecha de actualización específica del ráster no publicada. Producto derivado mediante recorte, reproyección, remuestreo bilineal y análisis de sombras. El Gobierno Autónomo Descentralizado Municipal del cantón Cuenca no es responsable por la interpretación y aplicación de la información.
Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. © ESA WorldCover project 2021, modified Copernicus Sentinel data (2021), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Small satellite fill areas in map previews may contain modified Copernicus Sentinel data 2025–2026. Trails © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Lake names from IGM via ETAPA. Field photography © Travis Pence. See the sibling game’s experiments/flight/DATA-SOURCES.md for manual trace provenance and the separate 40 cm layer review before redistribution.
