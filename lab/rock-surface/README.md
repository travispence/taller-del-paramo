# Rock generator and Boulder Surfaces

Open `/lab/rock-surface/` from the studio server or the static site. Compare draws two views of the same indexed 3D object, at the same camera and scale. Bare rock shows the form and weathered mineral tones. Surface adds lichen- and moss-like coverage. Masks expose the model’s intermediate fields. Camera angles and the seed are shareable through the URL.

[Field observations, photo credits and research](research.md)

## Rock forms

**Rock shape** is independent of **Surface recipe**. Select the original
boulder to reproduce the earlier contact study, or generate one of five
new shapes with an adjustable longest side in metres:

| Form | Default | Shape and use |
|---|---:|---|
| Stream cobble | 0.28 m | A smoothed, low mound for river margins and gravel bars. |
| Moraine boulder | 2.8 m | A blunt, irregular block for glacial debris and lake shores. |
| Jointed volcanic crag | 5.0 m | Upright jointed faces and a stepped crown, for ridge outcrops. |
| Banded tuff ledge | 3.6 m | A shallow shelf with inclined bands, for eroded exposures. |
| Angular scree fragment | 0.65 m | A split wedge for sparse scatter below an outcrop. |

The new forms use seeded radial envelopes, asymmetric aspect ratios,
and different edge and fracture treatments. All are single, closed meshes.
They do not model true caves, detached slabs, or overhanging arches.
Use the seed for variation, choose a size from 0.08 to 16 m, and change
the paint without rebuilding the shape. Set lichen and moss cover to zero
to export uncolonized stone. Layers are vertex colors, not reusable 2D maps.

For Cajas use a few seeded variants with **Shared support**. Export
resolution 24 for distant rocks or the base collision mesh; resolution 48
adds visual samples on the exact same faces. Both share nominal size,
anchor and transform. Across the playable Cajas terrain, nearby rocks use the same exported triangles for rendering and walking contact. A distant visual tier keeps the full-detail collider. The itinerary test casts onto all five transformed rock families.
For an actual ridge, use several crag or ledge blocks with terrain rather
than scaling one prop over the entire escarpment.

Cajas exposures include andesitic and dacitic tuffs among other volcanic
units; glaciation shaped the park’s landforms. That supports a volcanic
crag as a regional default rather than labeling a photo as granite.
The form dimensions and lithology palettes here are visual choices.
[Park management plan, geology section](https://www.ambiente.gob.ec/wp-content/uploads/downloads/2018/03/ACUERDO-001-ANEXO-PAQUE-NACIONAL-CAJAS.pdf#page=29) · [Cajas geosite study](https://www.mdpi.com/2071-1050/14/5/3120)

## Two iterations

1. **Shape and stone.** Skewed support planes enclose an irregular block. Blending the two closest supports rounds the edges while allowing broad planar faces. Two dipping plane fields cut connected, wandering joints into the same shape. Nearby flake relief and mineral tones follow those joints more loosely. A shallow underside cut grounds the block. The welded cubemap topology places the same vertices on both sides of each face boundary, so normals and colors have no UV seams.
2. **Growth.** The signed, normal-projected neighbor Laplacian suggests shallow hollows and convex edges. A crevice score blends the hollows and recesses already carved into the mesh. Moisture then uses that score, lee orientation, normalized height and vertically stretched noise for drainage variation. Exposure uses the surface normal, height and shelter. Object-space noise at three scales breaks each habitat into larger patches, small islands and fine edges. Lichen favors moderately moist exposed faces. Moss weights sheltered moisture, ledges and crevices, and can overlap lichen.

The photographed rock type, species, water content and measured dimensions are unknown. The park and habitat sources motivate a visual analogy. The surface fields are dimensionless, and cover varies with the seed and visual settings. Curvature is a mesh-derived proxy. Its fine details change with resolution. The radial shape cannot produce caves, separate fragments or overhangs that fold back along a radial ray. There is no growth history, physical drainage, water surface, species model or photogrammetry.

## Controls

| Control | Effect |
| --- | --- |
| Seed | Changes plane angles, proportions, joints and patch placement. |
| Edge rounding | Widens the blended band where support planes meet. |
| Joint depth | Changes recess depth and the strength of adjacent relief and staining. |
| Dampness | Increases the water proxy and favors thicker moss mats. |
| Exposure | Adjusts the face exposure proxy and tends to dry exposed surfaces. |
| Mesh resolution | Divisions per cube face. Changes tessellation and the sampled detail of the same seed. |

Try a single seed in Compare, then select Joint recesses or Unpainted shape. Adjust joint depth with the camera locked. Compare the Moisture and Moss masks at opposite ends of the Dampness slider next. Repeat at coarse and fine resolution to see which narrow features survive.

## Field-photo surface recipes

Compare the **Stream boulder**, **Lake-edge shoulder**, **Silver hillside mosaic**,
**Mossy crevice and ledge**, and **Exposed ridge** recipes at the same seed and camera.
Their colours and colony shapes come from the eight compressed WebP references
shown in the studio. The stream and lake photos guide warm and pale mottling;
the hillside and scree guide silver-green patches; the crevice and perch guide
sheltered moss. The exposed ridge keeps the underlying rock dominant.

Lichen uses two scales of scattered 3D colony centres. A noisy edge breaks the
outlines and smaller islands interrupt the larger patches. Moss uses stretched
cushion patterns, with brighter tips on surfaces sheltered by a ledge or seam.
Use **Lichen and moss** to change each layer’s patch size and cover independently,
or set cover to zero to isolate the other layer. These are visual masks in vertex
colours, not PBR texture maps, physical growth, or added collision geometry.
The reference photos are never sampled into or embedded in the GLB.

Existing recipe URLs without a surface-style parameter keep the original paint;
choose **Original surface** to reproduce earlier exports. A plain visit to the
studio opens **Silver hillside mosaic**. For game use, start with shared support
at 48 for nearby rocks and compare 24 for the distant tier. Keep seed, support,
shape and surface parameters the same across those tiers.

## Shared support

Enable **Shared support for both tiers** to hold the visible shape and a possible collider on the same resolution-24 mesh. Resolution 48 subdivides those faces without moving them. The extra samples improve the color pattern and smooth shading. Choose the tier under **Mesh resolution** and use **Walk-contact results** to see the Cajas fixture. The default independent meshes suit close-up shape detail. The shared option is a candidate for stable contact where visual detail can switch.

[Cajas contact comparisons, replay and export hashes](../../experiments/rock-handoff/README.md#shared-support-candidate)

## Reuse

`rock.mjs` has no dependencies or browser globals. Use the geometry stage independently for a silhouette, an occluder, or a simplified scene prop. The surface stage can be recomputed with the positions, normals and indices held fixed.

```js
import {
  generateRockGeometry, growRockSurface, rockColors,
} from './lab/rock-surface/rock.mjs';

const geometry = generateRockGeometry({
  seed: 4477, shape: 'moraine', size: 2.8, resolution: 24, support: 'shared-v1',
});
const ecology = growRockSurface(geometry, {
  surfaceStyle: 'silver-mosaic', dampness: 0.54, exposure: 0.56,
  lichenSize: 0.60, lichenCover: 0.55, mossSize: 0.45, mossCover: 0.35,
});
const rock = {geometry, ecology};
const colors = rockColors(rock, 'surface');
```

`generateRock(options)` combines the two calls. `geometry.positions` and `geometry.normals` are packed `Float32Array` XYZ values. `geometry.indices` is a `Uint16Array` of outward-wound triangles. The axes are right-handed and Y up, the lowest point has y=0, and scale is in nominal meters. `geometry.bounds` is the three-axis bounding box and `geometry.contact` the XZ bounding box of the ground plane vertices. Geometry fields are `joint`, `shoulder`, `edge`, and signed `curvature`. Ecology fields are `moisture`, `exposure`, `lichen`, and `moss`. `rockColors` returns linear-sRGB `Float32Array` RGB values for those fields, `shape`, `bare`, or `surface`. Vertex colors carry the appearance directly into the GLB, without UVs or texture files.

Pass `support: 'shared-v1'` with `resolution: 24` for the shared coarse mesh or `resolution: 48` for the shared fine surface. The exporter embeds the recipe. For a collision-only geometry, take positions and indices from the shared coarse tier and retain its local origin and the instance transform used for either visual.

The integer seed range is 0 to 4,294,967,295. Resolution ranges from 8 to 96. The numeric shape and surface controls use the 0–1 interval in code. Both generation passes scale with the square of the resolution. The browser builds them in a worker and keeps the current specimen visible during rebuilds. Ecology changes reuse the previous geometry. Resolution 24 is a starting point for distant props. It retains the broad silhouette and habitat patches on the default seed, with less detail on narrow fissures. Check close-up joint definition before replacing a fine mesh.

| Resolution | Vertices | Triangles | Typical GLB size |
| ---: | ---: | ---: | ---: |
| 24 | 3,458 | 6,912 | 0.16 MiB |
| 48 | 13,826 | 27,648 | 0.63 MiB |
| 64 | 24,578 | 49,152 | 1.13 MiB |
| 80 | 38,402 | 76,800 | 1.76 MiB |

On the development Mac, a single warmed Node process generated both stages in approximately 24 ms at resolution 24, 63 ms at 64 and 90 ms at 80. This sample excludes browser startup and GPU upload, and times will vary by device.

## Export and verify

Use the button next to Specimen to download the current single view. Compare downloads the ecology surface. GLB encodes one indexed mesh with normals and vertex colors. The rock node’s `extras.collider` identifies mesh 0, primitive 0 as a local-space triangle collider. Importers can reuse its POSITION and index accessors with the node and instance transform. The exact canonical parameters and generator version are stored under `asset.extras`. Camera and the viewer’s footprint shadow stay in the preview. No photographs or external textures are embedded. Diagnostic GLBs use an unlit material. The study’s original code, output and photographs have no blanket reuse license. [Studio credits and reuse terms](../../CREDITS.md) · [glTF 2.0 specification](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)

```sh
node --test lab/rock-surface/rock.test.mjs
node --input-type=module <<'JS'
import {writeFile} from 'node:fs/promises';
import {generateRock} from './lab/rock-surface/rock.mjs';
import {encodeRockGLB} from './lab/rock-surface/export.mjs';

const rock = generateRock({seed: 4477, resolution: 24});
await writeFile('/tmp/cajas-boulder-4477.glb', encodeRockGLB(rock, 'surface'));
JS
```
