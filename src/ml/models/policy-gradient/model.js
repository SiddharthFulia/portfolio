// Policy gradient: a net gives the chance of every action, the agent acts by these chances, and what paid off becomes more likely.
// Four ways: REINFORCE, the same with a learned baseline, actor and critic that learn before an episode is over, and the clipped steps of PPO.
import { asFunction, makeNet } from '../../core/nn/index.js';
import { makeOptimiser } from '../../core/optim.js';
import { say } from '../../core/fit.js';
import { makeRng } from '../../core/rng.js';
import { agentScores, arenaOf, crowd, draw, judgeAgent, perform, playOf, seeAll, shownMoves, spreadOf, stageOf, topOf, twoLayers } from '../_worlds/acting.js';
import { GRIDS } from '../_worlds/worlds.js';
import { PHYSICS } from '../_worlds/physics.js';

const SIDE = 16, TICKS = 80;                                         // worlds side by side for the ways that do not wait for the end of an episode; steps of the curves
const worlds = [...PHYSICS, ...['cliff', 'ice', 'maze'].map((id) => GRIDS.find((g) => g.id === id))];

/** Two nets in one list of numbers: the actor (states → one raw number for each action) and the critic (states → one value). */
export function build(arena, hidden, rng) {
  const net = makeNet({ rng }), actor = twoLayers(net, arena, hidden, arena.k, 'tanh', 'actor'), part = net.size, critic = twoLayers(net, arena, hidden, 1, 'tanh', 'critic'), last = actor.last.W.data;
  for (let i = 0; i < last.length; i++) last[i] *= 0.01;             // at the start every action is about equally likely
  return { net, actor, critic, part, hidden, k: arena.k };
}
const chances = (b, X, n) => { b.net.start({ train: false }); return b.net.softmax(b.actor(X, n)).data; };
const valuesOf = (b, X, n) => { b.net.start({ train: false }); return b.critic(X, n).data; };

/**
 * The loss of a batch of moves. weight: how much better than expected each move was, goal: what the critic should say, old: log chance at the time of the move (PPO).
 *   L = −mean log π(a|s) · weight + ½ mean (V(s) − goal)² − β · mean entropy       (PPO: −mean min(r·w, clip(r)·w) in place of the first part)
 */
export function lossOf(b, { X, n, A, weight, goal, old }, { way, entropy, clip }) {
  const { net } = b, z = b.actor(X, n);
  let loss;
  if (way === 'ppo') {
    const ratio = net.exp(net.sub(net.pick(net.logSoftmax(z), A), net.input(old, [n]))), w = net.input(weight, [n]);
    loss = net.scale(net.mean(net.min(net.mul(ratio, w), net.mul(net.clamp(ratio, 1 - clip, 1 + clip), w))), -1);
    b.ratio = ratio.data;
  } else loss = net.crossEntropy(z, A, { weights: weight });
  if (entropy > 0) { const lp = net.logSoftmax(z); loss = net.add(loss, net.scale(net.sum(net.mul(net.exp(lp), lp)), entropy / n)); }
  if (way !== 'reinforce') loss = net.add(loss, net.scale(net.mse(net.reshape(b.critic(X, n), [n]), goal), 0.5));
  return loss;
}

/** G_t = r_t + γ G_{t+1}, from the last move backwards. after: what is still to come after the last one. */
export function returnsOf(R, gamma, after = 0) { const G = new Float64Array(R.length); for (let t = R.length - 1, g = after; t >= 0; t--) { g = R[t] + gamma * g; G[t] = g; } return G; }

/** One agent. round() collects moves and learns from them, run(until) makes rounds until that many moves are made. */
function makeAgent(arena, { params, way, rng }) {
  const { rate, discount: gamma, episodes, stretch, trace: lambda, study, epochs, clip, hidden, entropy } = params, { d, k, inputs, most } = arena;
  const b = build(arena, hidden, rng.fork('net')), go = makeOptimiser('adam', { rate }, b.net.size), unit = arena.scale(gamma), whole = way === 'reinforce' || way === 'baseline';
  const teach = makeOptimiser('adam', { rate }, b.net.size), recent = [], side = whole ? null : Array.from({ length: SIDE }, () => ({ s: arena.start(rng), moves: 0, pay: 0 }));
  const me = { b, moves: 0, rounds: 0, done: 0, best: -Infinity, kept: Float64Array.from(b.net.theta), mean: 0, batch: null, clipped: 0, doubt: Math.log2(k), miss: 0 };
  const ended = (pay) => { recent.push(pay); if (recent.length > 20) recent.shift(); me.done++; };
  const act = (S, n) => { const p = chances(b, seeAll(arena, S, n), n); return Int32Array.from({ length: n }, (_, i) => draw(p, i * k, k, rng)); };

  /* whole episodes: every move is weighed by what came after it */
  const collectWhole = () => {
    const list = perform(arena, act, rng, episodes, { gamma }), n = list.reduce((s, e) => s + e.moves, 0);
    const S = new Float64Array(n * d), A = new Int32Array(n), weight = new Float64Array(n), goal = new Float64Array(n);
    let at = 0;
    for (const e of list) {
      S.set(e.S, at * d); A.set(e.A, at);
      // an episode that was cut goes on after its last move: with a critic its guess stands for the rest
      const rest = way === 'baseline' && !e.end ? valuesOf(b, seeAll(arena, e.last, 1), 1)[0] / unit : 0;
      goal.set(returnsOf(e.R, gamma, rest), at); at += e.moves; ended(e.pay);
    }
    const X = seeAll(arena, S, n);
    for (let i = 0; i < n; i++) weight[i] = goal[i] *= unit;
    if (way === 'baseline') { const v = valuesOf(b, X, n); for (let i = 0; i < n; i++) weight[i] -= v[i]; }
    me.moves += n;
    return { S, X, n, A, weight, goal, old: null, list };
  };
  /* stretches: SIDE worlds make `stretch` moves each, the critic guesses what comes after them */
  const collectStretch = () => {
    const H = stretch, n = SIDE * H, S = new Float64Array(n * d), A = new Int32Array(n), R = new Float64Array(n), old = new Float64Array(n), V = new Float64Array(n), next = new Float64Array(n), end = new Uint8Array(n);
    for (let t = 0; t < H; t++) {
      const now = new Float64Array(SIDE * d), then = new Float64Array(SIDE * d);
      side.forEach((e, i) => now.set(e.s, i * d));
      const X = seeAll(arena, now, SIDE), p = Float64Array.from(chances(b, X, SIDE)), v = Float64Array.from(valuesOf(b, X, SIDE));
      side.forEach((e, i) => {
        const q = i * H + t, a = draw(p, i * k, k, rng), o = arena.step(e.s, a, rng, { gamma });
        for (let j = 0; j < d; j++) S[q * d + j] = e.s[j];
        A[q] = a; old[q] = Math.log(Math.max(1e-300, p[i * k + a])); V[q] = v[i]; R[q] = o.learn * unit; then.set(o.next, i * d);
        e.s = o.next; e.moves++; e.pay += o.pay; end[q] = o.end ? 2 : e.moves >= most ? 1 : 0;              // 1: cut, the world goes on. 2: over
        if (end[q]) { ended(e.pay); e.s = arena.start(rng); e.moves = e.pay = 0; }
      });
      const w = valuesOf(b, seeAll(arena, then, SIDE), SIDE);
      for (let i = 0; i < SIDE; i++) next[i * H + t] = end[i * H + t] === 2 ? 0 : w[i];
    }
    const weight = new Float64Array(n), goal = new Float64Array(n);
    for (let i = 0; i < SIDE; i++) for (let t = H - 1, sum = 0; t >= 0; t--) {
      const q = i * H + t;
      sum = R[q] + gamma * next[q] - V[q] + (end[q] ? 0 : gamma * lambda * sum);                            // δ_t + γλ δ_{t+1} + …, cut where an episode ends
      weight[q] = sum; goal[q] = sum + V[q];
    }
    me.moves += n;
    return { S, X: seeAll(arena, S, n), n, A, weight, goal, old, end, R, V, next };
  };

  const learn = (batch, hear) => {
    const { net } = b, { n, X } = batch, step = (part) => { net.start(); const loss = lossOf(b, part, { way, entropy, clip }); net.backward(loss); const size = net.clip(1); go(net.theta, net.grad, Math.max(rate * 0.01, rate * (1 - me.moves / params.moves))); return { loss: loss.item(), size }; };
    if (way !== 'ppo') { 
      step(batch);
      // the critic must know more than the policy does, or its guesses lead the policy astray: it learns the same goals several times
      for (let e = 1; way === 'actor' && e < study; e++) { net.start(); net.backward(net.scale(net.mse(net.reshape(b.critic(X, n), [n]), batch.goal), 0.5)); net.clip(1); teach(net.theta, net.grad); }
      return;
    }
    // PPO: the same moves several times, in four parts each time. The clip keeps the new chances near the old ones. Weights get mean 0 and deviation 1.
    let m = 0, v = 0;
    for (const w of batch.weight) m += w / n;
    for (const w of batch.weight) v += (w - m) ** 2 / n;
    const sd = Math.sqrt(v) + 1e-8, even = batch.weight.map((w) => (w - m) / sd), size = Math.max(1, Math.ceil(n / 4));
    for (let e = 1; e <= epochs; e++) {
      const order = rng.order(n);
      let out = 0;
      for (let from = 0; from < n; from += size) {
        const rows = order.subarray(from, Math.min(n, from + size)), c = rows.length, pick = (list) => Float64Array.from(rows, (r) => list[r]), part = new Float64Array(c * inputs);
        for (let i = 0; i < c; i++) part.set(X.subarray(rows[i] * inputs, (rows[i] + 1) * inputs), i * inputs);
        step({ X: part, n: c, A: Int32Array.from(rows, (r) => batch.A[r]), weight: pick(even), goal: pick(batch.goal), old: pick(batch.old) });
        for (let i = 0; i < c; i++) if (Math.abs(b.ratio[i] - 1) > clip) out++;
      }
      me.clipped = out / n;
      hear?.({ epoch: e, clipped: me.clipped });
    }
  };
  me.round = (hear = null) => {
    const before = me.done, batch = whole ? collectWhole() : collectStretch();
    if (recent.length) me.mean = recent.reduce((s, v) => s + v, 0) / recent.length;
    // the numbers that made the best 20 episodes in a row are kept: a later step can undo what was learned
    if (me.done > before && me.done >= 10 && me.mean >= me.best) { me.best = me.mean; me.kept.set(b.net.theta); }
    hear?.({ batch });
    learn(batch, hear);
    me.rounds++; me.batch = batch;
  };
  me.run = (until) => { while (me.moves < until) me.round(); };
  me.act = act;
  me.measure = (again = false) => {                                   // doubt of the policy on the last states, and how far the critic is off
    if (me.measured === me.rounds && !again) return;                  // no round since the last time: the same numbers
    me.measured = me.rounds;
    const { X, n, goal } = me.batch, p = chances(b, X, n);
    let h = 0;
    for (let i = 0; i < n * k; i++) if (p[i] > 0) h -= p[i] * Math.log2(p[i]);
    me.doubt = h / n;
    if (way !== 'reinforce') { const v = valuesOf(b, X, n); let s = 0; for (let i = 0; i < n; i++) s += (v[i] - goal[i]) ** 2; me.miss = Math.sqrt(s / n) / unit; }
  };
  me.unit = unit;
  return me;
}

/**
 * How noisy the gradient of one episode is. Three estimates with the same mean, the exact gradient of the discounted reward:
 *   whole return   Σ_t ∇log π · G_0        from here on   Σ_t ∇log π · γ^t G_t        minus the value   Σ_t ∇log π · γ^t (G_t − V(s_t))
 * Gives the sum of the variances of all numbers of the actor for each of them. values(X, n): the baseline.
 */
export function noiseOf(arena, b, list, { gamma, unit, values }) {
  const { net, part, k } = b, m = list.length, sums = [0, 1, 2].map(() => ({ mean: new Float64Array(part), square: 0 }));
  for (const e of list) {
    const n = e.moves, X = seeAll(arena, e.S, n), G = returnsOf(e.R, gamma), V = values ? Float64Array.from(values(X, n)) : null, A = Int32Array.from(e.A);
    for (let c = 0; c < (V ? 3 : 2); c++) {
      const w = Float64Array.from(G, (g, t) => n * (c === 0 ? G[0] * unit : gamma ** t * (g * unit - (c === 2 ? V[t] : 0))));
      net.start();
      net.backward(net.crossEntropy(b.actor(X, n), A, { weights: w }));
      for (let i = 0; i < part; i++) { const g = net.grad[i]; sums[c].mean[i] += g / m; sums[c].square += (g * g) / m; }
    }
  }
  return sums.map((s) => { let q = 0; for (const v of s.mean) q += v * v; return Math.max(0, (s.square - q) * (m / (m - 1))); });
}

const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : more}`, share = (v) => `${Math.round(100 * v)} %`;
const shows = [0, 2, 6, 14, 28, 50, TICKS];                          // at these steps of the curves the policy is watched in an episode
const LAW = { reinforce: 'gradient', baseline: 'baseline', actor: 'trace', ppo: 'clip' };

function* train({ data, params, way, rng, look }) {
  const arena = arenaOf(data, worlds), { k, d } = arena, { moves: of, discount: gamma } = params;
  const agents = Array.from({ length: params.agents }, (_, i) => makeAgent(arena, { params, way, rng: rng.fork(`agent ${i + 1}`) })), me = agents[0], { b } = me;
  const curve = crowd(agents.length, { title: `Reward of an episode, mean of the last 20${agents.length > 1 ? `. The band goes from the worst to the best agent` : ''}`, name: 'reward of an episode' });
  for (const a of agents) a.mean = perform(arena, a.act, rng.fork('first look'), 10).reduce((s, e) => s + e.pay / 10, 0);      // what the untrained policy gets
  curve.add(0, agents.map((a) => a.mean));
  const state = () => { if (me.best > -Infinity) b.net.theta.set(me.kept); return { world: arena.world, way, gamma, b, curve: { moves: curve.x, reward: curve.each } }; };
  const values = () => ({ reward: me.mean, doubt: me.doubt, ...(way === 'reinforce' ? {} : { miss: me.miss }), ...(way === 'ppo' ? { clipped: me.clipped } : {}) });
  const P = look ? painter(arena, me, { params, way, rng: rng.fork('picture') }) : null, start = { phase: 'start', step: 0, of, values: values() };
  if (look) Object.assign(start, { say: `The net knows nothing: every action has a chance of about ${share(1 / k)}. So an episode pays ${say(me.mean)} on average.`, eq: 'policy', put: { '\\pi(a|s)': say(1 / k, 2) }, views: P.first(curve) });
  if (yield start) return state();
  let now = 0;
  const frame = (phase, more) => ({ phase, step: now, of, values: values(), ...more });
  for (let i = 1; i <= TICKS; i++) {
    const until = Math.round((of * i) / TICKS);
    if (look && shows.includes(i - 1)) for (const f of P.watch(24)) if (yield frame(...f)) return state();
    if (look && i === 1) {
      const notes = [];
      me.round((o) => notes.push(o.batch ? ['judge', P.judge(o.batch)] : o.clipped !== undefined ? ['again', P.again(o)] : null));
      me.measure();
      for (const f of notes) if (f && (yield frame(...f))) return state();
      if (yield frame('learn', { say: P.step(me.batch), eq: 'step', put: { '\\eta': params.rate }, views: P.mind() })) return state();
    }
    for (const a of agents) {
      a.run(until);
      if (!look && a !== agents[agents.length - 1] && (yield { phase: 'learn', step: now, of, values: values() })) return state();
    }
    me.measure(); now = until; curve.add(until, agents.map((a) => a.mean));
    const all = agents.map((a) => a.mean);
    if (yield frame('learn', look ? {
      say: `After ${many(of > until || me.moves < until ? until : of, 'move')} an episode pays ${say(me.mean)}.${spreadOf(all)}`, eq: LAW[way],
      put: way === 'ppo' ? { '\\epsilon': params.clip } : way === 'actor' ? { '\\gamma': gamma, '\\lambda': params.trace } : way === 'reinforce' ? { m: params.episodes, '\\gamma': gamma } : {}, views: { ...P.mind(), ...P.batch(me.batch), series: curve.view() },
    } : {})) return state();
  }
  const end = state();
  me.measure(true);                                                    // the last numbers belong to the weights that come back
  if (!look) { yield frame('done', {}); return end; }
  for (const f of P.watch(60, true)) if (yield frame(...f)) return end;
  const { reward, solved } = scoreOf(end, 50);                         // what comes back are the kept weights, so the last numbers are theirs too
  yield frame('done', { values: { ...values(), reward }, say: `With the weights that did best, and always the most likely action, an episode pays ${say(reward, 4)} on average. ${share(solved)} of the episodes ${arena.lasting ? 'last to the end' : 'reach the goal'}.`, eq: 'objective', put: { 'J': say(reward, 4) }, views: P.mind() });
  return end;
}

/** Sentences and views of the agent in the pictures. */
function painter(arena, me, { params, way, rng }) {
  const { b, unit } = me, { k, d, actions } = arena, { discount: gamma } = params, critic = way !== 'reinforce';
  const look = (S, n) => {
    const X = seeAll(arena, S, n), p = chances(b, X, n), lean = new Float64Array(n), best = new Int32Array(n);
    for (let i = 0; i < n; i++) { lean[i] = p[i * k + k - 1] - p[i * k]; best[i] = topOf(p, i * k, k); }
    return { lean, best, worth: critic && arena.kind === 'grid' ? Float64Array.from(valuesOf(b, X, n), (v) => v / unit) : null };
  };
  const stage = stageOf(arena, look, { leaning: `Chance to ${actions[k - 1]} minus chance to ${actions[0]}`, worthName: critic ? 'what the critic expects' : null });
  const act = (S, n) => { const p = chances(b, seeAll(arena, S, n), n); return Int32Array.from({ length: n }, (_, i) => draw(p, i * k, k, rng)); }, sure = (S, n) => greedy(b, arena, S, n);
  const bars = (s, a = -1) => { const p = chances(b, seeAll(arena, s, 1), 1); return { title: 'Chance of each action now', items: actions.map((label, i) => ({ label, value: p[i], tone: i === a ? 'main' : 'quiet' })), limit: 1 }; };
  const noise = (list) => {
    const [whole, onward, minus] = noiseOf(arena, b, list, { gamma, unit, values: critic ? (X, n) => valuesOf(b, X, n) : null }), top = whole || 1;
    return { all: [whole, onward, minus], view: { title: 'Variance of the gradient of one episode, whole return = 1', items: [['whole return', whole], ['from here on', onward], ...(critic ? [['minus the value', minus]] : [])].map(([label, v], i) => ({ label, value: v / top, tone: ['quiet', 'b', 'good'][i] })) } };
  };
  const scene = (s, a, whole) => ({ ...stage.world(s, { a }, whole), ...stage.at(s) });
  return {
    first(curve) { const list = perform(arena, act, rng, 16, { gamma }), s = Float64Array.from(list[0].S.slice(0, d)); return merge(stage.mind(true), scene(s, null, true), { bars: bars(s), 'bars:noise': noise(list).view, series: curve.view() }); },
    mind: () => stage.mind(), batch: (o) => stage.seen(o.S, o.n, o.weight),
    * watch(most, last = false) {
      const list = perform(arena, last ? sure : act, rng, 16, { gamma }), e = list[0], every = last && arena.kind !== 'grid' ? Math.max(1, Math.min(5, Math.ceil(e.moves / most))) : arena.kind === 'grid' ? Math.max(1, Math.ceil(e.moves / most)) : Math.max(1, Math.min(3, Math.ceil(e.moves / most)));
      for (const t of shownMoves(e, most, every)) {
        const s = Float64Array.from(e.S.slice(t * d, t * d + d)), a = e.A[t], view = bars(s, a), p = view.items[a].value;
        yield ['act', { say: last ? `Move ${t + 1}: the most likely action is “${actions[a]}” with ${share(p)}.` : `Move ${t + 1}: “${actions[a]}” had a chance of ${share(p)} and was drawn.`, eq: 'policy', put: { '\\pi(a|s)': say(p, 2) }, views: { ...scene(s, a, false), bars: view } }];
      }
      yield ['act', { say: `This episode ${e.end ? (arena.lasting ? 'was lost' : e.won ? 'reached the goal' : 'ended') : 'was cut'} after ${many(e.moves, 'move')} and paid ${say(e.pay, 4)}. ${arena.aided ? 'With the pay for energy its' : 'Its'} discounted return is ${say(returnsOf(e.R, gamma)[0])}.`, eq: 'return', put: { 'G_0': say(returnsOf(e.R, gamma)[0]), '\\gamma': gamma }, views: merge(scene(e.last, null, false), stage.trail(e)) }];
      if (last) return;
      const { all: [whole, onward, minus], view } = noise(list);
      yield ['noise', { say: whole > 0 ? `Over 16 episodes the gradient has ${share(onward / whole)} of the variance when only later rewards count${critic ? `, and ${share(minus / whole)} with the value of the critic subtracted` : ''}.` : 'All 16 episodes give the same gradient, there is no noise to measure.', eq: 'variance', views: { 'bars:noise': view } }];
    },
    judge(o) {
      const i = o.list ? 0 : topOf(o.weight, 0, o.n), n = o.list ? o.list[0].moves : 0, x = (v) => say(v / unit);
      const text = way === 'reinforce' ? `${many(o.list.length, 'episode')}, ${many(o.n, 'move')}. The first move was followed by ${x(o.goal[0])} in all, the last one of its episode by ${x(o.goal[n - 1])}.`
        : way === 'baseline' ? `The first move was followed by ${x(o.goal[0])} in all. The critic expected ${x(o.goal[0] - o.weight[0])}, so its weight is ${x(o.weight[0])}.`
          : `Of ${many(o.n, 'move')} this one did best: reward ${x(o.R[i])}, critic ${x(o.V[i])} before and ${x(o.next[i])} after. With what followed its weight is ${x(o.weight[i])}.`;
      return { say: text, eq: way === 'reinforce' ? 'return' : way === 'baseline' ? 'baseline' : 'trace', put: way === 'reinforce' ? { 'G_0': x(o.goal[0]) } : way === 'baseline' ? { 'G_t': x(o.goal[0]), 'V(s_t)': x(o.goal[0] - o.weight[0]) } : { '\\gamma': gamma, '\\lambda': params.trace, r_t: x(o.R[i]) }, views: stage.seen(o.S, o.n, o.weight) };
    },
    step(o) {
      const size = Math.max(1, Math.ceil(o.n / 4)), times = way === 'ppo' ? params.epochs * Math.ceil(o.n / size) : 1, still = (o.list ? o.list.map((e) => e.R) : [o.R]).every((R) => R.every((r) => r === 0));
      return `${times > 1 ? `Adam moves the ${many(b.part, 'weight')} of the policy ${times} times, once for each part of the moves.` : `All ${many(b.part, 'weight')} of the policy move one step of Adam.`} ${still ? 'No move has paid anything yet, so there is nothing to praise.' : 'Actions that paid more than others are now a little more likely.'}`;
    },
    again: ({ epoch, clipped }) => ({ say: `Pass ${epoch} of ${params.epochs} through the same ${many(SIDE * params.stretch, 'move')}: ${share(clipped)} of the ratios have left the range of the clip.`, eq: 'clip', put: { '\\epsilon': params.clip } }),
  };
}
const merge = (...list) => { const out = {}; for (const v of list) for (const key in v) out[key] = { ...out[key], ...v[key] }; return out; };

/* ── the trained agent ── */
function greedy(b, arena, S, n) { const p = chances(b, seeAll(arena, S, n), n); return Int32Array.from({ length: n }, (_, i) => topOf(p, i * b.k, b.k)); }
const arenaFor = (state) => arenaOf({ world: state.world }, worlds);
/** What the most likely actions are worth. */
function scoreOf(state, count = 100) { const arena = arenaFor(state); return judgeAgent(arena, (S, n) => greedy(state.b, arena, S, n), makeRng('test'), count); }

/** For the cost: the longest episodes, the most inputs and the most cells of all worlds, because the cost is asked before a world is chosen. */
const widest = worlds.map((w) => arenaOf({ world: w }, worlds)).reduce((a, b) => ({ inputs: Math.max(a.inputs, b.inputs), cells: Math.max(a.cells ?? 0, b.cells ?? 0), k: Math.max(a.k, b.k), d: Math.max(a.d, b.d), most: Math.max(a.most, b.most) }));

export default {
  slug: 'policy-gradient',
  task: 'control',
  needs: null,
  worlds,
  params: [
    { id: 'moves', label: 'Moves in the world', sign: 'N', kind: 'whole', min: 5000, max: 1000000, step: 5000, def: 100000, log: true, say: 'How much each agent may try. Every way gets the same number of moves.' },
    { id: 'agents', label: 'Agents side by side', kind: 'whole', min: 1, max: 10, step: 1, def: 3, say: 'The same training with other chances. One run alone proves nothing here.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.0001, max: 0.1, step: 0.0001, def: 0.01, log: true, say: 'The length of a step of Adam.' },
    { id: 'discount', label: 'Discount', sign: '\\gamma', kind: 'number', min: 0.8, max: 0.999, step: 0.001, def: 0.99, say: 'What a reward one move later is worth.' },
    { id: 'episodes', label: 'Episodes before a step', sign: 'm', kind: 'whole', min: 1, max: 64, step: 1, def: 8, ways: ['reinforce', 'baseline'], say: 'Whole episodes that are played before the policy changes.' },
    { id: 'stretch', label: 'Moves before a step', sign: 'H', kind: 'whole', min: 1, max: 256, step: 1, def: 32, ways: ['actor', 'ppo'], say: `So many moves in each of ${SIDE} worlds, then the critic guesses the rest.` },
    { id: 'trace', label: 'Trust in rewards', sign: '\\lambda', kind: 'number', min: 0, max: 1, step: 0.01, def: 0.95, ways: ['actor', 'ppo'], say: 'At 0 only the next reward counts and the critic says the rest, at 1 all rewards of the stretch.' },
    { id: 'study', label: 'Lessons of the critic', kind: 'whole', min: 1, max: 20, step: 1, def: 8, ways: ['actor'], say: 'How many steps the critic learns for one step of the policy.' },
    { id: 'epochs', label: 'Times each move is used', sign: 'E', kind: 'whole', min: 1, max: 20, step: 1, def: 4, ways: ['ppo'], say: 'How many times PPO learns from the same moves.' },
    { id: 'clip', label: 'Clip', sign: '\\epsilon', kind: 'number', min: 0.02, max: 1, step: 0.01, def: 0.2, ways: ['ppo'], say: 'How far a chance may move away from its old one before it stops paying.' },
    { id: 'entropy', label: 'Reward for doubt', sign: '\\beta', kind: 'number', min: 0, max: 0.1, step: 0.001, def: 0.01, say: 'Above 0 the policy is kept from being sure too early.' },
    { id: 'hidden', label: 'Units', kind: 'whole', min: 4, max: 128, step: 4, def: 32, say: 'Units in the hidden layer of each net.' },
  ],
  ways: [
    { id: 'reinforce', label: 'REINFORCE', say: 'Whole episodes, each move weighed by everything that came after it.' },
    { id: 'baseline', label: 'With a baseline', say: 'A second net says what was to be expected. Only the difference counts.' },
    { id: 'actor', label: 'Actor and critic', say: 'The critic also guesses the rest, so nobody has to wait for the end.' },
    { id: 'ppo', label: 'PPO, clipped steps', say: 'The same moves are used several times, and no step may go too far.' },
  ],
  where: ['browser'],
  seconds: 12,
  cost({ params: { moves, agents, hidden, epochs, study, stretch, episodes }, way, look }) {
    // How often each move goes through a net: forward when it is made, there and back when it is learned. The factors are measured, in all six worlds.
    const ask = { reinforce: 1, baseline: 2, actor: 3, ppo: 3 }[way], learn = { reinforce: 1, baseline: 2, actor: 1 + study, ppo: 2 * epochs }[way], whole = way === 'reinforce' || way === 'baseline';
    const { inputs, cells = 0, k, d, most } = widest, n = whole ? episodes * most : SIDE * stretch, all = hidden * (2 * inputs + k + 5 + 2 * cells) + k + 1, batch = whole ? 60 * episodes : way === 'ppo' ? n / 4 : n;
    return { ops: agents * Math.max(moves, whole ? n / 2 : 0) * (46 * ask * (hidden + 8) + learn * (16 * (hidden + 4) + 1250 / batch)) + 9e7 + (look ? 1.4e8 : 0), bytes: 5.2e7 + agents * (200 * all + n * 8 * (3 * d + 2 * inputs + 18 * hidden / (way === 'ppo' ? 4 : 1) + 40)) + (look ? 1.5e7 : 0) };
  },
  grads({ params, way, rng }) {
    const arena = arenaOf(null, worlds), b = build(arena, 6, rng), n = 24, S = new Float64Array(n * arena.d), { actor } = b;
    actor.last.W.data.forEach((v, i, W) => { W[i] = 50 * v; });                                 // not so near to an even chance
    for (let i = 0; i < n; i++) S.set(perform(arena, (s, m) => Int32Array.from({ length: m }, () => rng.int(arena.k)), rng, 1, { most: 1 + rng.int(9) })[0].last, i * arena.d);
    const X = seeAll(arena, S, n), A = Int32Array.from({ length: n }, () => rng.int(arena.k)), p = Float64Array.from(chances(b, X, n)), numbers = () => Float64Array.from({ length: n }, () => rng.normal());
    const batch = { X, n, A, weight: numbers(), goal: numbers(), old: Float64Array.from({ length: n }, (_, i) => Math.log(p[i * arena.k + A[i]]) + 0.3 * rng.normal()) };
    return [asFunction('the loss of a batch', b.net, () => lossOf(b, batch, { way, entropy: 0.05, clip: params.clip }))];
  },
  train,
  predict: (state, X, n) => Float64Array.from(greedy(state.b, arenaFor(state), X, n)),
  proba: (state, X, n) => Float64Array.from(chances(state.b, seeAll(arenaFor(state), X, n), n)),
  score: (state) => scoreOf(state),
  scoreNames: agentScores,
  play(state, { rng }) { const arena = arenaFor(state), { b } = state; return playOf(arena, (S, n) => greedy(b, arena, S, n), (s) => { const p = chances(b, seeAll(arena, s, 1), 1), a = topOf(p, 0, b.k); return { title: 'Chance of each action now', items: arena.actions.map((label, i) => ({ label, value: p[i], tone: i === a ? 'main' : 'quiet' })), limit: 1 }; }, rng, arena.kind === 'pole' ? 'Push the pole yourself' : arena.kind === 'car' ? 'Push the car yourself' : 'Watch it walk'); },
  save: ({ world, way, gamma, b, curve }) => ({ world, way, gamma, hidden: b.hidden, ...b.net.save(), curve }),
  load({ world, way, gamma, hidden, theta, stats, curve }) { const b = build(arenaOf({ world }, worlds), hidden, makeRng(1)); b.net.load({ theta, stats }); return { world, way, gamma, b, curve }; },
};
