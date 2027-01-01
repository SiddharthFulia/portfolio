// AdaGrad, RMSProp, Adam and AdamW: four ways to give every weight a step length of its own. All four and plain descent walk over
// the same landscape of two weights at the same time; the chosen one is shown from the inside.
import { flowOf, say, sayPair, thin } from '../../core/fit.js';
import { choices, follow, IDS, inside, landscape, lowest, picture, safeRate } from '../_landscapes/landscapes.js';

const NAMES = { adagrad: 'AdaGrad', rmsprop: 'RMSProp', adam: 'Adam', adamw: 'AdamW', plain: 'plain descent' };
const TONES = { adagrad: 'a', rmsprop: 'b', adam: 'c', adamw: 'd', plain: 'quiet' };
const RACE = Object.keys(NAMES);
const tiny = (way) => (way === 'adagrad' ? 1e-10 : 1e-8);                      // ε, the same as in PyTorch

/** A walker stands at theta and remembers m, the average slope, and s, the average (AdaGrad: the sum) of the squared slopes. */
const walker = (way, start) => ({ way, theta: Float64Array.from(start), m: [0, 0], s: [0, 0], g: [0, 0], c1: 1, c2: 1, k: 0, lost: false });

/** One step with the slope `grad`, in the order of torch.optim. Afterwards w.g is the slope that was used, w.c1 and w.c2 the two corrections. */
function move(w, grad, { rate, beta1, beta2, rho, decay, correct }) {
  const { way, theta, m, s } = w, adam = way === 'adam' || way === 'adamw', eps = tiny(way);
  w.k++;
  w.c1 = adam && correct ? 1 - beta1 ** w.k : 1;
  w.c2 = adam && correct ? 1 - beta2 ** w.k : 1;
  for (let i = 0; i < 2; i++) {
    if (way === 'adamw') theta[i] *= 1 - rate * decay;                         // apart from the slope
    const g = way === 'adamw' ? grad[i] : grad[i] + decay * theta[i];          // inside the slope
    w.g[i] = g;
    if (way === 'plain') { theta[i] -= rate * g; continue; }
    if (way === 'adagrad') s[i] += g * g;
    else { const keep = adam ? beta2 : rho; s[i] = keep * s[i] + (1 - keep) * g * g; }
    if (adam) m[i] += (g - m[i]) * (1 - beta1);
    theta[i] -= ((rate / w.c1) * (adam ? m[i] : g)) / (Math.sqrt(s[i]) / Math.sqrt(w.c2) + eps);
  }
}
/** The learning rate each of the two weights has now: η divided by the size of its slopes. */
const ownRates = (w, rate) => (w.way === 'plain' ? [rate, rate] : w.s.map((s) => rate / (Math.sqrt(s / w.c2) + tiny(w.way))));

/**
 * The differential equation of a way, solved at the given numbers of steps: a list of [a, b]. The steps are its Euler steps. Time goes by η for each
 * step, for AdaGrad by η², because its sum of squares only then stays finite when the steps become small.
 */
function equation(way, land, start, { rate, beta1, beta2, rho, decay, correct }, steps) {
  const eps = tiny(way), adam = way === 'adam' || way === 'adamw', unit = way === 'adagrad' ? rate * rate : rate;
  const slow = adam ? rate / (1 - beta2) : rate / (1 - rho), quick = rate / (1 - beta1), inner = way === 'adamw' ? 0 : decay, outer = way === 'adamw' ? decay : 0;
  const slopeAt = (a, b) => { const [u, v] = land.slope(a, b); return [u + inner * a, v + inner * b]; };
  const g0 = slopeAt(...start);
  if (adam) {
    const path = follow((z, t, out) => {
      const g = slopeAt(z[0], z[1]), c1 = correct ? -Math.expm1(-t / quick) : 1, c2 = correct ? -Math.expm1(-t / slow) : 1;
      for (let i = 0; i < 2; i++) {
        const first = t > 0 ? z[2 + i] / c1 : correct ? g[i] : 0, second = t > 0 ? z[4 + i] / c2 : g[i] * g[i];
        out[i] = -first / (Math.sqrt(Math.max(0, second)) + eps) - outer * z[i];
        out[2 + i] = (g[i] - z[2 + i]) / quick;
        out[4 + i] = (g[i] * g[i] - z[4 + i]) / slow;
      }
    }, [...start, 0, 0, 0, 0], steps.map((k) => k * unit), { tol: 1e-6, most: 20000 });
    return path.map((z) => [z[0], z[1]]);
  }
  // the memory begins at zero, so the speed has no bound at t = 0 although the way is finite: the first moment is solved by hand
  const sum = way === 'adagrad', t0 = 1e-12 * unit * Math.max(1, steps[steps.length - 1]), per = sum ? 1 : 1 / slow;
  const z0 = [0, 1, 2, 3].map((i) => (i < 2 ? start[i] - (Math.sign(g0[i]) * 2 * Math.sqrt(t0)) / Math.sqrt(per) : g0[i - 2] ** 2 * t0 * per));
  const path = follow((z, t, out) => {
    const g = slopeAt(z[0], z[1]);
    for (let i = 0; i < 2; i++) { out[i] = -g[i] / (Math.sqrt(Math.max(0, z[2 + i])) + eps); out[2 + i] = sum ? g[i] * g[i] : (g[i] * g[i] - z[2 + i]) / slow; }
  }, z0, steps.map((k) => t0 + k * unit), { tol: 1e-6, most: 20000 });
  return path.map((z) => [z[0], z[1]]);
}

/** Without weight decay Adam and AdamW take the same steps, so only the chosen one of the two walks. */
const racers = (way, decay) => RACE.filter((id) => decay > 0 || id !== (way === 'adamw' ? 'adam' : 'adamw'));
const both = (v) => `${say(v[0])} and ${say(v[1])}`;
const landOf = ({ land, stretch }) => landscape(land, { stretch });

function* train({ params, way, rng, look }) {
  const { rate, rounds, rows } = params, land = landOf(params), crowd = look ? racers(way, params.decay) : [way], many = Math.min(Number(rows) || land.rows, land.rows);
  const walkers = crowd.map((id) => walker(id, land.start)), hero = walkers[crowd.indexOf(way)], calm = { ...params, rate: 0.5 * safeRate(land) };
  const keep = look ? thin(rounds, 120) : () => true, grad = new Float64Array(2), state = () => ({ land: params.land, stretch: params.stretch, theta: Float64Array.from(hero.theta), path: path.slice() });
  const path = [...land.start], above = (v) => Math.log10(Math.max(1e-12, v - land.least));
  const paint = look ? painter(land, way, params, walkers, rounds, keep) : null, names = [land.axes.x, land.axes.y].map((n) => (n.length > 24 ? (n === land.axes.x ? 'the first weight' : 'the second weight') : n));
  let loss = land.f(...land.start), slope = Math.hypot(...land.slope(...land.start));
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: `All ${crowd.length === 5 ? 'five' : 'four'} begin at ${both(land.start)}. The loss there is ${say(loss)}, the lowest loss is ${say(land.least)}.`, eq: 'goal', put: { L: say(loss) }, values: { loss, slope, moved: 0 }, views: paint.first() }
    : { phase: 'start', step: 0, of: rounds, values: { loss, slope, moved: 0 } }) return state();
  const all = rng.order(land.rows);
  let at = all.length;
  for (let k = 1; k <= rounds; k++) {
    let batch = null;
    if (many < land.rows) { if (at + many > all.length) { rng.shuffle(all); at = 0; } batch = all.subarray(at, at + many); at += many; }
    const old = Float64Array.from(hero.theta), before = { m: [...hero.m], s: [...hero.s] };
    for (const w of walkers) {
      if (w.lost) continue;
      land.part(w.theta, grad, batch);
      if (w === hero) slope = Math.hypot(grad[0], grad[1]);
      const was = Float64Array.from(w.theta);
      move(w, grad, w.way === 'plain' ? calm : params);
      if (!Number.isFinite(land.f(...w.theta))) { w.theta.set(was); w.lost = true; }
    }
    path.push(hero.theta[0], hero.theta[1]);
    loss = land.f(...hero.theta);
    const moved = Math.hypot(hero.theta[0] - old[0], hero.theta[1] - old[1]), over = k === rounds || hero.lost, values = { loss, slope, moved };
    if (!look) { if (over || k % 250 === 0) { if (yield { phase: over ? 'done' : 'step', step: k, of: rounds, values }) break; } if (over) break; continue; }
    if (k <= 3) {
      const at = { step: k - 1, of: rounds }, rest = { loss: land.f(...old), slope, moved: 0 }, adam = way === 'adam' || way === 'adamw', sum = way === 'adagrad';
      if (yield { phase: 'slope', ...at, say: `Step ${k}: the slope is ${say(hero.g[0])} along ${names[0]} and ${say(hero.g[1])} along ${names[1]}.`, eq: 'goal', put: { '\\partial L/\\partial\\theta_1': say(hero.g[0]), '\\partial L/\\partial\\theta_2': say(hero.g[1]) }, values: rest }) return back(old);
      if (yield {
        phase: 'memory', ...at, values: rest, eq: sum ? 'adagrad' : adam ? 'first' : 'rmsprop', put: adam ? { m: both(hero.m), s: both(hero.s) } : { s: both(hero.s) },
        say: sum ? `The squares of all slopes so far add up to ${both(hero.s)}.` : adam ? `The average slope m is now ${both(hero.m)}, the average square s is ${both(hero.s)}.` : `The average square s ${sayPair(before.s, hero.s, { show: (v, digits) => v.map((x) => say(x, digits)).join(' and ') })}.`,
      }) return back(old);
      if (adam && (yield {
        phase: 'correct', ...at, values: rest, eq: 'correct', put: { k, '1-\\beta_1^k': say(hero.c1), '1-\\beta_2^k': say(hero.c2) },
        say: params.correct ? `Both averages began at zero and are too small. Divided by ${say(hero.c1)} and ${say(hero.c2)} they are ${both(hero.m.map((v) => v / hero.c1))}, and ${both(hero.s.map((v) => v / hero.c2))}.` : `The correction is off. m is ${say(1 - params.beta1 ** k)} of its full size, the root of s only ${say(Math.sqrt(1 - params.beta2 ** k))}.`,
      })) return back(old);
    }
    if (k > 3 && !keep(k) && !over) continue;
    paint.add(k, above);
    const [da, db] = [hero.theta[0] - old[0], hero.theta[1] - old[1]], own = ownRates(hero, rate), goal = lowest(land, hero.theta);
    const frame = { phase: over ? 'done' : 'step', step: k, of: rounds, values, eq: over ? 'goal' : way === 'adamw' ? 'decoupled' : way === 'adam' ? 'step' : way, views: paint.now() };
    if (over) Object.assign(frame, { say: `After ${say(k)} steps the loss is ${say(loss)}, and the lowest place is ${say(Math.hypot(hero.theta[0] - goal.at[0], hero.theta[1] - goal.at[1]))} away. The last step was ${say(moved)} long.`, put: { L: say(loss) } });
    else Object.assign(frame, { say: k <= 3 || k % 2 ? `Step ${say(k)}: ${names[0]} moves by ${say(da)}, ${names[1]} by ${say(db)}. The loss is now ${say(loss)}.` : `Step ${say(k)}: for a slope of 1, ${names[0]} would move by ${say(own[0])} and ${names[1]} by ${say(own[1])}. The loss is ${say(loss)}.`, put: { '\\eta': rate, '\\theta': both(hero.theta) } });
    if (yield frame) break;
    if (over) break;
  }
  return state();
  function back(old) { hero.theta.set(old); path.length -= 2; return state(); }
}

/** The pictures: the ground with all paths, the differential equation of the chosen way, the two own rates, and the race. */
function painter(land, way, params, walkers, rounds, keep) {
  const steps = Array.from({ length: rounds + 1 }, (_, k) => k).filter((k) => k <= 3 || keep(k) || k === rounds), hero = walkers.find((w) => w.way === way);
  const trail = walkers.map((w) => [inside(land, w.theta)]), height = (w) => Math.log10(Math.max(1e-12, land.f(...w.theta) - land.least)), rises = walkers.map((w) => [height(w)]);
  const curve = equation(way, land, land.start, params, steps).map((p) => inside(land, p)), mine = walkers.indexOf(hero);
  // the slope as this way sees it: every weight divided by the size of its own slopes so far
  const arrows = () => {
    const own = hero.k ? hero.s.map((s) => 1 / (Math.sqrt(s / hero.c2) + tiny(way))) : [1, 1], { decay } = params;
    return flowOf((a, b) => {
      const [u, v] = land.slope(a, b), inner = way === 'adamw' ? 0 : decay, outer = way === 'adamw' ? decay : 0;
      const p = -(u + inner * a) * own[0] - outer * a, q = -(v + inner * b) * own[1] - outer * b, l = Math.hypot(p, q), f = land.log && l > 0 ? l ** -0.7 : 1;
      return [p * f, q * f];
    }, land, 17, 13);
  };
  const views = () => {
    const own = ownRates(hero, params.rate), here = trail[mine][trail[mine].length - 1];
    return {
      surface: { at: here, path: trail[mine].slice(), others: walkers.flatMap((w, i) => (i === mine ? [] : [{ label: NAMES[w.way], tone: TONES[w.way], path: trail[i].slice() }])) },
      flow: { at: here, arrows: arrows(), paths: [{ points: curve, tone: 'quiet', label: 'the equation', dash: true }, { points: trail[mine].slice(), tone: 'main', label: `steps of ${NAMES[way]}` }] },
      bars: { items: own.map((v, i) => ({ label: i ? land.axes.y : land.axes.x, value: v, tone: i ? 'b' : 'a' })) },
      'series:race': { lines: walkers.map((w, i) => ({ label: NAMES[w.way], tone: i === mine ? 'main' : TONES[w.way], y: rises[i].slice() })) },
    };
  };
  return {
    add() { walkers.forEach((w, i) => { trail[i].push(inside(land, w.theta)); rises[i].push(height(w)); }); },
    now: views,
    first() {
      const v = views();
      return {
        surface: { ...picture(land), title: land.log ? `${land.label}, log height` : land.label, ...v.surface }, flow: { title: 'The slopes as this way sees them now', x: land.x, y: land.y, axes: land.axes, ...v.flow },
        bars: { title: 'The learning rate each weight has now', ...v.bars }, 'series:race': { title: 'Height above the lowest place, as a power of ten', x: steps, axes: { x: 'step', y: 'power of ten' }, ...v['series:race'] },
      };
    },
  };
}

export default {
  slug: 'adam-family',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'land', label: 'Landscape', kind: 'choice', choices: choices('valley', 'regression-raw', 'rosenbrock', 'logistic', 'network', 'saddle', 'rough', 'bowl'), def: 'valley', say: 'The loss as a function of two weights.' },
    { id: 'stretch', label: 'Stretch of the long valley', sign: '\\kappa', kind: 'number', min: 1, max: 1000, step: 1, def: 25, log: true, say: 'How many times steeper the walls are than the floor. Only the long valley has it.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0005, max: 1, step: 0.0005, def: 0.1, log: true, say: 'For Adam this is about the length of one step for each weight.' },
    { id: 'rounds', label: 'Steps', sign: 'T', kind: 'whole', min: 10, max: 2000, step: 10, def: 150, say: 'How many steps each of them may take.' },
    { id: 'rows', label: 'Rows for each slope', kind: 'choice', choices: [['all', 'All rows'], ['8', '8 rows'], ['1', '1 row']], def: 'all', say: 'With a few rows the slope is a little wrong each time, as in real training.' },
    { id: 'beta1', label: 'Memory of the slope', sign: '\\beta_1', kind: 'number', min: 0, max: 0.99, step: 0.01, def: 0.9, ways: ['adam', 'adamw'], say: '0.9 remembers about the last 10 slopes.' },
    { id: 'beta2', label: 'Memory of the squares', sign: '\\beta_2', kind: 'number', min: 0.5, max: 0.9999, step: 0.0001, def: 0.999, ways: ['adam', 'adamw'], say: '0.999 remembers about the last 1,000 squares.' },
    { id: 'rho', label: 'Memory of the squares', sign: '\\rho', kind: 'number', min: 0.5, max: 0.9999, step: 0.0001, def: 0.99, ways: ['rmsprop'], say: '0.99 remembers about the last 100 squares.' },
    { id: 'correct', label: 'Correct the averages', kind: 'switch', def: true, ways: ['adam', 'adamw'], say: 'Undoes that both averages begin at zero.' },
    { id: 'decay', label: 'Weight decay', sign: '\\lambda', kind: 'number', min: 0, max: 0.5, step: 0.01, def: 0, say: 'Pulls all weights towards zero. AdamW does it apart from the slope, the others inside it.' },
  ],
  ways: [
    { id: 'adam', label: 'Adam', say: 'Averages of the slopes and of their squares, both corrected.' },
    { id: 'adamw', label: 'AdamW', say: 'Adam with weight decay apart from the slope.' },
    { id: 'rmsprop', label: 'RMSProp', say: 'Each slope divided by the average size of the last ones.' },
    { id: 'adagrad', label: 'AdaGrad', say: 'Each slope divided by the root of the sum of all squares so far.' },
  ],
  where: ['browser', 'server'],
  cost: ({ params, look }) => ({ ops: params.rounds * (look ? 60000 : 4000) + (look ? 1e9 : 1e6), bytes: 16 * 2 * params.rounds + (look ? 12e6 : 1e6) }),
  grads: () => IDS.map((id) => { const land = landscape(id); return { name: land.label, start: Float64Array.from(land.start), f: (theta, grad) => land.fg(theta, grad) }; }),
  train,
  /** The loss at any place: X has the two weights in each row. */
  predict: ({ land, stretch }, X, n) => { const ground = landscape(land, { stretch }); return Float64Array.from({ length: n }, (_, i) => ground.f(X[2 * i], X[2 * i + 1])); },
  score: ({ land, stretch, theta }) => ({ above: landscape(land, { stretch }).f(...theta) - landscape(land, { stretch }).least }),
  scoreNames: { above: { label: 'Height above the lowest place', better: 'down', form: 'number' } },
  save: ({ land, stretch, theta, path }) => ({ land, stretch, theta: Array.from(theta), path: Array.from(path) }),
  load: ({ land, stretch, theta, path }) => ({ land, stretch, theta: Float64Array.from(theta), path: Array.from(path) }),
};
export { equation, move, walker };
