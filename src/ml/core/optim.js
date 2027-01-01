// Ways to walk downhill. θ and its gradient are Float64Arrays; θ is changed in place.

/** How the rate changes: schedules[id](t, of, rate) with t from 0 to of. */
export const schedules = {
  constant: (t, of, rate) => rate,
  step: (t, of, rate) => rate * 0.5 ** Math.floor((4 * t) / Math.max(1, of)),          // halved after each quarter
  exponential: (t, of, rate) => rate * 0.01 ** (t / Math.max(1, of)),                   // down to 1 %
  inverse: (t, of, rate) => rate / (1 + (9 * t) / Math.max(1, of)),                     // down to a tenth, like 1/t
  cosine: (t, of, rate) => 0.5 * rate * (1 + Math.cos(Math.PI * Math.min(1, t / Math.max(1, of)))),
  warmup: (t, of, rate) => {                                                            // up over the first tenth, then the cosine
    const up = Math.max(1, of / 10);
    return t < up ? (rate * (t + 1)) / (up + 1) : 0.5 * rate * (1 + Math.cos((Math.PI * (t - up)) / Math.max(1, of - up)));
  },
};

/**
 * makeOptimiser(id, settings, size) → step(theta, grad, rate?). One call is one update of theta in place.
 * id: gd momentum nesterov adagrad rmsprop adam adamw. settings: rate, momentum 0.9, beta1 0.9, beta2 0.999, rho 0.99 (rmsprop),
 * eps 1e-8, decay 0 (weight decay: added to the gradient, apart from it for adamw). The same formulas as PyTorch.
 * step.state has the arrays it remembers (v: velocity, m: first moment, s: second moment), step.t() the number of updates.
 * keep() → { t, arrays } and back(kept) let it go on after a pause as if there had been none.
 */
export function makeOptimiser(id, settings = {}, size = 0) {
  const { rate = 0.01, momentum = 0.9, beta1 = 0.9, beta2 = 0.999, rho = 0.99, eps = id === 'adagrad' ? 1e-10 : 1e-8, decay = 0 } = settings;
  const state = {};
  let t = 0;
  const loops = {
    gd(x, g, a) { for (let i = 0; i < size; i++) x[i] -= a * (g[i] + decay * x[i]); },
    momentum(x, g, a) { const v = state.v; for (let i = 0; i < size; i++) { v[i] = momentum * v[i] + g[i] + decay * x[i]; x[i] -= a * v[i]; } },
    nesterov(x, g, a) { const v = state.v; for (let i = 0; i < size; i++) { const e = g[i] + decay * x[i]; v[i] = momentum * v[i] + e; x[i] -= a * (e + momentum * v[i]); } },
    adagrad(x, g, a) { const s = state.s; for (let i = 0; i < size; i++) { const e = g[i] + decay * x[i]; s[i] += e * e; x[i] -= (a * e) / (Math.sqrt(s[i]) + eps); } },
    rmsprop(x, g, a) { const s = state.s; for (let i = 0; i < size; i++) { const e = g[i] + decay * x[i]; s[i] = rho * s[i] + (1 - rho) * e * e; x[i] -= (a * e) / (Math.sqrt(s[i]) + eps); } },
    adam(x, g, a, apart = false) {
      const { m, s } = state, b1 = beta1, b2 = beta2, r1 = 1 - b1, r2 = 1 - b2, tiny = eps, n = size;
      const c = a / (1 - b1 ** t), q = 1 / Math.sqrt(1 - b2 ** t), pull = apart ? 0 : decay, shrink = apart ? 1 - a * decay : 1;
      for (let i = 0; i < n; i++) {
        const old = x[i], e = g[i] + pull * old, u = b1 * m[i] + r1 * e, w = b2 * s[i] + r2 * e * e;
        m[i] = u; s[i] = w;
        x[i] = shrink * old - (c * u) / (Math.sqrt(w) * q + tiny);
      }
    },
    adamw(x, g, a) { loops.adam(x, g, a, true); },
  };
  const loop = loops[id];
  if (!loop) throw new Error(`There is no optimiser called ${id}`);
  if (id === 'momentum' || id === 'nesterov') state.v = new Float64Array(size);
  if (id === 'adagrad' || id === 'rmsprop' || id.startsWith('adam')) state.s = new Float64Array(size);
  if (id.startsWith('adam')) state.m = new Float64Array(size);
  const step = (theta, grad, now = rate) => { t++; loop(theta, grad, now); return theta; };
  step.state = state; step.t = () => t; step.id = id;
  step.keep = () => ({ t, ...state });
  step.back = (kept) => { t = kept.t; for (const k in state) state[k].set(kept[k]); return step; };
  return step;
}

/**
 * A step length along `dir` that satisfies the strong Wolfe conditions, or the best one found. fg(theta, grad) → value, fills grad.
 * Gives { t, value, tries } and leaves θ + t·dir in `next` and its gradient in `grad`.
 */
export function lineSearch(fg, theta, dir, { value, slope, next, grad, start = 1, c1 = 1e-4, c2 = 0.9, most = 25 }) {
  const n = theta.length;
  const at = (t) => {
    for (let i = 0; i < n; i++) next[i] = theta[i] + t * dir[i];
    const v = fg(next, grad);
    let s = 0;
    for (let i = 0; i < n; i++) s += grad[i] * dir[i];
    return { t, v: v === v ? v : Infinity, s };
  };
  let low = { t: 0, v: value, s: slope }, high = null, now = null, t = start;
  for (let tries = 1; tries <= most; tries++) {
    now = at(t);
    if (now.v > value + c1 * t * slope || (low.t > 0 && now.v >= low.v)) high = now;
    else if (Math.abs(now.s) <= -c2 * slope) return { t, value: now.v, tries };
    else { if (high ? now.s * (high.t - low.t) >= 0 : now.s >= 0) high = low; low = now; }
    if (!high) { t *= 2.5; continue; }
    // the lowest point of the parabola through both ends, kept away from them
    const w = high.t - low.t, bend = high.v - low.v - low.s * w;
    let f = Number.isFinite(bend) && bend > 0 ? (-low.s * w) / (2 * bend) : 0.5;
    if (!(f > 0.1)) f = 0.1; else if (f > 0.9) f = 0.9;
    t = low.t + f * w;
    if (Math.abs(w) < 1e-16) break;
  }
  if (now.t !== low.t) now = at(low.t);
  return { t: low.t, value: now.v, tries: most };
}

/**
 * L-BFGS as a generator: for (const r of lbfgs(fg, start, { rounds, tol, memory })) gives { round, theta, value, size, step, done } after
 * every round (round 0 is the start); size is the greatest entry of the gradient. theta is a copy, the start is not changed.
 */
export function* lbfgs(fg, start, { rounds = 100, tol = 1e-8, memory = 10 } = {}) {
  const n = start.length, S = [], Y = [], R = [];
  let theta = Float64Array.from(start), grad = new Float64Array(n), next = new Float64Array(n), gradNext = new Float64Array(n);
  const dir = new Float64Array(n), alpha = [];
  let value = fg(theta, grad), size = greatest(grad);
  yield { round: 0, theta, value, size, step: 0, done: size <= tol };
  for (let round = 1; round <= rounds && size > tol; round++) {
    for (let i = 0; i < n; i++) dir[i] = -grad[i];
    for (let k = S.length - 1; k >= 0; k--) { let a = 0; for (let i = 0; i < n; i++) a += S[k][i] * dir[i]; alpha[k] = a * R[k]; for (let i = 0; i < n; i++) dir[i] -= alpha[k] * Y[k][i]; }
    if (S.length) { const k = S.length - 1; let yy = 0; for (let i = 0; i < n; i++) yy += Y[k][i] * Y[k][i]; const g = 1 / (R[k] * yy); for (let i = 0; i < n; i++) dir[i] *= g; }
    for (let k = 0; k < S.length; k++) { let b = 0; for (let i = 0; i < n; i++) b += Y[k][i] * dir[i]; b *= R[k]; for (let i = 0; i < n; i++) dir[i] += (alpha[k] - b) * S[k][i]; }
    let slope = 0;
    for (let i = 0; i < n; i++) slope += dir[i] * grad[i];
    if (!(slope < 0)) { S.length = Y.length = R.length = 0; slope = 0; for (let i = 0; i < n; i++) { dir[i] = -grad[i]; slope -= grad[i] * grad[i]; } }
    const found = lineSearch(fg, theta, dir, { value, slope, next, grad: gradNext, start: S.length ? 1 : Math.min(1, 1 / (size || 1)) });
    if (!(found.t > 0)) { if (!S.length) break; S.length = Y.length = R.length = 0; continue; }
    const s = new Float64Array(n), y = new Float64Array(n);
    let sy = 0;
    for (let i = 0; i < n; i++) { s[i] = next[i] - theta[i]; y[i] = gradNext[i] - grad[i]; sy += s[i] * y[i]; }
    if (sy > 1e-300) { S.push(s); Y.push(y); R.push(1 / sy); if (S.length > memory) { S.shift(); Y.shift(); R.shift(); } }
    const before = value;
    [theta, next] = [next, theta]; [grad, gradNext] = [gradNext, grad];
    value = found.value; size = greatest(grad);
    const done = size <= tol || round === rounds || (before - value <= 1e-16 * Math.max(1, Math.abs(before)) && size <= Math.sqrt(tol));
    yield { round, theta, value, size, step: found.t, done };
    if (done) return;
  }
}

/**
 * Newton's method with a step that is halved until the value falls. f(theta, grad, hess) → value fills both. solve(H, g, n) → H⁻¹g.
 * A generator like lbfgs: { round, theta, value, size, step, done }.
 */
export function* newton(f, start, solve, { rounds = 50, tol = 1e-10 } = {}) {
  const n = start.length, grad = new Float64Array(n), hess = new Float64Array(n * n);
  let theta = Float64Array.from(start), value = f(theta, grad, hess), size = greatest(grad);
  yield { round: 0, theta, value, size, step: 0, done: size <= tol };
  for (let round = 1; round <= rounds && size > tol; round++) {
    const dir = solve(hess, grad, n);
    let t = 1, next, now, tries = 0;
    for (; tries < 40; tries++, t /= 2) {
      next = Float64Array.from(theta, (v, i) => v - t * dir[i]);
      now = f(next, grad, hess);
      if (now <= value + 1e-14 * Math.abs(value)) break;
    }
    if (tries === 40) return;
    const gain = value - now;
    theta = next; value = now; size = greatest(grad);
    const done = size <= tol || round === rounds || gain <= 1e-16 * Math.max(1, Math.abs(value));
    yield { round, theta, value, size, step: t, done };
    if (done) return;
  }
}
/** The last thing a generator gives: last(lbfgs(…)). */
export function last(list) { let r; for (r of list); return r; }
/** The greatest |entry|. */
export function greatest(g) { let m = 0; for (let i = 0; i < g.length; i++) { const v = Math.abs(g[i]); if (v > m || v !== v) m = v; } return m; }
