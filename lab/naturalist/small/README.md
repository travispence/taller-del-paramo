# Small wildlife · field and specimen studies

Start at [Llaviucu stream at dusk](/experiments/flight/?watch=llaviucu-valley&site=stream). Press **P** for the camera. At 6× you can locate the animal, 12× gives context and 24× resolves the eyelid, flank and toes. At normal walking distance the whole 53 mm frog subtends only a few dozen pixels. The separate frog chorus has three sound encounters under a shared illustration. None identifies this 3D model.

## How to read the plates

The [capture script](plates.mjs) reads the generators directly from the sibling game's Git revision `1978a4e` or its working tree, without switching branches. It intercepts a virtual local origin and serves only JavaScript from that checkout. The render uses a fixed, uncropped comparison camera with 16° vertical field of view for the studio plates. The specimen is the subject, not its surroundings. Row one shows angles under warm directional light with a cool sky fill. Row two changes to diffuse light for the first two views and shows a closer warm view at right. Frog, bee and spider use seed 1 above, 607 and 997 in the two diffuse poses, then 1 in detail. The original generators ignored these seeds. Dimensions, lights, poses and view matrices stay the same across revisions for each subject. Bat angles, butterfly morphs, skimmer studies and the underwater survey have their own fixtures in the script.

With Chrome and Playwright installed, run from this directory (or point `PLAYWRIGHT_PATH` at Playwright's `index.mjs`). Choose a fresh label to preserve the review record.

```sh
node plates.mjs before control
node plates.mjs live candidate frog bee spider bat butterfly dragon skimmer caller lake fishing amph
```

These are sampled views. The stored plates preserve decisions analogous to Taller's Polylepis trials. Individual intermediate source revisions are not archived. Only the control and the current checkout can be rerun.

[Encounter checks](encounters.mjs) exercise the actual field lens and interactive overlays on the naturalist server. The script uses the same local seed and stepped animation clock as the main field harness. Each label uses a fresh browser context. For instance, run `node encounters.mjs current reed,df output`. The other site keys are `bf` for the butterfly, `caller` for the chorus, `life` for the transect, `amp` for the amphipod and `trout` for the fishing challenge. Two additional sites are `bat` for the dusk hover and `meadow` for the red bumblebee.

For the motion sheets, each row runs left to right, starting at the top. The nine-frame spot checks and 18-frame visit sheets use the full frame, reduced from a 900 × 564 game viewport. `motion` requests regular animation and `steady` requests reduced motion. The latter clicks Play in the initially paused Illincocha study. These are chosen simulation steps with game controls, not elapsed rendering times or frame rate benchmarks. A read-only hook in the butterfly test browser projects the posed mesh vertices at each sample to identify clipping.

```sh
node encounters.mjs sample bat,meadow,bf output motion
node encounters.mjs sample amp,bf output steady
node encounters.mjs sample meadow,bf output visit
IRIS_TURN=22 node encounters.mjs sample bf output portrait
node iris.mjs
```


## Pristimantis w-nigrum · stream bank

The [ETAPA park guide](https://www.zoobioparqueamaru.com/conservacion/publicaciones-cientificas/Guia-de-Anfibios-Reptiles-Peces-del-Parque-Nacional-Cajas.pdf#page=92), printed pp. 90 and 92, shows a tan, spotted animal on a broad leaf in Luis A. Coloma's photograph and other morphs photographed by Morley Read. The working profile follows the first animal. A slimmer stripe and more contrasting bars vary by seed. The [PUCE account](https://biowebecuador.azurewebsites.net/faunaweb/amphibiaweb/FichaEspecie/Pristimantis%20w-nigrum) supplies the pointed plan, rounded profile, fine dorsal grain, smooth underside, tympanum proportions, lack of webbing, relative digit lengths and expanded terminal discs. Exact pose, skin tone, individual markings, throat rhythm, the small head turn, selected host and occurrence at this exact point are simulations. No photographs or pixels from these sources enter the assets.

| Pass | Test and observation | Decision |
|---|---|---|
| [00](00-frog.webp) · [field](before-stream-24x.webp) | The original snout and trunk overlap, dark pads sit on the rear shin and the eye has a separate protuberant pupil. Its hands form regular fans. | Preserve the small scale, alert response and toe counts. |
| 01 | A single swept surface from rump to pointed snout carries ridges over the eyes. The continuous back holds from above, but is blank and the face broad. | Keep the cross sections and establish identification marks. |
| 02 | Mapped the side stripe through the eye, pale jaw and disrupted transverse bars onto actual rings. Removing colour from the lower flank separates it from the arms. The highest view exposes soft, almost airbrushed transitions. | Keep broad marks for both renderers and add fine pigmentation separately. |
| 03 | A nested, forward-facing iris and horizontal pupil replace eyeball spheres. A small oval tympanum is exposed behind it. The round, bright rim still dominates the side. | Keep the gaze direction and revisit the lid. |
| 04 | Transported cross sections bend the haunch, shin and forearm, with pigment in the surface. The projecting plates vanish. Toes still look like spokes. | Keep the articulated folds. |
| 05 | Bent, tapered shafts broaden at each adhesive disc. Unequal digits now separate in plan, with the rear feet partly hidden by the lower leg from the side. | Keep the anatomy. Registration with a tilted leaf needs a field test. |
| 06 | A procedural grain and fleck map adds scales of detail missing in vertex colour. Some marks smear down the outer leg and continue across the belly. | Reject the projected limb coordinates. |
| 07 | Travel along the actual forearm and across each ring replaces planar projection. A clean ventral strip, darker iris, enlarged pupil and softer hood improve the close view. | Keep. Independent review found abrupt arm junctions and a blunt ankle. |
| 08 | Rounded the wrist, ankle and shoulder. Precomputed relative shapes lift and turn the head and pulse the throat without moving the toes. In the field the far hand sinks through the leaf. | Keep movement. Reject the initial seating. |
| 09 | Transformed the grip into the host midrib's coordinates, positioned the finger ends on the raised blade, and added a conforming patch of shade. The far hand returns but the nearest toes run out of the frame. | Keep the surface function. Shift along it. |
| 10 | A small setback improved scale in frame. A finger is clipped at the lower edge of the matched camera. | Increase setback to 10.5 mm and resample the surface there. |
| 11 | A different seeded back tested the range of pigment values. It obscured some of the identifying dark face stripe. | Protect the stripe on all morphs. |
| 12 · field | The new grip fits. Independent reviews noticed a straight-cut shoulder seam and a raised Piper vein crossing the toes. | Work on both the host and its visitor. |
| 13 | Broadened the collar into the flank and graduated the elbow sections. The seam above the arm is still straight at rest. | Let the pale skin of the cheek continue into the shoulder. |
| 14 · field | A wider, feathered shadow follows the folds beneath the hips and wrists. The arm is more continuous around the cheek. The plant now has flush secondary veins, so near and far toes read separately. | Keep the contact solution. A short crease still marks the shoulder, especially during full head turns. |
| [15](15-frog.webp) · [walk](15-stream-walk.webp) · [6×](15-stream-6x.webp) · [12×](15-stream-12x.webp) · [24×](15-stream-24x.webp) | Independent review found the upper arm clipping the ear in front view. Narrowed and shifted the proximal arm toward the flank. The eardrum now follows adjoining cheek sections. The visible oval retains a complete rim in three-quarter view. | Keep. The arm edge is still angular in the high-contrast studio detail. The haunch fold retains a dark boundary. |

The exact Piper contact height comes from its droop and cross slope. Both the skin and the shade transform into that coordinate system before sampling. A 256² procedural map supplies fine dorsal grain in WebGL. The primary face and flank markings remain in vertex colours when material maps are unavailable. The model uses 6,600 triangles and two submissions, plus 256 triangles and one submission for the attached shadow. Measure this at the animal, separately from changes to the surrounding forest.

### Frog chorus · shared listening illustration

The game's three calls remain sound identifications. A single imagined amphibian represents the act of listening and gives no clue about the random answer. The [original](before-caller-view.webp) had a regular fan of dots, a diagrammatic eye and a single straight forelimb. The [first redraw](04-caller.webp) folded the hind limb, returned the shin under it, added a far hand to the moonlit blade, and resolved the near wrist and the toes. The first near fingers looped back through one another. A [second drawing](06-caller.webp) spreads them over the blade, rounds the eye socket into the back and adds a wash of reflected green to the underside. Only the static, resize-time illustration changed. The live waveform, labels and answer handling use the existing game code.

[In the game](08-caller-view.webp) the grip sits above the waveform. All three answer choices retain their own sound buttons.

## Bombus rubicundus · pasture margin

[Padrón et al. (2025), figs. 39–44](https://pure.au.dk/ws/files/445624810/Padr_n2025_16487_Bombus.pdf#page=23) show queen photographs and worker colour diagrams. This is a worker interpretation. Rust extends over the first abdominal segment. A black band on II and III separates it from the red hind end. Brown-smoky wings, short face hairs, uneven terminal pile, dark legs and the pollen load distinguish the flower visitor. The game's regional evidence label is unchanged. The exact shrub, load and flight loop are illustrative. Wings beat more slowly than in life so their pose survives game sampling.

| Pass | Observation and decision |
|---|---|
| [00](00-bee.webp) | Smooth capsules, a generic face, wing slabs and a single bright abdomen without a worker band. Preserve contact timing and searching arcs. |
| 01 | Separate thorax and abdomen sections with swept, seeded hairs recover the red–black–red sequence. The head and legs still look rigid. |
| 02 | Added a hair-bearing crown, compound eyes, moving elbowed antennae, probing tongue, segmented legs and pollen baskets. Solid wings hide the new pattern. |
| 03 | Curved, translucent fore and hind films share the same hinge and ribs. The resting pair cuts through the longest hairs. |
| 04 | Splayed resting wings, extended rear tarsi, shortened front tarsi, added leg brushes and lowered the stance to meet the platform. The trailing edge remains low. |
| 05 · [field](05-meadow-24x.webp) | Camber and distal elevation clear the pile. Feet span a flowering head 22 mm across while the mouth enters the florets. The surrounding plant was still being developed when this frame was captured. |

The [initial feeding sequence](11-meadow-motion.webp) showed the entire chest yawing on the flower. In the [revised sequence](13-meadow-motion.webp) the bee first lifts to move between florets. Once settled, the body holds and the head probes, pauses and draws back. This is the real Baccharis landing platform at 24×, sampled every four frames on a 24 Hz clock. A separate 246-frame test follows departure and return. On the settled frames the rear feet stay within 0.12 mm of the 10 mm platform height, while the probe tip moves above and below it. That first test measured the designed crown envelope. Its 10 mm plane cut through some florets and missed others.

### Full return to Baccharis at 24×

Compare [first return](16-meadow-visit.webp) with [the revised visit](17-meadow-visit.webp). Follow the antennae and the yellow-brown tip beneath the head through the first two rows. In row three the legs begin to fold. Row four shows the bank before returning, followed by extension, landing and another probe. The game clock ran at 30 Hz from approach to the return. The 18 observations cover about nine seconds.

* The worker now rests on six separate floret rims. The probe visits two other throats. The head turns with the shaft while the thorax and feet hold. The tip rises above both openings before crossing. Measured relative to the two model mouths, insertion is 0.84 mm at full reach.
* [Chang, Crall and Combes](https://sicb.org/abstracts/touching-down-head-first-landing-strategies-of-bumblebees-in-variable-flow/) observed leg extension before landing in *Bombus impatiens*. That comparison informs the order of events. The loop, reach and timings here are illustrative for the red worker. They do not establish species-specific handling or pollination.
* The 25 tiny attachment points now come from the same formula as the plant. All 16 test bakes of Baccharis and Gynoxys, covering two seeds and four levels, retained byte-identical geometry during that extraction. A 306-step test exercises the real landing transform, six changing floret heights and two probes. The near legs can obscure the probe in profile. Distant simplified heads keep only an approximation of the surface.

Earlier studio study · [Revised return and feeding poses](26-bee.webp). The isolated specimen lacks the host. Its feet use the generic platform pose. Check the 17 field sequence for the fit to the living plant. The thorax, head, tongue, two leg groups, independent antennae, two sets of veins and two transparent wing films use 6,004 triangles and 11 submissions. Hairs are short rooted triangles. At grazing light some form sparse spines. Venation is an economical interpretation of hymenopteran cells and does not identify the species alone. The 1.18× display scale is inherited from the field renderer.

## Priscula llaviucu · under the bank

[Huber et al. (2023), figs. 5C–D, 12, 14 and pp. 19–23](https://doi.org/10.5852/ejt.2023.909.2351) include material collected at the eastern side of Llaviucu. The colour descriptions concern preserved material. The model follows the male proportions and illustrates a sheltered web. The spider's movement, the precise fibre network and the recess are inferred.

| Pass | Observation and decision |
|---|---|
| [00](00-spider.webp) | Thick, nearly radial legs, a striped marble abdomen and straight mouthparts. The old rectangular web crosses the silhouette and misses the feet. |
| 01 | A high, rounded abdomen, low ochre prosoma, paired ocular triads, tiny median eyes and folded palps recover distinctions lost in the old geometry. Legs are still heavy. |
| 02 | Lengths on leg I are 7.1, 0.9, 7.3, 10.6 and 2 mm. Scale the other links from measured tibial ratios. Transfer dark bands to the segment ends. The oblique view shows the middle pairs merging. |
| 03 | Open the middle pairs and break the grey abdomen with fine irregular pale and dark markings. Fine leg hairs only survive the closest study view. |
| [04](04-spider.webp) | The abdomen and delicate palps read well from above. The distal leg segments can be lost against bark while the spider hangs. Review contact and dark adaptation in context. |
| [05 field](05-web-24x.webp) | Lay silk between the actual transformed tarsi and the sheltered wood. Bend legs in place with weighted shapes as the animal tests silk. The recess behind is almost black. |
| 06 field | A ridged wood surface adds warm reflected colour behind the hanging pose. A modest tilt exposes lateral markings and keeps eight tarsal contacts visible. The moss clumps still look like beads. |

The 1.64× display scale is retained. The shafts and strands are also thickened for visibility. The field camera looks up at the ventral side relative to the body. Use the specimen plate to see the dorsal colour map and eye group. The model has 5,302 triangles in nine submissions. The independent bank mesh deliberately stays outside the photograph target.

The 07 field check showed rounded moss cushions. 08 tested larger tapered shoots. They mirrored across the scene and looked detached. 09 split them into smaller, asymmetric clumps. At 24× the polygonal shapes still dominated the spider. 10 replaced those clumps with sprays attached to two curved stems. The profiles looked broad and repetitive against the silk. [11](11-web-24x.webp) shortens and tapers the alternating leaves, and bends each stem separately. The smaller shapes form a darker frame around the pale leg joints. This foliage is habitat dressing without a taxonomic identification. The spider's eight transformed feet stay in contact under the game camera and the active motion does not pivot a leg away from its strand. [07 at the meadow](07-meadow-24x.webp) shows the bee on the more developed Baccharis heads.

## Anoura geoffroyi · dusk flight

The [ETAPA mammals guide](https://www.etapa.net.ec/Portals/0/Parque%20Nacional%20Cajas/Documentos/GUIA_MAMIFEROS_2012_FINAL-edited.pdf?ver=2018-11-07-074817-740#page=36), printed p. 71, shows the small ears, triangular nose leaf, grey-brown pelage and tapering face. [Functional anatomy of nectar-feeding bats](https://anatomypubs.onlinelibrary.wiley.com/doi/full/10.1002/ar.20601) informs the food-searching posture. This is a simulated hover above vegetation, not a claim that this individual was observed drinking from that shrub. No tail projects between the feet.

| Pass | Observation and decision |
|---|---|
| [00](00-bat.webp) | A rigid triangular fan has rays radiating even to the foot, and the face ends in a round plug. |
| 01 | The skull and muzzle taper to a projecting lower lip. Added short guard hairs, whiskers, a low nose leaf, two nostrils and a recessed ear with a raised tragus. The old forearm still sticks out like a peg. |
| 02 | Curved membranes follow bent finger paths. A free hooked thumb projects at the wrist. At full stroke a rigid rotation of the wing moves the ankle. |
| 03 | Lift, hand lag and narrowing follow distance from the shoulder and ankle. The upstroke now differs from the downstroke. Peak extension grazes the lower edge of the side view. |
| 04 · [field](07-bat-6x.webp) | Cooler webs, stronger finger edges, smaller excursions and short auricular hairs. The 6× field view frames the hover against vegetation. The near wing often obscures the muzzle at 12×. |
| 05 · [field](08-bat-6x.webp) | A warmer highlight runs along the muzzle and upper body at dusk. The leading edge and folded digits stand out. The dark web still needs a relatively bright background for a clear silhouette. |

[Quinche et al. (2026), movie 2](https://movie.biologists.com/video/10.1242/jeb.251404/video-2) shows the curling tongue of *A. geoffroyi* entering nectar at 500 fps. In the game this bat hovers above the flowers. A visible nectar scoop would require contact with an actual flower opening. The footage was used to check the feeding posture only.

The [first hover](11-bat-motion.webp) against dark grass often hid the muzzle. A quartering approach cleared the head but occasionally clipped the downstroke. [The revised hover](13-bat-motion.webp) samples nine consecutive frames at 60 Hz at 6×. The wing now flexes more at the hand on recovery and has a shorter vertical excursion near the flowers. The face and both tips stay in frame in these samples. A separate test checks the flight heading against the path tangent over 830 simulation steps, including the departure. Camber and full-stroke effort vary with departure from the hover.

[Updated studio study](15-bat.webp) · The 4,978 triangles form four meshes. Their camber and beat are an approximation. The positions are continuous across the skin, but rigid surface normals cannot reproduce every change in membrane tension. Dark foliage competes with the bat at sunset.

## Four butterfly challenges · hand and wildflower encounters

Amber, Lagoon blue, Vermilion and Pearl are existing game colour challenges. None is a species record. The [Florida Museum anatomy guide](https://www.floridamuseum.ufl.edu/wp-content/uploads/sites/16/2017/02/Butterfly-Educators-Guide.pdf#page=4) describes the three body sections, antennae, six jointed legs, coiled feeding tube and scales. The [Ecuadorian INABIO discussion of Andean wing bands](https://inabio.biodiversidad.gob.ec/2025/01/27/investigacion-describe-como-nuevo-el-genero-de-mariposas-andinoia/) illustrates how colour belongs to specific cells. The forms preserve their own palettes. The hand encounter retains its existing size. On a flower, the visitor fits the host.

| Pass | Observation and decision |
|---|---|
| [00](00-butterfly.webp) | Flat sector wedges carry separate elevated spots. The camera sees the back of these layers when the wing tilts. The body has only four legs and beads for eyes. |
| 01 | A segmented, tapered abdomen, rounded eyes, clubbed antennae and three pairs of flexed legs replace loose parts. The underside is easier to read. |
| 02 | Gradients now follow the wing cells. The rim marks fade from below and the eye spots are missing. |
| 03 | Added integrated eye spots with higher sample density near the rings. A close view exposed holes at the roots caused by omitting the wrong side of the first grid quad. |
| 04 | Filled every first sector and narrowed the dark veins. Enlarged pale forewing bars still merge. |
| 05 | Separated the bars and added a coiled proboscis. In the feeding pose its unrolled tip uses the flower's point and the insect's actual yaw. |
| 06 | A mipmapped tile adds fine scale texture. The angular hindwing pupil needs a field check at the closest magnification. |

The [first maximum-lens comparison](before-bf-max.webp) at 2.55× shows how far to the top of the fixed frame the butterfly travels. In [the revised encounter](08-bf-feeding.webp) and the same maximum view, the straight edges of the hindwing ocellus become obvious. The last study samples the ring more densely and feathers both edges around an offset pupil. The [next result at 2.55×](09-bf-max.webp) and [angled to show the contact](09-bf-angled.webp) keep the vein boundaries and round the ring. Here the fixed reduced-motion camera clipped the wingtips. The bright challenge colours are intentional.

The [initial approach](11-bf-motion.webp) at 2.55× left little headroom. A [higher optical centre](12-bf-motion.webp) gives tip clearance through the close visit. The maximum lens now reserves an extra 9% of the span for the wing stroke. The wide view is unchanged. In [reduced motion](12-bf-steady.webp), the fixed lens with four leftward turns covered the feeding pose but still lost part of the approach. The shorter settling arc retains the same timing and a stationary camera. All nine frames, including the approach, now keep at least 7.5% of the frame above the top wing on this seed. Both regular and reduced sequences use a 20 Hz simulation clock and selected steps from approach to sip. The framing margin covers these sampled poses, without guaranteeing every angle or flower.

The close individual uses four draws and 7,222 triangles. Distant pairs share the same veins and outline controls at lower sampling density. The pollination rules remain in the original encounter. The downstroke now brakes near the petal plane. The paired fore and hind wings still flap together.

The [original feeding frame](before-bf-feeding.webp) and new feeding frame use the same seed, Wildflowers habitat camera, and first completed nectar transfer. The foliage and plant systems were also changing. Amber's prominent dark margin and twin spots are preserved. The motion of the probe is clearest in the studio. The entire creature is only a small portion of this habitat view.

### First visit and transfer · blue iris

[The full approach](16-bf-visit.webp) showed a clipped forewing in frame two and a missing flower through the first sip. The earlier nine samples missed both. At the first promotion the inspection mesh had already filled its one available slot before the plant was assigned. The renderer used an atlas card until the next scene update. After resetting its count at construction, the true host appears from the start. All 18 samples use the detailed, 11,698-vertex plant. Distance from the first target to the nearest rendered vertex dropped from 302 mm to 0.32 mm. The wing still crossed the top edge.

| Check | Observation and decision |
|---|---|
| 21 · first landing on the actual iris | Used three open flowers in each of the two authored plants. The shorter approach cleared the frame but the visitor became too small to study. |
| [22 · side, 12×](22-bf-portrait-12x.webp) | A larger visitor with flexing feet and a bowing head. The near buds hide its jaw. One hind foot projects past the tepal. |
| 23 · opposite side, 12× | The probe is partly hidden by a central bract. The rear legs do not share support. A nominal cup slope cannot predict the gaps between tepals. |
| 24 · fitted stance, 12× | Oriented the abdomen across the outward petal. Solved all six leg positions against the actual flower geometry. The same bract still hides the probe from this angle. |
| [25 · changed bearing, 24×](25-bf-portrait-24x.webp) | The feeding tube, anthers and all three near legs separate. The angular eye reflection and a cluster of bright yellow dots under the chin stand out. |
| [25 · full visit](25-bf-visit.webp) | Tested every visible vertex on 174 consecutive 20 Hz frames at the maximum 2.55× habitat setting. No clipping in this run. The upper tip left 6.7% of the frame clear. The full body turns with the surface normal and the downstroke shortens at touchdown. |
| [25 · reduced motion](25-bf-steady.webp) | The fixed lens, turned left four times, also retained the wing tips through 107 frames at 20 Hz. Clearance above the highest tip dropped to 4.0%. |
| [26 · studio](26-butterfly.webp) | Narrower tip segments on the legs, a convex eye with a warm upper edge and a short fringe behind the head. The dark margins remain visible on all four colour forms. |

The final field portraits follow a single first sip from the other side of the iris. Turn down five times and right 22 times in the Wildflowers lens, then enter the camera with **P**. Aim just above the anthers. The capture uses reduced motion. The [3× view](26-bf-portrait-3x.webp) shows the entire silhouette. At [6×](26-bf-portrait-6x.webp) the far tip leaves the photograph as the camera closes in on the visitor. At [12×](26-bf-portrait-12x.webp) the three near feet separate against the petal. At [24×](26-bf-portrait-24x.webp) the smaller carried grains sit below the cheek. The eye has a softer curve than in pass 25, though the glint, knees and anther tips still look angular. The probe passes behind the nearest anther from this angle.

The [iris fitting script](iris.mjs) regenerates the attachment frames from the shared botanical turtle on seeds 5150 and 8943. It casts rays through the six actual tepal patches on each flower. A 0.2 mm grid near each leg finds a foothold covered by all six flowers, favouring shorter reach and less variation in height. The animal then uses one shared stance, with its angle matched to the host's yaw, surface normal and outward petal direction. The test reads both shipped close-up GLBs. At three settled poses per variant the nearest triangle to each of the 36 posed foot centres was within 0.51 mm. Some tarsi sit slightly above or inside the curved surface. The rest of the body has no general collision solver.

[Krenn's account of adult Lepidoptera feeding](https://pmc.ncbi.nlm.nih.gov/articles/PMC4040413/) informs the bent probing tube, turn and withdrawal. These palette challenges do not document a specific butterfly visiting *Orthrosanthus*. Display scale at the iris is 0.74 times the challenge size, scaled with the host. The three flower slots and transfer rules remain unchanged.

### Montane host check · Vallea and Salvia

In [the earlier Vallea view](11-vallea-24.jpg), amber wings are above the closed cap, beside a cluster of large yellow flecks. [The earlier Salvia view](11-salvia-24.jpg) shows the pale hexagon of a nectar indicator. These are 24× observations from the [montane camera study](../plants/montane.mjs). A single close butterfly now retains wing cells out to 10 m. A smaller visitor fits under the bells and beside the lateral tubes. A rounded translucent nectar mark replaces the large cue for these flower visits. The Puya study retains its own scale.

The revised Vallea and revised Salvia frames show both flowers clear of the old markers. The three pollen slots remain stable. On arrival, each is matched to an available opening from the actual branching seed, with an outward feeding axis and an offset for the extended mouthparts. The butterfly releases its probe before flying on. A numerical test evaluates the posed tip relative to the selected opening of both plant variants. This checks rig alignment. It does not establish a pollinator record or alignment of every leg with a petal.

In the actual [Vallea visit](13-vallea-24.jpg) the butterfly now faces up under a bell. [The Salvia visit](13-salvia-24.jpg) shows it facing the throat with its head partly hidden by the hood. Both views use the nearest variant 1 shrubs in Bosque de San Antonio. After opening the field camera at 12×, I waited for the visitor's first target to register a sip and photographed the same view at 24×. Both plants remained photographable while occupied.

## Red dragonfly · reed bed

The game animal has no species-level determination. The pattern and enlarged display size preserve the encounter's red target. The [British Dragonfly Society guide's glossary](https://british-dragonflies.org.uk/wp-content/uploads/2020/06/WT-london-dragonfly-guide.pdf#page=38) informs general wing anatomy only. Taller's [earlier generator](../../../examples/dragonfly/generate.py) samples both wing edges, interpolates across them and staggers cross veins so they always end at a longitudinal vein. In the 3D version this principle extends to a curved surface. Leg tips reach a stem of finite width.

| Pass | Observation and decision |
|---|---|
| [00](00-dragon.webp) · [field](before-reed-24x.webp) | The old 3D insect has a chain of beads, near-invisible wire feet, cream wing slabs and free-floating lines. The original [study](before-df-view.webp) already has convincing translucent cells. Its abdomen still reads as individual beads. |
| 01 | A continuous abdominal loft, six bent limbs, eyes spanning the crown, antennae, facial plates and paired terminal projections improve the silhouette. Closed wings still obscure the body. |
| 02 · field | Four clear films carry curved longitudinal veins, cross veins and a distal pterostigma each. Angular light reveals an abrupt thoracic stripe. Some legs end beside the reed. |
| 03 · field · [study](final-df-view.webp) | Short coupled mounting points support the wings. Narrowed the abdominal constrictions, integrated stripes, added compound-eye flecks and moved the claws inward. The 2D study now uses the same basic segmented silhouette and three pairs of legs. |
| 04 · [detail](04-skimmer.webp) | The [small red libellulids on pp. 32–33](https://british-dragonflies.org.uk/wp-content/uploads/2020/06/WT-london-dragonfly-guide.pdf#page=32) provide an external comparison for taper, vein fields and limb bends. Widened S7–8, pinched S3–5, shortened terminal S9–10, broke up the dorsal line and raised a narrow keel. The side view still feels like a featureless round thorax. |
| 05 · detail | The flight-muscle chamber now slopes up to the wing bases. Caramel seams and darker panels curve around it. A distinct prothorax, a pair of large polygonal eyes with ridged upper highlights, an articulated face and darkening cheeks replace the bulb-and-mask head. The front has a projecting lower lip. Three tarsal tips coincide. |
| 06 · detail | Measured all six hooked tarsi from a 2.56 mm reed radius. Set the pivot at the contact during rest. Short tibial spines stay with their segments when the basket opens for a strike. The tip of the reed shows a ragged crown and adjacent longitudinal strips. The macro image reveals the two wing pairs are still too similar. |
| 07 · detail | Narrowed the forewing base, widened the hindwing basally and made it shorter. Added stronger longitudinal ribs around a clear triangle, a nodal crossbar, deeper ochre near the anal corner and a compact leading-edge mark. Calmed the projecting mouthparts and shrank the dorsal eye highlight. |

The [08 final detail](08-skimmer.webp) and [whole animal](08-dragon.webp) add small facet reflections located directly on the compound-eye mesh. The previous cross veins became faint in diffuse light, so the final pass restored darker ribs. At [12×](08-reed-12x.webp), cell structure and the two wing shapes remain distinct against reflected sky. At [24×](08-reed-24x.webp), the claws, projections under the tibiae, narrow segments and chest seams are readable. The light dots on the eyes are intentionally enlarged. They stand in for many more facets than this mesh can resolve.

The 3D rig uses 6,722 triangles and 14 draws in isolation, including line work in the draw count. Near and far pairs retain the independent timing of the pursuit. The studio's two 2D tiles were reframed starting at 02 to include the feet. For those tiles compare 02 with 03. The 3D framing is fixed throughout each series. The separate detail plates include the reed to test the grip. For the whole-animal series the reed is intentionally excluded. The moving midge remains a simplified cue. Game difficulty, concealment, stem cutting and regrowth are unchanged.

### Dragonfly in the Canvas compatibility renderer

The [first software check](08-soft-reed-24x.webp) revealed opaque vanes with no ribs. The compatibility renderer traverses triangle meshes. It skips the WebGL line primitives and does not blend the uniform transparency of a wildlife mesh. The first adaptation samples the same cambered surface and changes the vein paths to tapered triangle strips. The transparent cells stay open. Half as many span intervals keep this version at 6,794 triangles in 10 objects, including the four marks at the wing tips. Thin secondary lines broke up on the pixel grid. [10](10-soft-reed-24x.webp) widens the strips for this renderer. The upper pair reads more clearly, though the closest lower wing can still show gaps at a grazing angle. Regenerating both WebGL studio plates and the butterfly after selecting this rendering path produced byte-identical images to pass 08. Each software view uses the same 24× camera and retains the photo target. The tail extends beyond the frame at this focal length.

To reproduce the current compatibility pass, run `node encounters.mjs current reed output software`. The script disables WebGL in the private browser and checks for fallback. Expected context creation warnings are filtered only in this mode.

## Llaviucu and Illincocha · the underwater studies

These encounters use two-dimensional animated line and colour plates. Most are genus-level or narrative group identifications. The ecology and provenance limits in the game's Llaviucu and Illincocha research notes still apply. The models preserve existing lengths, camera scales, biological names and targeting envelopes. Diagnostic colours are intentionally visible against green water. Individual grains, scale flecks and body markings are constructed in the drawing code. No source image became a texture.

### Fish at the transect and on the line

The ETAPA Cajas guide shows [preñadilla](https://www.zoobioparqueamaru.com/conservacion/publicaciones-cientificas/Guia-de-Anfibios-Reptiles-Peces-del-Parque-Nacional-Cajas.pdf#page=125), [rainbow](https://www.zoobioparqueamaru.com/conservacion/publicaciones-cientificas/Guia-de-Anfibios-Reptiles-Peces-del-Parque-Nacional-Cajas.pdf#page=130) and [brown trout](https://www.zoobioparqueamaru.com/conservacion/publicaciones-cientificas/Guia-de-Anfibios-Reptiles-Peces-del-Parque-Nacional-Cajas.pdf#page=133). The broad-headed bottom fish has a distinctly lower oral disc, sparse mottling and low-set paired fins. A lateral wash, many small distal spots and a spotted tail distinguish the rainbow. Red flecks with pale surrounds and the subdued caudal spotting belong to the brown. These are illustrative verifications of general form. The transect and fishing challenge have separate palettes, sizes and rendering costs.

| Pass | What changed in the render |
|---|---|
| [00 survey](00-lake.webp) · [00 challenge](00-fishing.webp) | In the survey the tail base bends discontinuously. The catfish's mouth and sense organs get lost at small scale. In the challenge, the eyes, straight jaw seams and flat flank dots compete with the shape of the body. |
| 02 survey · 03 challenge | Curved the lips, turned the preñadilla mouth underneath a rounded snout and separated the barbels. Deepened the operculum shadows. A restrained grid of overlapping half-scale highlights runs behind the trout markings. The challenge needs better resolution of a red spot versus a pale one. |
| [05 survey](05-lake.webp) · [04 challenge](04-fishing.webp) | The trout retain coloured flanks and the lower fish retains dark irregular saddles. Accentuated the dark pupil against the small iris, refined fin rays, the caudal connection and coloured spot margins. Patterns remain fixed on a moving fish. The nearest challenge detail is still more graphic than the survey. |

[Survey rainbow](final-life-rainbow-trout.webp) · [Survey preñadilla](final-life-prenadilla.webp) · [Challenge rainbow](final-trout-rainbow.webp) · [Challenge preñadilla](final-trout-prenadilla.webp) · [Challenge brown](final-trout-brown.webp)

### The benthos and plankton

The [Universidad del Azuay macroinvertebrate guide](https://biologia.uazuay.edu.ec/sites/biologia.uazuay.edu.ec/files/public/Macroinvertebrados_Libro.pdf) has the snail-like caddis case and the *Andesiops* body and gill plates on PDF pages 19 and 26. The [zooplankton identification guide](https://laurentienne.ca/assets/files/Living-With-Lakes/Reports/Zooplankton-Guide-to-Taxonomy.pdf) pp. 29, 31 and 36 provides structural comparisons for the two cladocerans and a calanoid. [Fox's Daphnia anatomy exercise](https://lanwebs.lander.edu/faculty/rsfox/invertebrates/daphnia.html) and [Garibian and Kotov's figure 2](https://kmkjournals.com/upload/PDF/IZ/IZ%20Vol%2018/invert18_3_240_246_Garibian_Kotov.pdf#page=4) inform limb counts and profiles. These last examples are anatomical analogues and provide no local species determinations.

| Subject in play | Render decision and remaining limit |
|---|---|
| [Helicopsyche](final-life-helicopsyche.webp) | 03 broke the case into angular mixed grains with dark lower faces. The exposed head has a separate eye and feeding appendages. The spiral still reads best from one side. |
| [Andesiops](final-life-andesiops.webp) | 03 accentuated thin gills and their internal branches, darkened the cuticle margins and added tooth detail at the tarsal claws. The claws' individual teeth are microscopic at ordinary play size. |
| [Potamogeton paramoanus](final-life-potamogeton.webp) | The existing leaves, flexing axis and alternating attachments survive the field view. Retained the generator and included it when redrawing the six-panel guide. |
| [Daphnia](final-life-daphnia.webp) | 04 articulated the postabdomen and sensory details. [05](05-lake.webp) separated the five visible trunk limb pairs and their combs. The bright shell edge and egg chamber are diagrammatic. |
| [Bosmina](final-life-bosmina.webp) | 04 strengthened the rostral outline and short posterior point. [05](05-lake.webp) gave the smaller body six reduced pairs. The near-side row represents the paired limbs in profile. |
| [Boeckella](final-life-boeckella.webp) | 04 divided the extended antennules into 24 articles with fine projecting setae. At habitat scale this reads as a feathery curve. Counts are representative of a calanoid and do not establish a local species. |

[Guide atlas](02-atlas.webp) is the six transparent 640 px cells for the game guide, regenerated from the live painters with `node plates.mjs live candidate atlas`. It rejects strokes crossing a three-pixel cell gutter. The supplied guide crop order and selectors remain unchanged.

### Hyalella · Illincocha

The existing study's [comparative taxonomic source](https://doi.org/10.3897/zookeys.686.12223) informed the small eye, smooth dorsal segments, shorter upper antennae and dark appearance. The turn cannot establish the exact species.

| Pass | Observation and decision |
|---|---|
| [00](00-amph.webp) | The profile already had a strong arched silhouette. Two translucent, opposite-facing animals overlapped at the turn. |
| 01 | A single series of projected plates and curved appendages rotates through the whole arc. The three-quarter view exposes abrupt, blocky joints. |
| 02 | Rounded adjacent segment margins and placed two eyes on a turning head. Foreshortening of the frontal cheeks and both antennae still reads unevenly. |
| 03 | Revised frontal proportions and the transition to lateral antennae. The smoothly turning body remains a stylised projection. Side view retains the existing flex and movement of individual legs. |

[Rest](final-amp-rest.webp) · [Swimming](final-amp-swimming.webp)

The [initial turn](11-amp-steady.webp) showed the feet sliding with the carapace. In [the revised pivot](12-amp-steady.webp) the far and near legs trade support as the body turns on the leaf. Five of the ten projected walking legs hold their footholds while the others lift and advance. Open water allows a larger stroke. The study starts paused under reduced motion. This 20 Hz check starts with Play, samples the approach at longer intervals, then narrows to two or three frames around the head-on view. The [updated studio fixture](15-amph.webp) makes the small changes in the legs easier to see.

The field studies used seed 82943, captured the actual activity canvases with sound disabled, and advanced the controls in the browser. The Llaviucu transect was checked across all eight entries using the next clue. The Illincocha specimen was checked stationary and in motion. The separate fishing challenge was played through the illustrated catches and the bottom sighting. The laboratory fixtures isolate the drawings at a larger scale for diagnosis.

## Geometry and integration checks

The [geometry count](metrics.mjs) uses Node's module hooks to load the original sources from Git in a separate process. Run `node metrics.mjs before`, then `node metrics.mjs live` on a current Node with `module.registerHooks`. Both sets below are visible mesh triangles and mesh or line objects for one animal. They exclude environment and perch meshes. WebGL can submit additional passes, so the object count is a measure of batching, separate from frame timings.

| Model | 1978a4e triangles / objects | Revised triangles / objects |
|---|---:|---:|
| Zurucucho frog | 2,958 / 3 | 6,600 / 2 |
| Red bumblebee | 2,140 / 4 | 6,004 / 11 |
| Priscula | 2,210 / 9 | 5,302 / 9 |
| Tailless bat | 1,281 / 4 | 4,978 / 4 |
| Butterfly at the flower | 1,556 / 15 | 7,222 / 4 |
| Butterfly at distance | 92 / 2 | 230 / 2 |
| Red dragonfly | 1,664 / 14 | 6,722 / 14 |

Attaching the frog to its Piper leaf adds one 256-triangle contact patch. Extra wing surfaces, antennae and leg pairs account for the bee's higher draw count. The wing geometry on folded butterflies is shared within the group. Each close study uses the same resolution of face and extremities at every zoom. The butterfly swaps levels with its existing visitor logic, without changing the wing outline controls. The frog's generated skin map and butterfly's scale map are supplements to vertex pigment. Fine grain can disappear on the compatibility renderer.

Examples of actual site costs at the matched camera with seed 82943 are below. These snapshots include simultaneous plant, landscape and lighting changes. They measure work submitted at the time of the plate. They do not establish isolated animal cost, frame rate or hardware coverage.

| Site / capture | Original triangles / draws | Study triangles / draws |
|---|---:|---:|
| Stream 24× · 15 | 443,408 / 33 | 461,949 / 34 |
| Meadow 24× · 07 | 301,367 / 33 | 322,053 / 40 |
| Recess 24× · 11 | 415,631 / 39 | 415,192 / 39 |
| Dusk flight 6× · 08 | 420,163 / 39 | 440,997 / 39 |
| Wildflowers after first transfer · 02 | 410,298 / 66 | 415,318 / 55 |
| Wildflowers maximum 2.55× · 09 | 401,679 / 66 | 487,845 / 57 |
| Reed bed 24× · 08 | 375,800 / 59 | 394,428 / 55 |

Tests in the game's `experiments/flight/tests/naturalist-small.test.mjs` check repeatable frog pigment, stable toe support through the head turn, release of generated textures, wing veins, independent fore and hind strokes, the hovering bat's moving wrists and planted hinges, planted spider tarsi, the skimmer's six contacts and departure after a cut, feeding probe motion, and the single opaque amphipod turn. Further cases check rear tarsus and bee tongue heights, bat heading on departure, a second bloom visit with pollen transfer at both montane hosts in both variants, and stationary amphipod footholds through the pivot.
