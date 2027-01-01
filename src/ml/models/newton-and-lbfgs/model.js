// Newton's method, Newton with a line search, Gauss-Newton, BFGS and L-BFGS: steps that know how the ground bends. All of them and plain
// descent walk over the same loss; the chosen one is shown from the inside. The numbers are in walkers.js.
import { inverse } from '../../core/linalg.js';
import { flowOf, say, sayPair, thin } from '../../core/fit.js';
import { bendsAt, choices, flowAt, follow, IDS, inside, landscape, lowest, picture } from '../_landscapes/landscapes.js';
import { lossOf, makeWalker } from './walkers.js';

const NAMES = { newton: 'Newton', damped: 'Newton with line search', gauss: 'Gauss-Newton', bfgs: 'BFGS', lbfgs: 'L-BFGS', plain: 'plain descent' };
const TONES = { newton: 'a', damped: 'b', gauss: 'c', bfgs: 'd', lbfgs: 'e', plain: 'quiet' };
const MADE = { newton: 'Newton', damped: 'Newton', gauss: 'Gauss-Newton', bfgs: 'BFGS', lbfgs: 'L-BFGS' };
const pair = (v) => (v.length > 2 ? `${say(v[0])}, ${say(v[1])} …` : `${say(v[0])}, ${say(v[1])}`);
const times = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;

function* train({ params, way, look }) {
  const loss = lossOf(params), { n, land } = loss, { rounds, memory } = params, crowd = look ? Object.keys(NAMES) : [way];
  const walkers = crowd.map((id) => makeWalker(id, loss, { memory })), hero = walkers[crowd.indexOf(way)], path = [...hero.theta.subarray(0, 2)];
  const state = () => ({ land: params.land, stretch: params.stretch, size: n, theta: Float64Array.from(hero.theta), path: path.slice(), evals: hero.evals, rounds: hero.rounds });
  const steep = (g) => { let m = 0; for (const v of g) m = Math.max(m, Math.abs(v)); return m; }, curved = way === 'newton' || way === 'damped' || way === 'gauss';
  const keep = look ? thin(rounds, 90) : () => true, paint = look ? painter(loss, way, walkers, hero) : null;
  let values = { loss: hero.value, slope: steep(hero.grad) };
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `All six begin at (${pair(hero.theta)}). The loss there is ${say(hero.value)}, the lowest loss is ${say(loss.least)}.`, eq: 'model', put: { L: say(hero.value) }, values, views: paint.first() }
    : { phase: 'start', step: 0, of: rounds, values }) return state();
  for (let k = 1; k <= rounds && !hero.over; k++) {
    const old = hero.value, was = values, slopeWas = hero.grad, close = look && (k <= 8 || keep(k)), before = { step: k - 1, of: rounds, values: was }, detail = look && k <= 8;
    const bends = detail && curved && n === 2 ? eigen(hero, loss) : null;
    const done = hero.move();
    for (const w of walkers) if (w !== hero && !w.over) w.move();
    path.push(hero.theta[0], hero.theta[1]);
    values = { loss: hero.value, slope: steep(hero.grad) };
    const over = k === rounds || hero.over;
    if (!look) { if (over || n > 20 || k % 20 === 0) { if (yield { phase: over ? 'done' : 'step', step: k, of: rounds, values }) break; } continue; }
    if (detail) {
      // what happened inside this round, one thing after the other
      const list = [{
        phase: 'measure', eq: curved ? (way === 'gauss' ? 'gauss' : 'model') : 'slope', put: { '\\nabla L': pair(slopeWas) },
        say: bends ? `Round ${k}: the slope is (${pair(slopeWas)}). ${way === 'gauss' ? 'By JᵀJ the' : 'The'} ground bends by ${say(bends[0])} in one direction and by ${say(bends[1])} in the other.` : curved ? `Round ${k}: the greatest slope is ${say(was.slope)}. All ${say(n * n)} second derivatives are worked out too.` : `Round ${k}: the slope is (${pair(slopeWas)}). How the ground bends is ${k === 1 ? 'not known yet' : 'guessed from the steps so far'}.`,
      }];
      if (done.dir) {
        list.push({
          phase: 'direction', eq: way === 'gauss' ? 'gauss' : curved ? 'newton' : way === 'bfgs' ? 'guess' : 'loops', put: { p: pair(done.dir) },
          say: done.shift ? `Here the ground does not bend upwards everywhere. ${say(done.shift)} is added to the diagonal, then the step is (${pair(done.dir)}).`
            : curved ? `Solving the ${n} equations gives the step (${pair(done.dir)}), to the bottom of the parabola that fits here.`
              : k === 1 ? `Nothing is known about the bend yet, so the first direction is straight downhill: (${pair(done.dir)}).`
                : way === 'bfgs' ? `The guessed inverse times the slope gives the direction (${pair(done.dir)}). No system is solved.` : `Two loops over ${times(Math.min(k - 1, memory), 'pair')} turn the slope into the direction (${pair(done.dir)}).`,
        });
      }
      if (way !== 'newton' && done.tried.length) {
        const [[t0, f0]] = done.tried, many = done.tried.length;
        list.push({
          phase: 'search', eq: way === 'damped' || way === 'gauss' ? 'armijo' : 'wolfe', put: { t: say(done.t), L: say(hero.value) },
          say: many === 1 ? `The first try, t = ${say(t0)}, is enough: the loss ${sayPair(old, f0)}.` : `With t = ${say(t0)} the loss would be ${say(f0)}. After ${many} tries t = ${say(done.t)} is taken, with a loss of ${say(hero.value)}.`,
        });
      }
      for (const part of list) if (yield { ...before, ...part }) return state();
    }
    if (close || over) {
      paint.add();
      const goal = land.id === 'chain' ? null : lowest(land, hero.theta), frame = { phase: 'step', step: k, of: rounds, values, eq: way === 'newton' ? 'newton' : 'length', put: { '\\theta': pair(hero.theta), t: say(done.t ?? 0) }, views: paint.now(done) };
      const s = done.s ? Math.hypot(...done.s) : 0;
      frame.say = !done.s && way === 'newton' ? `Round ${k}: the ground is so flat here that there is no step any more. The loss stays at ${say(hero.value)}.` : !done.s ? `Round ${k}: no step makes the loss smaller any more. It stays at ${say(hero.value)}.` : `Round ${k}: a step of length ${say(s)}. The loss ${sayPair(old, hero.value)}, the greatest slope is ${say(values.slope)}.`;
      if (yield frame) break;
      if (detail && done.y && (way === 'bfgs' || way === 'lbfgs')) {
        if (yield {
          phase: 'learn', step: k, of: rounds, values, eq: way === 'bfgs' ? 'bfgs' : 'secant', put: { s: pair(done.s), y: pair(done.y) },
          say: !done.kept ? `The slope did not grow along the step, so this pair says nothing about a valley. It is left out.` : way === 'bfgs' ? `Over the step (${pair(done.s)}) the slope changed by (${pair(done.y)}). The guess is mended so that it turns the second into the first.` : `The step (${pair(done.s)}) and the change of the slope (${pair(done.y)}) are kept as one pair.${k > memory ? ' The oldest pair is dropped.' : ''}`,
        }) break;
      }
      if (over) {
        const far = goal ? Math.hypot(hero.theta[0] - goal.at[0], hero.theta[1] - goal.at[1]) : Math.sqrt(hero.theta.reduce((a, v) => a + (v - 1) ** 2, 0)), wrong = hero.value - loss.least > 1e-6 && hero.over === 'flat';
        yield {
          phase: 'done', step: k, of: rounds, values, eq: 'model', put: { L: say(hero.value) },
          say: hero.over === 'flew' ? `The step went so far that the loss is no longer a number. ${times(k, 'round')}, and no line search to hold it back.`
            : hero.over === 'stuck' && way === 'newton' ? `After ${times(k, 'round')} the ground is so flat that the equations for the step have no answer. The loss is ${say(hero.value)}, the lowest loss is ${say(loss.least)}.`
            : hero.over === 'stuck' ? `After ${times(k, 'round')} no step makes the loss smaller. It is ${say(hero.value)}, the lowest loss is ${say(loss.least)}.`
              : wrong ? `After ${times(k, 'round')} the slope is zero, but the loss is ${say(hero.value)} and not ${say(loss.least)}: this is a flat place, not the lowest one.`
                : `${hero.over === 'flat' ? `After ${times(k, 'round')} the slope is zero` : `The ${times(k, 'round')} are used up`}. The lowest place is ${say(far)} away, and the loss was worked out ${times(hero.evals, 'time')}.`,
        };
      }
    }
  }
  return state();
}

const eigen = (w, loss) => {                                                    // the two bends this way sees at its place
  const H = new Float64Array(4);
  if (w.way === 'gauss') loss.gauss(w.theta, H); else loss.hess(w.theta, H);
  const mid = (H[0] + H[3]) / 2, half = Math.hypot((H[0] - H[3]) / 2, H[1]);
  return [mid + half, mid - half];
};

/**
 * Newton's equation dθ/dt = −H⁻¹∇L on two weights, or that of Gauss-Newton with JᵀJ. Along Newton's the slope is e^(−t) times the first one:
 * the curve is cut where that is no longer so, because the bend went through zero there and the equation has no answer beyond.
 */
export function equation(loss, kind, T = 12, count = 72) {
  const { land, start } = loss, H = new Float64Array(4), g0 = land.slope(start[0], start[1]), at = Array.from({ length: count + 1 }, (_, i) => (T * i) / count);
  const bend = (z) => { if (kind === 'gauss') loss.gauss(z, H); else loss.hess(z, H); return H[0] * H[3] - H[1] * H[2]; };
  const sign = Math.sign(bend(start));
  if (!sign) return { t: [0], points: [[start[0], start[1]]] };
  const path = follow((z, t, out) => { const [u, v] = land.slope(z[0], z[1]), det = bend(z); out[0] = -(H[3] * u - H[1] * v) / det; out[1] = -(H[0] * v - H[1] * u) / det; }, [start[0], start[1]], at, { tol: 1e-8, most: 4000 });
  const size = Math.hypot(...g0);
  let end = path.length;
  for (let i = 1; i < path.length; i++) {
    const [u, v] = land.slope(...path[i]), fall = Math.exp(-at[i]), good = kind === 'gauss' ? Math.hypot(...path[i]) < 1e3 && Math.sign(bend(path[i])) === sign : Math.hypot(u - fall * g0[0], v - fall * g0[1]) < 1e-4 * size;
    if (!good) { end = i; break; }
  }
  return { t: at.slice(0, end), points: path.slice(0, end) };
}

/** The pictures: the ground with all paths, Newton's equation, the bend as this way sees it and as it is, the race and the price. */
function painter(loss, way, walkers, hero) {
  const { land, n } = loss, mine = walkers.indexOf(hero), flat = n === 2 && land.id !== 'chain', m = Math.min(n, 8), kind = way === 'gauss' ? 'gauss' : 'newton';
  const trail = walkers.map((w) => [inside(land, [w.theta[0], w.theta[1]])]), height = (w) => Math.log10(Math.max(1e-16, w.value - loss.least)), rises = walkers.map((w) => [height(w)]), x = [0];
  const curve = flat ? equation(loss, kind) : null, axesOf = Array.from({ length: m }, (_, i) => (flat ? (i ? land.axes.y : land.axes.x) : `weight ${i + 1}`));
  const H = new Float64Array(n * n), block = (A) => { const out = new Float64Array(m * m); for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) out[i * m + j] = A[i * n + j]; return out; };
  /* the matrix B that this way uses for the bend */
  const seen = (shift = 0) => {
    if (way === 'newton' || way === 'damped' || way === 'gauss') { if (way === 'gauss') loss.gauss(hero.theta, H); else loss.hess(hero.theta, H); for (let i = 0; i < n; i++) H[i * n + i] += shift; return block(H); }
    const G = new Float64Array(n * n), e = new Float64Array(n);
    for (let j = 0; j < n; j++) { e.fill(0); e[j] = 1; const c = hero.guess(e); for (let i = 0; i < n; i++) G[i * n + j] = c[i]; }
    return block(inverse(G, n) ?? G);
  };
  const real = () => { loss.hess(hero.theta, H); return block(H); };
  // the arrows: every slope turned by the matrix of this way. Newton's own matrix changes from place to place, the guess of BFGS is the one of this moment
  const arrows = () => {
    const two = new Float64Array(n), T = new Float64Array(4);
    return flowOf((a, b) => {
      const [u, v] = land.slope(a, b);
      let p, q;
      if ((way === 'bfgs' || way === 'lbfgs') && flat) { two[0] = -u; two[1] = -v; [p, q] = hero.guess(two); } else {
        if (flat && way === 'gauss') loss.gauss([a, b], T); else { const [aa, ab, bb] = land.bend(a, b); T[0] = aa; T[1] = T[2] = ab; T[3] = bb; }
        const det = T[0] * T[3] - T[1] * T[2];
        if (Math.abs(det) < 1e-9 * (T[0] * T[0] + T[3] * T[3] + 1e-9)) return [0, 0];
        p = -(T[3] * u - T[1] * v) / det; q = -(T[0] * v - T[1] * u) / det;
      }
      const l = Math.hypot(p, q);
      return l > 0 ? [p * l ** -0.6, q * l ** -0.6] : [0, 0];
    }, land, 17, 13);
  };
  const moving = way === 'bfgs' || way === 'lbfgs', still = arrows();
  const views = (done) => {
    const here = trail[mine][trail[mine].length - 1];
    const out = {
      surface: { at: here, path: trail[mine].slice(), others: walkers.flatMap((w, i) => (i === mine ? [] : [{ label: NAMES[w.way], tone: TONES[w.way], path: trail[i].slice() }])) },
      flow: { at: here, arrows: moving && flat ? arrows() : still, paths: [...(curve ? [{ points: curve.points.map((p) => inside(land, p)), tone: 'quiet', label: `${kind === 'gauss' ? 'Gauss-Newton' : 'Newton'}'s equation`, dash: true }] : []), { points: trail[mine].slice(), tone: 'main', label: `steps of ${NAMES[way]}` }] },
      matrix: { values: seen(done?.shift) }, 'matrix:true': { values: real() },
      'series:race': { x: x.slice(), lines: walkers.map((w, i) => ({ label: NAMES[w.way], tone: i === mine ? 'main' : TONES[w.way], y: rises[i].slice() })) },
      bars: { items: walkers.map((w, i) => ({ label: NAMES[w.way], value: w.evals, tone: i === mine ? 'main' : TONES[w.way] })) },
    };
    if (flat && !moving) out['series:left'] = { at: Math.min(12, hero.time) };
    return out;
  };
  const left = () => {
    const [big] = bendsAt(land, ...lowest(land).at), g0 = land.slope(...loss.start), t = Array.from({ length: 73 }, (_, i) => i / 6), share = (p, i) => Math.max(-6, Math.log10(Math.abs(land.slope(...p)[i] / (g0[i] || 1)) || 1e-9)), slow = flowAt(land, [...loss.start], t.map((v) => v / big));
    const newton = equation(loss, 'newton'), name = [land.axes.x, land.axes.y].map((v) => (v.length > 20 ? v.slice(0, 18).trim() : v));
    return {
      title: 'How much of the first slope is left, as a power of ten', x: t, axes: { x: 'time t of the equation', y: 'power of ten' }, at: 0,
      lines: [0, 1].map((i) => ({ label: `Newton's equation, ${name[i]}`, y: newton.points.map((p) => share(p, i)), tone: i ? 'b' : 'main', dash: i === 1 })).concat([0, 1].map((i) => ({ label: `gradient flow, ${name[i]}`, y: slow.map((p) => share(p, i)), tone: i ? 'c' : 'quiet' }))),
    };
  };
  return {
    add() { walkers.forEach((w, i) => { trail[i].push(inside(land, [w.theta[0], w.theta[1]])); rises[i].push(height(w)); }); x.push(hero.rounds); },
    now: views,
    first() {
      const v = views(), square = { rows: m, cols: m, rowNames: axesOf, colNames: axesOf, tone: 'two-sided', numbers: m === 2 };
      return {
        surface: { ...picture(land), title: land.log ? `${land.label}, log height` : land.label, ...v.surface }, flow: { title: flat ? `Where ${MADE[way]} would go from every place` : 'Newton on the first two weights, the others at 1', x: land.x, y: land.y, axes: land.axes, ...v.flow },
        matrix: { title: `How the ground bends, as ${MADE[way]} sees it`, ...square, ...v.matrix }, 'matrix:true': { title: 'How it really bends here', ...square, ...v['matrix:true'] },
        'series:race': { title: 'Height above the lowest place, as a power of ten', axes: { x: 'round', y: 'power of ten' }, ...v['series:race'] }, bars: { title: 'How often the loss was worked out', ...v.bars },
        ...(flat ? { 'series:left': left() } : {}),
      };
    },
  };
}

const LANDS = ['rosenbrock', 'network', 'logistic', 'regression-raw', 'valley', 'saddle', 'rough'];
export default {
  slug: 'newton-and-lbfgs',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'land', label: 'Landscape', kind: 'choice', choices: [...choices(...LANDS), ['chain', 'Many weights']], def: 'rosenbrock', say: 'The loss. All have two weights, the last one has as many as you like.' },
    { id: 'size', label: 'Number of weights', sign: 'n', kind: 'whole', min: 2, max: 100, step: 1, def: 50, say: 'Only for the landscape with many weights.' },
    { id: 'stretch', label: 'Stretch of the long valley', sign: '\\kappa', kind: 'number', min: 1, max: 1000, step: 1, def: 25, log: true, say: 'How many times steeper the walls are than the floor. Only the long valley has it.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 200, step: 5, def: 60, say: 'The most rounds each of them gets. Who arrives stops earlier.' },
    { id: 'memory', label: 'Pairs in memory', sign: 'm', kind: 'whole', min: 1, max: 20, step: 1, def: 5, say: 'How many of the last steps L-BFGS remembers.' },
  ],
  ways: [
    { id: 'damped', label: 'Newton with line search', say: 'Newton\'s direction, and only as much of it as lowers the loss.' },
    { id: 'newton', label: 'Newton, whole steps', say: 'Always to the bottom of the parabola that fits at this place.' },
    { id: 'gauss', label: 'Gauss-Newton', say: 'For sums of squares: the bend from first derivatives only.' },
    { id: 'bfgs', label: 'BFGS', say: 'Learns the inverse of the Hessian from the steps it makes.' },
    { id: 'lbfgs', label: 'L-BFGS', say: 'The same from the last few steps, without a matrix.' },
  ],
  where: ['browser', 'server'],
  cost({ params, look }) {
    const n = params.land === 'chain' ? params.size : 2, each = 40 * n * n * n + 4000 * n + 20000;
    return { ops: params.rounds * (look ? 12 * each + 1e6 : each) + (look ? 3e8 : 1e6), bytes: 8 * (20 * n * n + 60 * n + 4 * params.rounds) + (look ? 10e6 : 1e6) };
  },
  grads: ({ rng }) => [...IDS.map((id) => { const land = landscape(id); return { name: land.label, start: Float64Array.from(land.start), f: (theta, grad) => land.fg(theta, grad) }; }),
    { name: 'the loss with many weights', start: Float64Array.from({ length: 12 }, () => rng.normal()), f: lossOf({ land: 'chain', size: 12 }).fg }],
  train,
  /** The loss at any place: X has the weights in each row (the first two, when the loss has many: then all others are 1). */
  predict: ({ land, stretch, size }, X, n) => { const loss = lossOf({ land, stretch, size }); return Float64Array.from({ length: n }, (_, i) => loss.land.f(X[2 * i], X[2 * i + 1])); },
  score(state) { const loss = lossOf(state); return { above: Math.max(0, loss.fg(state.theta, new Float64Array(loss.n)) - loss.least) }; },
  scoreNames: { above: { label: 'Height above the lowest place', better: 'down', form: 'number' } },
  save: ({ land, stretch, size, theta, path, evals, rounds }) => ({ land, stretch, size, theta: Array.from(theta), path: Array.from(path), evals, rounds }),
  load: (s) => ({ ...s, theta: Float64Array.from(s.theta), path: Array.from(s.path) }),
};
