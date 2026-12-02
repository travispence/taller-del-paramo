# Tucshi compact terminal study

Open the [two-seed comparison](index.html) and choose **Flowering shoots** or **Whole shrub**. The left plate is the existing `gynoxysTucshiStudy` generator at the same seed. The right plate is the optional `compact-terminal-v1` candidate. Paired frames share an orthographic camera, scale and lighting. The whole-shrub frame is 1.62 m high. The flowering detail frame is 0.32 m high. Both seeds use the same yaw and pitch. Their detail cameras aim at different branches by design, with the exact model-space centers in [the preset](preset.mjs).

## Field comparison

The compact reference form has small, close gray-green leaves and yellow heads near the shoot tips. Other field images show broad green leaves on woody shrubs or taller flowering shoots with long exposed intervals. These guide visible differences in form. The photograph set may contain several taxa or growth stages. The model keeps the provisional *Gynoxys cf. miniphylla* label. The private photographs supplied visual cues and remain outside these assets.

[Herbario Azuay HA 10582](https://herbario.uazuay.edu.ec/muestras/gynoxys-miniphylla-10582) records a 1.2 m *G. miniphylla* shrub with a grey-white felt and yellow flowers. The [Cajas illustrated flora](https://www.mobot.org/mobot/ParamoCajas/results.aspx?taxname=Gynoxys+miniphylla) describes opposite ovate leaves up to 15 mm and small yellow heads up to 5 mm across, with about five outer rays when present. The model uses separate pale undersides and rolled margins to suggest the woolly appearance at render scale. The surface treatment is a visual approximation of hair cover.

## Iterations

1. Shortened intervals on the existing terminal wood by about 37%, modeled both faces of each terminal leaf, and shortened the outer flower stalks. This gave visible silver backs and tighter flower groups in both detail crops. The larger gaps between neighboring shoots persisted in the whole-shrub views.
2. Added paired, short axillary shoots on some terminal axes. Each new shoot carries three pairs of small leaves, with occasional three-head groups. Main woody branches and the original opposing leaf arrangement remain visible. On seed 8127 the added shoots join several previously narrow upper sprays. On seed 9473 the pale shoots form more pronounced leafy shoulders and tighter yellow groups. Both whole models still have exposed lower scaffolds and are too open to stand in for the compact field crown as a whole.

The preserved full scaffold makes this a comparison of terminal growth. The implementation changes the aesthetic rendering of hair and leaf roll and tests where new foliage and flowers appear. It does not assign species to the landscape photographs or infer flower density in the field.

## Reproduce

From the repository root, use the existing Taller server and a Chromium installation. `PLAYWRIGHT_MODULE` can point to an external Playwright installation. Render to `/tmp/tucshi-evidence` to compare before changing the checked-in previews.

```sh
CHROME_CHANNEL=chrome node experiments/gynoxys/capture.mjs http://127.0.0.1:8788 /tmp/tucshi-evidence
node experiments/gynoxys/export.mjs 8127 /tmp/tucshi-evidence
node experiments/gynoxys/export.mjs 9473 /tmp/tucshi-evidence
node experiments/gynoxys/verify.mjs
```

The [export for seed 8127](compact-terminal-v1-8127.glb) uses 117,130 triangles and 3.88 MB. Generating seed 9473 produces 94,450 triangles and 3.12 MB. The two baseline models use 55,234 and 45,710 triangles respectively. The GLB uses metres, Y up, with the origin at the plant's ground point. The checked-in production baseline SVG and GLB match the regenerated baseline byte for byte. The test checks a previously recorded second-seed baseline, candidate repeatability, the 8127 export, flowering disabled, and absence of EXIF and XMP metadata in the fixed frames.
