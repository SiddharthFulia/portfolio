// The cooler: shroud, fans, fins, heat pipes and the vapour chamber, and the
// metal around the board. Same axes and millimetres as board.js.
import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Matrix4, SphereGeometry, TubeGeometry, Vector3 } from 'three';
import { box, capsule, circle, cut, extrude, grow, halfRing, lathe, smooth } from './sdf';

export const FANS = [-97, 0, 97];
const SIZE = { w: 316, h: 124 };
const PIPES = [-32, -19.2, -6.4, 6.4, 19.2, 32];

// Three circles and a bar, melted: the outline of the whole card.
const body = smooth(16, ...FANS.map((x) => circle(x, 0, 58)), box(0, 0, 296, 90, 14));
const openings = (r) => FANS.map((x) => circle(x, 0, r));
const hex = (cx, cy, r) => (x, y) => { const a = Math.abs(x - cx), b = Math.abs(y - cy); return Math.max(a, a * 0.5 + b * 0.866) - r; };

export function shroud() {
  const plate = extrude(cut(body, ...openings(45)), SIZE, { depth: 3.2, bevel: 0.7 });
  const lip = extrude(cut(grow(body, -1), grow(body, -2.8)), SIZE, { depth: 9, bevel: 0 });
  const armour = extrude(cut(grow(body, -4.5), ...openings(52.4), box(-200, 0, 206, 200), box(200, 0, 206, 200)), SIZE, { depth: 1.9, bevel: 0.6 });
  // A bell mouth: the air is drawn in around a rounded edge.
  const mouth = lathe([[46.6, 0], [46.6, 0.9], [46.35, 1.5], [45.8, 1.8], [45.1, 1.75], [44.4, 1.3], [43.9, 0.5], [43.6, -0.8], [43.5, -5], [44.4, -5]], 120);
  return {
    graphite: [plate.face.translate(0, 0, 38)], gilt: [plate.edge.translate(0, 0, 38), armour.edge.translate(0, 0, 41.2)],
    armour: [armour.face.translate(0, 0, 41.2), lip.edge.translate(0, 0, 29)],
    tinted: FANS.map((x) => mouth.clone().translate(x, 0, 41.2)),
  };
}

/** The line of light: half rings that swap sides, so it weaves between the fans. */
export function lightLine() {
  const line = (r) => (x, y) => Math.min(...FANS.map((cx, i) => halfRing(cx, 0, 48.5, r, i % 2 ? -1 : 1)(x, y)));
  return {
    light: extrude(line(0.75), SIZE, { depth: 0.7, bevel: 0 }).face.translate(0, 0, 41.2),
    glass: extrude(line(1.45), SIZE, { depth: 1.5, bevel: 0.75 }),
  };
}

export function screws() {
  const head = extrude(cut(circle(0, 0, 3), hex(0, 0, 1.45)), { w: 6, h: 6 }, { depth: 1.6, bevel: 0.35, step: 0.25 });
  const places = [...[-48.5, 48.5].flatMap((x) => [[x, 35.5, 43.1], [x, -35.5, 43.1]]), ...[-1, 1].flatMap((s) => [[s * 135.4, 37.2, 41.2], [s * 135.4, -37.2, 41.2]])];
  const all = (g) => places.map(([x, y, z]) => g.clone().translate(x, y, z));
  return { steel: [...all(head.edge), ...all(head.face)] };
}

// ── A fan ────────────────────────────────────────────────────────────
// Every blade is a bent, twisted wing: steep at the hub, flat at the tip.
const BLADES = 11, ALONG = 12, AROUND = 18;
function blades(turn) {
  const pos = [], index = [];
  for (let b = 0; b < BLADES; b++) for (let i = 0; i <= ALONG; i++) {
    const t = i / ALONG, r = 13.5 + t * 28.6;
    const middle = (b / BLADES) * Math.PI * 2 + 0.62 * t ** 1.6, chord = 0.5 + 0.16 * Math.sin(t * Math.PI);
    const pitch = Math.tan(0.86 - 0.42 * t);
    for (let k = 0; k < AROUND; k++) {
      const a = (k / AROUND) * Math.PI * 2, s = Math.cos(a) / 2; // once around the wing
      const angle = turn * (middle + s * chord);
      const z = 4.6 - s * chord * r * pitch * 0.62 + (0.25 - s * s) * 3 + Math.sin(a) * (0.75 - 0.3 * t);
      pos.push(r * Math.cos(angle), r * Math.sin(angle), z);
    }
  }
  const at = (b, i, k) => (b * (ALONG + 1) + i) * AROUND + (k % AROUND);
  for (let b = 0; b < BLADES; b++) for (let i = 0; i < ALONG; i++) for (let k = 0; k < AROUND; k++) {
    const q = [at(b, i, k), at(b, i, k + 1), at(b, i + 1, k + 1), at(b, i + 1, k)];
    index.push(...(turn > 0 ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]]));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

/** `turn` is 1 or -1: neighbours spin against each other. */
export function fan(turn) {
  return {
    blade: [blades(turn), lathe([[42.6, 1], [42.6, 8.2], [42.2, 8.5], [41.8, 8.2], [41.8, 1], [42.6, 1]], 96), lathe([[14.2, 0], [14.2, 8.6], [12.5, 9.6]], 64)],
    hub: [lathe([[12.5, 9.6], [6.2, 10.2], [5.6, 10.1]], 64), lathe([[4.9, 9.7], [0, 9.9]], 48)],
    gilt: [lathe([[12.9, 9.35], [12.7, 9.9], [12.1, 9.95], [11.8, 9.6]], 64), lathe([[5.9, 10], [5.6, 10.35], [5.1, 10.3], [4.8, 9.6]], 48)],
  };
}

/** One fin stands across the card. The engine places the whole row. */
export const FIN = { count: 132, gap: 2.1 };
export function fin() {
  const shape = cut(box(0, 9.5, 106, 19, 1.6), ...PIPES.map((y) => circle(y, 2.4, 3.5)), circle(0, 58, 42));
  const { face, edge } = extrude(shape, { w: 108, h: 20, y: 9.5 }, { depth: 0.5, bevel: 0, step: 0.6, tolerance: 0.12, back: true });
  // Drawn flat, then stood up: x → y, y → z, z → x. Darker towards the bottom, where little light arrives.
  const stand = new Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
  return [face, edge].map((g) => {
    g.applyMatrix4(stand);
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(0.1 + 0.9 * Math.min(1, Math.max(0, p.getZ(i) / 19)) ** 1.5, i * 3, i * 3 + 3);
    g.setAttribute('color', new BufferAttribute(c, 3));
    return g.translate(0, 0, 9.5);
  });
}

export function heatPipes() {
  const bent = PIPES.flatMap((y, i) => {
    const end = 134 - Math.abs(i - 2.5) * 7, rise = 74 + (i % 2) * 7;
    const points = [[-end, y * 1.2, 21.5], [-rise - 12, y * 1.2, 21.3], [-rise + 6, y * 1.05, 14], [-46, y, 11.6], [0, y, 11.6], [46, y, 11.6], [rise - 6, y * 1.05, 14], [rise + 12, y * 1.2, 21.3], [end, y * 1.2, 21.5]];
    const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.35);
    const caps = [points[0], points.at(-1)].map((p) => new SphereGeometry(3.1, 14, 10).translate(...p).toNonIndexed());
    return [new TubeGeometry(curve, 96, 3.1, 16).toNonIndexed(), ...caps];
  });
  return { copper: bent };
}

export function vapourChamber() {
  const lugs = [[-58, 33], [58, 33], [-58, -33], [58, -33]];
  const shape = cut(smooth(13, box(0, 0, 96, 86, 9), ...lugs.map(([x, y]) => circle(x, y, 6.5))), ...lugs.map(([x, y]) => circle(x, y, 2.1)));
  const plate = extrude(shape, { w: 132, h: 90 }, { depth: 3.4, bevel: 0.6 });
  const bed = extrude(cut(box(0, 0, 90, 80, 7), ...PIPES.map((y) => capsule(-60, y, 60, y, 3.3))), { w: 90, h: 80 }, { depth: 1.2, bevel: 0.3 });
  return { copperFace: [plate.face.translate(0, 0, 4.7), bed.face.translate(0, 0, 8.1)], copper: [plate.edge.translate(0, 0, 4.7), bed.edge.translate(0, 0, 8.1)] };
}

export function backplate() {
  const slots = Array.from({ length: 9 }, (_, i) => capsule(62 + i * 7, -26, 74 + i * 7, 26, 1.6));
  const { face, edge } = extrude(cut(grow(body, -4), ...slots), SIZE, { depth: 1.6, bevel: 0.4 });
  return { graphite: [face.translate(0, 0, -4.6)], steel: [edge.translate(0, 0, -4.6)] };
}

export function bracket() {
  const ports = [-36, -14, 8, 30].map((y) => box(y, 6, y === 30 ? 15 : 17, 5.4, 1.1));
  const vents = Array.from({ length: 15 }, (_, i) => capsule(-49 + i * 7, 19, -49 + i * 7, 34, 1.7));
  const front = extrude(cut(box(0, 18, 120, 46, 2), ...ports, ...vents), { w: 120, h: 46, y: 18 }, { depth: 1.1, bevel: 0.3, back: true });
  const tab = extrude(cut(box(0, 18, 12, 46, 2), capsule(-6, 18, -1, 18, 2)), { w: 12, h: 46, y: 18 }, { depth: 1.1, bevel: 0.3, back: true });
  const stand = new Matrix4().set(0, 0, -1, -160, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1); // drawn from the side
  const fold = (g) => g.rotateX(Math.PI / 2).translate(-166, 60, 0);
  return { satin: [front.face.applyMatrix4(stand), fold(tab.face)], steel: [front.edge.applyMatrix4(stand), fold(tab.edge)] };
}
