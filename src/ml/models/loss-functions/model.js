// Loss functions: one guess for many rows, and eight ways to say how bad it is. Each loss has another best guess: the mean, the
// median, a quantile, a share. The run walks there along the slope, then finds the place where the slope is zero exactly, then
// pulls one value far away (or changes the share of a class) and watches what the best guess does.
import { fitTo, flowOf, rk4, say, sayPair, thin } from '../../core/fit.js';
import { schedules } from '../../core/optim.js';

/* ── The losses. First four: of the error e = guess − value. Next three: of the margin m = score · (±1), positive when right ── */
const sigmoid = (z) => 1 / (1 + Math.exp(-z)), logUp = (z) => Math.max(0, z) + Math.log1p(Math.exp(-Math.abs(z))); // log(1 + eᶻ)
const OF_ERROR = {
  squares: { f: (e) => (e * e) / 2, d: (e) => e },
  absolute: { f: (e) => Math.abs(e), d: (e) => Math.sign(e) },
  huber: { f: (e, { edge: k }) => (Math.abs(e) <= k ? (e * e) / 2 : k * (Math.abs(e) - k / 2)), d: (e, { edge: k }) => Math.min(k, Math.max(-k, e)) },
  pinball: { f: (e, { tau }) => (e < 0 ? -tau * e : (1 - tau) * e), d: (e, { tau }) => (e < 0 ? -tau : e > 0 ? 1 - tau : 0) },
};
const OF_MARGIN = {
  logistic: { f: (m) => logUp(-m), d: (m) => -sigmoid(-m) },
  hinge: { f: (m) => Math.max(0, 1 - m), d: (m) => (m < 1 ? -1 : 0) },
  focal: {
    f: (m, { gamma }) => sigmoid(-m) ** gamma * logUp(-m),
    d: (m, { gamma }) => -(sigmoid(-m) ** gamma) * (sigmoid(-m) + gamma * sigmoid(m) * logUp(-m)),
  },
};
const softmax = (z) => { const top = Math.max(...z), e = Array.from(z, (v) => Math.exp(v - top)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };

const TEN = [2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7, 8];
const valuesOf = ({ data, stray }, rng) => Float64Array.from([...(data === 'drawn' ? Array.from({ length: 40 }, () => Math.round(40 * Math.exp(0.7 * rng.normal())) / 10) : TEN), stray]);
/** 100 rows: how many are of class 1, and for four classes how the rest is shared out. */
const countsOf = (share) => { const a = Math.round(100 * share), b = Math.round(((100 - a) * 4) / 7), c = Math.round(((100 - a) * 2) / 7); return [a, b, c, 100 - a - b - c]; };

/** A place where a falling-then-rising slope is zero, between lo and hi: halving until no number lies between. */
function zeroOf(slope, lo, hi) {
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (mid <= lo || mid >= hi) break; if (slope(mid) < 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/** The value below which a share tau of the rows lies. Between two values every guess is equally good: then the middle of both. */
function quantile(values, tau) {
  const v = Float64Array.from(values).sort(), n = v.length, at = n * tau, near = Math.round(at);
  if (Math.abs(at - near) < 1e-9 && near > 0 && near < n) return (v[near - 1] + v[near]) / 2;
  return v[Math.min(n - 1, Math.max(0, Math.ceil(at - 1e-9) - 1))];
}
/** The exact best guess. For two classes it is a score z, for four classes a list of shares. */
function bestOf(way, values, share, p) {
  const n = values.length, lo = Math.min(...values), hi = Math.max(...values);
  switch (way) {
    case 'squares': return values.reduce((a, b) => a + b, 0) / n;
    case 'absolute': return quantile(values, 0.5);
    case 'pinball': return quantile(values, p.tau);
    case 'huber': {                                      // the slope is made of straight pieces that bend at value ± edge: find the piece, then solve it
      const slope = (c) => values.reduce((s, v) => s + OF_ERROR.huber.d(c - v, p), 0), bends = Array.from(values).flatMap((v) => [v - p.edge, v + p.edge]).sort((a, b) => a - b);
      let a = lo, b = hi;
      if (!(hi > lo)) return lo;
      for (const c of bends) { if (c <= a || c >= b) continue; const s = slope(c); if (s < 0) a = c; else if (s > 0) { b = c; break; } else { let end = c; for (const e of bends) if (e > c && slope(e) === 0) end = e; return (c + end) / 2; } }
      const s = slope(a), t = slope(b);
      return t > s ? a - (s * (b - a)) / (t - s) : (a + b) / 2;
    }
    case 'logistic': return Math.log(share / (1 - share));
    case 'hinge': return share > 0.5 ? 1 : share < 0.5 ? -1 : 0;
    case 'focal': return zeroOf((z) => share * OF_MARGIN.focal.d(z, p) - (1 - share) * OF_MARGIN.focal.d(-z, p), -40, 40);
    default: return countsOf(share).map((c) => c / 100);
  }
}

/** Where the sweep looks: the stray from 5 to 60, or the share of class 1 from 5 % to 95 %. */
const placesOf = (isValue) => Float64Array.from({ length: isValue ? 12 : 10 }, (_, k) => (isValue ? 5 + 5 * k : (5 + 10 * k) / 100));

/** One way with its rows: theta is the guess, the score, or four scores. */
function problem(way, params, rng) {
  const values = valuesOf(params, rng), p = params, counts = countsOf(p.share), share = counts[0] / 100;
  if (OF_ERROR[way]) {
    const { f, d } = OF_ERROR[way], n = values.length;
    return { kind: 'value', values, share, n, size: 1, start: Float64Array.of(p.first), loss: ([c], v = values) => { let s = 0; for (let i = 0; i < n; i++) s += f(c - v[i], p); return s / n; }, grad: ([c]) => { let s = 0; for (let i = 0; i < n; i++) s += d(c - values[i], p); return [s / n]; } };
  }
  if (OF_MARGIN[way]) {
    const { f, d } = OF_MARGIN[way];
    return { kind: 'class', values, share, n: 100, size: 1, start: Float64Array.of(p.score), loss: ([z]) => share * f(z, p) + (1 - share) * f(-z, p), grad: ([z]) => [share * d(z, p) - (1 - share) * d(-z, p)] };
  }
  const t = counts.map((c) => c / 100), entropy = -t.reduce((s, v) => s + (v > 0 ? v * Math.log(v) : 0), 0);
  const logs = (z) => { const top = Math.max(...z), all = Math.log(Array.from(z, (v) => Math.exp(v - top)).reduce((a, b) => a + b, 0)); return Array.from(z, (v) => v - top - all); };
  return { kind: 'classes', values, share, t, entropy, n: 100, size: 4, start: Float64Array.of(p.score, 0, 0, 0), loss: (z) => -logs(z).reduce((s, l, k) => s + t[k] * l, 0), grad: (z) => softmax(z).map((q, k) => q - t[k]) };
}

/* ── The gradient flow dc/dt = −J′(c): the slopes that are steps are walked from jump to jump exactly, the smooth ones with tiny steps ── */
function flowPath(way, P, params, time) {
  if (way === 'absolute' || way === 'pinball' || way === 'hinge') {
    const stops = (way === 'hinge' ? [-1, 1] : Array.from(P.values)).sort((a, b) => a - b), path = [[0, P.start[0]]];
    let t = 0, c = P.start[0];
    for (let k = 0; k < 400 && t < time; k++) {
      const push = -P.grad([c + 1e-9])[0], pull = -P.grad([c - 1e-9])[0], v = push > 0 ? push : pull < 0 ? pull : 0;
      if (Math.abs(v) < 1e-12) break;                    // both sides push back here: the flow rests
      const next = v > 0 ? stops.find((s) => s > c + 1e-9) : stops.findLast((s) => s < c - 1e-9), need = next === undefined ? Infinity : (next - c) / v;
      if (t + need >= time) { c += v * (time - t); t = time; } else { c = next; t += need; }
      path.push([t, c]);
    }
    if (t < time) path.push([time, c]);
    return { path, all: null };
  }
  const steps = 3 * Math.ceil(Math.max(240, 2 * time) / 3), all = rk4((z, t, out) => { const g = P.grad(z); for (let i = 0; i < out.length; i++) out[i] = -g[i]; }, P.start, time, steps);
  const every = steps / 120;
  return { path: Array.from({ length: 121 }, (_, i) => Math.round(i * every)).map((i) => [(i * time) / steps, all[i][0]]), all };
}

/* ── Pictures ── */
const ONE = { value: 'error, guess − value', class: 'margin, positive when right', classes: 'score of the right class' };
function painter(way, P, params) {
  const { kind, values, share, start } = P, isValue = kind === 'value', n = values.length, last = n - 1;
  const shown = (theta) => (isValue || way === 'hinge' ? theta[0] : kind === 'class' ? sigmoid(theta[0]) : softmax(theta)[0]);
  const box = isValue ? fitTo([[0, start[0]], ...Array.from(values, (v) => [0, v])], { air: 0.08 }) : { y0: Math.min(-3.5, start[0] - 0.5), y1: Math.max(3.5, start[0] + 0.5) };
  const into = (v) => Math.min(box.y1, Math.max(box.y0, v));          // a walk that runs away stays at the edge of the picture
  const grid = (lo, hi, k = 81) => Float64Array.from({ length: k }, (_, i) => lo + ((hi - lo) * i) / (k - 1));
  const { f, d } = OF_ERROR[way] ?? OF_MARGIN[way] ?? { f: (z) => Math.log(Math.exp(z) + 3) - z, d: (z) => Math.exp(z) / (Math.exp(z) + 3) - 1 }; // four classes, the other scores 0
  const reach = way === 'huber' ? Math.max(4, Math.min(20, 2 * params.edge)) : 4, e = grid(-reach, reach);
  const order = Float64Array.from(values, (_, i) => i + 1), hundred = Float64Array.from({ length: 100 }, (_, i) => i + 1), isOne = Float64Array.from(hundred, (i) => (i <= Math.round(100 * share) ? 1 : 0));
  const level = (c, label, tone, dash, far = isValue ? n + 0.5 : 100.5) => ({ points: [[0.5, c], [far, c]], tone, label, ...(dash ? { dash: true } : {}) });
  return {
    shown, reach, at: (x) => [f(x, params), d(x, params)],
    one: () => ({
      title: 'One row: the loss and its slope', x: e, at: 0, axes: { x: ONE[kind], y: 'loss and slope' },
      lines: [{ label: 'loss', y: Float64Array.from(e, (x) => f(x, params)), tone: 'main' }, { label: 'slope', y: Float64Array.from(e, (x) => d(x, params)), tone: 'b' },
        ...(way === 'squares' || kind === 'classes' ? [] : [isValue ? { label: 'half the square', y: Float64Array.from(e, (x) => (x * x) / 2), tone: 'quiet', dash: true } : { label: 'wrong or not', y: Float64Array.from(e, (x) => (x < 0 ? 1 : 0)), tone: 'quiet', dash: true }])],
    }),
    all(theta, whole) {
      const x = grid(box.y0, box.y1, 161), at = (v) => [v, ...theta.slice(1)], name = isValue ? 'guess' : kind === 'class' ? 'score' : 'score of class 1, the others as they are';
      return whole || P.size > 1 ? { title: 'All rows: the mean loss and its slope', x, at: into(theta[0]), axes: { x: name, y: 'mean loss and slope' }, lines: [{ label: 'mean loss', y: Float64Array.from(x, (v) => P.loss(at(v))), tone: 'main' }, { label: 'slope', y: Float64Array.from(x, (v) => P.grad(at(v))[0]), tone: 'b' }] } : { at: into(theta[0]) };
    },
    plane(theta, v = values, more = []) {
      if (isValue) return { title: 'The values and the guess', points: { x: order, y: Float64Array.from(v) }, axes: { x: 'row', y: 'value' }, lines: [level(into(theta[0]), 'guess', 'main'), ...more], marks: [{ x: n, y: v[last], label: 'the stray', tone: 'bad' }], links: n <= 50 ? Array.from(v, (q, i) => [i + 1, q, i + 1, into(theta[0]), q > theta[0] ? 'a' : 'b']) : null };
      if (kind === 'class') { const low = way === 'hinge' ? -1 : 0; return { title: '100 rows and the answer for all of them', points: { x: hundred, y: Float64Array.from(isOne, (c) => (c ? 1 : low)), c: isOne }, axes: { x: 'row', y: way === 'hinge' ? 'score' : 'probability of class 1' }, lines: [level(shown(theta), 'answer', 'main'), ...more] }; }
      const q = softmax(theta); return { title: 'The true shares and the guessed ones', points: { x: [1, 2, 3, 4], y: P.t, c: [0, 1, 2, 3] }, axes: { x: 'class', y: 'share of the rows' }, marks: q.map((s, k) => ({ x: k + 1, y: s, label: `guess ${say(s, 2)}`, tone: 'main' })), links: q.map((s, k) => [k + 1, s, k + 1, P.t[k], s < P.t[k] ? 'a' : 'b']), lines: more };
    },
    /** What every row pulls at the guess: the slope turned round, as its part of the mean. */
    bars(theta) {
      const tone = (v) => (v < 0 ? 'b' : 'a');
      if (isValue) return { title: 'How each value pulls at the guess', items: Array.from(values, (v, i) => { const pull = -d(theta[0] - v, params) / n; return { label: i === last ? `stray ${say(v)}` : say(v), value: pull, tone: i === last ? 'bad' : tone(pull) }; }) };
      if (kind === 'class') { const up = -share * d(theta[0], params), down = (1 - share) * d(-theta[0], params); return { title: 'How both classes pull at the score', items: [{ label: `${Math.round(100 * share)} rows of class 1`, value: up, tone: 'a' }, { label: `${Math.round(100 - 100 * share)} rows of class 0`, value: down, tone: 'b' }, { label: 'together', value: up + down, tone: 'main' }] }; }
      return { title: 'How the rows pull at each score', items: P.grad(theta).map((g, k) => ({ label: `class ${k + 1}`, value: -g, tone: tone(-g) })) };
    },
    flow(T, walked) {
      const y = [box.y0, box.y1], x = [0, T], { path, all } = flowPath(way, P, params, T), seen = this.seen(walked);
      const arrows = flowOf((t, c) => { const z = all && P.size > 1 ? all[Math.min(all.length - 1, Math.round((t / T) * (all.length - 1)))] : P.start; return [1, -P.grad([c, ...z.slice(1)])[0]]; }, { x, y }, 15, 13);
      return { title: 'The guess as it flows downhill', x, y, axes: { x: 'time, the sum of all rates', y: isValue ? 'guess' : 'score' }, arrows, at: seen.at(-1), paths: [{ points: path, tone: 'quiet', dash: true, label: 'the flow' }, { points: seen, tone: 'main', label: 'the steps' }] };
    },
    /** The walk for the picture: at most 150 places. */
    seen: (walked) => { const k = Math.max(1, Math.ceil(walked.length / 150)); return walked.filter((_, i) => i % k === 0 || i === walked.length - 1).map(([t, c]) => [t, into(c)]); },
  };
}

/* ── What the exact answer means ── */
function meaning(way, P, best, params) {
  const v = P.values, n = v.length, above = v.filter((x) => x > best).length, below = v.filter((x) => x < best).length, c = say(best);
  switch (way) {
    case 'squares': return `The slope is zero at ${c}. That is the mean: all ${n} values added up, divided by ${n}.`;
    case 'absolute': return above === below ? `The slope is zero at ${c}: ${above} values pull up, ${below} pull down, all with the same force. That is the median.` : `Below ${c} the slope is negative, above it positive. ${below} values lie lower, ${above} higher, the others right on it. That is the median.`;
    case 'pinball': return `Below ${c} the slope is negative, above it positive. ${below} values lie lower, ${above} higher. That is the quantile for ${say(params.tau)}.`;
    case 'huber': { const far = v.filter((x) => Math.abs(x - best) > params.edge).length; return `The slope is zero at ${c}. ${far ? `${far} ${far === 1 ? 'value is' : 'values are'} more than ${say(params.edge)} away and ${far === 1 ? 'pulls' : 'pull'} no harder than that.` : `No value is more than ${say(params.edge)} away, so this is the mean.`}`; }
    case 'logistic': return `The slope is zero at the score ${c}. As a probability that is ${say(sigmoid(best))}, exactly the share of class 1.`;
    case 'hinge': return P.share === 0.5 ? 'Both classes are equally large: every score from −1 to 1 is equally good.' : `The best score is ${c}. It names the class with more rows, and says nothing about how many more.`;
    case 'focal': return params.gamma > 0 && P.share !== 0.5 ? `The best probability is ${say(sigmoid(best))}, but ${Math.round(100 * P.share)} % of the rows are of class 1. The focal loss pulls it to the middle.` : `The best probability is ${say(sigmoid(best))}, the share of class 1. ${params.gamma > 0 ? 'Only for classes of equal size does the focal loss hit it.' : 'With γ = 0 this is the logistic loss.'}`;
    default: return `The best shares are the true ones: ${best.map((q) => say(q, 2)).join(', ')}. The loss left over, ${say(P.entropy)}, is the entropy. KL is zero.`;
  }
}

function* train({ params, way, rng, look }) {
  const P = problem(way, params, rng), { kind } = P, isValue = kind === 'value', p = params, rate = way === 'squares' || way === 'huber' ? p.rate : p.pace, rounds = p.rounds, paint = look ? painter(way, P, p) : null;
  const best = bestOf(way, P.values, P.share, p), theta = Float64Array.from(P.start);
  const s = { way, best, walk: Array.from(theta), values: P.values, share: P.share, loss: P.loss(theta), least: 0, sweep: [], all: [] };
  const answer = (b) => (isValue || way === 'hinge' ? b : kind === 'class' ? sigmoid(b) : b[0]), asTheta = (b) => (kind === 'classes' ? Float64Array.from(b, (q) => Math.log(Math.max(q, 1e-12))) : Float64Array.of(Math.min(40, Math.max(-40, b))));
  const exact = asTheta(isValue ? 0 : best);
  if (isValue) exact[0] = best;
  s.least = P.loss(exact);
  for (const w of [...Object.keys(OF_ERROR), ...Object.keys(OF_MARGIN), 'classes']) { const b = bestOf(w, P.values, P.share, p); if (w === 'classes') s.all.push(...b); else s.all.push(w === 'logistic' || w === 'focal' ? sigmoid(b) : b); }
  s.away = false;
  const rates = Float64Array.from({ length: rounds }, (_, t) => (p.fall ? schedules.cosine(t, rounds, rate) : rate)), time = rates.reduce((a, b) => a + b, 0), walked = [[0, theta[0]]];
  const keep = look ? thin(rounds, 45) : null, CURVE = 9, places = placesOf(isValue), SWEEP = places.length, of = CURVE + rounds + 2 + SWEEP + 2, where = (v) => (isValue ? { place: v } : { share: v });
  const slopeAt = () => P.grad(theta)[0], what = isValue ? 'guess' : way === 'hinge' ? 'score' : 'probability';
  if (yield look ? {
    phase: 'start', step: 0, of, eq: 'mean', put: { n: P.n, J: say(s.loss) }, values: { loss: s.loss, slope: slopeAt() },
    say: isValue ? `${P.n} values, one of them the stray at ${say(p.stray)}, and one guess for all: ${say(theta[0])}. How bad is it?` : kind === 'class' ? `100 rows, ${Math.round(100 * P.share)} of them of class 1, and one score for all: ${say(theta[0])}. How bad is it?` : `100 rows in four classes with the shares ${P.t.map((v) => say(v, 2)).join(', ')}. The guess begins with ${softmax(theta).map((v) => say(v, 2)).join(', ')}.`,
    views: { plane: paint.plane(theta), 'series:one': paint.one(), 'series:all': paint.all(theta, true), bars: paint.bars(theta), flow: paint.flow(time, walked), 'series:sweep': sweepView() },
  } : { phase: 'start', step: 0, of, values: { loss: s.loss, slope: slopeAt() } }) return s;

  if (look) for (let k = 0; k < CURVE; k++) {            // walk along the loss of one row
    const x = -paint.reach + (2 * paint.reach * k) / (CURVE - 1), [f, d] = paint.at(x), size = say(Math.abs(x));
    const first = isValue ? (x === 0 ? 'A perfect guess' : `A guess ${size} too ${x > 0 ? 'high' : 'low'}`) : kind === 'class' ? (x === 0 ? 'A score of 0, undecided,' : `A score ${size} on the ${x > 0 ? 'right' : 'wrong'} side`) : `A score of ${say(x)} for the right class, ${say(100 * Math.exp(-f))} %,`;
    if (yield { phase: 'curve', step: k + 1, of, eq: way, put: isValue ? { e: say(x) } : kind === 'class' ? { m: say(x) } : { q_y: say(Math.exp(-f)) }, values: {}, say: `${first} costs ${say(f)}. The slope there is ${say(d)}.`, views: { 'series:one': { at: x } } }) return s;
  }

  const flow = look ? paint.flow(time, walked) : null;
  let loss = s.loss, over = false, drawn = '';
  for (let t = 0; t < rounds && !over; t++) {
    const g = P.grad(theta), old = loss, from = paint?.shown(theta), near = look && t < 3;
    if (near) over = yield { phase: 'pull', step: CURVE + t, of, eq: 'slope', put: { "J'": say(g[0]) }, values: { loss, slope: g[0] }, say: pulls(theta, g), views: { bars: paint.bars(theta), plane: paint.plane(theta) } };
    if (over) break;
    for (let i = 0; i < theta.length; i++) theta[i] -= rates[t] * g[i];
    loss = P.loss(theta); walked.push([walked.at(-1)[0] + rates[t], theta[0]]);
    s.walk = Array.from(theta); s.loss = loss;
    s.away = !(loss < 1e9 * (1 + s.least));
    if (s.away) {
      if (yield look ? { phase: 'step', step: CURVE + t + 1, of, eq: 'step', put: { eta: say(rates[t]), c: say(theta[0]) }, values: { loss, slope: slopeAt() }, say: `Step ${t + 1}: the loss has grown to ${say(loss)}. Each step jumps over the best guess and lands further away. The walk ends here.`, views: { plane: paint.plane(theta) } } : { phase: 'step', step: CURVE + t + 1, of, values: { loss } }) return s;
      break;
    }
    if (!look) { if (t % 50 === 49) over = yield { phase: 'step', step: CURVE + t + 1, of, values: { loss, slope: slopeAt() } }; continue; }
    const now = say(paint.shown(theta), 4);
    if (!near && (!keep(t + 1) || now === drawn)) continue;  // at rest: nothing new to see
    drawn = now;
    over = yield { phase: 'step', step: CURVE + t + 1, of, eq: 'step', put: { eta: say(rates[t]), c: say(theta[0]) }, values: { loss, slope: slopeAt() }, say: `Step ${t + 1}: the ${what}${kind === 'classes' ? ' of class 1' : ''} ${sayPair(from, paint.shown(theta))}. The mean loss ${sayPair(old, loss)}.`, views: { plane: paint.plane(theta), 'series:all': paint.all(theta, false), bars: paint.bars(theta), flow: { at: paint.seen(walked).at(-1), paths: [flow.paths[0], { points: paint.seen(walked), tone: 'main', label: 'the steps' }] } } };
  }
  if (over) return s;
  const gap = Math.abs(answer(kind === 'classes' ? softmax(theta) : theta[0]) - answer(best)), done = CURVE + rounds + 1;
  if (yield look
    ? { phase: 'best', step: done, of, eq: 'zero', put: { 'c^*': kind === 'classes' ? best.map((q) => say(q, 2)).join(', ') : say(answer(best), 4), J: say(s.least) }, values: { loss: s.least }, say: meaning(way, P, best, p), views: { plane: paint.plane(exact), 'series:all': paint.all(exact, false), bars: paint.bars(exact) } }
    : { phase: 'best', step: done, of, values: { loss: s.least } }) return s;

  for (let k = 0; k < SWEEP; k++) {                      // one value goes far away, or the share of class 1 goes from small to large
    const to = places[k], v = Float64Array.from(P.values);
    if (isValue) v[v.length - 1] = to;
    const b = bestOf(way, v, to, p), a = answer(b);
    s.sweep.push([to, a]);
    if (look && (yield {
      phase: 'sweep', step: done + 1 + k, of, eq: 'zero', put: { 'c^*': say(a, 4) }, values: { best: a }, views: { plane: isValue ? paint.plane([b], v) : {}, 'series:sweep': sweepView() },
      say: isValue ? `The stray is at ${say(to)}. The best guess is ${say(a, 4)}${k ? (Math.abs(a - s.sweep[0][1]) < 1e-9 ? ', the same as with the stray at 5' : `, ${say(a - s.sweep[0][1])} more than with the stray at 5`) : ''}.` : `${Math.round(100 * to)} % of the rows are of class 1. The best ${what} is ${say(a, 4)}.`,
    })) return s;
  }
  yield look
    ? { phase: 'done', step: of, of, eq: 'zero', put: { 'c^*': say(answer(best), 4) }, values: { loss: s.least }, say: way === 'hinge' && P.share === 0.5 ? `With 50 % in class 1 every score from −1 to 1 is equally good. The steps ended at ${say(theta[0])}.` : `${isValue ? `With the stray at ${say(p.stray)} the best guess is ${say(best, 4)}` : `With ${Math.round(100 * P.share)} % in class 1 the best ${what} is ${say(answer(best), 4)}`}. ${s.away ? 'The steps were too long and ran away from it.' : `After ${rounds} ${rounds === 1 ? 'step' : 'steps'} the walk ${gap ? `is ${say(gap)} away from it` : 'has arrived there'}.`}`, views: { plane: paint.plane(exact) } }
    : { phase: 'done', step: of, of, values: { loss: s.least } };
  return s;

  function pulls(now, g) {
    if (kind === 'classes') return `Each score is pulled by true share minus guessed share. Class 1: ${say(P.t[0])} − ${say(P.t[0] + g[0])} = ${say(-g[0])}.`;
    if (kind === 'class') return `${Math.round(100 * P.share)} rows pull the score up, ${Math.round(100 - 100 * P.share)} pull it down. Together the slope is ${say(g[0])}, so the score goes ${g[0] > 0 ? 'down' : g[0] < 0 ? 'up' : 'nowhere'}.`;
    const d = Array.from(P.values, (v) => OF_ERROR[way].d(now[0] - v, p)), top = -d.at(-1);
    const up = d.filter((q) => q < 0).length, down = d.filter((q) => q > 0).length;
    return `${up === 1 ? '1 value pulls' : `${up || 'No'} values pull`} up, ${down || 'none'} ${down === 1 || !down ? 'pulls' : 'pull'} down. The stray pulls ${top ? `${top > 0 ? 'up' : 'down'} with ${say(Math.abs(top))}` : 'nowhere'}. The mean slope is ${say(g[0])}.`;
  }
  // the best guess over the place of the stray, or over the share of class 1, with what the mean and the median do
  function sweepView() {
    const x = places;
    const follow = (w) => Float64Array.from(x, (to) => { const v = Float64Array.from(P.values); v[v.length - 1] = to; return bestOf(w, v, to, p); });
    const line = { label: isValue ? 'this loss' : `best ${what}`, y: Float64Array.from(s.sweep, ([, b]) => b), tone: 'main' };
    return {
      title: isValue ? 'One value goes away: what the best guess does' : 'The best answer for every share of class 1', x, at: isValue ? Math.min(60, Math.max(5, p.stray)) : P.share,
      axes: { x: isValue ? 'place of the stray' : 'share of class 1', y: isValue ? 'best guess' : `best ${what}` },
      lines: [line, ...(isValue ? [{ label: 'mean', y: follow('squares'), tone: 'b', dash: true }, { label: 'median', y: follow('absolute'), tone: 'c', dash: true }] : [{ label: 'the share itself', y: x, tone: 'b', dash: true }])],
    };
  }
}

const VALUE = ['squares', 'absolute', 'huber', 'pinball'], CLASS = ['logistic', 'hinge', 'focal', 'classes'];
export default {
  slug: 'loss-functions',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'stray', label: 'Place of the stray', sign: 'y_n', kind: 'number', min: -40, max: 60, step: 0.5, def: 20, ways: VALUE, say: 'Pull one value away from the others and watch the best guess.' },
    { id: 'edge', label: 'Edge', sign: '\\delta', kind: 'number', min: 0.05, max: 20, step: 0.05, def: 1.5, log: true, ways: ['huber'], say: 'Errors up to here are squared, larger ones count along a straight line.' },
    { id: 'tau', label: 'Quantile', sign: '\\tau', kind: 'number', min: 0.02, max: 0.98, step: 0.01, def: 0.8, ways: ['pinball'], say: 'The share of the values that should lie below the guess.' },
    { id: 'share', label: 'Share of class 1', sign: '\\pi', kind: 'number', min: 0.02, max: 0.98, step: 0.01, def: 0.2, ways: CLASS, say: 'How many of the 100 rows are of class 1.' },
    { id: 'gamma', label: 'Focus', sign: '\\gamma', kind: 'number', min: 0, max: 5, step: 0.1, def: 2, ways: ['focal'], say: 'The larger it is, the less a row counts that is already right. Zero is cross entropy.' },
    { id: 'data', label: 'Values', kind: 'choice', choices: [['ten', 'Ten and a stray'], ['drawn', '40 by chance and a stray']], def: 'ten', ways: VALUE, say: 'Those drawn by chance are skewed: many small ones, few large ones.' },
    { id: 'first', label: 'First guess', sign: 'c_0', kind: 'number', min: -40, max: 60, step: 0.5, def: 14, ways: VALUE, say: 'Where the walk begins.' },
    { id: 'score', label: 'First score', sign: 'z_0', kind: 'number', min: -4, max: 4, step: 0.1, def: 2, ways: CLASS, say: 'Where the walk begins. 0 means undecided.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.01, max: 2.5, step: 0.01, def: 0.5, log: true, ways: ['squares', 'huber'], say: 'How far each step goes. For squares it must stay below 2.' },
    { id: 'pace', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.05, max: 12, step: 0.05, def: 3, log: true, ways: ['absolute', 'pinball', ...CLASS], say: 'How far each step goes. These slopes never grow large, so it may be larger.' },
    { id: 'rounds', label: 'Steps', sign: 'T', kind: 'whole', min: 1, max: 1000, step: 1, def: 60, say: 'How many steps the walk takes before the exact answer is worked out.' },
    { id: 'fall', label: 'Let the rate fall', kind: 'switch', def: true, say: 'Losses with a corner never come to rest at a fixed rate. Falling rates help.' },
  ],
  ways: [
    { id: 'squares', label: 'Squares', say: 'Half the squared error. The best guess is the mean.' },
    { id: 'absolute', label: 'Absolute', say: 'The plain distance. The best guess is the median.' },
    { id: 'huber', label: 'Huber', say: 'Squares for small errors, a straight line for large ones.' },
    { id: 'pinball', label: 'Pinball', say: 'Too low and too high have different prices. The best guess is a quantile.' },
    { id: 'logistic', label: 'Logistic', say: 'Minus the log of the probability of what happened. Also called binary cross entropy.' },
    { id: 'hinge', label: 'Hinge', say: 'Nothing to pay when a row is right with a margin of 1. Used by support vector machines.' },
    { id: 'focal', label: 'Focal', say: 'Cross entropy that counts easy rows less.' },
    { id: 'classes', label: 'Cross entropy and KL', say: 'The same for several classes: how far guessed shares are from true ones.' },
  ],
  where: ['browser'],
  cost: ({ params, look }) => ({ ops: 1e6 + params.rounds * 3e3 + (look ? 3e8 : 0), bytes: 2e6 + (look ? 1.5e7 : 0) }),
  grads({ params, way, rng }) {
    const P = problem(way, { ...params, share: 0.3 }, rng);
    return [{ name: 'mean loss by the guess', start: Float64Array.from({ length: P.size }, () => (P.kind === 'value' ? 5 + 3 * rng.normal() : 1.5 * rng.normal())), f: (theta, grad) => { grad.set(P.grad(theta)); return P.loss(theta); } }];
  },
  train,
  /** The best single answer, for every row the same: a number, or 0 and 1 for the two classes. */
  predict: ({ way, best }, X, n) => new Float64Array(n).fill(VALUE.includes(way) ? best : way === 'classes' ? best.indexOf(Math.max(...best)) : best > 0 ? 1 : 0),
  save: ({ way, best, walk, values, share, loss, least, sweep, all }) => ({ way, best, walk, values: Array.from(values), share, loss, least, sweep, all }),
  load: ({ values, ...rest }) => ({ ...rest, values: Float64Array.from(values) }),
};
