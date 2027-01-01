// Hidden Markov model: something changes in secret, step by step, and only its traces are seen. Forward and backward give the chance of
// every hidden state, Viterbi the best whole story, and Baum-Welch learns both tables from the traces alone.
import { flowOf, say, sayPair, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], BITS = Math.LN2, FEW = 24, BANDS = 8;
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',');

/* ── What is seen: classes, a few different numbers, or numbers cut into bands with equally many rows ── */
function alphabetOf(X, data) {
  const classes = data?.columns?.[0]?.classes, fits = classes?.length && X.every((v) => Number.isInteger(v) && v >= 0 && v < classes.length);
  if (fits) return { ids: classes.map((_, i) => i), signs: classes.map(String), edges: null };
  const all = Float64Array.from(X).sort(), ids = all.filter((v, i) => !i || v !== all[i - 1]);
  if (ids.length <= FEW) return { ids: Array.from(ids), signs: Array.from(ids, (v) => say(v, 5)), edges: null };
  const edges = [...new Set(Array.from({ length: BANDS - 1 }, (_, i) => all[Math.floor(((i + 1) * all.length) / BANDS)]))];
  return { ids: null, edges, signs: [`below ${say(edges[0])}`, ...edges.slice(1).map((v, i) => `${say(edges[i], 4)} to ${say(v, 4)}`), `from ${say(edges.at(-1), 4)}`] };
}
/** The rows as places in `signs`, -1 for something that was never seen. */
function read({ ids, edges }, X, n) {
  if (edges) return Int16Array.from({ length: n }, (_, t) => { let k = 0; while (k < edges.length && X[t] >= edges[k]) k++; return k; });
  const at = new Map(ids.map((v, i) => [v, i]));
  return Int16Array.from({ length: n }, (_, t) => at.get(X[t]) ?? -1);
}

/* ── One pass from the left ── */
/** alpha[t·K + i] = P(state i at t | the signs up to t), c[t] = P(sign t | the signs before it). c = 0: no state can show it, the sign is passed over. */
function forward({ K, S, A, B, pi }, x, alpha, c) {
  for (let t = 0; t < x.length; t++) {
    const now = t * K, was = now - K, s = x[t];
    let sum = 0;
    for (let j = 0; j < K; j++) {
      let p = t ? 0 : pi[j];
      if (t) for (let i = 0; i < K; i++) p += alpha[was + i] * A[i * K + j];
      alpha[now + j] = p;
      sum += s < 0 ? 0 : p * B[j * S + s];
    }
    c[t] = sum;
    if (sum > 0) for (let j = 0; j < K; j++) alpha[now + j] *= B[j * S + s] / sum;
    else { let all = 0; for (let j = 0; j < K; j++) all += alpha[now + j]; for (let j = 0; j < K; j++) alpha[now + j] /= all; }
  }
}
/** −log₂ P(all signs), by rows. Signs that no state can show are not in it. */
const bitsOf = (c) => { let sum = 0, k = 0; for (const v of c) if (v > 0) { sum -= Math.log(v); k++; } return k ? sum / k / BITS : 0; };

/* ── One pass from the right, and the expected counts ── */
/** out.change[i·K + j]: expected steps from i to j. out.show[i·S + s]: expected rows where i shows s. out.first: chances at the first row. gamma: n × K, only for pictures. */
function backward({ K, S, A, B }, x, alpha, c, out, gamma = null) {
  let beta = new Float64Array(K).fill(1), before = new Float64Array(K);
  const w = new Float64Array(K);
  out.change.fill(0); out.show.fill(0);
  for (let t = x.length - 1; t >= 0; t--) {
    const now = t * K, s = x[t];
    for (let i = 0; i < K; i++) {
      const g = alpha[now + i] * beta[i];
      if (c[t] > 0) out.show[i * S + s] += g;
      if (gamma) gamma[now + i] = g;
      if (!t) out.first[i] = g;
      w[i] = c[t] > 0 ? (B[i * S + s] * beta[i]) / c[t] : beta[i];
    }
    if (!t) break;
    for (let i = 0; i < K; i++) {
      let sum = 0;
      for (let j = 0; j < K; j++) { const v = A[i * K + j] * w[j]; sum += v; out.change[i * K + j] += alpha[now - K + i] * v; }
      before[i] = sum;
    }
    [beta, before] = [before, beta];
  }
}
/** Each row of counts divided by its sum. A row without any count stays as it was. */
function shares(counts, table, rows, cols) {
  for (let i = 0; i < rows; i++) {
    let sum = 0;
    for (let j = 0; j < cols; j++) sum += counts[i * cols + j];
    if (sum > 0) for (let j = 0; j < cols; j++) table[i * cols + j] = counts[i * cols + j] / sum;
  }
}
const renew = (m, out) => { shares(out.change, m.A, m.K, m.K); shares(out.show, m.B, m.K, m.S); shares(out.first, m.pi, 1, m.K); };

/* ── Viterbi: the one best story ── */
/** { path, bits }: bits is −log₂ P(signs, path) by rows. each(t, delta, back) hears of every row. */
function viterbi({ K, S, A, B, pi }, x, each = null) {
  const n = x.length, back = new Uint8Array(n * K), path = new Uint8Array(n), la = Float64Array.from(A, Math.log), lb = Float64Array.from(B, Math.log);
  let old = new Float64Array(K), now = new Float64Array(K);
  for (let t = 0; t < n; t++) {
    const s = x[t];
    let top = -Infinity;
    for (let j = 0; j < K; j++) {
      let best = t ? -Infinity : Math.log(pi[j]), from = 0;
      if (t) for (let i = 0; i < K; i++) { const v = old[i] + la[i * K + j]; if (v > best) { best = v; from = i; } }
      back[t * K + j] = from; old[K + j] = 0; now[j] = best;
    }
    const plain = now.slice();
    for (let j = 0; j < K; j++) { now[j] = s < 0 ? plain[j] : plain[j] + lb[j * S + s]; if (now[j] > top) top = now[j]; }
    if (top === -Infinity) now = plain;
    each?.(t, now, back);
    [old, now] = [now, old];
  }
  let at = 0;
  for (let j = 1; j < K; j++) if (old[j] > old[at]) at = j;
  const bits = -old[at] / BITS / Math.max(1, n);
  for (let t = n - 1; t >= 0; t--) { path[t] = at; at = back[t * K + at]; }
  return { path, bits, back };
}
/** The path counted like a diary: what Baum-Welch does with chances, here with whole numbers. */
function tally({ K, S }, x, z, out, add = 0, until = x.length) {
  out.change.fill(add); out.show.fill(add); out.first.fill(add);
  if (until) out.first[z[0]]++;
  for (let t = 0; t < until; t++) { if (t) out.change[z[t - 1] * K + z[t]]++; if (x[t] >= 0) out.show[z[t] * S + x[t]]++; }
}
const room = ({ K, S }) => ({ change: new Float64Array(K * K), show: new Float64Array(K * S), first: new Float64Array(K) });

/* ── Descent: every row of the tables is a softmax of free numbers ── */
function softmax(z, p, rows, cols) {
  for (let i = 0; i < rows; i++) {
    let top = -Infinity, sum = 0;
    for (let j = 0; j < cols; j++) top = Math.max(top, z[i * cols + j]);
    for (let j = 0; j < cols; j++) sum += p[i * cols + j] = Math.exp(z[i * cols + j] - top);
    for (let j = 0; j < cols; j++) p[i * cols + j] /= sum;
  }
}
/** z = the free numbers of A, B and pi, one after the other. Mean −log P by rows (natural logarithm) and its slope. */
function slopeAt(z, m, x, work, grad = null) {
  const { K, S } = m, n = x.length, a = K * K, b = a + K * S;
  softmax(z.subarray(0, a), m.A, K, K); softmax(z.subarray(a, b), m.B, K, S); softmax(z.subarray(b), m.pi, 1, K);
  forward(m, x, work.alpha, work.c);
  if (grad) {
    backward(m, x, work.alpha, work.c, work.out, work.gamma);
    const rows = (counts, p, from, k, cols) => { for (let i = 0; i < k; i++) { let sum = 0; for (let j = 0; j < cols; j++) sum += counts[i * cols + j]; for (let j = 0; j < cols; j++) grad[from + i * cols + j] = (p[i * cols + j] * sum - counts[i * cols + j]) / n; } };
    rows(work.out.change, m.A, 0, K, K); rows(work.out.show, m.B, a, K, S); rows(work.out.first, m.pi, b, 1, K);
  }
  let loss = 0;
  for (const v of work.c) if (v > 0) loss -= Math.log(v);
  return loss / n;
}

/* ── The first tables ── */
function begin(m, x, how, rng) {
  const { K, S, A, B, pi } = m, often = new Float64Array(S);
  for (const s of x) if (s >= 0) often[s] += 1 / x.length;
  for (let i = 0; i < K; i++) {
    for (let j = 0; j < K; j++) A[i * K + j] = how === 'random' ? rng.next() + (i === j ? K : 0) : i === j ? 0.8 : 0.2 / (K - 1);
    for (let s = 0; s < S; s++) B[i * S + s] = (often[s] + 0.01 / S) * (how === 'random' ? 0.3 + 1.4 * rng.next() : Math.exp(4 * (i / (K - 1) - 0.5) * (S > 1 ? s / (S - 1) - 0.5 : 0)));
  }
  shares(A.slice(), A, K, K); shares(B.slice(), B, K, S); pi.fill(1 / K);
}
/** Which class each state means: the pairs, one to one, with the most rows in common. { list (class of each state or -1), hits } */
function naming(path, y, n, K, C) {
  const table = new Float64Array(K * C);
  for (let t = 0; t < n; t++) table[path[t] * C + y[t]]++;
  let best = new Map([[0, { hits: 0, list: [] }]]);
  for (let i = 0; i < K; i++) {
    const next = new Map(), offer = (mask, hits, list) => { const old = next.get(mask); if (!old || hits > old.hits) next.set(mask, { hits, list }); };
    for (const [mask, { hits, list }] of best) { for (let k = 0; k < C; k++) if (!(mask & (1 << k))) offer(mask | (1 << k), hits + table[i * C + k], [...list, k]); offer(mask, hits, [...list, -1]); }
    best = next;
  }
  return [...best.values()].reduce((a, b) => (b.hits > a.hits ? b : a));
}
const fitsNames = (y, n, C) => C > 0 && C <= 12 && !!y && y.length >= n;

/* ── The pictures ── */
function painter({ m, x, signs, names, truth, flowRows }) {
  const { K, S } = m, n = x.length, long = signs.some((s) => s.length > 3), W = Math.min(n, 24), T = Math.min(n, 12), wide = long ? 8 : 15, pieces = Math.min(2, Math.ceil(n / wide)), size = wide * pieces;
  const face = (t) => (x[t] < 0 ? '?' : signs[x[t]]), first = names.map((s) => s.slice(0, 1).toUpperCase()), brief = (i) => (truth ? (new Set(first).size === K ? first[i] : names[i].slice(0, 3)) : String(i + 1));
  const some = Array.from({ length: Math.min(n, 300) }, (_, i) => Math.round((i * (n - 1)) / Math.max(1, Math.min(n, 300) - 1)));
  const at = (t, i) => `${t}:${i}`, head = { rows: K, cols: W, tone: 'one-sided', rowNames: names, colNames: Array.from({ length: W }, (_, t) => face(t)) }, few = x.subarray(0, flowRows), work = { alpha: new Float64Array(few.length * K), c: new Float64Array(few.length), out: room(m) };
  const trail = [], spin = (i) => (2 * Math.PI * i) / K + Math.PI;
  const view = {
    W, T, names, face, at,
    table(title, value, lit = null, from = 0) { const values = new Float32Array(K * W); for (let t = 0; t < W; t++) for (let i = 0; i < K; i++) values[i * W + t] = value(t, i); return { ...head, colNames: Array.from({ length: W }, (_, t) => face(from + t)), title, values, lit }; },
    tables() {
      return {
        'matrix:change': { title: 'From state to state', rows: K, cols: K, values: Float32Array.from(m.A), tone: 'one-sided', rowNames: names, colNames: names, numbers: true },
        'matrix:show': { title: 'What each state shows', rows: K, cols: S, values: Float32Array.from(m.B), tone: 'one-sided', rowNames: names, colNames: signs.map((s) => s.slice(0, 24)), numbers: S <= 12 },
      };
    },
    /** the states as places, with how likely each is now */
    states(value, lit = []) {
      const edges = [];
      for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (m.A[i * K + j] >= 0.005) edges.push([i, j, m.A[i * K + j]]);
      return { title: 'The states and their steps', nodes: names.map((label, i) => ({ id: i, x: Math.cos(spin(i)), y: Math.sin(spin(i)), label, tone: TONES[i], value: value[i] })), edges, lit };
    },
    lines(gamma) { return { title: 'Chance of each state', x: some, lines: names.slice(0, 4).map((label, i) => ({ label, y: some.map((t) => gamma[t * K + i]), tone: TONES[i] })), range: [0, 1], axes: { x: 'row', y: 'chance' } }; },
    /** where Baum-Welch would carry the two chances to stay, everything else held still */
    flow(arrows = true) {
      const A = m.A.slice(), B = m.B.slice(), pi = m.pi.slice(), now = { K, S, A, B, pi }, ends = [0, 1];
      trail.push([m.A[0], m.A[K + 1]]);
      const points = trail.length > 200 ? thin(trail, 200) : trail.slice();
      const set = (i, v) => { const rest = 1 - m.A[i * K + i]; for (let j = 0; j < K; j++) A[i * K + j] = j === i ? v : rest > 1e-9 ? (m.A[i * K + j] * (1 - v)) / rest : (1 - v) / (K - 1); };
      return {
        title: 'Pull on the chances to stay', x: ends, y: ends, at: [m.A[0], m.A[K + 1]], paths: [{ points, tone: 'main' }], axes: { x: `stay in ${names[0]}`, y: `stay in ${names[1]}` },
        ...(arrows ? { arrows: flowOf((u, v) => {
          set(0, u); set(1, v);
          forward(now, few, work.alpha, work.c); backward(now, few, work.alpha, work.c, work.out);
          return [u, v].map((stay, i) => { let sum = 0; for (let j = 0; j < K; j++) sum += work.out.change[i * K + j]; return sum > 0 ? work.out.change[i * K + i] / sum - stay : 0; });
        }, { x: ends, y: ends }, 11, 9) } : {}),
      };
    },
    /** the guesses for the story: the likeliest state of a row, without a colour where it has less than 0.6 */
    likely: (list) => (t) => { let i = 0; for (let k = 1; k < K; k++) if (list[t * K + k] > list[t * K + i]) i = k; return [i, list[t * K + i] >= 0.6]; },
    sure: (path) => (t) => [path[t], true],
    /** the first row of the page on which these rows stand in the middle */
    page: (t, many = 1) => Math.max(0, Math.min(n - size, t - Math.floor((size - many) / 2))),
    /** rows of text: what was seen, what the model says (`guess` gives [state, sure] or null), what was true */
    story(guess, lit = -1, from = lit < 0 ? 0 : Math.min(Math.floor(lit / size) * size, Math.max(0, n - size))) {
      const rows = [], part = (k, text) => Array.from({ length: Math.max(0, Math.min(wide, n - from - k * wide)) }, (_, i) => text(from + k * wide + i));
      for (let k = 0; k < pieces; k++) {
        const a = from + k * wide + 1;
        rows.push({ label: `seen, rows ${many(a)} to ${many(Math.min(n, a + wide - 1))}`, items: part(k, (t) => ({ text: face(t), ...(t === lit ? { tone: 'main' } : {}) })) });
        rows.push({ label: 'guess', items: part(k, (t) => { const g = guess?.(t); return g ? { text: brief(g[0]), tone: g[1] ? TONES[g[0]] : 'quiet' } : { text: '_', tone: 'quiet' }; }) });
        if (view.true) rows.push({ label: 'truth', items: part(k, (t) => ({ text: view.true.brief(t), tone: view.true.tone(t) })) });
      }
      return { title: view.true ? 'Seen, guessed and true' : 'Seen and guessed', rows };
    },
    /** the 12 rows from `o` on × states with the way that led to each, up to place `upTo`. path: from place `since` on it is lit */
    trellis(value, back, upTo, path = null, since = T, o = 0) {
      const nodes = [], edges = [];
      for (let t = 0; t < T; t++) for (let i = 0; i < K; i++) {
        const on = path && t >= since && path[o + t] === i;
        nodes.push({ id: at(t, i), x: t, y: K - 1 - i, value: t <= upTo ? value[t * K + i] : 0, tone: on ? 'main' : TONES[i], ...(i === 0 ? { label: face(o + t) } : {}) });
        if (t && t <= upTo) edges.push([at(t - 1, back[(o + t) * K + i]), at(t, i), value[t * K + i], path && t > since && path[o + t] === i ? 'main' : 'quiet']);
      }
      return { title: 'Best way into each state', nodes, edges, lit: path ? Array.from({ length: Math.max(0, T - since) }, (_, k) => at(since + k, path[o + since + k])) : upTo >= 0 ? names.map((_, i) => at(Math.min(upTo, T - 1), i)) : [] };
    },
    true: null,
  };
  return view;
}

/* ── The training ── */
function* train({ X, y, n, classes, names: called, params, way: wish, rng, look, data }) {
  const seen = alphabetOf(X, data), x = read(seen, X, n), S = seen.signs.length, known = fitsNames(y, n, classes) && classes > 1, way = wish === 'count' && !known ? 'em' : wish;
  const K = way === 'count' ? classes : params.states, names = way === 'count' ? called.map(String) : Array.from({ length: K }, (_, i) => `state ${i + 1}`);
  const m = { K, S, A: new Float64Array(K * K), B: new Float64Array(K * S), pi: new Float64Array(K) }, out = room(m), alpha = new Float64Array(n * K), c = new Float64Array(n), gamma = look ? new Float64Array(n * K) : null;
  const starts = way === 'count' || params.begin === 'tilted' ? 1 : params.starts, rounds = way === 'count' ? 1 : params.rounds, of = starts * rounds + 1, heavy = n * K * K > 40000;
  const state = { ...m, ...seen, way, names, counted: way === 'count', share: new Float64Array(K) }, W = Math.min(n, 24), zero = new Float64Array(K).fill(1 / K);
  const paint = look ? painter({ m, x, signs: seen.signs, names, truth: way === 'count', flowRows: Math.min(n, K > 3 ? 200 : 600) }) : null;
  if (look && known) { const own = called.map(String), one = new Set(own.map((s) => s[0].toUpperCase())).size === own.length; paint.true = { brief: (t) => (one ? own[y[t]][0].toUpperCase() : own[y[t]].slice(0, 3)), tone: (t) => (way === 'count' ? TONES[y[t]] : 'quiet') }; }
  const copy = () => ({ A: m.A.slice(), B: m.B.slice(), pi: m.pi.slice() }), put = (k) => { m.A.set(k.A); m.B.set(k.B); m.pi.set(k.pi); };
  let over = false, loss = 0, step = 0, hush = false;

  begin(m, x, way === 'count' ? 'tilted' : params.begin, rng);
  if (way === 'count') { m.A.fill(1 / K); m.B.fill(1 / S); m.pi.fill(1 / K); }
  forward(m, x, alpha, c); loss = bitsOf(c);
  const past = look ? alpha.slice() : null;
  if (look) backward(m, x, alpha, c, out, gamma);
  over = yield look ? {
    phase: 'start', step: 0, of, eq: 'model', put: { K, S, n }, values: { loss },
    say: `${many(n)} rows are seen, out of a list of ${S} signs. Behind them ${K} hidden states take turns. ${way === 'count' ? 'This time the states are known.' : 'Nobody says which one it was.'}`,
    views: {
      tokens: paint.story(null), graph: paint.states(zero), ...paint.tables(), matrix: paint.table('Row by row', () => 0), series: paint.lines(new Float64Array(n * K).fill(1 / K)),
      'graph:trellis': paint.trellis(new Float64Array(n * K), new Uint8Array(n * K), -1), flow: paint.flow(),
    },
  } : { phase: 'start', step: 0, of, values: { loss } };

  /* the three passes once in slow motion */
  function* passes() {
    const rows = [...new Set([0, 1, 2, 3, 4, 5, 11, W - 1, n - 1])].filter((t) => t < n).sort((a, b) => a - b);
    for (const t of rows) {
      const i = top(past, t), s = x[t], before = t ? sum(K, (k) => past[(t - 1) * K + k] * m.A[k * K + i]) : m.pi[i];
      if (yield {
        phase: 'forward', step, of, eq: 'forward', put: { t: t + 1, c_t: say(c[t]) }, values: { loss },
        say: t < n - 1 || t < 9 ? `Row ${t + 1} shows ${paint.face(t)}. Before that ${names[i]} had chance ${say(before)}, ${s < 0 ? 'and it stays' : `it shows this with ${say(m.B[i * S + s])}, so now it has`} ${say(past[t * K + i])}.` : `The last row is reached. All ${many(n)} factors c together say: ${say(loss, 4)} bits of surprise for each row.`,
        views: { matrix: paint.table('Forward, from the rows so far', (u, k) => (u <= t ? past[u * K + k] : 0), t < W ? [[i, t]] : null), tokens: paint.story((u) => (u <= t ? paint.likely(past)(u) : null), t), graph: paint.states(past.subarray(t * K, t * K + K), [i]) },
      }) return true;
    }
    for (const t of rows.reverse()) {
      const i = top(gamma, t);
      if (yield {
        phase: 'backward', step, of, eq: 'backward', put: { t: t + 1, gamma_t: say(gamma[t * K + i]) }, values: { loss },
        say: t === n - 1 ? 'Now from the end to the beginning. At the last row there is no future, so nothing changes there.' : `Row ${t + 1}: with what came later ${names[i]} has chance ${say(gamma[t * K + i])}. From the rows up to there alone it was ${say(past[t * K + i])}.`,
        views: { matrix: paint.table('Forward and backward', (u, k) => (u >= t ? gamma : past)[u * K + k], t < W ? [[i, t]] : null), tokens: paint.story((u) => paint.likely(u >= t ? gamma : past)(u), t), graph: paint.states(gamma.subarray(t * K, t * K + K), [i]) },
      }) return true;
    }
    const stay = sum(K, (j) => out.change[j]), hold = sum(S, (s) => out.show[s]), s = greatest(out.show.subarray(0, S));
    if (yield { phase: 'weigh', step, of, eq: 'weigh', put: { n_i: say(hold) }, values: { loss }, say: `Add up the chances over all rows: ${names[0]} gets ${say(hold)} of ${many(n)} rows. A row can belong to several states in parts.`, views: { series: paint.lines(gamma), matrix: paint.table('Given all rows', (t, k) => gamma[t * K + k]) } }) return true;
    if (yield { phase: 'weigh', step, of, eq: 'weigh', put: { n_i: say(stay), 'n_ij': say(out.change[1]) }, values: { loss }, say: `The same for steps: from ${names[0]} to ${names[1]} went ${say(out.change[1])} of ${say(stay)} steps.`, views: { 'matrix:change': { lit: [[0, 1]] } } }) return true;
    return yield { phase: 'weigh', step, of, eq: 'weigh', put: { n_i: say(hold) }, values: { loss }, say: `And for what is seen: ${names[0]} showed ${seen.signs[s]} in ${say(out.show[s])} of its ${say(hold)} rows.`, views: { 'matrix:change': { lit: null }, 'matrix:show': { lit: [[0, s]] } } };
  }
  const calm = () => ({ 'matrix:change': { ...paint.tables()['matrix:change'], lit: null }, 'matrix:show': { ...paint.tables()['matrix:show'], lit: null } });

  if (way === 'count') {
    /* the states are known: count them like a diary */
    const keep = look ? [...new Set([1, 2, 3, 4, 5, 6, ...Array.from({ length: 20 }, (_, i) => Math.round(6 * (n / 6) ** ((i + 1) / 20)))])].filter((t) => t <= n) : [n];
    if (keep.at(-1) !== n) keep.push(n);
    for (const t of keep) {
      if (over) break;
      tally(m, x, y, out, params.alpha, t); renew(m, out);
      if (look) { forward(m, x, alpha, c); loss = bitsOf(c); }
      const a = t > 1 ? y[t - 2] : y[0], b = y[t - 1], from = sum(K, (j) => out.change[a * K + j]);
      step = t === n ? 1 : 0;
      over = yield look ? {
        phase: 'tally', step, of, eq: 'count', put: { n_ij: many(t > 1 ? out.change[a * K + b] - params.alpha : 0), n_i: say(from) }, values: { loss },
        say: t === 1 ? `Row 1: the state is ${names[b]}, and it shows ${paint.face(0)}. Two strokes in the diary.` : t <= 6 ? `Row ${t}: from ${names[a]} to ${names[b]}, and it shows ${paint.face(t - 1)}.` : `${many(t)} rows are counted. Of the steps out of ${names[a]} the share ${say(m.A[a * K + b])} went to ${names[b]}.`,
        views: { ...calm(), 'matrix:change': { ...paint.tables()['matrix:change'], lit: t > 1 ? [[a, b]] : null }, tokens: paint.story((u) => (u < t ? [y[u], true] : null), t - 1), graph: paint.states(Float64Array.from({ length: K }, (_, i) => (i === b ? 1 : 0)), [b]) },
      } : { phase: 'tally', step, of, values: { loss } };
    }
    forward(m, x, alpha, c); loss = bitsOf(c);
    if (look) { backward(m, x, alpha, c, out, gamma); past.set(alpha); if (!over) over = yield* passes(); }
  } else {
    /* Baum-Welch, hard choice or descent, from several starts */
    const a = K * K, b = a + K * S, z = new Float64Array(b + K), grad = new Float64Array(z.length), work = { alpha, c, out, gamma };
    let best = null;
    for (let start = 1; start <= starts && !over; start++) {
      if (start > 1) {
        begin(m, x, params.begin, rng); forward(m, x, alpha, c); loss = bitsOf(c); step = (start - 1) * rounds;
        if (look) {
          backward(m, x, alpha, c, out, gamma);
          over = yield { phase: 'again', step, of, eq: 'loss', put: { L: say(best.loss, 4) }, values: { loss }, say: `Start ${start} of ${starts}, with other random tables. ${way === 'hard' ? `The best story so far costs ${say(best.goal, 4)} bits for each row, its states included.` : `The best so far has ${say(best.loss, 4)} bits for each row.`}`, views: { ...calm(), tokens: paint.story(paint.likely(gamma)), graph: paint.states(zero), flow: paint.flow(false), series: paint.lines(gamma) } };
          if (over) break;
        }
      }
      if (way === 'descent') for (let i = 0; i < z.length; i++) z[i] = Math.log(Math.max(1e-9, i < a ? m.A[i] : i < b ? m.B[i - a] : m.pi[i - b]));
      const keep = look ? thin(rounds, start === 1 ? 60 : 8) : () => true;
      let story = null, goal = Infinity, kept = { loss, goal: loss, ...copy() };
      for (let round = 1; round <= rounds && !over; round++) {
        const old = loss, was = look ? m.A[0] : 0;
        let still = false;
        if (way === 'hard') {
          const now = viterbi(m, x);
          if (look && start === 1 && round === 1) { over = yield* slow(now); if (over) break; }
          still = !!story && now.path.every((s, t) => s === story[t]);
          story = now.path; tally(m, x, story, out); renew(m, out);
          forward(m, x, alpha, c); loss = bitsOf(c);
          if (now.bits <= goal) { goal = now.bits; kept = { loss, goal, ...copy() }; }
        } else if (way === 'em') {
          if (round === 1 || !look) backward(m, x, alpha, c, out, gamma);
          if (look && start === 1 && round === 1) { over = yield* passes(); if (over) break; }
          renew(m, out);
          forward(m, x, alpha, c); loss = bitsOf(c);
          if (look) backward(m, x, alpha, c, out, gamma);
          still = old - loss < 1e-11;
          if (loss <= kept.loss) kept = { loss, goal: loss, ...copy() };
        } else {
          slopeAt(z, m, x, work, grad);
          if (look && start === 1 && round === 1) { past.set(alpha); over = yield* passes(); if (over) break; }
          for (let i = 0; i < z.length; i++) z[i] -= params.rate * grad[i];
          slopeAt(z, m, x, work); loss = bitsOf(c);
          still = grad.every((g) => Math.abs(g) < 1e-9);
          if (!Number.isFinite(loss)) { put(kept); loss = kept.loss; hush = true; break; }
          if (loss <= kept.loss) kept = { loss, goal: loss, ...copy() };
        }
        step = (start - 1) * rounds + round;
        const done = still || round === rounds;
        if (look ? keep(round) || done : heavy || done || round % 50 === 0) {
          if (look && way !== 'em') backward(m, x, alpha, c, out, gamma);
          over = yield look ? {
            phase: 'renew', step, of, eq: { em: 'renew', hard: 'count', descent: 'slope' }[way], put: way === 'descent' ? { eta: say(params.rate), a_ij: say(m.A[0]) } : { a_ij: say(m.A[0]) }, values: { loss },
            say: still ? `Round ${round}: nothing moves any more. ${way === 'hard' ? `The best story of this start costs ${say(goal, 4)} bits for each row, its states included.` : `This start ends at ${say(loss, 4)} bits for each row.`}` : `Round ${round}: the chance to stay in ${names[0]} ${sayPair(was, m.A[0])}. The surprise is ${say(loss, 4)} bits for each row.`,
            views: { ...calm(), tokens: paint.story(paint.likely(gamma)), graph: paint.states(zero), flow: paint.flow(round <= 6 || round % 3 === 0 || done), series: paint.lines(gamma) },
          } : { phase: 'renew', step, of, values: { loss } };
        }
        if (done) break;
      }
      if (!best || kept.goal < best.goal) best = kept;
    }
    if (best) { put(best); loss = best.loss; }
    if (hush && look && !over) over = yield { phase: 'renew', step, of, eq: 'slope', values: { loss }, say: 'The steps are too long and the numbers ran away. The best tables so far are kept. Take a smaller rate.', views: calm() };
  }

  /* the best story, with the final tables */
  const last = viterbi(m, x);
  for (const s of last.path) state.share[s] += 1 / n;
  state.bits = loss;
  if (!look || over) return state;
  forward(m, x, alpha, c); backward(m, x, alpha, c, out, gamma);
  const meaning = known && way !== 'count' ? naming(last.path, y, n, K, classes) : null;
  if (meaning) paint.true.tone = (t) => { const i = meaning.list.indexOf(y[t]); return i < 0 ? 'quiet' : TONES[i]; };
  step = of;
  yield* slow(last, true);
  return state;

  /** Viterbi's table row by row, then the way back. */
  function* slow(now, final = false) {
    const { T } = paint, { path, back } = now, wide = new Float64Array(W * K), raw = new Float64Array(W * K);
    let o = 0, most = -1;                                // the first stretch in which the story changes most often
    for (let a = 0; a + W <= n && a < 5000; a++) { let k = 0; for (let t = a + 2; t < a + T; t++) if (path[t] !== path[t - 1]) k++; if (k > most) { most = k; o = a; } }
    viterbi(m, x, (t, d) => { if (t < o || t >= o + W) return; const high = Math.max(...d); for (let i = 0; i < K; i++) { wide[(t - o) * K + i] = Math.exp(d[i] - high); raw[(t - o) * K + i] = d[i]; } });
    const base = final ? { ...calm(), graph: paint.states(state.share), flow: paint.flow(), series: paint.lines(gamma) } : {};
    for (let t = 0; t < T; t++) {
      let i = top(wide, t);
      if (t) for (let j = 0; j < K; j++) if (back[(o + t) * K + j] !== j && back[(o + t) * K + i] === i) i = j;      // a way that changes the state tells more
      const from = back[(o + t) * K + i], row = o + t + 1, shows = `Row ${many(row)} shows ${paint.face(o + t)}.`;
      if (yield {
        phase: 'best', step, of, eq: 'viterbi', put: { t: row, delta_t: say(raw[t * K + i] / BITS) }, values: { loss },
        say: t ? `${shows} The best way into ${names[i]} ${from === i ? 'stays there' : `comes from ${names[from]}`}.${t === 1 ? ' Each box keeps only its best way and where it came from.' : ''}` : o ? `Here the story changes, so we look closer. ${shows} All rows before it are done in the same way.` : `${shows} Each state gets its first chance times the chance to show this.`,
        views: { ...(t ? {} : base), matrix: paint.table('Viterbi, the leader has 1', (u, k) => (u <= t ? wide[u * K + k] : 0), [[i, t]], o), 'graph:trellis': paint.trellis(wide, back, t, null, T, o), tokens: paint.story(null, o + t, paint.page(o, T)) },
      }) return true;
    }
    const end = path[n - 1];
    if (yield { phase: 'back', step, of, eq: 'back', put: { z_n: names[end] }, values: { loss }, say: `The table is full up to row ${many(n)}. There ${names[end]} is ahead, so the story ends in it. Now follow the marks back.`, views: { 'graph:trellis': paint.trellis(wide, back, T - 1, null, T, o), matrix: paint.table('Viterbi, the leader has 1', (u, k) => wide[u * K + k], null, o) } }) return true;
    for (let t = T - 1; t >= 0; t -= t > 4 ? 2 : 1) {
      const lit = Array.from({ length: W - t }, (_, k) => [path[o + t + k], t + k]), here = path[o + t], row = o + t + 1;
      if (yield { phase: 'back', step, of, eq: 'back', put: { t: row, z_t: names[here] }, values: { loss }, say: row > 1 ? `Row ${many(row)} belongs to ${names[here]}. Its mark points to ${names[back[(o + t) * K + here]]} in row ${many(row - 1)}.` : `Row 1 belongs to ${names[here]}. The whole story stands.`, views: { 'graph:trellis': paint.trellis(wide, back, T - 1, path, t, o), matrix: { lit }, tokens: paint.story((u) => (u >= o + t ? [path[u], true] : null), o + t, paint.page(o, T)) } }) return true;
    }
    const changes = path.reduce((k, s, t) => k + (t && s !== path[t - 1] ? 1 : 0), 0), right = final && known ? (way === 'count' ? path.reduce((k, s, t) => k + (s === y[t] ? 1 : 0), 0) : meaning.hits) / n : null;
    const often = new Float64Array(classes || 1);              // what somebody gets right who always names the most frequent one
    if (right !== null) for (let t = 0; t < n; t++) often[y[t]]++;
    return yield { phase: 'back', step, of, eq: 'back', values: { loss }, say: `The best story ${changes ? `changes its state ${changes === 1 ? 'once' : `${many(changes)} times`}` : 'never changes its state'} in ${many(n)} rows.${right === null ? '' : ` It is right in ${say(100 * right, 3)} % of them. Always saying “${String(called[greatest(often)]).slice(0, 20)}” is right in ${say((100 * Math.max(...often)) / n, 3)} %.`}`, views: { tokens: paint.story(paint.sure(path), -1, paint.page(o, T)), graph: paint.states(state.share) } };
  }
  function top(list, t) { let i = 0; for (let k = 1; k < K; k++) if (list[t * K + k] > list[t * K + i]) i = k; return i; }
}
const sum = (k, f) => { let s = 0; for (let i = 0; i < k; i++) s += f(i); return s; };
const greatest = (p) => { let at = 0; for (let s = 1; s < p.length; s++) if (p[s] > p[at]) at = s; return at; };

/* ── After the training ── */
/** The best story for these rows: the number of the state, or of the class when the states were known. */
const predict = (state, X, n) => Float64Array.from(viterbi(state, read(state, X, n)).path);

function score(state, { X, y, n, classes }) {
  if (!n) return {};
  const x = read(state, X, n), c = new Float64Array(n), { K } = state;
  forward(state, x, new Float64Array(n * K), c);
  const never = c.reduce((k, v) => k + (v > 0 ? 0 : 1), 0), out = { surprise: bitsOf(c), impossible: never / n };
  if (fitsNames(y, n, classes)) {
    // right rows alone say little when one state is frequent: `found` is the share found of each true state, and their mean. Always naming the same one gives 1 / classes
    const { path } = viterbi(state, x), means = state.counted ? null : naming(path, y, n, K, classes).list, hits = new Float64Array(classes), rows = new Float64Array(classes);
    for (let t = 0; t < n; t++) { rows[y[t]]++; if ((means ? means[path[t]] : path[t]) === y[t]) hits[y[t]]++; }
    out.accuracy = hits.reduce((a, v) => a + v, 0) / n;
    out.found = hits.reduce((a, v, k) => a + (rows[k] ? v / rows[k] : 0), 0) / rows.reduce((a, v) => a + (v > 0 ? 1 : 0), 0);
  }
  return out;
}

const list = (a) => Array.from(a), table = (a, rows, cols) => Array.from({ length: rows }, (_, i) => list(a.subarray(i * cols, i * cols + cols)));
export default {
  slug: 'hidden-markov-model',
  task: 'sequence',
  needs: { y: 'none', rows: [2, 200000], features: [1, 1] },
  whole: true,
  split: 'time',
  scoreNames: { found: { label: 'Found, mean of the true states', better: 'up', form: 'percent' }, surprise: { label: 'Surprise in bits', better: 'down', form: 'number' }, impossible: { label: 'Held for impossible', better: 'down', form: 'percent' } },
  params: [
    { id: 'states', label: 'Hidden states', sign: 'K', kind: 'whole', min: 2, max: 6, step: 1, def: 2, ways: ['em', 'hard', 'descent'], say: 'How many things can be going on in secret.' },
    { id: 'begin', label: 'First tables', kind: 'choice', choices: [['random', 'Random'], ['tilted', 'Tilted']], def: 'random', ways: ['em', 'hard', 'descent'], say: 'Tilted: the first state likes the first signs, the last one the last signs. Always the same.' },
    { id: 'starts', label: 'Starts', kind: 'whole', min: 1, max: 20, step: 1, def: 5, ways: ['em', 'hard', 'descent'], say: 'How often the search begins with other random tables. The best result is kept.' },
    { id: 'rounds', label: 'Rounds', kind: 'whole', min: 1, max: 1000, step: 1, def: 200, ways: ['em', 'hard', 'descent'], say: 'At most this many for each start. It ends earlier when nothing moves.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.1, max: 50, step: 0.1, def: 5, log: true, ways: ['descent'], say: 'How far each step goes down the slope.' },
    { id: 'alpha', label: 'Start value', sign: '\\alpha', kind: 'number', min: 0, max: 5, step: 0.1, def: 0.5, ways: ['count'], say: 'Every step and every sign counts as seen this often before the counting begins.' },
  ],
  ways: [
    { id: 'em', label: 'Baum-Welch', say: 'Share every row among the states by chance, count the shares, repeat.' },
    { id: 'hard', label: 'Hard choice', say: 'Give every row wholly to the state of the best story, count, repeat.' },
    { id: 'descent', label: 'Gradient descent', say: 'The same passes give a slope, and the tables walk down it.' },
    { id: 'count', label: 'Count known states', say: 'Where a column says what the state was, both tables are just counted.' },
  ],
  where: ['browser', 'server'],
  cost({ n, params, way, look, classes }) {
    // the hard choice ends when no row changes its state: measured, each start needed 2 to 20 rounds, on noise and on hidden states alike
    const K = way === 'count' ? Math.max(2, classes || 2) : params.states, runs = way === 'count' ? 1 : (params.begin === 'tilted' ? 1 : params.starts) * (way === 'hard' ? Math.min(params.rounds, 25) : params.rounds);
    return { ops: n * K * (K * 6 + 20) * (runs * (way === 'descent' ? 2 : 1) + 4) + (look ? 3e8 + n * K * 200 : 1e6), bytes: n * (K * 8 + 8 + 2 + K * 4) + 2e6 + (look ? n * K * 16 + 2e7 : 0) };
  },
  grads({ X, n, rng, data }) {
    const seen = alphabetOf(X, data), x = read(seen, X, n).subarray(0, 120), K = 3, S = seen.signs.length, m = { K, S, A: new Float64Array(K * K), B: new Float64Array(K * S), pi: new Float64Array(K) };
    const work = { alpha: new Float64Array(x.length * K), c: new Float64Array(x.length), out: room(m) };
    return [{ name: 'mean −log P by the free numbers of both tables and the start', start: Float64Array.from({ length: K * (K + S + 1) }, () => rng.normal()), f: (z, grad) => slopeAt(z, m, x, work, grad) }];
  },
  train,
  predict,
  score,
  ask: [{
    id: 'story', title: 'Your own rows', say: 'Write some signs with spaces between them. The model says what was most likely going on.', button: 'Explain it',
    fields: [{ id: 'rows', label: 'Signs', kind: 'text', most: 120, def: '3 1 6 6 6 5 6 6 6 4 2 5 3 1 2 4 3 5', say: 'Signs as they stand in the data. What is not known is passed over.' }],
    answer(state, { rows }) {
      const { K, signs, names } = state, low = signs.map((s) => s.toLowerCase()), words = rows.toLowerCase().split(signs.some((s) => s.includes(' ')) ? /\s*[,;]\s*/ : /[\s,;]+/).filter(Boolean), x = Int16Array.from(words, (w) => { const at = low.indexOf(w); return at < 0 ? low.findIndex((s) => s.startsWith(w)) : at; });
      if (!x.some((s) => s >= 0)) return { text: `None of these signs is in the data. They are: ${signs.slice(0, 8).join(', ')}.` };
      const n = x.length, alpha = new Float64Array(n * K), c = new Float64Array(n), gamma = new Float64Array(n * K), { path } = viterbi(state, x);
      forward(state, x, alpha, c); backward(state, x, alpha, c, room(state), gamma);
      const values = new Float32Array(K * n);
      for (let t = 0; t < n; t++) for (let i = 0; i < K; i++) values[i * n + t] = gamma[t * K + i];
      const runs = [];
      for (let t = 0; t < n; t++) if (t && path[t] === path[t - 1]) runs.at(-1)[1] = t + 1; else runs.push([t + 1, t + 1, path[t]]);
      return {
        text: `The best story: ${runs.slice(0, 6).map(([a, b, i]) => `${names[i]} in ${a === b ? `row ${a}` : `rows ${a} to ${b}`}`).join(', then ')}${runs.length > 6 ? ', and so on' : ''}.`,
        views: {
          tokens: { title: 'The best story', rows: [{ label: 'seen', items: Array.from(x, (s) => ({ text: s < 0 ? '?' : signs[s] })) }, { label: 'guess', items: Array.from(path, (i) => ({ text: state.counted ? names[i] : String(i + 1), tone: TONES[i] })) }] },
          matrix: { title: 'Chance of each state', rows: K, cols: n, values, tone: 'one-sided', rowNames: names, colNames: Array.from(x, (s) => (s < 0 ? '?' : signs[s])), lit: Array.from(path, (i, t) => [i, t]) },
        },
      };
    },
  }],
  save: ({ way, names, counted, K, S, A, B, pi, ids, edges, signs, share, bits }) => ({ way, names, counted, ...(edges ? { edges: list(edges) } : { ids: list(ids) }), signs, first: list(pi), change: table(A, K, K), show: table(B, K, S), share: list(share), bits }),
  load: ({ way, names, counted, ids = null, edges = null, signs, first, change, show, share, bits }) => ({ way, names, counted, K: names.length, S: signs.length, A: Float64Array.from(change.flat()), B: Float64Array.from(show.flat()), pi: Float64Array.from(first), ids, edges, signs, share: Float64Array.from(share), bits }),
};
