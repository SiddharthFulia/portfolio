// Stochastic gradient descent on losses of two parameters that are means over rows: each step sees only a few of the rows.
// Three ways to take the rows, and the stochastic differential equation that describes the walk, side by side with it.
import { fieldOf, thin } from '../../core/fit.js';
import { bendsAt, choices, eig2, inside, landscape, lowest } from '../_landscapes/landscapes.js';
import { heights, judged, num, pair, settle, spot, walkOf } from '../_landscapes/walk.js';

/** The rate at step t (from 0): η₀ / (1 + t/τ)^p with τ = the steps of one round. */
export const rateAt = (t, { eta, tau, power }) => (power > 0 ? eta / (1 + t / tau) ** power : eta);

/** One number of chance for each direction, with the covariance [s_aa, s_ab, s_bb]. */
const shake = ([aa, ab, bb], u, v) => { const p = Math.sqrt(Math.max(0, aa)), q = p > 0 ? ab / p : 0; return [p * u, q * u + Math.sqrt(Math.max(0, bb - q * q)) * v]; };

/**
 * The noise ball around a low place for a fixed rate: covariance C of the place, and the mean height of the loss above the place.
 * equation: HC + CH = ηΣ/m, from the differential equation. steps: C = (I − ηH)C(I − ηH) + η²Σ/m, exact for steps on a parabola with equal noise.
 */
export function ballOf(land, at, eta, size, steps = false) {
  const { values, vectors } = eig2(land.bend(...at)), S = land.spread(...at), dir = (p, q) => p[0] * (S[0] * q[0] + S[1] * q[1]) + p[1] * (S[1] * q[0] + S[2] * q[1]);
  const c = (i, j) => { const under = values[i] + values[j] - (steps ? eta * values[i] * values[j] : 0); return under > 0 ? (eta * dir(vectors[i], vectors[j])) / (size * under) : NaN; };
  const k = [c(0, 0), c(0, 1), c(1, 1)], [p, q] = vectors;
  return {
    C: [k[0] * p[0] * p[0] + 2 * k[1] * p[0] * q[0] + k[2] * q[0] * q[0], k[0] * p[0] * p[1] + k[1] * (p[0] * q[1] + p[1] * q[0]) + k[2] * q[0] * q[1], k[0] * p[1] * p[1] + 2 * k[1] * p[1] * q[1] + k[2] * q[1] * q[1]],
    height: 0.5 * (values[0] * k[0] + values[1] * k[2]),
  };
}

/** One step of the equation dθ = −∇L dt + √(ηΣ/m) dW over the time η, in `parts` short steps (Heun's method for the drift). */
export function drift(land, theta, eta, size, rng, parts) {
  const h = eta / parts;
  for (let k = 0; k < parts; k++) {
    const g = land.slope(theta[0], theta[1]), w = shake(land.spread(theta[0], theta[1]), rng.normal(), rng.normal()), f = Math.sqrt((h * eta) / size);
    const s = land.slope(theta[0] - h * g[0] + f * w[0], theta[1] - h * g[1] + f * w[1]);
    theta[0] += -(h / 2) * (g[0] + s[0]) + f * w[0]; theta[1] += -(h / 2) * (g[1] + s[1]) + f * w[1];
  }
}

/** The rows of every step: shuffled anew each round, drawn by chance with repeats, or always in the same order. */
export function picker(way, rows, size, rng) {
  const order = Int32Array.from({ length: rows }, (_, i) => i), many = Math.ceil(rows / size), free = new Int32Array(size);
  return (t) => {
    if (way === 'draw' || way === 'equation') { for (let i = 0; i < size; i++) free[i] = rng.int(rows); return free; }
    const k = t % many;
    if (k === 0 && way === 'shuffle') rng.shuffle(order);
    return order.subarray(k * size, Math.min(rows, (k + 1) * size));
  };
}

// the middle and the covariance of a crowd of places
function crowdOf(P) {
  const n = P.length / 2;
  let a = 0, b = 0, aa = 0, ab = 0, bb = 0;
  for (let i = 0; i < n; i++) { a += P[2 * i] / n; b += P[2 * i + 1] / n; }
  for (let i = 0; i < n; i++) { const u = P[2 * i] - a, v = P[2 * i + 1] - b; aa += u * u / n; ab += u * v / n; bb += v * v / n; }
  return { middle: [a, b], C: [aa, ab, bb], wide: Math.sqrt(aa + bb) };
}
// the ellipse that holds 86 % of a bell-shaped crowd (two deviations), as a closed line. `from` turns where it begins, so that two names stand apart
function ring(land, { middle, C }, from = 0) {
  const { values, vectors: [p, q] } = eig2(C), r = Math.sqrt(Math.max(0, values[0])) * 2, s = Math.sqrt(Math.max(0, values[1])) * 2;
  return Array.from({ length: 41 }, (_, i) => { const w = (i / 20) * Math.PI + from, c = r * Math.cos(w), d = s * Math.sin(w); return inside(land, [middle[0] + c * p[0] + d * q[0], middle[1] + c * p[1] + d * q[1]]); });
}

function* train({ params, way, rng, look }) {
  const { ground, rate, rounds, power } = params, land = landscape(ground), size = Math.min(params.size, land.rows), many = Math.ceil(land.rows / size), of = rounds * many;
  const start = land.start, low = lowest(land, start), big = bendsAt(land, ...low.at)[0], eta = (rate * 2) / big, fall = { eta, tau: many, power };
  const theta = Float64Array.from(start), g = new Float64Array(2), pick = picker(way, land.rows, size, rng), equation = way === 'equation', parts = Math.max(3, Math.min(10, Math.ceil(eta * big * 8)));
  const middle = [0, 0], half = Math.floor(of / 2);                  // the mean of all places of the second half
  let loss = land.f(...start), best = loss, kept = [...start], done = 0, seen = 0, sum = 0, squares = 0, lost = false;
  const first = loss, room = 1e4 * (first - land.least + 1), full = (p) => { const v = land.f(p[0], p[1]); return v === v ? v : Infinity; };
  const calm = (k) => ({ equation: ballOf(land, low.at, rateAt(k, fall), size).height, steps: ballOf(land, low.at, rateAt(k, fall), size, true).height });
  const result = () => { const at = lost ? kept : [...theta], b = calm(0), safe = (v) => (Number.isFinite(v) ? v : -1); return { ground, size, theta: Float64Array.from(at), loss: full(at), middle: seen ? [...middle] : at, steps: done, rate: eta, ball: { equation: safe(b.equation), steps: safe(b.steps) } }; };
  const scene = look ? pictures() : null, values = () => ({ loss, ...(scene ? scene.values() : {}), rate: rateAt(Math.min(done, of - 1), fall) });

  if (yield look ? { phase: 'start', step: 0, of, say: `The start is ${spot(start)}, the loss ${num(loss)}. Each step sees ${size} of ${land.rows} rows, the rate is ${num(eta)}.`, eq: 'risk', put: { n: land.rows }, values: values(), views: scene.views(true) }
    : { phase: 'start', step: 0, of, values: values() }) return result();
  const keep = look ? thin(of, 96) : () => false;
  let shown = 0;

  for (let t = 0; t < of; t++) {
    const now = rateAt(t, fall), near = look && t < 3, old = [theta[0], theta[1]], before = loss, step = t + 1;
    sum += now; squares += now * now;
    if (equation) {
      if (near) {
        const d = land.slope(...old), S = land.spread(...old);
        yield { phase: 'drift', step: t, of, say: `The slope of all rows pulls by ${spot([-now * d[0], -now * d[1]])} in the time ${num(now)}.`, eq: 'equation', put: { eta: num(now), m: size }, values: values(), views: {} };
        yield { phase: 'shake', step: t, of, say: `Chance adds a push. Its usual size in this time is ${num(now * Math.sqrt(S[0] / size))} along a and ${num(now * Math.sqrt(S[2] / size))} along b.`, eq: 'noise', put: { eta: num(now), m: size }, values: values(), views: {} };
      }
      drift(land, theta, now, size, rng, parts);
    } else {
      const rows = pick(t);
      land.part(theta, g, rows);
      if (near) {
        const d = land.slope(...old), list = Array.from(rows, (r) => r + 1);
        yield { phase: 'draw', step: t, of, say: `Step ${step} takes ${list.length === 1 ? 'row' : `${list.length} of the ${land.rows} rows:`} ${list.slice(0, 6).join(', ')}${list.length > 6 ? ' and more' : ''}.`, eq: 'estimate', put: { m: list.length }, values: values(), views: { 'plane:slopes': scene.slopes(old, rows) } };
        yield { phase: 'slope', step: t, of, say: `The slope of these rows is ${spot(g)}, that of all rows is ${spot(d)}. It is off by ${num(Math.hypot(g[0] - d[0], g[1] - d[1]))}.`, eq: 'estimate', put: { g: spot(g) }, values: values(), views: { 'plane:slopes': scene.slopes(old, rows, g) } };
      }
      theta[0] -= now * g[0]; theta[1] -= now * g[1];
    }
    const heavy = look || step % 64 === 0 || step === of, high = full(theta);
    done = step;
    if (!(high - land.least <= room)) { theta[0] = old[0]; theta[1] = old[1]; lost = true; done = t; } else {
      loss = high;
      if (high < best) { best = high; kept = [theta[0], theta[1]]; }
      if (step > half) { seen++; middle[0] += (theta[0] - middle[0]) / seen; middle[1] += (theta[1] - middle[1]) / seen; }
    }
    const over = lost || step === of;
    if (look) scene.step(t, near || over || keep(step));
    if (lost) { theta.set(kept); loss = best; }        // the last frame shows what comes back: the best place
    if (!(over || (look ? near || keep(step) : heavy && step % 4096 === 0))) continue;
    if (!look) { if (yield { phase: over ? 'done' : 'step', step, of, values: values() }) break; if (over) break; continue; }
    const turned = Math.floor(step / many) > Math.floor(shown / many), round = Math.floor(step / many);
    shown = step;
    const frame = { phase: over ? 'done' : near ? 'step' : turned ? 'round' : 'step', step, of, values: values(), views: scene.views(false) };
    if (lost) Object.assign(frame, { say: `The steps are too long for so few rows: after ${num(step)} steps the loss is out of all bounds. Kept: the best place so far, ${spot(kept)}, with a loss of ${num(best)}.`, eq: 'step', put: { eta: num(now) } }), (frame.views.surface.at = inside(land, kept));
    else if (over) Object.assign(frame, scene.ending());
    else if (near) Object.assign(frame, { say: `Step ${step} goes to ${spot(theta)}. The loss of all rows ${pair(before, loss)}.`, eq: equation ? 'equation' : 'step', put: { eta: num(now) } });
    else if (turned) Object.assign(frame, { say: `Round ${round} is over. ${scene.sentence()}`, eq: power > 0 ? 'falling' : 'ball', put: power > 0 ? { eta: num(rateAt(t, fall)), sum: num(sum), squares: num(squares) } : { eta: num(now), m: size } });
    else Object.assign(frame, { say: `Step ${num(step)}: the loss of all rows is ${num(loss)}. The mean over ${scene.crowd} runs is ${num(scene.height())}.`, eq: equation ? 'equation' : 'step', put: { eta: num(now) } });
    if (yield frame) break;
    if (over) break;
  }
  return result();

  /* ── What a watched run shows beside itself: many runs with other chance, the same work with all rows, what the equation says ── */
  function pictures() {
    const work = of * (size + (equation ? parts * (land.data ? land.rows : 1) : 0)), crowd = Math.max(24, Math.min(160, Math.floor((land.data ? 4e6 : 4e7) / work)));
    const chance = rng.fork('picture'), P = Float64Array.from({ length: 2 * crowd }, (_, i) => start[i % 2]), Q = equation ? P.slice() : null;
    const pickers = Array.from({ length: crowd }, (_, i) => picker(equation ? 'draw' : way, land.rows, size, chance.fork(i))), p = new Float64Array(2), h = new Float64Array(2);
    const rest = settle(land, start), walk = walkOf(land, { curve: rest.curve }), calmly = Float64Array.from(start), calmPath = [[...start]];
    // The part of the landscape that is shown: all of it at first, then closer and closer around the crowd and its resting place, by halves.
    const wide = land.x[1] - land.x[0], tall = land.y[1] - land.y[0], rests = land.goals.filter((q) => q.kind !== 'saddle').map((q) => q.at);
    const fieldAt = ([a, b], z) => { const u = (wide * z) / 2, v = (tall * z) / 2; return fieldOf((X, n) => Float64Array.from({ length: n }, (_, i) => land.height(land.f(X[2 * i], X[2 * i + 1]))), { x0: a - u, x1: a + u, y0: b - v, y1: b + v }, 64, 48); };
    const centre = [(land.x[0] + land.x[1]) / 2, (land.y[0] + land.y[1]) / 2], part = { z: 1, at: centre };
    let field = fieldAt(centre, 1), moves = 0, others = 0;
    const away = (a, b, [u, v]) => Math.hypot((u - a) / wide, (v - b) / tall);
    // In the second half the runs have chosen their hollow. Where most of them are, there the spread is measured, and the others are counted
    const together = (t) => {
      others = 0;
      if (rests.length < 2 || t < of / 2) return crowdOf(P);
      const home = Array.from({ length: crowd }, (_, i) => rests.reduce((best, q, k) => (away(P[2 * i], P[2 * i + 1], q) < away(P[2 * i], P[2 * i + 1], rests[best]) ? k : best), 0));
      const count = rests.map((_, k) => home.filter((v) => v === k).length), most = count.indexOf(Math.max(...count));
      others = crowd - count[most];
      return crowdOf(others ? Float64Array.from({ length: 2 * crowd }, (_, i) => i).filter((i) => home[i >> 1] === most).map((i) => P[i]) : P);
    };
    const closer = (x, y, rings) => {
      const far = (q) => away(now.middle[0], now.middle[1], q), home = rests.reduce((a, b) => (far(b) < far(a) ? b : a));
      let [x0, x1, y0, y1] = [home[0], home[0], home[1], home[1]];
      const hold = (a, b) => { if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; };
      for (let i = 0; i < x.length; i++) hold(x[i], y[i]);
      for (const l of rings) for (const q of l.points) hold(q[0], q[1]);
      const need = Math.max((x1 - x0) / wide, (y1 - y0) / tall) / 0.8;
      let { z, at } = part;
      while (z < 1 && z < need) z *= 2;
      while (z > 1 / 32 && z / 2 > need * 1.15) z /= 2;
      const u = (wide * z) / 2, v = (tall * z) / 2, out = x0 < at[0] - u || x1 > at[0] + u || y0 < at[1] - v || y1 > at[1] + v;
      if (moves > 24) z = 1;
      if (z === part.z && (!out || z === 1)) return false;
      moves++;
      const keep = (c, [lo, hi], half) => Math.max(lo + half, Math.min(hi - half, c));
      part.z = z; part.at = z === 1 ? centre : [keep((x0 + x1) / 2, land.x, u), keep((y0 + y1) / 2, land.y, v)]; field = fieldAt(part.at, z);
      return true;
    };
    // the middle and the covariance that the equation says: dμ/dt = −∇L(μ), dC/dt = −HC − CH + ηΣ/m
    const M = { middle: [...start], C: [0, 0, 0] };
    const moments = (now) => {
      const n = Math.max(4, Math.ceil(now * big * 12)), s = now / n;
      for (let k = 0; k < n; k++) {
        const [a, b] = M.middle, [x, y, z] = M.C, d = land.slope(a, b), H = land.bend(a, b), S = land.spread(a, b), f = now / size;
        M.middle = [a - s * d[0], b - s * d[1]];
        M.C = [x + s * (f * S[0] - 2 * (H[0] * x + H[1] * y)), y + s * (f * S[1] - H[0] * y - H[1] * z - H[1] * x - H[2] * y), z + s * (f * S[2] - 2 * (H[1] * y + H[2] * z))];
      }
      for (const v of [...M.middle, ...M.C]) if (!(Math.abs(v) < 1e6)) { M.C = [0, 0, 0]; M.off = true; }
    };
    const all = (T) => { let s = 0; for (let i = 0; i < crowd; i++) s += Math.min(room, full([T[2 * i], T[2 * i + 1]])) / crowd; return s; };
    let high = loss, now = crowdOf(P), other = Q && crowdOf(Q);
    walk.add(theta);
    const api = {
      crowd, height: () => high,
      values: () => ({ allRuns: high, spread: now.wide, ...(other ? { spreadOfSteps: other.wide } : {}) }),
      step(t, draw) {
        const r = rateAt(t, fall);
        for (let i = 0; i < crowd; i++) {
          for (const T of Q ? [P, Q] : [P]) {
            const a = T[2 * i], b = T[2 * i + 1];
            p[0] = a; p[1] = b;
            if (T === P && equation) drift(land, p, r, size, chance, parts);
            else { land.part(p, h, pickers[i](t)); p[0] -= r * h[0]; p[1] -= r * h[1]; }
            const fine = Math.abs(p[0]) < 1e3 && Math.abs(p[1]) < 1e3;
            T[2 * i] = fine ? p[0] : a; T[2 * i + 1] = fine ? p[1] : b;
          }
        }
        if (!M.off) moments(r);
        if ((t + 1) % many === 0) { const s = land.slope(calmly[0], calmly[1]); calmly[0] -= eta * s[0]; calmly[1] -= eta * s[1]; if (draw || t < 200) calmPath.push(inside(land, calmly)); }
        if (!lost) walk.add(theta, draw);
        if (draw) { high = all(P); now = together(t); if (Q) other = crowdOf(Q); }
      },
      views(whole) {
        const x = new Float32Array(crowd), y = new Float32Array(crowd);
        for (let i = 0; i < crowd; i++) { const q = inside(land, [P[2 * i], P[2 * i + 1]]); x[i] = q[0]; y[i] = q[1]; }
        const lines = [{ label: `${crowd - others} runs, two deviations`, points: ring(land, now), tone: 'main' }];
        if (other) lines.push({ label: 'the same for steps on few rows', points: ring(land, other, Math.PI), tone: 'b' });
        else if (!M.off) lines.push({ label: 'what the equation says', points: ring(land, M, Math.PI), tone: 'b', dash: true });
        const height = (q) => Math.max(0, Math.min(room, full(q)) - land.least), moved = closer(x, y, lines);
        return {
          surface: walk.surface(whole, [{ label: 'all rows each step', path: calmPath.slice(), tone: 'b' }]),
          plane: { ...(whole ? { title: `${crowd} runs at once`, field, axes: land.axes, marks: land.goals.filter((q) => q.kind === 'lowest').map((q) => ({ x: q.at[0], y: q.at[1], label: 'lowest', tone: 'good' })) } : {}), ...(moved ? { field } : {}), points: { x, y }, lines },
          bars: { title: 'Loss above lowest', items: [{ label: 'this run', value: height(theta), tone: 'main' }, { label: `mean of ${crowd} runs`, value: Math.max(0, high - land.least), tone: 'a' }, { label: 'middle of the second half', value: height(seen ? middle : theta), tone: 'c' }, { label: 'all rows, same work', value: height(calmly), tone: 'b' }] },
          'plane:slopes': api.slopes(whole ? start : theta),
        };
      },
      // the gradient of every single row at one place, the rows of the batch lit, and the two means
      slopes(at, rows = null, mean = null) {
        const n = land.rows, x = new Float32Array(n), y = new Float32Array(n), q = new Float64Array(2), d = land.slope(at[0], at[1]);
        for (let i = 0; i < n; i++) { land.part(at, q, [i]); x[i] = q[0]; y[i] = q[1]; }
        return { title: 'Slope of each row', points: { x, y }, lit: rows ? [...new Set(rows)] : [], marks: [{ x: d[0], y: d[1], label: 'all rows', tone: 'b' }, ...(mean ? [{ x: mean[0], y: mean[1], label: 'this batch', tone: 'main' }] : [])], axes: { x: 'slope along a', y: 'slope along b' } };
      },
      sentence: () => (others ? `${others} of ${crowd} runs ${others > 1 ? 'are' : 'is'} in another hollow. The rest spread by ${num(now.wide)}.` : other ? `The runs of the equation spread by ${num(now.wide)}, the runs with steps by ${num(other.wide)}.` : M.off ? `${crowd} runs spread by ${num(now.wide)}, their mean loss is ${num(high)}.` : `${crowd} runs spread by ${num(now.wide)}, the equation says ${num(Math.sqrt(Math.max(0, M.C[0] + M.C[2])))}.`),
      ending: () => ({ say: `After ${num(of)} steps the loss is ${num(loss)}, over ${crowd} runs ${num(high)}. The middle of the second half has ${num(full(seen ? middle : theta))}, the lowest possible is ${num(land.least)}.`, eq: power > 0 ? 'falling' : 'ball', put: { eta: num(rateAt(of - 1, fall)), m: size } }),
    };
    return api;
  }
}

export default {
  slug: 'stochastic-gradient-descent',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'ground', label: 'Landscape', kind: 'choice', choices: choices('regression', 'regression-raw', 'logistic', 'network', 'bowl', 'valley', 'valleys', 'saddle', 'rough'), def: 'regression', say: 'The loss to walk on. The first four are real losses of small models on 40 penguins.' },
    { id: 'size', label: 'Rows in a batch', sign: 'm', kind: 'whole', min: 1, max: 64, step: 1, def: 4, say: 'How many rows decide each step. Few rows make quick steps that shake.' },
    { id: 'rate', label: 'Learning rate, 1 is the limit for all rows', sign: '\\eta\\,\\lambda_{\\max}/2', kind: 'number', min: 0.005, max: 1, step: 0.005, def: 0.1, log: true, say: 'In parts of 2/λ. With few rows the steps have to be shorter than with all rows.' },
    { id: 'power', label: 'How fast the rate falls', sign: 'p', kind: 'number', min: 0, max: 1.5, step: 0.05, def: 0, say: '0 keeps the rate. Above 0.5 and up to 1 the walk comes to rest at the right place.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 1, max: 200, step: 1, def: 30, log: true, say: 'How many times all rows are seen.' },
  ],
  ways: [
    { id: 'shuffle', label: 'Shuffled rounds', say: 'The rows are mixed each round and cut into batches, so each row comes once.' },
    { id: 'draw', label: 'Drawn by chance', say: 'Every batch is drawn from all rows. A row may come twice, another not at all.' },
    { id: 'order', label: 'Always the same order', say: 'The rows come as they stand in the table. Nothing is mixed.' },
    { id: 'equation', label: 'As an equation with noise', say: 'No batches: the slope of all rows plus a push of chance of the right size.' },
  ],
  where: ['browser', 'server'],
  cost: ({ params, way, look }) => { const m = Math.min(64, params.size), steps = params.rounds * Math.ceil(64 / m); return { ops: 1e6 + steps * (way === 'equation' ? 30000 : 400 + 40 * m) + (look ? 1.5e9 : 0), bytes: 2e6 + (look ? 1.6e7 : 0) }; },
  grads: ({ rng }) => choices().flatMap(([id, label]) => {
    const land = landscape(id), start = Float64Array.from([land.x, land.y], ([l, h]) => l + rng.next() * (h - l)), rows = rng.some(land.rows, 5);
    return [{ name: `${label}, 5 rows`, start, f: (theta, grad) => land.part(theta, grad, rows) }];
  }),
  train,
  predict: heights,
  score: judged,
  scoreNames: { loss: { label: 'Loss of all rows', better: 'down', form: 'number' }, slope: { label: 'Length of the slope', better: 'down', form: 'number' }, distance: { label: 'Distance from the lowest place', better: 'down', form: 'number' } },
  save: ({ ground, size, theta, loss, middle, steps, rate, ball }) => ({ ground, size, theta: Array.from(theta), loss, middle: Array.from(middle), steps, rate, ball }),
  load: (s) => ({ ...s, theta: Float64Array.from(s.theta) }),
};
