# Field Notebook

Open [the notebook](index.html) over HTTP. The browser defaults to a full side-by-side comparison. Switch to **Overlay** to fade the generated plate over its field photo. **Show landmarks** numbers the same visual cues on each plate. In Overlay, a pale circle marks the photograph and a dashed square marks the artwork. Open **Adjust artwork alignment** to shift or scale the artwork. The browser remembers changes per record. **Copy comparison link** captures the record, view, landmarks, opacity and alignment in the URL. **Reset alignment** restores the default offset and scale for that record.

## Records

- Use the catalog ID as the permanent record key. The module draws filenames, the reference caption, credit and available motion seeds from `examples/catalog.js`. Add original photos only through the catalog’s reviewed references and follow the [collection reuse terms](../../CREDITS.md).
- **Recorded** describes what the image shows or what the source catalog documents. **Inferred** describes the visual constraint that follows from that evidence. **Artistic choices** name what tracing, procedural generation or animation adds. Keep missing location precision, date, camera, dimensions and identification in **Unknown** where relevant.
- Markers use image-relative fractions from the top-left corner of the original photo and artwork. Taitachugo and woodland traces share their source frame. Puya uses the first two pairs as visual crop anchors and fits uniform scale, rotation and translation. Subsequent manual adjustments operate in image space. A fitted overlay compares projected shapes and cannot recover physical scale, camera calibration or depth.
- The woodland tunnel and crossing-limbs crop show the same scene and share landmarks. Count them as related views. The woodland trace comes from the same photo and is a comparison of tracing decisions, separate from the [Polylepis generator’s seed and angle checks](../../experiments/polylepis/evaluation.md).

## Local observations

Open [New local observation](local/) from the notebook over HTTPS or localhost. Choose a photo and add whichever notes you have. Tap the image to mark a detail, or focus it and use Enter and the arrow keys. Enter the observation date, place, precision and credit when known. Save the JSON and keep the original image with it. Reopen the JSON and choose the same original photo to restore the landmark. The version 1 record keeps its locally generated ID across edits and saves. It stores photo dimensions and a SHA-256 fingerprint to match the file. The image bytes, filename and camera metadata stay on the device. The page reads only files you choose and has no automatic draft storage. The JSON includes any place or credit you enter.

## Verify

Run `node lab/field-notebook/verify.mjs` for asset paths, alignment and link state fixtures. In the running notebook, choose each record and check that both plates load. Compare the Puya at 0% and 100% artwork opacity, move the artwork with the keyboard, open a copied comparison link in a clean browser context and reset the alignment there. At phone width, the photograph precedes the artwork and the page reflows in one column.
