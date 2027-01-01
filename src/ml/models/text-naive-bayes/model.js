// Naive Bayes for words: each class keeps a count of every word. A new message goes to the class whose counts make its words most likely.
// Two ways to look at a message: how often each word stands in it (multinomial), or only which words of the list it has (Bernoulli).
import { readable, say, someRows, thin } from '../../core/fit.js';

const TONES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], toneOf = (c) => TONES[c % 8], short = (t, most = 22) => (t.length > most ? `${t.slice(0, most - 1)}…` : t);
const many = (v, one, more = `${one}s`) => `${typeof v === 'number' ? readable(v) : v} ${Number(v) === 1 ? one : more}`;

/* ── The piles: messages of each class, count of each word in each class, and how much each pile holds ── */
const empty = (k, d, binary) => ({ k, d, binary, messages: new Float64Array(k), words: new Float64Array(k * d), size: new Float64Array(k), below: 0 });
/** Rows from … to go to the piles of their classes. A value below 0 is no count, it counts as 0. */
function read(t, X, y, from, to) {
  const { d, binary, messages, words, size } = t;
  for (let i = from, p = from * d; i < to; i++) {
    const c = y[i], q = c * d;
    let sum = 0;
    for (let j = 0; j < d; j++, p++) {
      const v = X[p];
      if (v === 0) continue;
      if (v < 0) { t.below++; continue; }
      const a = binary ? 1 : v;
      words[q + j] += a; sum += a;
    }
    messages[c]++; size[c] += binary ? 1 : sum;
  }
}

/* ── The model: share of each class, chance of each word in it ── */
/** The sums that answer fast: score(c) = base[c] + Σ x_j · weight[c, j]. In the Bernoulli way base also holds all words that are missing. */
function ready({ k, d, binary, prior, chance }) {
  const base = Float64Array.from(prior, Math.log), weight = new Float64Array(k * d);
  for (let c = 0; c < k; c++) for (let j = 0, q = c * d; j < d; j++, q++) {
    const p = chance[q];
    if (binary) { base[c] += Math.log1p(-p); weight[q] = Math.log(p) - Math.log1p(-p); } else weight[q] = Math.log(p);
  }
  return { k, d, binary, prior, chance, base, weight };
}
/** Smoothing: every word gets `alpha` imagined occurrences, so that no chance is 0. there: the classes that count when all get the same share; before the first message all do. */
function settle(t, { alpha, prior: how }, there = t.messages) {
  const { k, d, binary, messages, words, size } = t, all = messages.reduce((a, b) => a + b, 0), some = there.reduce((a, m) => a + (m > 0), 0), more = alpha * (binary ? 2 : d), chance = new Float64Array(k * d);
  for (let c = 0; c < k; c++) for (let j = 0, q = c * d; j < d; j++, q++) chance[q] = (words[q] + alpha) / (size[c] + more);
  return ready({ k, d, binary, prior: Float64Array.from(there, (m, c) => (!some ? 1 / k : m > 0 ? (how === 'equal' || !all ? 1 / some : messages[c] / all) : 0)), chance });
}
/** What the counting makes as small as it can be: −1/n (Σ log P(message, its class) + α Σ log of all chances). From the piles alone. */
function lossOf(t, { prior, chance }, alpha) {
  const { k, d, binary, messages, words, size } = t;
  let s = 0, n = 0;
  for (let c = 0; c < k; c++) {
    if (messages[c] > 0) s -= messages[c] * Math.log(prior[c]);
    for (let j = 0, q = c * d; j < d; j++, q++) { s -= (words[q] + alpha) * Math.log(chance[q]); if (binary) s -= (size[c] - words[q] + alpha) * Math.log1p(-chance[q]); }
    n += messages[c];
  }
  return s / n;
}
function scores({ k, d, binary, base, weight }, X, n) {
  const out = new Float64Array(n * k);
  for (let i = 0, p = 0; i < n; i++) {
    const o = i * k;
    for (let c = 0; c < k; c++) out[o + c] = base[c];
    for (let j = 0; j < d; j++, p++) { const v = X[p]; if (v > 0) { const a = binary ? 1 : v; for (let c = 0; c < k; c++) out[o + c] += a * weight[c * d + j]; } }
  }
  return out;
}
const greatest = (L, at, k) => { let b = 0; for (let c = 1; c < k; c++) if (L[at + c] > L[at + b]) b = c; return b; };
/** Logarithms to shares that add up to 1, k at a time, in place. */
function shares(L, n, k) {
  for (let p = 0; p < n * k; p += k) {
    const top = L[p + greatest(L, p, k)];
    let s = 0;
    for (let c = 0; c < k; c++) { L[p + c] = Math.exp(L[p + c] - top); s += L[p + c]; }
    for (let c = 0; c < k; c++) L[p + c] /= s;
  }
  return L;
}
const predict = (state, X, n) => { const L = scores(state, X, n), { k } = state; return Float64Array.from({ length: n }, (_, i) => greatest(L, i * k, k)); };
const proba = (state, X, n) => shares(scores(state, X, n), n, state.k);
/** How far word j pushes: with two classes above 0 towards the second and below 0 towards the first, with more classes towards the one that has it most. */
function pushOf({ k, d, weight }, j) {
  if (k === 2) { const v = weight[d + j] - weight[j]; return { v, c: v > 0 ? 1 : 0 }; }
  let c = 0, sum = 0;
  for (let q = 0; q < k; q++) { const v = weight[q * d + j]; sum += v; if (v > weight[c * d + j]) c = q; }
  return { v: weight[c * d + j] - (sum - weight[c * d + j]) / (k - 1), c };
}

/* ── The pictures ── */
/** A row as the words of its message. Without texts, or when they do not fit the counts: the names of the columns that are not 0. */
function spoken({ X, d, columns, data }) {
  const place = new Map(columns.map((word, j) => [word, j])), texts = data?.texts;
  return (r) => {
    const row = X.subarray(r * d, r * d + d), text = texts?.[data.rows?.[r] ?? r];
    if (typeof text === 'string') {
      const parts = text.split(/([^\p{L}\p{M}\p{N}'\u2018\u2019]+)/u), items = [], seen = new Float64Array(d);
      for (let i = 0; i < parts.length; i += 2) {
        const word = parts[i].replace(/[\u2018\u2019]/g, '\'').toLowerCase().replace(/^'+|'+$/g, ''), j = place.get(word) ?? -1, mark = (parts[i + 1] ?? '').trim();
        if (!parts[i]) continue;
        if (j >= 0) seen[j]++;
        items.push({ text: parts[i] + mark, j });
      }
      if (seen.every((v, j) => v === Math.max(0, row[j]))) return items;
    }
    const items = [];
    for (let j = 0; j < d && items.length < 60; j++) if (row[j] > 0) items.push({ text: row[j] === 1 ? columns[j] : `${columns[j]} × ${say(row[j])}`, j, times: row[j] });
    return items.length ? items : [{ text: 'no known word', j: -1, none: true }];
  };
}
const coloured = (state, items, upto = Infinity) => items.map(({ text, j }, i) => {
  if (j < 0 || i >= upto) return { text, tone: 'quiet' };
  const { v, c } = pushOf(state, j);
  return { text, value: v, tone: Math.abs(v) < 0.15 ? 'quiet' : toneOf(c) };
});
/** The words with the strongest push at the end, as many for each class as there is room for. */
function strongest(state, t, room = 16) {
  const { k, d } = state, each = Array.from({ length: k }, () => []);
  for (let j = 0; j < d; j++) { const { v, c } = pushOf(state, j); each[c].push([j, Math.abs(v)]); }
  const list = [], most = Math.max(1, Math.floor(room / k));
  each.forEach((l, c) => { l.sort((a, b) => b[1] - a[1] || a[0] - b[0]); if (c < room) list.push(...(k === 2 && c === 0 ? l.slice(0, most).reverse() : l.slice(0, most)).map(([j]) => j)); });
  return k === 2 ? list.reverse() : list;
}

function* watched(input) {
  const { X, y, n, d, classes: k, names, columns, params, way, rng, data } = input, { alpha } = params, binary = way === 'bernoulli';
  const full = empty(k, d, binary);
  read(full, X, y, 0, n);
  const goal = settle(full, params), words = spoken(input), number = (r) => readable((data?.rows?.[r] ?? r) + 1), there = Array.from(full.messages.keys()).filter((c) => full.messages[c] > 0);
  const t = empty(k, d, binary), order = rng.order(n), list = strongest(goal, full), test = someRows(n, 600), part = new Float64Array(test.length * d);
  test.forEach((r, i) => part.set(X.subarray(r * d, r * d + d), i * d));
  const thing = data?.texts ? 'Message' : 'Row', things = data?.texts ? 'messages' : 'rows', unit = data?.texts ? 'word' : 'column';
  const bars = (s) => ({ title: k === 2 ? `Push of single ${unit}s: ${short(names[0])} or ${short(names[1])}` : `The ${unit}s that say most, in the colour of their class`, items: list.map((j) => { const { v, c } = pushOf(s, j); return { label: columns[j], value: v, tone: toneOf(c) }; }) });
  const chances = (v, title) => ({ title, items: Array.from({ length: Math.min(k, 40) }, (_, c) => ({ label: names[c], value: v[c], tone: toneOf(c) })), limit: 1 });
  const right = (s) => { const p = predict(s, part, test.length); let m = 0; for (let i = 0; i < test.length; i++) if (p[i] === y[test[i]]) m++; return m / test.length; };
  const values = (s) => (there.every((c) => s.prior[c] > 0) ? { loss: lossOf(full, s, alpha), accuracy: right(s) } : {});

  // One word of one class is followed closely: the chance counted so far, the one with smoothing, and the curve it follows on average.
  let star = 0, best = -1;
  for (let j = 0; j < d; j++) { const { v, c } = pushOf(goal, j), w = Math.abs(v) * Math.sqrt(full.words[c * d + j]); if (w > best) { best = w; star = j; } }
  const home = pushOf(goal, star).c, q = home * d + star, real = full.words[q] / (full.size[home] || 1), imagined = alpha * (binary ? 2 : d), first = alpha / imagined;
  const x = [0], plain = [0], soft = [first], mean = [first];
  const follow = () => {
    const m = t.size[home];
    if (m > x.at(-1)) { x.push(m); plain.push(t.words[q] / m); soft.push((t.words[q] + alpha) / (m + imagined)); mean.push(real + ((first - real) * imagined) / (m + imagined)); }
    return { x: x.slice(), title: `Chance of “${short(columns[star])}” in ${short(names[home])}`, axes: { x: binary ? `${things} of ${short(names[home])} read` : `${data?.texts ? 'words' : 'counts'} of ${short(names[home])} read`, y: 'chance' },
      lines: [{ label: 'share so far', y: plain.slice(), tone: 'quiet' }, { label: 'with smoothing', y: soft.slice(), tone: toneOf(home) }, { label: 'on average', y: mean.slice(), tone: 'main', dash: true }] };
  };

  const shown = 1 + Math.min(list.length, 16), of0 = n + shown, keep = thin(n, 170), rows = [];
  // the message it is least sure about, and a clear one of the last class that it gets right
  const P = proba(goal, part, test.length);
  let hard = 0, clear = -1, least = Infinity, most = -1;
  for (let i = 0; i < test.length; i++) {
    const row = P.subarray(i * k, i * k + k), c = greatest(row, 0, k), sure = row[c];
    if (sure < least) { least = sure; hard = i; }
    const long = words(test[i]).length;
    if (c === y[test[i]] && c === there.at(-1) && long <= 14 && sure * long > most) { most = sure * long; clear = i; }
  }
  const asked = [clear, hard].filter((i, a, l) => i >= 0 && l.indexOf(i) === a).map((i) => ({ r: test[i], items: words(test[i]).slice(0, 24) }));
  const of = of0 + asked.reduce((a, m) => a + 1 + m.items.length, 0) + 1;

  let state = settle(t, params, full.messages), step = 0, last = null;
  if (yield { phase: 'start', step, of, say: `${readable(n)} ${things} of ${many(there.length, 'class', 'classes')} wait, with ${many(d, data?.texts ? 'known word' : 'column')}. Nothing is counted, so every ${unit} is equally likely in each class.${full.below ? ' Values below 0 count as 0.' : ''}`, eq: 'objective', put: { n, J: say(lossOf(full, state, alpha)) }, values: values(state),
    views: { tokens: { title: `The ${things} as they are read`, rows: [{ label: names[y[order[0]]], items: words(order[0]).map(({ text }) => ({ text, tone: 'quiet' })) }] }, bars: bars(state), 'bars:chance': chances(state.prior, 'Share of each class'), series: follow() } }) return settle(t, params);
  for (let m = 1; m <= n; m++) {
    const r = order[m - 1], c = y[r];
    read(t, X, y, r, r + 1);
    step = m;
    if (!keep(m)) continue;
    state = settle(t, params, full.messages);
    const items = words(r), known = new Set(items.map((i) => i.j).filter((j) => j >= 0)), added = binary ? known.size : items.reduce((a, i) => a + (i.j >= 0 ? i.times ?? 1 : 0), 0);
    rows.unshift({ label: names[c], items: coloured(state, items) });
    if (rows.length > 3) rows.pop();
    const line = binary ? `${thing} ${number(r)}, ${short(names[c])}: each of its ${many(known.size, data?.texts ? 'known word' : 'column')}${data?.texts ? '' : ' above 0'} is now in one ${things === 'messages' ? 'message' : 'row'} more of ${short(names[c])}.` : `${thing} ${number(r)}, ${short(names[c])}: ${data?.texts ? `${many(say(added), 'known word')} ${added === 1 ? 'goes' : 'go'} to its pile` : `its counts, ${say(added)} together, go to its pile`}. It now holds ${say(t.size[c])}.`;
    last = { phase: 'read', step, of, say: line, eq: binary ? 'present' : 'count', ...(binary ? {} : { put: { N_c: say(t.size[c]) } }), values: values(state), views: { tokens: { rows: rows.slice() }, bars: bars(state), 'bars:chance': chances(state.prior, `Share of each class after ${many(m, things.slice(0, -1), things)}`), series: follow() } };
    if (yield last) return settle(t, params);
  }
  state = goal;
  const now = values(goal), name = short(columns[star]);
  if (yield { phase: 'smooth', step: ++step, of, say: `“${name}” in ${short(names[home])}: ${say(full.words[q])} of ${say(full.size[home])}. With ${say(alpha)} added to every ${unit} its chance is ${say(goal.chance[q])}.`, eq: binary ? 'smoothB' : 'smooth', put: { 'N_{cw}': say(full.words[q]), [binary ? 'n_c' : 'N_c']: say(full.size[home]), '\\alpha': say(alpha), [binary ? 'p_{cw}' : '\\theta_{cw}']: say(goal.chance[q]) }, values: now }) return goal;
  for (const j of list.slice(0, 16)) {
    const { v, c } = pushOf(goal, j), other = k === 2 ? 1 - c : -1, one = say(goal.chance[c * d + j]);
    const line = k === 2 ? `“${short(columns[j])}” has the chance ${one} in ${short(names[c])} and ${say(goal.chance[other * d + j])} in ${short(names[other])}. ${Math.abs(v) < 1e-9 ? 'Both are equal, so it says nothing.' : `It pushes by ${say(Math.abs(v))} towards ${short(names[c])}.`}` : `“${short(columns[j])}” is most likely in ${short(names[c])}, ${one}. It pushes there by ${say(v)}.`;
    if (yield { phase: 'weigh', step: ++step, of, say: line, eq: binary ? 'pushB' : 'push', ...(k === 2 ? { put: { r_w: say(v) } } : {}), values: now, views: { bars: bars(goal), tokens: { title: `The ${unit} that is weighed`, rows: [{ items: coloured(goal, [{ text: columns[j], j }]) }] } } }) return goal;
  }
  for (const { r, items } of asked) {
    const L = goal.base.slice(), sum = () => shares(L.slice(), 1, k), title = `${thing} ${number(r)}: chance of each class`;
    let p = sum();
    const picture = (i) => ({ tokens: { title: `${thing} ${number(r)}, ${unit} by ${unit}`, rows: [{ label: names[y[r]], items: coloured(goal, items, i) }] }, 'bars:chance': chances(p, title) }), ahead = () => { const c = greatest(p, 0, k); return `${short(names[c])} is ahead with ${say(p[c])}`; };
    if (yield { phase: 'ask', step: ++step, of, say: `${thing} ${number(r)} is asked. Before the first ${unit} ${ahead()}, ${binary ? `as if every ${unit} were ${data?.texts ? 'missing' : '0'}` : 'the share of its class'}.`, eq: binary ? 'ruleB' : 'rule', values: now, views: picture(0) }) return goal;
    const used = new Set();
    for (let i = 0; i < items.length; i++) {
      const { j, text, none, times = 1 } = items[i], twice = binary && used.has(j);
      if (j >= 0 && !twice) for (let c = 0; c < k; c++) L[c] += (binary ? 1 : times) * goal.weight[c * d + j];
      used.add(j);
      p = sum();
      const { v, c: to } = j < 0 ? { v: 0, c: 0 } : pushOf(goal, j), by = !binary && times !== 1 ? `${say(times)} times ${say(Math.abs(v))}` : say(Math.abs(v));
      const line = none ? `It has no ${data?.texts ? 'known word' : 'column above 0'}, so nothing pushes. Still ${ahead()}.` : j < 0 ? `“${short(text)}” is not in the list of words, so it says nothing. Still ${ahead()}.` : twice ? `“${short(text)}” was there before, and this way does not count twice. Still ${ahead()}.` : `“${short(text)}” ${Math.abs(v) < 0.15 ? 'hardly pushes' : `pushes towards ${short(names[to])} by ${by}`}. Now ${ahead()}.`;
      if (yield { phase: 'ask', step: ++step, of, say: line, eq: binary ? 'ruleB' : 'rule', ...(j >= 0 && !binary ? { put: { x_w: say(times) } } : {}), values: now, views: picture(i + 1) }) return goal;
    }
  }
  const r = test[hard], c = greatest(P, hard * k, k);
  yield { phase: 'done', step: of, of, say: `${thing} ${number(r)} was the hardest: ${short(names[c])} with ${say(least)}, in truth ${short(names[y[r]])}. Of the training ${things} ${say(100 * now.accuracy)} % are right.`, eq: 'objective', put: { J: say(now.loss) }, values: now };
  return goal;
}

function* unwatched({ X, y, n, d, classes: k, params, way }) {
  const t = empty(k, d, way === 'bernoulli'), size = Math.max(64, Math.floor(3e7 / d)), { alpha } = params;
  read(t, X, y, 0, Math.min(n, 1));
  if (yield { phase: 'start', step: 0, of: n, values: { loss: lossOf(t, settle(t, params), alpha) } }) return settle(t, params);
  for (let i = 1; i < n; i += size) {
    const to = Math.min(n, i + size);
    read(t, X, y, i, to);
    const state = settle(t, params);
    if (yield { phase: to === n ? 'done' : 'read', step: to, of: n, values: { loss: lossOf(t, state, alpha) } }) return state;
  }
  return settle(t, params);
}

/* ── The same counts out of pieces of a large file: counts only have to be added ── */
const stream = {
  passes: [1, 1], exact: true,
  begin: ({ d, classes, params, way, names }) => ({ ...empty(classes, d, way === 'bernoulli'), params, names }),
  piece(t, { X, y, n }, { look }) {
    read(t, X, y, 0, n);
    const state = settle(t, t.params), frame = { phase: 'read', values: { loss: lossOf(t, state, t.params.alpha) } }, seen = t.messages.reduce((a, b) => a + b, 0);
    if (!look) return frame;
    return { ...frame, say: `${many(n, 'row')} ${n === 1 ? 'is' : 'are'} added to the counts. They now stand for ${many(seen, 'row')}.`, eq: t.binary ? 'present' : 'count', views: { 'bars:chance': { title: 'Share of each class so far', items: Array.from({ length: Math.min(t.k, 40) }, (_, c) => ({ label: t.names[c], value: state.prior[c], tone: toneOf(c) })), limit: 1 } } };
  },
  end: (t) => settle(t, t.params),
  keep: (t) => ({ ...t }),
  back: (t) => ({ ...t, messages: Float64Array.from(t.messages), words: Float64Array.from(t.words), size: Float64Array.from(t.size) }),
};

export default {
  slug: 'text-naive-bayes',
  task: 'classification',
  needs: { y: 'class', rows: [2, 200000], features: [1, 5000] },
  params: [
    { id: 'alpha', label: 'Smoothing', sign: '\\alpha', kind: 'number', min: 0.001, max: 100, step: 0.001, def: 1, log: true, say: 'So many times every word counts as seen before the first message. Without it one new word would decide everything.' },
    { id: 'prior', label: 'Share of each class', sign: '\\pi_c', kind: 'choice', choices: [['counted', 'As counted'], ['equal', 'All the same']], def: 'counted', say: 'All the same: when you don\'t know how frequent the classes will be later.' },
  ],
  ways: [
    { id: 'multinomial', label: 'How often (multinomial)', say: 'Counts every word as often as it stands there. Missing words say nothing.' },
    { id: 'bernoulli', label: 'There or not (Bernoulli)', say: 'Only asks which words of the list a message has. Missing words count too.' },
  ],
  where: ['browser', 'server'],
  cost: ({ n, d, classes = 2, look }) => ({ ops: 2e7 + 8 * n * d + 90 * classes * d * (4 + (4 * n * d) / 3e7) + (look ? 260 * (Math.min(n, 600) * (2 * d + 40 * classes) + 120 * classes * d) + 1e6 : 0), bytes: 8 * classes * d * 12 + (look ? 8e6 + 600 * d * 8 + n * 4 + 3000 * classes * d * 0.1 : 1e6) }),
  /** The chances of all words as free numbers. That they have to add up to 1 is what the multiplier on the page is for. */
  grads({ X, y, n, d, classes: k, params: { alpha }, way, rng }) {
    const binary = way === 'bernoulli', t = empty(k, d, binary);
    read(t, X, y, 0, n);
    const prior = Float64Array.from(t.messages, (m) => m / n);
    return [{
      name: 'the objective by the chance of each word', start: Float64Array.from({ length: k * d }, () => 0.2 + 0.6 * rng.next()),
      f(chance, grad) {
        for (let q = 0; q < k * d; q++) { const c = Math.floor(q / d); grad[q] = -(t.words[q] + alpha) / (n * chance[q]) + (binary ? (t.size[c] - t.words[q] + alpha) / (n * (1 - chance[q])) : 0); }
        return lossOf(t, { prior, chance }, alpha);
      },
    }];
  },
  * train(input) { return yield* (input.look ? watched(input) : unwatched(input)); },
  predict,
  proba,
  save: ({ k, d, binary, prior, chance }) => ({ k, d, binary, prior: Array.from(prior), chance: Array.from(chance) }),
  load: ({ k, d, binary, prior, chance }) => ready({ k, d, binary, prior: Float64Array.from(prior), chance: Float64Array.from(chance) }),
  stream,
};
