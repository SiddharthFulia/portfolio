// Numbers for models that have no answer to give: where the rows lie in the new columns, what each new column keeps and which old columns it goes with,
// whether neighbours stay neighbours, what a copy loses, and how unusual each row is. Read from the saved model (model.load, model.space); whatever
// looks at many rows is a walk for drive() of core/analysis.js.
// Tests: scripts/ml/analysis-open.mjs, against scikit-learn (ref/analysis-open.json)
import { bestThreshold, thresholds } from '../../core/analysis.js'
import { apply, takeRows } from '../../core/data.js'
import { someRows } from '../../core/fit.js'
import { eigSym, gram } from '../../core/linalg.js'
import { num } from '../../stage/fmt.js'

const ROWS = 1500, ok = Number.isFinite
/** How the new columns of a model are called; only these models have a table of numbers that became fewer. */
const MAPS = { pca: 'Component', 'kernel-pca': 'Component', 'independent-components': 'Signal', autoencoder: 'Number', 't-sne': '', umap: '', 'self-organising-map': '' }
/** Is there something to show of a model that gives no answer? 'fewer', 'strays', 'kept' (the rows are gone, but the model still knows what its columns keep) or null. */
export function opens(f, run) {
  if (!f.asked || f.kind !== 'other' || !f.model?.load || typeof run?.save !== 'function') return null
  if (!f.data?.X) return (f.slug === 'pca' || f.slug === 'kernel-pca') && f.result.params?.k > 1 && (f.slug !== 'pca' || f.result.d > 1) ? 'kept' : null
  if (!(f.data.n > 2)) return null
  return f.slug === 'isolation-forest' || (f.slug === 'autoencoder' && f.asked === 'anomaly') ? 'strays' : f.slug in MAPS && typeof f.model.space === 'function' ? 'fewer' : null
}
/** [height, width] when the columns are the points of a picture, else null. */
export const photo = (data) => (data.picture && data.picture[0] * data.picture[1] === data.d ? data.picture : null)
/** The names of k new columns. A map has directions, and only the map of places has real ones. */
export const newNames = ({ slug }, k) => (MAPS[slug] ? Array.from({ length: k }, (_, c) => `${MAPS[slug]} ${c + 1}`) : slug === 'self-organising-map' ? ['Across', 'Upwards'] : ['Map, across', 'Map, upwards'])

/** The trained model of a run as its own file reads it. Asked for once for each result; not at hand for a run that is only remembered. */
const states = new WeakMap()
export function stateOf(run, f) {
  const { result, model } = f
  if (!states.has(result)) states.set(result, run.save().then((saved) => model.load(saved)).catch((e) => { states.delete(result); throw e }))
  return states.get(result)
}

/* ── The rows in the new columns ── */

/** Rows that lie on one node of a map are laid around it, the same rows always at the same places, so that each one can be seen. */
function unfold(Y, n) {
  const at = new Map(), out = new Float64Array(2 * n)
  for (let i = 0; i < n; i++) { const key = `${Y[2 * i]} ${Y[2 * i + 1]}`; if (!at.has(key)) at.set(key, []); at.get(key).push(i) }
  for (const list of at.values()) {
    const c = list.length, order = list.map((i, q) => [(q * 0.6180339887498949) % 1, i]).sort((a, b) => a[0] - b[0]), wide = 0.43 * Math.min(1, Math.sqrt(c / 10))
    order.forEach(([, i], q) => { const r = c > 1 ? wide * Math.sqrt((q + 0.5) / c) : 0, turn = q * 2.399963; out[2 * i] = Y[2 * i] + r * Math.cos(turn); out[2 * i + 1] = Y[2 * i + 1] + r * Math.sin(turn) })
  }
  return out
}
/**
 * At most `most` rows in the new columns: { rows (their numbers in the table), n, k, Y (n × k), on (n × 2, where they are drawn) }.
 * A map made of these very rows (t-SNE, UMAP) gives each its own place; everything else is asked where the rows belong.
 */
export function* placesOf(f, state, most = ROWS) {
  const { data, model, result } = f, { d } = data, train = result.rows?.train, own = state.map instanceof Float64Array && !state.kept && state.n === (train?.length ?? data.n), on = someRows(own ? state.n : data.n, most), rows = own && train ? Int32Array.from(on, (i) => train[i]) : on, n = rows.length
  let Y = null, k = 2
  if (own) { Y = new Float64Array(2 * n); on.forEach((r, i) => { Y[2 * i] = state.map[2 * r]; Y[2 * i + 1] = state.map[2 * r + 1] }) } else {
    const part = state.nodes ? 1024 : 64
    for (let a = 0; a < n; a += part) {
      const few = rows.subarray(a, Math.min(n, a + part)), Z = model.space(state, takeRows(data.X, d, few), few.length)
      if (!Y) { k = Z.length / few.length; Y = new Float64Array(n * k) }
      Y.set(Z, a * k)
      yield { done: a + few.length, of: n }
    }
  }
  const on2 = k === 2 ? Y : Float64Array.from({ length: 2 * n }, (_, i) => (i % 2 && k < 2 ? ((i >> 1) * 0.6180339887498949) % 1 : Y[(i >> 1) * k + (i % 2)]))
  return { rows, n, k, Y, on: state.nodes ? unfold(Y, n) : on2, of: own ? state.n : data.n }
}

/** The K nearest of some points in a plane, n × K, each list with the nearest first. */
export function* nearIn(P, n, K = 10) {
  const most = Math.min(K, n - 1), at = new Int32Array(n * most), far = new Float64Array(most)
  for (let i = 0; i < n; i++) {
    let m = 0
    for (let j = 0; j < n; j++) {
      if (j === i) continue
      const u = P[2 * j] - P[2 * i], v = P[2 * j + 1] - P[2 * i + 1], s = u * u + v * v
      if (m === most && !(s < far[m - 1])) continue
      let p = m < most ? m++ : m - 1
      while (p > 0 && far[p - 1] > s) { far[p] = far[p - 1]; at[i * most + p] = at[i * most + p - 1]; p-- }
      far[p] = s; at[i * most + p] = j
    }
    if (i % 64 === 63) yield { done: i + 1, of: n }
  }
  return { at, K: most, n }
}
/**
 * Do rows that lie near each other have the same class? { share (of a row's neighbours, the mean of all rows), chance, each: [{ c, n, share, with: the class
 * most often beside it, reach, over }] }. reach: the share of the neighbours of its own that a class can have at all, a few rows have only a few; over: the
 * same with chance taken off, 0 to 1. Both are NaN for a class with one row, over also where there is nothing but this class.
 * A number: { told } is the share of its differences that the mean of the neighbours tells.
 */
export function alike({ at, K, n }, v, classes = 0) {
  if (!classes) {
    let mean = 0, all = 0, left = 0, m = 0
    for (let i = 0; i < n; i++) if (ok(v[i])) { m++; mean += (v[i] - mean) / m }
    for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let q = 0; q < K; q++) { const e = v[at[i * K + q]]; if (ok(e)) { s += e; c++ } } if (ok(v[i]) && c) { all += (v[i] - mean) ** 2; left += (v[i] - s / c) ** 2 } }
    return { told: all > 0 ? Math.max(0, 1 - left / all) : NaN }
  }
  const beside = new Float64Array(classes * classes), many = new Float64Array(classes)
  for (let i = 0; i < n; i++) { const a = v[i]; if (!(a >= 0 && a < classes)) continue; many[a]++; for (let q = 0; q < K; q++) { const b = v[at[i * K + q]]; if (b >= 0 && b < classes) beside[a * classes + b]++ } }
  const each = []
  let same = 0, all = 0, pairs = 0, m = 0
  for (let a = 0; a < classes; a++) {
    if (!many[a]) continue
    let to = -1
    for (let b = 0; b < classes; b++) if (b !== a && beside[a * classes + b] > (to < 0 ? 0 : beside[a * classes + to])) to = b
    each.push({ c: a, n: many[a], share: beside[a * classes + a] / (many[a] * K), with: to }); same += beside[a * classes + a]; all += many[a] * K; pairs += many[a] * (many[a] - 1); m += many[a]
  }
  for (const e of each) {
    const own = Math.min(K, e.n - 1), by = own > 0 ? Math.min(1, (K * (e.n - 1)) / (m - 1) / own) : NaN
    e.reach = own > 0 ? (e.share * K) / own : NaN; e.over = by < 1 ? (e.reach - by) / (1 - by) : NaN
  }
  return { share: all ? same / all : NaN, chance: m > 1 ? pairs / (m * (m - 1)) : NaN, each }
}
const MANY = 200, MARKS = 12 // so many classes the legend of the stage names
/** Classes as a picture can show them: with more than 12 only the most frequent ones keep a mark of their own, and those in `named`, which a sentence speaks of. { c: for each row, −1 for the others, classes, none: what these are called }. */
export function folded(v, classes, named = []) {
  const many = new Map()
  for (const c of v) if (c >= 0 && c < classes.length) many.set(c, (many.get(c) ?? 0) + 1)
  if (many.size <= MARKS && classes.length <= MARKS) return { c: v, classes, none: null }
  const all = [...many].sort((a, b) => named.includes(b[0]) - named.includes(a[0]) || b[1] - a[1] || a[0] - b[0]), few = all.length > MARKS ? all.slice(0, MARKS - 1) : all, own = few.map((e) => e[0]).sort((a, b) => a - b), at = new Map(own.map((c, i) => [c, i])), left = all.length - own.length
  return { c: Float64Array.from(v, (c) => at.get(c) ?? -1), classes: own.map((c) => classes[c]), none: left ? `${left} other${left > 1 ? 's' : ''}` : null }
}
/** The two values of a column that has no others, as [lower, higher], else null. */
function twoOf({ X, n, d }, j) {
  let a = NaN, b = NaN
  for (let i = 0, p = j; i < n; i++, p += d) { const v = X[p]; if (!ok(v) || v === a || v === b) continue; if (!ok(a)) a = v; else if (!ok(b)) b = v; else return null }
  return ok(b) ? [Math.min(a, b), Math.max(a, b)] : null
}
/**
 * What the rows can be coloured by: [{ id, name, classes or null, of: (row of the table) → value }], the known class or number first. A column of names, which the
 * model got as one yes or no for each name, is offered once with its names; a column with two values has two classes, for between them there are no steps.
 */
export function huesOf({ data, truth, target, columns, options }) {
  const { X, y, d } = data, list = [], names = new Map()
  if (y && (truth ? truth.length <= MANY : !data.classes)) list.push({ id: 'y', name: target || 'the known answer', classes: truth ?? null, of: (r) => y[r] })
  if (data.picture && list.length) return list
  for (let j = 0; j < Math.min(d, 400); j++) {
    const name = columns[j] ?? `x${j + 1}`, of = data.columns?.[j]?.of
    if (of) {
      if (!names.has(of)) { const own = []; names.set(of, own); list.push({ id: j, name: of, own, classes: [], of: (r) => own.findIndex((q) => X[r * d + q] > 0.5) }) }
      names.get(of).push(j); list.find((h) => h.own === names.get(of)).classes.push(name.startsWith(`${of} = `) ? name.slice(of.length + 3) : name)
    } else if (!(options[j]?.length > MANY)) {
      const two = options[j] ? null : twoOf(data, j)
      list.push(two ? { id: j, name, classes: two.map((v) => num(v)), of: (r) => (ok(X[r * d + j]) ? +(X[r * d + j] === two[1]) : -1) } : { id: j, name, classes: options[j] ?? null, of: (r) => X[r * d + j] })
    }
  }
  return list.filter((h) => !(h.classes?.length > MANY))
}
/** How much of a hue the neighbours tell, 0 to 1, whatever it is: to find the one that is seen best. */
export function seenBy(a) { const each = a.each?.filter((e) => ok(e.over)); return (each ? Math.max(0, each.reduce((s, e) => s + e.over, 0) / each.length) : a.told) || 0 }
/** The rows in the picture with everything that is asked about them: { places, hues: [{ …hue, v: a value for each place, a: alike() }], best: which hue to begin with }. */
export function* paintedOf(f, places) {
  const near = yield* nearIn(places.on, places.n), hues = huesOf(f), few = hues.slice(0, 40).map((hue) => { const v = Float64Array.from(places.rows, hue.of); return { ...hue, v, a: alike(near, v, hue.classes?.length) } })
  const best = few[0]?.id === 'y' ? 0 : few.reduce((m, h, i) => (seenBy(h.a) > seenBy(few[m].a) + 1e-9 ? i : m), 0)
  return { places, near, hues: [...few, ...hues.slice(40)], best }
}

/* ── What the new columns keep, and what they are made of ── */

/** All variances of the rows along their principal directions, the greatest first: { values, total }. world: { mean, scale } of the model. */
export function* variancesOf(X, n, d, world) {
  const G = new Float64Array(d * d), part = Math.max(16, Math.ceil(2e6 / (d * d)))
  for (let a = 0; a < n; a += part) { const b = Math.min(n, a + part), M = gram(apply(X.subarray(a * d, b * d), b - a, d, world), b - a, d); for (let i = 0; i < G.length; i++) G[i] += M[i] / n; yield { done: b, of: n } }
  const values = eigSym(G, d).values.map((v) => Math.max(0, v))
  return { values, total: values.reduce((a, v) => a + v, 0) }
}
/** How many of the variances, the greatest first, hold `share` of the total. 0: these here don't. */
export function needed(values, total, share = 0.9) { let sum = 0; for (let i = 0; i < values.length; i++) { sum += values[i]; if (sum >= share * total * (1 - 1e-12)) return i + 1 } return 0 }

const WIDE = 150, CHEAP = 3e9
/** { ops } of training again with as many new columns as the model allows, and how many that are. */
const further = ({ model, data, result }) => { const params = { ...result.params, k: model.params.find((p) => p.id === 'k')?.max ?? 1 }; return { params, ops: model.cost?.({ n: data.n, d: data.d, params, way: result.way, look: false }).ops ?? Infinity } }
/**
 * How much of all differences each new column keeps, the greatest first: { values (shares), k: how many the model has, all: how many there can be, need: for 90 %,
 * 0 when these don't reach it, more: training once more would tell, which takes a while }, or null. A table of few columns is worked out here; else
 * `again(params)` is a walk that trains the same model with more new columns and ends with its state: by itself where that is quick, otherwise only with `long`.
 * Without the rows it is what the model has kept of itself.
 */
export async function* keptOf(f, state, { again = null, long = false } = {}) {
  const { result } = f, data = f.data?.X ? f.data : null, pca = f.slug === 'pca', n = data?.n ?? result.n?.train ?? Infinity, all = pca ? Math.min(data?.d ?? state.d, Math.max(1, n - 1)) : undefined, tell = (values, total, more = false) => ({ values: Array.from(values, (v) => v / total), k: Math.min(state.k, values.length), all, need: needed(values, total), more })
  if (!(state.total > 0)) return null
  if (pca && data && data.d <= WIDE && !result.stream) { const { values, total } = yield* variancesOf(data.X, data.n, data.d, state); return tell(values.slice(0, all), total) }
  const own = tell(Array.from(state.variance).sort((a, b) => b - a), state.total)
  if (!data) return own
  const { params, ops } = further(f)
  if (!again || result.stream || own.need || state.k >= Math.min(params.k, all ?? Infinity)) return own
  if (ops > CHEAP && !long) return { ...own, more: true }
  let next = null
  try { next = yield* again(params) } catch (e) { if (long) throw e; return { ...own, more: true } }
  return next?.total > 0 && next.k > state.k ? tell(Array.from(next.variance).sort((a, b) => b - a), next.total) : own
}

/** How each old column goes with each new one: r (d × k) as Pearson has it, 0 where one of them never changes, and by how much the old one changes when the new one grows by one deviation. */
export function* tiesOf({ X, d }, { rows, n, k: wideY, Y: full }, most = 8) {
  const k = Math.min(most, wideY), Y = k === wideY ? full : Float64Array.from({ length: n * k }, (_, i) => full[Math.floor(i / k) * wideY + (i % k)]), r = new Float64Array(d * k), pull = new Float64Array(d * k), mean = new Float64Array(k), wide = new Float64Array(k)
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) mean[c] += Y[i * k + c] / n
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) wide[c] += (Y[i * k + c] - mean[c]) ** 2 / n
  for (let j = 0; j < d; j++) {
    const both = new Float64Array(k)
    let m = 0, v = 0
    for (let i = 0; i < n; i++) m += X[rows[i] * d + j] / n
    for (let i = 0; i < n; i++) { const e = X[rows[i] * d + j] - m; v += (e * e) / n; for (let c = 0; c < k; c++) both[c] += (e * (Y[i * k + c] - mean[c])) / n }
    const still = !(v > 1e-20 * Math.max(1, m * m))
    for (let c = 0; c < k; c++) { const sd = Math.sqrt(wide[c]); if (!still && sd > 0) { pull[j * k + c] = both[c] / sd; r[j * k + c] = Math.max(-1, Math.min(1, both[c] / sd / Math.sqrt(v))) } }
    if (j % 8 === 7) yield { done: j + 1, of: d }
  }
  return { r, pull, d, k }
}

/** The old columns that go most with any of the new ones. */
export const tiedMost = ({ r, d, k }, most = 12) => Array.from({ length: d }, (_, j) => j).map((j) => [j, Math.max(...Array.from({ length: k }, (__, c) => Math.abs(r[j * k + c])))]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, most).map((e) => e[0])

/* ── Do neighbours stay neighbours? ── */

/**
 * Y (n × 2) as a map of the rows Z (n × d): { trust, near (share of the K nearest that stay the K nearest), K, share: the same for 1 … most, chance, looked }.
 * trust is the trustworthiness of scikit-learn. Looked at from `rows` rows; Infinity takes all of them.
 */
export function* trustOf(Z, n, d, Y, { k = 10, most = 100, rows = 500 } = {}) {
  const K = Math.min(k, Math.floor((n - 1) / 2)), M = Math.max(K, Math.min(most, n - 2)), list = someRows(n, rows), real = new Float64Array(n), here = new Float64Array(n), hits = new Float64Array(M), place = new Int32Array(n), a = new Int32Array(M), b = new Int32Array(M)
  let lost = 0
  if (K < 1) return null
  for (let q = 0; q < list.length; q++) {
    const i = list[q]
    for (let j = 0; j < n; j++) { let s = 0; for (let c = 0, p = i * d, o = j * d; c < d; c++) { const e = Z[p + c] - Z[o + c]; s += e * e } real[j] = s; here[j] = (Y[2 * j] - Y[2 * i]) ** 2 + (Y[2 * j + 1] - Y[2 * i + 1]) ** 2 }
    real[i] = here[i] = Infinity
    least(real, n, M, a, i); least(here, n, M, b, i)
    for (let p = 0; p < M; p++) place[a[p]] = p + 1
    for (let p = 0; p < M; p++) { const was = place[b[p]]; if (was) hits[Math.max(was - 1, p)]++ }
    for (let p = 0; p < K; p++) {
      const j = b[p]
      let rank = place[j]
      if (!rank) { rank = 1; for (let o = 0; o < n; o++) if (real[o] < real[j] || (real[o] === real[j] && o < j && o !== i)) rank++ }
      if (rank > K) lost += rank - K
    }
    for (let p = 0; p < M; p++) place[a[p]] = 0
    yield { done: q + 1, of: list.length }
  }
  const m = list.length, share = new Float64Array(M)
  let sum = 0
  for (let p = 0; p < M; p++) { sum += hits[p]; share[p] = sum / (m * (p + 1)) }
  return { trust: 1 - (2 / (m * K * (2 * n - 3 * K - 1))) * lost, near: share[K - 1], K, share, chance: Float64Array.from({ length: M }, (_, p) => (p + 1) / (n - 1)), looked: m, n }
}
/** The places of the M least values, the least first; of equal ones the earlier. */
function least(v, n, M, at, self) {
  let m = 0
  for (let j = 0; j < n; j++) {
    if (j === self || (m === M && !(v[j] < v[at[m - 1]]))) continue
    let p = m < M ? m++ : m - 1
    while (p > 0 && v[at[p - 1]] > v[j]) { at[p] = at[p - 1]; p-- }
    at[p] = j
  }
}

/**
 * trustOf() for the map of a run. Rows on one place of a map of places are equally near: which of them comes first is then a matter of chance, not of the order of the table.
 * The trustworthiness is the one among the scores where the run has it, so that one number doesn't stand there in two ways.
 */
export async function* keptNear(f, state) {
  const P = yield* placesOf(f, state, 4000), { d } = f.data, Y = state.nodes ? P.Y.map((v, i) => v + 1e-6 * (P.on[i] - v)) : P.Y
  const t = yield* trustOf(apply(takeRows(f.data.X, d, P.rows), P.n, d, state), P.n, d, Y)
  return t && { ...t, of: P.of, trust: f.scores.find((s) => s.id === 'trust')?.value ?? t.trust }
}

/* ── Copies of an autoencoder ── */

/** What the copies lose in each column: { columns: [{ j, name, share, lost }], the worst first, lost: for each column, sum, n, held: rows it has not seen }. */
export function* lostBy(f, state, most = 5000) {
  const { data, result } = f, test = result.rows?.test, held = !!test?.length, pool = held ? test : result.rows?.train ?? null, on = someRows(pool ? pool.length : data.n, most), rows = pool ? Int32Array.from(on, (i) => pool[i]) : on
  const { lost, all, n } = yield* copiesOf(state, data, rows), sum = lost.reduce((a, v) => a + v, 0), whole = all.reduce((a, v) => a + v, 0)
  const columns = Array.from(lost, (v, j) => ({ j, name: f.columns[j] ?? `x${j + 1}`, share: v / all[j], lost: v })).filter((c) => all[c.j] > 1e-9 * whole && ok(c.share)).sort((a, b) => b.share - a.share || a.j - b.j)
  return { columns, lost, sum, n, held, kept: 1 - sum / whole }
}
/** The worst point of a picture, and how much of the loss the ten worst make up. */
export function spots({ lost, sum }) { const order = Array.from(lost, (v, j) => [v, j]).sort((a, b) => b[0] - a[0]); return { worst: order[0][1], share: order.slice(0, 10).reduce((a, e) => a + e[0], 0) / (sum || 1) } }
/** What the copies of these rows lose: { lost, all (for each column, squares in the scale of the model), row (the error of each row; 1 is as much as rows differ on average) }. */
export function* copiesOf(state, { X, d }, rows) {
  const n = rows.length, lost = new Float64Array(d), all = new Float64Array(d), row = new Float64Array(n)
  for (let a = 0; a < n; a += 256) {
    const few = rows.subarray(a, Math.min(n, a + 256)), { x, copy } = copy256(state, takeRows(X, d, few), few.length)
    for (let i = 0, p = 0; i < few.length; i++) { let s = 0; for (let j = 0; j < d; j++, p++) { const e = (copy[p] - x[p]) ** 2; lost[j] += e; all[j] += x[p] * x[p]; s += e } row[a + i] = s / (state.total || 1) }
    yield { done: a + few.length, of: n }
  }
  return { lost, all, row, n }
}
function copy256(s, X, n) {
  const x = apply(X, n, s.d, s), copy = new Float64Array(n * s.d)
  s.net.inChunks(n, n, () => { const z = s.into(s.net.rows(x, s.d, 0, n)); copy.set(s.back(s.silent ? s.net.relu(z) : z).data.subarray(0, n * s.d)) })
  return { x, copy }
}
/** One row and its copy: { off: how far each value is missed, in the scale of the model, copy: the values in the units of the table }. */
export function copyOf(state, { X, d }, r) {
  const { x, copy } = copy256(state, X.slice(r * d, (r + 1) * d), 1)
  return { off: copy.map((v, j) => Math.abs(v - x[j])), copy: copy.map((v, j) => v * state.scale[j] + state.mean[j]) }
}

/* ── How unusual each row is ── */

/** { rows, n, of, score, limit (of the model, or null), way: 'paths' or 'copies' }. A higher score is more unusual; a row above the limit is marked. */
export async function* unusualOf(f, state, most = 20000) {
  const { data } = f, rows = someRows(data.n, most), n = rows.length, { d } = data, of = data.n
  if (!state.trees) { const { row } = yield* copiesOf(state, data, rows); return { rows, n, of, score: row, limit: null, way: 'copies' } }
  const { addPaths } = await import('../../models/isolation-forest/forest.js'), X = n < of ? takeRows(data.X, d, rows) : data.X, Z = state.slanted ? apply(X, n, d, state) : X, sum = new Float64Array(n), T = state.trees.length
  for (let t = 0; t < T; t++) { addPaths(state.trees[t], Z, d, n, sum); yield { done: t + 1, of: T } }
  return { rows, n, of, score: sum.map((s) => 2 ** (-s / (Math.max(1, T) * state.norm))), limit: state.limit, way: 'paths' }
}
/** The most unusual rows: [{ i, score }], i the place in `rows`. */
export function strangest({ score, n }, most = 12) { return Array.from({ length: n }, (_, i) => i).sort((a, b) => score[b] - score[a] || a - b).slice(0, most).map((i) => ({ i, score: score[i] })) }
/** How the highest score stands to all: { n, same: how many rows have it, mid: the score in the middle, upTo: the share of the rows that have mid or less }. */
export function standing(score) {
  const s = Float64Array.from(score).sort(), n = s.length, top = s[n - 1], mid = s[n >> 1], most = top - 1e-12 * Math.abs(top)
  let same = 0, upTo = 0
  for (const v of s) { same += v >= most; upTo += v <= mid }
  return { n, same, mid: mid >= most ? top : mid, upTo: upTo / n }
}
/**
 * Places between 0 and 1 for the scores, and the way back. Where a few scores are far above the rest, each step multiplies, so that the many can still be told apart.
 * At 1 no row lies above, at 0 every row does: the line then stands a hair under the lowest. flat: all scores are the same.
 */
export function scaleOfScores(score) {
  const s = Float64Array.from(score).sort(), lo = s[0], hi = s[s.length - 1], mid = s[s.length >> 1], steep = mid > 0 && hi > 8 * mid, from = steep ? Math.max(lo, mid / 30) : lo, under = lo - 1e-9 * (hi - lo)
  if (!(hi > from)) return { lo, hi, flat: true, steep: false, at: () => 0.5, back: () => hi }
  const into = (t) => Math.min(1, Math.max(0, t)), back = steep ? (t) => from * (hi / from) ** t : (t) => lo + t * (hi - lo)
  return { lo, hi, flat: false, steep, at: steep ? (v) => into(Math.log(Math.max(v, from) / from) / Math.log(hi / from)) : (v) => into((v - lo) / (hi - lo)), back: (t) => (t <= 0 ? under : t >= 1 ? hi : back(t)) }
}
/** The limit that lets `share` of the rows stand out: halfway between two scores. */
export function limitFor(score, share = 0.05) { const s = Float64Array.from(score).sort(), m = Math.min(s.length - 1, Math.max(1, Math.round(share * s.length))); return s.length > 1 ? (s[s.length - m] + s[s.length - m - 1]) / 2 : s[0] ?? 0 }
/** What stands above a limit, against the rows that are known to be unusual (yes: 0 or 1 for each): { tp, fp, fn, tn, marked }. */
export function above(score, cut, yes = null) {
  const out = { tp: 0, fp: 0, fn: 0, tn: 0, marked: 0 }
  for (let i = 0; i < score.length; i++) { const hit = score[i] > cut; out.marked += hit; if (yes) out[hit ? (yes[i] ? 'tp' : 'fp') : yes[i] ? 'fn' : 'tn']++ }
  return out
}
/** Which class may be the unusual one: the rarer of two, when it has at most 40 % of the rows, as the isolation forest itself takes it. −1: nobody can know. */
export function rareOf(y, rows, k) {
  if (k !== 2 || !y) return -1
  let ones = 0
  for (const r of rows) ones += y[r] === 1
  const c = ones * 2 <= rows.length ? 1 : 0, many = c ? ones : rows.length - ones
  return many && many <= 0.4 * rows.length ? c : -1
}
/** The class of f that may be the unusual one: { c: −1 for none, name }. */
export const rareName = (f, U) => { const c = f.truth && f.data.y ? rareOf(f.data.y, U.rows, f.truth.length) : -1; return { c, name: c < 0 ? null : f.truth[c] } }
/**
 * Everything the line between unusual and not needs to know: { scale, yes: which rows are of class cls (−1: none is known), up, down: how the scores of them and of the
 * others lie in `bins` steps of the scale, best: the line with the best balance or null, start: where the line begins }.
 */
export function lineFor(f, U, cls, bins = 30) {
  const scale = scaleOfScores(U.score), yes = cls < 0 ? null : Uint8Array.from(U.rows, (r) => +(f.data.y[r] === cls)), up = new Float64Array(bins), down = new Float64Array(bins)
  U.score.forEach((v, i) => { (!yes || yes[i] ? up : down)[Math.min(bins - 1, Math.floor(scale.at(v) * bins))]++ })
  const T = yes && thresholds(yes, U.score), found = T && T.P && T.N && !scale.flat ? bestThreshold(T) : null
  return { scale, yes, up, down: yes && down, best: found === null ? null : found <= scale.lo ? scale.back(0) : found, start: U.limit ?? limitFor(U.score) }
}
