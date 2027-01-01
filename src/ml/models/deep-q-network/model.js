// Deep Q network: a net says for every action how much reward is still to come, the agent takes the best one and now and then any other.
// Five ways: with a memory to draw from, a slow copy that gives the targets, and the double choice; and the same with one or two of these parts taken away.
import { asFunction, makeNet } from '../../core/nn/index.js';
import { makeOptimiser } from '../../core/optim.js';
import { say } from '../../core/fit.js';
import { makeRng } from '../../core/rng.js';
import { agentScores, arenaOf, crowd, judgeAgent, perform, playOf, seeAll, shownMoves, spreadOf, stageOf, topOf, twoLayers } from '../_worlds/acting.js';
import { GRIDS } from '../_worlds/worlds.js';
import { PHYSICS } from '../_worlds/physics.js';

const TICKS = 80, LEAST = 0.05, TESTS = 5;                             // steps of the curves; the share of chance that always stays; test episodes at each step
const worlds = [...PHYSICS, ...['cliff', 'maze', 'ice'].map((id) => GRIDS.find((g) => g.id === id))];
const PARTS = { double: { memory: true, copy: true, double: true }, dqn: { memory: true, copy: true }, 'no-copy': { memory: true }, 'no-memory': { copy: true }, neither: {} };

export function build(arena, hidden, rng) {
  const net = makeNet({ rng }), q = twoLayers(net, arena, hidden, arena.k, 'relu', 'q'), last = q.last.W.data;
  for (let i = 0; i < last.length; i++) last[i] *= 0.01;               // at the start the net promises about nothing
  return { net, q, hidden, k: arena.k };
}
/** Q for every action in n states, n × k numbers. They live until the net is used again. */
const askNet = (b, X, n) => { b.net.start({ train: false }); return b.q(X, n).data; };
export const lossOf = (b, X, n, A, goal) => b.net.huber(b.net.pick(b.q(X, n), A), goal);
/** y = r + γ · the value of the next state, and only r when the episode is over. ask: the net that gives this value, chooser: the net that chooses the action (double). */
export function targetsOf({ R, next, end, n, k }, gamma, ask, chooser) {
  const best = chooser ? Float64Array.from(chooser(next, n)) : null, q = ask(next, n), y = new Float64Array(n);
  for (let i = 0; i < n; i++) y[i] = R[i] + (end[i] ? 0 : gamma * q[i * k + topOf(best ?? q, i * k, k)]);
  return y;
}

function makeAgent(arena, { params, way, rng }) {
  const { moves: of, rate, discount: gamma, batch, every, follow, memory, explore, hidden } = params, { d, k, inputs, most } = arena, parts = PARTS[way];
  const b = build(arena, hidden, rng.fork('net')), copy = parts.copy ? build(arena, hidden, rng.fork('net')) : null, go = makeOptimiser('adam', { rate }, b.net.size), unit = arena.scale(gamma);
  const M = Math.min(memory, of), S = new Float64Array(M * d), N = new Float64Array(M * d), A = new Int32Array(M), R = new Float64Array(M), end = new Uint8Array(M), test = rng.fork('test');
  const warm = Math.min(M, Math.max(batch, Math.min(500, Math.ceil(of / 20)))), me = { b, copy, unit, moves: 0, steps: 0, chance: 1, mean: 0, promise: 0, real: 0, best: -Infinity, kept: Float64Array.from(b.net.theta), miss: 0 };
  let s = arena.start(rng), t = 0;
  const x = new Float64Array(inputs), X = new Float64Array(batch * inputs), next = new Float64Array(batch * inputs), rows = new Int32Array(batch), a = new Int32Array(batch), r = new Float64Array(batch), over = new Uint8Array(batch);
  const learn = (hear) => {
    const have = Math.min(me.moves, M);
    for (let i = 0; i < batch; i++) {
      // from the memory, or the newest moves one after the other
      const q = rows[i] = parts.memory ? rng.int(have) : (me.moves - batch + i) % M;
      arena.see(S, q, X, i * inputs); arena.see(N, q, next, i * inputs); a[i] = A[q]; r[i] = R[q]; over[i] = end[q];
    }
    const y = targetsOf({ R: r, next, end: over, n: batch, k }, gamma, (Z, n) => askNet(copy ?? b, Z, n), parts.double ? (Z, n) => askNet(b, Z, n) : null), before = hear ? Float64Array.from(askNet(b, X, batch)) : null;
    b.net.start();
    const loss = lossOf(b, X, batch, a, y);
    b.net.backward(loss); b.net.clip(10); go(b.net.theta, b.net.grad, Math.max(0.01 * rate, rate * (1 - me.moves / of)));
    me.miss = Math.sqrt(2 * loss.item()) / unit; me.steps++;
    if (copy) { const to = copy.net.theta, from = b.net.theta; for (let i = 0; i < to.length; i++) to[i] += follow * (from[i] - to[i]); }
    hear?.({ have, n: batch, S: Float64Array.from({ length: batch * d }, (_, i) => S[rows[Math.floor(i / d)] * d + (i % d)]), ages: Array.from(rows, (q) => (me.moves - 1 - q) % M), a, r, over, y, before, after: Float64Array.from(askNet(b, X, batch)), next });
  };
  me.run = (until, hear = null) => {
    while (me.moves < until) {
      me.chance = Math.max(LEAST, 1 - ((1 - LEAST) * me.moves) / Math.max(1, explore * of));
      let act;
      if (rng.next() < me.chance) act = rng.int(k); else { arena.see(s, 0, x, 0); act = topOf(askNet(b, x, 1), 0, k); }
      const o = arena.step(s, act, rng, { gamma }), q = me.moves % M;
      for (let j = 0; j < d; j++) { S[q * d + j] = s[j]; N[q * d + j] = o.next[j]; }
      A[q] = act; R[q] = o.learn * unit; end[q] = o.end ? 1 : 0;         // an episode that is only cut goes on: its last move is no end
      me.moves++; t++; s = o.next;
      if (o.end || t >= most) { s = arena.start(rng); t = 0; }
      if (me.moves >= warm && me.moves % every === 0) learn(me.steps === 0 ? hear : null);
    }
  };
  me.act = (Z, n) => greedy(b, arena, Z, n);
  /** Test episodes without chance, and what the net promises at their start. The numbers of the best test are kept. */
  me.check = () => {
    const list = perform(arena, me.act, test, TESTS, { gamma }), first = new Float64Array(TESTS * d);
    me.mean = me.promise = me.real = 0;
    list.forEach((e, i) => { first.set(e.S.slice(0, d), i * d); me.mean += e.pay / TESTS; me.real += e.R.reduceRight((g, v) => v + gamma * g, 0) / TESTS; });
    const q = askNet(b, seeAll(arena, first, TESTS), TESTS);
    for (let i = 0; i < TESTS; i++) me.promise += q[i * k + topOf(q, i * k, k)] / unit / TESTS;
    if (me.mean >= me.best) { me.best = me.mean; me.then = { promise: me.promise, real: me.real }; me.kept.set(b.net.theta); }
  };
  return me;
}

const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`, share = (v) => `${Math.round(100 * v)} %`;
const shows = [1, 4, 8, 16, 30, 50, TICKS];                            // before these steps of the curves the agent is watched in an episode

function* train({ data, params, way, rng, look }) {
  const arena = arenaOf(data, worlds), { moves: of, discount: gamma } = params, agents = Array.from({ length: params.agents }, (_, i) => makeAgent(arena, { params, way, rng: rng.fork(`agent ${i + 1}`) })), me = agents[0], { b } = me;
  const curve = crowd(agents.length, { title: `Reward of ${TESTS} test episodes without chance${agents.length > 1 ? `. The band goes from the worst to the best agent` : ''}`, name: 'reward of an episode' });
  const limit = arena.big / (1 - gamma), trust = { x: [], promise: [], real: [] }, note = () => { curve.add(me.moves, agents.map((a) => a.mean)); trust.x.push(me.moves); trust.promise.push(me.promise); trust.real.push(me.real); };
  for (const a of agents) a.check();
  note();
  const state = () => { b.net.theta.set(me.kept); return { world: arena.world, way, gamma, b, curve: { moves: curve.x, reward: curve.each, promise: trust.promise, real: trust.real } }; };
  const values = () => ({ reward: me.mean, chance: me.chance, promise: me.promise, real: me.real, miss: me.miss });
  const P = look ? painter(arena, me, { params, way, rng: rng.fork('picture'), limit }) : null, start = { phase: 'start', step: 0, of, values: values() };
  if (look) Object.assign(start, { say: `The net guesses what each action will bring. A test episode pays ${say(me.mean)}, so its guesses are worth nothing yet.`, eq: 'greedy', views: P.first(curve, trust) });
  if (yield start) return state();
  let now = 0;
  const frame = (phase, more) => ({ phase, step: now, of, values: values(), ...more });
  for (let i = 1; i <= TICKS; i++) {
    const until = Math.round((of * i) / TICKS), notes = [];
    if (look && shows.includes(i)) for (const f of P.watch(24)) if (yield frame(...f)) return state();
    for (const a of agents) {
      a.run(until, look && a === me ? (o) => notes.push(...P.lesson(o)) : null);
      if (!look && a !== agents[agents.length - 1] && (yield { phase: 'learn', step: now, of, values: values() })) return state();
    }
    now = until;
    for (const f of notes) if (yield frame(...f)) return state();
    for (const a of agents) a.check();
    note();
    const all = agents.map((a) => a.mean);
    if (yield frame('learn', look ? {
      say: `After ${many(until, 'move')} a test episode pays ${say(me.mean)}. ${share(me.chance)} of the moves are chance now.${spreadOf(all)}`,
      eq: 'chance', put: { '\\varepsilon': say(me.chance, 2) }, views: { ...P.mind(), series: curve.view(), 'series:trust': P.trust(trust) },
    } : {})) return state();
  }
  const done = state();
  if (!look) { yield frame('done', {}); return done; }
  for (const f of P.watch(60, true)) if (yield frame(...f)) return done;
  const { reward, solved } = scoreOf(done, 50);
  yield frame('done', { say: `With the weights that did best in the tests a new episode pays ${say(reward, 4)} on average. ${share(solved)} of the episodes ${arena.lasting ? 'last to the end' : 'reach the goal'}.`, eq: 'greedy', views: P.mind(), values: { ...values(), ...me.then, reward } });        // the numbers of the weights that come back
  return done;
}

/** Sentences and views of the agent in the pictures. */
function painter(arena, me, { params, way, rng, limit }) {
  const { b, unit } = me, { k, d, actions } = arena, { discount: gamma } = params, parts = PARTS[way], x = (v) => say(v / unit), grid = arena.kind === 'grid';
  const look = (S, n) => {
    const q = askNet(b, seeAll(arena, S, n), n), lean = new Float64Array(n), field = new Float64Array(n), best = new Int32Array(n), worth = new Float64Array(n);
    for (let i = 0; i < n; i++) { best[i] = topOf(q, i * k, k); lean[i] = (2 * best[i]) / (k - 1) - 1; field[i] = (q[i * k + k - 1] - q[i * k]) / unit; worth[i] = q[i * k + best[i]] / unit; }
    return { lean, field, best, worth };
  };
  const stage = stageOf(arena, look, { leaning: `Value of “${actions[k - 1]}” minus value of “${actions[0]}”`, worthName: 'what the net expects' }), bars = (s, a = -1) => barsOf(b, arena, unit, s, a), cut = (v) => (Math.abs(v) <= 2 * limit ? v : Math.sign(v) * 2 * limit);
  const scene = (s, a, whole) => ({ ...stage.world(s, { a }, whole), ...stage.at(s) });
  const trust = ({ x: moves, promise, real }) => ({
    title: 'What the net promises, and what it gets (discounted)', x: moves.slice(), axes: { x: 'moves in the world', y: 'discounted reward' },
    lines: [{ label: 'promised', y: promise.map(cut), tone: 'main' }, { label: 'real', y: real.slice(), tone: 'good' }, ...(arena.lasting ? [{ label: 'the most there can be', y: moves.map(() => limit), tone: 'quiet', dash: true }] : [])],
  });
  return {
    trust, mind: () => stage.mind(),
    first(curve, t) { const s = arena.start(rng); return merge(stage.mind(true), scene(s, null, true), { bars: bars(s), series: curve.view(), 'series:trust': trust(t) }); },
    * watch(most, last = false) {
      const e = perform(arena, me.act, rng, 1, { gamma })[0], every = Math.max(1, Math.min(grid ? 999 : last ? 5 : 3, Math.ceil(e.moves / most)));
      for (const t of shownMoves(e, most, every)) {
        const s = Float64Array.from(e.S.slice(t * d, t * d + d)), a = e.A[t], view = bars(s, a);
        yield ['act', { say: `Move ${t + 1}: “${actions[a]}” is expected to bring ${say(view.items[a].value)}, and no other action more.`, eq: 'greedy', views: { ...scene(s, a, false), bars: view } }];
      }
      const won = e.R.reduceRight((g, v) => v + gamma * g, 0), first = bars(Float64Array.from(e.S.slice(0, d))).items[e.A[0]].value;
      yield ['act', { say: `This episode ${e.end ? (arena.lasting ? 'was lost' : e.won ? 'reached the goal' : 'ended') : 'was cut'} after ${many(e.moves, 'move')}. At its start the net promised ${say(first)}, it got ${say(won)} (discounted${arena.aided ? ', with the pay for energy' : ''}).`, eq: 'gap', views: merge(scene(e.last, null, false), stage.trail(e)) }];
    },
    /** The first step of learning in its parts. */
    lesson(o) {
      const off = Float64Array.from(o.y, (y, i) => y - o.before[i * k + o.a[i]]), i = topOf(off.map(Math.abs), 0, o.n), then = (o.y[i] - o.r[i]) / gamma, old = o.before[i * k + o.a[i]], now = o.after[i * k + o.a[i]], far = Math.max(...o.ages) + 1;
      let gone = 0, all = 0;
      if (me.copy) { const p = me.copy.net.theta, q = b.net.theta; for (let j = 0; j < p.length; j++) { gone += (p[j] - q[j]) ** 2; all += q[j] ** 2; } }
      return [
        ['draw', { say: parts.memory ? o.n === 1 ? `One move is drawn from the ${o.have.toLocaleString('en')} in the memory. It was made ${many(far, 'move')} ago.` : `${many(o.n, 'move')} are drawn from the ${o.have.toLocaleString('en')} in the memory. The oldest of them was made ${many(far, 'move')} ago.` : `There is no memory to draw from: ${o.n === 1 ? 'only the newest move is taken' : `the ${o.n} newest moves are taken, one after the other`}.`, eq: 'loss', put: { B: o.n }, views: stage.seen(o.S, o.n, off) }],
        ['target', { say: `${o.n === 1 ? 'The move paid' : 'One of them: reward'} ${x(o.r[i])}. ${o.over[i] ? 'The episode was over, nothing more came.' : `${parts.copy ? 'The copy' : 'The net itself'} expects ${x(then)} afterwards.`} So the target is ${x(o.y[i])}, but the net said ${x(old)}.`, eq: parts.double ? 'double' : 'target', put: { '\\gamma': gamma, r: x(o.r[i]), y: x(o.y[i]) } }],
        ['step', { say: `${many(b.net.size, 'weight')} move one step of Adam. For this move the net said ${x(old)}, now it says ${x(now)}.`, eq: 'loss', put: { B: o.n }, views: stage.mind() }],
        ...(me.copy ? [['copy', { say: `The copy goes ${say(100 * params.follow)} % of the way to the net. They differ by ${say(100 * Math.sqrt(gone / all), 2)} % of the length of the weights.`, eq: 'copy', put: { '\\tau': params.follow } }]] : []),
      ];
    },
  };
}
const merge = (...list) => { const out = {}; for (const v of list) for (const key in v) out[key] = { ...out[key], ...v[key] }; return out; };
function barsOf(b, arena, unit, s, a) { const q = askNet(b, seeAll(arena, s, 1), 1); return { title: 'Reward still to come after each action', items: arena.actions.map((label, i) => ({ label, value: q[i] / unit, tone: i === a ? 'main' : 'quiet' })) }; }

/* ── the trained agent ── */
function greedy(b, arena, S, n) { const q = askNet(b, seeAll(arena, S, n), n); return Int32Array.from({ length: n }, (_, i) => topOf(q, i * b.k, b.k)); }
const arenaFor = (state) => arenaOf({ world: state.world }, worlds);
function scoreOf(state, count = 100) { const arena = arenaFor(state); return judgeAgent(arena, (S, n) => greedy(state.b, arena, S, n), makeRng('test'), count); }

/** For the cost: the longest episodes, the most inputs and the most cells of all worlds, because the cost is asked before a world is chosen. */
const widest = worlds.map((w) => arenaOf({ world: w }, worlds)).reduce((a, b) => ({ inputs: Math.max(a.inputs, b.inputs), cells: Math.max(a.cells ?? 0, b.cells ?? 0), k: Math.max(a.k, b.k), d: Math.max(a.d, b.d), most: Math.max(a.most, b.most) }));

export default {
  slug: 'deep-q-network',
  task: 'control',
  needs: null,
  worlds,
  params: [
    { id: 'moves', label: 'Moves in the world', sign: 'N', kind: 'whole', min: 2000, max: 500000, step: 1000, def: 60000, log: true, say: 'How much each agent may try.' },
    { id: 'agents', label: 'Agents side by side', kind: 'whole', min: 1, max: 10, step: 1, def: 3, say: 'The same training with other chances. One run alone proves nothing here.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.00001, max: 0.05, step: 0.00001, def: 0.002, log: true, say: 'The length of a step of Adam. It falls in a straight line to a hundredth of this.' },
    { id: 'discount', label: 'Discount', sign: '\\gamma', kind: 'number', min: 0.8, max: 0.999, step: 0.001, def: 0.99, say: 'What a reward one move later is worth.' },
    { id: 'batch', label: 'Moves for a step', sign: 'B', kind: 'whole', min: 1, max: 256, step: 1, def: 64, say: 'How many moves are learned from at once.' },
    { id: 'every', label: 'Moves between two steps', kind: 'whole', min: 1, max: 64, step: 1, def: 4, say: 'After so many new moves the net learns once.' },
    { id: 'follow', label: 'How fast the copy follows', sign: '\\tau', kind: 'number', min: 0.0005, max: 1, step: 0.0005, def: 0.02, log: true, ways: ['double', 'dqn', 'no-memory'], say: 'This share of the way the copy goes to the net after each step.' },
    { id: 'memory', label: 'Size of the memory', kind: 'whole', min: 256, max: 100000, step: 1, def: 20000, log: true, ways: ['double', 'dqn', 'no-copy'], say: 'So many of the last moves are kept.' },
    { id: 'explore', label: 'Time to explore', kind: 'number', min: 0, max: 1, step: 0.05, def: 0.2, say: 'In this share of the run the chance of any action falls from 1 to 0.05.' },
    { id: 'hidden', label: 'Units', kind: 'whole', min: 4, max: 256, step: 4, def: 64, say: 'Units in the hidden layer.' },
  ],
  ways: [
    { id: 'double', label: 'Double Q', say: 'Memory and copy, and the net chooses the action that the copy judges.' },
    { id: 'dqn', label: 'Memory and copy', say: 'The classic form: moves drawn from a memory, targets from a slow copy.' },
    { id: 'no-copy', label: 'Without the copy', say: 'The net makes its own targets and runs after itself.' },
    { id: 'no-memory', label: 'Without the memory', say: 'Only the newest moves, one after the other.' },
    { id: 'neither', label: 'Without both', say: 'The newest moves and its own targets.' },
  ],
  where: ['browser'],
  seconds: 20,
  cost({ params: { moves, agents, hidden, batch, every, memory }, way, look }) {
    // The factors are measured, in all six worlds: a move that is made, a step, a move in a step for each net it goes through, the tests of an agent.
    const { inputs, cells = 0, k, d } = widest, all = hidden * (inputs + k + 1 + cells) + k, M = Math.min(memory, moves), nets = way === 'double' ? 4 : 3;
    return { ops: agents * (1500 * moves + (moves / every) * (11000 + 420 * hidden + batch * nets * (75 + 6.2 * hidden)) + 7e7) + (look ? 2.8e8 : 0), bytes: 3.8e7 + agents * (M * 8 * (2 * d + 2) + 200 * all + batch * 8 * (40 + 20 * hidden)) + (look ? 1e7 : 0) };
  },
  grads({ params, rng }) {
    const arena = arenaOf(null, worlds), b = build(arena, 6, rng), n = 24, S = new Float64Array(n * arena.d), N = new Float64Array(n * arena.d), R = new Float64Array(n), A = new Int32Array(n), end = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const s = perform(arena, (_, m) => Int32Array.from({ length: m }, () => rng.int(arena.k)), rng, 1, { most: 1 + rng.int(9) })[0].last, o = arena.step(s, A[i] = rng.int(arena.k), rng);
      S.set(s, i * arena.d); N.set(o.next, i * arena.d); R[i] = o.learn * arena.scale(params.discount); end[i] = o.end ? 1 : 0;
    }
    const X = seeAll(arena, S, n), goal = targetsOf({ R, next: seeAll(arena, N, n), end, n, k: arena.k }, params.discount, (Z, m) => askNet(b, Z, m), null);
    return [asFunction('the loss of a batch', b.net, () => lossOf(b, X, n, A, goal))];
  },
  train,
  predict: (state, X, n) => Float64Array.from(greedy(state.b, arenaFor(state), X, n)),
  score: (state) => scoreOf(state),
  scoreNames: agentScores,
  play(state, { rng }) { const arena = arenaFor(state), { b, gamma } = state, unit = arena.scale(gamma); return playOf(arena, (S, n) => greedy(b, arena, S, n), (s) => { const v = barsOf(b, arena, unit, s, -1); v.items[topOf(v.items.map((i) => i.value), 0, b.k)].tone = 'main'; return v; }, rng, arena.kind === 'pole' ? 'Push the pole yourself' : arena.kind === 'car' ? 'Push the car yourself' : 'Watch it walk'); },
  save: ({ world, way, gamma, b, curve }) => ({ world, way, gamma, hidden: b.hidden, ...b.net.save(), curve }),
  load({ world, way, gamma, hidden, theta, stats, curve }) { const b = build(arenaOf({ world }, worlds), hidden, makeRng(1)); b.net.load({ theta, stats }); return { world, way, gamma, b, curve }; },
};
