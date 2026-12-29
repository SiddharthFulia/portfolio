// Six chunky lab objects, one per category on the page, each about 2 units
// across. `build` returns [main, trim] geometries (two materials, one mesh);
// `spheres` is the collision shape, [x, y, z, radius].
import {
  CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry,
  Path, Quaternion, Shape, SphereGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Everything becomes position + normal, non-indexed, so parts can be merged.
const plain = (g) => {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  return out;
};
const join = (...parts) => mergeGeometries(parts.map(plain));

const extrude = (shape, depth, bevel, curveSegments = 20) => {
  const g = new ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: 5, curveSegments,
  });
  g.translate(0, 0, -(depth / 2) + bevel);
  return toCreasedNormals(plain(g), 0.7);
};

const V2 = (pts) => pts.map(([x, y]) => new Vector2(x, y));

// Motion: a fat coil spring.
function spring() {
  const turns = 2.6, pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, a = t * turns * Math.PI * 2;
    pts.push(new Vector3(Math.cos(a) * 0.56, (t - 0.5) * 1.42, Math.sin(a) * 0.56));
  }
  const curve = new CatmullRomCurve3(pts);
  // slightly fatter than the wire, so the ends read as rubber feet
  const caps = [pts[0], pts[60]].map((p) => new SphereGeometry(0.265, 24, 18).translate(p.x, p.y, p.z));
  return [join(new TubeGeometry(curve, 110, 0.215, 16)), join(...caps)];
}

// Effects: a prism with a round window through it.
function prism() {
  const s = new Shape(), R = 1.06, round = 0.34;
  const corner = [0, 1, 2].map((i) => {
    const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
    return new Vector2(Math.cos(a) * R, Math.sin(a) * R);
  });
  corner.forEach((c, i) => {
    const before = corner[(i + 2) % 3], after = corner[(i + 1) % 3];
    const a = c.clone().lerp(before, round / 1.1), b = c.clone().lerp(after, round / 1.1);
    if (i === 0) s.moveTo(a.x, a.y); else s.lineTo(a.x, a.y);
    s.quadraticCurveTo(c.x, c.y, b.x, b.y);
  });
  s.closePath();
  const hole = new Path();
  hole.absarc(0, 0, 0.3, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const lens = new SphereGeometry(0.33, 24, 16).scale(1, 1, 0.62);
  return [extrude(s, 0.78, 0.13), plain(lens)];
}

// Interactions: a horseshoe magnet with bare tips.
function magnet() {
  const half = 0.27, R = 0.55, leg = 0.62, y0 = -0.2;
  // Points by hand: arc and leg joins built with absarc repeat a point, which tears the bevel.
  const arc = (r, from, to) => Array.from({ length: 29 }, (_, i) => {
    const a = from + ((to - from) * i) / 28;
    return new Vector2(Math.cos(a) * r, y0 + Math.sin(a) * r);
  });
  const s = new Shape([
    new Vector2(-R - half, y0 + leg), ...arc(R + half, Math.PI, Math.PI * 2),
    new Vector2(R + half, y0 + leg), new Vector2(R - half, y0 + leg),
    ...arc(R - half, Math.PI * 2, Math.PI), new Vector2(-R + half, y0 + leg),
  ]);
  const tip = (x) => new RoundedBoxGeometry(half * 2 + 0.02, 0.42, 0.62, 4, 0.1).translate(x, y0 + leg + 0.15, 0);
  return [extrude(s, 0.6, 0.12), join(tip(-R), tip(R))];
}

// Simulations: a conical flask, filled part in the main colour, glassware in the trim.
function flask() {
  const lower = V2([[0, -0.86], [0.66, -0.86], [0.78, -0.82], [0.84, -0.72], [0.82, -0.6], [0.55, -0.06], [0.52, 0], [0, 0]]);
  const upper = V2([[0, 0], [0.525, 0], [0.31, 0.42], [0.27, 0.54], [0.26, 0.84], [0.3, 0.87], [0.36, 0.89], [0.38, 0.95],
    [0.36, 1.01], [0.3, 1.03], [0.2, 1.03], [0.17, 0.99], [0.16, 0.7], [0, 0.7]]);
  const lathe = (p) => toCreasedNormals(plain(new LatheGeometry(p, 40)), 0.75);
  return [lathe(lower), lathe(upper)];
}

// Algorithms: a small tree of nodes, or a molecule, depending on who you ask.
const NODES = [[0, 0, 0, 0.5], [0, 0.86, 0, 0.36], [-0.8, -0.42, 0.18, 0.38], [0.78, -0.4, 0.3, 0.34], [0.05, -0.3, -0.84, 0.36]];
function molecule() {
  const balls = NODES.map(([x, y, z, r]) => new SphereGeometry(r, 28, 20).translate(x, y, z));
  const up = new Vector3(0, 1, 0);
  const links = NODES.slice(1).map(([x, y, z]) => {
    const to = new Vector3(x, y, z), length = to.length();
    return new CylinderGeometry(0.14, 0.14, length, 16, 1, true)
      .translate(0, length / 2, 0)
      .applyQuaternion(new Quaternion().setFromUnitVectors(up, to.normalize()));
  });
  return [join(...balls), join(...links)];
}

// Games & Data: a die. Opposite faces add up to seven.
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [-1, 1], [1, -1], [1, 1]],
  5: [[-1, -1], [-1, 1], [0, 0], [1, -1], [1, 1]], 6: [[-1, -1], [-1, 0], [-1, 1], [1, -1], [1, 0], [1, 1]],
};
function die() {
  const half = 0.72, gap = 0.36;
  const faces = [[1, 2, 1], [6, 2, -1], [2, 0, 1], [5, 0, -1], [3, 1, 1], [4, 1, -1]]; // value, axis, side
  const pips = faces.flatMap(([value, axis, side]) => PIPS[value].map(([u, v]) => {
    const at = [0, 0, 0], flat = [1, 1, 1];
    at[axis] = half * side; flat[axis] = 0.22;
    at[(axis + 1) % 3] = u * gap; at[(axis + 2) % 3] = v * gap;
    return new SphereGeometry(value === 1 ? 0.2 : 0.135, 16, 8).scale(...flat).translate(...at);
  }));
  return [plain(new RoundedBoxGeometry(half * 2, half * 2, half * 2, 5, 0.24)), join(...pips)];
}

const dieCorners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * 0.44, y * 0.44, z * 0.44, 0.28])));
const ring = (n, R, y, r) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [Math.cos(a) * R, y, Math.sin(a) * R, r];
});

// Order matches CATEGORIES in Lab.jsx.
export const KINDS = [
  { id: 'motion', build: spring, spheres: [[0, 0.44, 0, 0.72], [0, 0, 0, 0.74], [0, -0.44, 0, 0.72]] },
  { id: 'effects', build: prism, spheres: [[0, 0, 0, 0.52], ...ring(3, 0.62, 0, 0.37).map(([x, , z, r]) => [z, x, 0, r])] },
  { id: 'interactions', build: magnet, spheres: [[-0.55, 0.52, 0, 0.32], [-0.55, 0.05, 0, 0.32], [-0.42, -0.5, 0, 0.32],
    [0, -0.73, 0, 0.32], [0.42, -0.5, 0, 0.32], [0.55, 0.05, 0, 0.32], [0.55, 0.52, 0, 0.32]] },
  { id: 'simulations', build: flask, spheres: [...ring(4, 0.46, -0.52, 0.36), [0, -0.3, 0, 0.5], [0, 0.18, 0, 0.42], [0, 0.72, 0, 0.36]] },
  { id: 'algorithms', build: molecule, spheres: NODES },
  { id: 'games-data', build: die, spheres: [[0, 0, 0, 0.74], ...dieCorners] },
];

// main + trim as one geometry with two material groups
export function buildGeometry(kind) {
  const g = mergeGeometries(kind.build(), true);
  g.computeBoundingSphere();
  return g;
}
