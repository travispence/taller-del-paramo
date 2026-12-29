# Togllacocha landscape comparison

Run `node server.mjs` from Taller and `node start.mjs` from Cajas Expedition. With the default ports, [open the comparison](http://127.0.0.1:8788/lab/togllacocha/?player=8794). The optional `player` query parameter is the port of a local Cajas server. The page only offers a walk link when served on loopback with this parameter. The photo, game and map comparisons work independently of the player. The URL remembers the viewpoint, image pair, display mode and lake trace switch.

Swipe uses the mouse, touch or arrow keys. Blend changes the second image’s opacity. Select **Original / Revised game** for a direct comparison of the game captures. **Save comparison data** exports one viewpoint as JSON with source photo ID, estimated camera angles, game coordinates, chosen controls, measurements and scoring method.

## What the comparison establishes

Both photographs are existing 1280 × 720 previews by Travis Pence. The position matches the camera record in the game. Neither a camera heading nor the lens was included in those records. The winding channel skyline was fitted against a sample of the game's terrain horizon. The green margin bearing is a looser estimate from the ridge and lake. Keep the second view provisional. These photographs helped set the geometry, so the scores measure fit to these two examples only.

| Station | Photo ID | Heading / tilt / vertical field | Eye above lake, original → revised | Lake overlap, original → revised |
| --- | --- | --- | --- | --- |
| Winding channel | f5b254e93aed | 221° / −16° / 61° | 20.63 → 30.06 m | 12% → 32% |
| Green margin | 7369b408174b | 113° / 0° / 46° | −0.51 → 11.03 m | 0% → 11% |

The captures use the same ground-relative eye height, position, angles and lens for each pair. The two local game snapshots were taken during ongoing landscape and wildlife work. Lighting, water details and wind can vary. The geometry measurement excludes those moving effects. The walking player uses its regular 65° vertical field. Earlier Taller studies of the individual mat remain under the original study disclosure.

In `water.mjs`, each hand-marked column runs between two visible edges of the main lake. The game projects the first and last unobstructed water along 128 rays, advancing one meter at a time to 600 m. Terrain, rock footing and raised cushion mats can block the line of sight. Tall blades can hide additional water. The projected spans bridge small interruptions within a ray. At the marked columns we sum the length common to both spans and divide by total marked photo length. Extra water outside the marks is unscored. A perfect match would still say nothing about geographic accuracy beyond these lines of sight.

The lake comes from IGM via ETAPA, source 5048. The nearby Route 4 extract is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, from the game's routes.json. The map uses game metres, north up. It describes a partial in-game alignment. The photo credits and [game source notes](https://github.com/travispence/cajas-expedition/blob/main/experiments/flight/DATA-SOURCES.md) apply to the saved plates. No private originals or personal tracks are needed.

## Eastern ridge

Select **Green margin → Before / After outcrops**. Both views use the raised approach. The mean absolute vertical gap falls from 31.0 to 18.5 pixels at 17 marked points across the central ridge, from x = 330 through x = 985. The game profile samples the highest angle to 1,750 m, at 1 m intervals through 600 m and 2 m after that. It interpolates between 10 px columns. This measures the combined effect of unsmoothed Copernicus elevations and modeled ledges at the estimated field camera. It cannot establish surveyed height or general accuracy. The lake measurements for these two captures match.

The aerial disclosure places game traces over a cropped, reprojected 1.5 m Catastro 2010 image from GAD Municipal del cantón Cuenca, [CC BY-NC 2.0](https://creativecommons.org/licenses/by-nc/2.0/). Keep the dates, full credit and notice in index.html. The [game source notes](../../../cajas-expedition/experiments/flight/DATA-SOURCES.md#togllacocha-east-ridge) describe the separate 40 cm layer used for interpretation, its outstanding rights check and how to refresh ridge.webp. The map bounds are −240 to 1200 m east, −450 to 510 m south.

## Refresh the plates

Use Node 22+, a local Playwright installation, a WebGL2 browser and cwebp. In this directory, use each version of the local player in turn and keep its output separate. Set PLAYWRIGHT_MODULE to the installed Playwright package directory if necessary. Set CAJAS_BROWSER_CHANNEL to chrome for system Chrome.

```sh
node capture.mjs http://127.0.0.1:8794/experiments/flight/ /tmp/toglla-original
node capture.mjs http://127.0.0.1:8795/experiments/flight/ /tmp/toglla-prior
node capture.mjs http://127.0.0.1:8796/experiments/flight/ /tmp/toglla-revised
node prepare.mjs /tmp/toglla-original /tmp/toglla-prior /tmp/toglla-revised
node --test comparison.test.mjs
```

The capture hook lives only in the isolated browser. Preparation checks the photographs against the sibling Cajas catalogue and the camera settings against the recordings before producing WebP plates and survey.json. Keep the two reference photo files and their marks together. Review the findings and table after refreshing. Walk both starts under **Togllacocha wetland bend** in the game.
