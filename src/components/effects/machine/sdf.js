// Flat parts from simple shapes, in millimetres.
//
// A shape is a function (x, y) => distance to its edge, negative inside. Shapes
// melt into each other (smooth), the outline is traced with marching squares
// and pulled up into a solid with a rounded edge (extrude). The face and the
// edge come back separately, because they get different finishes.
import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three';

export const circle = (cx, cy, r) => (x, y) => Math.hypot(x - cx, y - cy) - r;
export const box = (cx, cy, w, h, r = 0) => (x, y) => {
  const dx = Math.abs(x - cx) - w / 2 + r, dy = Math.abs(y - cy) - h / 2 + r;
  return Math.min(Math.max(dx, dy), 0) + Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) - r;
};
export const capsule = (ax, ay, bx, by, r) => (x, y) => {
  const ux = bx - ax, uy = by - ay;
  const t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)));
  return Math.hypot(x - ax - ux * t, y - ay - uy * t) - r;
};
/** Half a ring, open below (side 1) or above (side -1), with round ends. */
export const halfRing = (cx, cy, radius, r, side) => (x, y) => {
  const dx = x - cx, dy = y - cy;
  return (dy * side > 0 ? Math.abs(Math.hypot(dx, dy) - radius) : Math.hypot(Math.abs(dx) - radius, dy)) - r;
};

const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };
/** All shapes as one, with a fillet of about k millimetres where they meet. */
export const smooth = (k, ...shapes) => (x, y) => shapes.reduce((d, s) => melt(d, s(x, y), k), 1e6);
export const union = (...shapes) => (x, y) => shapes.reduce((d, s) => Math.min(d, s(x, y)), 1e6);
export const cut = (shape, ...holes) => (x, y) => holes.reduce((d, h) => Math.max(d, -h(x, y)), shape(x, y));
export const grow = (shape, by) => (x, y) => shape(x, y) - by;

// ── Outline: marching squares ────────────────────────────────────────
// The four corners of a cell are bits 1 2 4 8 (from the lower left, against the
// clock). Each case lists the edges it crosses, from → to, with the inside on
// the left: outlines run counter-clockwise and holes clockwise.
const [B, R, T, L] = [0, 1, 2, 3];
const CASES = [[], [B, L], [R, B], [R, L], [T, R], [B, L, T, R], [T, B], [T, L], [L, T], [B, T], [R, B, L, T], [R, T], [L, R], [B, R], [L, B], []];

export function traceLoops(shape, { w, h, x = 0, y = 0 }, step = 0.8, tolerance = 0.02) {
  const nx = Math.ceil(w / step) + 5, ny = Math.ceil(h / step) + 5;
  const x0 = x - ((nx - 1) * step) / 2, y0 = y - ((ny - 1) * step) / 2;
  const d = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = shape(x0 + i * step, y0 + j * step);

  const next = new Map(), spot = new Map();
  const cross = (i, j, edge) => { // the point where the outline crosses this edge of the cell
    const flat = edge === B || edge === T, ci = i + (edge === R ? 1 : 0), cj = j + (edge === T ? 1 : 0);
    const a = cj * nx + ci, id = a * 2 + (flat ? 0 : 1);
    if (!spot.has(id)) {
      const da = d[a], db = d[flat ? a + 1 : a + nx], t = da / (da - db);
      spot.set(id, [x0 + (ci + (flat ? t : 0)) * step, y0 + (cj + (flat ? 0 : t)) * step]);
    }
    return id;
  };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i;
    const kind = (d[a] < 0 ? 1 : 0) | (d[a + 1] < 0 ? 2 : 0) | (d[a + nx + 1] < 0 ? 4 : 0) | (d[a + nx] < 0 ? 8 : 0);
    for (let c = CASES[kind], k = 0; k < c.length; k += 2) next.set(cross(i, j, c[k]), cross(i, j, c[k + 1]));
  }

  const loops = [];
  while (next.size) {
    const loop = [], start = next.keys().next().value;
    for (let id = start; next.has(id);) { loop.push(spot.get(id)); const to = next.get(id); next.delete(id); id = to; }
    if (loop.length > 5) loops.push(thin(loop.map((p) => settle(shape, p)), tolerance));
  }
  return loops;
}

const slope = (shape, x, y) => {
  const e = 0.004, gx = shape(x + e, y) - shape(x - e, y), gy = shape(x, y + e) - shape(x, y - e), l = Math.hypot(gx, gy) || 1;
  return [gx / l, gy / l];
};
// Pulls a traced point exactly onto the edge. [x, y, normal x, normal y]
function settle(shape, [x, y]) {
  for (let i = 0; i < 2; i++) { const [nx, ny] = slope(shape, x, y), d = shape(x, y); x -= nx * d; y -= ny * d; }
  return [x, y, ...slope(shape, x, y)];
}

// Fewer points where the line is straight (Douglas-Peucker).
function thin(loop, tolerance) {
  const n = loop.length, keep = new Uint8Array(n);
  let far = 0, best = -1;
  loop.forEach((p, i) => { const l = Math.hypot(p[0] - loop[0][0], p[1] - loop[0][1]); if (l > best) { best = l; far = i; } });
  keep[0] = keep[far] = 1;
  const at = (i) => loop[i % n];
  const work = [[0, far], [far, n]];
  while (work.length) {
    const [a, b] = work.pop(), [ax, ay] = at(a), [bx, by] = at(b), l = Math.hypot(bx - ax, by - ay) || 1;
    let worst = tolerance, k = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = at(i), off = Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / l;
      if (off > worst) { worst = off; k = i; }
    }
    if (k > 0) { keep[k % n] = 1; work.push([a, k], [k, b]); }
  }
  return loop.filter((_, i) => keep[i]);
}

// ── Solid ────────────────────────────────────────────────────────────
const area = (loop) => loop.reduce((s, [x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; return s + x * v - u * y; }, 0) / 2;
const holds = (loop, [x, y]) => loop.reduce((c, [ax, ay], i) => {
  const [bx, by] = loop[(i + 1) % loop.length];
  return (ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !c : c;
}, false);

// Each corner of a loop with the normal of the wall before and after it. They
// are the same where the outline is round, and differ at a real corner.
function corners(loop) {
  const n = loop.length;
  const walls = loop.map(([x, y], i) => { const [u, v] = loop[(i + 1) % n], l = Math.hypot(u - x, v - y) || 1; return [(v - y) / l, (x - u) / l]; });
  return loop.map(([x, y, nx, ny], i) => {
    const a = walls[(i + n - 1) % n], b = walls[i], dot = a[0] * b[0] + a[1] * b[1];
    if (dot > 0.8) return { x, y, a: [nx, ny], b: [nx, ny], out: [nx, ny] };
    const k = 1 / Math.max(0.3, 1 + dot);
    return { x, y, a, b, out: [(a[0] + b[0]) * k, (a[1] + b[1]) * k] };
  });
}

function solid(positions, normals, uvs) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  return g;
}

/**
 * The shape as a plate of `depth` millimetres, standing on z = 0.
 * @returns {{ face, edge, loops }} two geometries, and the outline they came from
 */
export function extrude(shape, size, { depth, bevel = 0.4, step, tolerance, back = false }) {
  const loops = traceLoops(shape, size, step, tolerance);
  const outer = loops.filter((l) => area(l) > 0), holes = loops.filter((l) => area(l) < 0);

  // Wall: straight up, then a quarter circle in. [inset, height, how much the normal leans up]
  const rings = [[0, 0, 0]];
  for (let i = 0, n = bevel > 0.25 ? 4 : 2; bevel && i <= n; i++) {
    const t = (i / n) * (Math.PI / 2);
    rings.push([bevel * (1 - Math.cos(t)), depth - bevel * (1 - Math.sin(t)), Math.sin(t)]);
  }
  if (!bevel) rings.push([0, depth, 0]);
  const pos = [], nor = [], uv = [];
  for (const loop of loops) {
    const c = corners(loop);
    let run = 0;
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length], end = run + Math.hypot(q.x - p.x, q.y - p.y);
      for (let k = 0; k < rings.length - 1; k++) {
        const put = (corner, n, [inset, z, lean], u) => {
          const side = Math.sqrt(1 - lean * lean);
          pos.push(corner.x - corner.out[0] * inset, corner.y - corner.out[1] * inset, z);
          nor.push(n[0] * side, n[1] * side, lean);
          uv.push(u / 100, z / depth);
        };
        const lo = rings[k], hi = rings[k + 1];
        put(p, p.b, lo, run); put(q, q.a, lo, end); put(q, q.a, hi, end);
        put(p, p.b, lo, run); put(q, q.a, hi, end); put(p, p.b, hi, run);
      }
      run = end;
    });
  }

  const top = [], up = [], flat = [];
  for (const o of outer) {
    const inset = (l) => corners(l).map((p) => new Vector2(p.x - p.out[0] * bevel, p.y - p.out[1] * bevel));
    const own = holes.filter((h) => holds(o, h[0])).map(inset), rim = inset(o), all = [rim, ...own].flat();
    for (const tri of ShapeUtils.triangulateShape(rim, own)) {
      for (const [z, order, n] of back ? [[depth, tri, 1], [0, [...tri].reverse(), -1]] : [[depth, tri, 1]]) {
        for (const i of order) {
          const { x, y } = all[i];
          top.push(x, y, z); up.push(0, 0, n);
          flat.push((x - (size.x || 0)) / size.w + 0.5, (y - (size.y || 0)) / size.h + 0.5);
        }
      }
    }
  }
  return { face: solid(top, up, flat), edge: solid(pos, nor, uv), loops };
}

/**
 * A round part from its profile [radius, z]. Draw the profile counter-clockwise
 * around the material: faces point to the right of the path.
 */
export function lathe(profile, segments = 64) {
  const pos = [], nor = [], uv = [];
  const walls = profile.slice(1).map(([r, z], i) => { const dr = r - profile[i][0], dz = z - profile[i][1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
  const lean = (i, own) => { // soft over a gentle bend, sharp at a corner
    const a = walls[i - 1], b = walls[i];
    if (!a || !b || a[0] * b[0] + a[1] * b[1] < 0.85) return own;
    const s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s);
    return [s[0] / l, s[1] / l];
  };
  const reach = Math.max(...profile.map(([r]) => r));
  for (let i = 0; i < walls.length; i++) {
    const lo = lean(i, walls[i]), hi = lean(i + 1, walls[i]);
    for (let s = 0; s < segments; s++) {
      const put = ([r, z], n, k) => {
        const a = (k / segments) * Math.PI * 2, c = Math.cos(a), t = Math.sin(a);
        pos.push(r * c, r * t, z); nor.push(n[0] * c, n[0] * t, n[1]); uv.push((r * c) / reach / 2 + 0.5, (r * t) / reach / 2 + 0.5);
      };
      const a = profile[i], b = profile[i + 1];
      if (a[0] > 0) { put(a, lo, s); put(a, lo, s + 1); put(b, hi, s + 1); }
      if (b[0] > 0) { put(a, lo, s); put(b, hi, s + 1); put(b, hi, s); }
    }
  }
  return solid(pos, nor, uv);
}
