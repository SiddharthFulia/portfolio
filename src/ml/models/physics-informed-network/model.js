// Physics-informed network: a small net u(x, t; θ) that is not trained with answers. Its loss is the differential equation itself,
// asked at many points, with the start and the border. Derivatives by x and t are carried forward through the net (see _equations/net.js).
import { lbfgs, makeOptimiser, schedules } from '../../core/optim.js';
import { say, sayPair, thin } from '../../core/fit.js';
import { layersOf, smallNet } from '../_equations/net.js';

const { PI } = Math;

/** The true solution of Burgers' equation from −sin πx: the formula of Cole and Hopf, with the integral added up over 240 pieces. */
function burgers(x, t, c) {
  if (!(t > 0)) return -Math.sin(PI * x);
  let a = 0, b = 0;
  const s = 2 * Math.sqrt(c * t);
  for (let i = 0; i <= 240; i++) { const z = -6 + i / 20, y = PI * (x - s * z), w = Math.exp(-z * z - (Math.cos(y) + 1) / (2 * PI * c)); a -= Math.sin(y) * w; b += w; }
  return a / b;
}
/*
 * The equations. d: numbers that go into the net. usual: the coefficient c for the setting 1. a: the direction with two derivatives.
 * wrong(u, c, w) → the residual r and its slopes by u, u_a, u_aa, u_b and c, for u = [u, u_a, u_aa, u_b].
 * built(x, t) → A and B with their derivatives [value, a, aa, b]: u = A + B·net keeps the start and the border for any net.
 */
const EQUATIONS = {
  heat: {
    d: 2, x: [0, 1], T: 1, usual: 0.1, unknown: 'conductivity',
    start: (x) => Math.sin(PI * x) + 0.5 * Math.sin(3 * PI * x),
    exact: (x, t, c) => Math.exp(-PI * PI * c * t) * Math.sin(PI * x) + 0.5 * Math.exp(-9 * PI * PI * c * t) * Math.sin(3 * PI * x),
    wrong: (u, c, w, r) => { r[0] = u[3] - c * u[2]; r[1] = 0; r[2] = 0; r[3] = -c; r[4] = 1; r[5] = -u[2]; },
    built(x, t, A, B) {
      const p = PI * x, q = 3 * p, s = 4 * x * (1 - x);
      A[0] = Math.sin(p) + 0.5 * Math.sin(q); A[1] = PI * (Math.cos(p) + 1.5 * Math.cos(q)); A[2] = -PI * PI * (Math.sin(p) + 4.5 * Math.sin(q)); A[3] = 0;
      B[0] = t * s; B[1] = t * (4 - 8 * x); B[2] = -8 * t; B[3] = s;
    },
  },
  swing: {
    d: 1, x: [0, 1], T: 6, usual: 0.5, unknown: 'friction', start: () => 1,
    exact(x, t, c, w) { const m = Math.sqrt(Math.max(0, w * w - (c * c) / 4)); return Math.exp((-c * t) / 2) * (Math.cos(m * t) + (c / 2) * (m > 1e-6 ? Math.sin(m * t) / m : t)); },
    wrong: (u, c, w, r) => { const k = 1 / (w * w); r[0] = k * (u[2] + c * u[1]) + u[0]; r[1] = 1; r[2] = c * k; r[3] = k; r[4] = 0; r[5] = k * u[1]; },
    built(x, t, A, B) { const q = 1 / (1 + t * t); A[0] = 1; A[1] = A[2] = A[3] = 0; B[0] = t * t * q; B[1] = 2 * t * q * q; B[2] = (2 - 6 * t * t) * q * q * q; B[3] = 0; },
  },
  burgers: {
    d: 2, x: [-1, 1], T: 1, usual: 0.05, unknown: 'viscosity', start: (x) => -Math.sin(PI * x), exact: burgers,
    wrong: (u, c, w, r) => { r[0] = u[3] + u[0] * u[1] - c * u[2]; r[1] = u[1]; r[2] = u[0]; r[3] = -c; r[4] = 1; r[5] = -u[2]; },
    built(x, t, A, B) { const p = PI * x; A[0] = -Math.sin(p); A[1] = -PI * Math.cos(p); A[2] = PI * PI * Math.sin(p); A[3] = 0; B[0] = t * (1 - x * x); B[1] = -2 * t * x; B[2] = -2 * t; B[3] = 1 - x * x; },
  },
};
const equationOf = (s) => EQUATIONS[s.id] ?? EQUATIONS.heat;

/* ── The net with its derivatives in the units of the equation ── */
const blocks = (E) => (E.d === 2 ? 4 : 3);
/** Fills the inputs of a pass: places and times as shares from −1 to 1, and how fast these shares change. */
function fill(E, p, P) {
  const { m, K, x } = p, sx = 2 / (E.x[1] - E.x[0]), st = 2 / E.T;
  if (K > 1) x.fill(0);
  if (E.d === 1) { for (let i = 0; i < m; i++) { x[i] = P.t[i] * st - 1; if (K > 1) x[m + i] = st; } return; }
  for (let i = 0; i < m; i++) { x[2 * i] = (P.x[i] - E.x[0]) * sx - 1; x[2 * i + 1] = P.t[i] * st - 1; if (K > 1) { x[2 * (m + i)] = sx; if (K > 3) x[2 * (3 * m + i) + 1] = st; } }
}
/** u and its derivatives at point i of a pass, into `u`. With conditions built in, A and B of this point are needed too. */
function read(p, i, u, A = null, B = null) {
  const { m, K, out } = p, n = out[i], na = K > 1 ? out[m + i] : 0, naa = K > 2 ? out[2 * m + i] : 0, nb = K > 3 ? out[3 * m + i] : 0;
  if (!A) { u[0] = n; u[1] = na; u[2] = naa; u[3] = nb; return; }
  u[0] = A[0] + B[0] * n; u[1] = A[1] + B[1] * n + B[0] * na; u[2] = A[2] + B[2] * n + 2 * B[1] * na + B[0] * naa; u[3] = A[3] + B[3] * n + B[0] * nb;
}
/** The values of u, and of its derivatives and the residual if `deep`, at many points: { u, r, ua, uaa, ub }. */
function look(s, P, deep = false) {
  const E = equationOf(s), net = smallNet(s.sizes), m = P.t.length, out = { u: new Float64Array(m) }, A = new Float64Array(4), B = new Float64Array(4), u = new Float64Array(4), r = new Float64Array(6);
  if (deep) for (const k of ['r', 'ua', 'uaa', 'ub']) out[k] = new Float64Array(m);
  for (let from = 0; from < m; from += 512) {
    const k = Math.min(512, m - from), p = net.pass(k, deep ? blocks(E) : 1), Q = { x: P.x?.subarray(from, from + k), t: P.t.subarray(from, from + k) };
    fill(E, p, Q); net.forward(s.theta, p);
    for (let i = 0; i < k; i++) {
      if (s.hard) E.built(Q.x ? Q.x[i] : 0, Q.t[i], A, B);
      read(p, i, u, s.hard ? A : null, B);
      out.u[from + i] = u[0];
      if (deep) { E.wrong(u, s.c, s.w, r); out.r[from + i] = r[0]; out.ua[from + i] = u[1]; out.uaa[from + i] = u[2]; out.ub[from + i] = u[3]; }
    }
  }
  return out;
}
const every = (E, w, h, f) => { const x = new Float64Array(w * h), t = new Float64Array(w * h); for (let i = 0, q = 0; i < h; i++) for (let j = 0; j < w; j++, q++) { const [a, b] = f(j, i); x[q] = a; t[q] = b; } return { x: E.d === 2 ? x : null, t }; };
/** Places and times with the true solution, to measure how far the net is off. */
function fairGrid(s, c = s.truth) {
  const E = equationOf(s), n = E.d === 2 ? 33 : 201, P = E.d === 2 ? every(E, n, n, (j, i) => [E.x[0] + (j / (n - 1)) * (E.x[1] - E.x[0]), (i / (n - 1)) * E.T]) : { x: null, t: Float64Array.from({ length: n }, (_, i) => (i / (n - 1)) * E.T) };
  let size = 0;
  const u = Float64Array.from(P.t, (t, i) => { const v = E.exact(P.x?.[i] ?? 0, t, c, s.w); size += v * v; return v; });
  return { ...P, u, size };
}
/** The distance from the true solution, as a share of its size. */
function offBy(s, G) { const { u } = look(s, G); let a = 0; for (let i = 0; i < u.length; i++) a += (u[i] - G.u[i]) ** 2; return Math.sqrt(a / G.size); }

/* ── The loss ── */
/**
 * What the net is trained with: part(theta, grad) → the loss, and in `parts` its pieces without their weights.
 * theta has one number more than the net has weights when the coefficient is looked for: c = first guess · (1 + that number).
 */
function lossOf(s, net, { inside, start, side, measured, weight }) {
  const E = equationOf(s), K = blocks(E), n = inside.t.length, { size } = net, parts = { equation: 0, start: 0, border: 0, measured: 0 };
  const P = net.pass(n, K), g = new Float64Array(K * n), u = new Float64Array(4), r = new Float64Array(6), A = new Float64Array(4 * n), B = new Float64Array(4 * n), a = (i) => A.subarray(4 * i, 4 * i + 4), b = (i) => B.subarray(4 * i, 4 * i + 4), lists = [];
  const ready = () => { fill(E, P, inside); if (s.hard) for (let i = 0; i < n; i++) E.built(inside.x ? inside.x[i] : 0, inside.t[i], a(i), b(i)); };
  const list = (name, Q, pull, k = 1) => { if (!Q?.t.length) return; const p = net.pass(Q.t.length, k); fill(E, p, Q); lists.push({ name, Q, pull, p, g: new Float64Array(p.out.length) }); };
  if (!s.hard) { list('start', start, weight.start, E.d === 1 ? 2 : 1); list('border', side, weight.border); }
  list('measured', measured, weight.start);
  ready();
  function part(theta, grad) {
    grad.fill(0);
    const c = s.looks ? s.guess * (1 + theta[size]) : s.c;
    let sum = 0, slope = 0;
    net.forward(theta, P);
    for (let i = 0; i < n; i++) {
      const p = s.hard ? a(i) : null, q = s.hard ? b(i) : null;
      read(P, i, u, p, q); E.wrong(u, c, s.w, r);
      sum += r[0] * r[0];
      const e = (2 * r[0]) / n, gu = e * r[1], ga = e * r[2], gaa = e * r[3], gb = e * r[4];
      slope += e * r[5];
      if (!q) { g[i] = gu; g[n + i] = ga; g[2 * n + i] = gaa; if (K > 3) g[3 * n + i] = gb; } else {
        g[i] = gu * q[0] + ga * q[1] + gaa * q[2] + gb * q[3]; g[n + i] = ga * q[0] + 2 * gaa * q[1]; g[2 * n + i] = gaa * q[0]; if (K > 3) g[3 * n + i] = gb * q[0];
      }
    }
    net.backward(theta, P, g, grad);
    if (s.looks) grad[size] += slope * s.guess;
    parts.equation = sum / n;
    let all = sum / n;
    for (const { name, Q, pull, p, g: h } of lists) {
      const m = p.m;
      let miss = 0;
      net.forward(theta, p);
      for (let i = 0; i < m; i++) { const d = p.out[i] - Q.u[i]; miss += d * d; h[i] = (2 * pull * d) / m; }
      if (p.K > 1) for (let i = 0; i < m; i++) { const v = p.out[m + i] / s.w; miss += v * v; h[m + i] = (2 * pull * v) / (m * s.w); }   // the swing starts at rest
      net.backward(theta, p, h, grad);
      parts[name] = miss / m; all += (pull * miss) / m;
    }
    return all;
  }
  return { part, parts, ready, products: 3 * size * (K * n + lists.reduce((v, l) => v + l.p.m * l.p.K, 0)) };
}

/* ── The points ── */
const mod = (v) => v - Math.floor(v);
/** n points spread evenly over place and time without rows or columns; `shift` moves all of them, and what leaves on one side comes in on the other. */
function spreadOut(E, n, shift = [0, 0]) {
  const q = E.d === 2 ? [0.7548776662466927, 0.5698402909980532] : [0, 0.6180339887498949], x = new Float64Array(n), t = new Float64Array(n);
  for (let i = 0; i < n; i++) { x[i] = E.x[0] + (E.x[1] - E.x[0]) * mod(0.5 + (i + 1) * q[0] + shift[0]); t[i] = E.T * mod(0.5 + (i + 1) * q[1] + shift[1]); }
  return { x: E.d === 2 ? x : null, t };
}
/** n of eight times as many points, drawn with a chance that grows with the residual: 1 + |r| / mean|r|, like the method RAD of Wu and others. */
function whereWrong(s, n, rng) {
  const E = equationOf(s), many = spreadOut(E, 8 * n, [rng.next(), rng.next()]), { r } = look(s, many, true), x = new Float64Array(n), t = new Float64Array(n);
  let mean = 0, sum = 0, at = 0;
  for (const v of r) mean += Math.abs(v) / r.length;
  const share = Float64Array.from(r, (v) => 1 + Math.abs(v) / (mean || 1)), all = share.reduce((a, b) => a + b, 0), first = rng.next();
  for (let i = 0; i < n; i++) { const goal = ((i + first) / n) * all; while (at < share.length - 1 && sum + share[at] < goal) sum += share[at++]; if (many.x) x[i] = many.x[at]; t[i] = many.t[at]; }
  return { x: many.x ? x : null, t };
}

/* ── A plain solver to compare with: differences on a grid, and Runge-Kutta 4 in time ── */
/** visit(t, u) after every step. Gives how many products it took. */
function plain(s, c, M, visit) {
  const E = equationOf(s);
  if (E.d === 1) {
    const h = E.T / M, w2 = s.w * s.w;
    let x = 1, v = 0;
    visit(0, [x]);
    for (let i = 1; i <= M; i++) {
      const a1 = -c * v - w2 * x, v2 = v + (h / 2) * a1, a2 = -c * v2 - w2 * (x + (h / 2) * v), v3 = v + (h / 2) * a2, a3 = -c * v3 - w2 * (x + (h / 2) * v2), v4 = v + h * a3, a4 = -c * v4 - w2 * (x + h * v3);
      x += (h / 6) * (v + 2 * v2 + 2 * v3 + v4); v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      visit(i * h, [x]);
    }
    return { steps: M, products: 24 * M };
  }
  const dx = (E.x[1] - E.x[0]) / M, k = c / (dx * dx), flow = E === EQUATIONS.burgers ? 1 / (2 * dx) : 0, steps = Math.ceil((E.T * (4 * k + 2 * flow)) / 2.5), h = E.T / steps;
  let u = Float64Array.from({ length: M + 1 }, (_, i) => (i === 0 || i === M ? 0 : E.start(E.x[0] + i * dx)));
  const at = new Float64Array(M + 1), rate = new Float64Array(M + 1), sum = new Float64Array(M + 1);
  visit(0, u);
  for (let n = 1; n <= steps; n++) {
    at.set(u); sum.fill(0);
    for (let q = 0; q < 4; q++) {
      for (let i = 1; i < M; i++) rate[i] = k * (at[i + 1] - 2 * at[i] + at[i - 1]) - flow * at[i] * (at[i + 1] - at[i - 1]);
      const part = q === 0 || q === 3 ? h / 6 : h / 3, next = q === 2 ? h : h / 2;
      for (let i = 1; i < M; i++) { sum[i] += part * rate[i]; at[i] = u[i] + next * rate[i]; }
    }
    for (let i = 1; i < M; i++) u[i] += sum[i];
    visit(n * h, u);
  }
  return { steps, products: 4 * steps * (M - 1) * (flow ? 6 : 4) };
}
/** The smallest grid of the plain solver that is at least as close to the truth as `goal`: { M, steps, products, off }. */
function equalTo(s, goal) {
  const E = equationOf(s), c = s.truth;
  let best = null;
  for (const M of [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256]) {
    let a = 0, b = 0, next = 0;
    const done = plain(s, c, M, (t, u) => {
      if (t < next - 1e-9) return;
      next = t + E.T / 24;
      if (E.d === 1) { const v = E.exact(0, t, c, s.w); a += (u[0] - v) ** 2; b += v * v; return; }
      for (let i = 1; i < M; i++) { const v = E.exact(E.x[0] + (i / M) * (E.x[1] - E.x[0]), t, c); a += (u[i] - v) ** 2; b += v * v; }
    });
    best = { M, ...done, off: Math.sqrt(a / b) };
    if (best.off <= goal) break;
  }
  return best;
}
/** The coefficient by trying: the plain solver runs for one c after another, and the one that fits the measurements best is kept. */
function byTrying(s, measured) {
  const E = equationOf(s), M = E.d === 1 ? 200 : E === EQUATIONS.burgers ? 64 : 40, order = Array.from(measured.t.keys()).sort((i, j) => measured.t[i] - measured.t[j]);
  let runs = 0, products = 0;
  const miss = (z) => {
    let sum = 0, k = 0, before = null, then = 0;
    const done = plain(s, s.guess * Math.exp(z), M, (t, u) => {
      for (; k < order.length && measured.t[order[k]] <= t + 1e-12; k++) {
        const i = order[k], share = t > then ? (measured.t[i] - then) / (t - then) : 1, place = measured.x ? ((measured.x[i] - E.x[0]) / (E.x[1] - E.x[0])) * M : 0, j = Math.min(M - 1, Math.floor(place)), f = place - j;
        const of = (v) => (measured.x ? v[j] * (1 - f) + v[j + 1] * f : v[0]);
        sum += ((before ? of(before) * (1 - share) + of(u) * share : of(u)) - measured.u[i]) ** 2;
      }
      before = Float64Array.from(u); then = t;
    });
    runs++; products += done.products;
    return sum;
  };
  // the golden section: the valley is cut smaller from both sides
  const G = (Math.sqrt(5) - 1) / 2;
  let a = -2.5, b = 2.5, p = b - G * (b - a), q = a + G * (b - a), fp = miss(p), fq = miss(q);
  while (b - a > 2e-4) if (fp < fq || !(fq === fq)) { b = q; q = p; fq = fp; p = b - G * (b - a); fp = miss(p); } else { a = p; p = q; fp = fq; q = a + G * (b - a); fq = miss(q); }
  return { c: s.guess * Math.exp((a + b) / 2), runs, products };
}

const many = (v) => (v >= 1e9 ? `${say(v / 1e9, 2)} billion` : v >= 1e6 ? `${say(v / 1e6, 2)} million` : v >= 1e3 ? `${say(v / 1e3, 2)} thousand` : say(v, 2));
const percent = (v) => `${say(100 * v, v < 0.0995 ? 2 : 3)} %`;

/** Everything a run needs: the state with its first weights, the points, the measurements, the loss. */
function prepare({ params, way, rng, data }) {
  const id = EQUATIONS[data?.world?.id] ? data.world.id : 'heat', E = EQUATIONS[id], truth = E.usual * params.c, net = smallNet(layersOf(E.d, params, 1)), looks = way === 'find';
  const theta = new Float64Array(net.size + (looks ? 1 : 0));
  theta.set(data?.start ?? net.start(rng.fork('weights')));                                          // given first weights: for the comparison with PyTorch
  const s = { id, way, hard: way === 'hard', looks, truth, guess: truth * params.guess, c: looks ? truth * params.guess : truth, w: params.w, sizes: net.sizes, theta };
  const few = params.edge, half = Math.max(1, few >> 1), line = (n, f) => Float64Array.from({ length: n }, (_, i) => f(i));
  const start = E.d === 1 ? { x: null, t: line(1, () => 0), u: line(1, () => 1) } : { x: line(few, (i) => E.x[0] + (i / (few - 1)) * (E.x[1] - E.x[0])), t: line(few, () => 0) };
  start.u ??= Float64Array.from(start.x, E.start);
  const side = E.d === 1 ? null : { x: line(2 * half, (i) => E.x[i % 2]), t: line(2 * half, (i) => (E.T * ((i >> 1) + 1)) / half), u: line(2 * half, () => 0) };
  let measured = null;
  if (looks && data?.measured) { const m = data.measured; measured = { x: m.x ? Float64Array.from(m.x) : null, t: Float64Array.from(m.t), u: Float64Array.from(m.u) }; } else if (looks) { const r = rng.fork('measured'), x = line(params.measured, () => E.x[0] + (E.x[1] - E.x[0]) * r.next()), t = line(params.measured, () => E.T * r.next()); measured = { x: E.d === 2 ? x : null, t, u: line(params.measured, (i) => E.exact(x[i], t[i], truth, params.w) + params.noise * r.normal()) }; }
  const inside = spreadOut(E, params.points), loss = lossOf(s, net, { inside, start, side, measured, weight: { start: params.start, border: params.border } });
  return { E, s, net, loss, inside, start, side, measured };
}

/* ── The pictures ── */
function painter({ E, s, inside, start, side, measured }) {
  const two = E.d === 2, names = { x: 'time', y: two ? 'place' : 'swing' }, W = two ? 48 : 161, H = two ? 32 : 1, box = two ? [0, E.T, ...E.x] : null;
  const G = two ? every(E, W, H, (j, i) => [E.x[0] + ((i + 0.5) / H) * (E.x[1] - E.x[0]), ((j + 0.5) / W) * E.T]) : { x: null, t: Float64Array.from({ length: W }, (_, i) => (i / (W - 1)) * E.T) };
  const more = measured ? [measured] : [], size = inside.t.length, seen = Math.min(size, 600), known = two ? [start, side, ...more] : [start, ...more];            // what is drawn into the solution: the places with a known value
  const join = (f) => Float64Array.from(known.flatMap((l) => [...f(l).subarray(0, 600)])), kind = Float64Array.from(known.flatMap((l) => Array(Math.min(600, l.t.length)).fill(l === measured ? 2 : 1)));
  const field = (v) => ({ w: W, h: H, x0: 0, x1: E.T, y0: E.x[0], y1: E.x[1], v });
  const profileX = Float64Array.from({ length: 61 }, (_, i) => E.x[0] + (i / 60) * (E.x[1] - E.x[0])), times = [0, 0.25, 1].map((v) => v * E.T), three = two ? { x: Float64Array.from([...profileX, ...profileX, ...profileX]), t: Float64Array.from({ length: 183 }, (_, i) => times[Math.floor(i / 61)]) } : null;
  const line = (u) => Array.from(G.t, (t, i) => [t, u[i]]), right = two ? null : line(Float64Array.from(G.t, (t) => E.exact(0, t, s.truth, s.w)));
  const lines = (u) => times.map((t, k) => ({ label: `net, time ${say(t)}`, y: Float32Array.from(u.subarray(61 * k, 61 * k + 61)), tone: 'main' }));
  return function draw(P, parts, weight) {
    const all = look(s, G, true), here = look(s, inside, true), r = Float32Array.from(all.r, Math.abs), sized = Float32Array.from(here.r.subarray(0, seen), Math.abs), views = {};
    if (two) {
      const points = P ? { x: inside.t.slice(0, seen), y: inside.x.slice(0, seen), c: new Float64Array(seen), size: sized } : { size: sized }, v = Float32Array.from(all.u), [low, high] = v.reduce(([a, b], w) => [Math.min(a, w), Math.max(b, w)], [0, 0]);
      if (low > -0.03 * high) for (let i = 0; i < v.length; i++) v[i] = Math.max(0, v[i]);                                       // a trace below 0 would get the other colour
      views.plane = { ...(P === 'first' ? { title: 'The net over place and time', axes: names, box, points: { x: join((l) => l.t), y: join((l) => l.x), c: kind } } : {}), field: field(v) };
      let most = 0; for (const v of r) most += v / r.length;
      views['plane:wrong'] = { ...(P === 'first' ? { title: 'Residual', axes: names, box } : {}), points, field: field(r.map((v) => Math.min(v, 6 * most))) };
      const u = look(s, three).u;
      views.series = P === 'first' ? { title: 'Three moments', x: profileX, axes: { x: 'place', y: 'value' }, lines: [...lines(u), ...times.map((t) => ({ label: `true, time ${say(t)}`, y: Float32Array.from(profileX, (x) => E.exact(x, t, s.truth)), tone: 'good', dash: true }))] } : { lines: lines(u) };
    } else {
      const k = 1 / (s.w * s.w), dots = { x: join((l) => l.t), y: join((l) => l.u), c: kind };
      views.plane = { ...(P === 'first' ? { title: 'The swing: net and truth', axes: names, box: [0, E.T, -1.2, 1.2] } : {}), points: dots, lines: [{ points: right, tone: 'good', dash: true, label: 'true' }, { points: line(all.u), tone: 'main', label: 'net' }] };
      views['plane:wrong'] = { ...(P === 'first' ? { title: 'Residual', axes: { x: 'time', y: 'residual' } } : {}), points: { x: inside.t.slice(0, seen), y: here.r.slice(0, seen), c: new Float64Array(seen), size: sized }, lines: [{ points: line(all.r), tone: 'bad', label: 'residual' }] };
      views.series = { ...(P === 'first' ? { title: 'Terms, sum 0', x: G.t, axes: { x: 'time', y: 'share' } } : {}), lines: [{ label: 'bend', y: Float32Array.from(all.uaa, (v) => v * k), tone: 'a' }, { label: 'friction', y: Float32Array.from(all.ua, (v) => v * k * s.c), tone: 'b' }, { label: 'pull back', y: Float32Array.from(all.u), tone: 'c' }] };
    }
    const items = [{ label: 'equation', value: parts.equation, tone: 'a' }, ...(s.hard ? [] : [{ label: 'start', value: weight.start * parts.start, tone: 'b' }, ...(two ? [{ label: 'border', value: weight.border * parts.border, tone: 'c' }] : [])]), ...(measured ? [{ label: 'measured', value: weight.start * parts.measured, tone: 'd' }] : [])];
    const sum = items.reduce((v, i) => v + i.value, 0) || 1;
    views['bars:parts'] = { ...(P === 'first' ? { title: 'Shares of the loss', limit: 1 } : {}), items: items.map((i) => ({ ...i, value: i.value / sum })) };
    return views;
  };
}

/* ── Training ── */
function* train(input) {
  const { params, way, rng, look: watched } = input, run = prepare(input), { E, s, net, loss, inside, measured } = run, { theta } = s, { rounds, rate, points } = params, weight = { start: params.start, border: params.border };
  const { part, parts } = loss, grad = new Float64Array(theta.length), go = makeOptimiser('adam', { rate }, theta.length), G = fairGrid(s), old = new Float64Array(theta.length);
  const early = way === 'adam' ? rounds : Math.max(1, Math.min(300, Math.round(rounds / 4))), renew = Math.max(1, Math.round(rounds / 8)), chance = rng.fork('points'), draw = watched ? painter(run) : null, keep = watched ? thin(rounds, 70) : null, pieces = Math.max(1, Math.round(3e7 / loss.products));
  const settle = () => { if (s.looks) s.c = s.guess * (1 + theta[net.size]); };
  let value = part(theta, grad), calls = 1, search = null, shown = value, drawn = false, over = false, ran = false, step = 0, last = 0;   // last: the round that was shown before
  const fixed = net.sizes.slice(1).reduce((a, b) => a + b, 0);  // the fixed numbers b, one for each unit and output
  const first = value, off = () => offBy(s, G), values = () => ({ loss: value, off: off(), ...(s.looks ? { c: s.c } : {}) });
  const truth = () => ` ${s.looks ? `The coefficient is ${say(s.c)}, the true one ${say(s.truth)}.` : `The net is ${percent(off())} off.`}`;
  const counted = (x, g) => { calls++; return part(x, g); };
  if (yield watched ? { phase: 'start', step: 0, of: rounds, say: `A net with ${net.size} weights: ${net.size - fixed} begin at random, ${fixed} at 0. It knows nothing of the equation yet and is ${percent(off())} off the true solution.`, eq: s.id, put: { c: say(s.truth) }, values: values(), views: draw('first', parts, weight) } : { phase: 'start', step: 0, of: rounds, values: values() }) return s;

  for (let round = 1; round <= rounds && !over; round++) {
    // new points, if they are asked for. L-BFGS remembers slopes of the old points and has to begin anew
    const again = round > 1 && (params.sampling === 'fresh' ? round <= early || (round - early) % renew === 1 : params.sampling === 'wrong' && round % renew === 1);
    if (again) { const P = params.sampling === 'wrong' ? whereWrong(s, points, chance) : spreadOut(E, points, [chance.next(), chance.next()]); inside.x?.set(P.x); inside.t.set(P.t); loss.ready(); search = null; drawn = true; }
    const close = watched && (round === 1 || round === 2);
    let pick = null, base = null;
    if (watched && again && params.sampling === 'wrong') { const d = draw(true, parts, weight), r = look(s, inside, true).r; drawn = false; if (yield { phase: 'points', step: round - 1, of: rounds, say: `${points} new points, more of them where the equation is hurt most. There the greatest residual is ${say(r.reduce((a, v) => Math.max(a, Math.abs(v)), 0))}.`, eq: 'sampling', put: { n: points }, values: values(), views: d }) return s; }
    if (close) {
      value = part(theta, grad);
      const one = { x: inside.x?.slice(0, 1) ?? null, t: inside.t.slice(0, 1) }, v = look(s, one, true), two = E.d === 2;
      base = { step: round - 1, of: rounds, values: values() };
      if (yield { ...base, phase: 'points', say: `The equation is asked at ${points} points inside${s.hard ? '. Start and border are built into the net' : two ? `, the start at ${params.edge} and the border at ${2 * Math.max(1, params.edge >> 1)}` : ', the start at one'}${measured ? `. ${params.measured} values were measured` : ''}.`, eq: 'sampling', put: { n: points } }) return s;
      if (yield { ...base, phase: 'residual', say: `${two ? `At place ${say(one.x[0])} and time ${say(one.t[0])}` : `At time ${say(one.t[0])}`} the net gives ${say(v.u[0])}. Put into the equation, ${say(v.r[0])} is left over, and it should be 0.`, eq: 'residual', put: two ? { u: say(v.u[0]), u_x: say(v.ua[0]), 'u_{xx}': say(v.uaa[0]), u_t: say(v.ub[0]), r: say(v.r[0]) } : { u: say(v.u[0]), u_t: say(v.ua[0]), 'u_{tt}': say(v.uaa[0]), r: say(v.r[0]) } }) return s;
      if (yield { ...base, phase: 'parts', say: `The parts of the loss: equation ${say(parts.equation)}${s.hard ? '. Start and border hold by themselves' : `, start ${say(parts.start)}${two ? `, border ${say(parts.border)}` : ''}`}${measured ? `, measured ${say(parts.measured)}` : ''}.`, eq: s.hard ? 'hard' : s.looks ? 'unknown' : 'objective', put: s.looks ? { '\\mathcal L': say(value), c: say(s.c) } : s.hard ? { r: say(v.r[0]) } : { '\\mathcal L': say(value) } }) return s;
    }
    old.set(theta);
    const adam = round <= early, eta = way === 'adam' ? schedules.cosine(round - 1, rounds, rate) : rate;
    if (adam) {
      value = part(theta, grad); calls++;
      if (close) { let top = 0; for (let i = 1; i < net.size; i++) if (Math.abs(grad[i]) > Math.abs(grad[top])) top = i; pick = { top, slope: grad[top] }; }
      go(theta, grad, eta);
    } else {
      if (!search) { search = lbfgs(counted, theta, { rounds: rounds - round + 1, tol: 1e-9, memory: 30 }); search.next(); }
      const r = search.next();
      if (r.value) { theta.set(r.value.theta); value = r.value.value; }
      if (r.done || r.value.done) { search = null; over = params.sampling === 'even' || round + renew > rounds; }
    }
    let lost = !Number.isFinite(value);
    for (let i = 0; i < theta.length && !lost; i++) lost = !Number.isFinite(theta[i]);
    if (lost) { theta.set(old); over = ran = true; }
    settle(); step = round;
    if (pick?.slope && !lost && (yield { ...base, phase: 'step', say: `The steepest weight has the slope ${say(pick.slope)}. With the step of Adam it ${sayPair(old[pick.top], theta[pick.top])}.${round === 1 ? ' The first step is as long as the rate.' : ''}`, eq: 'step', put: { eta: say(eta) } })) return s;
    if (round === rounds) over = true;
    if (over) { const v = part(theta, grad); if (Number.isFinite(v)) value = v; else { theta.set(old); settle(); value = part(theta, grad); } }
    if (!watched) { if (over || round % pieces === 0) if (yield { phase: over ? 'done' : adam ? 'step' : 'polish', step: round, of: rounds, values: values() }) return s; continue; }
    if (!over && !close && !keep(round) && round !== early && round !== early + 1) continue;
    if (adam) { value = part(theta, grad); if (!Number.isFinite(value)) value = shown; }                // the loss after this step, for the eye only
    const views = draw(drawn, parts, weight), goes = sayPair(shown, value);
    drawn = false; shown = value;
    if (lost) break;
    if (yield { phase: adam ? 'step' : 'polish', step: round, of: rounds, say: `${round - last > 1 ? `Rounds ${last + 1} to ${round}, steps` : `Round ${round}, a step`} of ${adam ? 'Adam' : 'L-BFGS'}. The loss ${goes}.${truth()}`, eq: adam ? 'step' : 'lbfgs', put: adam ? { eta: say(eta) } : { '\\mathcal L': say(value) }, values: values(), views }) return s;
    last = round;
  }
  if (!watched) return s;
  const mine = calls * loss.products, goal = off(), now = { step, of: rounds, values: values() };
  if (s.looks) {
    const t = byTrying(s, measured);
    if (yield { ...now, phase: 'compare', say: `A plain solver run for ${t.runs} values of c finds ${say(t.c)}, the net ${say(s.c)}, the true one is ${say(s.truth)}. It took ${many(t.products)} products, the net ${many(mine)}.`, eq: 'plain', put: { c: say(t.c) } }) return s;
  } else {
    const t = equalTo(s, goal);
    if (yield { ...now, phase: 'compare', say: `A plain solver with ${t.M} ${E.d === 1 ? 'steps' : `pieces and ${t.steps} steps`} is ${percent(t.off)} off, the net ${percent(goal)}. It took ${many(t.products)} products, the net ${many(mine)}.`, eq: 'plain', put: { M: t.M } }) return s;
  }
  yield { ...now, phase: 'done', say: ran ? `In round ${step} the numbers ran away. The weights of the round before are kept.${truth()}` : `After ${step} rounds the loss went from ${say(first)} to ${say(value)}.${truth()}`, eq: 'net', put: { P: net.size } };
  return s;
}

const predict = (s, X, n) => { const two = equationOf(s).d === 2 && X.length === 2 * n, x = new Float64Array(n), t = new Float64Array(n); for (let i = 0; i < n; i++) { x[i] = two ? X[2 * i] : 0; t[i] = two ? X[2 * i + 1] : X[(i * X.length) / n]; } return look(s, { x, t }).u; };

export default {
  slug: 'physics-informed-network',
  task: 'lesson',
  needs: null,
  worlds: [
    { id: 'heat', title: 'Heat in a rod', about: 'A rod with warm and cool places, both ends kept at 0. The heat spreads and leaves.', kind: 'equation', equation: 'u_t = c\\,u_{xx}' },
    { id: 'swing', title: 'A swing with friction', about: 'A weight on a spring is let go and comes to rest. One number that changes with time.', kind: 'equation', equation: 'x\'\' + c\\,x\' + \\omega^2 x = 0' },
    { id: 'burgers', title: 'Burgers: a wave that steepens', about: 'A wave whose high parts run faster, until friction holds the steep front.', kind: 'equation', equation: 'u_t + u\\,u_x = c\\,u_{xx}' },
  ],
  params: [
    { id: 'c', label: 'Coefficient, times the usual one', sign: 'c', kind: 'number', min: 0.2, max: 4, step: 0.05, def: 1, log: true, say: 'Usual are 0.1 for heat, 0.5 for the swing, 0.05 for Burgers.' },
    { id: 'w', label: 'Speed of the swing', sign: '\\omega', kind: 'number', min: 1, max: 8, step: 0.25, def: 2, say: 'Only for the swing: how fast it goes back and forth.' },
    { id: 'points', label: 'Points inside', sign: 'n', kind: 'whole', min: 10, max: 1000, step: 10, def: 200, say: 'At so many places and times the equation is asked.' },
    { id: 'sampling', label: 'Where the points lie', kind: 'choice', choices: [['even', 'Evenly spread'], ['fresh', 'New ones all the time'], ['wrong', 'More where it is wrong']], def: 'even', say: 'The last two draw the points again during the training.' },
    { id: 'edge', label: 'Points at the start and the border', kind: 'whole', min: 4, max: 200, step: 2, def: 40, ways: ['lbfgs', 'adam', 'find'], say: 'So many at time 0, and as many on both ends together.' },
    { id: 'start', label: 'Weight of the start', sign: '\\lambda_0', kind: 'number', min: 0.01, max: 1000, step: 0.01, def: 10, log: true, ways: ['lbfgs', 'adam', 'find'], say: 'How much a miss at time 0 counts against the equation. Measured values count the same.' },
    { id: 'border', label: 'Weight of the border', sign: '\\lambda_b', kind: 'number', min: 0.01, max: 1000, step: 0.01, def: 10, log: true, ways: ['lbfgs', 'adam', 'find'], say: 'The same for both ends. The swing has none.' },
    { id: 'guess', label: 'First guess, times the truth', kind: 'number', min: 0.2, max: 5, step: 0.05, def: 3, log: true, ways: ['find'], say: 'Where the search for the coefficient begins.' },
    { id: 'measured', label: 'Measured values', kind: 'whole', min: 3, max: 200, step: 1, def: 30, ways: ['find'], say: 'At random places and times.' },
    { id: 'noise', label: 'Noise of the measurements', kind: 'number', min: 0, max: 0.3, step: 0.01, def: 0.02, ways: ['find'], say: 'The spread of the error in each measured value.' },
    { id: 'width', label: 'Units in a layer', kind: 'whole', min: 2, max: 40, step: 1, def: 16, say: 'More units can follow sharper bends.' },
    { id: 'depth', label: 'Hidden layers', kind: 'whole', min: 1, max: 4, step: 1, def: 2, say: 'Layers between the place and time and the answer.' },
    { id: 'rounds', label: 'Rounds', sign: 'R', kind: 'whole', min: 20, max: 4000, step: 20, def: 800, say: 'How often all weights move.' },
    { id: 'rate', label: 'Learning rate of Adam', sign: '\\eta', kind: 'number', min: 0.0005, max: 0.1, step: 0.0005, def: 0.01, log: true, say: 'How far the weights move in one of its steps.' },
  ],
  ways: [
    { id: 'lbfgs', label: 'Adam, then L-BFGS', say: 'A quarter of the rounds to find the valley, the rest with a method that knows its bends.' },
    { id: 'adam', label: 'Adam alone', say: 'All rounds with Adam and a falling rate.' },
    { id: 'hard', label: 'Conditions built in', say: 'A formula around the net keeps start and border for any weights. Only the equation is left to learn.' },
    { id: 'find', label: 'Find the coefficient', say: 'The other way round: some values are measured, and the number in the equation is unknown.' },
  ],
  where: ['browser', 'server'],
  scoreNames: {
    off: { label: 'Distance from the true solution', better: 'down', form: 'percent' },
    found: { label: 'Error of the coefficient found', better: 'down', form: 'percent' },
  },
  cost({ params, way, look: watched }) {
    const P = (params.width + 1) * params.width * Math.max(0, params.depth - 1) + 4 * params.width + 1, points = 4 * params.points + (way === 'hard' ? 0 : 2 * params.edge) + (way === 'find' ? params.measured : 0), units = params.depth * params.width + 3;
    const once = points * (3 * P * 0.55 + units * 14), more = params.sampling === 'wrong' ? 64 * params.points * P : 0;
    return { ops: params.rounds * once * 1.15 + more + (watched ? 90 * 4 * (1536 + params.points) * P * 1.2 + 1e8 : 2e7) + 2e7, bytes: 8 * (4 * points * units + 70 * P + (params.sampling === 'wrong' ? 32 * 512 * units : 0)) + 8e6 + (watched ? 2e7 : 0) };
  },
  grads(input) {
    return Object.keys(EQUATIONS).map((id) => {
      const { s, loss } = prepare({ ...input, data: { world: { id } }, params: { ...input.params, width: 5, depth: 2, points: 12, edge: 6, measured: 7 } });
      if (s.looks) s.theta[s.theta.length - 1] = 0.3;
      return { name: `${id}, ${input.way}`, start: s.theta, f: loss.part };
    });
  },
  train,
  predict,
  score(s) { const off = offBy(s, fairGrid(s)); return s.looks ? { off, found: Math.abs(s.c - s.truth) / s.truth } : { off }; },
  ask: [{
    id: 'place', title: 'Ask for one place and time', button: 'Ask', say: 'The net is a formula: it can be asked anywhere, also between its points and after its last moment.',
    fields: [
      { id: 'x', label: 'Place, as a share of the length', kind: 'number', min: 0, max: 1, step: 0.01, def: 0.3, say: '0 is one end, 1 the other. The swing has no place.' },
      { id: 't', label: 'Time, as a share of the learned time', kind: 'number', min: 0, max: 1.5, step: 0.01, def: 0.5, say: 'Above 1 the net was never asked for the equation.' },
    ],
    answer(s, { x, t }) {
      const E = equationOf(s), at = { x: Float64Array.of(E.x[0] + x * (E.x[1] - E.x[0])), t: Float64Array.of(t * E.T) }, v = look(s, at, true), right = E.exact(at.x[0], at.t[0], s.truth, s.w);
      return { text: `${E.d === 2 ? `At place ${say(at.x[0])} and time ${say(at.t[0])}` : `At time ${say(at.t[0])}`} the net says ${say(v.u[0])}, the true value is ${say(right)}. The equation is off by ${say(v.r[0])} there.` };
    },
  }],
  save: (s) => ({ ...s, theta: Array.from(s.theta) }),
  load: (s) => ({ ...s, theta: Float64Array.from(s.theta) }),
};
