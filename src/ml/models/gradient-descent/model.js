// Gradient descent on losses of two parameters: every step goes against the slope.
// Four ways to choose how far: a fixed rate, a rate that is tried out, the best length along the direction, and steps of different length beside the flow.
import { thin } from '../../core/fit.js';
import { bendsAt, choices, flowAt, inside, landscape, lowest } from '../_landscapes/landscapes.js';
import { STARTS, between, heights, judged, num, pair, settle, spot, startOf, walkOf } from '../_landscapes/walk.js';

const times = (k) => (k === 1 ? 'one round' : `${num(k)} rounds`);

const length = (g) => Math.hypot(g[0], g[1]);

/** The loss along −∇L: φ(t) = L(θ − t·g), its slope, and how much the ground bends in this direction. */
function lineFrom(land, theta, g) {
  const there = (t) => [theta[0] - t * g[0], theta[1] - t * g[1]], gg = g[0] * g[0] + g[1] * g[1], [aa, ab, bb] = land.bend(theta[0], theta[1]);
  return {
    there, gg, value: (t) => land.f(...there(t)), slope: (t) => { const s = land.slope(...there(t)); return -(s[0] * g[0] + s[1] * g[1]); },
    bend: gg > 0 ? (aa * g[0] * g[0] + 2 * ab * g[0] * g[1] + bb * g[1] * g[1]) / gg : 0,
  };
}
/** Half the length until the loss falls by at least a tenth of what the slope promises: { t, tries }. */
function searched(line, now, first) {
  let t = first, tries = 1;
  while (!(line.value(t) <= now - 0.1 * t * line.gg) && tries < 60) { t /= 2; tries++; }
  return { t: tries < 60 ? t : 0, tries };
}
/** The length with the lowest loss along the direction: where the slope of φ is zero. */
function lowestAlong(line, first) {
  let low = 0, high = first, tries = 1;
  while (line.slope(high) < 0 && tries < 60) { low = high; high *= 2; tries++; }
  let sl = line.slope(low), sh = line.slope(high);
  for (let k = 0; k < 80 && high - low > 1e-15 * high; k++) {
    let t = k % 3 === 2 || !(sh > sl) ? (low + high) / 2 : low - (sl * (high - low)) / (sh - sl);
    if (!(t > low && t < high)) t = (low + high) / 2;
    const s = line.slope(t);
    tries++;
    if (s === 0) return { t, tries };
    if (s < 0) { low = t; sl = s; } else { high = t; sh = s; }
  }
  return { t: Math.abs(sl) < Math.abs(sh) ? low : high, tries };
}

// the loss along the direction of the step, and the tangent that the slope promises. 1 is the height where we stand, 0 that of the resting place,
// so the picture keeps its size while the loss falls by powers of ten
function profile(line, now, rest, t) {
  const high = now - rest;
  if (!(high > 1e-12 * (1 + Math.abs(now)))) return null;
  const natural = line.bend > 0 ? 1 / line.bend : t, T = Math.max(2.3 * natural, 1.25 * t), n = 46, x = [], y = [], tangent = [];
  for (let i = 0; i < n; i++) { const s = (i / (n - 1)) * T; x.push(s); y.push(Math.min(9, (line.value(s) - rest) / high)); if (s <= 0.62 * natural) tangent.push(1 - (s * line.gg) / high); }
  return { title: 'Loss along the line', x, lines: [{ label: 'loss', y, tone: 'main' }, ...(tangent.length > 1 ? [{ label: 'what the slope promises', y: tangent, tone: 'quiet', dash: true }] : [])], at: t, axes: { x: 'length of the step, as a rate', y: '1 = here' } };
}

function* train({ params, way, rng, look }) {
  const { ground, stretch, rate, rounds } = params, land = landscape(ground, { stretch }), start = startOf(land, params.start, rng);
  const big = bendsAt(land, ...lowest(land, start).at)[0], limit = 2 / big, eta = rate * limit, parts = way === 'flow' ? [1, 2, 4, 8] : [1];
  const theta = Float64Array.from(start), g = new Float64Array(2), keep = look ? thin(rounds, parts.length > 1 ? 90 : 110) : () => false;
  let loss = land.fg(theta, g), best = loss, kept = [...theta], keptIn = 0, t = eta, done = 0;
  let time = 0;
  const first = loss, steep0 = length(g), result = () => ({ ground, stretch, theta: Float64Array.from(kept), loss: best, steps: done, rate: eta, flow: flowAt(land, start, [0, time])[1] });
  const rest = look ? settle(land, start) : null, walk = look ? walkOf(land, { curve: rest.curve }) : null;
  const flows = way === 'flow' ? flowAt(land, start, Array.from({ length: rounds + 1 }, (_, k) => k * eta)) : null;
  const crowd = parts.slice(1).map((m, i) => ({ m, theta: Float64Array.from(start), path: [[...start]], tone: ['a', 'b', 'c'][i], label: `steps of 1/${m}` }));
  const far = (p, k) => Math.hypot(p[0] - flows[k][0], p[1] - flows[k][1]);
  const values = () => {
    const v = { loss, slope: length(g), bend: eta * bendsAt(land, theta[0], theta[1])[0] };
    if (way === 'search' || way === 'steepest') { v.length = t; delete v.bend; }
    if (flows) { v.fromFlow = far(theta, done); crowd.forEach((c, i) => { v[['halves', 'quarters', 'eighths'][i]] = far(c.theta, done); }); delete v.bend; }
    return v;
  };
  // what is left of the way to the resting place, along the steep and along the flat direction
  const e0 = rest?.vectors.map((v) => v[0] * (start[0] - rest.goal[0]) + v[1] * (start[1] - rest.goal[1]));
  const low = rest ? land.f(...rest.goal) : 0;
  const bars = () => (flows
    ? { title: 'Distance from flow', items: [{ label: 'full steps', value: far(theta, done), tone: 'main' }, ...crowd.map((c) => ({ label: c.label, value: far(c.theta, done), tone: c.tone }))] }
    : { title: 'Distance left', limit: 1, items: rest.vectors.map((v, k) => ({ label: `${k ? 'flat' : 'steep'} direction, λ = ${num(rest.values[k])}`, value: Math.abs(e0[k]) > 1e-9 ? Math.abs(v[0] * (theta[0] - rest.goal[0]) + v[1] * (theta[1] - rest.goal[1])) / Math.abs(e0[k]) : 0, tone: k ? 'b' : 'a' })) });
  const along = (line, chosen) => { const s = line && line.gg > 0 ? profile(line, loss, low, chosen) : null; return s ? { series: s } : {}; };
  const views = (whole, line = null, chosen = 0) => {
    const more = crowd.map((c) => ({ label: c.label, path: c.path.slice(), tone: c.tone }));
    return { surface: walk.surface(whole, more), flow: walk.flow(whole, more), bars: bars(), ...along(line, chosen) };
  };

  if (look) walk.add(theta);
  const opening = way === 'search' || way === 'steepest' ? `The start is ${spot(theta)}, the loss ${num(loss)}. Here the ground bends by up to ${num(big)} near the lowest place.`
    : `The start is ${spot(theta)}, the loss ${num(loss)}. The limit 2/λ is ${num(limit)}, the rate is ${num(eta)}.`;
  if (yield look ? { phase: 'start', step: 0, of: rounds, say: opening, eq: 'limit', put: { '\\lambda_{\\max}': num(big), ...(way === 'search' || way === 'steepest' ? {} : { eta: num(eta) }) }, values: values(), views: views(true, lineFrom(land, theta, g), eta) }
    : { phase: 'start', step: 0, of: rounds, values: values() }) return result();

  for (let round = 1; round <= rounds; round++) {
    const near = look && round <= 3, before = loss, line = lineFrom(land, theta, g), old = [...theta];
    if (near) yield { phase: 'slope', step: round - 1, of: rounds, say: `At ${spot(theta)} the loss changes by ${num(g[0])} per unit of a and by ${num(g[1])} per unit of b.`, eq: 'slope', put: { '\\partial L/\\partial a': num(g[0]), '\\partial L/\\partial b': num(g[1]) }, values: values(), views: along(line, way === 'search' || way === 'steepest' ? t : eta) };
    let tries = 1;
    if (way === 'search') { ({ t, tries } = searched(line, loss, round === 1 ? eta : 2 * t)); } else if (way === 'steepest') ({ t, tries } = lowestAlong(line, t || eta));
    else t = eta;
    if (near && way !== 'fixed' && way !== 'flow') {
      yield { phase: 'try', step: round - 1, of: rounds, say: way === 'search' ? `${tries === 1 ? 'The first length is good enough' : `Halved ${tries - 1} ${tries === 2 ? 'time' : 'times'}`}: with the length ${num(t)} the loss ${pair(loss, line.value(t))}.` : `Along this line the loss is lowest at the length ${num(t)}. It ${pair(loss, line.value(t))}.`, eq: way === 'search' ? 'armijo' : 'exact', put: { t: num(t) }, values: values(), views: along(line, t) };
    }
    theta[0] -= t * g[0]; theta[1] -= t * g[1]; time += t;
    loss = land.fg(theta, g); done = round;
    for (const c of crowd) {
      for (let k = 0; k < c.m; k++) { const s = land.slope(c.theta[0], c.theta[1]); c.theta[0] -= (eta / c.m) * s[0]; c.theta[1] -= (eta / c.m) * s[1]; }
      if (look && (round <= 160 || keep(round))) c.path.push([Math.min(land.x[1], Math.max(land.x[0], c.theta[0])), Math.min(land.y[1], Math.max(land.y[0], c.theta[1]))]);
    }
    const lost = !(loss - land.least <= 1e4 * (first - land.least + 1)), slow = length(g) <= 1e-12 * (1 + steep0) || t === 0;
    const gone = loss, over = lost || slow || round === rounds;
    if (!lost && loss <= best) { best = loss; kept = [theta[0], theta[1]]; keptIn = round; }
    const back = lost || (over && !flows && loss - best > 1e-8 * (1 + first - land.least));       // more than the last digits shake
    if (!lost && look) walk.add(theta, near || over || keep(round));
    if (back) { theta.set(kept); loss = land.fg(theta, g); done = round - (lost ? 1 : 0); }        // the last frame shows what comes back: the best place
    if (!look) { if (over || round % 1000 === 0) { if (yield { phase: over ? 'done' : 'step', step: round, of: rounds, values: values() }) break; } if (over) break; continue; }
    if (back) {
      const at = inside(land, kept), which = keptIn ? `round ${num(keptIn)}` : 'the start';
      yield { phase: 'done', step: round, of: rounds, say: lost ? `The steps are too long: after ${times(round)} the loss is more than 10,000 times as high as at the start. Kept: ${which}, with a loss of ${num(best)}.` : `After ${times(round)} the loss is ${num(gone)}. It was lower before. Kept: ${which}, with a loss of ${num(best)} at ${spot(kept)}.`, eq: 'limit', put: { eta: num(eta), '\\lambda_{\\max}': num(big) },
        values: flows ? { ...values(), fromFlow: far(kept, keptIn) } : values(), views: { surface: { at }, flow: { at }, ...(flows ? {} : { bars: bars() }) } };
      break;
    }
    if (!(near || over || keep(round))) continue;
    const frame = { phase: over ? 'done' : 'step', step: round, of: rounds, values: values(), views: views(false, over ? null : line, t) };
    if (over) Object.assign(frame, { say: ending(round, slow), eq: flows ? 'euler' : 'rate', put: flows ? { k: round, eta: num(eta) } : { k: round } });
    else if (flows) Object.assign(frame, { phase: round % 2 || near ? 'step' : 'compare', say: round % 2 || near ? `Time ${num(round * eta)}: the full steps stand at ${spot(theta)}, the flow at ${spot(flows[round])}.` : `Time ${num(round * eta)}: full steps are ${num(far(theta, round))} away from the flow, steps of 1/8 only ${num(far(crowd[2].theta, round))}.`, eq: round % 2 || near ? 'step' : 'euler', put: round % 2 || near ? { eta: num(eta) } : { k: round, eta: num(eta) } });
    else Object.assign(frame, { say: `Round ${num(round)}: ${between(old, theta)}. The loss ${pair(before, loss)}.`, eq: 'step', put: { eta: num(t) } });
    if (yield frame) break;
    if (over) break;
  }
  return result();

  function ending(round, slow) {
    if (flows) return `At the time ${num(round * eta)}: full steps are ${num(far(theta, round))} away from the flow, steps of 1/8 are ${num(far(crowd[2].theta, round))} away.`;
    const where = land.goals.find((g) => g.kind !== 'lowest' && Math.hypot(theta[0] - g.at[0], theta[1] - g.at[1]) < 0.05);
    if (where) return `After ${times(round)} the loss is ${num(loss)}. This is a ${where.kind === 'saddle' ? 'saddle' : 'low place'}, but not the lowest one, which has ${num(land.least)}.`;
    return slow ? `The slope is zero after ${times(round)}, at ${spot(theta)}. The loss is ${num(loss)}, the lowest possible is ${num(land.least)}.` : `After ${times(round)} the loss is ${num(loss)} at ${spot(theta)}. The lowest possible is ${num(land.least)}.`;
  }
}

export default {
  slug: 'gradient-descent',
  task: 'lesson',
  needs: null,
  params: [
    { id: 'ground', label: 'Landscape', kind: 'choice', choices: choices(), def: 'valley', say: 'The loss to walk on. The last four are real losses of small models.' },
    { id: 'stretch', label: 'Stretch of the long valley', sign: '\\kappa', kind: 'number', min: 1, max: 200, step: 1, def: 25, log: true, say: 'How many times steeper the valley bends across than along. Counts only there.' },
    { id: 'rate', label: 'Learning rate, 1 is the limit', sign: '\\eta\\,\\lambda_{\\max}/2', kind: 'number', min: 0.01, max: 1.2, step: 0.01, def: 0.9, say: 'In parts of 2/λ. Below 1 the steps settle near the lowest place, above 1 they grow.' },
    { id: 'rounds', label: 'Rounds', sign: 'T', kind: 'whole', min: 5, max: 5000, step: 5, def: 100, log: true, say: 'How many steps at most.' },
    { id: 'start', label: 'Start', kind: 'choice', choices: STARTS, def: 'usual', say: 'Another start can end in another valley.' },
  ],
  ways: [
    { id: 'fixed', label: 'Fixed rate', say: 'Every step is the slope times the same number.' },
    { id: 'search', label: 'Try and halve', say: 'Start with a long step and halve it until the loss falls enough.' },
    { id: 'steepest', label: 'Best length each time', say: 'Go along the slope to the lowest point of that line, then turn.' },
    { id: 'flow', label: 'Beside the flow', say: 'Full steps, halves, quarters and eighths run beside the exact solution of the differential equation.' },
  ],
  where: ['browser', 'server'],
  cost: ({ params, way, look }) => ({ ops: 1e6 + params.rounds * 40 * 60 * (way === 'flow' ? 18 : way === 'fixed' ? 2 : 90) + (look ? 4e7 : 0), bytes: 2e6 + params.rounds * (way === 'flow' ? 200 : 8) + (look ? 1.4e7 : 0) }),
  grads: ({ rng }) => choices().map(([id, label]) => { const land = landscape(id); return { name: label, start: Float64Array.from([land.x, land.y], ([l, h]) => l + rng.next() * (h - l)), f: land.fg }; }),
  train,
  predict: heights,
  score: judged,
  scoreNames: { loss: { label: 'Loss', better: 'down', form: 'number' }, slope: { label: 'Length of the slope', better: 'down', form: 'number' }, distance: { label: 'Distance from the lowest place', better: 'down', form: 'number' } },
  save: ({ theta, ...s }) => ({ ...s, theta: Array.from(theta) }),
  load: ({ theta, ...s }) => ({ ...s, theta: Float64Array.from(theta) }),
};
