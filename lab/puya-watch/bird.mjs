import * as THREE from '../../vendor/three/three.module.js';

// A hand-shaped workshop bird. In this local frame the bill tip is the
// origin. +X runs toward the tail, Y is up. All dimensions below are mm.
const vec = (x, y, z) => new THREE.Vector3(x, y, z);
const color = c => new THREE.Color(c);
const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide });
function tint(g, fn) {
  const p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) c.push(...fn(p.getX(i), p.getY(i), p.getZ(i)).toArray());
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

function oval(origin, size, paint, tilt = 0, detail = 24) {
  const g = new THREE.SphereGeometry(1, detail, detail / 2);
  tint(g, typeof paint === 'function' ? paint : () => color(paint));
  return g.scale(...size).rotateZ(tilt).translate(...origin);
}

function feather(start, end, width, axis, outer, inner) {
  const points = [], triangles = [], colors = [];
  const ink = color(outer), sheen = color(inner);
  const shaft = end.clone().sub(start);
  const cross = shaft.clone().cross(axis).normalize();
  const face = cross.clone().cross(shaft).normalize();
  for (let i = 0; i <= 9; i++) {
    const t = i / 9, w = width * (.02 + Math.sin(Math.PI * t ** 1.3) ** .62);
    for (let j = 0; j <= 2; j++) {
      const p = start.clone().lerp(end, t).addScaledVector(cross, (j - .95) * w)
        .addScaledVector(face, (j === 1 ? w * .25 : 0) + 1.5 * Math.sin(t * Math.PI));
      points.push(...p.toArray());
      colors.push(...ink.clone().lerp(sheen, (j === 1 ? .92 : .22) * (1 - t * .44)).toArray());
      const k = i * 3 + j;
      if (i && j) triangles.push(k - 4, k - 1, k, k - 4, k, k - 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}

function section(parent, parts, x, y, z) {
  const g = new THREE.BufferGeometry();
  for (const key of ['position', 'color', 'normal']) {
    const data = [];
    for (const part of parts) {
      const attribute = part.attributes[key];
      for (const i of part.index.array) data.push(attribute.getX(i), attribute.getY(i), attribute.getZ(i));
    }
    g.setAttribute(key, new THREE.Float32BufferAttribute(data, 3));
  }
  const mesh = new THREE.Mesh(g, skin);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createVisitor() {
  const root = new THREE.Group();
  root.scale.setScalar(.001);
  const bill = new THREE.ConeGeometry(1.75, 28, 10).rotateZ(Math.PI / 2).translate(14, 0, 0);
  const face = [
    tint(bill, (_, y) => color(y > 0 ? '#26272c' : '#4b3734')),
    oval([33, 1, 0], [13.4, 12.5, 11.5], (x, y) => {
      if (y < -.29) return color('#13283e').lerp(color('#1ba9aa'), -y);
      return color('#0d2325').lerp(color('#338567'), Math.max(0, y + .1));
    }),
    oval([35, 8, 0], [10, 5.7, 9.6], (_, y) => color('#176452').lerp(color('#7bb857'), Math.max(0, y)))
  ];
  for (const s of [-1, 1]) {
    face.push(oval([36, 1, 10.1 * s], [6.8, 1.4, .8], '#fbf0c7', -.27, 12),
      oval([30, 3, 10.3 * s], [3.35, 3.35, 1.4], '#dbba80', 0, 16),
      oval([30, 3, 11 * s], [2.95, 2.95, 1.25], '#060914', 0, 16),
      oval([29.1, 4.15, 12 * s], [.86,.86,.56], '#ffffff', 0, 8));
  }
  section(root, face, 0, 0, 0);
  const trunk = [
    oval([14, 0, 0], [32, 14.8, 13.6], (x, y) => {
      const base = color('#163734').lerp(color('#508747'), Math.max(0, y));
      return base.lerp(color('#e5d1af'), Math.min(1, Math.max(0, -y * 2 - .2)));
    }),
    oval([28, 1, 0], [24, 9.5, 9], '#285646'),
    oval([4,-6,0], [16, 10.5, 12], (x,y) =>
      color('#15323b').lerp(color(x > .45 ? '#39285d' : '#21b9b1'), Math.max(0, -y + .25))),
  ];
  for (const s of [-1, 1]) {
    // Overlapping scapulars follow the curvature of the back.
    for (let row = 0; row < 5; row++) {
      const a = (row - 1) * .32;
      for (let j = 0; j < 5; j++) {
        const x = 9 + j * 5.9 + (row % 2) * 2.3;
        const r = Math.sqrt(1 - ((x - 14) / 32) ** 2);
        trunk.push(oval([x, 14.5 * Math.sin(a) * r, s * 13.5 * Math.cos(a) * r],
          [5.5, 2.5, 1.25], (u, v) => color('#0f342e').lerp(color(row > 1 ? '#73974c' : '#389276'),
            Math.max(0, .46 + .25 * u + .28 * v - .09 * (j % 2))), -.19, 8));
      }
    }
    for (let j = 0; j < 4; j++) {
      trunk.push(oval([1 + j * 2.9, -12.5 + j, s * (8.6 + .69 * j)], [3.5, 2.1, 1.2],
        j % 2 ? '#128e96' : '#4fc7c1', .27, 8));
    }
    trunk.push(oval([28, -12, 4 * s], [5.3, 1.35, 1.5], '#352833', .1, 12));
    for (let k = 0; k < 5; k++) {
      trunk.push(feather(vec(30, 0, 0), vec(82 - 6 * Math.sin(k * .85), -6 + k * 1.8, s * (2 + 2.7 * k)), 3.5,
        vec(0, 1, 0), '#261c39', k === 4 ? '#b7724a' : '#914680'));
    }
  }
  const body = section(root, trunk, 36, -2, 0);
  const wings = [-1, 1].map(s => {
    const parts = [];
    for (let i = 0; i < 11; i++) {
      const u = i / 10;
      const tip = vec(33 + 16 * Math.sin(Math.PI * u) - 7 * u, 5 - u * 9, s * (67 - 54 * u ** 1.25));
      parts.push(feather(vec(13 * u, 0, 0), tip, 4 + 2 * u, vec(0, 1, 0),
        i === 0 ? '#192939' : '#212334', '#949492'));
    }
    for (let i = 0; i < 7; i++) {
      parts.push(feather(vec(0, 1, 0), vec(18 + i * 1.15, 6, s * (40 - 5 * i)), 3.5, vec(0, 1, 0),
        '#15433c', '#66ab64'));
    }
    return section(body, parts, 14, 7, 8 * s);
  });
  return { root, pose({ bill, pitch, direction, t }) {
    root.position.fromArray(bill);
    root.rotation.set(0, direction - Math.PI / 2, pitch, 'YXZ');
    body.rotation.z = -.75 - pitch * .83 + .055 * Math.cos(8 * t);
    const phase = 2 * Math.PI * (t * 2.8 + .19);
    wings.forEach((wing, index) => {
      const side = index ? 1 : -1;
      wing.rotation.set(-side * (.47 + .78 * Math.sin(phase)), side * (.32 * Math.cos(phase) + .12),
        .69 + .36 * Math.sin(phase - .35), 'ZXY');
    });
  } };
}
