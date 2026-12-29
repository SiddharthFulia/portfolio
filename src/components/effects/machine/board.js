// The circuit board and everything soldered to it. Millimetres, seen from
// above: x along the card, y towards its upper edge, z is height over the board.
import { BoxGeometry, BufferGeometry, CircleGeometry, Float32BufferAttribute } from 'three';
import { box, capsule, circle, cut, extrude, lathe, union } from './sdf';

const TOP = 1.6;     // thickness of the board
const CHIP = 46;     // the package of the chip, a square

const COLUMN = [-36, -18, 0, 18, 36], ROW = [-17, 0, 17];
const MEMORY = [...COLUMN.flatMap((y) => [[-49, y, 0], [49, y, 0]]), ...ROW.map((x) => [x, 40, 1])];

const rows = (xs, ys) => xs.flatMap((x) => ys.map((y) => [x, y]));
const steps = (n, from, by) => Array.from({ length: n }, (_, i) => from + i * by);

/** Copies of one geometry at many places, turned a quarter where the third number is 1. */
const at = (geometry, places, z = TOP) => places.map(([x, y, turn]) => {
  const g = geometry.clone();
  if (turn) g.rotateZ(Math.PI / 2);
  return g.translate(x, y, z);
});

// ── Copper lines ─────────────────────────────────────────────────────
// Routes run from outside to the chip: straight, a 45° bend, straight. All lines
// of a side bend at the same place and keep their order, so none cross. Each
// point knows how far it still has to go, so light can travel along it.
function routes() {
  const out = [], end = CHIP / 2 - 2; // they finish under the package
  const lines = (n, fn) => Array.from({ length: n }, (_, k) => fn(k));
  COLUMN.forEach((y, m) => lines(5, (j) => {
    const k = m * 5 + j, own = y + (j - 2) * 1.6, to = (k - 12) * 1.68, wide = (k - 12) * 3.55;
    const inner = Math.abs(own - to), outer = Math.abs(wide - own);
    // left: from the power stage, under the memory, to the chip
    out.push([[-129 + (k % 3) * 2.5, wide], [-66 - outer, wide], [-66, own], [-42, own], [-42 + inner, to], [-end, to]]);
    // right: down from the plug, the lowest line outermost
    const x = 119 - k * 0.92;
    out.push([[x, 45], [x, wide + 3], [x - 3, wide], [66 + outer, wide], [66, own], [42, own], [42 - inner, to], [end, to]]);
  }));
  lines(24, (k) => { // from the edge connector
    const x = -42 + k * 2.9, to = (k - 11.5) * 1.74;
    out.push([[x, -53], [x, -47], [to, -47 + Math.abs(x - to)], [to, -end]]);
  });
  ROW.forEach((x) => lines(7, (j) => out.push([[x + (j - 3) * 1.7, 50], [x + (j - 3) * 1.7, end]])));
  return out.map((line) => line.filter(([x, y], i) => !i || Math.hypot(x - line[i - 1][0], y - line[i - 1][1]) > 0.01));
}

function copper(lines, width) {
  const pos = [], run = [];
  lines.forEach((line, n) => {
    const dirs = line.slice(1).map(([x, y], i) => { const dx = x - line[i][0], dy = y - line[i][1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; });
    const side = line.map((_, i) => { // mitred joints
      const a = dirs[i - 1] || dirs[i], b = dirs[i] || dirs[i - 1], nx = -(a[1] + b[1]), ny = a[0] + b[0], k = width / (1 + a[0] * b[0] + a[1] * b[1]);
      return [nx * k, ny * k];
    });
    const left = line.map((_, i) => dirs.slice(i).reduce((s, d) => s + d[2], 0));
    const phase = (n * 0.618) % 1;
    for (let i = 0; i < dirs.length; i++) {
      const put = (k, s) => { pos.push(line[k][0] + side[k][0] * s, line[k][1] + side[k][1] * s, 0); run.push(left[k], phase); };
      put(i, -1); put(i + 1, -1); put(i + 1, 1); put(i, -1); put(i + 1, 1); put(i, 1);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.setAttribute('aRun', new Float32BufferAttribute(run, 2));
  return g;
}

export function circuitBoard() {
  const outline = cut(
    union(box(-2, 0, 272, 104, 3), box(-16, -55, 88, 10, 0.8)),
    box(12, -59, 2, 12, 0.6), box(130, -50, 16, 12, 2), box(-138, 50, 12, 14, 2),
    ...[[-126, -44], [126, 34], [-62, 44], [62, -44]].map(([x, y]) => circle(x, y, 1.7)),
  );
  const { face, edge } = extrude(outline, { w: 290, h: 130 }, { depth: TOP, bevel: 0.15, step: 0.7 });
  const lines = routes();
  const vias = lines.filter((l) => l[0][1] < 44).map((l) => l[0]);
  return {
    board: [face], boardEdge: [edge],
    trace: [copper(lines, 0.2).translate(0, 0, TOP + 0.03)],
    gold: [
      ...at(new BoxGeometry(0.8, 6, 0.1).toNonIndexed(), steps(64, -58.5, 1.33).filter((x) => Math.abs(x - 12) > 1.6).map((x) => [x, -56]), TOP),
      ...at(new CircleGeometry(0.55, 10).toNonIndexed(), vias, TOP + 0.05),
    ],
  };
}

export function chip() {
  const pack = extrude(box(0, 0, CHIP, CHIP, 1.6), { w: CHIP, h: CHIP }, { depth: 1.7, bevel: 0.2 });
  const frame = extrude(cut(box(0, 0, 43, 43, 1.4), box(0, 0, 36.5, 36.5, 1.2)), { w: 43, h: 43 }, { depth: 0.7, bevel: 0.15 });
  const die = extrude(box(0, 0, 27, 25, 0.5), { w: 27, h: 25 }, { depth: 0.9, bevel: 0.14 });
  const bits = [...rows([-16.2, 16.2], steps(10, -11.5, 2.55)), ...rows(steps(11, -12.8, 2.55), [-15.4, 15.4]).map(([x, y]) => [x, y, 1])];
  return {
    package: [pack.face.translate(0, 0, TOP), pack.edge.translate(0, 0, TOP)],
    steel: [frame.edge.translate(0, 0, TOP + 1.7)], nickel: [frame.face.translate(0, 0, TOP + 1.7)],
    die: [die.face.translate(0, 0, TOP + 1.7), die.edge.translate(0, 0, TOP + 1.7)],
    ceramic: at(new BoxGeometry(0.9, 1.7, 0.6).toNonIndexed(), bits, TOP + 2),
  };
}

export function memory() {
  const one = extrude(box(0, 0, 12, 14, 0.6), { w: 12, h: 14 }, { depth: 1.2, bevel: 0.2 });
  const mark = new CircleGeometry(0.6, 12).toNonIndexed();
  return { package: [...at(one.face, MEMORY), ...at(one.edge, MEMORY)], ceramic: at(mark, MEMORY.map(([x, y, t]) => (t ? [x - 5.4, y + 4.4] : [x - 4.4, y + 5.4])), TOP + 1.23) };
}

export function powerStage() {
  const coil = extrude(box(0, 0, 8.6, 8.6, 1.3), { w: 9, h: 9 }, { depth: 5.4, bevel: 0.9 });
  const small = extrude(box(0, 0, 5, 6, 0.4), { w: 5, h: 6 }, { depth: 1, bevel: 0.15 });
  const can = lathe([[3.1, 0], [3.1, 6.6], [2.6, 7.2], [0, 7.2]], 28), ring = lathe([[3.5, 0], [3.5, 0.9], [3, 1.1]], 28);
  const ys = steps(8, -36, 10.4);
  const coils = [...rows([-72], ys), ...rows([72], ys.slice(0, 7))], chips = [...rows([-62.5, -82], ys), ...rows([62.5, 82], ys.slice(0, 7))];
  const cans = [...rows([-93, -102], ys), ...rows([93], ys.slice(0, 7))];
  return {
    ceramic: [...at(coil.face, coils), ...at(coil.edge, coils)],
    package: [...at(small.face, chips), ...at(small.edge, chips), ...at(ring, cans)],
    nickel: at(can, cans),
  };
}

export function powerPlug() {
  const holes = rows(steps(6, -7.5, 3), [-1.6, 1.6]).map(([x, y]) => box(x, y, 2.2, 2.2, 0.3));
  const body = extrude(cut(box(0, 0, 21, 8.4, 1), ...holes), { w: 21, h: 9 }, { depth: 15, bevel: 0.3, step: 0.3 });
  const clip = extrude(capsule(-3, 0, 3, 0, 1.4), { w: 9, h: 3 }, { depth: 7, bevel: 0.3 });
  const stand = (g, z, y) => g.rotateX(-Math.PI / 2).translate(105, y, z);
  return { plug: [stand(body.face, 6.2, 42), stand(body.edge, 6.2, 42), stand(clip.face, 11, 47), stand(clip.edge, 11, 47)] };
}
