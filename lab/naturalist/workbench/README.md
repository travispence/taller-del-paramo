# From a field mark to a game model

[Open the table](http://127.0.0.1:8796/lab/naturalist/) · [Modelling guide](../MODELING.md) · [What is covered](../SPECIES.md)

Choose **Browse** and search for a species, a notebook number or part of a scientific name. Try [the Arrayán](http://127.0.0.1:8796/lab/naturalist/?id=plant:myrcianthes&mode=compare) with and without epiphytes. Turn it by dragging, or focus the canvas and use the arrow keys. Shift pans. A double click centres a feature. **Reset** returns to the original view.

[![Two crowns with their mounted plants](arrayan.webp)](arrayan.webp)

The same controls move both panels. **Before & after** holds the camera and illumination together. A vanished organ or an off-centre silhouette can be evidence. **Two seeds** allows each flowering stem to face the viewer when the corresponding structure has an axis. The old game and a replacement asset always share a camera. At 390 px the [two views stack vertically](phone.webp).

## Find the part that matters

Try [the tenth Puya flower](http://127.0.0.1:8796/lab/naturalist/?id=study:puya&mode=seeds&marker=9&zoom=12). The same number can occur on opposite sides of the flowering spike. The photographed end used to be [hidden by a second bract](puya-hidden.webp). The table now [turns each spike towards its own flower](puya-aligned.webp). Once the two views agree, rotate to inspect the attachment. Check the [first](f1-m0.webp), [second](f1-m1.webp) and [third](f1-m2.webp) sets of flowers. Pan to leave a marked part. Save a recipe to keep that composition.

Use **Geometry & cost** for the rendered specimen, including repeated parts. Compare a field visit separately. A whole habitat includes terrain, adjacent organisms, culled patches, lighting and the camera. At a fixed lens, check natural colour, face normals and wireframe before adding triangles. Select a behaviour where available. Step by one sixtieth of a second to find the point of closest approach. The [short films](http://127.0.0.1:8796/lab/naturalist/?page=history&family=motion) show movement inside Cajas with a fixed viewpoint. They [open paused](films.webp).

## Keep a review

* **Save PNG** keeps the visible frame. For two forms, it keeps both.
* **Save recipe** records the generator, form, detail, view, behaviour, time and focus. In **Two seeds** use **Save seed** to select the specimen for export. **Load recipe** recreates the scene with the generators on disk. Retain the PNG if the shape of the generator is changing.
* **Export GLB** keeps geometry in one pose for examination in another 3D tool. The game supplies custom surface shaders, wind, habitat, interactions and live rig logic. A static export cannot reproduce those. A plate or a field photograph is already a two-dimensional record.
* For programmable species such as the culpeo and toucan, carry the change into the owning Cajas module. Check it with both the table and **Visit habitat**. Contact positions, behaviour and journal identities stay in the game.
* For an inspection bake, a saved recipe also identifies the exact approved bytes. The following procedure rebuilds one of the game's existing 46 optical plant files. These are two variants apiece for 22 plant generators plus two Estrellascocha flowering spikes. The CLI resolves the filename from the catalogue and verifies the corresponding path in the Cajas manifest. It never installs the generic GLB export.

## Preview one inspection bake

Start the [local server](../README.md) in one terminal. Leave the server running and, in a second terminal, run the following from Taller. Use sibling checkouts, the existing dependencies and Node 22 or later.

```sh
cd lab/naturalist
node tools/specimen.mjs --preview gentianella-cerastioides 1
```

Open the address it prints. The arguments are a plant key (or `estrellascocha` for the separate spike) and variant `0` or `1`. The preview goes under the ignored `output/` directory. **Game & preview** pairs that file with the current installation. Change light, focus on a flower or fruit, turn it over and check the stem too. If both sides are byte-identical the table [says so](preview.webp).

Download the recipe. In the examples below, replace the path with the path of that JSON file.

```sh
recipe="$HOME/Downloads/choice.json"
node tools/specimen.mjs --check "$recipe"
node tools/specimen.mjs --out "$recipe" ./output/review
```

**Check** rebuilds from source, verifies the selected seed, variant, units and file digest and compares the result with the game. A reported difference from the game is expected when previewing a change. **Out** writes the reviewed model alone to a separate directory. An existing, different file there stops the export. If the generator, seed or reviewed bytes changed, preview and inspect the new version before adopting it.

## Adopt a reviewed build locally

When the change is wanted, run this from the same directory.

```sh
node tools/specimen.mjs --install "$recipe"
```

The installer repeats the review checks, writes beside the game file, replaces only the selected inspection variant and reads it back. An identical file stays untouched. The walking models, other variant, annotations, manifest and placement records stay in place. No server writes, Git operations or uploads are involved. Reload the game to discard previously cached geometry. Repeat the matching shot and take a real photograph.

Run `node --test tools/specimen.test.mjs` to check catalogue coverage, tampered inputs, isolated export and replacement in a temporary directory. The [round-trip tool](../tools/round-trip.mjs) checks the separate static geometry path.

