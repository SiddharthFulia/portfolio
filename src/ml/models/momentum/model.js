// Gradient descent with a memory: the walk keeps a part of its speed. Heavy ball, Nesterov's look ahead, Nesterov's growing momentum,
// the same with restarts, and the best pair of rate and momentum. Beside each walk runs its differential equation, a ball with friction.
import { thin } from '../../core/fit.js';
import { bendsAt, choices, follow, inside, landscape, lowest } from '../_landscapes/landscapes.js';
import { heights, judged, num, settle, spot, walkOf } from '../_landscapes/walk.js';

const ahead = (way) => way === 'nesterov' || way === 'growing' || way === 'restart';

/**
 * All steps of a walk: { X: places [a, b, a, b …], V: speeds, last, lost, back: steps at which the speed was set to zero, y: the place looked at last }.
 * X[k] is the place after k steps. For Nesterov's ways it is the place after the slope was followed, before the look ahead.
 */
export function walkWith(land, start, { way, eta, beta, rounds }) {
  const X = new Float64Array(2 * (rounds + 1)), V = new Float64Array(2 * (rounds + 1)), back = [], room = 1e4 * (land.f(...start) - land.least + 1);
  let [a, b] = start, u = 0, v = 0, y = [...start], k = 0, age = 0, lost = false, calm = 0;
  X[0] = a; X[1] = b;
  const [g0, h0] = land.slope(a, b), small = 1e-12 * (1 + Math.hypot(g0, h0));
  while (k < rounds) {
    const now = way === 'growing' || way === 'restart' ? (age > 0 ? (age - 1) / (age + 2) : 0) : beta;
    if (way === 'heavy' || way === 'tuned') {
      const [g, h] = land.slope(a, b);
      u = now * u + g; v = now * v + h; a -= eta * u; b -= eta * v; y = [a, b];
    } else {
      // look ahead to y, then step from there along the slope. u, v: the speed in the same units as above
      y = [a - eta * now * u, b - eta * now * v];
      const [g, h] = land.slope(y[0], y[1]), p = y[0] - eta * g, q = y[1] - eta * h;
      if (way === 'restart' && g * (p - a) + h * (q - b) > 0) { back.push(k + 1); age = 0; }
      u = (a - p) / eta; v = (b - q) / eta; a = p; b = q;
      y = [a - eta * beta * u, b - eta * beta * v];
    }
    age++;
    if (!(land.f(a, b) - land.least <= room)) { lost = true; break; }
    k++;
    X[2 * k] = a; X[2 * k + 1] = b; V[2 * k] = u; V[2 * k + 1] = v;
    const [g, h] = land.slope(a, b);
    calm = Math.hypot(g, h) <= small && Math.hypot(u, v) <= small ? calm + 1 : 0;
    if (calm > 2) break;
  }
  return { X, V, last: k, lost, back, y: way === 'nesterov' ? y : [X[2 * k], X[2 * k + 1]] };
}

/** Mass and friction of the equation Mθ″ + Cθ′ + ∇L = 0 along a direction that bends by λ, at the time t. */
export function springOf(lambda, { way, eta, beta }, t) {
  if (way === 'growing' || way === 'restart') return { mass: 1, friction: 3 / Math.max(t, 1e-9) };
  const own = way === 'nesterov' ? beta * (1 - eta * lambda) : beta;
  return { mass: (1 + own) / 2, friction: (1 - own) / Math.sqrt(eta) };
}
/** Friction in parts of the critical friction 2√(Mλ): below 1 the walk swings, above 1 it creeps. */
export const damping = (lambda, how, t) => { const { mass, friction } = springOf(lambda, how, t); return lambda > 0 && mass > 0 ? friction / (2 * Math.sqrt(mass * lambda)) : 99; };

/** The equation beside the walk, at the times k·√η for the steps in `list`: places and speeds [a, b, a′, b′]. */
export function equation(land, start, how, list) {
  const { way, eta, beta } = how, r = Math.sqrt(eta), g = land.slope(...start);
  if (way === 'growing') {
    // 3/t has no value at t = 0. Close to it θ(t) = θ₀ − t²∇L/8
    const t0 = 1e-3 * r, f = (z, t, out) => { const [p, q] = land.slope(z[0], z[1]); out[0] = z[2]; out[1] = z[3]; out[2] = -(3 / t) * z[2] - p; out[3] = -(3 / t) * z[3] - q; };
    const from = [start[0] - (t0 * t0 * g[0]) / 8, start[1] - (t0 * t0 * g[1]) / 8, (-t0 * g[0]) / 4, (-t0 * g[1]) / 4], times = [t0, ...list.map((k) => Math.max(t0, k * r))];
    return follow(f, from, times).slice(1);
  }
  const look = way === 'nesterov' ? beta * eta : 0, M = (1 + beta) / 2, C = (1 - beta) / r;
  const f = (z, t, out) => {
    const [p, q] = land.slope(z[0], z[1]);
    out[0] = z[2]; out[1] = z[3];
    if (!look) { out[2] = -(C * z[2] + p) / M; out[3] = -(C * z[3] + q) / M; return; }
    // the look ahead: β becomes β(1 − ηH), so the ground itself adds friction where it bends much
    const [x, w, y] = land.bend(z[0], z[1]), m0 = M - (look * x) / 2, m1 = (-look * w) / 2, m2 = M - (look * y) / 2, det = m0 * m2 - m1 * m1;
    const c0 = (C + (look * x) / r) * z[2] + ((look * w) / r) * z[3] + p, c1 = ((look * w) / r) * z[2] + (C + (look * y) / r) * z[3] + q;
    if (!(det > 1e-3 && m0 > 0)) { out[2] = -(C * z[2] + p) / M; out[3] = -(C * z[3] + q) / M; return; }
    out[2] = -(m2 * c0 - m1 * c1) / det; out[3] = -(m0 * c1 - m1 * c0) / det;
  };
  return follow(f, [...start, (-r / 2) * g[0], (-r / 2) * g[1]], [0, ...list.map((k) => k * r)]).slice(1);
}

function* train({ params, way, look }) {
  const { ground, stretch, rate, momentum, rounds } = params, land = landscape(ground, { stretch }), start = land.start;
  const low = lowest(land, start), [big, small] = bendsAt(land, ...low.at), limit = 2 / big, tuned = way === 'tuned';
  const eta = tuned ? 4 / (Math.sqrt(big) + Math.sqrt(small)) ** 2 : rate * limit, beta = tuned ? ((Math.sqrt(big) - Math.sqrt(small)) / (Math.sqrt(big) + Math.sqrt(small))) ** 2 : momentum;
  const how = { way, eta, beta }, walk = walkWith(land, start, { ...how, rounds }), { X, V, last, lost, back } = walk, place = (k) => [X[2 * k], X[2 * k + 1]], r = Math.sqrt(eta);
  const loss = (k) => land.f(X[2 * k], X[2 * k + 1]), step = (k) => [eta * V[2 * k], eta * V[2 * k + 1]];
  // the same work without a memory: the same rate, or its own best one where the pair is the best one
  const own = tuned ? 2 / (big + small) : Math.min(eta, 0.99 * limit), plain = walkWith(land, start, { way: 'heavy', eta: own, beta: 0, rounds });
  const plainAt = (k) => { const j = Math.min(k, plain.last); return [plain.X[2 * j], plain.X[2 * j + 1]]; };
  const of = Math.max(1, lost ? last + 1 : last), values = (k) => ({ loss: loss(k), plain: land.f(...plainAt(k)), energy: loss(k) - land.least + (step(k)[0] ** 2 + step(k)[1] ** 2) / (2 * eta) });
  const bestOf = (k = last) => { let best = k; for (let j = 0; j <= last; j++) if (loss(j) < loss(best)) best = j; return best; };
  const ends = () => (lost ? { ...values(bestOf()), plain: values(last).plain } : values(last));         // the last frame shows what comes back
  const result = (k) => {
    const best = lost ? bestOf(k) : k;
    const end = way === 'restart' ? {} : { equation: equation(land, start, how, [Math.max(1, last)])[0].slice(0, 2) };
    return { ground, stretch, theta: Float64Array.from(place(best)), ahead: k === last && !lost ? [...walk.y] : place(best), loss: loss(best), steps: best, rate: eta, momentum: beta, restarts: back.filter((j) => j <= k).length, ...end };
  };
  const keep = look ? thin(of, 104) : (k) => k % 1000 === 0, paint = look ? pictures() : null;
  const open = tuned ? `From the bends ${num(big)} and ${num(small)} follow the rate ${num(eta)} and the momentum ${num(beta)}.`
    : way === 'growing' || way === 'restart' ? `The walk starts at rest at ${spot(start)}. The momentum grows from 0 towards 1, the rate is ${num(eta)}.` : `The walk starts at rest at ${spot(start)}. Each step keeps ${num(beta)} of the speed, the rate is ${num(eta)}.`;
  if (yield look ? { phase: 'start', step: 0, of, say: open, eq: tuned ? 'tuned' : 'oscillator', put: { eta: num(eta), ...(way === 'growing' || way === 'restart' ? {} : { beta: num(beta) }) }, values: values(0), views: paint.views(0, true) } : { phase: 'start', step: 0, of, values: values(0) }) return result(0);

  for (let k = 1, seen = 0; k <= of; k++) {
    const over = k === of, now = Math.min(k, last), before = Math.max(0, now - 1), turned = back.includes(k);
    if (!look) { if (over || keep(k)) { if (yield { phase: over ? 'done' : 'step', step: k, of, values: over ? ends() : values(now) }) return result(now); } continue; }
    const near = k <= 3 && !over, part = way === 'growing' || way === 'restart' ? (k > 1 ? (k - 2) / (k + 1) : 0) : beta;
    if (near) {
      const at = ahead(way) ? [place(before)[0] - part * step(before)[0], place(before)[1] - part * step(before)[1]] : place(before), g = land.slope(...at), v = [V[2 * k], V[2 * k + 1]];
      if (ahead(way)) yield { phase: 'ahead', step: k - 1, of, say: k === 1 ? `There is no speed yet, so looking ahead shows the start ${spot(at)}.` : part === 0 ? `The momentum is still 0, so looking ahead stays at ${spot(at)}.` : `With ${num(part)} of its speed the walk would come to ${spot(at)}. The slope is measured there.`, eq: 'ahead', put: { beta: num(part), y: spot(at) }, values: values(before) };
      yield { phase: 'slope', step: k - 1, of, say: `At ${spot(at)} the slope is ${spot(g)}.`, eq: 'slope', put: { '\\nabla L(\\theta)': spot(g) }, values: values(before) };
      yield { phase: 'speed', step: k - 1, of, say: k === 1 || part === 0 ? `${k === 1 ? 'The speed was zero' : 'None of the old speed is kept'}, so the speed is the slope: ${spot(v)}.` : `${num(part)} of the old speed plus the new slope makes the speed ${spot(v)}.`, eq: 'velocity', put: { beta: num(part), v: spot(v) }, values: values(before) };
    }
    if (turned && seen < 8) {
      seen++;
      if (yield { phase: 'restart', step: k, of, say: `Step ${k} went uphill: the slope points against the walk. The speed is set to zero.`, eq: 'restart', put: { k }, values: values(now), views: paint.views(now, false) }) return result(now);
      if (!over) continue;
    }
    if (!(near || over || keep(k))) { paint.pass(now); continue; }
    const frame = { phase: over ? 'done' : 'step', step: k, of, values: over ? ends() : values(now), views: paint.views(now, false) };
    if (over && lost) { const b = bestOf(); frame.views.surface.at = inside(land, place(b)); frame.views.flow.at = paint.where(b); }
    if (over) Object.assign(frame, ending());
    else if (near) { const old = land.slope(...place(before)), alone = [place(before)[0] - eta * old[0], place(before)[1] - eta * old[1]]; Object.assign(frame, { say: k === 1 ? `Step 1 goes to ${spot(place(k))}, as plain descent would.` : `Step ${k} goes to ${spot(place(k))}. The slope alone would lead to ${spot(alone)}.`, eq: 'step', put: { eta: num(eta) } }); }
    else Object.assign(frame, { say: `Step ${num(k)}: the loss is ${num(loss(k))}. Plain descent has ${num(land.f(...plainAt(k)))} after as many steps.`, eq: way === 'growing' ? 'bound' : 'oscillator', put: way === 'growing' ? { k, L: num(loss(k) - land.least) } : { t: num(k * r) } });
    if (yield frame) return result(now);
  }
  return result(last);

  function ending() {
    if (lost) return { say: `The steps are too long: after ${num(of)} steps the loss is out of all bounds. Kept: ${bestOf() ? `step ${num(bestOf())}` : 'the start'}, the best place on the way, with a loss of ${num(loss(bestOf()))}.`, eq: 'step', put: { eta: num(eta) } };
    const gap = paint.gap(last), tail = way === 'restart' ? ` The speed was set to zero ${back.length} ${back.length === 1 ? 'time' : 'times'}.` : ` The equation ends ${num(gap)} away.`;
    return { say: `After ${num(last)} steps the loss is ${num(loss(last))}, plain descent has ${num(land.f(...plainAt(last)))}.${tail}`, eq: way === 'growing' ? 'bound' : tuned ? 'tuned' : 'oscillator', put: tuned ? { eta: num(eta), beta: num(beta) } : { k: last } };
  }

  /* ── The place and the speed along the flat direction, both directions over time, the loss as a power of ten ── */
  function pictures() {
    const rest = settle(land, place(last)), { goal, vectors, values: bends } = rest, calm = lowest(land, goal).at, W = Math.min(150, of), N = Math.min(of, 400);
    const along = (v, p) => v[0] * (p[0] - goal[0]) + v[1] * (p[1] - goal[1]), flat = vectors[1], lambda = bends[1];
    const list = Array.from({ length: N }, (_, i) => Math.round(((i + 1) * of) / N)), fine = way === 'restart' ? null : equation(land, start, how, [...new Set([...Array.from({ length: 2 * W }, (_, i) => (i + 1) / 2), ...list.filter((k) => k > W)])]);
    const ode = fine && [[...start, 0, 0], ...fine], curve = ode?.slice(0, 2 * W + 1).concat(ode.slice(2 * W + 1).filter((_, i) => i % 4 === 0)).map((z) => inside(land, z)).slice(0, 360);
    const pic = walkOf(land, { label: 'with momentum' }), plainPath = [], phase = [];
    // position and speed along the flat direction
    const Q = (k) => along(flat, place(k)), P = (k) => (k ? -(flat[0] * step(k)[0] + flat[1] * step(k)[1]) / r : 0), theory = ode && ode.slice(0, 2 * W + 1).map((z) => [along(flat, z), flat[0] * z[2] + flat[1] * z[3]]);
    let wide = 1e-6, high = 1e-6;
    for (let k = 0; k <= last; k++) { wide = Math.max(wide, Math.abs(Q(k))); high = Math.max(high, Math.abs(P(k))); }
    for (const z of theory ?? []) { wide = Math.max(wide, Math.abs(z[0])); high = Math.max(high, Math.abs(z[1])); }
    const box = { x: [-1.1 * wide, 1.1 * wide], y: [-1.15 * high, 1.15 * high] }, q0 = vectors.map((v) => Math.abs(along(v, start)) || 1), share = (v, i, p) => Math.max(-9, Math.min(9, along(v, p) / q0[i]));
    const field = (k) => { const { mass, friction } = springOf(lambda, how, Math.max(0.5, sinceStart(k)) * r), w = 15, h = 11, dx = new Float32Array(w * h), dy = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const q = box.x[0] + (((i % w) + 0.5) / w) * (box.x[1] - box.x[0]), p = box.y[0] + ((Math.floor(i / w) + 0.5) / h) * (box.y[1] - box.y[0]); dx[i] = p; dy[i] = -(friction * p + lambda * q) / Math.max(0.05, mass); } return { w, h, dx, dy }; };
    const sinceStart = (k) => k - back.filter((j) => j <= k).reduce((m, j) => Math.max(m, j), 0);
    const ten = (v) => Math.log10(Math.max(1e-16, v - land.least)), marks = Math.min(160, of), at = (i) => Math.round((i * of) / marks), x = Float32Array.from({ length: marks + 1 }, (_, i) => at(i));
    const bound = way === 'growing' ? Float32Array.from(x, (k) => Math.log10((2 * ((start[0] - calm[0]) ** 2 + (start[1] - calm[1]) ** 2)) / (eta * (k + 1) ** 2))) : null, slow = Float32Array.from(x, (k) => ten(land.f(...plainAt(k)))), quick = Float32Array.from(x, (k) => ten(loss(Math.min(k, last))));
    const names = [`steep, λ = ${num(bends[0])}`, `flat, λ = ${num(bends[1])}`], xs = Float32Array.from({ length: 2 * W + 1 }, (_, i) => i / 2), sure = ode && vectors.map((v, i) => Float32Array.from({ length: 2 * W + 1 }, (_, j) => share(v, i, ode[j])));
    const steps = vectors.map((v, i) => Float32Array.from({ length: 2 * W + 1 }, (_, j) => { const k = Math.min(last, j >> 1), p = place(k), n = place(Math.min(last, k + 1)), f = (j % 2) / 2; return share(v, i, [p[0] + f * (n[0] - p[0]), p[1] + f * (n[1] - p[1])]); }));
    const short = (v) => Number(v.toPrecision(5)), points = (list) => list.map((z) => [short(z[0]), short(z[1])]), track = theory && points(theory);
    const move = (k, shown) => { pic.add(place(k), shown); if (k <= 160 || shown) { plainPath.push(inside(land, plainAt(k))); phase.push([short(Q(k)), short(P(k))]); } };
    move(0, true);
    return {
      pass: (k) => move(k, false),
      where: (k) => [Q(k), P(k)],
      gap: (k) => { const z = equation(land, start, how, [k])[0], p = place(k); return Math.hypot(z[0] - p[0], z[1] - p[1]); },
      views(k, whole) {
        if (!whole && !(lost && k === last && k >= of - 1)) move(k, true);
        const view = {
          surface: pic.surface(whole, [{ label: 'plain descent', path: plainPath.slice(), tone: 'b' }, ...(curve ? [{ label: 'the equation', path: curve, tone: 'quiet' }] : [])]),
          flow: { ...(whole ? { title: 'Place and speed', ...box, axes: { x: 'distance from the resting place', y: 'speed' } } : {}), ...(whole || way === 'growing' || way === 'restart' ? { arrows: field(k) } : {}), at: [Q(k), P(k)], paths: [...(theory ? [{ points: track, tone: 'quiet', label: 'the equation', dash: true }] : []), { points: phase.slice(), tone: 'main', label: 'the steps' }] },
          bars: { title: 'Friction, 1 is critical', limit: 1, items: bends.map((l, i) => ({ label: names[i], value: Math.min(10, damping(l, how, Math.max(0.5, sinceStart(k)) * r)), tone: i ? 'b' : 'a' })) },
        };
        if (whole || k <= W) view.series = { ...(whole ? { title: 'Steep and flat way', x: xs, axes: { x: 'step', y: 'distance left, 1 = start' } } : {}), at: Math.min(k, W), lines: [0, 1].flatMap((i) => [{ label: names[i], y: steps[i].subarray(0, 2 * k + 1), tone: i ? 'b' : 'a' }, ...(sure ? [{ label: `${i ? 'flat' : 'steep'}, equation`, y: sure[i], tone: 'quiet', dash: true }] : [])]) };
        const upto = Math.floor((k / of) * marks) + 1;
        view['series:loss'] = { ...(whole ? { title: 'Loss above lowest', x, axes: { x: 'step', y: 'power of ten' } } : {}), at: k, lines: [{ label: 'with momentum', y: quick.subarray(0, upto), tone: 'main' }, { label: 'plain descent', y: slow.subarray(0, upto), tone: 'b' }, ...(bound ? [{ label: 'proved limit', y: bound, tone: 'quiet', dash: true }] : [])] };
        return view;
      },
    };
  }
}

export default {
  slug: 'momentum',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'ground', label: 'Landscape', kind: 'choice', choices: choices(), def: 'valley', say: 'The loss to walk on. The last four are real losses of small models.' },
    { id: 'stretch', label: 'Stretch of the long valley', sign: '\\kappa', kind: 'number', min: 1, max: 200, step: 1, def: 25, log: true, say: 'How many times steeper the valley bends across than along. Counts only there.' },
    { id: 'momentum', label: 'Momentum', sign: '\\beta', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.8, ways: ['heavy', 'nesterov'], say: 'The part of the speed that is kept in each step. 0 is plain gradient descent.' },
    { id: 'rate', label: 'Learning rate, 1 is the limit without momentum', sign: '\\eta\\,\\lambda_{\\max}/2', kind: 'number', min: 0.01, max: 2, step: 0.01, def: 0.3, ways: ['heavy', 'nesterov', 'growing', 'restart'], say: 'In parts of 2/λ. The heavy ball allows up to 1 + β, looking ahead allows less.' },
    { id: 'rounds', label: 'Steps', sign: 'T', kind: 'whole', min: 5, max: 5000, step: 5, def: 100, log: true, say: 'How many steps at most.' },
  ],
  ways: [
    { id: 'heavy', label: 'Heavy ball', say: 'The speed is a part of the old speed plus the slope.' },
    { id: 'nesterov', label: 'Look ahead (Nesterov)', say: 'First go on with the old speed, then measure the slope there.' },
    { id: 'growing', label: 'Growing momentum', say: 'Nesterov\'s first method: the momentum (k − 1)/(k + 2) grows from 0 towards 1.' },
    { id: 'restart', label: 'Growing, with restarts', say: 'As soon as a step goes uphill, the speed is set to zero.' },
    { id: 'tuned', label: 'Best pair for the valley', say: 'Rate and momentum follow from the steepest and the flattest bend.' },
  ],
  where: ['browser', 'server'],
  cost: ({ params, look }) => ({ ops: 3e7 + params.rounds * 12000 + (look ? 8e7 : 0), bytes: 3e6 + params.rounds * 400 + (look ? 1.8e7 : 0) }),
  grads: ({ rng }) => choices().map(([id, label]) => { const land = landscape(id); return { name: label, start: Float64Array.from([land.x, land.y], ([l, h]) => l + rng.next() * (h - l)), f: land.fg }; }),
  train,
  predict: heights,
  score: judged,
  scoreNames: { loss: { label: 'Loss', better: 'down', form: 'number' }, slope: { label: 'Length of the slope', better: 'down', form: 'number' }, distance: { label: 'Distance from the lowest place', better: 'down', form: 'number' } },
  save: ({ theta, ...s }) => ({ ...s, theta: Array.from(theta) }),
  load: ({ theta, ...s }) => ({ ...s, theta: Float64Array.from(theta) }),
};
