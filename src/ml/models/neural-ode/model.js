// Neural ODE: a small net says how fast a state changes, dz/dt = f(z; θ), and a solver walks along these speeds.
// Learned from measured paths. Four solvers, and two ways to the gradient: back through the solver, and the adjoint equation.
import { spread } from '../../core/data.js';
import { fitTo, flowOf, rk4, say, sayPair, someRows, thin } from '../../core/fit.js';
import { makeOptimiser, schedules } from '../../core/optim.js';
import { countOf, layersOf, smallNet } from '../_equations/net.js';

const fail = (text) => Object.assign(new Error(text), { code: 'input' });
const norm = (v) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * v[i]; return Math.sqrt(s); };

/* ── The solvers: how the answers k of the net are mixed. Row u of a: where question u is asked. b: the step. e: the step minus a rougher one ── */
const SOLVERS = {
  euler: { a: [[]], b: [1] },
  midpoint: { a: [[], [1 / 2]], b: [0, 1] },
  rk4: { a: [[], [1 / 2], [0, 1 / 2], [0, 0, 1]], b: [1 / 6, 1 / 3, 1 / 3, 1 / 6] },
  adaptive: {                                            // Dormand and Prince, order 5 with a second answer of order 4
    a: [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
      [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]],
    b: [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0],
    e: [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40],
  },
};
const MOST = 100;                                        // steps that the adaptive solver may take between two points
const nextStep = (h, off) => h * Math.min(5, Math.max(0.2, 0.9 * (off + 1e-12) ** -0.2));

/**
 * Walks `rows` states of S numbers along the field of the net, over `gaps` gaps between measured points.
 * forward(theta, start, length, plan): length[p × rows + i] is the time of gap p for row i. plan: { each: steps in a gap } or { each: list, one for
 * each gap } or { tol } or { grid: the steps of an earlier walk }. keep: all answers of the net are kept, for the way back through the solver.
 */
function walker(net, solver, rows, gaps, S) {
  const { a, b, e } = solver, K = b.length, N = rows * S, steps = [], z = Array.from({ length: gaps + 1 }, () => new Float64Array(N));
  const now = new Float64Array(N), next = new Float64Array(N), back = new Float64Array(N), side = new Float64Array(N), G = Array.from({ length: K }, () => new Float64Array(N));
  let count = 0, asked = 0, length = null;
  const passes = () => Array.from({ length: K }, () => net.pass(rows));

  // one step of the share h of gap p, from `now` to `next`; gives the error that the solver expects, in units of tol
  function step(theta, p, h, slot, tol, ready) {
    for (let u = 0; u < K; u++) {
      if (u === 0 && ready) continue;                    // the answer at `now` is known already
      const x = slot.k[u].x;
      for (let i = 0, q = 0; i < rows; i++) for (let j = 0, H = h * length[p * rows + i]; j < S; j++, q++) { let v = 0; for (let w = 0; w < u; w++) if (a[u][w]) v += a[u][w] * slot.k[w].out[q]; x[q] = now[q] + H * v; }
      net.forward(theta, slot.k[u]); asked++;
    }
    let off = 0;
    for (let i = 0, q = 0; i < rows; i++) for (let j = 0, H = h * length[p * rows + i]; j < S; j++, q++) {
      let v = 0, d = 0;
      for (let w = 0; w < K; w++) { if (b[w]) v += b[w] * slot.k[w].out[q]; if (e) d += e[w] * slot.k[w].out[q]; }
      next[q] = now[q] + H * v; off += (H * d) ** 2;
    }
    return e ? Math.sqrt(off / N) / tol : 0;
  }

  return {
    z, S, rows, gaps,
    get asked() { return asked; },
    get grid() { return steps.slice(0, count).map(({ p, h }) => ({ p, h })); },
    /** Bytes that the way back needs: every answer of the net, or only the states at the points and room for one step. */
    bytes: (adjoint) => 8 * ((gaps + 1) * N + (adjoint ? (K + 1) * rows * net.units + (2 * K + 5) * N : count * K * rows * net.units)),
    forward(theta, start, times, plan, keep = false) {
      length = times; count = 0; asked = 0;
      z[0].set(start); now.set(start);
      let h = 1, from = null, ready = false;
      for (let p = 0; p < gaps; p++) {
        const list = plan.grid?.filter((s) => s.p === p), many = list ? list.length : plan.tol ? MOST : plan.each.length ? plan.each[p] : plan.each;
        let done = 0;
        for (let q = 0; q < many; q++) {
          const at = keep ? count : 0;
          const slot = (steps[at] ??= { k: passes() });
          if (from) { const t = slot.k[0]; slot.k[0] = from[K - 1]; from[K - 1] = t; ready = true; from = null; }   // the last answer of a step is the first of the next
          if (list) h = list[q].h; else if (!plan.tol) h = 1 / many; else if (h > 1 - done || q === MOST - 1) h = 1 - done;
          const last = list ? q === many - 1 : plan.tol ? h >= 1 - done : q === many - 1, off = step(theta, p, h, slot, plan.tol ?? 1, ready);
          ready = e !== undefined;
          if (plan.tol && !list) {
            if (off > 1 && q < MOST - 1) { h = nextStep(h, off); continue; }                        // too rough: the same step once more, shorter
            slot.p = p; slot.h = h; slot.last = last; done += h; h = nextStep(h, off);
          } else { slot.p = p; slot.h = h; slot.last = last; }
          now.set(next); count++; ready = false;
          if (e) from = slot.k;
          if (last) break;
        }
        z[p + 1].set(now);
      }
      return z;
    },
    /** d loss / dθ, back through every step of the solver. push(p, back): adds d loss / dz at point p. */
    through(theta, grad, push) {
      back.fill(0);
      for (let q = count - 1; q >= 0; q--) {
        const { p, h, last, k } = steps[q];
        if (last) push(p + 1, back);
        for (let u = 0; u < K; u++) for (let i = 0, r = 0; i < rows; i++) for (let j = 0, H = h * length[p * rows + i] * b[u]; j < S; j++, r++) G[u][r] = H * back[r];
        for (let u = K - 1; u >= 0; u--) {
          if (e && u === K - 1) continue;                // this answer only measures the error
          side.fill(0);
          net.backward(theta, k[u], G[u], grad, side);
          for (let r = 0; r < N; r++) back[r] += side[r];
          for (let w = 0; w < u; w++) if (a[u][w]) for (let i = 0, r = 0; i < rows; i++) for (let j = 0, H = h * length[p * rows + i] * a[u][w]; j < S; j++, r++) G[w][r] += H * side[r];
        }
      }
      push(0, back);
      return back;
    },
    /** The same by the adjoint equation da/dt = −aᵀ·∂f/∂z, solved backwards in time together with z. No answer of the net is kept. */
    adjoint(theta, grad, push, plan) {
      const one = (this.one ??= { k: net.pass(rows), kz: G.map(() => new Float64Array(N)), ka: G.map(() => new Float64Array(N)), part: new Float64Array(grad.length), y: new Float64Array(N), yn: new Float64Array(N), an: new Float64Array(N), ai: new Float64Array(N) });
      const { k, kz, ka, part, y, yn, an, ai } = one, A = back;
      A.fill(0);
      let h = 1;
      for (let p = gaps - 1; p >= 0; p--) {
        push(p + 1, A); y.set(z[p + 1]);
        const list = plan.grid?.filter((s) => s.p === p), many = list ? list.length : plan.tol ? MOST : plan.each.length ? plan.each[p] : plan.each;
        let done = 0;
        for (let q = 0; q < many; q++) {
          if (list) h = list[many - 1 - q].h; else if (!plan.tol) h = 1 / many; else if (h > 1 - done || q === MOST - 1) h = 1 - done;
          const last = list || !plan.tol ? q === many - 1 : h >= 1 - done;
          part.fill(0);
          for (let u = 0; u < K; u++) {
            for (let r = 0; r < N; r++) { let v = 0, w = 0; for (let c = 0; c < u; c++) if (a[u][c]) { v += a[u][c] * kz[c][r]; w += a[u][c] * ka[c][r]; } k.x[r] = y[r] + h * v; ai[r] = A[r] + h * w; }
            net.forward(theta, k);
            const share = b[u] ? h * b[u] : 1;           // the weights need this question only if it counts in the step
            for (let i = 0, r = 0; i < rows; i++) for (let j = 0, H = length[p * rows + i]; j < S; j++, r++) { kz[u][r] = -H * k.out[r]; side[r] = share * H * ai[r]; }
            ka[u].fill(0);
            net.backward(theta, k, side, b[u] ? part : null, ka[u]);
            for (let r = 0; r < N; r++) ka[u][r] /= share;
          }
          let off = 0, far = 0, size = 0;
          for (let r = 0; r < N; r++) {
            let v = 0, w = 0, d = 0, c = 0;
            for (let u = 0; u < K; u++) { v += b[u] * kz[u][r]; w += b[u] * ka[u][r]; if (e) { d += e[u] * kz[u][r]; c += e[u] * ka[u][r]; } }
            yn[r] = y[r] + h * v; an[r] = A[r] + h * w; off += (h * d) ** 2; far += (h * c) ** 2; size += A[r] * A[r];
          }
          if (plan.tol && !list) {
            const rough = Math.max(Math.sqrt(off / N), size > 0 ? Math.sqrt(far / size) : 0) / plan.tol;
            if (rough > 1 && q < MOST - 1) { h = nextStep(h, rough); continue; }
            done += h; h = nextStep(h, rough);
          }
          y.set(yn); A.set(an);
          for (let r = 0; r < grad.length; r++) grad[r] += part[r];
          if (last) break;
        }
      }
      push(0, A);
      return A;
    },
  };
}

/* ── The data: paths through time ── */
/** Cuts the rows into paths: a new one begins where the time does not go forward. Gives the columns that are the state, scaled. */
function pathsOf(X, n, d, clock) {
  const S = clock ? d - 1 : d, t = Float64Array.from({ length: n }, (_, i) => (clock ? X[i * d] : i)), Y = new Float64Array(n * S), paths = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < S; j++) Y[i * S + j] = X[i * d + j + (clock ? 1 : 0)];
  for (let i = 0; i < n; i++) if (i === 0 || !(t[i] > t[i - 1])) paths.push({ from: i, to: i + 1 }); else paths[paths.length - 1].to = i + 1;
  return { S, t, Y, paths };
}
const TRUTH = {                                          // the fields behind the made sets, to compare with
  spiral: (c, [x, y]) => [-c.fall * x - c.turn * y, c.turn * x - c.fall * y],
  pendulum: (c, [angle, speed]) => [speed, -c.pull * Math.sin(angle) - c.friction * speed],
  'predator-prey': (c, [prey, hunters]) => [c.birth * prey - c.eaten * prey * hunters, c.fed * prey * hunters - c.death * hunters],
};
const fieldOfSet = (data, S, clock) => (clock && S === 2 && TRUTH[data?.truth?.field] ? data.truth : null);

const planOf = ({ way, steps, tol }) => (way === 'adaptive' ? { tol } : { each: steps });
const revive = (s) => ({ ...s, mean: Float64Array.from(s.mean), scale: Float64Array.from(s.scale), theta: Float64Array.from(s.theta), ...(s.end && { end: { t: s.end.t, z: Float64Array.from(s.end.z) } }) });

/** The speeds of m scaled states. */
function speeds(s, Z, m) {
  const net = smallNet(s.sizes), out = new Float64Array(m * s.S);
  for (let from = 0; from < m; from += 512) {
    const k = Math.min(512, m - from), p = net.pass(k);
    p.x.set(Z.subarray(from * s.S, (from + k) * s.S));
    out.set(net.forward(s.theta, p), from * s.S);
  }
  return out;
}
/** Follows the learned field from one scaled state through the times: a row of S numbers for each time. */
function follow(s, start, times) {
  const gaps = times.length - 1, out = new Float64Array(times.length * s.S);
  out.set(start);
  const net = smallNet(s.sizes), part = 200;
  for (let from = 0; from < gaps; from += part) {        // in parts, so that a long path needs no long memory
    const k = Math.min(part, gaps - from), w = walker(net, SOLVERS[s.way], 1, k, s.S), length = new Float64Array(k), each = new Int32Array(k);
    for (let p = 0; p < k; p++) { const gap = times[from + p + 1] - times[from + p]; length[p] = gap * s.pace; each[p] = s.steps * Math.min(200, Math.max(1, Math.ceil(gap / s.reach - 1e-6))); }
    const z = w.forward(s.theta, out.slice(from * s.S, (from + 1) * s.S), length, s.way === 'adaptive' ? { tol: s.tol } : { each });
    for (let p = 1; p <= k; p++) out.set(z[p], (from + p) * s.S);
  }
  return out;
}
/** All states that the model gives for these rows, scaled: each path from its first measured state, or on from where the learning ended. */
function answers(s, X, n) {
  const { S, t, Y, paths } = pathsOf(X, n, s.d, s.clock), out = new Float64Array(n * S), Z = Float64Array.from(Y, (v, i) => (v - s.mean[i % S]) / s.scale[i % S]);
  paths.forEach(({ from, to }, q) => {
    const on = q === 0 && s.end && s.clock && t[from] > s.end.t, times = on ? [s.end.t, ...t.subarray(from, to)] : Array.from(t.subarray(from, to));
    const walk = follow(s, on ? s.end.z : Z.slice(from * S, (from + 1) * S), times);
    out.set(on ? walk.subarray(S) : walk, from * S);
  });
  return { out, Z, t, paths, S };
}
/** How far the learned field is from the true one at these scaled states: the root of the squared distance, as a share of the true speed. */
function fieldError(s, Z, m) {
  const f = speeds(s, Z, m), { S, mean, scale, pace, truth } = s;
  let off = 0, all = 0;
  for (let i = 0; i < m; i++) { const g = TRUTH[truth.field](truth, [Z[i * S] * scale[0] + mean[0], Z[i * S + 1] * scale[1] + mean[1]]); for (let j = 0; j < S; j++) { off += (f[i * S + j] * pace - g[j] / scale[j]) ** 2; all += (g[j] / scale[j]) ** 2; } }
  return Math.sqrt(off / (all || 1));
}

/** Everything that a run needs: the scaled paths, the windows, the net with its first weights. */
function prepare({ X, n, d, params, way, rng, data }) {
  const { clock } = params, { S, t, Y, paths } = pathsOf(X, n, d, clock), { mean, scale } = spread(Y, n, S), Z = Float64Array.from(Y, (v, i) => (v - mean[i % S]) / scale[i % S]);
  const longest = paths.reduce((m, p) => Math.max(m, p.to - p.from), 0);
  if (longest < 2) throw fail('No row comes later in time than the row before it. Sort the rows by time, or say that no column is the time.');
  const W = Math.min(params.window, longest - 1), starts = [];
  let moved = 0, time = 0, count = 0, reach = 0;
  for (const { from, to } of paths) {
    for (let i = from; i + W < to; i++) starts.push(i);
    for (let i = from + 1; i < to; i++) { const gap = t[i] - t[i - 1]; time += gap ** 2; reach = Math.max(reach, gap); count++; for (let j = 0; j < S; j++) moved += (Z[i * S + j] - Z[(i - 1) * S + j]) ** 2 / S; }
  }
  // time is counted in units in which a state moves by about one spread, so the net can answer with numbers around 1
  const unit = Math.sqrt(time / count), pace = (Math.sqrt(moved / count) || 1) / unit, last = paths[paths.length - 1], net = smallNet(layersOf(S, params, S)), theta = net.start(rng.fork('weights'));
  if (data?.start?.length === theta.length) theta.set(data.start);                                   // given first weights: for the comparison with PyTorch
  const state = { way, steps: params.steps, tol: params.tol, clock, d, S, mean, scale, pace, unit, reach, sizes: net.sizes, theta };
  const truth = fieldOfSet(data, S, clock);
  if (truth) state.truth = truth;
  if (clock) state.end = { t: t[last.to - 1], z: Z.slice((last.to - 1) * S, last.to * S) };
  return { net, state, t, Z, Y, paths, W, starts, S };
}
/** The batch of windows `pick`: fills the walker's input and gives the loss with its slopes. */
function batchOf({ Z, t, starts, W, S, state }, w, pick) {
  const B = pick.length, start = new Float64Array(B * S), length = new Float64Array(W * B), share = 1 / (B * W * S);
  return {
    start, length,
    fill() { for (let i = 0; i < B; i++) { const r = starts[pick[i]]; for (let j = 0; j < S; j++) start[i * S + j] = Z[r * S + j]; for (let p = 0; p < W; p++) length[p * B + i] = (t[r + p + 1] - t[r + p]) * state.pace; } },
    loss() { let s = 0; for (let p = 1; p <= W; p++) for (let i = 0; i < B; i++) for (let j = 0; j < S; j++) s += (w.z[p][i * S + j] - Z[(starts[pick[i]] + p) * S + j]) ** 2; return s * share; },
    push(p, g) { if (p) for (let i = 0; i < B; i++) for (let j = 0; j < S; j++) g[i * S + j] += 2 * share * (w.z[p][i * S + j] - Z[(starts[pick[i]] + p) * S + j]); },
  };
}

/* ── The pictures ── */
function painter(P, { columns, show, params }) {
  const { state: s, Z, Y, t, paths, S, W, starts } = P, names = s.clock ? columns.slice(1) : columns, shift = s.clock ? 1 : 0, flat = S === 1, clockName = s.clock ? columns[0] : 'row';
  const a = flat ? 0 : Math.max(0, show[0] - shift), b = flat ? 0 : show[1] - shift > -1 && show[1] - shift !== a ? show[1] - shift : a ? 0 : 1, n = t.length;
  const rows = someRows(n, 1200), which = new Float64Array(n), up = (z, i, j) => z[i * S + j] * s.scale[j] + s.mean[j];
  paths.forEach((p, q) => which.fill(q % 8, p.from, p.to));
  const X = (i) => (flat ? t[i] : Y[i * S + a]), points = { x: Float64Array.from(rows, X), y: Float64Array.from(rows, (i) => Y[i * S + b]), c: Float64Array.from(rows, (i) => which[i]) };
  const box = fitTo(points, { air: 0.1 }), x = [box.x0, box.x1], y = [box.y0, box.y1], axes = { x: flat ? clockName : names[a], y: names[b] };
  const drawn = paths.filter((p) => p.to - p.from > 1).slice(0, 6).map((p) => ({ ...p, to: Math.min(p.to, p.from + 300) })), last = { ...paths[paths.length - 1] };
  last.from = Math.max(last.from, last.to - 300);
  const inside = (v, [l, h]) => Math.min(h, Math.max(l, v)), place = (z, i, time) => [inside(flat ? time : up(z, i, a), x), inside(up(z, i, b), y)];
  const grid = (w, h) => { const q = new Float64Array(w * h * S); if (!flat) for (let r = 0, i = 0; r < h; r++) for (let c = 0; c < w; c++, i++) { q[i * S + a] = (x[0] + ((c + 0.5) / w) * (x[1] - x[0]) - s.mean[a]) / s.scale[a]; q[i * S + b] = (y[0] + ((r + 0.5) / h) * (y[1] - y[0]) - s.mean[b]) / s.scale[b]; } else for (let r = 0, i = 0; r < h; r++) for (let c = 0; c < w; c++, i++) q[i] = (y[0] + ((r + 0.5) / h) * (y[1] - y[0]) - s.mean[0]) / s.scale[0]; return q; };
  const coarse = grid(15, 11), fine = s.truth ? grid(48, 36) : null, real = (u, v) => { const z = [0, 0]; z[a] = u; z[b] = v; const g = TRUTH[s.truth.field](s.truth, z); return [g[a], g[b]]; };
  // the last path: measured, learned, and on for a quarter of its length
  const more = Math.max(3, Math.min(75, Math.round((last.to - last.from) / 4))), gap = last.to - last.from > 1 ? (t[last.to - 1] - t[last.from]) / (last.to - last.from - 1) : s.unit;
  const times = [...t.subarray(last.from, last.to), ...Array.from({ length: more }, (_, i) => t[last.to - 1] + (i + 1) * gap)], known = last.to - last.from;
  const trueWay = s.truth ? rk4((z, _, out) => { const g = TRUTH[s.truth.field](s.truth, z); out[0] = g[0]; out[1] = g[1]; }, P.hidden ? P.hidden(last.from) : Y.slice(last.from * S, last.from * S + S), times[times.length - 1] - times[0], (times.length - 1) * 8).filter((_, i) => i % 8 === 0) : null;
  const truePaths = s.truth ? drawn.map(({ from, to }) => ({ points: rk4((z, _, out) => { const g = TRUTH[s.truth.field](s.truth, z); out[0] = g[0]; out[1] = g[1]; }, P.hidden ? P.hidden(from) : Y.slice(from * S, from * S + S), t[to - 1] - t[from], (to - from - 1) * 4).filter((_, i) => i % 4 === 0).map((z) => [inside(z[a], x), inside(z[b], y)]), tone: 'quiet' })) : null;
  let all = [];
  const walk = () => { all = drawn.map(({ from, to }) => { const q = follow(s, Z.slice(from * S, from * S + S), t.subarray(from, to)); return { points: Array.from({ length: to - from }, (_, i) => place(q, i, t[from + i])), tone: 'main' }; }); if (all.length) all[0].label = 'learned paths'; return all; };
  return {
    names, a, b,
    flow(whole, extra = null) {
      const f = speeds(s, coarse, 165), arrows = { w: 15, h: 11, dx: new Float32Array(165), dy: new Float32Array(165) };
      for (let i = 0; i < 165; i++) { arrows.dx[i] = flat ? 1 : f[i * S + a] * s.pace * s.scale[a]; arrows.dy[i] = f[i * S + b] * s.pace * s.scale[b]; }
      return { ...(whole ? { title: 'The learned field', x, y, axes } : {}), arrows, paths: extra ? [...all, extra] : walk(), at: extra ? extra.points[0] : null };
    },
    truth: () => ({ title: 'True field', x, y, axes, arrows: flowOf(real, { x, y }), paths: truePaths }),
    plane(whole) {
      const view = { ...(whole ? { title: s.truth ? 'Points and error' : 'Points and paths', points, axes } : {}), lines: all, marks: null };
      if (!s.truth) return view;
      const f = speeds(s, fine, 1728), v = new Float32Array(1728);
      let size = 0;
      for (let i = 0; i < 1728; i++) { const z = [up(fine, i, 0), up(fine, i, 1)], g = TRUTH[s.truth.field](s.truth, z); let off = 0; for (let j = 0; j < 2; j++) { const r = g[j] / s.scale[j] / s.pace; off += (f[i * 2 + j] - r) ** 2; size += r * r; } v[i] = Math.sqrt(off); }
      size = Math.sqrt(size / 1728);
      for (let i = 0; i < 1728; i++) v[i] = Math.min(1, v[i] / size);
      return { ...view, field: { w: 48, h: 36, x0: x[0], x1: x[1], y0: y[0], y1: y[1], v } };
    },
    series(whole) {
      const q = follow(s, Z.slice(last.from * S, last.from * S + S), times), line = (f) => Float32Array.from({ length: times.length }, (_, i) => f(i)), low = 2 * y[0] - y[1], high = 2 * y[1] - y[0];
      const lines = [{ label: 'measured', y: Float32Array.from({ length: known }, (_, i) => Y[(last.from + i) * S + b]), tone: 'quiet' }, { label: 'learned', y: line((i) => inside(up(q, i, b), [low, high])), tone: 'main' }];
      if (trueWay) lines.push({ label: 'true', y: line((i) => inside(trueWay[i][b], [low, high])), tone: 'good', dash: true });
      return { view: { ...(whole ? { title: 'The last path', x: times, at: times[known - 1], axes: { x: clockName, y: names[b] } } : {}), lines }, end: up(q, times.length - 1, b), truth: trueWay?.[times.length - 1][b], more, over: times[times.length - 1] - times[known - 1] };
    },
    /** Window `i` of the batch as the solver walked it. */
    passed(w, i, pick) { const r = starts[pick[i]]; return { points: Array.from({ length: W + 1 }, (_, p) => place(w.z[p], i, t[r + p])), tone: 'b', label: 'this walk' }; },
    memory: (w) => ({ title: 'Memory in kB', items: [{ label: 'through the solver', value: w.bytes(false) / 1024, tone: 'b' }, { label: 'adjoint equation', value: w.bytes(true) / 1024, tone: 'a' }] }),
    room: params.window,
  };
}

/* ── Training ── */
function* train(input) {
  const { params, way, rng, look, data } = input, P = prepare(input), { net, state: s, Z, starts, W, S } = P, { theta } = s, { rounds, rate } = params;
  if (s.truth && data.hidden) P.hidden = (i) => { const r = data.rows ? data.rows[i] : i; return Array.from(data.hidden.slice(r * S, r * S + S)); };   // the true states, for the pictures only
  const B = Math.min(params.batch, starts.length), every = B === starts.length, chance = rng.fork('windows'), pick = Int32Array.from({ length: B }, (_, i) => i);
  const plan = planOf(s), adjoint = params.gradient === 'adjoint', w = walker(net, SOLVERS[way], B, W, S), batch = batchOf(P, w, pick), grad = new Float64Array(net.size), go = makeOptimiser('adam', { rate }, net.size), old = new Float64Array(net.size);
  // the loss that is shown comes from the same windows every time, or the curve would only show the chance in the batches
  const some = Int32Array.from(someRows(starts.length, 48)), judge = walker(net, SOLVERS[way], some.length, W, S), fair = batchOf(P, judge, some), rowsSeen = someRows(Z.length / S, 1200), seen = new Float64Array(rowsSeen.length * S);
  rowsSeen.forEach((r, i) => { for (let j = 0; j < S; j++) seen[i * S + j] = Z[r * S + j]; });
  fair.fill(); batch.fill();
  const measure = () => { judge.forward(theta, fair.start, fair.length, plan); return fair.loss(); };
  const fixed = net.sizes.slice(1).reduce((a, b) => a + b, 0);  // the fixed numbers b, one for each unit and output
  const first = measure(), paint = look ? painter(P, input) : null, keep = look ? thin(rounds, 90) : null, middle = Math.round(rounds / 2), pieces = Math.max(1, Math.round(6000 / (B * W)));
  let loss = first, last = 0;                            // last: the round that was shown before
  const values = () => ({ loss, ...(s.truth ? { field: fieldError(s, seen, rowsSeen.length) } : {}), ...(way === 'adaptive' ? { asked: judge.asked / W } : {}) });
  const views = (whole) => { const flow = paint.flow(whole); return { flow, ...(whole && s.truth ? { 'flow:truth': paint.truth() } : {}), plane: paint.plane(whole), series: paint.series(whole).view }; };
  const off = () => (s.truth ? ` The field is ${say(100 * fieldError(s, seen, rowsSeen.length))} % off.` : '');
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `${net.size} weights: ${net.size - fixed} begin at random, ${fixed} at 0. Their field makes no sense yet. Walks of ${W} ${W === 1 ? 'point' : 'points'} miss the data by ${say(Math.sqrt(loss))} spreads.`, eq: 'field', put: { z: `${S} ${S === 1 ? 'number' : 'numbers'}` }, values: values(), views: { ...views(true), ...(w.forward(theta, batch.start, batch.length, plan, true) && { 'bars:memory': paint.memory(w) }) } }
    : { phase: 'start', step: 0, of: rounds, values: values() }) return s;

  for (let round = 1; round <= rounds; round++) {
    const close = look && (round <= 2 || round === middle);
    if (!every) pick.set(chance.some(starts.length, B));
    batch.fill();
    w.forward(theta, batch.start, batch.length, plan, !adjoint || close);
    const now = batch.loss();
    let pick1 = null;
    if (close) {
      const kept = paint.memory(w), line = paint.passed(w, 0, pick), end = Math.sqrt([...Array(S).keys()].reduce((m, j) => m + (w.z[W][j] - Z[(starts[pick[0]] + W) * S + j]) ** 2, 0) / S);
      const base = { step: round - 1, of: rounds, values: values() };
      if (yield { ...base, phase: 'solve', say: `From a measured state the solver walks ${W} ${W === 1 ? 'point' : 'points'} ahead. For this it asks the net ${w.asked === 1 ? 'once' : `${w.asked} times`} how fast the state changes.`, eq: way, put: { h: say((batch.length[0] * W) / w.grid.length) }, views: { flow: paint.flow(false, line), 'bars:memory': kept } }) return s;
      if (yield { ...base, phase: 'compare', say: `This walk ends ${say(end)} spreads beside the measured point. The mean squared miss of ${B} ${B === 1 ? 'walk' : 'walks'} is ${say(now)}.`, eq: 'objective', put: { '\\mathcal L': say(now) } }) return s;
      const one = new Float64Array(net.size), two = new Float64Array(net.size), a = Float64Array.from(w.through(theta, one, batch.push)), c = Float64Array.from(w.adjoint(theta, two, batch.push, plan)), mine = adjoint ? c : a, grid = { grid: w.grid };
      let top = 0, apart = 0;
      for (let i = 0; i < one.length; i++) { if (Math.abs(one[i]) > Math.abs(one[top])) top = i; apart += (one[i] - two[i]) ** 2; }
      if (yield { ...base, phase: 'back', say: `The miss is carried back to the start of the walk, ${adjoint ? 'by the adjoint equation' : `through ${w.asked === 1 ? 'the one answer' : `${w.asked} answers`} of the net`}. That keeps ${say(w.bytes(adjoint) / 1024)} kB.`, eq: adjoint ? 'adjoint' : 'through', put: { a: say(mine[0]) } }) return s;
      const at = theta[top], nudge = 1e-5 * Math.max(1, Math.abs(at)), ask = (v) => { theta[top] = v; w.forward(theta, batch.start, batch.length, way === 'adaptive' ? grid : plan); return batch.loss(); }, number = (ask(at + nudge) - ask(at - nudge)) / (2 * nudge);
      theta[top] = at;
      w.forward(theta, batch.start, batch.length, plan, !adjoint);
      if (yield { ...base, phase: 'check', say: `The steepest weight, nudged: the loss changes by ${say(number, 4)} per unit. Through the solver ${say(one[top], 4)}, adjoint ${say(two[top], 4)}.`, eq: 'check', put: { 'dL/dw': say(number, 4), apart: `${say((100 * Math.sqrt(apart)) / (norm(one) || 1))} %` } }) return s;
      if (one[top]) pick1 = { top, at, base };
    }
    grad.fill(0);
    if (adjoint) w.adjoint(theta, grad, batch.push, plan); else w.through(theta, grad, batch.push);
    old.set(theta);
    const eta = schedules.cosine(round - 1, rounds, rate);
    go(theta, grad, eta);
    const lost = !Number.isFinite(norm(theta)) || !Number.isFinite(now);
    if (lost) theta.set(old);
    const over = lost || round === rounds;
    if (pick1 && !lost && (yield { ...pick1.base, phase: 'step', say: `The same weight has the slope ${say(grad[pick1.top])}. With the step of Adam it ${sayPair(pick1.at, theta[pick1.top])}.${round === 1 ? ' The first step is as long as the rate.' : ''}`, eq: 'step', put: { '\\eta_r': say(eta) } })) return s;
    if (look ? !over && !close && !keep(round) : !over && round % pieces !== 0) continue;
    const before = loss;
    loss = measure();
    if (!Number.isFinite(loss)) { theta.set(old); loss = measure(); if (!Number.isFinite(loss)) loss = before; }
    if (!look) { if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: values() }) return s; if (over) break; continue; }
    if (!over) {
      if (yield { phase: 'step', step: round, of: rounds, say: `${round - last > 1 ? `Rounds ${last + 1} to ${round}: each` : `Round ${round}:`} ${B} ${B === 1 ? 'walk' : 'walks'}, one step of Adam. The mean squared miss ${sayPair(before, loss)}.${off()}`, eq: 'step', put: { '\\eta_r': say(eta) }, values: values(), views: views(false) }) return s;
      last = round;
      continue;
    }
    const end = views(false), far = paint.series(false), name = paint.names[paint.b];
    if (yield { phase: 'ahead', step: round, of: rounds, say: `Without data, ${far.more} points beyond the last row. The walk ends at ${name} ${say(far.end)}${far.truth === undefined ? '' : `, the true path at ${say(far.truth)}`}.`, eq: 'solution', put: { T: say(far.over) }, values: values(), views: end }) return s;
    yield { phase: 'done', step: round, of: rounds, say: lost ? 'The steps are too long and the numbers ran away. The last good weights are kept.' : `After ${round} rounds the mean squared miss fell from ${say(first)} to ${say(loss)}.${off()}`, eq: 'objective', put: { '\\mathcal L': say(loss) }, values: values() };
    break;
  }
  return s;
}

/* ── After the training ── */
const predict = (s, X, n) => { const { out, S } = answers(s, X, n); return Float64Array.from({ length: n }, (_, i) => out[i * S] * s.scale[0] + s.mean[0]); };
/** Errors in units of the spread of each state: along whole paths, one point ahead, and of somebody who repeats the last value. */
function score(s, { X, n }) {
  if (!n) return {};
  const { out, Z, t, paths, S } = answers(s, X, n), scores = {};
  let sum = 0;
  for (let i = 0; i < n * S; i++) sum += (out[i] - Z[i]) ** 2;
  scores.rmse = Math.sqrt(sum / (n * S));
  const from = [];
  for (const p of paths) for (let i = p.from + 1; i < p.to; i++) from.push(i);
  const some = Array.from(someRows(from.length, 2000), (k) => from[k]);
  if (some.length) {
    let one = 0, same = 0;
    for (const i of some) { const q = follow(s, Z.slice((i - 1) * S, i * S), [t[i - 1], t[i]]); for (let j = 0; j < S; j++) { one += (q[S + j] - Z[i * S + j]) ** 2; same += (Z[(i - 1) * S + j] - Z[i * S + j]) ** 2; } }
    scores.ahead = Math.sqrt(one / (some.length * S)); scores.naive = Math.sqrt(same / (some.length * S));
  }
  if (s.truth) scores.field = fieldError(s, Z, n);
  return scores;
}

export default {
  slug: 'neural-ode',
  task: 'sequence',
  needs: { y: 'none', rows: [2, 20000], features: [2, 12] },
  whole: true,
  params: [
    { id: 'gradient', label: 'Way back', kind: 'choice', choices: [['solver', 'Through the solver'], ['adjoint', 'Adjoint equation']], def: 'solver', say: 'How the slope of every weight is found. Both are compared in the run.' },
    { id: 'steps', label: 'Steps between two points', sign: 'm', kind: 'whole', min: 1, max: 8, step: 1, def: 1, ways: ['rk4', 'midpoint', 'euler'], say: 'More steps follow the field more closely and cost more questions.' },
    { id: 'tol', label: 'Error allowed in a step', sign: '\\epsilon', kind: 'number', min: 0.00000001, max: 0.1, step: 0.00000001, def: 0.0001, log: true, ways: ['adaptive'], say: 'The solver makes its steps as long as this error permits.' },
    { id: 'window', label: 'Points in a walk', sign: 'W', kind: 'whole', min: 1, max: 40, step: 1, def: 6, say: 'Each walk starts at a measured point and is compared with so many after it.' },
    { id: 'batch', label: 'Walks in a step', sign: 'B', kind: 'whole', min: 1, max: 64, step: 1, def: 24, say: 'So many walks together decide one step of the weights.' },
    { id: 'width', label: 'Units in a layer', kind: 'whole', min: 2, max: 48, step: 1, def: 16, say: 'More units can learn a field with more turns.' },
    { id: 'depth', label: 'Hidden layers', kind: 'whole', min: 1, max: 3, step: 1, def: 2, say: 'Layers of the net that stands for the field.' },
    { id: 'rounds', label: 'Rounds', sign: 'R', kind: 'whole', min: 20, max: 3000, step: 10, def: 500, say: 'How many steps the weights make.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0005, max: 0.1, step: 0.0005, def: 0.03, log: true, say: 'About how far each weight moves in one step. It falls to 0 along a cosine.' },
    { id: 'clock', label: 'The first column is the time', kind: 'switch', def: true, say: 'A new path begins where the time jumps back. Off: one row is one unit of time.' },
  ],
  ways: [
    { id: 'rk4', label: 'Runge-Kutta 4', say: 'Four questions to the net for each step.' },
    { id: 'midpoint', label: 'Midpoint', say: 'Two questions: one at the start, one in the middle.' },
    { id: 'euler', label: 'Euler', say: 'One question, and straight on in this direction.' },
    { id: 'adaptive', label: 'Adaptive (Dormand-Prince)', say: 'Measures its own error and chooses how long each step is.' },
  ],
  where: ['browser', 'server'],
  scoreNames: {
    rmse: { label: 'Error along the path, in spreads', better: 'down', form: 'number' },
    ahead: { label: 'Error one point ahead, in spreads', better: 'down', form: 'number' },
    naive: { label: 'Error of repeating the last point, in spreads', better: 'down', form: 'number' },
    field: { label: 'Error of the learned field', better: 'down', form: 'percent' },
  },
  cost({ n, d, params, way, look }) {
    const S = params.clock ? d - 1 : d, sizes = layersOf(S, params, S), count = countOf(sizes), units = sizes.reduce((a, b) => a + b, 0), W = Math.min(params.window, n - 1), B = Math.min(params.batch, n);
    const K = SOLVERS[way].b.length, asked = W * (way === 'adaptive' ? K * Math.min(12, 1 + 0.06 * params.tol ** -0.2) : K * params.steps), once = (count * 1.6 + units * 30 + 60) * (way === 'adaptive' ? 0.2 : 0.3), backs = params.gradient === 'adjoint' ? 3.2 : 1.8;
    const seen = look ? 100 * (2000 * once + 1200 * once * 2 * K * params.steps) : 0, looks = params.rounds * B * W / 6000 * (Math.min(n, 1200) * once + 48 * asked * once);
    return { ops: params.rounds * (B * asked * once * (1 + backs) + asked * 900 + 30 * count) + looks + n * once * 8 * K * params.steps + seen + 1e7, bytes: 8 * (n * (3 * S + 2) + (B * (params.gradient === 'adjoint' && !look ? 3 * K : asked) + 48 * K) * (units + 2 * S) + 12 * count) + 4e6 + (look ? 1.5e7 : 0) };
  },
  grads(input) {
    const P = prepare({ ...input, params: { ...input.params, width: 6, depth: 2, window: Math.min(4, input.params.window) } }), { net, state, starts, W, S } = P, pick = Int32Array.from(someRows(starts.length, 6)), list = [];
    const part = (name, solver, plan, adjoint) => {
      const w = walker(net, solver, pick.length, W, S), batch = batchOf(P, w, pick), fixed = plan.tol ? (batch.fill(), w.forward(state.theta, batch.start, batch.length, plan), { grid: w.grid }) : plan;      // the lengths of the steps are not differentiated
      batch.fill();
      list.push({ name, start: state.theta, f(theta, grad) { w.forward(theta, batch.start, batch.length, fixed, true); grad.fill(0); if (adjoint) w.adjoint(theta, grad, batch.push, fixed); else w.through(theta, grad, batch.push); return batch.loss(); } });
    };
    part('through the solver', SOLVERS[input.way], input.way === 'adaptive' ? { tol: 1e-3 } : { each: 2 }, false);
    if (input.way === 'rk4') part('by the adjoint equation, with short steps', SOLVERS.rk4, { each: 64 }, true);
    return list;
  },
  train,
  predict,
  score,
  ask: [{
    id: 'start', title: 'Start somewhere else', button: 'Walk', say: 'Choose a state in spreads from the mean, and how long to follow the learned field.',
    fields: [
      { id: 'a', label: 'First state', kind: 'number', min: -2, max: 2, step: 0.1, def: 1, say: 'In spreads from the mean of this column.' },
      { id: 'b', label: 'Second state', kind: 'number', min: -2, max: 2, step: 0.1, def: 0, say: 'The same for the second column. All others stay at their mean.' },
      { id: 'points', label: 'Points', kind: 'whole', min: 5, max: 200, step: 5, def: 60, say: 'How many points the walk has, as far apart as the rows.' },
    ],
    answer(s, { a, b, points }) {
      const { S, mean, scale, truth, pace } = s, start = new Float64Array(S), times = Float64Array.from({ length: points + 1 }, (_, i) => i * s.unit);
      start[0] = a; if (S > 1) start[1] = b;
      const q = follow(s, start, times), real = (i, j) => q[i * S + j] * scale[j] + mean[j], two = Math.min(1, S - 1);
      const right = truth ? rk4((z, _, out) => { const g = TRUTH[truth.field](truth, z); out[0] = g[0]; out[1] = g[1]; }, [real(0, 0), real(0, 1)], times[points], points * 8).filter((_, i) => i % 8 === 0) : null;
      const walk = Array.from({ length: points + 1 }, (_, i) => [S > 1 ? real(i, 0) : times[i], real(i, two)]), box = fitTo(right ? [walk, right.map((z) => [z[0], z[1]])] : walk, { air: 0.15 }), x = [box.x0, box.x1], y = [box.y0, box.y1], Z = new Float64Array(165 * S);
      for (let i = 0; i < 165; i++) { if (S > 1) Z[i * S] = (x[0] + (((i % 15) + 0.5) / 15) * (x[1] - x[0]) - mean[0]) / scale[0]; Z[i * S + two] = (y[0] + ((Math.floor(i / 15) + 0.5) / 11) * (y[1] - y[0]) - mean[two]) / scale[two]; }
      const f = speeds(s, Z, 165), arrows = { w: 15, h: 11, dx: Float32Array.from({ length: 165 }, (_, i) => (S > 1 ? f[i * S] * pace * scale[0] : 1)), dy: Float32Array.from({ length: 165 }, (_, i) => f[i * S + two] * pace * scale[two]) };
      const end = Array.from({ length: S }, (_, j) => say(real(points, j))).join(', ');
      return {
        text: `After ${say(times[points])} units of time the learned field leads to ${end}.${right ? ` The true one leads to ${say(right[points][0])}, ${say(right[points][1])}.` : ''}`,
        views: { flow: { x, y, axes: { x: S > 1 ? 'first state' : 'time', y: S > 1 ? 'second state' : 'state' }, arrows, at: walk[0], paths: [...(right ? [{ points: right.map((z) => [z[0], z[1]]), tone: 'good', label: 'true path', dash: true }] : []), { points: walk, tone: 'main', label: 'learned path' }] } },
      };
    },
  }],
  save: (s) => ({ ...s, mean: Array.from(s.mean), scale: Array.from(s.scale), theta: Array.from(s.theta), ...(s.end && { end: { t: s.end.t, z: Array.from(s.end.z) } }) }),
  load: revive,
};
