# Forest Fungi Studio

Open `/lab/fungi/` from the workshop map or run `npm ci && npm start`
and open that path on the local server. The seven original presets correspond to
the seven field photos in upload order: rust trunk rosettes, pale ochre
log shelves, amber fans, tan puffballs, ashy puffballs, silver litter
rosettes, and deep golden cups. The three later stream-bank studies include reduced album previews.

- **Shelf forms:** layered polar fans with closed thin shells, unequal
  edges, seeded curls, concentric pigment bands and lighter growing rims.
- **Puffball forms:** deformed lathe profiles with granular shading and a
  recessed dark pore, rather than a painted dot or a hole through the body.
- **Placement:** trunk/log mounts use +Z out and +Y up. Floor and mossy-rock
  variants use +Y out. The rock mode is a game art placement on organic
  cover; it is not a claim that the photographed fungi grow on bare stone.

## Cajas Expedition handoff

Generate a few different seeds at **Game prop** detail. Export a GLB for
each variant and import into the game with its existing glTF loader.
The mesh is vertex-colored, untextured and in metres. The preview seats each body on the actual workshop Polylepis bark or moraine mesh. The origin is at
the center of the mounting plane; the preview ground or bark does not
ship. The glTF node metadata contains the preset, seed, scale, count,
mesh detail and mounting convention. The node's `extras.roots` stores each body’s first vertex and local mounting point for fitting the cluster to curved surfaces.

Rotate local +Z onto a log or trunk normal with roll chosen so local +Y
tracks uphill. For floor and ledge assets, align local +Y to the contact
normal. Keep shelves near bark seams and fallen wood; put puffballs and
silver rosettes in small pockets among moss and litter. Use a few baked
variants and instance them rather than rebuilding meshes each frame.
The scale is an art estimate, not a surveyed measurement. Cajas uses all seven baked forms across its playable terrain. Sheltered Polylepis host the four wood forms, and larger damp rocks can carry the three litter and moss forms. Individual bodies follow triangle hits on the host instance.

Use `node --test scripts/fungi.test.mjs` for the focused mesh and GLB check.

## Mossy ground and fallen wood

Open the [scarlet litter caps](./?preset=red-litter), [dimpled brown cap](./?preset=brown-ground), or [folded cream shelves](./?preset=pale-wood) to compare the selected album photograph with its generated study. The brown cap uses an overhead view to expose the depression. The red study follows the curved stems and unequal sizes. The deadwood study follows the length of a fallen limb and carries its pale folded shelves on the bark. Form and dimensions are visual estimates.

The field records come from Quillotuñi, Corazón de Jesús and Guagrahuma respectively. Cajas uses the three forms as habitat analogues. Ground colonies occupy modeled moss and litter on vegetated banks. Shelf colonies attach to the side of a modeled fallen limb on woodland banks or inside bends. Colony presence and location are illustrative. Each Cajas stream-bank shortcut opens a representative colony in walking mode.

### Cap flecks and fallen bark

[Field photographs, before and after](./references/field-comparison.webp). The matched views use the three original specimens at seed 4182, the preset mounting surfaces and the original cameras. Pigment is inlaid on the upper cap triangles in small, irregular patches. The red colony has mostly scarlet-on-red marks. The brown specimen carries paler flecks around its darker depression. Staggered bark plates, short splits and abraded fibres follow the existing fallen limb. The shelves continue to seat against the same structural triangles. Taller and Cajas share the bark generator, with fewer fine fibres at game detail. The cap pigment travels with the vertex-colored GLBs.

### Moss and leaf litter

[Field photographs and matched ground-cover renders](./references/ground-comparison.webp). The Quillotuñi reference shows dark litter and moss clumps around the scarlet caps. The Corazón de Jesús record shows paler leaves and exposed woody material around the brown cap. The Guagrahuma log carries a few caught leaves. The modeled patches use broken moss cushions, paired leaflets, curled leaf blades, spent ribs and twig fragments. The park samples the local bank height and color and exposes the underlying terrain between thinner patches. The original mushroom roots and camera presets supply the comparison.

### Around the stems

[Compare the field photos with the previous and revised renders](./references/stem-comparison.webp). Both renders use seed 4182 and the same colony and camera for each row. The scarlet study groups low moss cushions beside the stems. The brown-cap study mixes curled and partially buried leaves with exposed soil. The shelf study concentrates this detail beside the fallen wood. Fine forked roots cross the litter and taper back into it. Their paths are modeled from the appearance of the ground cover in the photographs.
