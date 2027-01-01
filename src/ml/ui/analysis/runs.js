// Runs beside each other: one run as plain data that can be kept, and what several of them say when they are compared.
//
//   runOf(source, { id, name, at, data, model, task, title }) → a run for <SideBySide>; source: a Training (ui/run/training.js) or a run of the server
//   compareRuns(runs, best, { target, scoreNames }) → { kind, score, list, best, next, duel, same, alike } (see below). scoreNames: scoresOf(…models) of facts.js
import * as A from '../../core/analysis.js'
import { SCORES } from '../../core/metrics.js'
import { atOnce, curvesOf, factsOf, shownScore } from './facts.js'
import * as S from './say.js'

const thin = (list, on) => on.map((i) => list[i] ?? null), MOST = 300
/** A curve has at most MOST places, the first and the last among them. */
function few({ steps, values }) {
  const n = steps.length, on = n <= MOST ? steps.map((_, i) => i) : Array.from({ length: MOST }, (_, i) => Math.round((i * (n - 1)) / (MOST - 1)))
  return { step: thin(steps, on), ...Object.fromEntries(Object.entries(values).map(([id, v]) => [id, thin(v, on)])) }
}

export function runOf(source, { id = null, name = null, at = null, data = null, model = null, task = null, title = null } = {}) {
  const result = source.result ?? source, job = source.job ?? source, slug = job.slug ?? result.slug ?? source.model, table = data ?? (job.data?.X ? job.data : null), f = factsOf({ model: model?.model ?? model, task, data: table, result })
  const numbers = result.data?.numbers, rows = numbers && f.at?.rows ? Int32Array.from(f.at.rows, (i) => numbers[i]) : f.at?.rows // of a large file: the numbers of the rows in the file, as the server sends them
  return {
    id: id ?? source.id ?? `${slug}-${result.seed}-${Math.round(result.ms ?? 0)}`, name: name ?? source.name ?? title ?? S.nameOfId(slug), model: slug, title, way: result.way ?? job.way ?? null, params: { ...(result.params ?? job.params) }, seed: result.seed ?? job.seed ?? null,
    where: source.where ?? job.where ?? 'browser', task, kind: f.kind, scores: result.scores ?? { train: {}, test: null }, curves: few(curvesOf(source.curves ?? result.curves ?? source.frames)), ms: result.ms ?? null, at: at ?? source.createdAt ?? null,
    data: { title: table?.title ?? source.data?.title ?? null, n: table?.n ?? source.data?.n ?? null, d: table?.d ?? source.data?.d ?? null, target: table?.target?.name ?? null }, n: result.n ?? null,
    held: f.held && f.at?.y ? { rows, truth: f.at.y, predictions: f.at.p, n: f.tested, every: result.held.every ?? 1 } : null, // n: rows that were scored, more than are kept when the file was large. every: the server sent only each k-th of those kept
  }
}

/** The same training twice: model, way, settings, seed and answers. */
const told = ({ model, way, params, seed, n }) => JSON.stringify([model, way, Object.entries(params ?? {}).sort(([a], [b]) => (a < b ? -1 : 1)), seed, n])
const twins = (a, b) => {
  if (a.seed == null || told(a) !== told(b)) return false
  const x = a.held, y = b.held, both = x && y && (x.rows && y.rows ? shared(x, y) : equal(x.rows ?? null, y.rows ?? null) ? [x, y] : null)
  return !x && !y ? true : !!both && both[0].predictions.length === both[1].predictions.length && Array.prototype.every.call(both[0].predictions, (v, i) => close(v, both[1].predictions[i]))
}
const close = (a, b) => a === b || Math.abs(a - b) <= 2e-5 * Math.max(Math.abs(a), Math.abs(b)) // the server sends 6 digits
const MAIN = { class: ['accuracy'], number: ['mae', 'rmse', 'r2'], groups: ['silhouette'], other: [] }
/** The rows both were measured on, when the server sent only every k-th answer of one or both: then those that came of both stand for all. null when they are others. */
function shared(x, y) {
  if (equal(x.rows, y.rows)) return [x, y]
  const a = x.every ?? 1, b = y.every ?? 1
  if (a === b || countedOf(x) !== countedOf(y)) return null
  let step = Math.max(a, b); while (step % a || step % b) step++
  const some = (h, k) => { const on = Array.from({ length: Math.ceil((h.rows.length * k) / step) }, (_, i) => (i * step) / k).filter((i) => i < h.rows.length), take = (list) => on.map((i) => list[i]); return { rows: take(h.rows), truth: take(h.truth), predictions: take(h.predictions), n: countedOf(h) } }, u = some(x, a), v = some(y, b)
  return u.rows.length && equal(u.rows, v.rows) ? [u, v] : null
}
const countedOf = (held) => held.n ?? held.truth.length
const equal = (a, b) => a === b || (!!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]))
const scoreOf = (run, id) => { const s = run.scores?.test ?? (run.kind === 'class' || run.kind === 'number' ? null : run.scores?.train); return s && Number.isFinite(s[id]) ? s[id] : NaN }
const kindOf = (run) => run.kind ?? ({ classification: 'class', regression: 'number', clustering: 'groups' })[run.task] ?? 'other'

/**
 * list: for each run { run, value, text, low, high, beside (one against the best: duel or twoShares), rank }. score: { id, label, form, up }.
 * alike: all learned the same thing from the same table. twice: the best two are the same training. same: the best two were measured on the same rows, null when nobody can tell. best, next: entries of the list or null.
 */
export function compareRuns(runs, chosen = null, { target = '', scoreNames = SCORES } = {}) {
  const kind = kindOf(runs[0] ?? {}), first = runs[0]?.data ?? {}, alike = runs.every((r) => kindOf(r) === kind && ['title', 'n', 'd', 'target'].every((k) => r.data?.[k] === first[k]))
  const ids = [...MAIN[kind], ...Object.keys(runs[0]?.scores?.test ?? runs[0]?.scores?.train ?? {})], id = ids.find((i) => scoreNames[i] && runs.every((r) => Number.isFinite(scoreOf(r, i)))) ?? ids.find((i) => scoreNames[i] && runs.some((r) => Number.isFinite(scoreOf(r, i))))
  const how = scoreNames[id], unit = ['mae', 'rmse'].includes(id), score = id ? { id, label: id === 'mae' ? 'Mean error' : how.label, form: how.form, up: how.better !== 'down' } : null
  const list = runs.map((run) => { const value = score ? scoreOf(run, id) : NaN, n = run.held?.n ?? run.held?.truth.length ?? 0, exact = id === 'mae' && n && A.residualsOf(run.held.truth, run.held.predictions).exact, range = id === 'accuracy' && n ? A.shareRange(Math.round(value * n), n) : null; return { run, value, text: !Number.isFinite(value) ? 'not measured' : exact ? 'about 0' : unit ? S.value(value, target) : shownScore(value, score.form), low: range?.[0], high: range?.[1], beside: null, rank: 0 } })
  const ranked = alike && score ? list.filter((e) => Number.isFinite(e.value)).sort((a, b) => (score.up ? b.value - a.value : a.value - b.value)) : []
  ranked.forEach((e, i) => { e.rank = i + 1 })
  const best = ranked.find((e) => e.run.id === chosen && e.value === ranked[0].value) ?? ranked[0] ?? null, next = ranked.find((e) => e !== best) ?? null
  const against = (a, b) => {
    const x = a.run.held, y = b.run.held
    if (!x || !y || (kind !== 'class' && kind !== 'number')) return { same: null, d: null }
    const both = x.rows && y.rows && shared(x, y)
    if (both) { const [u, v] = both; return { same: true, part: countedOf(x) > u.truth.length, d: A.duel(u.truth, u.predictions, v.predictions, { classes: kind === 'class', power: 1 }) } }
    return { same: (x.rows && y.rows) || countedOf(x) !== countedOf(y) ? false : null, d: kind === 'class' ? A.twoShares(Math.round(a.value * countedOf(x)), countedOf(x), Math.round(b.value * countedOf(y)), countedOf(y)) : null }
  }
  if (best) for (const e of ranked) if (e !== best) e.beside = against(best, e)
  return { kind, score, list, alike, best, next, twice: !!next && close(best.value, next.value) && twins(best.run, next.run), duel: next?.beside?.d ?? null, same: next?.beside ? next.beside.same : true }
}

/** How a setting reads. p: its entry in model.params, or nothing when the model is not at hand. */
export function settingText(p, v) {
  if (v === null || v === undefined) return 'as it comes'
  if (typeof v === 'boolean') return v ? 'on' : 'off'
  if (p?.kind === 'choice') return String((p.choices ?? []).find((c) => (Array.isArray(c) ? c[0] : c) === v)?.[1] ?? v)
  if (Array.isArray(v)) return v.join(', ')
  return typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : S.plain(v)) : String(v)
}
/**
 * What is not the same: [{ id, label, cells: [text for each run] }]. models: by slug, { params, ways } for the names of settings, or nothing yet.
 * Runs of one model show each setting that differs; runs of different models show only what was changed by hand, in one line.
 */
export function differences(runs, models = {}) {
  const rows = [], put = (id, label, cells) => { if (new Set(cells).size > 1) rows.push({ id, label, cells }) }
  const one = runs.every((r) => r.model === runs[0].model), paramsOf = (r) => (models[r.model]?.params ?? Object.keys(r.params ?? {}).map((id) => ({ id }))).filter((p) => !p.ways || p.ways.includes(r.way)), name = (p) => p.label ?? S.nameOfId(p.id)
  const title = (r) => r.title ?? S.nameOfId(r.model)
  if (!runs.every((r) => r.name === title(r))) put('model', 'Model', runs.map(title)) // else the heads say it
  put('data', 'Table', runs.map((r) => r.data?.title ?? 'a table without a name')); put('rows', 'Rows to learn from', runs.map((r) => (r.n?.train ? r.n.train.toLocaleString('en-US') : '–')))
  put('way', 'Way', runs.map((r) => models[r.model]?.ways?.find((w) => w.id === r.way)?.label ?? (r.way ? S.nameOfId(r.way) : 'the only one')))
  if (one) for (const id of new Set(runs.flatMap((r) => paramsOf(r).map((p) => p.id)))) { const p = (models[runs[0].model]?.params ?? []).find((e) => e.id === id) ?? { id }; put(`p-${id}`, name(p), runs.map((r) => (paramsOf(r).some((e) => e.id === id) ? settingText(p, r.params?.[id]) : 'not used'))) }
  else put('params', 'Settings changed', runs.map((r) => paramsOf(r).filter((p) => 'def' in p && r.params?.[p.id] !== undefined && JSON.stringify(r.params[p.id]) !== JSON.stringify(p.def)).map((p) => `${name(p)} ${settingText(p, r.params[p.id])}`).join(', ') || 'none'))
  put('ms', 'Training time', runs.map((r) => S.time(r.ms))); put('where', 'Trained', runs.map((r) => ({ browser: 'in this browser', server: 'on the server', gpu: 'on a graphics card' })[r.where] ?? 'elsewhere'))
  put('seed', 'Seed', runs.map((r) => String(r.seed ?? '–')))
  return rows
}
/** All scores in rows: [{ id, label, cells: [{ text, best }] }], on held-out rows, and how good the main one is on the rows they learned from. */
export function scoreRows(runs, C, { target = '', scoreNames: known = SCORES } = {}) {
  const part = (r) => (r.scores?.test && Object.keys(r.scores.test).length ? r.scores.test : C.kind === 'class' || C.kind === 'number' ? {} : r.scores?.train ?? {}), ids = Object.keys(known).filter((id) => runs.some((r) => Number.isFinite(part(r)[id])))
  const write = (id, v) => (!Number.isFinite(v) ? '–' : id === 'mae' || id === 'rmse' ? S.value(v, target) : shownScore(v, known[id].form))
  const line = (id, label, values) => { const real = values.filter(Number.isFinite), top = C.alike && real.length > 1 ? (known[id].better === 'up' ? Math.max(...real) : Math.min(...real)) : NaN, all = real.every((v) => v === top); return { id: label === known[id].label ? id : `${id}-seen`, label, cells: values.map((v) => ({ text: write(id, v), best: !all && v === top && label === known[id].label })) } }
  const order = [...new Set([C.score?.id, ...ids].filter((id) => ids.includes(id)))].slice(0, 5), rows = order.map((id) => line(id, known[id].label, runs.map((r) => part(r)[id])))
  if (C.score && known[C.score.id] && runs.some((r) => r.scores?.test && Number.isFinite(r.scores?.train?.[C.score.id]))) rows.push(line(C.score.id, `${known[C.score.id].label} on the rows it learned from`, runs.map((r) => r.scores?.train?.[C.score.id])))
  return rows
}

/**
 * The curves of the runs on one picture. Losses are only counted the same way in runs of one model on one table; others are drawn from
 * their first value, 1, to their lowest, 0. without: the names of those that were worked out at once and so have no curve. */
export function curvesBeside(runs, tones) {
  const at = runs.map((r) => atOnce(r.model, r.way)), of = runs.map((r, i) => { if (at[i]) return null; const { step, ...values } = r.curves ?? {}, id = ['loss', 'error', 'inertia'].find((i) => values[i]?.filter(Number.isFinite).length > 1); return id ? { id, x: step, y: values[id] } : null }), have = of.filter(Boolean)
  if (have.length < 2) return null
  const drawn = runs.filter((r, i) => of[i]), raw = drawn.every((r) => r.model === drawn[0].model && r.data?.title === drawn[0].data?.title) && have.every((c) => c.id === have[0].id)
  const lines = of.flatMap((c, i) => {
    if (!c) return []
    const x = [], y = []; c.y.forEach((v, j) => { if (Number.isFinite(v)) { x.push(c.x[j]); y.push(v) } })
    if (raw) return [{ label: runs[i].name, x, y, tone: tones[i] }]
    const a = y[0], b = Math.min(...y), last = x.at(-1) || 1
    return a > b ? [{ label: runs[i].name, x: x.map((v) => v / last), y: y.map((v) => (v - b) / (a - b)), tone: tones[i] }] : []
  })
  return lines.length > 1 ? { raw, lines, without: runs.filter((r, i) => at[i]).map((r) => r.name) } : null
}
