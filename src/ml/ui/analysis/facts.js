// What a finished run is judged by, worked out once for all pictures: the rows it was measured on with their truth, the answer of
// somebody who only guesses, the scores worth showing. Quick things only; what takes long is asked for by the pictures themselves.
//
//   factsOf({ model?, task?, asked?, data?, result, names? }) → {       asked: the task the visitor chose, where a model serves several ('anomaly' or 'reduction')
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
/** Row r of the table by the number it has in the file of the visitor: row 1,204. */
export const nameOfRow = (data, r) => `row ${(((data?.numbers ?? data?.rows)?.[r] ?? r) + 1).toLocaleString('en-US')}`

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
/** Scores of models that have no answer to give. */
const OPEN = {
  kept: 'How much of what tells the rows apart is still there.',
  rebuild: 'How far the rebuilt values lie from the real ones, squared. 0 is perfect.',
  trust: '1: whoever is near on the map is near in the table too. About 0.5 is chance.',
  near: 'Of the 10 nearest rows in the table, how many are the 10 nearest on the map.',
  far: 'Whether far rows also lie far apart on the map: 1 always, 0 not at all.',
  kl: 'How much the neighbours on the map differ from those in the table. This is what the training makes small.',
  entropy: 'How much the links between rows differ on the map and in the table.',
  fold: 'There the net is folded. 0% is a smooth map.',
  away: 'A mix of signals looks like a bell curve. 0 is just that.',
}
/** Words for a score that means this only here. */
const HERE = {
  'isolation-forest': { caught: 'Of the rare class, the share that stands out.', right: 'The others that stand out are false alarms.' },
  'self-organising-map': { inertia: 'How far a row is from the place of the map it goes to.' },
}
const LABELS = { 'self-organising-map': { inertia: 'Mean squared distance to its place' } } // a map has places, no centres

/**
 * A run that read more rows than it could keep (core/stream.js) brings a fair sample of them, result.data, to which all its answers belong. Its scores are
 * counted on all rows it held back, so numbers come from the scores and from stream.confusion, pictures from the sample. part: { shown, of } when these differ.
 */
export function factsOf({ model = null, task = null, asked = null, data = null, result, names = null }) {
  const { stream } = result, slug = model?.slug ?? result.slug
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
    slug, asked, rowName: (i) => nameOfRow(data, at?.rows?.[i] ?? i), c: null, near: null, part: null, from: null, tested: at?.n ?? 0, guess: null, duel: null, r: null, all: null, g: null, head: '', note: '', scores: [],
  }
  const open = asked && kind === 'other' ? true : null // nothing to answer, and the page says what was wanted
  const thinned = held && result.held.every > 1 ? result.held.rows : 0, counted = held ? Math.max(stream ? result.scored?.test ?? 0 : 0, thinned) : 0, M = stream?.confusion ?? (thinned ? result.held.confusion : null)
  if (!at && result.scores?.test) f.tested = result.scored?.test || result.held?.rows || 0
  if (at && counted > at.n) Object.assign(f, { part: { shown: at.n, of: counted }, tested: counted })
  else if (at && !held && !stream?.sampled && result.n?.train > at.n) f.part = { shown: at.n, of: result.n.train, first: !stream } // core/run.js looks at the first 20,000
  const whole = open && S.clean(sc.kept) === 1 ? { kept: 1, rebuild: 0 } : {} // everything is kept: what is left over is only rounding
  const known = scoresOf(model), score = (id, extra = {}) => { const v = extra.value ?? (Number.isFinite(sc[id]) ? whole[id] : null) ?? sc[id], how = known[id] ?? { label: words(id), form: 'number' }; if (Number.isFinite(v)) f.scores.push({ id, label: (open && LABELS[slug]?.[id]) ?? how.label, value: v, form: how.form, text: shownScore(v, how.form), say: (open && (HERE[slug]?.[id] ?? OPEN[id])) ?? WHAT[id] ?? '', ...extra }) }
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
    const own = open && S.headOpen({ slug, asked, way: result.way, params: result.params, scores: sc, d: data?.d ?? result.d ?? columns.length, of: S.ownColumns(data?.columns).length || columns.length || data?.d || result.d, photo: !!data?.picture, n: f.tested, held: !!held, names: data?.columns, marked: at && slug === 'isolation-forest' ? at.p.reduce((a, v) => a + (v > 0), 0) : null })
    if (own) Object.assign(f, own)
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
const MAIN = ['loss', 'error', 'inertia', 'likelihood', 'reward', 'value']
const MEANS = {
  't-sne': 'The divergence says how much the neighbours on the map differ from those in the table.',
  umap: 'The cross entropy says how much the links between rows differ on the map and in the table.',
  'gaussian-mixture': 'The lower it is, the better the groups fit the rows.',
}
const upper = (t) => t.charAt(0).toUpperCase() + t.slice(1)
/**
 * Which curve is the main one, and its words: { id, name, title, over: what stands over the picture, label: of the line, note, x, forest }. Only a model with an
 * answer has a loss; one without (`asked`: what was wanted of it) calls its curve as the stage does, where its page names it. forest: nothing is learned, each tree
 * only steadies the scores.
 */
export function curveWords(values, { slug, kind, page = null, asked = null }) {
  const id = MAIN.find((i) => values[i]), plain = { id, name: id ?? '', title: 'How the training went', over: `${upper(id ?? '')} over the steps`, label: 'Loss', note: '', x: 'Step', forest: false }
  if (!asked || kind === 'class' || kind === 'number') return plain
  const own = slug === 'autoencoder' ? ['lost', 'clean', 'loss'].find((i) => values[i]) : id, forest = slug === 'isolation-forest'
  const called = slug === 'autoencoder' ? 'share that is lost in the copies' : slug === 'umap' ? 'cross entropy' : page?.stage?.names?.values?.[own]?.split(',')[0] ?? own ?? '', label = upper(called)
  return { id: own, name: called.charAt(0).toLowerCase() + called.slice(1), title: forest ? 'How the scores settled' : plain.title, over: label, label, note: MEANS[slug] ?? '', x: forest ? 'Tree' : 'Step', forest }
}
/**
 * The points of such a curve: { steps, loss }, without the steps that measure nothing. Of the forest the trees are counted, not the steps: where its first tree is shown cut
 * by cut, those cuts are steps too. The first tree has no scores before it to change, so it is left out.
 */
export function pointsOf(steps, loss, { forest = false, trees = Infinity } = {}) {
  const on = loss.flatMap((v, i) => (Number.isFinite(v) ? [i] : [])), before = forest && on[0] > 1 ? steps[on[0]] - 1 : 0, at = on.map((i) => Math.min(steps[i] - before, trees)), use = on.flatMap((i, q) => (!forest || (at[q] > 1 && at[q] !== at[q - 1]) ? [q] : []))
  return { steps: use.map((q) => at[q]), loss: use.map((q) => loss[on[q]]) }
}
const HELD = ['held', 'heldLoss', 'test', 'testLoss', 'valid', 'validLoss']
/** Which curve is the loss on held-out rows: one of these names, and of the same size as the loss where both begin (elsewhere `held` may count something). */
export const heldOf = ({ loss, ...values }) => HELD.find((id) => {
  const i = values[id]?.findIndex((v, at) => Number.isFinite(v) && Number.isFinite(loss?.[at])) ?? -1, by = i < 0 ? 0 : values[id][i] / loss[i]
  return by > 0.2 && by < 5
}) ?? null
