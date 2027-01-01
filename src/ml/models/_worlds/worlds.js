// Worlds for models that learn by reward: they have no table of data, they have a place in which they try things.
// A world is plain JSON. A model names its worlds in `worlds` (the first is the default); the run gets worldSet(world), a data set
// without rows, and train() finds the world in `data.world`.
//
//   arms  { id, title, about, kind: 'arms', pay: 'coin' | 'bell', arms: [{ label, mean }], spread }      a coin pays 1 with chance `mean`, a bell pays mean ± spread
//   grid  { id, title, about, kind: 'grid', w, h, kinds, rewards: { step, goal, cliff, hole }, slip, icyStart, most, draw, discount }
//         kinds: w × h texts, row 0 on top: free wall start goal, cliff (back to the start, the run goes on), hole (the run ends), ice (the walker slips with
//         chance `slip`, half to each side), wind and gale (blow 1 or 2 cells up while the walker leaves the cell)
//         rewards: what a move into such a cell pays in all. most: a run is cut after so many moves. draw: the visitor may change it
//
//   makeGrid(world)             the rules as tables: { n, start, count, next, prob, pay, end, land, step(cell, move, rng), xy(cell) }
//   exactValues(grid, γ, ε)     the true values: of the best behaviour (ε = 0), or of the best one that makes a random move with chance ε
//   worthOf(grid, chances, γ)   what one run pays on average, for any behaviour: chances[cell × 4 + move]
//   worldSet readWorld problemOf paint resize BRUSHES     for the page and for worlds that come from outside
import { solve } from '../../core/linalg.js';

export const MOVES = ['n', 'e', 's', 'w'];
export const MOVE_NAMES = ['up', 'right', 'down', 'left'];
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const LETTERS = { '.': 'free', '#': 'wall', S: 'start', G: 'goal', C: 'cliff', O: 'hole', '~': 'ice', '^': 'wind', A: 'gale' };
const KINDS = Object.values(LETTERS);
export const LIMITS = { w: [2, 24], h: [2, 18], arms: [2, 12], most: [10, 2000] };

const grid = (id, title, about, rows, more) => ({
  id, title, about, kind: 'grid', w: rows[0].length, h: rows.length, kinds: [...rows.join('')].map((c) => LETTERS[c]),
  rewards: { step: -1, goal: -1, cliff: -100, hole: -100 }, slip: 0, icyStart: false, most: 500, draw: false, discount: 1, ...more,
});

export const GRIDS = [
  grid('cliff', 'The cliff', 'The short way runs along the edge. Each move costs 1, a fall costs 100 and leads back to the start.', [
    '............',
    '............',
    '............',
    'SCCCCCCCCCCG'], {}),
  grid('windy', 'The windy field', 'In seven of the ten columns the wind blows the walker 1 or 2 cells up with every move. The goal is hard to hit.', [
    '...^^^AA^.',
    '...^^^AA^.',
    '...^^^AA^.',
    'S..^^^AG^.',
    '...^^^AA^.',
    '...^^^AA^.',
    '...^^^AA^.'], {}),
  grid('ice', 'The frozen lake', 'Only one move in three goes where it should. Four holes end the run with nothing, the goal pays 1.', [
    'S~~~',
    '~O~O',
    '~~~O',
    'O~~G'], { rewards: { step: 0, goal: 1, cliff: 0, hole: 0 }, slip: 2 / 3, icyStart: true, most: 100, discount: 0.99 }),
  grid('ice-large', 'The large frozen lake', 'The same ice on 8 × 8 cells with ten holes. By chance alone the goal is hardly ever found.', [
    'S~~~~~~~',
    '~~~~~~~~',
    '~~~O~~~~',
    '~~~~~O~~',
    '~~~O~~~~',
    '~OO~~~O~',
    '~O~~O~O~',
    '~~~O~~~G'], { rewards: { step: 0, goal: 1, cliff: 0, hole: 0 }, slip: 2 / 3, icyStart: true, most: 200, discount: 0.99 }),
  grid('maze', 'A maze to draw', 'Draw walls, ice, wind, cliffs and holes yourself, and move the start and the goal.', [
    'S..#......#...',
    '.#.#.####.#.#.',
    '.#...#..#...#.',
    '.#####..#####.',
    '.......##.....',
    '.####.#...###.',
    '.#..#.#.#.#...',
    '.#.##...#.#.#.',
    '...#..###...#G'], { slip: 0.3, draw: true }),
];

const arms = (id, title, about, pay, means, more = {}) => ({
  id, title, about, kind: 'arms', pay, arms: means.map((m, i) => (Array.isArray(m) ? { label: m[0], mean: m[1] } : { label: `Machine ${i + 1}`, mean: m })), spread: pay === 'bell' ? 1 : 0, ...more,
});
export const ARMS = [
  arms('five-coins', 'Five machines', 'Each machine pays 1 with a chance of its own, between 15 and 70 percent.', 'coin', [0.3, 0.55, 0.15, 0.7, 0.45]),
  arms('close-coins', 'Four equal, one better', 'Four machines pay half of the time, one pays 60 times in 100. It takes long to be sure.', 'coin', [0.5, 0.5, 0.6, 0.5, 0.5]),
  arms('headlines', 'Which headline is clicked', 'Five headlines for one article. Few readers click at all, and the best headline gets 12 clicks in 100.', 'coin',
    [['Plain', 0.04], ['Question', 0.08], ['Number', 0.12], ['Quote', 0.05], ['Long', 0.06]]),
  arms('ten-bells', 'Ten machines that pay amounts', 'Each pull pays an amount around the mean of the machine, 1 more or less. Some lose on average.', 'bell', [0.2, -0.8, 1.5, 0.4, 1.2, -1.5, -0.1, -1.0, 0.9, -0.5]),
];

/** A world as the data of a run: a data set without rows. */
export const worldSet = (world) => ({ id: world.id, title: world.title, X: new Float64Array(0), y: null, n: 0, d: 0, columns: [], classes: null, world });

/* ── drawing and checking ── */
export const BRUSHES = [
  { kind: 'wall', label: 'Wall', say: 'Nobody gets through. Bumping into it costs a move.' },
  { kind: 'free', label: 'Ground', say: 'Takes away what was there.' },
  { kind: 'ice', label: 'Ice', say: 'The walker slips to the side now and then.' },
  { kind: 'wind', label: 'Wind', say: 'Blows the walker one cell up.' },
  { kind: 'gale', label: 'Strong wind', say: 'Blows the walker two cells up.' },
  { kind: 'cliff', label: 'Cliff', say: 'Costs 100 and leads back to the start.' },
  { kind: 'hole', label: 'Hole', say: 'Costs 100 and ends the run.' },
  { kind: 'start', label: 'Start', say: 'Where every run begins. There is one.' },
  { kind: 'goal', label: 'Goal', say: 'Where a run ends. There is one.' },
];
/** A new world with one cell changed. Start and goal move; they can't be painted over, so there is always one of each. */
export function paint(world, x, y, kind) {
  const at = y * world.w + x, old = world.kinds[at];
  if (!(x >= 0 && x < world.w && y >= 0 && y < world.h) || !KINDS.includes(kind) || old === kind || old === 'start' || old === 'goal') return world;
  const kinds = world.kinds.slice();
  if (kind === 'start' || kind === 'goal') kinds[kinds.indexOf(kind)] = 'free';
  kinds[at] = kind;
  return { ...world, kinds };
}
/** The same world with more or fewer cells. A start or goal that falls outside moves to the nearest edge. */
export function resize(world, w, h) {
  const size = (v, [low, high]) => Math.min(high, Math.max(low, Math.round(v) || low));
  w = size(w, LIMITS.w); h = size(h, LIMITS.h);
  const kinds = Array.from({ length: w * h }, (_, i) => { const x = i % w, y = Math.floor(i / w), k = x < world.w && y < world.h ? world.kinds[y * world.w + x] : 'free'; return k === 'start' || k === 'goal' ? 'free' : k; });
  const put = (kind, taken) => {
    const at = world.kinds.indexOf(kind);
    let to = Math.min(h - 1, Math.floor(at / world.w)) * w + Math.min(w - 1, at % world.w);
    while (to === taken) to = to > 0 ? to - 1 : to + 1;
    kinds[to] = kind;
    return to;
  };
  put('goal', put('start', -1));
  return { ...world, w, h, kinds };
}
/** What is wrong with a world: null, or one sentence for the visitor. */
export function problemOf(world) {
  if (world?.kind === 'arms') {
    const list = world.arms;
    if (!Array.isArray(list) || list.length < LIMITS.arms[0] || list.length > LIMITS.arms[1]) return `There must be ${LIMITS.arms[0]} to ${LIMITS.arms[1]} machines.`;
    if (!['coin', 'bell'].includes(world.pay)) return 'This world does not say how its machines pay.';
    for (const a of list) if (!Number.isFinite(a?.mean) || (world.pay === 'coin' && (a.mean < 0 || a.mean > 1))) return world.pay === 'coin' ? 'The chance of a machine must lie between 0 and 1.' : 'Every machine needs a number for its mean.';
    return world.pay === 'bell' && !(world.spread > 0) ? 'The spread of the payments must be above 0.' : null;
  }
  if (world?.kind !== 'grid') return 'This is not a world that can be used here.';
  const { w, h, kinds } = world;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < LIMITS.w[0] || w > LIMITS.w[1] || h < LIMITS.h[0] || h > LIMITS.h[1]) return `A world has ${LIMITS.w.join(' to ')} columns and ${LIMITS.h.join(' to ')} rows.`;
  if (!Array.isArray(kinds) || kinds.length !== w * h || kinds.some((k) => !KINDS.includes(k))) return 'The cells of this world could not be read.';
  for (const k of ['start', 'goal']) if (kinds.filter((v) => v === k).length !== 1) return `There must be exactly one ${k}.`;
  for (const k of ['step', 'goal', 'cliff', 'hole']) if (!Number.isFinite(world.rewards?.[k])) return 'This world does not say what a move pays.';
  if (!(world.slip >= 0 && world.slip <= 1) || !(world.most >= 1)) return 'The settings of this world could not be read.';
  const g = makeGrid(world), goal = kinds.indexOf('goal');
  return reach(g, goal)[g.start] ? null : 'The walker can\'t get from the start to the goal. Open a wall.';
}
/** A clean world from JSON that came from outside, or an Error whose message is a sentence. Unknown fields are left out. */
export function readWorld(json) {
  const text = (v, most, or) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, most) : or), number = (v, low, high, or) => (Number.isFinite(v) ? Math.min(high, Math.max(low, v)) : or);
  const base = { id: text(json?.id, 40, 'own'), title: text(json?.title, 60, 'My world'), about: text(json?.about, 200, 'A world of your own.'), kind: json?.kind };
  let world = base;
  if (json?.kind === 'arms') world = { ...base, pay: json.pay, spread: number(json.spread, 0.01, 1000, 1), arms: Array.isArray(json.arms) ? json.arms.slice(0, LIMITS.arms[1] + 1).map((a, i) => ({ label: text(a?.label, 24, `Machine ${i + 1}`), mean: number(a?.mean, -1e6, 1e6, NaN) })) : null };
  else if (json?.kind === 'grid') world = {
    ...base, w: json.w, h: json.h, kinds: Array.isArray(json.kinds) ? json.kinds.slice(0, LIMITS.w[1] * LIMITS.h[1] + 1) : null,
    rewards: Object.fromEntries(Object.entries({ step: -1, goal: -1, cliff: -100, hole: -100 }).map(([k, or]) => [k, number(json.rewards?.[k], -1000, 1000, or)])),
    slip: number(json.slip, 0, 1, 0), icyStart: json.icyStart === true, most: Math.round(number(json.most, ...LIMITS.most, 500)), draw: json.draw === true, discount: number(json.discount, 0, 1, 1),
  };
  const wrong = problemOf(world);
  if (wrong) throw Object.assign(new Error(wrong), { code: 'input' });
  return world;
}
/** The world of a run, checked: what came with the data, else the first of the model. Throws one sentence when it can't be used. */
export function worldOf(data, worlds) {
  const world = data?.world ?? worlds[0], wrong = worlds.some((w) => w.kind === world.kind) ? problemOf(world) : 'This world does not fit this model. Choose one of its own.';
  if (wrong) throw Object.assign(new Error(wrong), { code: 'input' });
  return world;
}

/* ── the rules of a grid as tables ── */
/**
 * Every pair (cell, move) has 1 to 3 outcomes at p = (cell × 4 + move) × 3: prob[p], next[p] (the cell where the walker goes on), land[p] (where it
 * came down: the cliff itself after a fall), pay[p], end[p] (1: the run is over). count[cell × 4 + move] says how many there are.
 */
export function makeGrid(world) {
  const { w, h, kinds, rewards, slip } = world, n = w * h, start = kinds.indexOf('start');
  const count = new Uint8Array(n * 4), prob = new Float64Array(n * 12), next = new Int32Array(n * 12), land = new Int32Array(n * 12), pay = new Float64Array(n * 12), end = new Uint8Array(n * 12);
  const blocked = (x, y) => x < 0 || y < 0 || x >= w || y >= h || kinds[y * w + x] === 'wall';
  const walk = (cell, move) => {                                       // the move and the wind together, sideways first, cell by cell until something is in the way
    let x = cell % w, y = Math.floor(cell / w);
    const up = kinds[cell] === 'wind' ? 1 : kinds[cell] === 'gale' ? 2 : 0;
    if (DX[move] && !blocked(x + DX[move], y)) x += DX[move];
    const dy = DY[move] - up, one = Math.sign(dy);
    for (let k = Math.abs(dy); k > 0 && !blocked(x, y + one); k--) y += one;
    return y * w + x;
  };
  for (let cell = 0; cell < n; cell++) {
    if (kinds[cell] === 'wall') continue;
    const over = kinds[cell] === 'goal' || kinds[cell] === 'hole', slides = slip > 0 && (kinds[cell] === 'ice' || (world.icyStart && cell === start));
    for (let a = 0; a < 4; a++) {
      const list = over ? [] : slides ? [[a, 1 - slip], [(a + 3) % 4, slip / 2], [(a + 1) % 4, slip / 2]] : [[a, 1]];
      let p = (cell * 4 + a) * 3;
      for (const [move, chance] of list) {
        if (!(chance > 1e-12)) continue;
        const to = walk(cell, move), kind = kinds[to];
        prob[p] = chance; land[p] = to; next[p] = kind === 'cliff' ? start : to;
        pay[p] = kind === 'cliff' ? rewards.cliff : kind === 'hole' ? rewards.hole : kind === 'goal' ? rewards.goal : rewards.step;
        end[p] = kind === 'goal' || kind === 'hole' ? 1 : 0;
        p++; count[cell * 4 + a]++;
      }
    }
  }
  const walked = { next: 0, land: 0, pay: 0, end: false };
  return {
    world, w, h, n, start, count, prob, next, land, pay, end,
    xy: (cell) => [cell % w, Math.floor(cell / w)],
    /** One move. Gives { next, land, pay, end }, the same object every time. rng is only asked where there is chance. */
    step(cell, move, rng) {
      let p = (cell * 4 + move) * 3;
      if (count[cell * 4 + move] > 1) { let left = rng.next(), last = p + count[cell * 4 + move] - 1; while (p < last && (left -= prob[p]) >= 0) p++; }
      walked.next = next[p]; walked.land = land[p]; walked.pay = pay[p]; walked.end = end[p] === 1;
      return walked;
    },
  };
}
/** 1 for every cell from which an end (or the given cell) can be reached by some moves. */
function reach(g, goal = -1) {
  const ok = new Uint8Array(g.n);
  if (goal >= 0) ok[goal] = 1;
  for (let more = true; more;) {
    more = false;
    for (let s = g.n - 1; s >= 0; s--) {
      if (ok[s]) continue;
      for (let q = s * 4; q < s * 4 + 4 && !ok[s]; q++) for (let k = 0; k < g.count[q]; k++) { const p = q * 3 + k; if (goal < 0 ? g.end[p] || ok[g.next[p]] : ok[g.land[p]] || ok[g.next[p]]) { ok[s] = 1; more = true; break; } }
    }
  }
  return ok;
}
/** 1 for every cell in which a run from the start can find itself before it is over. */
export function reachable(g) {
  const seen = new Uint8Array(g.n), todo = [g.start];
  seen[g.start] = 1;
  while (todo.length) {
    const s = todo.pop();
    for (let q = s * 4; q < s * 4 + 4; q++) for (let k = 0; k < g.count[q]; k++) { const p = q * 3 + k; if (!g.end[p] && !seen[g.next[p]]) { seen[g.next[p]] = 1; todo.push(g.next[p]); } }
  }
  return seen;
}
/** What the pair q = cell × 4 + move is worth when the cells are worth V: the right side of the Bellman equation. */
export function backup(g, V, gamma, q) {
  let sum = 0;
  for (let k = 0, p = q * 3; k < g.count[q]; k++, p++) sum += g.prob[p] * (g.pay[p] + (g.end[p] ? 0 : gamma * V[g.next[p]]));
  return sum;
}
export const greatestOf = (Q, s) => Math.max(Q[s * 4], Q[s * 4 + 1], Q[s * 4 + 2], Q[s * 4 + 3]);

/**
 * The exact values { V, Q, rounds } of a grid. epsilon 0: value iteration, V(s) ← max Q(s, a), until nothing moves. epsilon above 0: the best behaviour
 * that still makes a random move with chance ε, V(s) = (1 − ε) max Q + ε mean Q, by policy iteration with a linear system in every round.
 * Without a discount a cell from which no end can be reached would be worth minus infinity: it gets what `most` moves cost.
 */
export function exactValues(g, gamma, epsilon = 0) {
  const { n } = g, V = new Float64Array(n), Q = new Float64Array(n * 4), alive = reach(g), open = (s) => g.count[s * 4] > 0, lost = g.world.rewards.step * (gamma < 1 ? (1 - gamma ** g.world.most) / (1 - gamma) : g.world.most);
  for (let s = 0; s < n; s++) if (open(s) && !alive[s]) V[s] = lost;
  const fill = () => { for (let q = 0; q < n * 4; q++) Q[q] = backup(g, V, gamma, q); };
  let rounds = 0;
  for (let move = Infinity; move > 1e-12 && rounds < 20000; rounds++) {
    move = 0;
    for (let i = 0; i < n; i++) {
      const s = rounds & 1 ? i : n - 1 - i;                            // one sweep down, one up: news travels both ways quickly
      if (!open(s) || !alive[s]) continue;
      let best = -Infinity;
      for (let q = s * 4; q < s * 4 + 4; q++) best = Math.max(best, backup(g, V, gamma, q));
      move = Math.max(move, Math.abs(best - V[s])); V[s] = best;
    }
  }
  fill();
  if (epsilon > 0) {
    const cells = []; for (let s = 0; s < n; s++) if (open(s) && alive[s]) cells.push(s);
    const m = cells.length, place = new Int32Array(n).fill(-1), first = new Uint8Array(m);
    cells.forEach((s, i) => { place[s] = i; first[i] = firstBest(Q, s); });
    for (let changed = true, k = 0; changed && k < 60; k++, rounds++) {
      const A = new Float64Array(m * m), b = new Float64Array(m);
      for (let i = 0; i < m; i++) {
        A[i * m + i] = 1;
        for (let a = 0; a < 4; a++) {
          const share = epsilon / 4 + (a === first[i] ? 1 - epsilon : 0), q = cells[i] * 4 + a;
          for (let j = 0, p = q * 3; j < g.count[q]; j++, p++) {
            b[i] += share * g.prob[p] * g.pay[p];
            if (g.end[p]) continue;
            const to = place[g.next[p]];
            if (to < 0) b[i] += share * g.prob[p] * gamma * V[g.next[p]]; else A[i * m + to] -= share * g.prob[p] * gamma;
          }
        }
      }
      const v = solve(A, b, m);
      cells.forEach((s, i) => { V[s] = v[i]; });
      fill();
      changed = false;
      cells.forEach((s, i) => { const a = firstBest(Q, s); if (Q[s * 4 + a] > Q[s * 4 + first[i]] + 1e-9 * (1 + Math.abs(Q[s * 4 + a]))) { first[i] = a; changed = true; } });
    }
  }
  return { V, Q, rounds };
}
/** The first of the best moves, where differences as small as rounding do not count. */
export function firstBest(Q, s) {
  const best = greatestOf(Q, s), near = 1e-9 * (1 + Math.abs(best));
  for (let a = 0; a < 4; a++) if (Q[s * 4 + a] >= best - near) return a;
  return 0;
}
/** The chances of each move of a behaviour that takes the best move, and with chance epsilon any of the four. */
export function chancesOf(g, Q, epsilon = 0) {
  const out = new Float64Array(g.n * 4);
  for (let s = 0; s < g.n; s++) if (g.count[s * 4]) { for (let a = 0; a < 4; a++) out[s * 4 + a] = epsilon / 4; out[s * 4 + firstBest(Q, s)] += 1 - epsilon; }
  return out;
}
/** What one run from the start pays on average { reward, steps, goal: the share of runs that reach it }, worked out over `most` moves, without drawing a single run. */
export function worthOf(g, chances, gamma = 1) {
  const goal = g.world.kinds.indexOf('goal');
  let now = new Float64Array(g.n), then = new Float64Array(g.n), reward = 0, steps = 0, hit = 0, left = 1;
  now[g.start] = 1;
  for (let t = 0; t < g.world.most && left > 1e-12; t++) {
    then.fill(0); steps += left; left = 0;
    for (let s = 0; s < g.n; s++) {
      if (!now[s]) continue;
      for (let a = 0; a < 4; a++) {
        const c = now[s] * chances[s * 4 + a];
        if (!c) continue;
        for (let k = 0, p = (s * 4 + a) * 3; k < g.count[s * 4 + a]; k++, p++) {
          const m = c * g.prob[p];
          reward += m * gamma ** t * g.pay[p];
          if (g.end[p]) { if (g.land[p] === goal) hit += m; } else { then[g.next[p]] += m; left += m; }
        }
      }
    }
    [now, then] = [then, now];
  }
  return { reward, steps, goal: hit };
}
/** The way the best moves lead from the start, as cells [x, y]. It ends at the goal, in a hole, where the way closes to a ring, or after `most` moves. With chance in the world it shows the moves as they are meant. */
export function routeOf(g, Q, most = g.n + 1) {
  const list = [g.xy(g.start)], seen = new Set();
  let s = g.start, ended = false;
  while (list.length <= most && !seen.has(s)) {
    seen.add(s);
    const p = (s * 4 + firstBest(Q, s)) * 3;
    if (!g.count[s * 4]) break;
    list.push(g.xy(g.land[p]));
    if (g.end[p]) { ended = g.world.kinds[g.land[p]] === 'goal'; break; }
    s = g.next[p];
  }
  return { cells: list, ended, steps: list.length - 1 };
}
