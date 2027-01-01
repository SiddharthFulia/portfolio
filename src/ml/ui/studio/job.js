// Between the plan and the training: what a run is started with, what the page has to know about it afterwards, and the way
// back to a run that was started on another day.
//
//   jobOf(plan, { where })         → { start, … }      start goes to t.start(), the rest is for the page
//   jobAgain(t, id, flow)          → the same for a run that t.open() has found, and the plan it was made with
//   jobOfFile(saved)               → the same for a model that was downloaded, with a `run` that answers
import { wakeModel } from '../../core/client.js'
import { loadSet, setOf } from '../../data/index.js'
import { prepare, tableOf, wishOf } from '../../data/import.js'
import { MODELS } from '../../list.js'
import { loadModel } from '../load.js'
import { rowsFor } from './advice.js'
import { fieldsOf, tellingPair } from './facts.js'
import { sampleOf } from './sample.js'

export const SHOWN = 20000 // of rows that are made while a model learns, so many stand in the table
export const beginningOf = (id, rows, seed) => loadSet(id, { rows: Math.min(SHOWN, rows), seed })
export const nameOfLarge = (id) => setOf(id).title.replace(', large', '')
const entryOf = (slug) => MODELS.find((m) => m.slug === slug && m.title) ?? null
const fail = (title, message) => Object.assign(new Error(message), { friendly: true, title })
const numbersOnly = (data) => !data.columns.some((c) => c.kind === 'class')

/** What starts the same run again, as one text: to see whether the plan has moved on. */
export const keyOf = (plan, where = plan.where) => JSON.stringify([plan.source, plan.slug, plan.params, plan.way, plan.wish, plan.most, plan.show, where], (k, v) => (k === 'data' || k === 'from' || k === 'file' || k === 'more' ? undefined : k === 'large' && v ? [v.bytes, v.made] : v))

/** The two columns of the picture: those that were chosen, else the two that tell the most. */
function pairOf(chosen, data) {
  const best = tellingPair(data), [x, y] = chosen.map((name) => data.names.indexOf(name))
  if (x < 0 && y < 0) return best
  const other = (taken) => best.find((j) => j !== taken) ?? taken
  return [x < 0 ? other(y) : x, y < 0 ? other(x) : y]
}

/** A set that only the card has: the order names it, and what the page shows of it comes back with the run. */
async function jobOnCard(plan) {
  const { slug, entry, model, source, facts, params, way, seed } = plan, { page } = await loadModel(slug), where = 'gpu'
  const name = `${source.name}, ${entry.title}`.slice(0, 80), rows = Math.min(rowsFor(entry, facts.n), plan.most ?? Infinity), base = { slug, params, way, seed, where, name }
  return { start: { ...base, data: null, from: { set: source.id, rows } }, ...base, only: source.id, model, page, entry, table: null, source, data: null, show: [0, 1], full: null, fields: null, notes: [], task: facts.task, rows, d: facts.d, large: null, names: null, key: keyOf(plan, where) }
}

export async function jobOf(plan, { where = plan.where } = {}) {
  if (plan.facts.only) return jobOnCard(plan)
  const { slug, entry, model, source, table, facts, params, way, seed } = plan, got = plan.numbers(), { page } = await loadModel(slug)
  const set = source.data, same = plan.plain && got.data.n === set.n && got.data.d === set.d && numbersOnly(set)
  const name = `${source.name}, ${entry.title}`.slice(0, 80), base = { slug, params, way, seed, where, name }, streams = facts.large && entry.stream
  const all = same ? set : set?.picture && got.data.d === set.d ? { ...got.data, picture: set.picture, shape: set.shape } : got.data
  const data = streams ? null : sampleOf(all, Math.min(rowsFor(entry, all.n), plan.most ?? Infinity), seed), pair = pairOf(plan.show, data ?? all), wish = wishOf(got.recipe)
  const start = streams
    ? { ...base, ...(facts.large.made ? { large: facts.large.made } : { file: source.file, recipe: wish, asked: source.how }) }
    : { ...base, data, show: pair, ...(same && data.n === set.n ? { from: { set: source.id, ...(setOf(source.id).made ? { rows: set.n, seed: source.options?.seed ?? 1, noise: source.options?.noise } : {}) } } : data.of ? { from: { rows: data.of } } : {}) }
  return { start, slug, params, way, seed, where, model, page, entry, table, source, data, show: pair, full: got.recipe, fields: fieldsOf(table, got.recipe), notes: got.notes, task: facts.task, rows: streams ? facts.rows : data.n, d: all.d, large: streams ? facts.large : null, names: all.names, key: keyOf(plan, where), name }
}

// ── What the form for own values needs is kept with the number of the run: names and ranges of the columns, never a row. ──
const KEY = 'sid-ml-forms', MOST = 30, LARGEST = 60000
const forms = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
export function keepForm(id, { task, full, fields, name, rows, large }) {
  const form = { at: Date.now(), task, recipe: full, fields, name, ...(large ? { rows, large } : {}) }
  if (JSON.stringify(form).length > LARGEST) return
  const all = Object.entries({ ...forms(), [id]: form }).sort((a, b) => b[1].at - a[1].at).slice(0, MOST)
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(all))) } catch { /* then the form is only there today */ }
}

export async function jobAgain(t, id, { openDataset }) {
  const { slug, params, way, seed, where, name, of } = t.job, entry = entryOf(slug), loaded = await loadModel(slug), form = forms()[id] ?? null
  if (!entry || !loaded) throw fail('This run can’t be shown', 'Its model is not here any more.')
  let plan = null, table = null, full = form?.recipe ?? null, data = null, rows = of?.rows ?? form?.rows ?? null
  const task = form?.task ?? (entry.needs?.y === 'either' ? (of?.classes ? 'classification' : 'regression') : entry.task === 'pictures' ? 'classification' : entry.task)
  const set = of?.kind === 'set' ? setOf(of.id) : null, chosen = { slug, chosen: 'run', way, settings: { slug, values: params }, where: where ?? 'browser', seed: seed ?? 1, open: null }
  try {
    if (set?.only) plan = { kind: 'sample', id: of.id, name: set.title, only: set.only, chosen }
    else if (set) {
      const from = of.from ?? {}, options = set.made ? { rows: of.rows, seed: from.seed, noise: from.noise } : undefined
      data = await loadSet(of.id, options); table = tableOf(data)
      plan = { kind: 'sample', id: of.id, name: set.title, options, data, set, chosen: { ...chosen, task } }
    } else if (form?.large?.made) { // rows out of a seed: the beginning of them is made again
      const { made } = form.large
      data = await beginningOf(made.id, form.rows, made.seed); table = Object.assign(tableOf(data), { whole: false })
      plan = { kind: 'made', id: made.id, name: nameOfLarge(made.id), data, large: form.large, recipe: wishOf(full), chosen: { ...chosen, task, set: setOf(made.id) } }
      data = null
    } else if (of?.kind === 'dataset') {
      const saved = await openDataset(of.id)
      table = saved.table
      const got = prepare(table, form?.recipe ?? saved.recipe ?? {})
      data = got.data; full = got.recipe; plan = { kind: 'dataset', id: of.id, name: saved.name, recipe: wishOf(got.recipe), chosen: { ...chosen, task } }
    }
    if (set && !set.only) full = prepare(table, { target: data.target ? { name: table.columns.at(-1).name, as: data.target.kind === 'class' ? 'class' : 'number' } : null, missing: 'median' }).recipe
  } catch { table = null; data = null; plan = null } // the rows are gone: the run is shown without them
  if (data && rows && data.n !== rows) data = null // a part of them was drawn by chance
  const fields = table && full ? fieldsOf(table, full) : form?.fields ?? null
  return { plan, table, job: { slug, params, way, seed, where: where ?? 'browser', ...(plan?.only && { only: of.id }), model: loaded.model, page: loaded.page, entry, table, source: plan ?? { kind: 'run', name: name ?? entry.title }, data, show: data ? tellingPair(data) : [0, 1], full, fields, notes: [], task, rows, d: of?.features ?? data?.d ?? null, large: form?.large ?? null, names: data?.names ?? null, key: null, name: name ?? entry.title, again: true } }
}

/** Is this file a model from here? The beginning says it. → what is in it, or null. */
export async function savedModel(file) {
  if (!(file instanceof Blob) || file.size > 64 * 1024 * 1024 || !/^\s*\{\s*"made"\s*:\s*"siddharthfulia\.com\/ml"/.test(await file.slice(0, 200).text())) return null
  try { return JSON.parse(await file.text()) } catch { throw fail('This model could not be opened', 'The file is damaged or was cut off. Download the model once more.') }
}
export async function jobOfFile(saved) {
  const entry = entryOf(saved.model), loaded = entry && await loadModel(saved.model)
  if (!loaded) throw fail('This model could not be opened', 'It was made with a model that is not here.')
  if (saved.recipe?.v !== 1 || !Array.isArray(saved.recipe.columns) || !Array.isArray(saved.fields)) throw fail('This model could not be opened', 'The file holds the trained model, but not the columns it learned from. Take the one from “Keep the model”.')
  const woken = wakeModel(saved.model, saved.state, saved.params), { recipe, fields } = saved
  const first = new Float64Array(recipe.columns.reduce((s, c) => s + (c.hot ? c.hot.length : 1), 0))
  try { await woken.result; await woken.predict(first, 1, {}) } catch { woken.drop(); throw fail('This model could not be opened', 'The file is damaged or was changed. Download the model once more.') }
  const result = { way: saved.way, params: saved.params, seed: saved.seed, scores: saved.scores ?? { train: {}, test: null }, rows: {} }
  const run = { predict: woken.predict, save: async () => saved.state, end: woken.drop, result }
  return { run, slug: saved.model, model: loaded.model, page: loaded.page, entry, table: null, data: null, source: { kind: 'model', name: String(saved.name ?? entry.title) }, full: recipe, fields, notes: [], task: saved.task ?? entry.task, name: String(saved.name ?? entry.title) }
}
