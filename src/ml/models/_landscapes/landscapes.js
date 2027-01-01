// The ground that the lessons about training walk on: losses of two parameters a and b, each with its gradient and its Hessian.
// Five are made by hand to have one trouble each, four are the real losses of small models on 40 penguins.
//
//   const land = landscape('valley', { stretch: 25 })
//   land.f(a, b)        the loss                       land.slope(a, b)  [∂f/∂a, ∂f/∂b]        land.bend(a, b)  [f_aa, f_ab, f_bb]
//   land.fg(θ, grad)    loss, fills the gradient       land.fgh(θ, grad, hess)  also the 2 × 2 Hessian (for lbfgs and newton of core)
//   land.part(θ, grad, rows)   loss and gradient of these rows only (null: all). Every landscape has land.rows of them, and the mean
//                       over all rows is exactly f. The real ones have a row for each penguin. In the others each row pulls in a
//                       direction of its own, and the pulls add up to zero.
//   land.spread(a, b)   [s_aa, s_ab, s_bb], the covariance Σ of the gradients of single rows
//   id label about tex axes { x, y } · x, y: the ranges of the picture · start · goals [{ at, value, kind: 'lowest' | 'valley' | 'saddle' }]
//   least: the value of the lowest place · even: the Hessian is the same everywhere (then `flowAt` is exact) · height(v): what a picture shows
import { flowOf, surfaceOf } from '../../core/fit.js';
import { makeRng } from '../../core/rng.js';

/** Every 8th of the Palmer penguins (Horst, Hill and Gorman, CC0): flipper and bill in mm, body mass in g, 1 for a Gentoo. */
export const PENGUINS = {
  flipper: [193, 195, 180, 188, 195, 186, 181, 195, 195, 193, 205, 192, 181, 188, 186, 193, 187, 193, 210, 213, 213, 209, 208, 225, 208, 219, 217, 221, 218, 203, 219, 230, 193, 193, 190, 200, 199, 196, 201, 194],
  mass: [3450, 3450, 3800, 3300, 3900, 3500, 2850, 3350, 4250, 4200, 4300, 4100, 3175, 2900, 3050, 3500, 3475, 3750, 4550, 5850, 4400, 4700, 5350, 5400, 4300, 4700, 5200, 5450, 4950, 4625, 5500, 5850, 3650, 3800, 3450, 3400, 3900, 3500, 3950, 3525],
  bill: [36.7, 38.7, 38.8, 39.5, 40.8, 39.6, 36.5, 35.5, 42.8, 35.1, 41.1, 43.2, 38.1, 38.6, 35.2, 36.8, 40.6, 37.8, 46.5, 48.4, 46.5, 42.8, 48.7, 50.5, 43.8, 45.8, 46.5, 52.5, 47.5, 48.4, 53.4, 55.1, 51.3, 46.6, 46.4, 50.5, 47.5, 45.5, 51.4, 45.6],
  gentoo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
};
const scaled = (v) => { const n = v.length, m = v.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / n); return v.map((q) => (q - m) / s); };

/** Eigenvalues and directions of [[aa, ab], [ab, bb]], the greatest first: { values: [λ₁, λ₂], vectors: [[…], […]] }. */
export function eig2([aa, ab, bb]) {
  const mid = (aa + bb) / 2, half = Math.hypot((aa - bb) / 2, ab), big = mid + half, small = mid >= 0 && big !== 0 ? (aa * bb - ab * ab) / big : mid - half;
  if (half === 0) return { values: [mid, mid], vectors: [[1, 0], [0, 1]] };
  let u = aa >= bb ? [big - bb, ab] : [ab, big - aa];
  const l = Math.hypot(u[0], u[1]);
  u = [u[0] / l, u[1] / l];
  return { values: [big, mid >= 0 ? small : mid - half], vectors: [u, [-u[1], u[0]]] };
}

// 64 pulls with mean 0 and covariance 1 in every direction: what makes the rows of a made landscape differ
let pulls = null;
function pull() {
  if (pulls) return pulls;
  const n = 64, rng = makeRng('pulls'), P = Float64Array.from({ length: 2 * n }, () => rng.normal()), m = [0, 0], C = [0, 0, 0];
  for (let i = 0; i < 2 * n; i++) m[i % 2] += P[i] / n;
  for (let i = 0; i < 2 * n; i++) P[i] -= m[i % 2];
  for (let i = 0; i < n; i++) { const u = P[2 * i], v = P[2 * i + 1]; C[0] += u * u / n; C[1] += u * v / n; C[2] += v * v / n; }
  const l0 = Math.sqrt(C[0]), l1 = C[1] / l0, l2 = Math.sqrt(C[2] - l1 * l1);
  for (let i = 0; i < n; i++) { const u = P[2 * i] / l0; P[2 * i + 1] = (P[2 * i + 1] - l1 * u) / l2; P[2 * i] = u; }
  return (pulls = P);
}

/* ── the made ones: value, gradient and Hessian in closed form ── */
const MADE = {
  bowl: () => ({
    label: 'Round bowl', about: 'Equally steep in every direction. The gradient points straight at the lowest place.',
    tex: String.raw`\tfrac12\left(a^2 + b^2\right)`, x: [-3, 3], y: [-2.25, 2.25], start: [-2.4, 1.6], even: true, noise: 0.6,
    f: (a, b) => (a * a + b * b) / 2, slope: (a, b) => [a, b], bend: () => [1, 0, 1], goals: [[0, 0, 'lowest']],
  }),
  valley: ({ stretch = 25 }) => ({
    label: 'Long valley', about: `Across the valley the ground bends ${stretch} times as much as along it.`,
    tex: String.raw`\tfrac12\left(a^2 + \kappa\,b^2\right)`, x: [-3, 3], y: [-2.25, 2.25], start: [-2.6, 1.2], even: true, noise: 1.5, log: true,
    f: (a, b) => (a * a + stretch * b * b) / 2, slope: (a, b) => [a, stretch * b], bend: () => [1, 0, stretch], goals: [[0, 0, 'lowest']],
  }),
  rosenbrock: () => ({
    label: 'Rosenbrock', about: 'A narrow valley that bends. Its floor is almost flat, its walls are steep.',
    tex: String.raw`(1 - a)^2 + 100\left(b - a^2\right)^2`, x: [-2, 2], y: [-1, 3], start: [-1.2, 1], noise: 2, log: true,
    f: (a, b) => (1 - a) ** 2 + 100 * (b - a * a) ** 2,
    slope: (a, b) => { const e = b - a * a; return [-2 * (1 - a) - 400 * a * e, 200 * e]; },
    bend: (a, b) => [2 - 400 * b + 1200 * a * a, -400 * a, 200], goals: [[1, 1, 'lowest']],
  }),
  valleys: () => ({
    label: 'Two valleys', about: 'Two low places of different depth with a ridge between them. The start decides which one is found.',
    tex: String.raw`\tfrac14 a^4 - \tfrac12 a^2 + \tfrac15 a + \left(b - \tfrac12 a\right)^2`, x: [-2, 2], y: [-1.5, 1.5], start: [1.7, -0.9], noise: 0.6,
    f: (a, b) => a ** 4 / 4 - a * a / 2 + a / 5 + (b - a / 2) ** 2,
    slope: (a, b) => { const e = b - a / 2; return [a ** 3 - a + 0.2 - e, 2 * e]; },
    bend: (a) => [3 * a * a - 0.5, -1, 2], goals: [[-1.1, -0.55, 'lowest'], [0.88, 0.44, 'valley'], [0.21, 0.1, 'saddle']],
  }),
  saddle: () => ({
    label: 'Saddle', about: 'In the middle the ground is flat, but it is not a low place: it falls away to both sides.',
    tex: String.raw`\tfrac12 a^2 - \tfrac12 b^2 + \tfrac14 b^4 + \tfrac14`, x: [-2, 2], y: [-1.5, 1.5], start: [-1.7, 0.01], noise: 0.3,
    f: (a, b) => (a * a - b * b) / 2 + b ** 4 / 4 + 0.25,
    slope: (a, b) => [a, b ** 3 - b], bend: (a, b) => [1, 0, 3 * b * b - 1], goals: [[0, 1, 'lowest'], [0, -1, 'lowest'], [0, 0, 'saddle']],
  }),
  rough: () => ({
    label: 'Rough ground', about: 'A wide bowl full of small hollows. In each of them the gradient is zero.',
    tex: String.raw`\tfrac1{10}\left(a^2 + b^2\right) + \tfrac14\left(2 - \cos 4a - \cos 4b\right)`, x: [-3.2, 3.2], y: [-2.4, 2.4], start: [-2.7, 1.9], noise: 1.5,
    f: (a, b) => (a * a + b * b) / 10 + (2 - Math.cos(4 * a) - Math.cos(4 * b)) / 4,
    slope: (a, b) => [a / 5 + Math.sin(4 * a), b / 5 + Math.sin(4 * b)],
    bend: (a, b) => [0.2 + 4 * Math.cos(4 * a), 0, 0.2 + 4 * Math.cos(4 * b)], goals: [[0, 0, 'lowest']],
  }),
};

/* ── the real ones: one loss for each penguin, l(a, b; x, y), with its first and second derivatives ── */
const line = (x, y) => ({
  x, y, one: (a, b, u, t) => { const e = a * u + b - t; return [e * e / 2, e * u, e, u * u, u, 1]; }, even: true,
  tex: String.raw`\frac1{2n}\sum_{i=1}^{n}\left(a\,x_i + b - y_i\right)^2`,
});
const REAL = {
  regression: () => ({
    label: 'Regression, scaled', about: 'Body mass of 40 penguins from the length of their flippers. The column was brought to mean 0 and deviation 1.',
    ...line(scaled(PENGUINS.flipper), PENGUINS.mass.map((m) => m / 1000)), axes: { x: 'weight of the flipper, scaled', y: 'b' },
    start: [-1.6, 1.4], view: { x: [-2.2, 3.4], y: [1, 7] }, near: [0.7, 4.1], goals: ['lowest'],
  }),
  'regression-raw': () => ({
    label: 'Regression, as it came', about: 'The same penguins with the flipper in decimetres and no scaling. Weight and b can replace each other, so a long valley appears.',
    ...line(PENGUINS.flipper.map((m) => m / 100), PENGUINS.mass.map((m) => m / 1000)), axes: { x: 'weight of the flipper, kg per dm', y: 'b' },
    start: [0, 0], view: { x: [-1, 7.5], y: [-9.5, 4] }, near: [5.5, -6.9], log: true, goals: ['lowest'],
  }),
  logistic: () => ({
    label: 'Yes or no', about: 'The log loss of logistic regression: is this penguin a Gentoo, judged by its bill? Convex, but not a parabola.',
    x: scaled(PENGUINS.bill), y: PENGUINS.gentoo, tex: String.raw`\frac1n\sum_{i=1}^{n}\left[\ln\!\left(1 + e^{\,a x_i + b}\right) - y_i\,(a\,x_i + b)\right]`,
    one: (a, b, u, t) => { const s = a * u + b, p = 1 / (1 + Math.exp(-s)), q = p * (1 - p); return [(s > 0 ? s + Math.log1p(Math.exp(-s)) : Math.log1p(Math.exp(s))) - t * s, (p - t) * u, p - t, q * u * u, q * u, q]; },
    axes: { x: 'weight of the bill, scaled', y: 'b' }, start: [-2.4, 2.2], view: { x: [-3, 5], y: [-3.5, 2.5] }, near: [1.71, -0.98], goals: ['lowest'],
  }),
  network: () => ({
    label: 'Smallest network', about: 'One neuron: body mass = b · tanh(a · flipper), both scaled. Two equal valleys and a saddle at the usual start, zero.',
    x: scaled(PENGUINS.flipper), y: scaled(PENGUINS.mass), tex: String.raw`\frac1{2n}\sum_{i=1}^{n}\left(b\,\tanh(a\,x_i) - y_i\right)^2`,
    one: (a, b, u, t) => { const h = Math.tanh(a * u), k = (1 - h * h) * u, e = b * h - t, ea = b * k; return [e * e / 2, e * ea, e * h, ea * ea - 2 * e * b * h * k * u, ea * h + e * k, h * h]; },
    axes: { x: 'weight into the neuron, a', y: 'weight out of it, b' }, start: [-1.5, 2.2], view: { x: [-2, 2], y: [-3.4, 3.4] },
    nears: [[0.432, 2.334, 'lowest'], [-0.432, -2.334, 'lowest'], [0, 0, 'saddle']], goals: ['lowest', 'lowest', 'saddle'],
  }),
};

/** All landscapes as [id, label], for a setting of the kind `choice`. choices('bowl', 'valley') gives only these, in this order. */
export const IDS = [...Object.keys(MADE), ...Object.keys(REAL)];
export const choices = (...ids) => (ids.length ? ids : IDS).map((id) => [id, (MADE[id] ?? REAL[id])({}).label]);

const made = new Map();
/** landscape(id, { stretch }) as described above. stretch: κ of the valley, 25 when left out. The same object each time. */
export function landscape(id, { stretch } = {}) {
  const key = id === 'valley' ? `${id}/${stretch ?? 25}` : id;
  if (!made.has(key)) {
    if (!MADE[id] && !REAL[id]) throw new Error(`There is no landscape called ${id}`);
    if (made.size > 40) made.clear();
    made.set(key, build(id, MADE[id] ? fromHand(MADE[id]({ stretch: stretch ?? 25 })) : fromRows(REAL[id]())));
  }
  return made.get(key);
}

function fromHand(m) {
  const P = pull(), n = P.length / 2, s2 = m.noise * m.noise;
  return {
    axes: { x: 'a', y: 'b' }, ...m, n, goals: m.goals.map(([a, b, kind]) => ({ at: [a, b], kind })),
    part(theta, grad, rows) {
      const [a, b] = theta, g = m.slope(a, b);
      let u = 0, v = 0;
      if (rows) { for (let i = 0; i < rows.length; i++) { u += P[2 * rows[i]]; v += P[2 * rows[i] + 1]; } u *= m.noise / rows.length; v *= m.noise / rows.length; }
      grad[0] = g[0] + u; grad[1] = g[1] + v;
      return m.f(a, b) + u * a + v * b;
    },
    spread: () => [s2, 0, s2],
  };
}

function fromRows(m) {
  const { x, y, one } = m, n = x.length, { view, near, nears, ...rest } = m;
  // for a straight line the slope is linear in (a, b) and the spread a polynomial of degree 2: a few sums over the rows, made once
  const quick = m.even ? moments(x, y) : null;
  const sums = (a, b) => { const s = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < n; i++) { const q = one(a, b, x[i], y[i]); for (let k = 0; k < 6; k++) s[k] += q[k] / n; } return s; };
  return {
    ...rest, n, x: view.x, y: view.y, data: { x, y }, goals: (nears ?? [near]).map(([a, b], i) => ({ at: [a, b], kind: m.goals[i] })),
    f: (a, b) => { let s = 0; for (let i = 0; i < n; i++) s += one(a, b, x[i], y[i])[0]; return s / n; },
    slope: quick ? quick.slope : (a, b) => sums(a, b).slice(1, 3), bend: quick ? () => [...quick.bend] : (a, b) => sums(a, b).slice(3),
    part(theta, grad, rows) {
      const [a, b] = theta, k = rows ? rows.length : n;
      let s = 0, u = 0, v = 0;
      for (let i = 0; i < k; i++) { const r = rows ? rows[i] : i, q = one(a, b, x[r], y[r]); s += q[0]; u += q[1]; v += q[2]; }
      grad[0] = u / k; grad[1] = v / k;
      return s / k;
    },
    spread: quick ? quick.spread : (a, b) => {
      let u = 0, v = 0, uu = 0, uv = 0, vv = 0;
      for (let i = 0; i < n; i++) { const [, p, q] = one(a, b, x[i], y[i]); u += p / n; v += q / n; uu += p * p / n; uv += p * q / n; vv += q * q / n; }
      return [uu - u * u, uv - u * v, vv - v * v];
    },
  };
}
function moments(x, y) {
  const n = x.length, M = Array.from({ length: 5 }, () => [0, 0, 0]);               // M[i][j] = mean of xⁱ·yʲ
  for (let r = 0; r < n; r++) for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) M[i][j] += (x[r] ** i * y[r] ** j) / n;
  const slope = (a, b) => [a * M[2][0] + b * M[1][0] - M[1][1], a * M[1][0] + b - M[0][1]];
  // the mean of e²·xᵏ with e = a·x + b − y
  const square = (a, b, k) => a * a * M[k + 2][0] + b * b * M[k][0] + M[k][2] + 2 * (a * b * M[k + 1][0] - a * M[k + 1][1] - b * M[k][1]);
  return { slope, bend: [M[2][0], M[1][0], 1], spread(a, b) { const [u, v] = slope(a, b); return [square(a, b, 2) - u * u, square(a, b, 1) - u * v, square(a, b, 0) - v * v]; } };
}

function build(id, m) {
  const { one, noise, log = false, even = false, ...land } = m;
  // the places where the gradient is zero, to the last digit (Newton's method from a near place)
  for (const g of land.goals) {
    let [a, b] = g.at;
    for (let k = 0; k < 20; k++) { const [u, v] = land.slope(a, b), [aa, ab, bb] = land.bend(a, b), det = aa * bb - ab * ab, da = (bb * u - ab * v) / det, db = (aa * v - ab * u) / det; a -= da; b -= db; if (Math.abs(da) + Math.abs(db) < 1e-15) break; }
    g.at = [a, b]; g.value = land.f(a, b);
  }
  const least = Math.min(...land.goals.map((g) => g.value));
  Object.assign(land, {
    id, even, log, rows: land.n, least,
    fg(theta, grad) { const g = land.slope(theta[0], theta[1]); grad[0] = g[0]; grad[1] = g[1]; return land.f(theta[0], theta[1]); },
    fgh(theta, grad, hess) { const h = land.bend(theta[0], theta[1]); hess[0] = h[0]; hess[1] = hess[2] = h[1]; hess[3] = h[2]; return land.fg(theta, grad); },
    // walls that are a thousand times higher than the floor hide the floor: then the logarithm of the height above it is drawn
    height: log ? (v) => Math.log10(1e-3 + Math.max(0, v - least)) + 3 : (v) => v - least,
  });
  return land;
}

/** λ of the Hessian at a place, the greatest first. */
export const bendsAt = (land, a, b) => eig2(land.bend(a, b)).values;
/** The greatest rate at which plain gradient descent settles at this place: 2/λmax. Infinity where the ground bends down everywhere. */
export const safeRate = (land, [a, b] = lowest(land).at) => { const big = bendsAt(land, a, b)[0]; return big > 0 ? 2 / big : Infinity; };
/** The lowest place, or the one of the lowest that is nearest to `at`. */
export const lowest = (land, at = land.start) => land.goals.filter((g) => g.value - land.least < 1e-12).sort((p, q) => Math.hypot(p.at[0] - at[0], p.at[1] - at[1]) - Math.hypot(q.at[0] - at[0], q.at[1] - at[1]))[0];
/** A place for a picture: pushed back into it when a path leaves it, and rounded to four places behind the point. */
export const inside = (land, [a, b]) => [Math.round(1e4 * Math.min(land.x[1], Math.max(land.x[0], a))) / 1e4, Math.round(1e4 * Math.min(land.y[1], Math.max(land.y[0], b))) / 1e4];

/** The `surface` view without at and path: { title, x, y, w, h, z, axes }. z is land.height of the loss. */
export function picture(land, w = 61, h = 49) {
  return { title: land.log ? `${land.label}, log height` : land.label, ...surfaceOf((a, b) => land.height(land.f(a, b)), land, w, h), axes: land.axes };
}
/** The arrows −∇f for the `flow` view. Where the slopes differ by powers of ten the long arrows are drawn shorter (power 0.3 of their length). */
export function arrows(land, w = 17, h = 13) {
  return flowOf((a, b) => { const [u, v] = land.slope(a, b), l = Math.hypot(u, v), f = land.log && l > 0 ? l ** -0.7 : 1; return [-u * f, -v * f]; }, land, w, h);
}

/**
 * The gradient flow dθ/dt = −∇f(θ) from `start` at the given times (rising, from 0 on): a list of [a, b]. Exact through the eigenvalues where the
 * Hessian is the same everywhere, else Runge-Kutta of order 5 with error control (Dormand and Prince), to about 9 digits.
 */
export function flowAt(land, start, times) {
  if (!land.even) return follow((z, t, out) => { const [u, v] = land.slope(z[0], z[1]); out[0] = -u; out[1] = -v; }, start, times);
  const goal = land.goals[0].at, { values, vectors } = eig2(land.bend(0, 0)), e = [start[0] - goal[0], start[1] - goal[1]];
  const c = vectors.map((v) => v[0] * e[0] + v[1] * e[1]);
  return times.map((t) => { const p = c[0] * Math.exp(-values[0] * t), q = c[1] * Math.exp(-values[1] * t); return [goal[0] + p * vectors[0][0] + q * vectors[1][0], goal[1] + p * vectors[0][1] + q * vectors[1][1]]; });
}

/** Solves dz/dt = f(z, t, out) for any number of unknowns at the given times, with steps that fit themselves to the error `tol`. */
export function follow(f, start, times, { tol = 1e-9, most = 200000 } = {}) {
  const C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1], A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
  const E = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40], n = start.length, k = A.map(() => new Float64Array(n));
  let z = Float64Array.from(start), next = new Float64Array(n), t = times[0] ?? 0, h = null, steps = 0;
  f(z, t, k[0]);
  return times.map((goal) => {
    while (t < goal && steps < most) {
      if (h === null) { let l = 0; for (let i = 0; i < n; i++) l = Math.max(l, Math.abs(k[0][i])); h = Math.min(goal - t, 0.01 / (1 + l)); }
      const last = t + h >= goal, s = last ? goal - t : h;
      for (let j = 1; j < 7; j++) { for (let i = 0; i < n; i++) { let v = z[i]; for (let q = 0; q < j; q++) v += s * A[j][q] * k[q][i]; next[i] = v; } f(next, t + C[j] * s, k[j]); }
      let bad = 0;
      for (let i = 0; i < n; i++) { let e = 0; for (let j = 0; j < 7; j++) e += E[j] * k[j][i]; bad = Math.max(bad, Math.abs(s * e) / (tol * (1 + Math.abs(z[i])))); }
      steps++;
      if (bad <= 1) { t = last ? goal : t + s; [z, next] = [next, z]; [k[0], k[6]] = [k[6], k[0]]; }
      const grow = bad === 0 ? 5 : bad === bad ? Math.min(5, Math.max(0.2, 0.9 * bad ** -0.2)) : 0.2;
      h = last && bad <= 1 ? Math.max(h, s * grow) : s * grow;
      if (!(h > 1e-14)) break;
    }
    return Array.from(z);
  });
}
