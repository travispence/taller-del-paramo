# Forest Fungi Studio

Open `/lab/fungi/` from the workshop map or run `npm ci && npm start`
and open that path on the local server. The seven presets correspond to
the seven field photos in upload order: rust trunk rosettes, pale ochre
log shelves, amber fans, tan puffballs, ashy puffballs, silver litter
rosettes, and deep golden cups. The original photos are not bundled.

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
The mesh is vertex-colored, untextured and in metres. The origin is at
the center of the mounting plane; the preview ground or bark does not
ship. The glTF node metadata contains the preset, seed, scale, count,
mesh detail and mounting convention.

Rotate local +Z onto a log or trunk normal with roll chosen so local +Y
tracks uphill. For floor and ledge assets, align local +Y to the contact
normal. Keep shelves near bark seams and fallen wood; put puffballs and
silver rosettes in small pockets among moss and litter. Use a few baked
variants and instance them rather than rebuilding meshes each frame.
The scale is an art estimate, not a surveyed measurement. Preview and
GLB export are implemented here; live placement in Cajas is not part of
this change.

Use `node --test scripts/fungi.test.mjs` for the focused mesh and GLB check.
