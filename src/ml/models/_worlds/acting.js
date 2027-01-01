// What the two models with neural nets share (policy-gradient and deep-q-network): one form for the worlds of physics.js and worlds.js, episodes, and their pictures.
//
//   arenaOf(data, worlds)   { world, d, k, inputs, actions, columns, most, start, step(s, a, rng, more) → { next, pay, learn, end }, see(S, row, out, to), scale(γ) }
//     A state is a Float64Array of d numbers (a cell of a grid is [column, row]). `pay` is the true reward, `learn` the one that is learned from.
//   perform(arena, choose, rng)     one episode: { S, A, R, moves, end, pay }
//   judgeAgent(arena, choose, rng)  how good a behaviour is: { reward, solved }
//   stageOf(arena, …)               the pictures: the world, the chances or values over its states, its differential equation under the learned behaviour
//   crowd(labels)                   the curves of several agents with their spread
import { flowOf, say } from '../../core/fit.js';
import { MOVES, MOVE_NAMES, makeGrid, worldOf, worthOf } from './worlds.js';
import { makePhysics, problemOfPhysics } from './physics.js';

const DEG = 180 / Math.PI;

export function arenaOf(data, worlds) {
  const world = data?.world ?? worlds[0];
  if (world?.kind !== 'physics') return gridArena(worldOf(data, worlds));
  const wrong = problemOfPhysics(world);
  if (wrong) throw Object.assign(new Error(wrong), { code: 'input' });
  const P = makePhysics(world), { d, scale, middle } = P;
  // Paying for energy: γΦ(next) − Φ(now), where Φ is 2000 times the energy that is missing to stand on the goal, and 0 when the episode is over. The sum of these
  // payments over an episode depends only on its start, so they change no best behaviour (Ng, Harada, Russell 1999).
  const top = world.paid === 'energy' ? P.energy([world.set.goal, 0]) : 0, worth = world.paid === 'energy' ? (s) => 2000 * (P.energy(s) - top) : null;
  return {
    world, kind: world.rules, physics: P, aided: world.paid === 'energy', d, k: P.actions.length, inputs: d, actions: P.actions, columns: P.columns, most: world.most, start: P.start,
    step(s, a, rng, { gamma = 1, push = 0, free = false } = {}) {
      const o = P.step(s, a, { push, free });
      return { next: o.next, pay: o.pay, learn: worth ? o.pay + gamma * (o.end ? 0 : worth(o.next)) - worth(s) : o.pay, end: o.end, won: o.end && world.rules === 'car' };
    },
    see(S, row, out, to) { for (let j = 0; j < d; j++) out[to + j] = (S[row * d + j] - middle[j]) / scale[j]; },
    /** Rewards are multiplied by this before a net sees them: then a pole that stands for ever is worth 1. */
    scale: (gamma) => (gamma < 1 ? 1 - gamma : 1 / world.most),
    lasting: world.rules === 'pole', big: 1,                             // the aim is to last, not to arrive; the largest reward of a move
  };
}
function gridArena(world) {
  const g = makeGrid(world), { n, w, h } = g, { step, goal, cliff } = world.rewards, goalCell = world.kinds.indexOf('goal');
  const cellOf = (x, y) => Math.min(h - 1, Math.max(0, Math.round(y) || 0)) * w + Math.min(w - 1, Math.max(0, Math.round(x) || 0));
  return {
    world, kind: 'grid', grid: g, d: 2, k: 4, inputs: 1, cells: n, actions: MOVE_NAMES, columns: ['column', 'row'], most: world.most,
    start: () => Float64Array.from(g.xy(g.start)),
    step(s, a, rng) { const o = g.step(cellOf(s[0], s[1]), a, rng); return { next: Float64Array.from(g.xy(o.next)), pay: o.pay, learn: o.pay, end: o.end, won: o.end && o.land === goalCell, land: o.land }; },
    see(S, row, out, to) { out[to] = cellOf(S[row * 2], S[row * 2 + 1]); },                                  // the number of the cell
    scale: () => 1 / Math.max(Math.abs(goal), 10 * Math.abs(step), Math.abs(cliff) / 10, 1e-9),
    lasting: false, big: Math.max(Math.abs(step), Math.abs(goal), Math.abs(cliff)),
  };
}
/** All rows of S as inputs of a net. */
export function seeAll(arena, S, n) { const X = new Float64Array(n * arena.inputs); for (let i = 0; i < n; i++) arena.see(S, i, X, i * arena.inputs); return X; }

/**
 * Two layers: states → hidden units → `out` numbers. f(X, n) with the inputs of seeAll. On a grid each cell has one input of its own that is 1 when the walker stands
 * there and 0 otherwise, so the first layer is a table with one row of numbers for each cell.
 */
export function twoLayers(net, { inputs, cells }, hidden, out, act, name) {
  const first = cells ? net.embedding(cells, hidden, { name: `${name}.1` }) : net.dense(inputs, hidden, { start: act === 'relu' ? 'he' : 'xavier', name: `${name}.1` }), last = net.dense(hidden, out, { start: 'xavier', name: `${name}.2` });
  return Object.assign((X, n) => last(net.activate(act, cells ? first(X, [n]) : first(net.input(X, [n, inputs])))), { last });
}

/** An action drawn from the chances p[at … at + k). */
export function draw(p, at, k, rng) { let u = rng.next(); for (let a = 0; a < k - 1; a++) { u -= p[at + a]; if (u < 0) return a; } return k - 1; }
export function topOf(v, at, k) { let a = 0; for (let b = 1; b < k; b++) if (v[at + b] > v[at + a]) a = b; return a; }

/** Episodes side by side until all are over. choose(S, n, rng) gives n actions. Each one: { S, A, R (learned from), pay, moves, end, last, won }. */
export function perform(arena, choose, rng, count = 1, { gamma = 1, most = arena.most } = {}) {
  const { d } = arena, all = Array.from({ length: count }, () => ({ s: arena.start(rng), S: [], A: [], R: [], pay: 0, moves: 0, end: false, won: false, last: null }));
  let live = all.slice();
  while (live.length) {
    const S = new Float64Array(live.length * d);
    live.forEach((e, i) => S.set(e.s, i * d));
    const A = choose(S, live.length, rng);
    live = live.filter((e, i) => {
      const o = arena.step(e.s, A[i], rng, { gamma });
      for (let j = 0; j < d; j++) e.S.push(e.s[j]);
      e.A.push(A[i]); e.R.push(o.learn); e.pay += o.pay; e.moves++; e.s = o.next; e.end = o.end; e.won = o.won;
      return !o.end && e.moves < most;
    });
  }
  for (const e of all) { e.last = e.s; delete e.s; }
  return all;
}
/**
 * How good a behaviour is: what an episode pays on average, and the share of episodes that end well. On a grid both are worked out from the rules,
 * in the other worlds they are the mean of `count` new episodes.
 */
export function judgeAgent(arena, choose, rng, count = 100) {
  if (arena.grid) {
    const g = arena.grid, S = new Float64Array(g.n * 2), chances = new Float64Array(g.n * 4);
    for (let s = 0; s < g.n; s++) S.set(g.xy(s), s * 2);
    choose(S, g.n).forEach((a, s) => { chances[s * 4 + a] = 1; });
    const { reward, goal } = worthOf(g, chances);
    return { reward, solved: Math.min(1, goal) };
  }
  const list = perform(arena, choose, rng, count), mean = (f) => list.reduce((s, e) => s + f(e), 0) / count;
  return { reward: mean((e) => e.pay), solved: mean((e) => +(arena.lasting ? !e.end : e.won)) };
}
export const agentScores = { reward: { label: 'Reward of an episode', better: 'up', form: 'number' }, solved: { label: 'Episodes that end well', better: 'up', form: 'percent' } };

/* ── pictures ── */
/**
 * The pictures of one agent. look(S, n) → { lean: what it does in each state (−1 the first action, +1 the last one), field: what the map shows (or lean), worth: the value
 * of a cell or null, best: the best action }. leaning: title of the map over the states.
 */
export function stageOf(arena, look, { leaning, worthName = null }) {
  const { world } = arena;
  if (arena.kind === 'grid') {
    const g = arena.grid, { n, w, h } = g, { kinds } = world, S = new Float64Array(n * 2), open = Array.from(kinds, (k) => k !== 'wall' && k !== 'goal' && k !== 'hole' && k !== 'cliff');
    for (let s = 0; s < n; s++) S.set(g.xy(s), s * 2);
    const now = () => { const { best, worth } = look(S, n); return { arrows: Array.from({ length: n }, (_, s) => (open[s] ? MOVES[best[s]] : null)), values: Float32Array.from({ length: n }, (_, s) => (open[s] && worth ? worth[s] : 0)) }; };
    return {
      world: (s, more, whole = true) => ({ cells: { ...(whole ? { title: worthName ? `The world, and ${worthName} in each cell` : 'The world, and the most likely move in each cell', w, h, kinds } : {}), agent: [s[0], s[1]] } }),
      mind: () => ({ cells: now() }),
      trail: (e) => ({ cells: { trail: trailOf(e, 2).slice(-300) } }), at: () => ({}), seen: () => ({}),
    };
  }
  // The pole: angle and turning speed, the cart in the middle and at rest. The car: place and speed. Both have two numbers that say nearly all.
  const P = arena.physics, pole = arena.kind === 'pole', [i, j] = pole ? [2, 3] : [0, 1], [fx, fy] = pole ? [DEG, DEG] : [1, 1];
  const wide = pole ? 1.3 * P.tilt : 0, x = pole ? [-wide * DEG, wide * DEG] : [world.set.low, world.set.high], y = pole ? [-150, 150] : [-world.set.fast, world.set.fast];
  const axes = pole ? { x: 'angle of the pole in degrees', y: 'turning speed in degrees a second' } : { x: 'place of the car', y: 'speed of the car' }, W = 44, H = 32, AW = 17, AH = 11;
  const states = (w, h) => { const S = new Float64Array(w * h * arena.d); for (let r = 0, q = 0; r < h; r++) for (let c = 0; c < w; c++, q++) { S[q * arena.d + i] = (x[0] + ((c + 0.5) / w) * (x[1] - x[0])) / fx; S[q * arena.d + j] = (y[0] + ((r + 0.5) / h) * (y[1] - y[0])) / fy; } return S; };
  const field = states(W, H), few = states(AW, AH), out = new Float64Array(arena.d), fit = (v, [a, b]) => Math.min(b, Math.max(a, v));
  const place = (S, at) => [fit(S[at + i] * fx, x), fit(S[at + j] * fy, y)];
  return {
    world: (s, more, whole = true) => ({ 'plane:world': P.picture(s, more, whole) }),
    mind(whole = false) {
      const a = look(field, W * H), b = look(few, AW * AH);
      let q = 0;
      // the force is the mean one: what the behaviour pushes on average in this state
      const arrows = flowOf(() => { const s = few.subarray(q * arena.d, q * arena.d + arena.d), u = b.lean[q++]; P.slope(s, pole ? P.force * u : u, 0, out); return [out[i] * fx, out[j] * fy]; }, { x, y }, AW, AH);
      return {
        'plane:mind': { ...(whole ? { title: leaning, points: { x: [], y: [] }, box: [...x, ...y], axes } : {}), field: { w: W, h: H, x0: x[0], x1: x[1], y0: y[0], y1: y[1], v: Float32Array.from(a.field ?? a.lean) } },
        flow: { ...(whole ? { title: pole ? 'How the pole moves under this behaviour' : 'How the car moves under this behaviour', x, y, axes, paths: [] } : {}), arrows },
      };
    },
    /** States of the last rows that were learned from, coloured by a number for each (its sign decides the colour). */
    seen(S, n, v) { const m = Math.min(n, 400), X = new Float64Array(m), Y = new Float64Array(m), V = new Float64Array(m); for (let q = 0; q < m; q++) { const r = Math.floor((q * n) / m); [X[q], Y[q]] = place(S, r * arena.d); V[q] = v[r]; } return { 'plane:mind': { points: { x: X, y: Y, v: V } } }; },
    at: (s) => ({ flow: { at: place(s, 0) } }),
    trail: (e) => ({ flow: { paths: [{ points: trailOf(e, arena.d).map((s) => place(s, 0)), tone: 'main', label: 'the last episode shown' }] } }),
  };
}
const trailOf = (e, d) => { const n = e.moves, step = Math.max(1, Math.ceil(n / 250)), list = []; for (let t = 0; t < n; t += step) list.push(e.S.slice(t * d, t * d + d)); list.push(Array.from(e.last)); return list; };

/** Which moves of an episode are shown: a pole that stands long is shown in its first seconds only, `most` pictures at every `every`-th move. */
export function shownMoves(e, most, every) { const list = []; for (let t = 0; t < e.moves && list.length < most; t += every) list.push(t); return list; }

/** The curves of several agents: add(moves, [mean of each agent]) → the `series` view. */
export function crowd(count, { title, name }) {
  const x = [], each = Array.from({ length: count }, () => []), middle = [], low = [], high = [];
  return {
    x, each,
    add(moves, now) { x.push(moves); now.forEach((v, i) => each[i].push(v)); const s = [...now].sort((a, b) => a - b), m = s.length >> 1; low.push(s[0]); high.push(s[s.length - 1]); middle.push(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2); },
    view: () => ({
      title, x: x.slice(), axes: { x: 'moves in the world', y: name },
      lines: count === 1 ? [{ label: 'this agent', y: each[0].slice(), tone: 'main' }] : [{ label: `middle of ${count} agents`, y: middle.slice(), tone: 'main' }, { label: 'the agent in the pictures', y: each[0].slice(), tone: 'b', dash: true }],
      ...(count > 1 ? { band: { low: low.slice(), high: high.slice(), tone: 'a' } } : {}),
    }),
  };
}

/** The sentence on how far the agents lie apart, or nothing when there is only one. */
export function spreadOf(all) {
  if (all.length < 2) return '';
  const low = say(Math.min(...all)), high = say(Math.max(...all));
  return low === high ? ` ${all.length === 2 ? 'Both' : `All ${all.length}`} agents are equal.` : ` The ${all.length} agents lie between ${low} and ${high}.`;
}

/* ── live: the trained agent acts, and the visitor pushes ── */
/**
 * The `play` of both models. choose(S, 1) → [action]; bars(s) → items for the bars. A push lasts 0.1 s (pole) or one step (car).
 * every: milliseconds between two steps. hands: what the visitor can do.
 */
export function playOf(arena, choose, bars, rng, title) {
  const pictures = stageOf(arena, () => ({ lean: [], worth: null, best: [] }), { leaning: '' }), { lasting } = arena, pole = arena.kind === 'pole', grid = arena.kind === 'grid';
  const NEWTON = 0.5, most = grid ? arena.most : pole ? Infinity : 1000;
  let s, moves = 0, hit = 0, side = 0, survived = 0;
  const view = (a, whole) => ({ ...pictures.world(s, { a, push: hit > 0 ? side * NEWTON : 0 }, whole), bars: bars(s) });
  return {
    title, every: pole ? 20 : grid ? 300 : 40,
    say: pole ? `One push is ${NEWTON} newton at the tip of the pole for a tenth of a second.` : grid ? 'The agent walks with the best move it knows in every cell.' : 'One push changes the speed by 0.01 to that side.',
    hands: grid ? [] : [{ id: 'left', label: 'Push left', key: 'ArrowLeft' }, { id: 'right', label: 'Push right', key: 'ArrowRight' }],
    start() { s = arena.start(rng); moves = hit = survived = 0; return { over: false, say: pole ? 'The pole stands. Push it.' : 'A new episode begins.', values: { moves: 0 }, views: view(null, true) }; },
    step(hand = null) {
      if (hand === 'left' || hand === 'right') { side = hand === 'left' ? -1 : 1; hit = pole ? 5 : 1; survived++; }
      const a = choose(s, 1)[0], o = arena.step(s, a, rng, { push: hit > 0 ? (pole ? side * NEWTON : side * 0.01) : 0, free: true }), views = (s = o.next, moves++, view(a, false));
      if (hit > 0) hit--;
      const over = o.end || moves >= most, full = Math.floor((moves * 20) / 1000), seconds = full === 1 ? '1 second' : `${full} seconds`;
      return {
        over, values: { moves }, views,
        say: pole ? (over ? `The pole fell after ${seconds} and ${survived === 1 ? '1 push' : `${survived} pushes`}.` : `It has stood for ${seconds}${survived ? `, with ${survived === 1 ? '1 push' : `${survived} pushes`}` : ''}.`)
          : over ? (o.won ? `The goal is reached after ${moves} moves.` : lasting || !o.end ? `The time is over after ${moves} moves.` : `The episode ended after ${moves} moves.`) : `${moves === 1 ? '1 move' : `${moves} moves`} so far.`,
      };
    },
  };
}
