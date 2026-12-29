# The family at Toreadora

[Both animals turn at 25 m](19-buck-visit.mp4) · [The fawn grazes at 38 m](19-fawn-visit.mp4) · [A walk around the doe](24-fawn-visit.mp4)

![On this visit the doe crosses in front of the fawn. The young deer folds down, raises its head, gets up and follows.](20a-fawn-visit.webp)

Those are three separate 24× observations of the game residents. Their ordinary controller chooses the actions. In the [closer encounter](16-buck-visit.webp) it takes less than a second for both adults to turn their ears. In the walk film, the fawn disappears behind tussocks and doubles back. The sheet above caught a pause to rest on a different visit. The camera pans to follow the subject from a fixed vantage. No vegetation was removed to make a pose visible. [How to repeat the checks](#repeating-a-check).

## Looking at deer

The game calls these white-tailed deer. The [Ecuador Red Book, p. 47](https://bioweb.bio/faunaweb/mamiferoslibrorojo/archivos/tirira_2011-libro_rojo_2a_edicin-4_especies_en.pdf#page=47) treats the upland form separately. The study keeps the game's identifiers and recording rules. The two adult coat options come from the procedural library. Their internal season names make no prediction about local seasons.

I compared the face and chest in [the páramo field photograph](https://www.nature.org/es-us/que-hacemos/nuestra-vision/perspectivas/paramos-america-latina-nexo-seguridad-hidrica-biodiversidad/), [Coke Smith's series](https://www.cokesmithwildlife.com/white-tailed-deer-odocoileus-virginianus) and [NaturePhoto's Andean deer](https://www.naturephoto-cz.com/andean-white-tailed-deer-photo-31603.html). The most useful cues at a distance were the cooler adult guard hairs, low pale throat, dark edge around each ear and a warm, relatively short-faced youngster with broken spots. The [Ecuadorian rescue photograph](https://quepasamedia.com/noticias/medio-ambiente/angelita-una-cria-de-venado-que-simboliza-la-resiliencia-tras-los-incendios-en-ecuador/) and [a young deer beside a grey adult](https://www.youtube.com/watch?v=fC8XeUjC9f8&t=32s) helped with the relative proportions. The location of that edited clip is uncertain. These are visual references, with no photo textures or third-party clips in the build.

[Earlier portraits](00-photo.webp) · [New portraits](19-photo.webp) · [Earlier bodies](00-body.webp) · [New bodies](19-body.webp) · [Earlier muzzle](00-muzzle.webp) · [New muzzle](19-muzzle.webp)

![Doe, buck, two fawns and a cool-coated female, each at three angles](19-photo.webp)

The matched rows use seeds 7, 39, 9, 51 and 24. The game herd uses 7, 32 and 29.

- **00–05**. A bright bar over the bridge and a coarse triangular patch under the lower lip survived the earlier grading. I followed the white edge down each side of the nose, extended the chin colour across the material boundary and kept a thin dark seam between the lips. [Early fawn](05-fawn-32-mask.webp).
- **06–09**. The skull expansion ran after the long-leg and short-body adjustments, by which point its centre had drifted toward the fawn's nose. Moving the operation earlier yielded a shorter bridge and wider cheek. Eye to nose distance divided by half the eye spacing is about 3.15 on each of the two juvenile checks and 3.97 on the doe. [Second fawn study](09-fawn-32-mask.webp). One [rejected treatment](08-body.webp) projected facial colour as far back as the rump. The final markings are confined to their actual region.
- **10–15**. Individual whiskers now begin on sampled muzzle vertices, including on the differently shaped juvenile. The bare nose has minute grain and a dark opening through the reflective edge. Compare [the doe's nose from all sides](15-doe-7-snout.webp), [the buck](15-buck-29-face.webp) and [the fawn](15-fawn-32-face.webp). In the [lid test](15-doe-7-lids.webp) the renderer deliberately steps the closure fraction. The field looks use the live lids. At extreme enlargement the skin still has a polygonal lip edge and the ear rim can catch a bright line.
- **16–19**. An over-sharp [pair of toes](15-fawn-32-step.webp) turned into spikes at the working skin resolution. I compared the [split, tapered hoof](https://prints.sciencesource.com/featured/1-deer-hoof-harry-rogers.html), tried a fuller blunt toe, then kept an intermediate keratin radius and a narrower end than that trial. [Doe walking](17-doe-7-step.webp) · [Downhill fawn](17-fawn-32-step.webp). A tiny cloven separation is still difficult to read on the moving fawn.

## Kneeling, getting up and taking a step

In the [Cuenca recording](https://www.youtube.com/watch?v=RvtpziaG2Hg&t=1s), the resting deer's head sits almost level and the ears stay active. There is a cut before the grazing animal appears. In the [comparative buck sequence](https://www.youtube.com/watch?v=hp-NjCJcF1I&t=1s), shoulders lower before haunches, then the neck straightens again. The feet are obscured. The timing of individual hoof releases and the rising sequence are model choices. [Deer feeding over uneven ground](https://www.youtube.com/watch?v=fC8XeUjC9f8&t=19s) keep their muzzles low through a step.

[Earlier pluck](00-fawn-32-pluck.webp) · [Current pluck](19-fawn-32-pluck.webp) · [Buck settles](19-buck-29-rest.webp) · [Fawn rises uphill](19-fawn-32-rise.webp)

![The doe's elbow used to snap up into her chest as she got to her feet](12-doe-7-hips.webp)

![The revised sequence delays the wrist lock until the shoulder is high enough](19-doe-7-hips.webp)

The last frame of the middle row caught the problem. The walking solver locked the front cannon while the shoulder was still too low. That could flip the elbow through the ribcage. The new rise waits for actual shoulder clearance, lets the front feet unfold slightly apart and holds a lower hind hock through the fold. A resting deer turns one ear and shifts its gaze. Its head stays out as its shoulders lower.

[Doe downhill](19-doe-7-walk.webp) · [Buck uphill](19-buck-29-walk.webp) · [Fawn downhill](19-fawn-32-walk.webp)

A hoof joint sits above the skin and the sole rolls through a step. The adapter samples the bottom of each mesh at several angles, then estimates clearance from those points during the pose. A separate [probe](track.mjs) checks the full dual-quaternion skin from [the renderer's bind weights](../skin.mjs), including all the vertices below each fetlock and the lowest muzzle. The field labels show the mouth attachment, which sits higher than the lower lip.

### Isolated contact measurements

[Starting geometry and gait](00-track.jsonl) · [60 Hz](18-track.jsonl) · [30 Hz](18b-track.jsonl). Level ground and ±21% grades with a 9.1% crossfall and small ripples. At 1 m/s downhill, each 60 Hz trial sampled 151 frames. A frame counts as unsupported if no sole is within 5 mm of the surface per metre of nominal shoulder height. The last column shows the most negative lip distance during grazing across all three surfaces, in mm.

|Animal|Unsupported walk frames, earlier → current|Unsupported frames rising, total over three slopes|Lowest grazing lip, earlier → current|
|---|---:|---:|---:|
|Doe|39 → 0|25 → 0|−14.7 → 8.3|
|Fawn|83 → 3|28 → 0|−11.8 → 2.8|
|Buck|21 → 0|25 → 0|−15.7 → 8.9|
|Lab horse|0 → 0|3 → 0|−24.7 → 14.8|

The fawn's three short gaps occurred with all legs in swing, nearest sole about 3 mm up against a 2.45 mm threshold. None occurred at 30 Hz. During walking, the 95th percentile of horizontal displacement on a loaded skin point was at most 0.59 mm per 60 Hz step across the four animals. The fawn has more roll on those points than before. A folded front leg can still meet the ground a little early, about 4 mm into this surface on the buck and briefly 19 mm on the horse. That is a sampled forelimb measurement, separate from the hoof probe. The numbers apply to these meshes, seeds and smooth test surfaces. They exclude individual blades, fur ends and loose stone edges.

## The Lab horse

There are several bay horses grazing at different angles in [this Cotopaxi photograph](https://www.travellocal.com/en/articles/7-great-things-to-do-in-and-around-quito). The dark shoulder line gives way to a fairly straight descent toward the poll. The game horse's neck made a tall reversed C when it lowered its muzzle. Its tail also ended in a blunt brush.

[Previous switch](15-horse-39-tail.webp) · [Tapered switch](17-horse-39-tail.webp) · [First grazing pose on a bank](00-horse-39-graze.webp)

I sampled the existing tail skin to root an additional 120 tapered locks in the same mesh as the loose mane ends. The ends follow the terminal tail bone. The first version reached 78 mm below the ground when kneeling, so the tips now flex along the local surface. When the switch lifts, the original positions are restored and uploads stop. The [four-seed check](18-tips.txt) uses the [same skin reconstruction](tips.mjs) as the leg study. Each row gives seed, slope and minimum then maximum height of the lowest tip in mm through graze, kneel, rest, rise and walk. Minimum for this set was 3 mm. The local plane is an approximation on rough terrain.

|Study|Observation|
|---|---|
|[21 control](21-control.webp) and [21 high pivot](21-pivot.webp)|Changing neck bend alone tipped the whole face forward close to the ground.|
|[23 shortened bones](23-neck.webp)|The high arch came down but left a step in front of the withers.|
|[25 three-bone fit](25-neck.webp)|I estimated how each bone affected the upper silhouette and fitted a smoother line to posed vertices. Values that better matched the upper neck pinched the throat.|
|[28 uphill](28-horse-39-graze.webp), [28 downhill](28-horse-13-graze.webp), [29 side view](29-horse-39-graze.webp)|The coat now settles along a shallow arc between the shoulder and the back of the skull. The underlying head, jaw, legs and their attachment points keep the motion solver's poses.|

The crest adjustment runs after skinning. It is shared by the coat, silhouette fibres and loose mane ends, adds no draw call and respects the changing distance between shoulder and poll. The lower lip and the soles sit outside the adjusted zone. It remains a visual approximation of compressed skin. The correction is strongest when looking side-on, with some angularity still visible from above.

## Repeating a check

The [render harness](../highlands/field.mjs) exposes the live game objects in one isolated browser response and freezes the display loop. It approaches the existing Toreadora residents from 58 m, assigns the observer to the vantage and advances the controller at 30 Hz. The films show continuous visits without animal requests or screen overlays. Observer radius and lens aim are staged, at 1.63 m above the ground at the chosen position. The 25 m lens pans toward the buck's head. The other two pan to 0.38 m above the fawn's rig origin. Horizontal bearing is in radians around the subject, starting at profile. The last film starts 7.67 s into a separate visit. All three render at 960 × 600, save every other frame at 15 fps and are reduced to 768 × 480 for review. The view and member seeds repeat, but asynchronous loads, time steps and herd decisions can still produce different visits. These are visual checks of the controller on game terrain. They do not time live performance or simulate controller input.

Use the two sibling checkouts and the [comparison server](../../README.md), default port 8796. Set `PLAYWRIGHT_MODULE` and `NATURALIST_PORT` if needed. These commands use Node, Chrome and ffmpeg. Run the browser jobs one at a time.

```sh
out="$(mktemp -d)"
node ../highlands/field.mjs near buck "$out" .83 watch-detail-motion 0 24 on 25
node ../highlands/field.mjs first fawn "$out" .69 watch-motion 0 24 on 38
node ../highlands/field.mjs path fawn "$out" .24 watch-follow-motion 0 24 on 38
node ../highlands/field.mjs sheet fawn "$out" .24 watch-follow 0 24 on 38
node ../legacy.mjs "$out/herd" deer:7:doe,deer:39:buck,deer:9:fawn,deer:51:fawn,deer:24:winter body photo muzzle
node ../highlands/sheet.mjs "$out/study" fawn:32:step:-.21,doe:7:hips,buck:29:rest,horse:39:tail .42
node track.mjs 60 > "$out/study.jsonl"
node track.mjs 30 doe,fawn,buck,horse rise,kneel,walk,graze > "$out/30hz.jsonl"
node tips.mjs > "$out/tips.txt"
```

From Cajas, the tests in `experiments/flight/tests/naturalist-mammals-deer.test.mjs` and `naturalist-mammals-horse.test.mjs` check skull scale, skin alignment, rising elbows, switch weights, restoration and release. `node experiments/flight/validate-fauna.mjs` checks normal behaviour loops. The deer sockets, juvenile proportions and hoof sculpt are reproducible with the [vendor patch procedure](../../../../../cajas-expedition/experiments/flight/vendor-fauna.mjs). I replayed those replacements against the two original deer files and compared both outputs byte for byte. The bundled [threejs-procedural-animals revision](https://github.com/majidmanzarpour/threejs-procedural-animals/tree/c95ae49346aa8e140a924376cec6cf0073d99512) is credited to Majid Manzarpour under MIT.
