// A vector for every word, learned from the words around it. Three ways: skip-gram with negative sampling, GloVe, and the matrix of
// PMI values taken apart by its greatest eigenvalues. All three start from the same pairs of word and neighbour.
import { fitTo, flowOf, say, thin } from '../../core/fit.js';
import { dot, eigSym } from '../../core/linalg.js';
import { planeOf, spotOf } from '../_sequences/flat.js';

const MOST = 1200, EVEN = 0.75, SHOWN = 20, SMALL = 14;
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const fail = (text) => Object.assign(new Error(text), { code: 'input' });

/* ── From rows to sentences of words ── */
/** Sentences as lists of words. A text comes letter by letter or word by word; a column of numbers stands for words by its whole numbers. */
function sentencesOf({ X, n, d, data }) {
  const names = data?.columns?.[0]?.classes ?? null;
  return cut(Array.from({ length: n }, (_, i) => (names ? names[X[i * d]] ?? '' : `number ${Math.round(X[i * d])}`)), isLetters(names));
}
const isLetters = (names) => !!names && names.every((c) => [...c].length === 1);
const STOPS = /[.!?]+|\n\s*\n/, WORD = /[\p{L}\p{M}\p{N}']+/gu;
const wordsIn = (text) => (text.match(WORD) ?? []).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);
function cut(signs, letters) {
  if (letters) return signs.join('').toLowerCase().split(STOPS).map(wordsIn).filter((s) => s.length);
  const out = [[]];
  for (const s of signs) if (/^[.!?]$/.test(s)) out.push([]); else if (s) out.at(-1).push(s);
  return out.filter((s) => s.length);
}

/** Vocabulary and the counts of all pairs: which word stood within `window` places of which. Sparse, row after row. */
export function countPairs(sentences, { least, window }) {
  const times = new Map();
  for (const s of sentences) for (const w of s) times.set(w, (times.get(w) ?? 0) + 1);
  while (least > 1 && [...times.values()].filter((k) => k >= least).length < 4) least--;       // a tiny text: rarer words have to do
  const words = [...times].filter(([, k]) => k >= least).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, MOST).map(([w]) => w), V = words.length;
  if (V < 4) throw fail(`There ${V === 1 ? 'is only 1 different word' : `are only ${V} different words`} in this text. Take more text.`);
  const place = new Map(words.map((w, i) => [w, i])), ids = sentences.map((s) => Int32Array.from(s.map((w) => place.get(w) ?? -1).filter((w) => w >= 0))).filter((s) => s.length > 1);
  const cell = new Map(), sum = new Float64Array(V), often = Float64Array.from(words, (w) => times.get(w));
  let total = 0;
  for (const s of ids) for (let i = 0; i < s.length; i++) for (let j = Math.max(0, i - window); j <= Math.min(s.length - 1, i + window); j++) if (j !== i) { const key = s[i] * V + s[j]; cell.set(key, (cell.get(key) ?? 0) + 1); sum[s[i]]++; total++; }
  if (!total) throw fail('No two words of this text stand close to each other. Widen the window or take more text.');
  const keys = Float64Array.from(cell.keys()).sort(), from = new Int32Array(V + 1), col = new Int32Array(keys.length), count = new Float64Array(keys.length);
  keys.forEach((key, at) => { const w = Math.floor(key / V); col[at] = key - w * V; count[at] = cell.get(key); from[w + 1]++; });
  for (let w = 0; w < V; w++) from[w + 1] += from[w];
  const noise = often.map((v) => v ** EVEN), all = noise.reduce((a, b) => a + b, 0);
  for (let c = 0; c < V; c++) noise[c] /= all;
  return { words, place, often, ids, V, sum, total, from, col, count, noise, least };
}
/** PMI of the pair at this place of the sparse list: log of how much more often it occurs than by chance. */
const pmiAt = ({ count, sum, noise, col }, w, at) => Math.log(count[at] / (sum[w] * noise[col[at]]));

/** The expected loss of skip-gram with k negative words over all pairs, for the differential equation and the tests. Fills dU and dV. */
export function lossOfAll({ V, from, col, count, sum, noise, total }, U, C, d, k, dU = null, dV = null, only = -1) {
  let loss = 0;
  const row = new Float64Array(V);
  for (let w = only < 0 ? 0 : only; w < (only < 0 ? V : only + 1); w++) {
    row.fill(0);
    for (let at = from[w]; at < from[w + 1]; at++) row[col[at]] = count[at];
    for (let c = 0; c < V; c++) {
      let s = 0;
      for (let i = 0; i < d; i++) s += U[w * d + i] * C[c * d + i];
      const yes = row[c] / total, no = (k * sum[w] * noise[c]) / total, p = sigmoid(s);
      loss += yes * softplus(-s) + no * softplus(s);
      const g = no * p - yes * (1 - p);
      if (dU) for (let i = 0; i < d; i++) dU[w * d + i] += g * C[c * d + i];
      if (dV) for (let i = 0; i < d; i++) dV[c * d + i] += g * U[w * d + i];
    }
  }
  return loss;
}
const softplus = (x) => (x > 0 ? x : 0) + Math.log1p(Math.exp(-Math.abs(x)));

/** How well u·v follows PMI over the pairs that occur: their correlation. */
function fitOf(T, U, C, d, bias = null) {
  let n = 0, a = 0, b = 0, aa = 0, bb = 0, ab = 0;
  for (let w = 0; w < T.V; w++) for (let at = T.from[w]; at < T.from[w + 1]; at++) {
    const c = T.col[at], y = pmiAt(T, w, at);
    let x = bias ? bias(w, c) : 0;
    for (let i = 0; i < d; i++) x += U[w * d + i] * C[c * d + i];
    n++; a += x; b += y; aa += x * x; bb += y * y; ab += x * y;
  }
  const spread = (aa - (a * a) / n) * (bb - (b * b) / n);
  return spread > 1e-18 ? (ab - (a * b) / n) / Math.sqrt(spread) : 0;
}

/* ── What one asks a trained model ── */
const lengths = ({ U, V, d }) => Float64Array.from({ length: V }, (_, w) => { let s = 0; for (let i = 0; i < d; i++) s += U[w * d + i] ** 2; return Math.sqrt(s) || 1; });
/** The k words whose vectors point most nearly the same way as q: [{ word, value: cosine }]. */
function nearest(s, q, k, without = []) {
  const long = lengths(s), own = Math.sqrt(dot(q, q)) || 1, out = [];
  for (let w = 0; w < s.V; w++) { if (without.includes(w)) continue; let v = 0; for (let i = 0; i < s.d; i++) v += q[i] * s.U[w * s.d + i]; out.push({ word: s.words[w], w, value: v / (own * long[w]) }); }
  return out.sort((a, b) => b.value - a.value || a.w - b.w).slice(0, k);
}
const vectorOf = (s, w) => s.U.subarray(w * s.d, (w + 1) * s.d);
export const near = (s, word, k = 8) => { const w = s.words.indexOf(word); return w < 0 ? null : nearest(s, vectorOf(s, w), k, [w]); };
/** a is to b as c is to …: the words nearest to b − a + c, all three brought to length 1. */
export function solve(s, a, b, c, k = 5) {
  const at = [a, b, c].map((w) => s.words.indexOf(w));
  if (at.some((w) => w < 0)) return null;
  const long = lengths(s), q = Float64Array.from({ length: s.d }, (_, i) => s.U[at[1] * s.d + i] / long[at[1]] - s.U[at[0] * s.d + i] / long[at[0]] + s.U[at[2] * s.d + i] / long[at[2]]);
  return nearest(s, q, k, at);
}

/* ── The pictures ── */
function painter(T, s, params, rng) {
  const wish = T.place.get(params.word.trim().toLowerCase()), { V, words } = T, d = s.d;
  const plain = Array.from({ length: V }, (_, w) => w).filter((w) => T.often[w] < T.often[0] * 0.25 || V < 30), mine = wish ?? plain.find((w) => words[w].length > 3) ?? plain[0] ?? 0;
  const shown = [...new Set([mine, ...plain.filter((w) => words[w].length > 3 || V < 30)])].slice(0, SHOWN), dots = Int32Array.from({ length: Math.min(V, 600) }, (_, w) => w), grid = [...new Set([mine, ...plain])].slice(0, Math.min(SMALL, V));
  const names = grid.map((w) => words[w]), sentence = T.ids.find((x) => x.length > 3 && x.length < 16 && x.includes(mine)) ?? T.ids.find((x) => x.length > 2) ?? T.ids[0];
  const real = new Float32Array(grid.length ** 2), path = [];
  const cellOf = (w, c) => { for (let at = T.from[w]; at < T.from[w + 1]; at++) if (T.col[at] === c) return at; return -1; };
  grid.forEach((w, r) => grid.forEach((c, q) => { const at = cellOf(w, c); real[r * grid.length + q] = at < 0 ? 0 : pmiAt(T, w, at); }));
  let old = null;
  return {
    mine, word: words[mine], known: wish !== undefined, sentence,
    map() {
      old = planeOf(s.U, V, d, old);
      const list = nearest(s, vectorOf(s, mine), 6, [mine]), close = new Set(list.map((v) => v.w)), spots = Array.from(dots, (w) => spotOf(old, s.U, w * d));
      const shownNow = [...new Set([...close, ...shown])];
      return {
        plane: { title: 'Map of the words', points: { x: Float64Array.from(spots, (p) => p[0]), y: Float64Array.from(spots, (p) => p[1]), c: Float64Array.from(dots, (w) => (w === mine ? 1 : close.has(w) ? 2 : 0)) }, axes: { x: 'first direction of the vectors', y: 'second direction' },
          marks: shownNow.map((w) => { const [x, y] = spotOf(old, s.U, w * d); return { x, y, label: words[w], tone: w === mine ? 'main' : close.has(w) ? 'c' : 'quiet' }; }) },
        bars: { title: `Nearest to “${words[mine]}”, by cosine`, items: list.map(({ word, value }) => ({ label: word, value, tone: 'c' })), limit: 1 },
      };
    },
    should: (shift, title) => ({ title, rows: grid.length, cols: grid.length, values: real.map((v, i) => (cellOf(grid[Math.floor(i / grid.length)], grid[i % grid.length]) < 0 ? 0 : v - shift)), rowNames: names, colNames: names, tone: 'two-sided', numbers: true }),
    counts: () => ({ title: 'How often in a pair', rows: grid.length, cols: grid.length, values: Float32Array.from({ length: grid.length ** 2 }, (_, i) => { const at = cellOf(grid[Math.floor(i / grid.length)], grid[i % grid.length]); return at < 0 ? 0 : T.count[at]; }), rowNames: names, colNames: names, tone: 'one-sided', numbers: true }),
    said: (C) => ({ title: 'u · v as it is now', rows: grid.length, cols: grid.length, values: Float32Array.from({ length: grid.length ** 2 }, (_, i) => { const w = grid[Math.floor(i / grid.length)], c = grid[i % grid.length]; let v = 0; for (let j = 0; j < d; j++) v += s.U[w * d + j] * C[c * d + j]; return v; }), rowNames: names, colNames: names, tone: 'two-sided', numbers: true }),
    /** A sentence with one word in the middle, its neighbours, and words drawn as wrong neighbours. */
    around(x, i, wide, wrong = []) {
      const items = Array.from(x, (w, j) => ({ text: words[w], tone: j === i ? 'main' : Math.abs(j - i) <= wide ? 'good' : 'quiet' })), rows = [{ label: 'the text', items }];
      if (wrong.length) rows.push({ label: 'drawn by chance', items: wrong.map((w) => ({ text: words[w], tone: 'bad' })) });
      return { rows, links: items.flatMap((_, j) => (j !== i && Math.abs(j - i) <= wide ? [[0, i, 0, j, 1]] : [])) };
    },
    /** du/dt = −∇L for the vector of one word, with all neighbours' vectors held still, in the plane of these vectors. */
    flow(C, k) {
      const plane = planeOf(C, V, d), g = new Float64Array(V * d), here = Float64Array.from(vectorOf(s, mine)), spot = spotOf(plane, here), U = new Float64Array(V * d);
      path.push(Array.from(here));
      const points = path.map((p) => spotOf(plane, p)), long = Math.max(0.5, ...points.map(([x, y]) => Math.max(Math.abs(x - spot[0]), Math.abs(y - spot[1])))), box = fitTo([points, [[spot[0] - long, spot[1] - long], [spot[0] + long, spot[1] + long]]]);
      const x = [box.x0, box.x1], y = [box.y0, box.y1];
      const arrows = flowOf((a, b) => {
        for (let i = 0; i < d; i++) { U[mine * d + i] = here[i] + (a - spot[0]) * plane.e[i] + (plane.f ? (b - spot[1]) * plane.f[i] : 0); g[mine * d + i] = 0; }
        lossOfAll(T, U, C, d, k, g, null, mine);
        let dx = 0, dy = 0; for (let i = 0; i < d; i++) { dx -= g[mine * d + i] * plane.e[i]; if (plane.f) dy -= g[mine * d + i] * plane.f[i]; }
        return [dx, dy];
      }, { x, y }, 13, 11);
      return { title: `Pull on “${words[mine]}”`, x, y, arrows, at: spot, paths: [{ points, tone: 'main', label: words[mine] }], axes: { x: 'first direction of the neighbours', y: 'second direction' } };
    },
    random: (list, k) => Array.from({ length: k }, () => rng.weighted(list)),
  };
}

/* ── Training ── */
function* train(input) {
  const { params, way, rng, look } = input, sentences = sentencesOf(input), T = countPairs(sentences, params), { V } = T;
  const d = Math.min(params.width, V), s = { words: T.words, V, d, U: new Float64Array(V * d), fit: 0, letters: isLetters(input.data?.columns?.[0]?.classes) ? input.data.columns[0].classes : null, names: input.data?.columns?.[0]?.classes ?? null };
  const chance = rng.fork('start');
  for (let i = 0; i < V * d; i++) s.U[i] = (chance.next() - 0.5) / d;
  const paint = look ? painter(T, s, params, rng.fork('picture')) : null;
  return yield* WAYS[way]({ T, s, d, V, params, rng, look, paint, lines: sentences.length });
}
const opening = ({ T, V, lines, params, paint }) => `${lines} sentences with ${V} words${T.least > 1 ? ` that occur ${T.least} times or more` : ''} give ${T.total} pairs.${paint.known ? '' : ` “${params.word.slice(0, 20)}” is not among the words, “${paint.word}” is shown.`}`;
const list3 = (bars) => bars.items.slice(0, 3).map((v) => v.label).join(', ');

/** Skip-gram with negative sampling: every true pair is pulled together, k drawn ones are pushed apart. */
function* skipGram(job) {
  const { T, s, d, V, params, rng, look, paint } = job, { ids, noise } = T, { U } = s, C = new Float64Array(V * d), k = params.negative, { window, rounds, rate } = params;
  const many = Math.min(65536, 64 * V + 4096), table = new Int32Array(many), pick = rng.fork('pairs'), order = Int32Array.from({ length: ids.length }, (_, i) => i), g = new Float64Array(d), keep = look ? thin(rounds * 4, 90) : null;
  for (let c = 0, at = 0, sum = 0; c < V; c++) { sum += noise[c]; while (at < many && (at + 0.5) / many < sum) table[at++] = c; if (c === V - 1) while (at < many) table[at++] = c; }
  const all = rounds * ids.length, of = rounds * 4, quarter = Math.max(1, Math.ceil(ids.length / 4));
  let loss = (1 + k) * Math.log(2), step = 0, seen = 0;
  const values = () => ({ loss, fit: s.fit });
  if (yield look ? { phase: 'start', step: 0, of, eq: 'objective', put: { k }, values: values(), say: opening(job), views: { ...paint.map(), matrix: paint.should(Math.log(k), 'PMI minus log k, the aim'), 'matrix:said': paint.said(C), tokens: paint.around(paint.sentence, Math.max(0, paint.sentence.indexOf(paint.mine)), window), flow: paint.flow(C, k) } } : { phase: 'start', step: 0, of, values: values() }) return s;
  for (let round = 0; round < rounds; round++) {
    pick.shuffle(order);
    for (let part = 0; part < 4; part++) {
      let sum = 0, pairs = 0;
      const to = Math.min(order.length, (part + 1) * quarter);
      for (let o = part * quarter; o < to; o++, seen++) {
        const x = ids[order[o]], pace = rate * Math.max(0.02, 1 - seen / all);
        for (let i = 0; i < x.length; i++) {
          const a = x[i] * d;
          for (let j = Math.max(0, i - window); j <= Math.min(x.length - 1, i + window); j++) {
            if (j === i) continue;
            g.fill(0);
            for (let m = 0; m <= k; m++) {
              const c = m ? table[pick.int(many)] : x[j], b = c * d;
              if (m && c === x[j]) continue;
              let v = 0;
              for (let q = 0; q < d; q++) v += U[a + q] * C[b + q];
              const p = sigmoid(v), e = pace * ((m ? 0 : 1) - p);
              sum -= Math.log(Math.max(1e-300, m ? 1 - p : p));
              for (let q = 0; q < d; q++) { g[q] += e * C[b + q]; C[b + q] += e * U[a + q]; }
            }
            for (let q = 0; q < d; q++) U[a + q] += g[q];
            pairs++;
          }
        }
      }
      step++;
      if (pairs) loss = sum / pairs;
      if (!look) { s.fit = fitOf(T, U, C, d); if (yield { phase: 'pull', step, of, values: values() }) return s; continue; }
      if (!keep(step) && step !== of) { s.fit = fitOf(T, U, C, d); continue; }
      s.fit = fitOf(T, U, C, d);
      const view = paint.map(), x = paint.sentence, i = Math.max(0, x.indexOf(paint.mine)), drawn = paint.random(noise, k), flow = paint.flow(C, k);
      const c = x[i + 1] ?? x[i - 1], p = sigmoid(dot(vectorOf(s, x[i]), C.subarray(c * d, c * d + d), d));
      if (step <= 3) {
        if (yield { phase: 'window', step: step - 1, of, eq: 'objective', put: { k }, values: values(), say: `“${T.words[x[i]]}” stands beside “${T.words[c]}”: a true pair. ${k} words drawn by chance make wrong pairs.`, views: { tokens: paint.around(x, i, window, drawn) } }) return s;
      }
      if (yield step === of
        ? { phase: 'done', step, of, eq: 'optimum', put: { k }, values: values(), say: `The vectors are kept. u · v follows PMI with a correlation of ${say(s.fit)}. Nearest to “${paint.word}”: ${list3(view.bars)}.`, views: { ...view, 'matrix:said': paint.said(C), flow } }
        : { phase: 'pull', step, of, eq: 'update', put: { eta: say(rate * Math.max(0.02, 1 - seen / all)), p: say(p) }, values: values(), say: `Round ${say(seen / ids.length)} over the text, loss ${say(loss)}. “${T.words[x[i]]}” and “${T.words[c]}” are held for neighbours with ${say(100 * p)} %.`, views: { ...view, 'matrix:said': paint.said(C), tokens: paint.around(x, i, window, drawn), flow } }) return s;
    }
  }
  return s;
}

/** GloVe: u·v plus two fixed numbers should be the log of the count. Weighted squares, one pair after the other, AdaGrad. */
function* glove(job) {
  const { T, s, d, V, params, rng, look, paint } = job, { U } = s, { rounds } = params, rate = params.pace, pick = rng.fork('pairs'), m = T.col.length, row = new Int32Array(m), most = 20;
  const C = new Float64Array(V * d), bu = new Float64Array(V), bc = new Float64Array(V), su = new Float64Array(V * d).fill(1), sc = new Float64Array(V * d).fill(1), tu = new Float64Array(V).fill(1), tc = new Float64Array(V).fill(1);
  for (let i = 0; i < V * d; i++) C[i] = (pick.next() - 0.5) / d;
  for (let w = 0; w < V; w++) row.fill(w, T.from[w], T.from[w + 1]);
  const W = Float64Array.from(U), order = Int32Array.from({ length: m }, (_, i) => i), of = rounds, keep = look ? thin(of, 90) : null;
  let loss = 0;
  const both = () => { for (let i = 0; i < V * d; i++) U[i] = W[i] + C[i]; s.fit = fitOf(T, W, C, d, (w, c) => bu[w] + bc[c] - Math.log(T.sum[w] * T.noise[c])); };
  const values = () => ({ loss, fit: s.fit });
  for (let at = 0; at < m; at++) { const e = -Math.log(T.count[at]); loss += Math.min(1, (T.count[at] / most) ** EVEN) * e * e / m; }
  both();
  const said = () => ({ ...paint.said(C), title: 'u · v as it is now' });
  if (yield look ? { phase: 'start', step: 0, of, eq: 'glove', put: {}, values: values(), say: opening(job), views: { ...paint.map(), matrix: paint.counts(), 'matrix:said': said(), tokens: paint.around(paint.sentence, Math.max(0, paint.sentence.indexOf(paint.mine)), params.window) } } : { phase: 'start', step: 0, of, values: values() }) return s;
  for (let round = 1; round <= rounds; round++) {
    pick.shuffle(order);
    let total = 0;
    for (let o = 0; o < m; o++) {
      const at = order[o], w = row[at], c = T.col[at], a = w * d, b = c * d, f = Math.min(1, (T.count[at] / most) ** EVEN);
      let e = bu[w] + bc[c] - Math.log(T.count[at]);
      for (let q = 0; q < d; q++) e += W[a + q] * C[b + q];
      total += f * e * e;
      const g = f * e;
      for (let q = 0; q < d; q++) {
        const x = g * C[b + q], y = g * W[a + q];
        W[a + q] -= (rate * x) / Math.sqrt(su[a + q]); C[b + q] -= (rate * y) / Math.sqrt(sc[b + q]);
        su[a + q] += x * x; sc[b + q] += y * y;
      }
      bu[w] -= (rate * g) / Math.sqrt(tu[w]); bc[c] -= (rate * g) / Math.sqrt(tc[c]); tu[w] += g * g; tc[c] += g * g;
    }
    loss = total / m;
    both();
    if (!look) { if (yield { phase: 'fit', step: round, of, values: values() }) return s; continue; }
    if (!keep(round) && round !== of) continue;
    const view = paint.map(), over = round === of;
    if (yield { phase: over ? 'done' : 'fit', step: round, of, eq: 'glove', put: {}, values: values(), say: over ? `After ${round} rounds the weighted squared error is ${say(loss)}. Nearest to “${paint.word}”: ${list3(view.bars)}.` : `Round ${round} over ${m} counted pairs. The weighted squared error of the logs is ${say(loss)}.`, views: { ...view, 'matrix:said': said() } }) return s;
  }
  return s;
}

/** The matrix of positive PMI, taken apart: the greatest eigenvalues and their directions by repeated products. */
function* factorise(job) {
  const { T, s, d, V, params, rng, look, paint } = job, b = Math.min(V, d + 10), from = new Int32Array(V + 1), col = [], val = [], pick = rng.fork('pairs'), of = params.turns;
  // PMI with the evened share of the neighbour is not quite symmetric: the mean of both directions is, and it has one set of directions
  const at2 = new Map();
  let most = -Infinity, less = params.shift;
  for (let w = 0; w < V; w++) for (let at = T.from[w]; at < T.from[w + 1]; at++) { const v = pmiAt(T, w, at); at2.set(w * V + T.col[at], v); most = Math.max(most, v); }
  while (less > 1 && most <= Math.log(less)) less--;      // a tiny text: take away less, so that some pairs are left
  const shift = Math.log(less);
  for (const [at, v] of at2) at2.set(at, v - shift);
  let size = 0;
  for (let w = 0; w < V; w++) { for (let at = T.from[w]; at < T.from[w + 1]; at++) { const c = T.col[at], v = (Math.max(0, at2.get(w * V + c)) + Math.max(0, at2.get(c * V + w))) / 2; if (v > 0) { col.push(c); val.push(v); size += v * v; } } from[w + 1] = col.length; }
  if (!size) throw fail(`No pair of words stands together more often than by chance. Take more text.`);
  const times = (Q) => { const Y = new Float64Array(V * b); for (let w = 0; w < V; w++) for (let at = from[w]; at < from[w + 1]; at++) { const c = col[at] * b, v = val[at]; for (let q = 0; q < b; q++) Y[w * b + q] += v * Q[c + q]; } return Y; };
  const C = new Float64Array(V * d);
  let Q = upright(Float64Array.from({ length: V * b }, () => pick.normal()), V, b, pick), held = 0, before = -1, top = null;
  const values = () => ({ loss: 1 - held, fit: s.fit });
  /** The best directions inside Q: eigenvectors of QᵀAQ. Sorted by size, the sign so that the greatest entry is positive. */
  const read = (Y) => {
    const S = new Float64Array(b * b);
    for (let w = 0; w < V; w++) for (let i = 0; i < b; i++) for (let j = 0; j < b; j++) S[i * b + j] += Q[w * b + i] * Y[w * b + j];
    for (let i = 0; i < b; i++) for (let j = 0; j < i; j++) S[i * b + j] = S[j * b + i] = (S[i * b + j] + S[j * b + i]) / 2;
    const { values: l, vectors } = eigSym(S, b), best = Array.from(l, (_, i) => i).sort((i, j) => Math.abs(l[j]) - Math.abs(l[i])).slice(0, d);
    top = Float64Array.from(best, (i) => l[i]);
    held = top.reduce((a, v) => a + v * v, 0) / size;
    best.forEach((i, e) => {
      const r = Math.sqrt(Math.abs(l[i]));
      let high = 0;
      for (let w = 0; w < V; w++) { let v = 0; for (let j = 0; j < b; j++) v += Q[w * b + j] * vectors[i * b + j]; s.U[w * d + e] = v * r; if (Math.abs(v) > Math.abs(high) + 1e-12) high = v; }
      for (let w = 0; w < V; w++) { const v = high < 0 ? -s.U[w * d + e] : s.U[w * d + e]; s.U[w * d + e] = v; C[w * d + e] = l[i] < 0 ? -v : v; }
    });
    s.fit = fitOf(T, s.U, C, d);
    s.sizes = Array.from(top, Math.abs);
  };
  let Y = times(Q);
  read(Y);
  if (yield look ? { phase: 'start', step: 0, of, eq: 'pmi', put: {}, values: values(), say: opening(job), views: { ...paint.map(), matrix: paint.counts(), 'matrix:said': paint.said(C), tokens: paint.around(paint.sentence, Math.max(0, paint.sentence.indexOf(paint.mine)), params.window) } } : { phase: 'start', step: 0, of, values: values() }) return s;
  if (look && (yield { phase: 'weigh', step: 0, of, eq: 'pmi', put: {}, values: values(), say: `Counts become PMI: how much more often than by chance two words meet. ${val.length} of ${V * V} places are above 0${less > 1 ? ` after log ${less} is taken away` : ''}.`, views: { matrix: paint.should(shift, less > 1 ? 'PMI minus the shift' : 'PMI of the same pairs') } })) return s;
  for (let turn = 1; turn <= of; turn++) {
    Q = upright(Y, V, b, pick); Y = times(Q); read(Y);
    const over = turn === of || Math.abs(held - before) < 1e-15;
    before = held;
    if (look) {
      const view = paint.map();
      if (yield { phase: over ? 'done' : 'turn', step: turn, of, eq: over ? 'split' : 'turn', put: over ? { d } : {}, values: values(), say: over ? `${d} directions keep ${say(100 * held)} % of the squared matrix. Nearest to “${paint.word}”: ${list3(view.bars)}.` : `Turn ${turn}: the matrix pulls ${b} directions towards its longest axes. The longest has size ${say(Math.abs(top[0]))}, ${say(100 * held)} % is kept.`, views: { ...view, 'matrix:said': paint.said(C) } }) return s;
    } else if (yield { phase: over ? 'done' : 'turn', step: turn, of, values: values() }) return s;
    if (over) break;
  }
  return s;
}
/** The columns of Y made to stand at right angles, each of length 1 (Gram-Schmidt, twice). A column that vanishes is drawn anew. */
function upright(Y, n, b, rng) {
  const Q = Float64Array.from(Y);
  for (let j = 0; j < b; j++) for (let pass = 0, tries = 0; pass < 2; pass++) {
    let start = 0, end = 0;
    for (let w = 0; w < n; w++) start += Q[w * b + j] ** 2;
    for (let i = 0; i < j; i++) { let v = 0; for (let w = 0; w < n; w++) v += Q[w * b + i] * Q[w * b + j]; for (let w = 0; w < n; w++) Q[w * b + j] -= v * Q[w * b + i]; }
    for (let w = 0; w < n; w++) end += Q[w * b + j] ** 2;
    if (!(end > 1e-24 * (start || 1)) && tries++ < 5) { for (let w = 0; w < n; w++) Q[w * b + j] = rng.normal(); pass = -1; continue; }
    const r = 1 / Math.sqrt(end);
    for (let w = 0; w < n; w++) Q[w * b + j] *= r;
  }
  return Q;
}
const WAYS = { skipgram: skipGram, glove, matrix: factorise };

/* ── Rows and their words, after the training ── */
/** The vector of the word in each row; in a text of letters that of the word around the letter. Unknown words get zeros. */
function space(s, X, n) {
  const out = new Float64Array(n * s.d), place = new Map(s.words.map((w, i) => [w, i])), put = (row, word) => { const w = place.get(word); if (w !== undefined) out.set(vectorOf(s, w), row * s.d); };
  if (!s.letters) { for (let i = 0; i < n; i++) put(i, s.names ? s.names[X[i]] : `number ${Math.round(X[i])}`); return out; }
  const text = Array.from({ length: n }, (_, i) => s.letters[X[i]] ?? ' ').join('').toLowerCase();
  for (const m of text.matchAll(WORD)) for (let i = 0; i < m[0].length; i++) put(m.index + i, m[0].replace(/^'+|'+$/g, ''));
  return out;
}

const wordField = (id, label, def) => ({ id, label, kind: 'text', most: 24, def, say: 'Any word of the text.' });
/** Words that occur often and mean something: the long ones, the most frequent first. */
const common = (s) => s.words.filter((w) => w.length > 4);

export default {
  slug: 'word-embeddings',
  task: 'reduction',
  needs: { y: 'none', rows: [8, 200000], features: [1, 1] },
  split: 'none',
  whole: true,
  params: [
    { id: 'word', label: 'Word to watch', kind: 'text', most: 24, def: 'king', say: 'Its neighbours are shown while the vectors grow.' },
    { id: 'width', label: 'Numbers for a word', sign: 'd', kind: 'whole', min: 2, max: 100, step: 1, def: 24, say: 'The length of every vector.' },
    { id: 'window', label: 'Window', sign: 'm', kind: 'whole', min: 1, max: 10, step: 1, def: 2, say: 'How many places to the left and right count as neighbours.' },
    { id: 'least', label: 'Least count', kind: 'whole', min: 1, max: 20, step: 1, def: 3, say: 'Words that occur less often get no vector.' },
    { id: 'negative', label: 'Wrong pairs', sign: 'k', kind: 'whole', min: 1, max: 20, step: 1, def: 5, ways: ['skipgram'], say: 'How many words drawn by chance are pushed away for every true pair.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.001, max: 0.5, step: 0.001, def: 0.05, log: true, ways: ['skipgram'], say: 'Falls in a straight line to 2 % of this.' },
    { id: 'pace', label: 'Learning rate of AdaGrad', sign: '\\eta', kind: 'number', min: 0.001, max: 0.5, step: 0.001, def: 0.05, log: true, ways: ['glove'], say: 'The step of a number gets shorter the more it has moved.' },
    { id: 'rounds', label: 'Rounds', kind: 'whole', min: 1, max: 200, step: 1, def: 20, ways: ['skipgram', 'glove'], say: 'How many times all pairs are seen.' },
    { id: 'shift', label: 'Taken away', sign: 'k', kind: 'whole', min: 1, max: 10, step: 1, def: 1, ways: ['matrix'], say: 'Log of this is subtracted from every PMI, like k wrong pairs do.' },
    { id: 'turns', label: 'Most turns', kind: 'whole', min: 1, max: 300, step: 1, def: 60, ways: ['matrix'], say: 'The search for the directions ends here at the latest.' },
  ],
  ways: [
    { id: 'skipgram', label: 'Skip-gram', say: 'Guess whether two words stand together, pair after pair.' },
    { id: 'glove', label: 'GloVe', say: 'Count all pairs first, then fit the logs of the counts.' },
    { id: 'matrix', label: 'Matrix of counts', say: 'Count, weigh against chance, and take the matrix apart.' },
  ],
  where: ['browser', 'server', 'gpu'],
  cost({ n, classes, params, way, look }) {
    // Counted on the two texts of this site. With up to 64 different signs a text comes letter by letter: six rows for a word, and fewer of its words occur often enough.
    const { width, window: m, least, negative, rounds, turns } = params, letters = classes > 0 && classes <= 64, x = n / least;
    const V = Math.max(4, Math.min(MOST, letters ? (n / (75 + n / 2700)) * (3 / least) ** 1.4 : Math.min(classes || MOST, x / 3))), d = Math.min(width, V), b = Math.min(V, d + 10);
    const pairs = 2 * m * n * (letters ? (0.165 * x) / (x + 2500) : (0.84 * x) / (x + 60) / (1 + 0.1 * m)), cells = 1 / (1 / (0.7 * pairs) + 1 / ((letters ? 0.3 : 0.1) * V * V)), shown = (k) => (look ? Math.min(90, k) * V : 0);
    const ops = {
      skipgram: () => 1.5e7 + rounds * (pairs * (1 + negative) * (45 + 3.2 * d) + 10 * cells * (d + 10)) + shown(4 * rounds) * 143 * 3.5 * (d + 8),
      glove: () => rounds * cells * (34 + 10 * d) + shown(rounds) * 120 * d,
      matrix: () => Math.min(turns, 60 + V / 3) * (4 * cells * b + 4.3 * V * b * b + 4.3 * b ** 3) + shown(turns) * 120 * d,
    }[way]();
    return { ops: ops + 400 * pairs + 600 * n + 1.5e7, bytes: 2.3e7 + 250 * n + 300 * cells + 8 * V * (8 * d + 4 * b) + (look ? 2e7 : 0) };
  },
  grads({ rng, params }) {
    const T = countPairs(cut('the cat eats fish . the dog eats meat . a cat sees the dog . the fish sees a cat .'.split(' '), false), { least: 1, window: 2 }), d = 3, size = T.V * d;
    return [{
      name: 'expected loss of skip-gram, by all vectors', start: Float64Array.from({ length: 2 * size }, () => rng.normal()),
      f: (x, grad) => { grad.fill(0); return lossOfAll(T, x.subarray(0, size), x.subarray(size), d, params.negative, grad.subarray(0, size), grad.subarray(size)); },
    }];
  },
  train,
  predict(s, X, n) { const P = planeOf(s.U, s.V, s.d), Z = space(s, X, n); return Float64Array.from({ length: n }, (_, i) => spotOf(P, Z, i * s.d)[0]); },
  space,
  score: (s) => ({ fit: s.fit }),
  scoreNames: { fit: { label: 'Correlation of u · v with PMI', better: 'up', form: 'number' } },
  ask: [
    { id: 'near', title: 'Neighbours of a word', say: 'The words whose vectors point most nearly the same way.', fields: [wordField('word', 'Word', 'king')],
      answer(s, { word }) {
        const w = word.trim().toLowerCase(), known = s.words.includes(w), other = common(s)[0] ?? s.words[0], list = near(s, known ? w : other);
        return { text: known ? `Nearest to “${w}”.` : `“${w}” is not among the ${s.V} words that were learned. Here are the neighbours of “${other}”.`, views: { bars: { title: 'Cosine', items: list.map(({ word: label, value }) => ({ label, value, tone: 'c' })), limit: 1 } } };
      } },
    { id: 'solve', title: 'Calculate with words', say: 'The first word is to the second as the third is to what?', fields: [wordField('a', 'First', 'man'), wordField('b', 'Second', 'woman'), wordField('c', 'Third', 'king')],
      answer(s, { a, b, c }) {
        const [x, y, z] = [a, b, c].map((v) => v.trim().toLowerCase()), list = solve(s, x, y, z), lost = [x, y, z].filter((v) => !s.words.includes(v));
        return list ? { text: `${y} − ${x} + ${z} lies nearest to “${list[0].word}”.`, views: { bars: { title: 'Cosine', items: list.map(({ word: label, value }) => ({ label, value, tone: 'b' })), limit: 1 } } } : { text: `${lost.map((v) => `“${v}”`).join(' and ')} ${lost.length > 1 ? 'are' : 'is'} not among the ${s.V} words that were learned. This text has ${common(s).slice(0, 6).map((v) => `“${v}”`).join(', ')} and others.` };
      } },
  ],
  save: ({ words, V, d, U, fit, letters, names, sizes }) => ({ words, d, vectors: Array.from({ length: V }, (_, w) => Array.from(U.subarray(w * d, w * d + d))), fit, ...(sizes ? { sizes } : {}), ...(letters ? { letters } : names ? { names } : {}) }),
  load: ({ words, d, vectors, fit, letters = null, names = null, sizes }) => ({ words, V: words.length, d, U: Float64Array.from(vectors.flat()), fit, letters, names: names ?? letters, ...(sizes ? { sizes } : {}) }),
};
