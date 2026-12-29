# Polylepis canopy study

Start Taller with `node server.mjs` and open `/lab/groves/`. Choose Woodland trail and switch between Aerial, 40 m cover and 10 m study. The white ring marks the selected camera. Choose the other photograph to check the grove edge. Select All Cajas for the 58-photo collection. Drag or use the arrow keys to move. Use the wheel or plus and minus to zoom. Select a camera dot to see its photo. A distant hillside in a photo cannot be located from the camera position alone.

## Reading the comparison

Blue shows the fraction of tree samples in the game's ESA WorldCover input. The game also uses terrain, local vegetation rules, trails and other constraints to place trees. This layer does not show individual game trees.

Mint marks a candidate with nearby WorldCover tree support. Amber marks weaker evidence or a possible conifer site. The survey looks for connected canopy in highland areas where the game's Polylepis models could be a good visual fit. It cannot identify species or estimate current tree counts. Unmarked areas include missing or excluded data. Keep existing forest where imagery is inconclusive.

The 2010 aerial survey and the 2021 land cover differ in date, resolution and registration. The woodland trail pair near Unidas is a useful comparison. The points are about 16 m apart under visible trees. One 40 m cell has 15 tree samples out of 16, the other has none. Both fall in the same candidate grove. The Hunanchi hollow provides another canopy check. The Togllacocha wetland is an open-ground check. The conifers at Dos Chorreras motivated a conservative 1 km review area around the camera. The islet and Barrancos slope photographs inform the shape of the vegetation from a distance. These few examples helped tune the rules and cannot measure regional accuracy.

## Rebuild locally

Use Python 3 with NumPy, SciPy and rasterio, the sibling Cajas Expedition checkout and the 132 JPEG tiles and matching JSON records from the [outcrops scan](../outcrops/README.md). The archive must contain the matching mosaic.source-index.tif. From the Taller root run

```sh
python3 -B lab/groves/survey.py --archive /path/to/cuenca-combined-2026-10-10
(cd lab/groves && python3 -B -m unittest)
```

Use `--reuse` only when the imagery and source index are unchanged. The local server exposes only the study JSON and packed grid from output/groves. It reuses the existing photo and aerial routes. These development products stay local.

The 2,320 × 1,988 grid starts at x −10,000 and z −9,940 m. Rows advance south. Each 10 m square aggregates colour and brightness variation in the roughly 1.49 m reference tiles. Reject any bin with a nonmunicipal source sample using the same source index as the outcrop study. Each bin inherits its closest 40 m game node. Exclude mapped water, wetland, bare, built and cultivated classes, mapped montane and subnival zones, slopes of 45° or more and elevations outside 3,500–4,300 m. These are study filters.

Strong green relative to red, a limited blue range and moderate texture identify candidate cores. Allow a looser margin within two cell steps. Keep four-connected patches of at least nine cells including four locally dense core cells. A 5 × 5 window must include at least one game node with four or more tree samples out of 16 for mint. The conifer hold overrides that rule. Area is horizontal grid area. Multiple fragments of one forest may be counted separately. The two low bits of cover.bin store no signal (0), review (1) or supported (2). The remaining bits store the number of WorldCover tree samples. No aerial pixels are included in this grid.

For an in-game trial, use the supported shapes to cluster crowns with dense interiors and ragged edges. Preserve trail clearance, streams, lakes, existing rock, wet ground and lower montane forest. Check distant cover and nearby living trees together before changing defaults.

## Sources

Field photography © Travis Pence. All rights reserved. Game terrain and ecosystem inputs are described in Cajas Expedition's experiments/flight/DATA-SOURCES.md. The study uses the municipal mosaic and its index. The reference map may also show satellite fill.
Fuente: [Portal de Datos Abiertos del Gobierno Autónomo Descentralizado Municipal del cantón Cuenca](https://cuencaendatos.cuenca.gob.ec/dataset/geoportal-catastro1). Ortofoto 2010, [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Nuevas celdas obtenidas el 2026-10-09. Fecha de adquisición del mosaico anterior no registrada. Recurso del catálogo 2025-03-20. Actualización de metadatos 2026-01-26. Fecha de actualización específica del ráster no publicada. Producto derivado mediante recorte, reproyección, remuestreo bilineal y análisis de sombras. El Gobierno Autónomo Descentralizado Municipal del cantón Cuenca no es responsable por la interpretación y aplicación de la información.
Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. All rights reserved. © ESA WorldCover project 2021, modified Copernicus Sentinel data (2021), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Small satellite fill areas in map previews may contain modified Copernicus Sentinel data 2025–2026. Trails © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Lake names from IGM via ETAPA. Field photography © Travis Pence. See the sibling game’s experiments/flight/DATA-SOURCES.md for manual trace provenance and the separate 40 cm layer review before redistribution.
