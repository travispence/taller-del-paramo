// The editor serves separate URLs for these two modules. Keep the sibling
// checkout, its original URLs and its saved elevation files read-only.
// Fail explicitly if a Cajas update changes any insertion point.
function instrument(source, edits) {
  edits((anchor, replacement) => {
    if (!source.includes(anchor) || source.indexOf(anchor) !== source.lastIndexOf(anchor)) {
      throw Error('Cajas world changed at the Terrain Studio integration point: ' + anchor);
    }
    source = source.replace(anchor, () => replacement);
  });
  return source;
}

export const previewWaterways = source => instrument(source, replace => {
  replace('mappedReaches=new Map(), surface=null, cover) {', 'mappedReaches=new Map(), surface=null, cover, fitWidth) {');
  replace('const xx=x+nx*edge, zz=z+nz*edge;', `if (fitWidth && side && !cut && !toreadora && !blend && !inCourse(station)) {
          edge = fitWidth(x,z,side,edge,span,crossSlope);
        }
        const xx=x+nx*edge, zz=z+nz*edge;`);
});

export const previewWorld = source => instrument(source, replace => {
  replace("from './field-landscape.js';", "from './taller-waterways.js';");
  replace('mappedReaches,streamSurface,sampleLandCover) : null;', 'mappedReaches,streamSurface,sampleLandCover,studioGround?.fitWidth) : null;');
  replace('trailData, hillRelief } = {})', 'trailData, hillRelief, studioGround } = {})');
  replace('const shore = fitShorelines(shoreData, meta, heights, water);',
    `studioGround?.waterLevels({meta,heights,shoreData});
  const shore = fitShorelines(shoreData, meta, heights, water);`);
  replace('const relief=new Map(field?.drainage?.bedCuts);',
    `studioGround?.basins({meta, heights, water, shore, shoreData, hills, field});
  const relief=new Map(field?.drainage?.bedCuts);`);
  // The old narrow bank raises would otherwise be added to the new basins.
  replace('const bankFills = previewTerrain ? null :', `const bankFills = previewTerrain ? null : studioGround?.lakes
    ? studioGround.divides({ meta, shore, originalGrid, cutGrid, divisions: BED_DIVISIONS,
        build: nodes => streambedSurface(meta, nodes, cutGrid, hillCell, cutPatch) })
    :`);
  replace('const sampleBase = (x, z) => sampleGrid(', 'let sampleBase = (x, z) => sampleGrid(');
  replace('togllacocha=Number.isFinite(bendLevel)',
    `if (studioGround) sampleBase = studioGround.contacts({meta, streams, trails, ground: sampleBase, water: sampleWater, ford});
  togllacocha=Number.isFinite(bendLevel)`);
  // The game's worker can only reconstruct the original bank grades.
  replace("typeof Worker !== 'undefined' && mappedReaches.size === 0", "!studioGround && typeof Worker !== 'undefined' && mappedReaches.size === 0");
});
