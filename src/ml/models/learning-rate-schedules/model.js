// Learning rate schedules: the same descent with the same rows, and only the length of the steps follows another plan. Seven plans walk side
// by side over one landscape; the eighth way is the test that raises the rate step by step to find a good one.
import { say, thin } from '../../core/fit.js';
import { arrows, bendsAt, choices, flowAt, IDS, inside, landscape, lowest, picture, safeRate } from '../_landscapes/landscapes.js';

const NAMES = { constant: 'constant', step: 'in steps', exponential: 'exponential', cosine: 'cosine', warmup: 'warm-up and cosine', cycle: 'one cycle', plateau: 'on a plateau' };
const TONES = { constant: 'quiet', step: 'a', exponential: 'b', cosine: 'c', warmup: 'd', cycle: 'e', plateau: 'f' };
const wave = (from, to, share) => to + ((from - to) / 2) * (1 + Math.cos(Math.PI * share));

/**
 * plan(way, params) → { rate(k), momentum(k), see(loss) } for step k = 0, 1 … rounds − 1. The same numbers as torch.optim.lr_scheduler: ConstantLR, StepLR,
 * ExponentialLR, CosineAnnealingLR, LinearLR followed by CosineAnnealingLR, OneCycleLR, ReduceLROnPlateau. see() hears the loss after each step.
 */
export function plan(way, { rate, rounds: T, end, drops, factor, warm, patience, momentum, low, high }) {
  const same = () => momentum, up = Math.max(1, Math.min(T - 1, Math.round(warm * T))), every = Math.max(1, Math.ceil(T / (drops + 1)));
  if (way === 'step') return { rate: (k) => rate * factor ** Math.floor(k / every), momentum: same };
  if (way === 'exponential') return { rate: (k) => rate * end ** (k / T), momentum: same };
  if (way === 'cosine') return { rate: (k) => wave(rate, end * rate, k / T), momentum: same };
  if (way === 'warmup') return { top: up, rate: (k) => (k < up ? (rate * (k + 1)) / (up + 1) : wave(rate, end * rate, (k - up) / (T - up))), momentum: same };
  if (way === 'cycle') {
    const top = Math.max(1, warm * T - 1), less = Math.max(0, momentum - 0.1), from = rate / 25, to = from / 1e4;
    return { top, rate: (k) => (k <= top ? wave(from, rate, k / top) : wave(rate, to, (k - top) / (T - 1 - top))), momentum: (k) => (momentum ? (k <= top ? wave(momentum, less, k / top) : wave(less, momentum, (k - top) / (T - 1 - top))) : 0) };
  }
  if (way === 'plateau') {
    let now = rate, best = Infinity;
    const p = { bad: 0, rate: () => now, momentum: same, see(loss) { if (loss < best * (1 - 1e-4)) { best = loss; p.bad = 0; } else p.bad++; if (p.bad > patience) { now *= factor; p.bad = 0; } } };
    return p;
  }
  if (way === 'test') return { rate: (k) => low * (high / low) ** (k / Math.max(1, T - 1)), momentum: same };
  return { rate: () => rate, momentum: same };
}

const walker = (way, params, land) => ({ way, plan: plan(way, params), theta: Float64Array.from(land.start), v: [0, 0], clock: 0, lost: false, loss: land.f(...land.start) });
/** One step of descent with momentum, as torch.optim.SGD does it. */
function move(w, land, grad, rate, momentum) {
  const old = Float64Array.from(w.theta);
  for (let i = 0; i < 2; i++) { w.v[i] = momentum * w.v[i] + grad[i]; w.theta[i] -= rate * w.v[i]; }
  const loss = land.f(...w.theta);
  if (!Number.isFinite(loss) || Math.hypot(...w.theta) > 1e6) { w.theta.set(old); w.lost = true; return; }
  w.loss = loss; w.clock += rate / (1 - momentum);
  w.plan.see?.(loss);
}

function* train({ params, way, rng, look }) {
  const { rounds, rows } = params, land = landscape(params.land, { stretch: params.stretch }), test = way === 'test', many = rows === 'all' ? 0 : Math.min(Number(rows), land.rows);
  const walkers = (look && !test ? Object.keys(NAMES) : [way]).map((id) => walker(id, params, land)), hero = walkers.find((w) => w.way === way), grad = new Float64Array(2), rates = [], path = [...land.start];
  const keep = look ? thin(rounds, 120) : () => true, trace = [], paint = look ? painter(land, way, params, walkers, hero, keep, trace) : null;
  let slope = Math.hypot(...land.slope(...land.start)), soft = 0, best = Infinity, found = null, turn = 0;
  const state = () => ({ land: params.land, stretch: params.stretch, theta: Float64Array.from(hero.theta), path: path.slice(), rates: rates.slice(), ...(found ? { found } : {}) });
  let values = { loss: hero.loss, rate: hero.plan.rate(0) };
  if (yield look
    ? { phase: 'start', step: 0, of: rounds, say: test ? `The test begins at ${say(land.start[0])} and ${say(land.start[1])} with a rate of ${say(params.low)}, far too small to do harm. The loss is ${say(hero.loss)}.` : `All seven begin at ${say(land.start[0])} and ${say(land.start[1])}, where the loss is ${say(hero.loss)}. The first rate of this plan is ${say(values.rate)}.`, eq: 'update', put: { k: 0, '\\eta_k': say(values.rate) }, values, views: paint.first() }
    : { phase: 'start', step: 0, of: rounds, values }) return state();
  const batch = many ? new Int32Array(many) : null;
  for (let k = 0; k < rounds; k++) {
    if (batch) for (let i = 0; i < many; i++) batch[i] = rng.int(land.rows);
    const rate = hero.plan.rate(k), past = k ? rates[k - 1] : rate;
    for (const w of walkers) { if (w.lost) continue; land.part(w.theta, grad, batch); if (w === hero) slope = Math.hypot(grad[0], grad[1]); move(w, land, grad, w.plan.rate(k), w.plan.momentum(k)); }
    rates.push(rate); path.push(hero.theta[0], hero.theta[1]);
    values = { loss: hero.loss, rate };
    const step = k + 1;
    let over = step === rounds || hero.lost;
    if (test) {                                                                 // the mean of the last losses, corrected like the averages of Adam
      soft = 0.9 * soft + 0.1 * hero.loss;
      const mean = soft / (1 - 0.9 ** step) - land.least;
      trace.push([rate, hero.loss - land.least]);
      best = Math.min(best, mean);
      if (mean > 4 * best && mean > 1.2 * trace[0][1]) over = true;
    }
    if (over && test) found = readTest(trace);
    if (!look) { if (over || step % 250 === 0) { if (yield { phase: over ? 'done' : 'step', step, of: rounds, values }) break; } if (over) break; continue; }
    const jump = (way === 'step' || way === 'plateau') && rate < past, rising = test || (hero.plan.top !== undefined && k < hero.plan.top);
    if (!keep(step) && !over && !jump && !(k > 0 && turn === 1 && !rising)) continue;
    turn = rising ? 1 : 2;
    paint.add(step);
    const phase = rising ? 'up' : way === 'constant' || ((way === 'step' || way === 'plateau') && !jump) ? 'hold' : 'down', height = hero.loss - land.least;
    const eq = way === 'constant' ? 'update' : way;
    const frame = { phase, step, of: rounds, values, eq, put: { k, '\\eta_k': say(rate) }, views: paint.now() };
    if (phase === 'up') frame.say = test ? `Step ${say(step)}: the rate is ${say(rate)}, the loss is ${say(hero.loss)}. ${hero.loss > trace[0][1] + land.least ? 'It is higher than at the start.' : `That is ${say(height)} above the lowest.`}` : `Step ${say(step)}: the rate goes up to ${say(rate)}, ${Math.round((100 * rate) / params.rate)} % of its highest. The loss is ${say(hero.loss)}.`;
    else if (jump) frame.say = way === 'plateau' ? `Step ${say(step)}: for more than ${params.patience} steps the loss was not better. The rate falls from ${say(past)} to ${say(rate)}.` : `Step ${say(step)}: time for the next fall. The rate goes from ${say(past)} to ${say(rate)}.`;
    else if (phase === 'hold') frame.say = way === 'plateau' ? `Step ${say(step)}: the rate stays ${say(rate)}. ${hero.plan.bad ? `No better loss for ${hero.plan.bad} ${hero.plan.bad === 1 ? 'step' : 'steps'}, the limit is ${params.patience}.` : 'The loss is the best so far.'} It is ${say(hero.loss)}.` : `Step ${say(step)}: rate ${say(rate)} times a slope of ${say(slope)}. The loss is ${say(hero.loss)}, ${say(height)} above the lowest.`;
    else frame.say = `Step ${say(step)}: the rate ${rate > 0.995 * params.rate ? `is still close to its highest, ${say(params.rate)}` : `has come down to ${say(rate)}`}. The loss is ${say(hero.loss)}, ${say(height)} above the lowest.`;
    if (yield frame) break;
    if (!over) continue;
    if (test && found) { if (yield { phase: 'read', step, of: rounds, values, eq: 'test', put: { '\\eta_{\\text{low}}': say(found.lowest) }, say: `The loss fell fastest at a rate of ${say(found.steepest)}, was lowest at ${say(found.lowest)} and then ${hero.lost || step < rounds ? 'shot up' : 'did not get better'}.`, views: paint.read(found) }) break; }
    const far = lowest(land, hero.theta).at, bend = Math.max(bendsAt(land, ...land.start)[0], bendsAt(land, ...lowest(land).at)[0]), most = safeRate(land);  // the steepest bend at the start and at the goal, not where the walk has flown to
    yield {
      phase: 'done', step, of: rounds, values, eq: test ? 'test' : 'clock', put: test ? { '\\eta_{\\text{max}}': say(found.good) } : { '\\tau': say(hero.clock) },
      say: test ? `A third of the rate with the lowest loss is ${say(found.good)}. ${found.good < most ? `That is below ${say(most)}, where steps become too long at the lowest place.` : `That is too much: this ground allows only ${say(most)}. Without noise the loss grows too late.`}`
        : hero.lost ? `The loss grows without end: the steps are too long.${bend > 0 ? ` Where the ground bends by ${say(bend)}, a rate must stay below ${say(2 / bend)}.` : ''}`
          : `After ${say(step)} steps the loss is ${say(height)} above the lowest, ${say(Math.hypot(hero.theta[0] - far[0], hero.theta[1] - far[1]))} away from that place. All rates add up to ${say(rates.reduce((a, b) => a + b, 0))}.`,
    };
    break;
  }
  return state();
}

/** The heights of the test, each averaged over up to four neighbours on both sides. */
const calmed = (trace) => trace.map((_, i) => { const a = Math.max(0, i - 4), b = Math.min(trace.length - 1, i + 4); let s = 0; for (let j = a; j <= b; j++) s += trace[j][1]; return s / (b - a + 1); });
/** Where the averaged loss falls fastest over the logarithm of the rate, and where it is lowest. A third of that is the advice: { steepest, lowest, good }. */
function readTest(trace) {
  const n = trace.length, calm = calmed(trace);
  let low = 0, steep = 0, most = Infinity;
  for (let i = 1; i < n; i++) if (calm[i] < calm[low]) low = i;
  for (let i = 1; i < low; i++) { const fall = calm[i + 1] - calm[i - 1]; if (fall < most) { most = fall; steep = i; } }
  return { steepest: trace[steep][0], lowest: trace[low][0], good: trace[low][0] / 3 };
}

/** The pictures: the ground with all paths, the gradient flow with the place its clock has reached, the plans, and the race. */
function painter(land, way, params, walkers, hero, keep, trace) {
  const { rounds } = params, test = way === 'test', mine = walkers.indexOf(hero), trail = walkers.map((w) => [inside(land, w.theta)]), height = (w) => Math.log10(Math.max(1e-12, w.loss - land.least));
  const shown = Array.from({ length: rounds + 1 }, (_, k) => k).filter((k) => keep(k)), rises = walkers.map((w) => [height(w)]), x = [0], seen = { x: [], raw: [], at: [] };
  // the clock of the flow: the sum of the rates. Long enough for every plan, close together at the start
  let longest = 1e-9;
  if (!test) for (const w of walkers) { const p = plan(w.way, params); let c = 0; for (let k = 0; k < rounds; k++) c += p.rate(k) / (1 - p.momentum(k)); longest = Math.max(longest, c); }
  else longest = 20 / Math.max(1e-9, Math.abs(bendsAt(land, ...lowest(land).at)[1]));
  const clocks = Array.from({ length: 121 }, (_, i) => longest * (i / 120) ** 3), flow = flowAt(land, land.start, clocks), curve = flow.map((p) => inside(land, p));
  const whereAt = (c) => { const i = Math.min(119, Math.floor(120 * Math.min(1, c / longest) ** (1 / 3))), a = clocks[i], b = clocks[i + 1], s = Math.min(1, Math.max(0, (c - a) / (b - a || 1))); return inside(land, [flow[i][0] + s * (flow[i + 1][0] - flow[i][0]), flow[i][1] + s * (flow[i + 1][1] - flow[i][1])]); };
  const calmAt = () => { const calm = calmed(trace); return seen.at.map((i) => Math.log10(Math.max(1e-12, calm[i]))); };
  const views = () => {
    const here = trail[mine][trail[mine].length - 1];
    return {
      surface: { at: here, path: trail[mine].slice(), others: walkers.flatMap((w, i) => (i === mine ? [] : [{ label: NAMES[w.way], tone: TONES[w.way], path: trail[i].slice() }])) },
      flow: { at: whereAt(hero.clock), paths: [{ points: curve, tone: 'quiet', label: 'gradient flow', dash: true }, { points: trail[mine].slice(), tone: 'main', label: 'the steps' }] },
      'series:rate': test ? { x: x.slice(), lines: [{ label: 'rate', tone: 'main', y: seen.x.length ? [Math.log10(params.low), ...seen.x] : [Math.log10(params.low)] }], at: x[x.length - 1] } : { at: x[x.length - 1], ...(way === 'plateau' ? { lines: plans() } : {}) },
      'series:race': test ? { x: seen.x.length ? seen.x.slice() : [Math.log10(params.low)], lines: [{ label: 'each step', tone: 'quiet', y: seen.raw.length ? seen.raw.slice() : [height(hero)] }, { label: 'averaged over neighbours', tone: 'main', y: seen.at.length ? calmAt() : [height(hero)] }] } : { x: x.slice(), lines: walkers.map((w, i) => ({ label: NAMES[w.way], tone: i === mine ? 'main' : TONES[w.way], y: rises[i].slice() })) },
      bars: { items: walkers.map((w, i) => ({ label: test ? 'the test' : NAMES[w.way], value: w.clock, tone: i === mine ? 'main' : TONES[w.way] })) },
    };
  };
  const real = [], plans = () => walkers.map((w, i) => ({ label: NAMES[w.way], tone: i === mine ? 'main' : TONES[w.way], y: w.way === 'plateau' ? (real.length ? real.slice() : [params.rate]) : shown.map((k) => w.plan.rate(Math.min(k, rounds - 1))) }));
  return {
    add(step) {
      walkers.forEach((w, i) => { trail[i].push(inside(land, w.theta)); rises[i].push(height(w)); }); x.push(step);
      if (test) { seen.x.push(Math.log10(hero.plan.rate(step - 1))); seen.raw.push(height(hero)); seen.at.push(step - 1); } else { const p = walkers.find((w) => w.way === 'plateau'); while (real.length < shown.length && shown[real.length] <= step) real.push(p.plan.rate()); }
    },
    now: views,
    read: ({ lowest: low }) => ({ 'series:race': { at: Math.log10(low) } }),
    first() {
      const v = views();
      return {
        surface: { ...picture(land), title: land.log ? `${land.label}, log height` : land.label, ...v.surface }, flow: { title: 'The gradient flow. The dot is where its clock stands', x: land.x, y: land.y, axes: land.axes, arrows: arrows(land), ...v.flow },
        'series:rate': { title: test ? 'The learning rate, as a power of ten' : 'The learning rate of every plan', axes: { x: 'step', y: test ? 'power of ten' : 'learning rate' }, ...(test ? {} : { x: shown, lines: plans() }), ...v['series:rate'] },
        'series:race': { title: test ? 'The loss above its lowest value against the rate, both as powers of ten' : 'Height above the lowest place, as a power of ten', axes: { x: test ? 'learning rate, power of ten' : 'step', y: 'power of ten' }, ...v['series:race'] },
        bars: { title: 'The clock: all rates so far added up', ...v.bars },
      };
    },
  };
}

const LANDS = ['network', 'regression', 'logistic', 'valleys', 'rough', 'bowl', 'valley', 'rosenbrock'], PLANS = ['step', 'exponential', 'cosine', 'warmup', 'cycle', 'plateau'];
export default {
  slug: 'learning-rate-schedules',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'land', label: 'Landscape', kind: 'choice', choices: choices(...LANDS), def: 'network', say: 'The loss as a function of two weights.' },
    { id: 'rate', label: 'Highest rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 10, step: 0.0001, def: 0.3, log: true, ways: ['constant', ...PLANS], say: 'The long valley needs less than 0.08, Rosenbrock less than 0.0013.' },
    { id: 'rounds', label: 'Steps', sign: 'T', kind: 'whole', min: 20, max: 2000, step: 10, def: 200, say: 'How long the plan is. Every plan is stretched to this length.' },
    { id: 'rows', label: 'Rows for each slope', kind: 'choice', choices: [['1', '1 row'], ['8', '8 rows'], ['all', 'All rows']], def: '1', say: 'Few rows make the slope shake. That is why a rate has to fall.' },
    { id: 'end', label: 'Left at the end', kind: 'number', min: 0.0001, max: 1, step: 0.0001, def: 0.01, log: true, ways: ['exponential', 'cosine', 'warmup'], say: 'The last rate as a part of the highest one.' },
    { id: 'drops', label: 'Number of falls', kind: 'whole', min: 1, max: 10, step: 1, def: 3, ways: ['step'], say: 'The falls come at even distances.' },
    { id: 'factor', label: 'What a fall leaves', sign: '\\gamma', kind: 'number', min: 0.05, max: 0.95, step: 0.05, def: 0.3, ways: ['step', 'plateau'], say: 'At each fall the rate is multiplied by this.' },
    { id: 'patience', label: 'Patience', kind: 'whole', min: 1, max: 100, step: 1, def: 15, ways: ['plateau'], say: 'So many steps without a better loss are accepted before the rate falls.' },
    { id: 'warm', label: 'Part of the steps that go up', kind: 'number', min: 0.05, max: 0.9, step: 0.05, def: 0.2, ways: ['warmup', 'cycle'], say: '0.2 means that the highest rate is reached after a fifth of the steps.' },
    { id: 'low', label: 'The test begins at', kind: 'number', min: 0.000001, max: 0.01, step: 0.000001, def: 0.0001, log: true, ways: ['test'], say: 'So small that nothing can go wrong.' },
    { id: 'high', label: 'The test ends at', kind: 'number', min: 0.1, max: 100, step: 0.1, def: 30, log: true, ways: ['test'], say: 'So high that the loss has to grow.' },
    { id: 'momentum', label: 'Momentum', sign: '\\mu', kind: 'number', min: 0, max: 0.95, step: 0.05, def: 0, say: 'How much of the last step is kept. One cycle lowers it by 0.1 in the middle.' },
  ],
  ways: [
    { id: 'cosine', label: 'Cosine', say: 'Down along half a wave: slow, quick, slow.' },
    { id: 'constant', label: 'Constant', say: 'The same rate from the first to the last step.' },
    { id: 'step', label: 'In steps', say: 'Multiplied by a fixed factor every so many steps.' },
    { id: 'exponential', label: 'Exponential', say: 'A little less at every step, always by the same factor.' },
    { id: 'warmup', label: 'Warm-up and cosine', say: 'A straight way up at the start, then the cosine.' },
    { id: 'cycle', label: 'One cycle', say: 'From low to high and then down to almost nothing.' },
    { id: 'plateau', label: 'On a plateau', say: 'Falls when the loss has stopped getting better.' },
    { id: 'test', label: 'The test for a good rate', say: 'Raises the rate at every step and watches the loss.' },
  ],
  where: ['browser', 'server'],
  cost: ({ params, look }) => ({ ops: params.rounds * (look ? 150000 : 8000) + (look ? 1e9 : 1e6), bytes: 48 * params.rounds + (look ? 14e6 : 1e6) }),
  grads: () => IDS.map((id) => { const land = landscape(id); return { name: land.label, start: Float64Array.from(land.start), f: (theta, grad) => land.fg(theta, grad) }; }),
  train,
  /** The loss at any place: X has the two weights in each row. */
  predict: ({ land, stretch }, X, n) => { const ground = landscape(land, { stretch }); return Float64Array.from({ length: n }, (_, i) => ground.f(X[2 * i], X[2 * i + 1])); },
  score: ({ land, stretch, theta }) => ({ above: landscape(land, { stretch }).f(...theta) - landscape(land, { stretch }).least }),
  scoreNames: { above: { label: 'Height above the lowest place', better: 'down', form: 'number' } },
  save: (s) => ({ ...s, theta: Array.from(s.theta) }),
  load: (s) => ({ ...s, theta: Float64Array.from(s.theta) }),
};
