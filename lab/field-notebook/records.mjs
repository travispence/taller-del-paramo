import { examples } from '../../examples/catalog.js';

const catalog = new Map(examples.map(entry => [entry.id, entry]));
const fromCatalog = path => '../..' + path;

function describe(id, record) {
  const entry = catalog.get(id);
  const { reference } = entry;
  return {
    ...record,
    id,
    reference: {
      ...record.reference,
      src: fromCatalog(reference.url),
      caption: reference.name,
      credit: reference.credit
    },
    artwork: {
      ...record.artwork,
      src: fromCatalog(entry.url),
      ...(entry.scene && {
        studio: '../../?' + new URLSearchParams({
          example: id,
          item: id,
          seed: entry.seed
        }),
        seed: entry.seed
      })
    }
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
      size: [960, 540],
      alt: 'Flat-color vector trace of the inlet, with broken stripes on the water and dark foreground reed shapes.',
      caption: 'Vector trace from the same photograph',
      mode: 'trace'
    },
    recorded: 'A near reed fringe overlaps the water. A small boulder lies just left of the grassy point. Fine, mostly horizontal ripple bands cross the open water.',
    inferred: 'The near reeds and grassy point give the scene separate depth cues. Their occlusion suggests where to split foreground and water masks.',
    artistic: 'The trace groups color into flat regions. Any animated breeze, reflected drift or timing belongs to the reconstruction.',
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
      size: [320, 320],
      alt: 'Botanical model export showing an upright brown and blue-green flower spike above a radial rosette of narrow leaves.',
      caption: 'L-system plant export at 30° azimuth and 12° elevation',
      mode: 'analogue'
    },
    recorded: 'The crop is cataloged as Puya clava-herculis near Estrellascocha. Pale woolly fibers break the flower head’s outline, with blue-green flowers visible through the fibers.',
    inferred: 'The club-shaped head and intermittent flowers are useful shape and color constraints for a whole-plant model.',
    artistic: 'The generated rosette, stem length and export view complete the plant outside the photographed crop. The overlay aligns a small part of the head for closer inspection.',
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
