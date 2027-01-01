// Markov chain: what comes next depends only on the last few signs. It counts what followed what, turns the counts into chances, and
// walks. Four ways to the chances: plain counting, counting with a start value, all orders mixed, and descent down the slope.
import { rk4, say, sayPair, thin } from '../../core/fit.js';

const MOST = 24;                                         // states that a picture shows
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ','), inBits = (v, digits) => { const t = say(v, digits); return `${t} ${t === '1' ? 'bit' : 'bits'}`; };

/* ── All runs of up to m + 1 signs as one tree: the path from the root spells them, each node knows how often it was seen ── */
class Runs {
  constructor(S) {
    this.S = S; this.size = 1;
    for (const k of ['parent', 'sign', 'count', 'total', 'kinds', 'first', 'next', 'depth']) this[k] = new Int32Array(1024);
    this.first[0] = -1; this.next[0] = -1; this.parent[0] = -1; this.sign[0] = -1;
    this.slots = new Int32Array(4096);
  }
  place(node, s) {
    const mask = this.slots.length - 1;
    let h = Math.imul(node + 1, 0x9e3779b1) ^ Math.imul(s + 1, 0x85ebca6b);
    h = (h ^ (h >>> 15)) & mask;
    for (let at = this.slots[h]; at; at = this.slots[h = (h + 1) & mask]) if (this.parent[at] === node && this.sign[at] === s) break;
    return h;
  }
  /** the node of this run with one more sign, or -1 */
  child(node, s) { return this.slots[this.place(node, s)] || -1; }
  add(node, s, times = 1) {
    let h = this.place(node, s), at = this.slots[h];
    if (!at) {
      if (this.size === this.count.length) for (const k of ['parent', 'sign', 'count', 'total', 'kinds', 'first', 'next', 'depth']) { const old = this[k]; this[k] = new Int32Array(old.length * 2); this[k].set(old); }
      if (this.size * 2 > this.slots.length) { this.slots = new Int32Array(this.slots.length * 2); for (let i = 1; i < this.size; i++) this.slots[this.place(this.parent[i], this.sign[i])] = i; h = this.place(node, s); }
      at = this.size++; this.slots[h] = at;
      this.parent[at] = node; this.sign[at] = s; this.first[at] = -1; this.next[at] = this.first[node]; this.first[node] = at; this.kinds[node]++; this.depth[at] = this.depth[node] + 1;
    }
    this.count[at] += times; this.total[node] += times;
    return at;
  }
  /** the signs on the way from the root to a node */
  spell(node) { const out = []; for (; node > 0; node = this.parent[node]) out.unshift(this.sign[node]); return out; }
}

/* ── Where the walk stands: act[j] is the node of the last j signs, or -1 when they were never seen together ── */
const fresh = (m) => { const act = new Int32Array(m + 1).fill(-1); act[0] = 0; return { act, long: 0 }; };
function go(T, h, s) {
  const { act } = h;
  for (let j = act.length - 2; j >= 0; j--) act[j + 1] = act[j] < 0 || s < 0 ? -1 : T.child(act[j], s);
  h.long = Math.min(h.long + 1, act.length - 1);
}
/** Counts one sign after all its contexts. from: only contexts of at least this length. */
function learn(T, h, s, from = 0) {
  const { act } = h, m = act.length - 1;
  if (act[m] >= 0 && m >= from) T.add(act[m], s);
  for (let j = m - 1; j >= 0; j--) act[j + 1] = act[j] < 0 ? -1 : j >= from ? T.add(act[j], s) : T.child(act[j], s);
  h.long = Math.min(h.long + 1, m);
}

/** The chance of sign s after the history h, in the way of this state. */
function chance({ T, S, way, alpha, p }, h, s) {
  const { act, long } = h, m = act.length - 1;
  if (way === 'mix') {
    let v = 1 / S;
    for (let j = 0; j <= m; j++) { const c = act[j]; if (c < 0 || !T.total[c]) break; const k = T.child(c, s); v = ((k < 0 ? 0 : T.count[k]) + T.kinds[c] * v) / (T.total[c] + T.kinds[c]); }
    return v;
  }
  const c = act[long], total = c < 0 ? 0 : T.total[c], k = total ? T.child(c, s) : -1, seen = k < 0 ? 0 : T.count[k];
  if (way === 'smooth') return (seen + alpha) / (total + alpha * S);
  if (way === 'descent' && p && long === m) return k < 0 ? 0 : p[k];
  return total ? seen / total : 0;
}
/** The chances of all signs at once. `near`: a context that was never seen is made shorter until it was (the walk needs that). */
function chances(state, h, near = false, out = new Float64Array(state.S)) {
  const { T, S, way, alpha, p } = state, { act, long } = h, m = act.length - 1;
  if (way === 'mix') {
    out.fill(1 / S);
    for (let j = 0; j <= m; j++) {
      const c = act[j];
      if (c < 0 || !T.total[c]) break;
      const rest = T.kinds[c] / (T.total[c] + T.kinds[c]), one = 1 / (T.total[c] + T.kinds[c]);
      for (let s = 0; s < S; s++) out[s] *= rest;
      for (let k = T.first[c]; k >= 0; k = T.next[k]) out[T.sign[k]] += T.count[k] * one;
    }
    return out;
  }
  let j = long;
  while (near && way !== 'smooth' && j > 0 && (act[j] < 0 || !T.total[act[j]])) j--;
  const c = act[j], total = c < 0 ? 0 : T.total[c];
  out.fill(way === 'smooth' ? alpha / (total + alpha * S) : 0);
  if (total) for (let k = T.first[c]; k >= 0; k = T.next[k]) out[T.sign[k]] = way === 'smooth' ? (T.count[k] + alpha) / (total + alpha * S) : way === 'descent' && p && j === m ? p[k] : T.count[k] / total;
  return out;
}
/** p^(1/T), brought back to the sum 1 */
function warm(p, temperature) {
  let top = 0, sum = 0;
  for (const v of p) if (v > top) top = v;
  const out = Float64Array.from(p, (v) => (v > 0 ? Math.exp(Math.log(v / top) / temperature) : 0));
  for (const v of out) sum += v;
  for (let s = 0; s < out.length; s++) out[s] /= sum;
  return out;
}
const greatest = (p) => { let at = 0; for (let s = 1; s < p.length; s++) if (p[s] > p[at]) at = s; return at; };

/* ── The signs: letters, kinds of letters, or words ── */
const WORD = /[\p{L}\p{N}']/u, VOWEL = /[aeiouàáâäèéêëìíîïòóôöùúûü]/i;
/** What the numbers of the column stand for. */
function alphabetOf(X, n, data) {
  const classes = data?.columns?.[0]?.classes, fits = classes?.length && X.every((v) => Number.isInteger(v) && v >= 0 && v < classes.length);
  const ids = fits ? Float64Array.from(classes, (_, i) => i) : Float64Array.from(new Set(X)).sort(), names = fits ? classes.map(String) : Array.from(ids, (v) => say(v, 5));
  const text = !!fits && classes.every((c) => Array.from(String(c)).length === 1) && classes.includes(' ') && classes.some((c) => /\p{L}/u.test(c));
  return { ids, letters: names, text };
}
const codes = (ids) => new Map(Array.from(ids, (v, i) => [v, i]));
/** Letters into words and marks: { text, at: the letter a token begins with }. */
function wordsOf(letters, list) {
  const out = [], begin = [];
  let word = '';
  list.forEach((s, i) => {
    const c = s < 0 ? '?' : letters[s];
    if (WORD.test(c)) { if (!word) begin.push(i); word += c; return; }
    if (word) { out.push(word); word = ''; }
    if (c !== ' ') { out.push(c); begin.push(i); }
  });
  if (word) out.push(word);
  return { words: out, begin };
}
/** The column as places in `names`; -1 for a sign that is not known. */
function signsOf(state, X, n) {
  const own = state.code, list = Int32Array.from({ length: n }, (_, i) => own.get(X[i]) ?? -1);
  if (state.unit === 'sign') return list;
  if (state.unit === 'kind') return Int32Array.from(list, (s) => (s < 0 ? -1 : state.kindOf[s]));
  return Int32Array.from(wordsOf(state.letters, list).words, (w) => state.place.get(w) ?? -1);
}
const KINDS = ['vowel', 'consonant', 'gap'], kindOf = (c) => (VOWEL.test(c) ? 0 : /\p{L}/u.test(c) ? 1 : 2);

/** Everything that follows from names and counts alone, for a new state and for a loaded one. */
function dress(state) {
  const { letters, unit, T } = state;
  state.code = codes(state.ids); state.place = new Map(state.names.map((w, i) => [w, i]));
  if (unit === 'kind') state.kindOf = letters.map(kindOf);
  if (unit === 'word') {                                 // how often each beginning of a word goes on with which letter
    const count = new Map(), add = (a, c, by) => { const m = count.get(a) ?? new Map(); m.set(c, (m.get(c) ?? 0) + by); count.set(a, m); };
    for (let k = T.first[0]; k >= 0; k = T.next[k]) { const w = state.names[T.sign[k]]; for (let i = 0; i <= w.length; i++) add(w.slice(0, i), w[i] ?? ' ', T.count[k]); }
    state.ahead = new Map(Array.from(count, ([a, m]) => [a, [...m].sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1))[0][0]]));
  }
  return state;
}

/* ── The chain of the last sign alone, as p ↦ p·P: counts with a weight for each row, and a rest that is spread the same way for all ── */
function lastSign({ T, S, way, alpha, p, m }) {
  const keep = new Float64Array(S), rest = new Float64Array(S), base = new Float64Array(S).fill(1 / S), node = new Int32Array(S).fill(-1), learned = way === 'descent' && p && m === 1;
  for (let k = T.first[0]; k >= 0; k = T.next[k]) node[T.sign[k]] = k;
  if (way === 'mix') for (let s = 0; s < S; s++) base[s] = ((node[s] < 0 ? 0 : T.count[node[s]]) + T.kinds[0] / S) / (T.total[0] + T.kinds[0]);
  for (let s = 0; s < S; s++) {
    const total = node[s] < 0 ? 0 : T.total[node[s]], kinds = node[s] < 0 ? 0 : T.kinds[node[s]], add = way === 'smooth' ? alpha * S : way === 'mix' ? kinds || 1 : 0;
    keep[s] = total + add > 0 ? 1 / (total + add) : 0; rest[s] = add * keep[s];
  }
  const times = (a, out) => {
    out.fill(0);
    let over = 0;
    for (let s = 0; s < S; s++) {
      if (!a[s]) continue;
      if (!keep[s]) { out[s] += a[s]; continue; }        // never seen, never left
      over += a[s] * rest[s];
      if (node[s] >= 0) for (let k = T.first[node[s]]; k >= 0; k = T.next[k]) out[T.sign[k]] += a[s] * (learned ? p[k] : T.count[k] * keep[s]);
    }
    for (let s = 0; s < S; s++) out[s] += over * base[s];
    return out;
  };
  return { times, row: (s) => { const a = new Float64Array(S); a[s] = 1; return times(a, new Float64Array(S)); } };
}
/** The shares that no step changes: π = π·P. Half steps, so that a chain which goes in circles comes to rest too. */
function steadyOf(state, chain) {
  const { T, S } = state, next = new Float64Array(S);
  let pi = new Float64Array(S);
  for (let k = T.first[0]; k >= 0; k = T.next[k]) pi[T.sign[k]] = T.count[k] / T.total[0];
  for (let round = 0; round < 3000; round++) {
    chain.times(pi, next);
    let far = 0, sum = 0;
    for (let s = 0; s < S; s++) { far = Math.max(far, Math.abs(next[s] - pi[s])); pi[s] = (pi[s] + next[s]) / 2; sum += pi[s]; }
    for (let s = 0; s < S; s++) pi[s] /= sum;
    if (far < 1e-16) break;
  }
  return pi;
}
const apart = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / 2; };

/* ── Descent: one number z for every pair that occurs, p = softmax(z) in each context ── */
/** Mean over the contexts of the cross-entropy between what followed (f) and p, and its slope f ↦ p − f. rows: [from, to) of each context. */
function slopeAt(z, f, rows, p, grad = null) {
  let sum = 0;
  for (let r = 0; r + 1 < rows.length; r++) {
    const from = rows[r], to = rows[r + 1];
    let top = -Infinity, all = 0;
    for (let k = from; k < to; k++) if (z[k] > top) top = z[k];
    for (let k = from; k < to; k++) { p[k] = Math.exp(z[k] - top); all += p[k]; }
    for (let k = from; k < to; k++) { p[k] /= all; sum -= f[k] * (z[k] - top - Math.log(all)); if (grad) grad[k] = p[k] - f[k]; }
  }
  return sum;
}
function pairsOf(T, m) {
  const nodes = [], rows = [0], f = [], weight = [];
  for (let c = 0; c < T.size; c++) {
    if (T.depth[c] !== m || !T.total[c]) continue;
    for (let k = T.first[c]; k >= 0; k = T.next[k]) { nodes.push(k); f.push(T.count[k] / T.total[c]); weight.push(T.total[c] / T.total[0]); }
    rows.push(nodes.length);
  }
  return { nodes: Int32Array.from(nodes), rows: Int32Array.from(rows), f: Float64Array.from(f), weight: Float64Array.from(weight) };
}

/* ── The pictures ── */
function painter({ state, seq, m, temperature }) {
  const { names, S, unit } = state, many2 = unit === 'word', title = unit === 'sign' && !names.includes(' ') ? 'The sequence' : 'The text';
  const face = (s) => (names[s] === ' ' ? '·' : names[s] === '\n' ? '↵' : names[s]), said = (s) => (names[s] === ' ' ? 'a space' : names[s] === '\n' ? 'a line break' : `“${names[s].slice(0, 18)}”`);
  const join = (list) => list.map(face).join(many2 || names.some((w) => w.length > 1) ? ' ' : ''), tail = (list, most) => { let some = list; while (some.length > 1 && join(some).length > most) some = some.slice(1); return some; };   // whole signs only
  const quote = (list, most = 40) => { const some = tail(list, most); return some.length < list.length ? `“… ${join(some).slice(0, most)}”` : list.length === 1 ? said(list[0]) : `“${join(list).slice(0, most)}”`; }, after = (list) => `After ${quote(list, 20)}`;
  const size = new Float64Array(S);
  for (const s of seq) size[s]++;
  const top = Array.from({ length: S }, (_, s) => s).filter((s) => size[s]).sort((a, b) => size[b] - size[a] || a - b).slice(0, MOST), shown = new Set(top);
  // a first look at the whole text: which contexts are the most frequent ones
  const whole = new Runs(S), h = fresh(m);
  for (const s of seq) learn(whole, h, s);
  const runs = [];
  for (let c = 1; c < whole.size; c++) if (whole.depth[c] === m && whole.total[c]) runs.push([whole.total[c], c]);
  const contexts = runs.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, m === 1 ? MOST : 20).map(([, c]) => whole.spell(c));
  const ring = top.slice().sort((a, b) => a - b), turn = (i) => (Math.PI * 2 * i) / ring.length - Math.PI / 2;
  const nodes = ring.map((s, i) => ({ id: s, x: Math.cos(turn(i)), y: -Math.sin(turn(i)), label: face(s), value: size[s] / seq.length }));
  const walkTo = (list) => { const at = fresh(m); for (const s of list) go(state.T, at, s); return at; };
  const view = {
    face, said, quote, after, contexts, near: (s) => (shown.has(s) ? [s] : []), column: (s) => top.indexOf(s),
    /** the chances after a context as bars, the greatest first */
    bars(p, title) { return { title, limit: 1, items: Array.from({ length: S }, (_, s) => s).sort((a, b) => p[b] - p[a] || a - b).slice(0, 10).map((s) => ({ label: names[s] === ' ' ? 'space' : names[s] === '\n' ? 'line break' : names[s].slice(0, 24), value: p[s], tone: 'a' })) }; },
    matrix(whole2 = false) {
      const values = new Float32Array(contexts.length * top.length);
      contexts.forEach((list, r) => { const p = chances(state, walkTo(list)); top.forEach((s, c) => { values[r * top.length + c] = p[s]; }); });
      return { values, ...(whole2 ? { title: 'From the row to the column', rows: contexts.length, cols: top.length, tone: 'one-sided', rowNames: contexts.map((l) => join(l)), colNames: top.map(face) } : {}) };
    },
    row: (list) => { const key = list.join(), r = contexts.findIndex((l) => l.join() === key); return r < 0 ? null : r; },
    graph(whole2 = false) {
      const edges = [], chain = fresh(1);
      for (const a of ring) {
        go(state.T, chain, a);
        const c = state.T.child(0, a), total = c < 0 ? 0 : state.T.total[c];
        if (!total) continue;
        const next = [];
        for (let k = state.T.first[c]; k >= 0; k = state.T.next[k]) if (shown.has(state.T.sign[k])) next.push([state.T.count[k] / total, state.T.sign[k]]);
        for (const [v, b] of next.sort((x, y) => y[0] - x[0] || x[1] - y[1]).slice(0, S <= 6 ? 6 : 3)) if (v >= 0.04) edges.push([a, b, v]);
      }
      return { edges, ...(whole2 ? { title: 'Ways from sign to sign', nodes } : {}) };
    },
    /** a stretch of the text, with the context and the next sign marked */
    stretch(at) {
      const wide = many2 ? 36 : 120, from = Math.max(0, Math.min(seq.length - wide, at - Math.floor(wide * 0.7))), rows = [], items = [];
      for (let i = from; i < Math.min(seq.length, from + wide); i++) {
        items.push({ text: face(seq[i]), tone: i === at ? 'main' : i < at && i >= at - m ? 'a' : i < at ? 'b' : 'quiet' });
        if (names[seq[i]] === '\n' || items.length >= (many2 ? 12 : names.includes('\n') ? 60 : 40)) rows.push({ items: items.splice(0) });
      }
      if (items.length) rows.push({ items });
      return { title, rows };
    },
    written(start, list, values) {
      return { title, rows: [{ label: 'start', items: start.map((s) => ({ text: face(s), tone: 'quiet' })) }, ...linesOf(state, list, values, true)] };
    },
    warmed: (p) => warm(p, temperature),
  };
  return view;
}

/** What was written, in lines. Letters that make a finished word become one piece, with their typical chance. */
function linesOf({ names, unit }, list, values, mark = false) {
  const single = names.every((w) => Array.from(w).length === 1), words = unit === 'sign' && single && names.includes(' '), rows = [], items = [], most = words ? 30 : single ? 40 : 12, face = (s) => (names[s] === ' ' ? '·' : names[s] === '\n' ? '↵' : names[s]);
  let open = [];
  const push = (text, value) => { items.push({ text, value }); if (items.length >= most) rows.push({ items: items.splice(0) }); };
  const close = (whole) => { if (!open.length) return; if (whole) push(open.map((i) => names[list[i]]).join(''), Math.exp(open.reduce((a, i) => a + Math.log(values[i]), 0) / open.length)); else for (const i of open) items.push({ text: face(list[i]), value: values[i] }); open = []; };
  list.forEach((s, i) => {
    if (words && names[s] !== ' ' && names[s] !== '\n') { open.push(i); return; }
    close(true);
    if (!words || i === list.length - 1) items.push({ text: face(s), value: values[i] });
    if (names[s] === '\n' || items.length >= most) { if (items.length) rows.push({ items: items.splice(0) }); }
  });
  close(!mark);
  if (items.length) rows.push({ items });
  if (mark && rows.length) rows.at(-1).items.at(-1).tone = 'main';
  return rows;
}

/* ── The training ── */
function* train({ X, n, params, way, rng, look, data }) {
  const base = alphabetOf(X, n, data), unit = base.text ? params.unit : 'sign', { alpha, temperature, length, rate, rounds } = params;
  const state = { way, unit, alpha, m: 1, ids: base.ids, letters: base.letters, names: base.letters, T: null, p: null, steady: null };
  state.code = codes(state.ids);
  if (unit === 'kind') { state.names = KINDS; state.kindOf = base.letters.map(kindOf); }
  if (unit === 'word') { const { words } = wordsOf(base.letters, Array.from(X, (v) => state.code.get(v))); state.names = [...new Set(words)].sort(); state.place = new Map(state.names.map((w, i) => [w, i])); }
  if (unit === 'kind') { const own = new Float64Array(base.letters.length), all = new Float64Array(3); for (let i = 0; i < n; i++) { const s = state.code.get(X[i]); own[s]++; all[state.kindOf[s]]++; } state.share = own.map((c, s) => c / (all[state.kindOf[s]] || 1)); }
  let seq = signsOf(state, X, n);
  if (!seq.length) seq = Int32Array.of(0);
  const N = seq.length, S = state.S = state.names.length, m = state.m = Math.max(1, Math.min(params.order, N - 1)), T = state.T = new Runs(S), h = fresh(m), even = Math.log2(S);
  const paint = look ? painter({ state, seq, m, temperature }) : null, what = { sign: base.text ? 'letter' : 'sign', kind: 'sign', word: 'word' }[unit], top = look ? paint.contexts[0] : null;

  /* where the reading stops for a moment */
  const stops = [];
  if (look) { for (let i = 1; i <= Math.min(6, N); i++) stops.push(i); if (N > 6) for (let i = 1; i <= 30; i++) { const t = Math.round(6 * (N / 6) ** (i / 30)); if (t > stops.at(-1)) stops.push(t); } if (stops.at(-1) !== N) stops.push(N); } else for (let t = 65536; t < N + 65536; t += 65536) stops.push(Math.min(N, t));
  const R = stops.length, D = way === 'descent' ? rounds : 0, K = look ? 20 : 0, singles = Math.min(10, length), groups = look ? Math.min(40, length - singles) : 0, of = R + 1 + D + K + singles + groups + 1;
  let loss = even, over = false;
  const finish = () => { if (!T.total[0]) learn(T, fresh(m), seq[0]); state.chain = lastSign(state); state.steady ??= steadyOf(state, state.chain); return dress(state); };

  if (look) {
    over = yield {
      phase: 'start', step: 0, of, eq: 'rule', put: { S, m }, values: { loss },
      say: `${many(N)} ${what}s, taken from a list of ${many(S)}. If all of the list were equally likely, each would be a surprise of ${inBits(even)}.`,
      views: { tokens: paint.stretch(0), graph: paint.graph(true), matrix: paint.matrix(true), bars: paint.bars(new Float64Array(S).fill(1 / S), 'Before reading: all alike'), series: { title: 'Shares after a time t', x: [0, 10], span: [0, 10], range: [0, 1], lines: [{ label: paint.face(top[0]), y: [1], tone: 'a' }], axes: { x: 'signs passed, drawn after the counting', y: 'share' } } },
    };
  } else over = yield { phase: 'start', step: 0, of, values: { loss } };

  /* read and count. The surprise of each sign is taken before it is counted, always with the mixed orders */
  const judge = { T, S, way: 'mix' };
  let t = 0;
  for (let b = 0; b < R && !over; b++) {
    let bits = 0;
    const from = t, text = look ? seq.slice(Math.max(0, stops[b] - 1 - m), stops[b] - 1) : null;
    for (; t < stops[b]; t++) { bits -= Math.log2(chance(judge, h, seq[t])); learn(T, h, seq[t]); }
    if (way !== 'descent') loss = bits / (t - from);
    if (t === N) for (let w = 0; w < m; w++) learn(T, h, seq[w], w + 1);          // the end is joined to the beginning: no sign is a dead end
    if (!look) { over = yield { phase: 'read', step: b + 1, of, values: { loss } }; continue; }
    const s = seq[t - 1], close = b < 6, list = close ? Array.from(text) : top, at = fresh(m);
    for (const a of list) go(T, at, a);
    const c = at.act[at.long], p = chances({ ...state, way: 'count', p: null }, at), best = greatest(p), k = c < 0 ? -1 : T.child(c, close ? s : best);
    over = yield {
      phase: 'read', step: b + 1, of, eq: 'count', put: { a: list.length ? paint.quote(list) : 'nothing', ...(c < 0 || !T.total[c] ? {} : { b: paint.face(close ? s : best) }), n_ab: k < 0 ? 0 : T.count[k], n_a: c < 0 ? 0 : T.total[c] }, values: { loss },
      say: close ? (list.length ? `After ${paint.quote(list)} comes ${paint.said(s)}. That makes ${k < 0 ? 0 : T.count[k]} of ${c < 0 ? 0 : T.total[c]} times.` : `The first ${what} is ${paint.said(s)}. Nothing came before it.`)
        : c < 0 || !T.total[c] ? `${many(t)} ${what}s are read. ${paint.quote(top)} has not been seen yet.` : `${many(t)} ${what}s are read. After ${paint.quote(top)} came ${paint.said(best)} ${many(T.count[k])} of ${many(T.total[c])} times.`,
      views: { tokens: paint.stretch(t - 1), ...(close && b < 5 ? {} : { matrix: { ...paint.matrix(), lit: null } }), graph: { ...paint.graph(), lit: paint.near(s) }, bars: paint.bars(p, list.length ? paint.after(list) : 'What came so far') },
    };
  }
  if (over) return finish();

  /* counts become chances */
  const bitsPer = () => { const at = fresh(m), most = Math.min(N, 100000); let b = 0, c = 0; for (let i = 0; i < most; i++) { if (i >= m) { const v = chance(state, at, seq[i]); if (v > 0) { b -= Math.log2(v); c++; } } go(T, at, seq[i]); } return c ? b / c : 0; };
  let step = R + 1;
  const pairs = way === 'descent' ? pairsOf(T, m) : null, z = pairs ? new Float64Array(pairs.nodes.length) : null, now = pairs ? new Float64Array(z.length) : null, slope = pairs ? new Float64Array(z.length) : null;
  const put = () => { for (let k = 0; k < now.length; k++) state.p[pairs.nodes[k]] = now[k]; }, surprise = () => { let b = 0; for (let k = 0; k < now.length; k++) b -= pairs.weight[k] * pairs.f[k] * Math.log2(Math.max(1e-300, now[k])); return b; };
  if (pairs) { state.p = new Float64Array(T.size); slopeAt(z, pairs.f, pairs.rows, now, slope); put(); loss = surprise(); }
  const from = look ? (() => { const at = fresh(m); for (const a of top) go(T, at, a); return at; })() : null;
  if (look) {
    const p = chances(state, from), best = greatest(p), c = from.act[from.long], k = T.child(c, best), own = bitsPer();
    const tell = {
      count: () => `Every row is divided by its sum: after ${paint.quote(top)} comes ${paint.said(best)} with chance ${say(p[best])}. The text costs ${inBits(own)} per ${what}.`,
      smooth: () => `Every pair gets ${say(alpha)} extra before the division: ${paint.said(best)} after ${paint.quote(top)} has chance ${say(p[best])}. Nothing is impossible now.`,
      mix: () => `The chances after ${m} ${m === 1 ? 'sign' : 'signs'} lean on those after fewer signs. ${paint.said(best)[0].toUpperCase()}${paint.said(best).slice(1)} after ${paint.quote(top)} gets ${say(p[best])}.`,
      descent: () => `${z.length === 1 ? '1 number z starts' : `${many(z.length)} numbers z start`} at 0, one for each pair that occurs. ${T.kinds[c] === 1 ? `After ${paint.quote(top)} only one sign ever came, so its chance is 1 from the start.` : `So after ${paint.quote(top)} ${T.kinds[c] === 2 ? 'both' : `all ${T.kinds[c]}`} followers are equally likely.`}`,
    }[way]();
    over = yield { phase: 'share', step, of, eq: { count: 'share', smooth: 'smooth', mix: 'mix', descent: 'softmax' }[way], put: way === 'descent' ? { P_ab: say(p[best]) } : { n_ab: k < 0 ? 0 : T.count[k], n_a: T.total[c], [way === 'mix' ? 'P_j' : 'P_ab']: say(p[best]), ...(way === 'mix' ? { K_a: T.kinds[c] } : way === 'smooth' ? { alpha: say(alpha) } : {}) }, values: { loss }, say: tell, views: { matrix: { ...paint.matrix(), lit: [[0, 0]] }, graph: paint.graph(), bars: paint.bars(p, `Chances after ${paint.quote(top)}`) } };
  } else over = yield { phase: 'share', step, of, values: { loss } };

  /* descent */
  if (pairs) {
    const keep = look ? thin(rounds, 60) : () => true, c = look ? from.act[from.long] : 0, goal = look ? chances({ ...state, way: 'count' }, from) : null, best = look ? greatest(goal) : 0;
    for (let round = 1; round <= rounds && !over; round++) {
      const before = look ? state.p[T.child(c, best)] : 0;
      for (let k = 0; k < z.length; k++) z[k] -= rate * slope[k];
      slopeAt(z, pairs.f, pairs.rows, now, slope); put(); loss = surprise();
      let steep = 0;
      for (const g of slope) steep = Math.max(steep, Math.abs(g));
      const done = round === rounds || steep < 1e-12;
      if (look ? keep(round) || done : done || z.length > 20000 || round % 50 === 0) {
        over = yield look
          ? { phase: 'descend', step: step + round, of, eq: 'descend', put: { eta: say(rate), f_b: say(goal[best]), p_b: say(state.p[T.child(c, best)]) }, values: { loss }, say: `Round ${round}: the chance of ${paint.said(best)} after ${paint.quote(top)} ${sayPair(before, state.p[T.child(c, best)])}. In the text it is ${say(goal[best])}.`, views: { matrix: { ...paint.matrix(), lit: null }, bars: paint.bars(chances(state, from), `Chances after ${paint.quote(top)}`) } }
          : { phase: 'descend', step: step + round, of, values: { loss } };
      }
      if (done) break;
    }
    step += D;
  }
  finish();
  if (!look) return state;
  if (over) return state;

  /* dp/dt = p(P − I): how the start is forgotten */
  const { chain, steady } = state, usual = Array.from({ length: S }, (_, s) => s).filter((s) => T.child(0, s) > 0), count1 = (s) => T.total[T.child(0, s)];
  usual.sort((a, b) => count1(b) - count1(a) || a - b);
  let who = usual[0], sure = -1;
  for (const s of usual.slice(0, 400)) { if (count1(s) < Math.max(3, N / 5000)) continue; const r = chain.row(s), v = r[greatest(r)]; if (v > sure + 1e-12) { sure = v; who = s; } }
  const begin = new Float64Array(S), END = 10, FINE = 160, first = greatest(chain.row(who));
  begin[who] = 1;
  const path = rk4((a, _, out) => { chain.times(a, out); for (let s = 0; s < S; s++) out[s] -= a[s]; }, begin, END, FINE), x = Array.from({ length: FINE + 1 }, (_, i) => (i * END) / FINE);
  const lines = [...new Set([who, first, ...usual.slice().sort((a, b) => steady[b] - steady[a] || a - b)])].slice(0, 6), TONES = ['main', 'a', 'b', 'c', 'd', 'e'];
  for (let f = 1; f <= K && !over; f++) {
    const i = Math.round(FINE * (f / K) ** 1.6), a = path[i], far = apart(a, steady), most = greatest(a);
    over = yield {
      phase: 'time', step: step + f, of, eq: f === K ? 'steady' : 'forward', put: f === K ? { d: say(far) } : { t: say(x[i]), p_b: say(a[most]) }, values: { loss, 'from rest': far },
      say: f === K ? (far < 0.01 ? `At time ${END} the start is forgotten: only ${say(100 * far, 2)} % of the shares are in another place than at rest.` : `At time ${END} the start still shows: ${say(100 * far, 2)} % of the shares are in another place than at rest. This chain forgets slowly.`) : `Everybody begins at ${paint.said(who)}. At time ${say(x[i])} the most, ${say(a[most])}, are at ${paint.said(most)}. The distance from rest is ${say(far)}.`,
      views: { series: { title: `Starting at ${paint.said(who)}`, x, at: x[i], axes: { x: `${what}s passed on average`, y: 'share' }, lines: lines.map((s, j) => ({ label: names(s), y: path.slice(0, i + 1).map((v) => v[s]), tone: TONES[j] })) }, graph: { lit: paint.near(most) }, bars: paint.bars(a, `Shares at time ${say(x[i])}`) },
    };
  }
  function names(s) { return state.names[s] === ' ' ? 'space' : state.names[s] === '\n' ? 'line break' : state.names[s].slice(0, 20); }
  step += K;

  /* the walk */
  const draw = rng.fork('walk'), starts = [], weights = [], list = [], values = [], at = fresh(m);
  for (let c = 1; c < T.size; c++) if (T.depth[c] === m && T.total[c]) { starts.push(c); weights.push(T.total[c] * (state.names[T.sign[c]] === '\n' ? 1e6 : 1)); }
  const begins = T.spell(starts[draw.weighted(weights)]);
  for (const s of begins) go(T, at, s);
  const ends = new Set(Array.from({ length: groups + 1 }, (_, g) => singles + Math.round(((length - singles) * g) / Math.max(1, groups))));
  for (let i = 1; i <= length && !over; i++) {
    const p = chances(state, at, true), q = warm(p, temperature), s = draw.weighted(q), before = [...begins, ...list].slice(-m);
    go(T, at, s); list.push(s); values.push(q[s]);
    if (i > singles && !ends.has(i)) continue;
    step++;
    const r = paint.row(before), col = r === null ? -1 : paint.column(s);
    over = yield {
      phase: 'walk', step: Math.min(step, of), of, eq: 'warm', put: { T: say(temperature), p: say(p[s]), q: say(q[s]) }, values: { loss },
      say: i <= singles ? `After ${paint.quote(before)} the chance of ${paint.said(s)} is ${say(p[s])}${temperature === 1 ? '' : `, at temperature ${say(temperature)} it is ${say(q[s])}`}. It is drawn.` : i < length ? `${i} ${what}s are written. The last one, ${paint.said(s)}, had a chance of ${say(q[s])}.` : `${i} ${what}s are written. On average each was a surprise of ${inBits(values.reduce((b, v) => b - Math.log2(v), 0) / i)}.`,
      views: { tokens: paint.written(begins, list, values), graph: { lit: paint.near(s) }, bars: paint.bars(q, paint.after(before)), matrix: { lit: r === null || col < 0 ? null : [[r, col]] } },
    };
  }
  return state;
}

/* ── Answers ── */
/** The sign that most likely follows each row, as a value of the column. Only rows up to this one are looked at. */
function predict(state, X, n) {
  const { T, unit, ids, letters, m } = state, out = new Float64Array(n), h = fresh(m), cache = new Map();
  const best = () => { const key = state.way === 'mix' ? h.act.join() : h.act[h.long]; let v = cache.get(key); if (v === undefined) { v = greatest(chances(state, h, true)); cache.set(key, v); } return v; };
  if (unit === 'sign') {
    for (let i = 0; i < n; i++) { go(T, h, state.code.get(X[i]) ?? -1); out[i] = ids[best()]; }
    return out;
  }
  if (unit === 'kind') {                                 // the most frequent letter of the kind that fits best
    for (let i = 0; i < n; i++) {
      const c = state.code.get(X[i]); go(T, h, c === undefined ? -1 : state.kindOf[c]);
      const p = chances(state, h, true);
      let at = 0, top = -1;
      for (let s = 0; s < letters.length; s++) { const v = p[state.kindOf[s]] * state.share[s]; if (v > top) { top = v; at = s; } }
      out[i] = ids[at];
    }
    return out;
  }
  // words: inside a word the followers of the words before that begin in the same way, after it the next word
  const place = new Map(letters.map((c, i) => [c, i]));
  let word = '', list = null;
  const followers = () => { let j = h.long; while (j > 0 && (h.act[j] < 0 || !T.total[h.act[j]])) j--; const l = []; if (j > 0) for (let k = T.first[h.act[j]]; k >= 0; k = T.next[k]) l.push([state.names[T.sign[k]], T.count[k]]); return l; };
  const vote = (begin, l) => { const sum = new Map(); for (const [w, c] of l) if (w.startsWith(begin)) { const a = w[begin.length] ?? ' '; sum.set(a, (sum.get(a) ?? 0) + c); } let a = null, top = 0; for (const [c, v] of sum) if (v > top || (v === top && c < a)) { top = v; a = c; } return a; };
  for (let i = 0; i < n; i++) {
    const c = letters[state.code.get(X[i])] ?? '?';
    let say1;
    if (WORD.test(c)) {
      if (!word) list = followers();
      word += c; list = list.filter(([w]) => w.startsWith(word));
      say1 = vote(word, list) ?? state.ahead.get(word) ?? ' ';
    } else {
      if (word) { go(T, h, state.place.get(word) ?? -1); word = ''; }
      if (c !== ' ') go(T, h, state.place.get(c) ?? -1);
      const next = vote('', followers()) ?? state.ahead.get('');
      say1 = c === ' ' || c === '\n' || !WORD.test(next) ? next : ' ';
    }
    out[i] = ids[place.get(say1) ?? place.get(' ') ?? 0];
  }
  return out;
}

/** How surprised the chain is by a text it reads, in bits per sign, and how much of it it held for impossible. */
function score(state, { X, n }) {
  if (!n) return {};
  const list = signsOf(state, X, n), h = fresh(state.m), cache = new Map();
  let bits = 0, known = 0, never = 0, hit = 0, all = 0;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (i) {
      const key = state.way === 'mix' ? h.act.join() : h.act[h.long], p = s < 0 ? 0 : chance(state, h, s);
      let best = cache.get(key);
      if (best === undefined) { best = greatest(chances(state, h, true)); cache.set(key, best); }
      all++; if (s === best) hit++;
      if (p > 0) { bits -= Math.log2(p); known++; } else never++;
    }
    go(state.T, h, s);
  }
  // plain counting gives chance 0 to what it has not seen: then the surprise has no end, and there is no number for it
  return all ? { accuracy: hit / all, impossible: never / all, ...(known && (never === 0 || state.way === 'mix' || state.way === 'smooth') ? { surprise: bits / known } : {}) } : {};
}

export default {
  slug: 'markov-chain',
  task: 'sequence',
  needs: { y: 'none', rows: [2, 200000], features: [1, 1] },
  params: [
    { id: 'order', label: 'Memory', sign: 'm', kind: 'whole', min: 1, max: 5, step: 1, def: 3, say: 'How many signs back the chain looks before it chooses the next one.' },
    { id: 'unit', label: 'One step is', kind: 'choice', choices: [['sign', 'a letter, or a row'], ['word', 'a word'], ['kind', 'a vowel, a consonant or a gap']], def: 'sign', say: 'Words and vowels need a column of letters. Other data always go row by row.' },
    { id: 'alpha', label: 'Start value', sign: '\\alpha', kind: 'number', min: 0.001, max: 2, step: 0.001, def: 0.1, log: true, ways: ['smooth'], say: 'Every pair counts as seen this often before the reading begins.' },
    { id: 'rate', label: 'Learning rate', sign: '\\eta', kind: 'number', min: 0.05, max: 4, step: 0.05, def: 1, log: true, ways: ['descent'], say: 'How far each step goes down the slope.' },
    { id: 'rounds', label: 'Rounds', kind: 'whole', min: 1, max: 1000, step: 1, def: 100, ways: ['descent'], say: 'How many steps the descent makes.' },
    { id: 'temperature', label: 'Temperature', sign: 'T', kind: 'number', min: 0.1, max: 3, step: 0.05, def: 1, say: 'Below 1 the walk keeps to the usual, above 1 it dares more.' },
    { id: 'length', label: 'Signs to write', kind: 'whole', min: 20, max: 600, step: 10, def: 300, say: 'How long the walk at the end is.' },
  ],
  ways: [
    { id: 'count', label: 'Count', say: 'The share of each follower in the text is its chance.' },
    { id: 'mix', label: 'All orders mixed', say: 'Long contexts lean on shorter ones, the more the less they were seen.' },
    { id: 'smooth', label: 'Count with a start value', say: 'Every pair gets a little extra, so nothing is impossible.' },
    { id: 'descent', label: 'Gradient descent', say: 'The chances come out of a softmax and walk towards the counts.' },
  ],
  where: ['browser', 'server'],
  split: 'time',
  scoreNames: { surprise: { label: 'Surprise in bits', better: 'down', form: 'number' }, impossible: { label: 'Held for impossible', better: 'down', form: 'percent' } },
  cost({ n, params, way, look }) {
    const m = params.order, nodes = Math.min(n * (m + 1), 1 + 60 ** Math.min(4, m + 1) + n * Math.max(0, m - 2));
    // Words: about five letters each, every pair of words seldom twice, and the mixed orders go over the whole list of words again and again.
    const word = params.unit === 'word', pairs = Math.min(n, (params.unit === 'kind' ? 4 : 60) ** (m + 1));
    const read = word ? n * (150 + 25 * (m + 1)) + (way === 'mix' && look ? 0.1 * n * n : 0) : n * (50 * (m + 1) + (params.unit === 'kind' ? 50 : 0));
    const down = way === 'descent' ? params.rounds * (word ? 15 * n : 0.8 * (m + 1) ** 2 * pairs) : 0, seen = look ? 1e7 + (word ? 2500 : 500) * n : 0;
    return { ops: 1e7 + read + down + seen, bytes: nodes * 120 + n * 40 + 4e6 + (way === 'descent' ? Math.min(n, nodes) * 130 : 0) + (look ? 3e7 : 0) };
  },
  grads({ X, n, rng }) {
    const ids = codes(Float64Array.from(new Set(X)).sort()), T = new Runs(ids.size), h = fresh(1);
    for (let i = 0; i < n; i++) learn(T, h, ids.get(X[i]));
    learn(T, h, ids.get(X[0]), 1);
    const { f, rows } = pairsOf(T, 1), p = new Float64Array(f.length);
    return [{ name: 'cross-entropy of each context, by z', start: Float64Array.from(f, () => rng.normal()), f: (z, grad) => slopeAt(z, f, rows, p, grad) }];
  },
  train,
  predict,
  score,
  ask: [{
    id: 'go-on', title: 'Begin it yourself', say: 'Write a few words or signs, and the chain goes on from there.', button: 'Go on',
    fields: [
      { id: 'begin', label: 'Beginning', kind: 'text', most: 80, def: 'shall i compare thee to ', say: 'Signs that are not in the data are passed over.' },
      { id: 'heat', label: 'Temperature', kind: 'number', min: 0.1, max: 3, step: 0.05, def: 0.7, say: 'Below 1 it keeps to the usual, above 1 it dares more.' },
      { id: 'long', label: 'Signs to write', kind: 'whole', min: 10, max: 400, step: 10, def: 160, say: 'How long the answer is.' },
    ],
    answer(state, { begin, heat, long }, { rng }) {
      const { letters, names, unit, T, m, S } = state, single = letters.every((c) => Array.from(c).length === 1), low = letters.map((c) => c.toLowerCase());
      const own = (single ? Array.from(begin.toLowerCase()) : begin.toLowerCase().split(/[\s,;]+/).filter(Boolean)).map((c) => low.indexOf(c)).filter((s) => s >= 0);
      const list = unit === 'word' ? wordsOf(letters, own).words.map((w) => state.place.get(w) ?? -1).filter((s) => s >= 0) : unit === 'kind' ? own.map((s) => state.kindOf[s]) : own;
      const h = fresh(m), glue = unit === 'sign' && names.includes(' ') ? '' : ' ', face = (s) => (names[s] === ' ' ? '·' : names[s] === '\n' ? '↵' : names[s]), made = [], values = [];
      for (const s of list) go(T, h, s);
      const first = chances(state, h, true), order = Array.from({ length: S }, (_, s) => s).sort((a, b) => first[b] - first[a] || a - b).slice(0, 10);
      for (let i = 0; i < long; i++) { const q = warm(chances(state, h, true), heat), s = rng.weighted(q); go(T, h, s); made.push(s); values.push(q[s]); }
      const rows = [...(list.length ? [{ label: 'yours', items: [{ text: list.map(face).join(glue), tone: 'quiet' }] }] : []), ...linesOf(state, made, values)];
      return {
        text: `${list.length ? '' : 'Nothing of that is in the data, so the chain begins anywhere. '}It goes on: ${made.slice(0, glue ? 20 : 90).map((s) => (names[s] === '\n' ? ' / ' : names[s])).join(glue).replace(/\s+/g, ' ').trim()} …`,
        views: { tokens: { title: 'How it goes on', rows }, bars: { title: 'The first sign after yours', limit: 1, items: order.map((s) => ({ label: names[s] === ' ' ? 'space' : names[s] === '\n' ? 'line break' : names[s].slice(0, 24), value: first[s], tone: 'a' })) } },
      };
    },
  }],
  save({ way, unit, alpha, m, ids, letters, names, T, p, steady, S, chain, share }) {
    const list = (a) => Array.from(a.subarray(1, T.size));
    return {
      way, unit, alpha, order: m, ids: Array.from(ids), letters, ...(unit === 'word' ? { words: names } : {}), ...(share ? { share: Array.from(share) } : {}), runs: { parent: list(T.parent), sign: list(T.sign), count: list(T.count) },
      ...(p ? { p: Array.from(p) } : {}), steady: Array.from(steady), ...(S <= 64 ? { chances: Array.from({ length: S }, (_, s) => Array.from(chain.row(s))) } : {}),
    };
  },
  load({ way, unit, alpha, order, ids, letters, words, runs, p, steady, share }) {
    const names = unit === 'word' ? words : unit === 'kind' ? KINDS : letters, S = names.length, T = new Runs(S);
    runs.parent.forEach((a, i) => T.add(a, runs.sign[i], runs.count[i]));
    const state = { way, unit, alpha, m: order, ids: Float64Array.from(ids), letters, names, S, T, p: p ? Float64Array.from(p) : null, steady: Float64Array.from(steady), ...(share ? { share: Float64Array.from(share) } : {}) };
    state.chain = lastSign(state);
    return dress(state);
  },
};
