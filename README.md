# Taller del Páramo

A local field-art studio for the plants, wildlife and landscapes of the Ecuadorian páramo. Grow a Puya, compare its silhouette with a field photograph, or watch how an Andean teal folds its wings as it settles on the water.

<p>
  <img src="examples/plants/puya-clava-herculis/master.svg" width="190" alt="Woolly Puya in flower">
  <img src="examples/plants/polylepis-3d/master.svg" width="190" alt="Twisted Polylepis tree">
  <img src="examples/plants/oreocallis-racemes/master.svg" width="190" alt="Oreocallis flowering branch">
</p>

**[Open the workshop map](https://travispence.github.io/taller-del-paramo/)** to read every experiment in one place. It groups the studies by where they belong in Cajas Expedition (field notebook, Ruta 1 and the Polylepis grove, the botanical walk, lake shores and streams, wildlife encounters). Each one shows what it taught us, whether it is already in the game, and which lesson explains the technique. A learning path ties the 19 algorithm lessons to the experiments they feed. The [collection viewer](https://travispence.github.io/taller-del-paramo/collection.html) still opens the plants, insects, landscapes and built environment.

## Acoustic Landscape Studio

[Walk toward Chica Hunanchi](https://travispence.github.io/taller-del-paramo/lab/acoustic/) or open **Explore → Acoustic Landscape Studio** in the [local editor](http://127.0.0.1:8788/lab/acoustic/). Put on headphones, choose **Listen** and **Follow trail**, and compare a field recording with a spatial mix of wind, grass, water and bird calls. Eight recordings by Travis Pence are included. You can also open your own clips. [Controls and sound model](lab/acoustic/README.md)

## Terrain Studio

[Open Terrain Studio locally](http://127.0.0.1:8788/lab/terrain/) from **Explore** in the local editor. Compare six styles on the same walk or flight, adjust hills, fit trails and waterways into the ground, and save a browser preset or JSON. In **Fly**, click any lake and drag its elevation slider. The water and surrounding terrain move together as you drag. Run `npm start` here with the current `cajas-expedition` checkout beside this folder. The local preview uses the game’s WebGL 2 renderer. [Lower Charco 1](http://127.0.0.1:8788/lab/terrain/?site=charco&compare=levels) · [Compare the shoreline at Los Zharos](http://127.0.0.1:8788/lab/terrain/?site=zharos&compare=ground) · [Controls, sources and setup](lab/terrain/README.md)

## Cajas Atmospheric Observatory

[Compare the sky over Toreadora](http://127.0.0.1:8788/lab/atmosphere/) from **Explore** in the local editor. Play five dated GOES-19 studies from the shore, the summit or a condor’s viewpoint. Inspect the satellite data beside the simulated landscape and switch to the original sky at the same instant. The studio uses the adjacent Cajas Expedition checkout. [Controls, sources and verification](lab/atmosphere/README.md)

## Work from a field observation

**[After the rain](lab/after-rain/)** follows runoff from 107 Toreadora terrain cells into a modeled stream. Change the storm and ground, listen to the current and float a leaf past the same boulder twice. [Play locally](http://127.0.0.1:8788/lab/after-rain/) · [Read the study](lab/after-rain/README.md)

**[Reed patrol](lab/reed-patrol/)** lets you scrub a dragonfly flight, change the wind, solve the launch time and bring the same trial into Cajas. [Play locally](http://127.0.0.1:8788/lab/reed-patrol/) · [Read the study](lab/reed-patrol/README.md)

**[The next flower](lab/puya-watch/)** turns the woolly Puya near Estrellascocha into a five-visit photography challenge. Predict which bloom a hummingbird will choose, catch the moment its bill reaches the flower and change one refill rate to find out when the route splits. [Play locally after starting the studio](http://127.0.0.1:8788/lab/puya-watch/) · [Read the field evidence](lab/puya-watch/sources.md)

Open the [Field Notebook](https://travispence.github.io/taller-del-paramo/lab/field-notebook/) to compare the Taitachugo inlet, an Estrellascocha Puya and a Polylepis woodland with their artwork. Switch on landmarks to see which features constrain each reconstruction. To start from your own hike, [create a local observation](https://travispence.github.io/taller-del-paramo/lab/field-notebook/local/), choose a photo and optionally add an exported reconstruction. Compare them side by side or blend the artwork over a landmark. Save the JSON with the two original files to reopen the same comparison on another device. Both images stay on your device.

- **Shore and stream.** Vary the water level in the [Taitachugo inlet reconstruction](lab/inlet/), trace contributing land area on the [40 m Toreadora elevation grid](lab/drainage/), or switch the [plant community study](lab/index.html#community) to Laguna Toreadora and see which placements meet the habitat and spacing rules.
- **Stone and plants.** Compare a bare and overgrown [seeded boulder](lab/rock-surface/), turn a [Polylepis specimen](lab/polylepis.html), or examine two [woolly Puya heads](experiments/puya/) beside the field crop.
- **Forest fungi.** Grow and export seven photo-inspired [fungal forms](lab/fungi/) for trunks, forest floor, and mossy ledges. See the [Cajas handoff](lab/fungi/README.md).
- **Wildlife contact.** Choose **Land on water** in the [Andean teal viewer](examples/wildlife/andean-teal/) to scrub through the first foot contact, expanding rings and transition to swimming.

The [research record](lab/research/manager.md) tracks accepted and rejected trials, [current capabilities](lab/research/capabilities.md) and [asset handoff to Cajas Expedition](lab/research/asset-handoff.md).

[Oso de anteojos and the flowering puya](https://travispence.github.io/taller-del-paramo/examples/wildlife/spectacled-bear-puya/) opens a standalone 22-second encounter. Drag to orbit, switch between encounter, face and side views, or scrub to watch the bear grip, break and eat the flowering puya.

The [online plant growth studio](https://travispence.github.io/taller-del-paramo/plant-studio.html) lets you regrow all 21 models and save settings in your browser. Its [algorithm overview](https://travispence.github.io/taller-del-paramo/plant-studio.html#algorithm) explains spiral growth, branching and mesh generation.

## Algorithm laboratory

Explore [interactive algorithm studies](lab/index.html) ([GitHub Pages](https://travispence.github.io/taller-del-paramo/lab/)) and the [research roadmap](lab/README.md). The [illustrated learning guide](lab/learn.html) explains graphics fundamentals and all 19 studies; it is also linked from the collection and local studio. The studies are teaching prototypes, not validated botanical models.

## Open the studio

With Node.js 22 or newer installed, run these commands in the checkout.

```sh
npm ci
npm start
```

Open the [studio](http://127.0.0.1:8788/). The first specimen is a woolly *Puya clava-herculis* photographed near Estrellascocha. Choose **Compare** to see the drawing and photograph side by side. Open **3D** to turn the plant, or change **Plant growth** in the Inspector to regrow it. **Save** writes its SVG and GLB back to the checkout.

The [Andean teal viewer](http://127.0.0.1:8788/examples/wildlife/andean-teal/) has swim, takeoff and flight previews and a downloadable animated GLB. Its model notes cover the four animation clips, scale and coordinate axes. [Model notes](examples/wildlife/andean-teal/README.md)

## Work with the collection

- **Plants.** The library holds 98 botanical illustrations and variants, including 21 plants that also grow in 3D. Each modeled plant has a portable `master.svg` and `model.glb`. [Plant files](examples/plants/)
- **Insects.** Fifteen editable clips cover antenna movements, walks and wing motion. Search for *Ututo*, *moth* or *beetle* to open a clip on its own.
- **Landscapes.** Open *Wind over Lagunas*, *Ravine after rain* or *Cajas lake shores*. Change the seed to generate another view. The URL keeps the seed so you can return to the same composition.
- **Your artwork.** Open an SVG or create a draft with **+**. Attach a reference to compare, overlay or trace it. **Export** saves the editable SVG, an optimized SVG or a PNG. Browser drafts stay in the browser profile where you made them.

The Gynoxys field-shrub models offer [tucshi hembra](https://travispence.github.io/taller-del-paramo/plant-studio.html?plant=gynoxys-miniphylla) and [tucshi](https://travispence.github.io/taller-del-paramo/plant-studio.html?plant=gynoxys-buxifolia), with compact, mature irregular and sparse exposed forms. Growth stage, foliage density, flowering, height and wind exposure are adjustable. The original genus-level model remains available. Field forms are interpretations of photographs, not confirmed identifications.

## Source and exports

The editor lives in `studio/`, the catalog and ready-to-use artwork in `examples/`, and the generators in `scripts/`. You can use the SVGs and models without starting the editor. The Cajas Expedition flora builder reads the generator modules and plant folders from this checkout. The game keeps its own runtime and copy of its selected assets. [Cajas Expedition](https://github.com/travispence/cajas-expedition)

Run `npm run check` to check syntax, catalog references and model behavior without generating assets. Use `npm test` for all model tests or `node --test lab/river-memory/memory.test.mjs` for one study. When transferring a shared model, check [the game handoff](lab/river-memory/README.md) separately.

These export commands write files.

```sh
node scripts/build-lsystem-plants.mjs puya
node tools/render-seeds.mjs shore 230
```

The plant command regenerates the Puya in place from its saved settings. The landscape command writes a standalone SVG and contact sheet to `out/`. Set `TALLER_PORT` to run the studio on another loopback port.

Photo credits, terrain sources and third-party terms are listed in [Credits](CREDITS.md).
