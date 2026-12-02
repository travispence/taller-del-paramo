import { CAMERA, FIELD_MARKS, community, flowTracks, mix, modelMarks, onPlane, project, randomFrom } from './model.mjs';
import { generateRockGeometry } from '../rock-surface/rock.mjs';

const { width, height } = CAMERA;
const tau = Math.PI * 2;
const lerpColor = (a, b, t) => a.map((component, index) => Math.round(mix(component, b[index], t)));
const rgb = color => `rgb(${color.join(' ')})`;

function path(points) {
  const shape = new Path2D();
  shape.moveTo(...points[0]);
  for (const point of points.slice(1)) shape.lineTo(...point);
  return shape;
}

function polygon(points) {
  const shape = path(points);
  shape.closePath();
  return shape;
}

function fill(context, shape, color) {
  context.fillStyle = color;
  context.fill(shape);
}

function backdrop(context, model) {
  const sky = context.createLinearGradient(0, 0, 0, 160);
  sky.addColorStop(0, '#8c9ba8');
  sky.addColorStop(.52, '#bdc9ce');
  sky.addColorStop(1, '#d0d7d4');
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);
  const clouds = randomFrom(model.seed ^ 33);
  for (let i = 0; i < 39; i++) {
    const x = 350 + clouds() * 770;
    const y = -50 + clouds() * 185;
    const radius = 20 + clouds() * 100;
    const cloud = context.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, i % 3 === 0 ? 'rgba(70,85,99,.2)' : 'rgba(237,240,234,.28)');
    cloud.addColorStop(1, 'rgba(170,180,190,0)');
    context.fillStyle = cloud;
    context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  const tones = [
    [[46, 52, 55], [88, 93, 88]],
    [[37, 50, 56], [74, 86, 86]],
    [[62, 62, 49], [115, 108, 83]],
  ];
  model.ridges.forEach((rim, index) => {
    const marks = randomFrom(model.seed ^ (0x997 * (index + 1)));
    const contour = rim.flatMap((start, segment) => {
      const end = rim[segment + 1];
      if (!end) return [project(start.x, start.z, start.height)];
      return Array.from({ length: 8 }, (_, step) => {
        const t = step / 8;
        const roughness = Math.sin(t * Math.PI) * (marks() - .5) * (index ? .63 : .9);
        return project(mix(start.x, end.x, t), start.z, mix(start.height, end.height, t) + roughness);
      });
    });
    const base = index === 2 ? 179 : 130;
    const [endX, endY] = contour.at(-1);
    if (endX < width + 30) contour.push([width + 30, endY - 6]);
    const [firstX] = contour[0];
    const [lastX] = contour.at(-1);
    const hill = polygon([...contour, [lastX, base], [firstX, base]]);
    const shade = context.createLinearGradient(0, 1, 20, base);
    shade.addColorStop(0, rgb(tones[index][0]));
    shade.addColorStop(1, rgb(tones[index][1]));
    fill(context, hill, shade);
    context.save();
    context.clip(hill);
    for (let i = 0; i < (index === 2 ? 2500 : 1500); i++) {
      const x = firstX + marks() * (lastX - firstX);
      const y = marks() * base;
      const length = 1 + marks() ** 2 * (index === 2 ? 60 : 32);
      const angle = index === 2 || x < 690 ? 0.2 + marks() * .38 : -.62 + marks() * .42;
      context.strokeStyle = marks() > .54 ? 'rgba(188,186,145,.13)' : 'rgba(20,27,25,.17)';
      context.lineWidth = .5 + marks() * 2.2;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + length, y + (angle * length));
      context.stroke();
    }
    context.restore();
  });
}

function drawWater(context, model) {
  const bankLeft = (z) => project(model.bank(0, z), z, model.stage)[0];
  const bankRight = (z) => project(model.bank(1, z), z, model.stage)[0];
  const yFar = project(0, model.maxZ, model.stage)[1];
  const water = context.createLinearGradient(0, yFar, 0, height);
  water.addColorStop(0, '#a6b9c5');
  water.addColorStop(.31, '#819599');
  water.addColorStop(.71, '#7d9195');
  water.addColorStop(1, '#435759');
  context.fillStyle = water;
  context.fillRect(0, yFar, width, height - yFar);
  const shadow = context.createRadialGradient(-74, 275, 55, -110, 301, 662);
  shadow.addColorStop(0, 'rgba(28,29,19,.92)');
  shadow.addColorStop(.48, 'rgba(28,28,19,.76)');
  shadow.addColorStop(1, 'rgba(44,51,48,0)');
  context.fillStyle = shadow;
  context.fillRect(0, yFar, width, height - yFar);
  const silver = context.createRadialGradient(658, 229, 25, 645, 163, 430);
  silver.addColorStop(0, 'rgba(210,222,229,.33)');
  silver.addColorStop(1, 'rgba(200,214,222,0)');
  context.fillStyle = silver;
  context.fillRect(0, yFar, width, height - yFar);

  const marks = randomFrom(model.seed ^ 5975);
  for (let y = yFar + 1; y < height; y += 0.51 + (y - yFar) * .019) {
    const { z } = onPlane(480, y, model.stage);
    const left = Math.max(-20, bankLeft(z));
    const right = Math.min(width + 20, bankRight(z));
    const widening = (y - yFar) / (height - yFar);
    for (let x = left - 20 + marks() * 29; x < right; x += 2 + marks() * (13 + 70 * widening)) {
      const length = 1 + marks() ** 1.8 * (10 + widening * 106);
      const darkness = marks();
      context.strokeStyle = darkness > .68 ? `rgba(218,230,234,${.13 + .49 * marks()})` : `rgba(24,39,44,${.15 + .17 * darkness})`;
      context.lineWidth = .3 + marks() * (.48 + widening);
      const wobble = (marks() - .5) * (.45 + widening * 1.15);
      context.beginPath();
      context.moveTo(x, y + wobble);
      context.bezierCurveTo(x + length * .3, y - wobble, x + length * .75, y + wobble, x + length, y);
      context.stroke();
    }
  }
}

function landGeometry(model) {
  const [left, right] = [[], []];
  const yFar = project(0, model.maxZ, model.stage)[1];
  for (let y = yFar; y <= height + 60; y += 1.7) {
    const { z } = onPlane(480, y, model.stage);
    left.push(project(model.bank(0, z), z, model.stage));
    right.push(project(model.bank(1, z), z, model.stage));
  }
  const foreground = [];
  for (let worldX = -13; worldX <= 13; worldX += .04) {
    // A bank transect is single-valued in world x, which moves under perspective.
    foreground.push(project(worldX, model.nearEdge(worldX), model.stage));
  }
  const shoreline = [
    ...left, [-100, height + 65], [-100, -28], [367, -25], [431, 4], [482, 27], [529, 48], [584, 66], [632, 88], [640, 118],
  ];
  const grassland = [
    ...right, [1200, height + 65], [1200, 96], [1087, 100], [1000, 104],
  ];
  const wet = polygon([...left, [left.at(-1)[0], height + 170], [right.at(-1)[0], height + 170], ...right.slice().reverse()]);
  return {
    left, right, foreground, wet,
    land: [
      polygon(shoreline),
      polygon(grassland),
      polygon([...foreground, [width + 100, height + 130], [-100, height + 130]]),
    ],
  };
}

function land(context, model, geometry) {
  const random = randomFrom(model.seed ^ 18411);
  const shades = [
    ['#55533e', '#736d51', '#373729'],
    ['#64604a', '#756b50', '#3d3e29'],
    ['#514c36', '#615d42', '#292c22'],
  ];
  const extents = [[0, 0, 643, 180], [535, 116, 437, 340], [0, 310, 970, 236]];
  geometry.land.forEach((shape, index) => {
    const [x0, y0, xw, yh] = extents[index];
    const shade = context.createLinearGradient(0, y0, index === 0 ? 130 : 20, y0 + yh);
    shades[index].forEach((color, stop) => shade.addColorStop(stop * .5, color));
    fill(context, shape, shade);
    context.save();
    context.clip(shape);
    for (let i = 0; i < (index === 0 ? 126 : 64); i++) {
      const x = x0 + random() * xw;
      const y = y0 + random() * yh;
      const size = 4 + random() * (index === 2 ? 46 : 36);
      const smudge = context.createRadialGradient(x, y, 1, x, y, size);
      smudge.addColorStop(0, random() > .42 ? 'rgba(174,151,98,.24)' : 'rgba(18,26,17,.23)');
      smudge.addColorStop(1, 'rgba(94,87,64,0)');
      context.fillStyle = smudge;
      context.fillRect(x - size, y - size, 2 * size, 2 * size);
    }
    if (index === 0) {
      const shelves = [
        [0, 65, 260, 84], [187, 39, 350, 99], [258, 54, 480, 115], [380, 27, 565, 93],
      ];
      for (const [left, top, right, bottom] of shelves) {
        const rim = Array.from({ length: 49 }, (_, point) => {
          const t = point / 48;
          const x = mix(left, right, t);
          const y = mix(top, bottom, t) - Math.sin(t * Math.PI) * (22 + random() * 10) + random() * 4;
          return [x, y];
        });
        const shadow = context.createLinearGradient(left, top, right, bottom + 16);
        shadow.addColorStop(0, 'rgba(34,37,30,.13)');
        shadow.addColorStop(.55, 'rgba(39,41,31,.50)');
        shadow.addColorStop(1, 'rgba(44,44,34,0)');
        fill(context, polygon([...rim, ...rim.toReversed().map(([x, y], i) => [x, y + 3 + Math.sin(i / 49 * Math.PI) * 12])]), shadow);
      }
    }
    for (let i = 0; i < 3500; i++) {
      const x = x0 + random() * xw;
      const y = y0 + random() * yh;
      const scale = index === 0 ? .84 : 1 + (y - y0) / yh * 2.75;
      const len = (.6 + random() ** 2 * 10) * scale;
      context.strokeStyle = [
        'rgba(46,43,29,.39)', 'rgba(176,157,113,.52)',
        'rgba(206,182,136,.37)', 'rgba(110,117,70,.52)',
      ][Math.floor(random() * 4)];
      context.lineWidth = .4 + random() * scale * .65;
      context.beginPath();
      context.moveTo(x, y);
      context.quadraticCurveTo(x + len * .1, y - len * .42, x + (random() - .37) * len * 2, y - len);
      context.stroke();
    }
    context.restore();
  });

  shoreShelf(context, model, geometry);
}

function shoreShelf(context, model, geometry) {
  const random = randomFrom(model.seed ^ 62440);
  const lines = [geometry.left, geometry.right, geometry.foreground];
  for (const [side, line] of lines.entries()) {
    const sections = line.filter(([x, y]) => x > -120 && x < width + 120 && y < height + 80)
      .map(([x, y], index) => {
        const world = onPlane(x, y, model.stage);
        const span = .12 + .29 * Math.sin(.16 * index + .67) ** 2 + .11 * random();
        const step = (offset) => {
          const destination = world.x + (side === 2 ? 0 : side === 1 ? offset : -offset);
          const depth = world.z - (side === 2 ? offset : 0);
          return project(destination, depth, model.bed(destination, depth));
        };
        return { shore: [x, y], fringe: step(span), wet: step(span * .28), shallows: step(-span * .66) };
      });
    if (sections.length < 2) continue;
    const band = (first, second, color) => {
      fill(context, polygon([...sections.map(section => section[first]), ...sections.toReversed().map(section => section[second])]), color);
    };
    band('shallows', 'shore', 'rgba(42,55,36,.34)');
    band('shore', 'wet', 'rgba(29,33,20,.38)');
    band('wet', 'fringe', 'rgba(138,130,84,.43)');
    for (const [index, { fringe, wet, shore }] of sections.entries()) {
      if (index % 2 || random() < .41) continue;
      const spread = side === 2 ? 1.9 : .95;
      const scale = (shore[1] - CAMERA.horizon) / 160;
      const min = .9 + random() * 2.8 * scale;
      const max = min + 3.4 * scale * random();
      context.strokeStyle = random() > .56 ? 'rgba(156,151,94,.62)' : 'rgba(50,61,39,.58)';
      context.lineWidth = .5 + .45 * random() * spread;
      context.beginPath();
      context.moveTo(...fringe);
      context.quadraticCurveTo(wet[0] + random() * min, wet[1] - min,
        shore[0] + (random() - .62) * max * spread, shore[1] - max);
      context.stroke();
    }
  }
}

let cachedRock;
function emergedRock(context, model) {
  const { x, z, halfWidth, height: peak } = model.rock;
  if (model.stage >= peak) return;
  if (cachedRock?.seed !== model.seed) {
    const mesh = generateRockGeometry({ seed: model.seed, resolution: 8, jointDepth: .73 });
    cachedRock = { seed: model.seed, mesh };
  }
  const { positions, normals, indices, bounds } = cachedRock.mesh;
  const foundation = Math.max(-.72, model.bed(x, z));
  const relief = (peak - foundation) / bounds.max[1];
  const horizontal = (halfWidth * 2) / (bounds.max[0] - bounds.min[0]);
  const center = (bounds.min[0] + bounds.max[0]) * .5;
  const vertices = [];
  for (let i = 0; i < positions.length; i += 3) {
    const vertical = foundation + positions[i + 1] * relief;
    const depth = z + positions[i + 2] * horizontal * .73;
    vertices.push({
      x: x + (positions[i] - center) * horizontal,
      y: vertical,
      z: depth,
      light: Math.max(0, -.55 * normals[i] + .74 * normals[i + 1] - .38 * normals[i + 2]),
    });
  }
  const pieces = [];
  for (let i = 0; i < indices.length; i += 3) {
    const corners = [vertices[indices[i]], vertices[indices[i + 1]], vertices[indices[i + 2]]];
    if (corners.every(point => point.y < model.stage)) continue;
    const clipped = corners.flatMap((point, index) => {
      const following = corners[(index + 1) % corners.length];
      const emerged = point.y >= model.stage;
      if (emerged === (following.y >= model.stage)) return emerged ? [point] : [];
      const t = (model.stage - point.y) / (following.y - point.y);
      const edge = { x: mix(point.x, following.x, t), y: model.stage, z: mix(point.z, following.z, t), light: point.light };
      return emerged ? [point, edge] : [edge];
    });
    const light = corners.reduce((sum, point) => sum + point.light / 3, 0);
    const distance = corners.reduce((sum, point) => sum + point.z / 3, 0);
    pieces.push({ distance, light, points: clipped.map(point => project(point.x, point.z, point.y)) });
  }
  const [sx, sy] = project(x, z, model.stage);
  const scale = horizontal * CAMERA.focal / (z + CAMERA.near);
  const shadow = context.createRadialGradient(sx, sy + 1, 0, sx, sy + 1, scale * 1.55);
  shadow.addColorStop(0, 'rgba(23,33,38,.88)');
  shadow.addColorStop(1, 'rgba(23,33,38,0)');
  context.save();
  context.translate(0, sy);
  context.scale(1, .32);
  context.translate(0, -sy);
  context.fillStyle = shadow;
  context.fillRect(sx - 2 * scale, sy - 2 * scale, 4 * scale, 4 * scale);
  context.restore();
  for (const face of pieces.sort((a, b) => b.distance - a.distance)) {
    const color = rgb(lerpColor([32, 39, 37], [112, 104, 70], face.light ** .7));
    const patch = polygon(face.points);
    fill(context, patch, color);
    context.lineWidth = .3;
    context.strokeStyle = color;
    context.stroke(patch);
  }
}

const plantPalettes = {
  reed: ['#313a25', '#535936', '#666d43', '#393f25', '#969275'],
  sedge: ['#303623', '#444927', '#77724c', '#91906b', '#555c3b'],
  tussock: ['#4a4230', '#77704e', '#af9e7d', '#888263', '#4a4d33'],
};

function foregroundPlants(context, model, roots) {
  for (const root of roots) {
    const { x, z, ground, species, token, light } = root;
    const random = randomFrom(model.seed ^ (token * 39989));
    const flooded = model.waterAt(x, z);
    const waterline = project(x, z, model.stage);
    const [baseX, baseY] = ground;
    const scale = CAMERA.focal / (z + CAMERA.near);
    const tall = (.15 + random() * (species === 'reed' ? .67 : .47)) * scale;
    const lean = (random() - .44) * (species === 'reed' ? .24 : .85) * scale;
    if (flooded && waterline[1] < baseY - tall) continue;
    const stems = species === 'tussock' ? 11 : 4;
    for (let stem = 0; stem < stems; stem++) {
      const tip = [baseX + lean + (random() - .5) * (species === 'reed' ? .3 : 1.5) * tall,
        baseY - tall * (.37 + random() * .93)];
      const color = plantPalettes[species][Math.floor(random() * 5)];
      const base = flooded ? waterline : ground;
      if (tip[1] >= base[1]) continue;
      if (flooded) {
        const dx = tip[0] - base[0];
        const mirror = base[1] + (base[1] - tip[1]) * .76;
        context.strokeStyle = light < .55 ? 'rgba(32,41,31,.4)' : 'rgba(70,75,57,.32)';
        context.lineWidth = .53 + .47 * random();
        for (let y = base[1] + 2; y < mirror; y += 3.2 + (y - base[1]) * .06) {
          const delta = (y - base[1]) / (mirror - base[1]);
          const crooked = Math.sin(70.7 * token + y / 7) * (1 + 4 * delta);
          const sx = base[0] + dx * delta + crooked;
          context.beginPath();
          context.moveTo(sx, y);
          context.lineTo(sx + dx * .048, Math.min(mirror, y + 2.3));
          context.stroke();
        }
      }
      context.strokeStyle = color;
      context.lineWidth = .45 + random() * (species === 'reed' ? .75 : 1);
      context.globalAlpha = .49 + random() * .5;
      context.beginPath();
      context.moveTo(...base);
      context.quadraticCurveTo(baseX + (tip[0] - baseX) * (species === 'reed' ? .23 : .38),
        mix(base[1], tip[1], .95), ...tip);
      context.stroke();
      if (species === 'reed' && stem === 0 && tall > 42 && random() > .67) {
        context.strokeStyle = '#493e27';
        context.lineWidth = 1.35;
        context.beginPath();
        context.moveTo(...tip);
        context.lineTo(tip[0] + .7, tip[1] - 3.5);
        context.stroke();
      }
    }
  }
  context.globalAlpha = 1;
}

function scrub(context, model) {
  const bushes = [[35, 311, 80], [78, 298, 68], [101, 307, 54], [472, 550, 36], [572, 551, 28],
    [665, 555, 40], [723, 555, 44], [940, 543, 53]];
  const random = randomFrom(model.seed ^ 0x223);
  bushes.forEach(([x, y, size], index) => {
    for (let branch = 0; branch < 27; branch++) {
      const spread = (random() - .5) * size * 2.4;
      const tipX = x + spread;
      const tipY = y - (.21 + random() * .97) * size;
      const gray = random() < .3;
      context.strokeStyle = gray ? '#767662' : '#454c37';
      context.lineWidth = .65 + random() * .7;
      context.beginPath();
      context.moveTo(x + size * (random() - .75), y);
      context.quadraticCurveTo(mix(x, tipX, .76), mix(y, tipY, .46), tipX, tipY);
      context.stroke();
      for (let twig = 0; twig < 8; twig++) {
        const skew = (random() - .5) * size * .52;
        const leafX = tipX + skew;
        const leafY = tipY + (random() - .5) * size * .42;
        context.lineWidth = .63;
        context.beginPath();
        context.moveTo(tipX, tipY + 10);
        context.lineTo(leafX, leafY);
        context.stroke();
        context.fillStyle = index > 2 && random() > .86 ? '#b19b4c'
          : ['#4e5b41', '#58664d', '#55624a', '#7a8261'][Math.floor(random() * 4)];
        if (random() < .31) continue;
        context.beginPath();
        context.ellipse(leafX, leafY, .9 + random() * size * .052,
          .9 + random() * size * .035, skew * .1, 0, tau);
        context.fill();
      }
    }
  });
}

const habitatColor = {
  'open water': 'rgba(35,133,173,.24)',
  reeds: 'rgba(73,154,88,.65)',
  'wet margin': 'rgba(218,191,94,.66)',
  tussocks: 'rgba(156,112,72,.46)',
};

function habitatLayer(context, model) {
  const colors = Object.keys(habitatColor);
  const shapes = Object.fromEntries(colors.map(color => [color, new Path2D()]));
  for (let y = project(0, model.maxZ, model.stage)[1] + 2; y < height; y += 4) {
    for (let x = 0; x < width; x += 4) {
      const point = onPlane(x + 2, y + 2, model.stage);
      const name = model.habitat(point.x, point.z);
      if (name === 'tussocks' && model.bed(point.x, point.z) - model.stage > .9) continue;
      shapes[name].rect(x, y, 4, 4);
    }
  }
  for (const color of colors) fill(context, shapes[color], habitatColor[color]);
}

function uninterrupted(track) {
  const sections = [];
  for (const sample of track) {
    const current = sections.at(-1);
    if (current && current.at(-1).index === sample.index - 1) current.push(sample);
    else sections.push([sample]);
  }
  return sections;
}

function drawFlow(context, model, geometry) {
  context.save();
  context.clip(geometry.wet);
  context.lineJoin = 'round';
  for (const section of flowTracks(model).flatMap(uninterrupted)) {
    if (section.length < 4) continue;
    const points = section.map(({ x, z }) => project(x, z, model.stage));
    const guide = path(points);
    context.strokeStyle = 'rgba(20,40,40,.8)';
    context.lineWidth = 4;
    context.stroke(guide);
    context.strokeStyle = '#e0f3ec';
    context.lineWidth = 1.4;
    context.stroke(guide);
    let drawn = null;
    for (let i = 7; i < points.length - 3; i++) {
      const tip = points[i];
      if (drawn && Math.hypot(tip[0] - drawn[0], tip[1] - drawn[1]) < 47) continue;
      const [prevX, prevY] = points[i - 2];
      const dir = Math.atan2(tip[1] - prevY, tip[0] - prevX);
      const size = Math.max(5, Math.min(10, 150 / section[i].width));
      const wings = [dir - .55, dir + .55].map(angle => [tip[0] - Math.cos(angle) * size, tip[1] - Math.sin(angle) * size]);
      const arrow = polygon([wings[0], tip, wings[1]]);
      context.strokeStyle = '#203e3c';
      context.lineWidth = 2.1;
      context.stroke(arrow);
      fill(context, arrow, '#e0f3ec');
      drawn = tip;
    }
  }
  context.restore();
}

export function renderInlet(canvas, model) {
  const context = canvas.getContext('2d');
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  backdrop(context, model);
  drawWater(context, model);
  const geometry = landGeometry(model);
  land(context, model, geometry);
  emergedRock(context, model);
  const roots = community(model);
  foregroundPlants(context, model, roots);
  scrub(context, model);
  if (model.preset.layers.includes('habitat')) habitatLayer(context, model);
  if (model.preset.layers.includes('flow')) drawFlow(context, model, geometry);
  if (model.preset.layers.includes('landmarks')) markPoints(context, modelMarks(model, roots));
}

export function markReference(canvas) {
  const context = canvas.getContext('2d');
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.clearRect(0, 0, width, height);
  markPoints(context, FIELD_MARKS.map(mark => mark.photo));
}

function markPoints(context, points) {
  context.font = '700 15px system-ui';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  points.forEach(([x, y], index) => {
    const badgeY = y < 48 ? y + 25 : y - 19;
    context.strokeStyle = '#e8ecd9';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, badgeY);
    context.stroke();
    context.beginPath();
    context.arc(x, badgeY, 11, 0, tau);
    context.fillStyle = '#223a32';
    context.fill();
    context.stroke();
    context.fillStyle = '#fff';
    context.fillText(String(index + 1), x, badgeY);
  });
}
