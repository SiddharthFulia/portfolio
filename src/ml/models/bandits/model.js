// Bandits: several machines, each pays with a chance of its own, and nobody knows which one is best. Every pull is either a look at a
// machine that is not known well, or a use of the best one so far. Three ways to choose, and the regret of each over many runs.
import { say, sayPair, thin } from '../../core/fit.js';
import { ARMS, worldOf } from '../_worlds/worlds.js';

const NAMES = { epsilon: 'ε-greedy', ucb: 'Upper confidence bound', thompson: 'Thompson sampling' };
/** The share of random pulls at pull t: constant, or constant for 100 pulls and then falling like 1/t. */
const exploring = ({ explore, calm }, t) => (calm && t > 100 ? (explore * 100) / t : explore);

/** A draw from Beta(a, b) for a, b >= 1, from two gamma draws (Marsaglia and Tsang). */
function beta(rng, a, b) { const x = gamma(rng, a), y = gamma(rng, b); return x / (x + y); }
function gamma(rng, a) {
  const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = rng.normal(), v = (1 + c * x) ** 3;
    if (v > 0 && Math.log(1 - rng.next()) < 0.5 * x * x + d - d * v + d * Math.log(v)) return d * v;
  }
}

/** `runs` walkers side by side in one world, each with its own counts N and sums S. step(t) lets every one of them pull once. */
function crowd({ means, coin, spread }, { way, params, runs, rng }) {
  const k = means.length, N = new Float64Array(runs * k), S = new Float64Array(runs * k), regret = new Float64Array(runs), top = Math.max(...means), score = new Float64Array(k);
  const wide = params.width * (coin ? 1 : 2 * spread), before = 1 / 100;            // before: what the first belief about a bell counts, mean 0 and a spread ten times that of the payments
  let good = 0, last = 0;
  const draw = (a) => (coin ? (rng.next() < means[a] ? 1 : 0) : means[a] + spread * rng.normal());
  const rate = (r, t) => {                                                        // fills `score`: how much speaks for each machine right now
    const p = r * k;
    for (let a = 0; a < k; a++) {
      const n = N[p + a], s = S[p + a];
      if (way === 'thompson') score[a] = coin ? beta(rng, 1 + s, 1 + n - s) : s / (n + before) + (spread * rng.normal()) / Math.sqrt(n + before);
      else score[a] = n === 0 ? Infinity : way === 'ucb' ? s / n + wide * Math.sqrt(Math.log(t) / n) : s / n;
    }
  };
  const best = () => { let a = 0, ties = 1; for (let b = 1; b < k; b++) { if (score[b] > score[a]) { a = b; ties = 1; } else if (score[b] === score[a] && rng.int(++ties) === 0) a = b; } return a; };
  const choose = (r, t) => { last = way === 'epsilon' && rng.next() < exploring(params, t) ? 1 : 0; if (last) return rng.int(k); rate(r, t); return best(); };
  const take = (r, a, pay) => { N[r * k + a]++; S[r * k + a] += pay; regret[r] += top - means[a]; if (means[a] === top) good++; };
  return {
    N, S, k, score, choose, draw, take, regret, random: () => last === 1,
    step(t) { good = 0; for (let r = 0; r < runs; r++) { const a = choose(r, t); take(r, a, draw(a)); } return good / runs; },
    mean: () => regret.reduce((x, y) => x + y, 0) / runs,
    share: (q) => Float64Array.from(regret).sort()[Math.min(runs - 1, Math.floor(q * runs))],
  };
}
const ruleOf = (world) => ({ means: world.arms.map((a) => a.mean), coin: world.pay === 'coin', spread: world.spread });

function* train({ data, params, way, rng, look }) {
  const world = worldOf(data, ARMS), rule = ruleOf(world), { means, coin } = rule, k = means.length, top = Math.max(...means), { pulls, runs } = params;
  const mine = crowd(rule, { way, params, runs: 1, rng: rng.fork('watched') }), many = crowd(rule, { way, params, runs, rng: rng.fork('many') });
  const others = look ? Object.keys(NAMES).filter((w) => w !== way).map((w) => ({ way: w, crowd: crowd(rule, { way: w, params, runs, rng: rng.fork(`many/${w}`) }) })) : [];
  let t = 0, lately = 0, since = 0, lastT = 0, lastR = 0;
  const window = [];
  const state = () => ({ world, way, N: mine.N.slice(), S: mine.S.slice(), pulls: t, regret: many.mean(), own: mine.regret[0], low: many.share(0.1), high: many.share(0.9), best: share(), runs });
  const share = () => { let s = 0; for (let r = 0; r < runs; r++) for (let a = 0; a < k; a++) if (means[a] === top) s += many.N[r * k + a]; return t ? s / (runs * t) : 0; };
  let shown = { loss: 0, best: 0 };
  const values = () => (since ? (shown = { loss: many.mean() / t, best: lately / since }) : shown);
  const paint = look ? painter(world, { way, params, mine, many, others, means, top, coin }) : null;
  const crowds = () => { lately += many.step(t); since++; for (const o of others) o.crowd.step(t); };
  if (yield look
    ? { phase: 'start', step: 0, of: pulls, say: `${k} machines, and nothing is known about them. The best one is worth ${say(top)} a pull, but nobody tells.`, eq: 'regret', put: { '\\mu^*': top }, values: values(), views: paint.all(0) }
    : { phase: 'start', step: 0, of: pulls, values: values() }) return state();
  const keep = look ? thin(pulls, 110) : null, slowly = new Set([1, 2, k + 1, k + 2]), block = Math.max(1, Math.floor(2e6 / (runs * k * (way === 'thompson' ? 8 : 1))));
  while (t < pulls) {
    const before = values();
    t++;
    const a = mine.choose(0, t), random = mine.random(), scores = look && slowly.has(t) && !random ? mine.score.slice() : null;
    if (look && slowly.has(t)) { if (yield { phase: 'choose', step: t - 1, of: pulls, values: before, ...paint.choose(a, t, random, scores) }) { t--; break; } }
    const pay = mine.draw(a), old = mine.N[a] ? mine.S[a] / mine.N[a] : 0;
    mine.take(0, a, pay);
    if (look && slowly.has(t)) { if (yield { phase: 'pull', step: t - 1, of: pulls, values: before, ...paint.pull(a, pay) }) { crowds(); break; } }
    crowds();
    const over = t === pulls;
    if (look ? !(keep(t) || over || slowly.has(t)) : !(over || t % block === 0)) continue;
    const frame = { phase: over ? 'done' : look && slowly.has(t) ? 'learn' : 'many', step: t, of: pulls, values: values() };
    if (look) Object.assign(frame, over ? paint.done(t) : slowly.has(t) ? paint.learn(a, pay, old, t) : paint.many(t, lastT, lastR));
    lastT = t; lastR = many.mean(); lately = 0; since = 0;
    if (yield frame) break;
  }
  return state();
}

function painter(world, { way, params, mine, many, others, means, top, coin }) {
  const k = means.length, label = world.arms.map((a) => a.label), tone = (a) => 'abcdefgh'[a % 8], spread = world.spread, before = 1 / 100;
  const mean = (a) => (mine.N[a] ? mine.S[a] / mine.N[a] : 0);
  // the two best machines: their estimates as a point that runs towards the truth
  const order = means.map((_, a) => a).sort((a, b) => means[b] - means[a] || a - b), [one, two] = order, home = [means[one], means[two]], side = coin ? [0, 1] : [Math.min(...means, 0) - spread, top + 1.5 * spread];
  const inside = (v) => Math.min(side[1], Math.max(side[0], v)), path = [];
  const box = coin ? [0, 1] : [Math.min(...means) - 2 * spread, top + 2 * spread], places = k > 6 ? 97 : 161, xs = Float32Array.from({ length: places }, (_, i) => box[0] + (i / (places - 1)) * (box[1] - box[0]));
  const belief = (a) => {                                                        // what the payments say about machine a, as a curve of height 1
    const n = mine.N[a], s = mine.S[a];
    if (!coin) return Float32Array.from(xs, (x) => Math.exp((-(n + before) * (x - s / (n + before)) ** 2) / (2 * spread * spread)));
    const f = (x) => (s ? s * Math.log(x) : 0) + (n - s ? (n - s) * Math.log(1 - x) : 0), high = n ? f(s / n) : 0;
    return Float32Array.from(xs, (x) => Math.exp(f(x) - high));
  };
  const beliefs = () => ({ title: 'What is known', x: xs, axes: { x: 'worth of a pull', y: 'how likely' }, lines: label.map((l, a) => ({ label: l, y: belief(a), tone: tone(a), dash: a >= 8 })) });
  const wide = params.width * (coin ? 1 : 2 * spread);
  const estimates = (t, lit = -1) => ({
    title: way === 'ucb' ? 'Means and bonus' : way === 'thompson' ? 'Means and beliefs' : 'Means',
    items: label.map((l, a) => {
      const n = mine.N[a], m = mean(a), item = { label: `${l} (${n})`, value: m, tone: a === lit ? 'main' : tone(a) };
      if (way === 'ucb' && n) { item.low = m; item.high = m + wide * Math.sqrt(Math.log(Math.max(1, t)) / n); }
      if (way === 'thompson') { const c = coin ? (mine.S[a] + 1) / (n + 2) : mine.S[a] / (n + before), sd = coin ? Math.sqrt((c * (1 - c)) / (n + 3)) : spread / Math.sqrt(n + before); item.low = coin ? Math.max(0, c - 1.645 * sd) : Math.max(box[0], c - 1.645 * sd); item.high = coin ? Math.min(1, c + 1.645 * sd) : Math.min(box[1], c + 1.645 * sd); }
      return item;
    }),
  });
  const x = [], ys = [[], []], rest = others.map(() => []), low = [], high = [];
  const series = () => ({
    title: 'Regret', x: x.slice(), span: [0, params.pulls], axes: { x: 'pulls', y: `mean of ${params.runs} runs` }, band: { low: low.slice(), high: high.slice(), tone: 'main' },
    lines: [{ label: NAMES[way], y: ys[0].slice(), tone: 'main' }, ...others.map((o, i) => ({ label: NAMES[o.way], y: rest[i].slice(), tone: 'ab'[i], dash: true }))],
  });
  const flow = (whole) => ({ ...(whole ? { title: 'The two best', x: side, y: side, axes: { x: `estimate of ${label[one]}`, y: `estimate of ${label[two]}` }, arrows: field() } : {}), at: path.length ? path[path.length - 1] : [inside(mean(one)), inside(mean(two))], paths: [{ points: from ? [from, home] : [], tone: 'quiet', label: 'the averaged equation', dash: true }, { points: path.slice(), tone: 'main', label: 'this run' }] });
  const field = () => { const w = 17, h = 13, dx = new Float32Array(w * h), dy = new Float32Array(w * h); for (let r = 0, i = 0; r < h; r++) for (let c = 0; c < w; c++, i++) { dx[i] = home[0] - (side[0] + ((c + 0.5) / w) * (side[1] - side[0])); dy[i] = home[1] - (side[0] + ((r + 0.5) / h) * (side[1] - side[0])); } return { w, h, dx, dy }; };
  const note = (t) => {
    if (x[x.length - 1] === t) return;
    x.push(t); ys[0].push(many.mean()); others.forEach((o, i) => rest[i].push(o.crowd.mean())); low.push(many.share(0.1)); high.push(many.share(0.9));
  };
  let from = null;                                                                // the averaged equation begins where both machines have paid once
  const step = () => { if (!mine.N[one] || !mine.N[two]) return; path.push([inside(mean(one)), inside(mean(two))]); from ??= path[0]; };
  const all = (t, whole = false, lit = -1) => { note(t); return { bars: estimates(t, lit), series: series(), 'series:belief': beliefs(), flow: flow(whole) }; };
  const name = (a) => label[a], unit = (v) => say(v, 3);
  return {
    all: (t) => all(t, true),
    choose(a, t, random, scores) {
      const n = mine.N[a];
      const frame = { eq: way, views: { bars: estimates(t, a) } };
      if (random) return { ...frame, put: { '\\varepsilon': unit(exploring(params, t)) }, say: `Pull ${t} is one of the random ones: chance takes ${name(a)}.` };
      if (way === 'thompson') return { ...frame, put: { '\\theta_a': unit(scores[a]) }, say: `One value is drawn from the belief about each machine. ${name(a)} has the greatest, ${unit(scores[a])}.` };
      if (!n) return { ...frame, say: `${name(a)} has not been tried yet, so it comes first. ${mine.N.filter((v) => !v).length === 1 ? 'It is the last one.' : `${mine.N.filter((v) => !v).length} machines are untried.`}` };
      if (way === 'ucb') { const ties = scores.filter((v) => v === scores[a]).length; return { ...frame, put: { '\\hat\\mu_a': unit(mean(a)), N_a: n, t }, say: ties > 1 ? `${ties} machines share the greatest bound, ${unit(scores[a])}. Chance takes ${name(a)}.` : `${name(a)} has the greatest bound, ${unit(scores[a])}: its mean ${unit(mean(a))} and a bonus of ${unit(scores[a] - mean(a))}.` }; }
      const same = label.filter((_, b) => mean(b) === mean(a)).length;
      return { ...frame, put: { '\\hat\\mu_a': unit(mean(a)) }, say: same > 1 ? `${same} machines share the best mean, ${unit(mean(a))}. Chance takes ${name(a)}.` : `${name(a)} has the best mean so far, ${unit(mean(a))}, so it is pulled.` };
    },
    pull: (a, pay) => ({ eq: 'pay', put: { R: unit(pay) }, say: coin ? (pay ? `${name(a)} pays 1.` : `${name(a)} pays nothing.`) : `${name(a)} pays ${unit(pay)}.`, views: {} }),
    learn(a, pay, old, t) { step(); return { eq: 'mean', put: { R: unit(pay), N_a: mine.N[a], '\\hat\\mu_a': unit(mean(a)) }, say: mine.N[a] === 1 ? `The first payment of ${name(a)} is its mean: ${unit(mean(a))}.` : `After ${mine.N[a]} pulls the mean of ${name(a)} ${sayPair(old, mean(a))}.`, views: all(t, false, a) }; },
    many(t, from, was) {
      step();
      const greatest = Math.max(...mine.N), most = mine.N.indexOf(greatest), grown = many.mean() - was, left = mine.N.filter((v) => !v).length;
      if (left && way !== 'thompson') return { eq: 'regret', put: { T: t, 'R_T': unit(many.mean()) }, say: `Pull ${t}: ${left === 1 ? 'one machine has' : `${left} machines have`} not been tried yet. Over ${params.runs} runs the regret is ${unit(many.mean())} on average.`, views: all(t) };
      const who = greatest > 1 ? `Pull ${t}: ${name(most)} got ${greatest} of them.` : left ? `Pull ${t}: no machine was pulled twice yet.` : `Pull ${t}: every machine was pulled once.`;
      return { eq: 'regret', put: { T: t, 'R_T': unit(many.mean()) }, say: `${who} ${t - from > 1 ? `Over ${params.runs} runs one pull now costs ${unit(grown / (t - from))} on average.` : `Over ${params.runs} runs the regret is ${unit(many.mean())} on average.`}`, views: all(t) };
    },
    done(t) {
      step();
      const good = order.filter((a) => means[a] === top).reduce((s, a) => s + mine.N[a], 0), list = others.map((o) => `${NAMES[o.way]} ${unit(o.crowd.mean())}`).join(', ');
      return { eq: 'regret', put: { T: t, 'R_T': unit(many.mean()) }, say: `Here ${unit((100 * good) / t)} % of the pulls went to the best machine. Mean regret of all runs: ${unit(many.mean())}. The others: ${list}.`, views: all(t) };
    },
  };
}

export default {
  slug: 'bandits',
  task: 'control',
  needs: null,
  worlds: ARMS,
  params: [
    { id: 'pulls', label: 'Pulls', sign: 'T', kind: 'whole', min: 50, max: 10000, step: 50, def: 1000, log: true, say: 'How many times a machine is chosen in one run.' },
    { id: 'runs', label: 'Runs side by side', kind: 'whole', min: 20, max: 300, step: 10, def: 200, say: 'The regret of a single run is mostly luck. The mean over many runs shows the rule.' },
    { id: 'explore', label: 'Random pulls', sign: '\\varepsilon', kind: 'number', min: 0, max: 1, step: 0.01, def: 0.1, ways: ['epsilon'], say: 'The chance that a pull goes to any machine instead of the best one so far.' },
    { id: 'calm', label: 'Try less and less', kind: 'switch', def: false, ways: ['epsilon'], say: 'After 100 pulls the chance of a random pull falls like 1 over the number of pulls.' },
    { id: 'width', label: 'Width of the bound', sign: 'c', kind: 'number', min: 0, max: 3, step: 0.01, def: 1.41, ways: ['ucb'], say: 'How much not knowing counts. At 0 only the mean counts, at the root of 2 it is the rule as published.' },
  ],
  ways: [
    { id: 'epsilon', label: 'ε-greedy', say: 'Mostly the best machine so far, now and then any of them.' },
    { id: 'ucb', label: 'Upper confidence bound', say: 'The machine that could be the best: its mean plus a bonus for few pulls.' },
    { id: 'thompson', label: 'Thompson sampling', say: 'Draw a guess from the belief about each machine, and take the best guess.' },
  ],
  where: ['browser'],
  cost: ({ params: { pulls, runs }, way, look }) => {
    const each = (w) => pulls * (runs + 1) * ({ thompson: 1000, ucb: 130 }[w] ?? 75);
    return { ops: (look ? each('epsilon') + each('ucb') + each('thompson') + 4e7 : each(way)) + 1.2e7, bytes: 2e6 + runs * 12 * 8 * (look ? 9 : 4) + (look ? 8e6 : 0) };
  },
  grads: 'none: the mean of each machine is counted, and the choice is a comparison',
  train,
  /** Every row gets the machine that looks best after the watched run. */
  predict(state, X, n) { const a = bestArm(state); return new Float64Array(n).fill(a); },
  score: ({ regret, best }) => ({ regret, best }),
  save: ({ world, way, N, S, pulls, regret, own, low, high, best, runs }) => ({ world, way, pulls, runs, N: Array.from(N), S: Array.from(S), regret, own, low, high, best }),
  load: ({ N, S, ...rest }) => ({ ...rest, N: Float64Array.from(N), S: Float64Array.from(S) }),
};
const bestArm = ({ N, S }) => { let a = 0; const mean = (b) => (N[b] ? S[b] / N[b] : -Infinity); for (let b = 1; b < N.length; b++) if (mean(b) > mean(a)) a = b; return a; };
