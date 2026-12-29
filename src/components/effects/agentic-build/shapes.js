// What the swarm builds. A shape is a list of pieces in the order they leave
// the stock, `place` (where a piece belongs on a stage of a given size) and
// `run`, the algorithm that plays once everything is in place.
//
// Pieces: node (one carrier), edge (a strut, two carriers), block (one carrier).
import { dijkstra, seededWeights } from './algorithms';

const NODE_SPEED = 0.14; // seconds spent on a node while walking a path
const EDGE_SPEED = 210;  // px per second along an edge

const nodeRadius = (m) => (m.W < 420 ? 10 : 11.5);
const mk = (kind, rest) => ({
  kind, need: kind === 'edge' ? 2 : 1, state: 'stock',
  x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, tx: 0, ty: 0, ta: 0,
  lit: 0, glow: 0, seen: 0, pop: 0, show: 0, by: [], ...rest,
});

const strut = (p, A, B, r) => {
  const dx = B.tx - A.tx, dy = B.ty - A.ty, d = Math.hypot(dx, dy) || 1;
  p.tx = (A.tx + B.tx) / 2; p.ty = (A.ty + B.ty) / 2;
  p.ta = Math.atan2(dy, dx);
  p.L = Math.max(8, d - 2 * r - 5);
};

// Walks a troop along node, edge, node… and lights what it passes.
function pathRun(seq, visits = [], label) {
  let t = 0, seenT = 0, seen = 0, total = 0;
  const legs = [];
  return {
    label,
    at(delay) { // where the troop is, `delay` seconds behind its leader
      const s = Math.max(0, t - delay);
      const g = legs.find((l) => s <= l.t0 + l.d) || legs[legs.length - 1];
      if (!g) return null;
      const p = g.p;
      if (p.kind !== 'edge') return { x: p.x, y: p.y };
      const k = ((s - g.t0) / g.d - 0.5) * (g.flip ? -1 : 1) * p.L;
      return { x: p.x + Math.cos(p.a) * k, y: p.y + Math.sin(p.a) * k };
    },
    step(dt) {
      if (!legs.length) {
        seq.forEach(({ p, flip }) => {
          const d = p.kind === 'edge' ? p.L / EDGE_SPEED : NODE_SPEED;
          legs.push({ p, flip, t0: total, d }); total += d;
          p.flip = flip;
        });
      }
      if (seen < visits.length) { // explore first, then walk the answer
        seenT += dt;
        if (seenT > 0.2) { seenT = 0; visits[seen++].forEach((p) => { p.seen = 1; }); }
        return false;
      }
      t += dt;
      legs.forEach((l) => { l.p.lit = Math.max(l.p.lit, Math.min(1, Math.max(0, (t - l.t0) / l.d))); });
      return t > total + 0.5;
    },
    finish() {
      visits.forEach((v) => v.forEach((p) => { p.seen = 1; }));
      seq.forEach(({ p, flip }) => { p.flip = flip; p.lit = 1; p.glow = 1; });
    },
  };
}

function tree() {
  const keys = { 0: 50, 1: 25, 2: 75, 3: 12, 4: 37, 5: 62, 6: 87, 7: 6, 8: 18, 10: 43, 11: 56, 13: 81, 14: 93 };
  const nodes = {}, edges = {}, pieces = [];
  Object.keys(keys).map(Number).forEach((i) => {
    if (i) pieces.push((edges[i] = mk('edge', { from: (i - 1) >> 1, to: i })));
    pieces.push((nodes[i] = mk('node', { i, text: String(keys[i]) })));
  });
  const place = (p, m) => {
    const r = nodeRadius(m), at = (i) => {
      const d = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** d;
      return { tx: m.x + ((k + 0.5) / 2 ** d) * m.w, ty: m.y + r + (d / 3) * (m.h - 2 * r) };
    };
    if (p.kind === 'node') { p.r = r; Object.assign(p, at(p.i)); } else strut(p, at(p.from), at(p.to), r);
  };
  const leaves = [7, 8, 10, 11, 13, 14];
  const goal = leaves[(Math.random() * leaves.length) | 0];
  const seq = [];
  for (let i = goal; ; i = (i - 1) >> 1) {
    seq.unshift({ p: nodes[i] });
    if (!i) break;
    seq.unshift({ p: edges[i] });
  }
  return { slug: 'bst', name: 'Binary search tree', pieces, place, run: pathRun(seq, [], `Searching for ${keys[goal]}`), done: `Found ${keys[goal]}` };
}

function graph() {
  const P = { A: [0.02, 0.52], B: [0.2, 0.12], C: [0.2, 0.92], D: [0.4, 0.5], E: [0.46, 0.0], F: [0.45, 1], G: [0.64, 0.3], H: [0.67, 0.74], I: [0.84, 0.02], J: [0.86, 0.96], K: [0.98, 0.48] };
  const links = ['AB', 'AC', 'AD', 'BD', 'BE', 'CD', 'CF', 'DG', 'DH', 'EG', 'EI', 'FH', 'GH', 'GI', 'GK', 'HJ', 'IK', 'JK'];
  const weights = seededWeights(P, links);
  const { order, path, via, cost } = dijkstra(links, weights, 'A', 'K');
  const nodes = {}, edges = {}, pieces = [];
  Object.keys(P).forEach((k) => { nodes[k] = mk('node', { i: k, text: k }); });
  links.forEach((l, i) => { edges[l] = mk('edge', { from: l[0], to: l[1], w: String(weights[i]) }); });
  // Left to right: a node, then every strut that can now reach two nodes.
  const out = new Set(), used = new Set();
  Object.keys(P).sort((a, b) => P[a][0] - P[b][0]).forEach((k) => {
    out.add(k); pieces.push(nodes[k]);
    links.forEach((l) => { if (!used.has(l) && out.has(l[0]) && out.has(l[1])) { used.add(l); pieces.push(edges[l]); } });
  });
  const place = (p, m) => {
    const r = nodeRadius(m), at = (k) => ({ tx: m.x + r + P[k][0] * (m.w - 2 * r), ty: m.y + r + P[k][1] * (m.h - 2 * r) });
    if (p.kind === 'node') { p.r = r; Object.assign(p, at(p.i)); } else strut(p, at(p.from), at(p.to), r);
  };
  const seq = [];
  path.forEach((k, i) => {
    if (i) { const l = via[k]; seq.push({ p: edges[l], flip: l[0] === k }); }
    seq.push({ p: nodes[k] });
  });
  const visits = order.map((k) => (via[k] ? [edges[via[k]], nodes[k]] : [nodes[k]]));
  return { slug: 'dijkstra-bellman', name: 'Shortest path', pieces, place, run: pathRun(seq, visits, 'Exploring A to K'), done: `A to K costs ${cost}` };
}

function bars() {
  const n = 9, h = shuffled(n);
  const blocks = [], pieces = [];
  h.forEach((v, c) => { const lead = Math.random() * 2.2; for (let l = 0; l < v; l++) blocks.push([l + lead, mk('block', { c, l })]); });
  blocks.sort((a, b) => a[0] - b[0]).forEach(([, p]) => pieces.push(p));
  const place = (p, m) => {
    const gap = 3, bw = Math.min(38, m.w / n - 6), bh = m.h / n - gap;
    p.bw = bw; p.bh = bh;
    p.tx = m.x + m.w / 2 + (p.c - (n - 1) / 2) * (bw + 6);
    p.ty = m.y + m.h - (p.l + 0.5) * (bh + gap);
  };
  // A finished bar is tinted; only its top brick is solid, so the tops draw the sorted line.
  const light = (c) => pieces.forEach((p) => { if (p.c === c) { p.lit = 1; p.top = p.l === h[c] - 1; } });
  let i = 0;
  const run = {
    label: 'Selection sort',
    at: () => null,
    // One swap at a time: the taller column hands its extra blocks to the shorter.
    step(dt, move) {
      if (i >= n) return true;
      let j = i;
      for (let k = i; k < n; k++) if (h[k] < h[j]) j = k;
      const a = i++;
      if (a !== j) {
        const hi = h[a], lo = h[j];
        for (let k = 0; k < hi - lo; k++) {
          const p = pieces.find((q) => q.c === a && q.l === hi - 1 - k);
          p.c = j; p.l = lo + k; move(p);
        }
        h[a] = lo; h[j] = hi;
      }
      light(a);
      return false;
    },
    finish() {
      const count = {};
      h.sort((x, y) => x - y);
      let c = 0;
      pieces.forEach((p) => { while ((count[c] || 0) >= h[c]) c++; p.c = c; p.l = count[c] || 0; count[c] = p.l + 1; p.lit = 1; p.glow = 1; p.top = count[c] === h[c]; });
    },
  };
  return { slug: 'sorting', name: 'Sorted bars', pieces, place, run, done: 'Sorted' };
}

function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const SHAPES = [tree, graph, bars];
