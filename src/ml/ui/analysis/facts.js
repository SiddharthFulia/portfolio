// What a finished run is judged by, worked out once for all pictures: the rows it was measured on with their truth, the answer of
// somebody who only guesses, the scores worth showing. Quick things only; what takes long is asked for by the pictures themselves.
//
//   factsOf({ model?, task?, data?, result, names? }) → {
//     kind      'class' | 'number' | 'groups' | 'other'      held      true when the rows were kept away from the training
//     at        { rows (numbers of the rows in data), y, p, P, n } or null                          seen    the same for the training rows
//     classes, k, columns, target, options (the classes of a class column, by column)               rowName(i) for the place i in `at`
//     focus     the class that is looked at first                      present   how many classes have rows here
//     c, guess, duel, r, g              confusion, the guess, both against each other; errors of the model and of the guess
//     head, note, scores: [{ id, label, text, say, than }] }
import * as A from '../../core/analysis.js'
import { readable } from '../../core/fit.js'
import { SCORES } from '../../core/metrics.js'
import { aimOf } from '../../core/run.js'
import { num, words } from '../../stage/fmt.js'
import * as S from './say.js'

const list = (v, kind = Float64Array) => (v === null || v === undefined ? null : v instanceof kind ? v : kind.from(v, (x) => (x === null ? NaN : x)))
const nameOf = (c, i) => String(c?.name ?? c ?? `x${i + 1}`)

/** The rows of one part of a run with their truth; null when the run kept no answers, or belongs to other data. */
function part(answers, rows, data, k) {
  const p = list(answers?.predictions)
  if (!p?.length) return null
  // the server sends the truth along as y, and of very many answers only every k-th
  const n = p.length, k1 = answers.every > 1 && rows?.length > n ? answers.every : 1, ids = rows?.length >= n ? Int32Array.from({ length: n }, (_, i) => rows[i * k1]) : null
  let y = list(answers.truth ?? answers.y)
  if (y && y.length !== n) y = null
  if (!y && ids && data?.y && ids.every((i) => i < data.n)) y = Float64Array.from(ids, (i) => data.y[i])
  const P = k > 1 && answers.proba?.length === n * k ? list(answers.proba) : null
  return { rows: ids, y, p, P, n }
}

/** Are the answers of a model that learns without an answer still answers to the column y? Then they give the scores the run has of its own. */
function agrees(kind, at, sc, data, { stream, scored, held }) {
  if (!at?.y) return false
  if (stream?.confusion) return kind === 'class' // only counted for a model that names classes
  const near = (a, b, by) => Math.abs(a - b) <= by, { n, p, y, rows } = at, few = held?.every > 1 || scored?.test > n // fewer answers than were scored: then they agree as far as a sample can
  if (kind === 'class') {
    if (sc.accuracy === undefined) return false
    const share = (f) => { let s = 0; for (let i = 0; i < n; i++) s += +f(i); return s / n }, next = (i) => data.X[rows[i] + 1]
    // A chain says what comes next in its column. That is y only where y holds just that: the next letter, not the weather behind what was seen.
    if (data?.d === 1 && rows && near(share((i) => p[i] === next(i)), sc.accuracy, 0.002 + 1.5 / n)) return share((i) => y[i] === next(i)) > 0.99 - 1 / n
    const right = share((i) => p[i] === y[i]), M = few && held?.confusion, k = M && Math.sqrt(M.length)
    if (M && !near(A.confusionFrom(Float64Array.from(M), k).accuracy, sc.accuracy, 1e-6)) return false // of all rows
    return near(right, sc.accuracy, few ? (5 * Math.sqrt(sc.accuracy * (1 - sc.accuracy)) + 1 / Math.sqrt(n)) / Math.sqrt(n) : 1e-6)
  }
  const r = A.residualsOf(y, p), own = (few && sc.mae !== undefined ? ['mae'] : ['rmse', 'mae', 'r2']).filter((id) => sc[id] !== undefined)
  return own.length > 0 && own.every((id) => near(r[id], sc[id], (few ? 0.1 : 1e-3) * Math.max(Math.abs(sc[id]), 1e-3)))
}

/** What all scores are called and how they are written, those that models have of their own among them. The one place where their names are read. */
export const scoresOf = (...models) => Object.assign({}, SCORES, ...models.map((m) => Object.fromEntries(Object.entries(m?.scoreNames ?? {}).map(([id, s]) => [id, { ...s, label: readable(s.label) }]))))

export const shownScore = (v, form) => (form === 'percent' ? S.percent(v) : num(v))
const WHAT = {
  accuracy: 'The share of right answers.',
  f1: 'High when a class is found and the answer is right. The mean of all classes.',
  auc: '0.5 is throwing a coin, 1 never mixes the two up.',
  logLoss: 'Punishes being sure and wrong. 0 is perfect.',
  rmse: 'Like the mean error, but large errors count more.',
  r2: '1 is perfect, 0 is no better than the mean.',
  mae: 'How far off an answer is on average.',
  silhouette: 'From −1 to 1: how clearly the groups are apart.',
  rand: 'Agreement with the known classes: 0 is chance, 1 the same.',
}

/**
 * A run that read more rows than it could keep (core/stream.js) brings a fair sample of them, result.data, to which all its answers belong. Its scores are
 * counted on all rows it held back, so numbers come from the scores and from stream.confusion, pictures from the sample. part: { shown, of } when these differ.
 */
export function factsOf({ model = null, task = null, data = null, result, names = null }) {
  const { stream } = result
  if (stream) data = result.data ?? (data && { ...data, X: null, y: null, rows: null, numbers: null }) // other rows than these would be taken for the truth
  const classes = (names?.classes ?? (Array.isArray(data?.classes) ? data.classes : null))?.map(S.shown) ?? null, sc = result.scores?.test ?? result.scores?.train ?? {}, has = (...ids) => ids.some((id) => sc[id] !== undefined)
  const aim = model?.needs ? aimOf(model, { classes: classes ?? result.classes }) : null
  task = model?.task ?? task
  // what the model learns; without the model what its scores say, since some can learn both; at last its task
  const supposed = aim === 'class' || aim === 'number' ? aim : task === 'clustering' || has('silhouette') ? 'groups' : aim ? 'other' : has('accuracy') ? 'class' : has('r2', 'mae', 'rmse') ? 'number' : { classification: 'class', regression: 'number' }[task] ?? 'other'
  const partsOf = (k) => { const held = part(result.held, result.rows?.test, data, k), seen = part(result.seen, result.rows?.train, data, k); return { held, seen, at: held ?? (result.scores?.test ? null : seen) } }, many = classes?.length || result.classes || 0
  // Some models learn without an answer and are still measured against one. Whether theirs are answers to the column of the table shows in the scores: only then do both agree.
  const kind = aim === 'class' || aim === 'number' || supposed === 'groups' ? supposed : ['class', 'number'].find((e) => agrees(e, partsOf(0).at, sc, data, result)) ?? (aim || partsOf(0).at?.y ? 'other' : supposed)
  const k = kind === 'class' ? many : 0, { held, seen, at } = partsOf(k)
  const columns = names?.columns ?? (data?.columns ?? data?.names ?? []).map(nameOf), target = nameOf(names?.target ?? data?.target ?? 'y', 0)
  const f = {
    kind, task, held: !!held, at, seen, k, columns, target, classes: kind === 'class' ? classes ?? Array.from({ length: k }, (_, i) => `Class ${i + 1}`) : null, truth: classes,
    options: (data?.columns ?? []).map((c) => (c?.kind === 'class' ? c.classes?.map(S.shown) ?? null : null)), model, data, result,
    rowName: (i) => `row ${(((data?.numbers ?? data?.rows)?.[at?.rows?.[i]] ?? at?.rows?.[i] ?? i) + 1).toLocaleString('en-US')}`, c: null, near: null, part: null, from: null, tested: at?.n ?? 0, guess: null, duel: null, r: null, all: null, g: null, head: '', note: '', scores: [],
  }
  const thinned = held && result.held.every > 1 ? result.held.rows : 0, counted = held ? Math.max(stream ? result.scored?.test ?? 0 : 0, thinned) : 0, M = stream?.confusion ?? (thinned ? result.held.confusion : null)
  if (!at && result.scores?.test) f.tested = result.scored?.test || result.held?.rows || 0
  if (at && counted > at.n) Object.assign(f, { part: { shown: at.n, of: counted }, tested: counted })
  else if (at && !held && !stream?.sampled && result.n?.train > at.n) f.part = { shown: at.n, of: result.n.train, first: !stream } // core/run.js looks at the first 20,000
  const known = scoresOf(model), score = (id, extra = {}) => { const v = extra.value ?? sc[id], how = known[id] ?? { label: words(id), form: 'number' }; if (Number.isFinite(v)) f.scores.push({ id, label: how.label, value: v, form: how.form, text: shownScore(v, how.form), say: WHAT[id] ?? '', ...extra }) }
  const trained = result.rows?.train && data?.y ? result.rows.train : null, ctx = { classes: f.classes, columns, target }

  if (kind === 'class' && at?.y && k > 1) {
    f.near = A.confusionOf(at.y, at.p, k); f.c = f.part && M?.length === k * k ? A.confusionFrom(Float64Array.from(M), k) : f.near
    f.guess = A.guessOf(trained ? data.y : at.y, trained, k)
    f.duel = A.duelWithOne(f.c, f.guess)
    Object.assign(f, S.headClasses(f.c, f.duel, f.guess, ctx, { seen: !held }))
    // the class worth a closer look: the rarer one of two, else the one that is hardest to find
    const there = f.near.each.map((e, i) => ({ ...e, i })).filter((e) => e.rows)
    f.present = there.length
    f.focus = (k === 2 ? there.sort((a, b) => a.rows - b.rows || b.i - a.i) : there.sort((a, b) => a.recall - b.recall))[0]?.i ?? 0
    score('accuracy', { value: f.c.accuracy, than: { share: f.duel.b / f.c.n, text: S.percent(f.duel.b / f.c.n), name: `always ${S.named(f.classes[f.guess])}` }, range: A.shareRange(f.c.hits, f.c.n) })
    score('f1')
    if (k === 2) score('auc'); else score('logLoss')
  } else if (kind === 'number' && at?.y) {
    const mean = A.guessOf(trained ? data.y : at.y, trained)
    f.guess = mean
    f.r = A.residualsOf(at.y, at.p); f.g = A.residualsOf(at.y, new Float64Array(at.n).fill(mean)); f.duel = A.duel(at.y, at.p, new Float64Array(at.n).fill(mean), { classes: false, power: 1 })
    f.all = f.part ? { ...f.r, n: f.tested, mae: sc.mae ?? f.r.mae, rmse: sc.rmse ?? f.r.rmse, r2: sc.r2 ?? f.r.r2 } : f.r
    Object.assign(f, S.headNumbers(f.all, f.g, f.duel, ctx, { seen: !held }))
    score('mae', { value: f.all.mae, label: 'Off on average', text: f.r.exact ? 'about 0' : S.value(f.all.mae, target), than: { value: f.g.mae, text: S.value(f.g.mae, target), name: 'always the mean' } })
    score('rmse', { value: f.all.rmse, text: f.r.exact ? 'about 0' : S.value(f.all.rmse, target), say: WHAT.rmse }); score('r2', { value: f.all.r2 })
  } else if (kind === 'groups' && at) {
    const sizes = new Map(); let noise = 0
    for (const v of at.p) if (v >= 0) sizes.set(v, (sizes.get(v) ?? 0) + 1); else noise++
    f.groups = { n: at.n, noise, mean: sc.silhouette, groups: [...sizes].sort((a, b) => a[0] - b[0]).map(([id, n]) => ({ id, n })) }
    Object.assign(f, S.headGroups(f.groups))
    f.scores.push({ id: 'groups', label: 'Groups', value: sizes.size, text: num(sizes.size), say: noise ? `And ${S.count(noise, 'row')} in none of them.` : 'Every row is in one of them.' })
    score('silhouette'); score('rand')
  } else {
    for (const id of Object.keys(sc).slice(0, 4)) score(id)
    const main = f.scores[0], end = result.steps ? `The training ended after ${S.count(result.steps, 'step')}.` : ''
    const off = kind === 'number' && sc.mae !== undefined, share = kind === 'class' && sc.accuracy !== undefined, on = result.scores?.test ? (f.tested ? `${S.count(f.tested)} the model has not seen` : 'rows the model has not seen') : 'the rows it learned from'
    if (off) f.scores.sort((a, b) => (b.id === 'mae') - (a.id === 'mae'))
    f.head = off ? `On ${on}, it is off by ${S.value(sc.mae, target)} on average.` : share ? `On ${on}, it names ${S.percent(sc.accuracy)} right.` : main ? `${main.label}: ${main.text}` : end || 'The training has ended.'; if (main && end) f.note = end
    if (kind !== 'other' && !at) f.note = 'The single answers of this run were not kept, so only its scores can be shown.'
  }
  if (aim === 'none' && kind !== 'other' && kind !== 'groups') for (const id of Object.keys(sc)) if (f.scores.length < 4 && !f.scores.some((s) => s.id === id)) score(id)
  f.small = kind === 'class' || kind === 'number' ? (held && f.part ? S.partly(f.part, kind) : held ? S.small(at.n, { classes: kind === 'class' }) : at ? 'No rows were held back, so these numbers say nothing about new rows.' : '') : f.part ? S.partly(f.part) : ''
  // all rows of the table when the run got only some of them, from a file or from a table in memory (data.of)
  f.from = stream ? (stream.sampled && stream.used < stream.rows ? { used: stream.used, rows: stream.rows } : null) : data?.of > data?.n ? { used: data.n, rows: data.of } : null
  if (f.from) f.small = S.join(f.small, S.taken(f.from))
  return f
}

/** Ways that work the answer out at once. Their loss on the way belongs to a sum that is half done, so it is no curve of learning. true: every way of the model. */
export const AT_ONCE = {
  'autoregression': ['least', 'yule'], 'bayesian-linear-regression': ['rows'], 'cross-validation': true, 'exponential-smoothing': ['grid', 'hand'], 'gaussian-naive-bayes': true, 'gaussian-process': ['fixed'],
  'hidden-markov-model': ['count'], 'hierarchical-clustering': true, 'k-nearest-neighbours': true, 'kalman-filter': ['fixed'], 'kernel-pca': true, 'kernel-ridge': true, 'linear-discriminant-analysis': true, 'linear-regression': ['exact'],
  'markov-chain': ['count', 'mix', 'smooth'], 'pca': ['eigen', 'svd'], 'polynomial-regression': true, 'regularisation': true, 'ridge-regression': ['cholesky', 'svd'], 'text-naive-bayes': true,
}
export const atOnce = (slug, way) => AT_ONCE[slug] === true || !!AT_ONCE[slug]?.includes?.(way)

/** The values of a run over its steps: { steps, values: { loss: […] }, held: name or null } from frames or from the curves of the server. */
export function curvesOf(source) {
  if (source?.step) { const { step, ...values } = source; return { steps: step, values } }
  const steps = [], values = {}
  for (const f of source ?? []) {
    if (!f.values) continue
    const at = steps.at(-1) === f.step ? steps.length - 1 : steps.push(f.step) - 1
    for (const id in f.values) { const v = f.values[id]; if (Number.isFinite(v)) (values[id] ??= [])[at] = v }
  }
  for (const id in values) values[id] = Array.from({ length: steps.length }, (_, i) => values[id][i] ?? null)
  return { steps, values }
}
const HELD = ['held', 'heldLoss', 'test', 'testLoss', 'valid', 'validLoss']
/** Which curve is the loss on held-out rows: one of these names, and of the same size as the loss where both begin (elsewhere `held` may count something). */
export const heldOf = ({ loss, ...values }) => HELD.find((id) => {
  const i = values[id]?.findIndex((v, at) => Number.isFinite(v) && Number.isFinite(loss?.[at])) ?? -1, by = i < 0 ? 0 : values[id][i] / loss[i]
  return by > 0.2 && by < 5
}) ?? null
