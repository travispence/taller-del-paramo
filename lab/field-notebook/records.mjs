import { examples } from '../../examples/catalog.js';

const catalog = new Map(examples.map(entry => [entry.id, entry]));
const fromCatalog = path => '../..' + path;

function describe(id, { artwork, landmarks, previews = [], ...record }) {
  const entry = catalog.get(id);
  const { reference } = entry;
  const original = {
    ...artwork,
    landmarks,
    src: fromCatalog(entry.url),
    ...(entry.scene && {
      live: '../../?' + new URLSearchParams({ example: id, item: id, seed: entry.seed }),
      liveLabel: 'Open trace motion · seed ' + entry.seed
    })
  };
  return {
    ...record,
    id,
    reference: {
      ...record.reference,
      src: fromCatalog(reference.url),
      caption: reference.name,
      credit: reference.credit
    },
    artworks: [...previews, original],
    legacyArtwork: original.id
  };
}

export const records = [
  describe('taitachugo-inlet', {
    title: 'Taitachugo inlet',
    setting: 'Laguna Taitachugo–Mamamag',
    reference: {
      size: [960, 540],
      alt: 'A lake narrows between grassy banks. A small boulder breaks the water past the right bank, and near reeds cross the foreground.'
    },
    artwork: {
      id: 'vector-trace',
      label: 'Vector trace',
      size: [960, 540],
      alt: 'Flat-color vector trace of the inlet, with broken stripes on the water and dark foreground reed shapes.',
      caption: 'Vector trace from the same photograph',
      mode: 'trace'
    },
    previews: [{
      id: 'fitted-v1-483',
      label: 'Fitted inlet · 483',
      size: [960, 540],
      src: '../inlet/notebook-fitted-v1-483.webp',
      alt: 'Procedurally rendered inlet with a far water opening, grassy banks, exposed rock, reed fringe and layered ridges.',
      caption: 'Fitted reconstruction v1 · seed 483',
      mode: 'registered',
      overlay: 'Authored camera registration · v1, seed 483, neutral study level',
      live: '../inlet/',
      liveLabel: 'Open inlet reconstruction',
      landmarks: [
        { label: 'Left bank point', photo: [500 / 960, 147 / 540], artwork: [499.4 / 960, 146 / 540] },
        { label: 'Exposed rock', photo: [673 / 960, 163 / 540], artwork: [673 / 960, 163 / 540] },
        { label: 'Reed fringe', photo: [586 / 960, 380 / 540], artwork: [584.7 / 960, 385 / 540] }
      ]
    }],
    recorded: 'A near reed fringe overlaps the water. A small boulder lies just left of the grassy point. Fine, mostly horizontal ripple bands cross the open water.',
    inferred: 'The near reeds and grassy point give the scene separate depth cues. Their occlusion suggests where to split foreground and water masks.',
    artistic: 'The fitted study rebuilds the banks, water, rock and reeds from sparse image landmarks using an authored camera. The alternate trace groups the photograph into flat colors.',
    unknown: 'Capture date, camera pose, depth, wind and water speed.',
    landmarks: [
      { label: 'Notch at the far opening', photo: [.713, .180], artwork: [.713, .180] },
      { label: 'Boulder beside the right bank', photo: [.700, .299], artwork: [.700, .299] },
      { label: 'Near reed fringe', photo: [.518, .686], artwork: [.518, .686] }
    ],
    pathways: [
      { label: 'Open inlet reconstruction', href: '../inlet/' },
      { label: 'Trace workflow', href: 'https://github.com/travispence/taller-del-paramo/blob/main/scripts/build-photo-bases.mjs' }
    ]
  }),
  describe('puya-clava-herculis', {
    title: 'Woolly Puya',
    setting: 'Near Estrellascocha',
    reference: {
      size: [384, 480],
      alt: 'Close crop of a Puya flower head with pale woolly fibers and blue-green flowers, with a lake behind it.'
    },
    artwork: {
      id: 'whole-plant',
      label: 'Whole-plant model',
      size: [320, 320],
      alt: 'Botanical model export showing an upright brown and blue-green flower spike above a radial rosette of narrow leaves.',
      caption: 'L-system plant export at 30° azimuth and 12° elevation',
      mode: 'analogue',
      live: '../../plant-studio.html?plant=puya-clava-herculis',
      liveLabel: 'Open plant growth controls'
    },
    previews: [{
      id: 'estrellascocha-wool-v1-2611',
      label: 'Woolly head · 2611',
      size: [560, 607],
      src: '../../experiments/puya/notebook-estrellascocha-wool-v1-2611.webp',
      alt: 'A close orthographic crop of the generated flower head, with pale fibers curling over bracts and scattered turquoise flowers.',
      caption: 'Estrellascocha wool v1 · seed 2611 · orthographic head',
      mode: 'authored-crop',
      crop: [36, 142, 312, 338],
      overlay: 'Authored head crop · seed 2611, 30° azimuth, 8° elevation',
      live: '../../experiments/puya/?view=reference',
      liveLabel: 'Open the Puya candidate study',
      landmarks: [
        { label: 'Crown of the flower head', photo: [178 / 384, 153 / 480], artwork: [219 / 560, 43 / 607] },
        { label: 'Outer shoulder of the head', photo: [303 / 384, 277 / 480], artwork: [431 / 560, 277 / 607] },
        { label: 'Lower bract and wool belt', photo: [193 / 384, 400 / 480], artwork: [270 / 560, 497 / 607] }
      ]
    }],
    recorded: 'The crop is cataloged as Puya clava-herculis near Estrellascocha. Pale woolly fibers break the flower head’s outline, with blue-green flowers visible through the fibers.',
    inferred: 'The club-shaped head and intermittent flowers are useful shape and color constraints for a whole-plant model.',
    artistic: 'The head candidate varies fiber cover and flower placement in an authored orthographic view. The whole-plant model adds a rosette and stem extending beyond the field crop.',
    unknown: 'Capture date, camera pose, physical dimensions and the base of this individual outside the crop.',
    landmarks: [
      { label: 'Top of the flower head', photo: [.455, .324], artwork: [.501, .258] },
      { label: 'Lower shoulder of the head', photo: [.515, .827], artwork: [.504, .452] }
    ],
    pathways: [
      { label: 'Compare the woolly head candidate', href: '../../experiments/puya/' },
      { label: 'Open plant growth controls', href: '../../plant-studio.html?plant=puya-clava-herculis' }
    ]
  }),
  describe('woodland-tunnel', {
    title: 'Polylepis woodland tunnel',
    shortTitle: 'Woodland tunnel',
    setting: 'Ecuadorian páramo collection',
    reference: {
      size: [960, 540],
      alt: 'A hiker walks between crooked red-gray trunks beneath a near-horizontal limb, with moss-covered rocks and a large boulder beside the path.'
    },
    artwork: {
      id: 'vector-trace',
      label: 'Vector trace',
      size: [960, 540],
      alt: 'Vector trace of the woodland path, its crossing limbs, hiker and mossy foreground shapes.',
      caption: 'Vector trace from the same photograph',
      mode: 'trace'
    },
    recorded: 'A near-horizontal limb meets a broad diagonal trunk above the trail. The hiker and boulder sit behind foreground wood. Rose-gray bark plates and small cool patches interrupt the warmer trunks.',
    inferred: 'The openings beneath the limbs and overlap between wood, path and rocks give depth and qualitative scale cues. The wider frame and the catalog’s crossing-limbs crop share the same hiker and landmarks.',
    artistic: 'Broad traced regions simplify bark, moss and light. Independent tree generation can use these traits as comparison criteria and fill out the crowns beyond the frame.',
    unknown: 'Capture date, coordinates, camera pose, species, complete tree crowns and ages.',
    landmarks: [
      { label: 'Limb against the diagonal trunk', photo: [.434, .273], artwork: [.434, .273] },
      { label: 'Hiker on the path', photo: [.535, .455], artwork: [.535, .455] },
      { label: 'Upper edge of the foreground boulder', photo: [.771, .842], artwork: [.771, .842] }
    ],
    pathways: [
      { label: 'Open Polylepis workshop', href: '../polylepis.html?ref=woodland' },
      { label: 'Field crop provenance and limits', href: 'https://github.com/travispence/taller-del-paramo/blob/main/experiments/polylepis/references/README.md' },
      { label: 'Crossing-limbs crop', href: '../../examples/plants/polylepis-zigzag-55/reference.webp' }
    ]
  })
];
