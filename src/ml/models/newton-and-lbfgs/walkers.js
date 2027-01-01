// The numbers of the lesson: losses with gradient, Hessian and the Gauss-Newton matrix, two ways to find a step length, and six walkers.
import { backward, cholesky, dot, forward, solve } from '../../core/linalg.js';
import { greatest } from '../../core/optim.js';
import { landscape } from '../_landscapes/landscapes.js';

/* ── The losses ── */

// Each loss written as half a sum of squares, ½Σr². What is given is JᵀJ, with J the derivatives of the r: [aa, ab, bb].
const SQUARES = {
  bowl: () => [1, 0, 1],
  valley: (a, b, { stretch }) => [1, 0, stretch],
  rosenbrock: (a) => [2 + 800 * a * a, -400 * a, 200],                          // r = √2(1 − a), √200(b − a²)
  saddle: (a, b) => [1, 0, 2 * b * b],                                          // r = a, (b² − 1)/√2
  rough: (a, b) => [0.2 + 4 * Math.cos(2 * a) ** 2, 0, 0.2 + 4 * Math.cos(2 * b) ** 2], // r = a/√5, sin 2a, and the same for b
  network: (a, b, { data: { x }, n }) => {                                      // r = (b·tanh(a·x) − y)/√n
    const s = [0, 0, 0];
    for (let i = 0; i < n; i++) { const h = Math.tanh(a * x[i]), u = b * (1 - h * h) * x[i]; s[0] += u * u / n; s[1] += u * h / n; s[2] += h * h / n; }
    return s;
  },
};

/** The chain: Σ 100(θᵢ₊₁ − θᵢ²)² + (1 − θᵢ)² over n weights, Rosenbrock's valley again and again. */
function chain(n) {
  const start = new Float64Array(n).fill(0.5), slice = (a, b) => 100 * (b - a * a) ** 2 + (1 - a) ** 2 + 100 * (1 - b * b) ** 2 + (1 - b) ** 2;
  const bend = (theta, H, whole) => {
    H.fill(0);
    for (let i = 0; i < n - 1; i++) {
      const a = theta[i], e = theta[i + 1] - a * a;
      H[i * n + i] += 2 + 800 * a * a - (whole ? 400 * e : 0); H[i * n + i + 1] -= 400 * a; H[(i + 1) * n + i] -= 400 * a; H[(i + 1) * n + i + 1] += 200;
    }
  };
  return {
    n, start, least: 0, goal: new Float64Array(n).fill(1),
    fg(theta, grad) {
      let s = 0;
      grad.fill(0);
      for (let i = 0; i < n - 1; i++) { const a = theta[i], e = theta[i + 1] - a * a; s += 100 * e * e + (1 - a) ** 2; grad[i] += -400 * a * e - 2 * (1 - a); grad[i + 1] += 200 * e; }
      return s;
    },
    hess: (theta, H) => bend(theta, H, true), gauss: (theta, H) => bend(theta, H, false),
    // the picture: the first two weights, all others at their best value 1
    land: {
      id: 'chain', label: `The first two of ${n} weights`, x: [-2, 2], y: [-1, 2], axes: { x: 'weight 1', y: 'weight 2' }, start: [start[0], start[1]], log: true, even: false, least: 0, goals: [{ at: [1, 1], value: 0, kind: 'lowest' }],
      f: slice, height: (v) => Math.log10(1e-3 + Math.max(0, v)) + 3,
      slope: (a, b) => { const e = b - a * a, c = 1 - b * b; return [-400 * a * e - 2 * (1 - a), 200 * e - 400 * b * c - 2 * (1 - b)]; },
      bend: (a, b) => [2 + 1200 * a * a - 400 * b, -400 * a, 202 + 1200 * b * b - 400],
    },
  };
}

/** A loss by its id: { n, start, least, goal, land, fg(θ, grad), hess(θ, H), gauss(θ, H) }. */
export function lossOf({ land: id, size, stretch }) {
  if (id === 'chain') return chain(size);
  const land = landscape(id, { stretch }), put = ([aa, ab, bb], H) => { H[0] = aa; H[1] = H[2] = ab; H[3] = bb; }, extra = { stretch, data: land.data, n: land.rows };
  const squares = SQUARES[id] ?? land.bend;                                     // a model that is linear in its weights: JᵀJ is the Hessian itself
  return { n: 2, start: Float64Array.from(land.start), least: land.least, goal: null, land, fg: land.fg, hess: (t, H) => put(land.bend(t[0], t[1]), H), gauss: (t, H) => put(squares(t[0], t[1], extra), H) };
}

/* ── The length of a step ── */

/** Halves t until the loss falls by at least a ten thousandth of what the slope promises (Armijo). at(t) → { f, g, slope }. */
export function halve(at, f, slope, t = 1) {
  const tried = [];
  for (let k = 0; k < 50; k++, t /= 2) { const p = at(t); tried.push([t, p.f]); if (p.f <= f + 1e-4 * t * slope) return { ...p, t, tried }; }
  return { t: 0, tried };
}

// the lowest point of the cubic through two places with their slopes
function cubic(t1, f1, s1, t2, f2, s2, low = Math.min(t1, t2), high = Math.max(t1, t2)) {
  const d1 = s1 + s2 - (3 * (f1 - f2)) / (t1 - t2), q = d1 * d1 - s1 * s2;
  if (!(q >= 0)) return (low + high) / 2;
  const d2 = Math.sqrt(q), t = t1 <= t2 ? t2 - (t2 - t1) * ((s2 + d2 - d1) / (s2 - s1 + 2 * d2)) : t1 - (t1 - t2) * ((s1 + d2 - d1) / (s1 - s2 + 2 * d2));
  return Number.isNaN(t) ? (low + high) / 2 : Math.min(Math.max(t, low), high);
}
/** A step length for the strong Wolfe conditions, trial by trial as torch.optim.LBFGS does it. */
export function wolfe(at, f, slope, t, { size, c1 = 1e-4, c2 = 0.9, most = 25 }) {
  const tried = [], look = (v) => { const p = at(v); tried.push([v, p.f]); return { ...p, t: v }; }, zero = { t: 0, f, slope };
  let now = look(t), last = zero, ends = null, k = 0;
  for (; k < most; k++) {
    if (now.f > f + c1 * now.t * slope || (k > 1 && now.f >= last.f)) { ends = [last, now]; break; }
    if (Math.abs(now.slope) <= -c2 * slope) return { ...now, tried };
    if (now.slope >= 0) { ends = [last, now]; break; }
    const next = cubic(last.t, last.f, last.slope, now.t, now.f, now.slope, now.t + 0.01 * (now.t - last.t), now.t * 10);
    last = now; now = look(next);
  }
  ends ??= [zero, now];
  let [low, high] = ends[0].f <= ends[1].f ? [0, 1] : [1, 0], stuck = false;
  for (; k < most; k++) {
    const [p, q] = ends, a = Math.min(p.t, q.t), b = Math.max(p.t, q.t), air = 0.1 * (b - a);
    if ((b - a) * size < 1e-9) break;
    let v = cubic(p.t, p.f, p.slope, q.t, q.f, q.slope);
    if (Math.min(b - v, v - a) < air) { if (stuck || v >= b || v <= a) { v = Math.abs(v - b) < Math.abs(v - a) ? b - air : a + air; stuck = false; } else stuck = true; } else stuck = false;
    now = look(v);
    if (now.f > f + c1 * v * slope || now.f >= ends[low].f) { ends[high] = now; [low, high] = ends[0].f <= ends[1].f ? [0, 1] : [1, 0]; } else {
      const fits = Math.abs(now.slope) <= -c2 * slope;
      if (!fits && now.slope * (ends[high].t - ends[low].t) >= 0) ends[high] = ends[low];
      ends[low] = now;
      if (fits) break;
    }
  }
  return ends[low].g ? { ...ends[low], tried } : { t: 0, tried };
}

/** H⁻¹v from the last pairs s, y alone (the two-loop recursion). */
export function twoLoops(pairs, v, trace = null) {
  const q = Float64Array.from(v), n = q.length, alpha = [];
  for (let k = pairs.length - 1; k >= 0; k--) { const { s, y, r } = pairs[k]; alpha[k] = r * dot(s, q); for (let i = 0; i < n; i++) q[i] -= alpha[k] * y[i]; }
  if (pairs.length) { const { y, r } = pairs[pairs.length - 1], scale = 1 / (r * dot(y, y)); for (let i = 0; i < n; i++) q[i] *= scale; }
  for (let k = 0; k < pairs.length; k++) { const { s, y, r } = pairs[k], beta = r * dot(y, q); for (let i = 0; i < n; i++) q[i] += (alpha[k] - beta) * s[i]; }
  if (trace) trace.alpha = alpha;
  return q;
}
/** BFGS: the new estimate of H⁻¹, in place, that turns y into s. */
export function bfgs(H, s, y, r, n) {
  const u = new Float64Array(n);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) u[i] += H[i * n + j] * y[j];
  const c = r * (1 + r * dot(y, u));
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) H[i * n + j] += c * s[i] * s[j] - r * (u[i] * s[j] + s[i] * u[j]);
}

/** Cholesky of A + τI with the smallest τ of a doubling row for which the ground bends upwards in every direction. */
function upward(A, n) {
  let L = cholesky(A, n), shift = 0, low = Infinity, big = 0;
  if (L) return { L, shift };
  for (let i = 0; i < n; i++) { low = Math.min(low, A[i * n + i]); for (let j = 0; j < n; j++) big = Math.max(big, Math.abs(A[i * n + j])); }
  const add = 1e-3 * (big || 1), B = Float64Array.from(A);
  shift = low > 0 ? add : add - low;
  for (let k = 0; k < 60; k++, shift *= 2) { for (let i = 0; i < n; i++) B[i * n + i] = A[i * n + i] + shift; L = cholesky(B, n); if (L) return { L, shift }; }
  return { L: null, shift };
}

/* ── The walkers ── */

/**
 * A walker of one way: { theta, value, grad, evals, rounds, over, lost, move() }. move() makes one whole round and gives what happened in it:
 * { dir, slope, t, tried, shift, s, y, sy, kept }. over: null | 'flat' (the slope is zero, or as small as 64 bits can tell) | 'stuck' (no step makes it lower) | 'flew' (not a number any more).
 */
export function makeWalker(way, loss, { memory = 5 } = {}) {
  const { n, fg } = loss, M = new Float64Array(n * n), H = way === 'bfgs' ? M : null, pairs = [];
  const w = { way, theta: Float64Array.from(loss.start), grad: new Float64Array(n), value: 0, evals: 1, rounds: 0, over: null, time: 0, M, pairs, move, guess };
  let last = 0.001, first = 0;
  if (H) for (let i = 0; i < n; i++) H[i * n + i] = 1;
  w.value = fg(w.theta, w.grad);
  first = greatest(w.grad);
  if (first <= 1e-10) w.over = 'flat';
  return w;

  function move() {
    const { theta, grad } = w, out = { shift: 0, tried: [] }, place = new Float64Array(n);
    let dir = Float64Array.from(grad, (v) => -v);
    w.rounds++;
    if (way === 'newton') {
      loss.hess(theta, M);
      dir = solve(M, dir, n);
      if (!dir) { w.over = 'stuck'; return out; }
    } else if (way === 'damped' || way === 'gauss') {
      if (way === 'damped') loss.hess(theta, M); else loss.gauss(theta, M);
      const { L, shift } = upward(M, n);
      out.shift = shift;
      if (L) dir = backward(L, forward(L, dir, n), n);
    } else if (way === 'bfgs') {
      const g = dir;
      dir = new Float64Array(n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) dir[i] += H[i * n + j] * g[j];
    } else if (way === 'lbfgs') dir = twoLoops(pairs, dir, out);
    let slope = dot(grad, dir);
    const at = (t) => { for (let i = 0; i < n; i++) place[i] = theta[i] + t * dir[i]; const g = new Float64Array(n), f = fg(place, g); w.evals++; return { f: Number.isFinite(f) ? f : Infinity, g, slope: dot(g, dir) }; };
    let found;
    if (way === 'newton') { found = { ...at(1), t: 1 }; if (found.f === Infinity) { w.over = 'flew'; return { ...out, dir, slope }; } } else {
      if (!(slope < 0)) { dir = Float64Array.from(grad, (v) => -v); slope = -dot(grad, grad); pairs.length = 0; }
      if (way === 'bfgs' || way === 'lbfgs') { let sum = 0; for (let i = 0; i < n; i++) sum += Math.abs(grad[i]); found = wolfe(at, w.value, slope, w.rounds === 1 ? Math.min(1, 1 / sum) : 1, { size: greatest(dir) }); }
      else found = halve(at, w.value, slope, way === 'plain' ? 4 * last : 1);
    }
    Object.assign(out, { dir, slope, t: found.t, tried: found.tried ?? [] });
    if (!(found.t > 0) || (way !== 'newton' && found.f >= w.value && greatest(found.g) >= greatest(grad))) { w.over = greatest(grad) <= 1e-7 * (1 + first) ? 'flat' : 'stuck'; out.t = 0; return out; }
    last = found.t;
    const s = Float64Array.from(dir, (v) => v * found.t), y = Float64Array.from(found.g, (v, i) => v - grad[i]), sy = dot(s, y);
    for (let i = 0; i < n; i++) theta[i] += s[i];
    Object.assign(out, { s, y, sy, kept: sy > 1e-10 });
    if (way === 'lbfgs' && out.kept) { pairs.push({ s, y, r: 1 / sy }); if (pairs.length > memory) pairs.shift(); }
    if (way === 'bfgs' && out.kept) { if (w.rounds === 1) { const scale = sy / dot(y, y); for (let i = 0; i < n; i++) H[i * n + i] = scale; } bfgs(H, s, y, 1 / sy, n); }
    w.grad = found.g; w.value = found.f; w.time += found.t;
    if (greatest(w.grad) <= 1e-10) w.over = 'flat';
    return out;
  }
  /** H⁻¹v as this walker sees it now: what turns a slope into a step. */
  function guess(v) {
    if (way === 'plain') return v;
    if (way === 'lbfgs') return twoLoops(pairs, v);
    if (way === 'bfgs') { const out = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) out[i] += H[i * n + j] * v[j]; return out; }
    return v;
  }
}
