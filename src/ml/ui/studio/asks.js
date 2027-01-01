// What is asked of a table: { task, target, off }, the columns by their place.
//
//   questionOf(table, set)           the question that comes with a table: what the sample is for, else the column that looks like an answer
//   questionFor(model, table, set)   the same, but one that this model can answer, if the table has one. `tuned` says that it was changed for the model
//   questionTo(s, to)                another question: { task } or { target }, and the other one follows
//   choicesOf(table, recipe)         the choices of a recipe or of the small form of it
//   factsOf(s)                       what is known of table and question, for advice.js
import { guessTarget } from '../../data/import.js'
import { TASKS, whyNot } from './advice.js'
import { widthOf } from './facts.js'

const asksFor = (task) => task === 'classification' || task === 'regression'

export function questionOf(table, set) {
  const guess = guessTarget(table), last = table.columns.at(-1)
  const task = set ? ({ pictures: 'classification' }[set.task] ?? set.task) : guess?.task ?? 'clustering'
  const target = set ? last.at : guess?.at ?? null
  return { guess: set ? { at: last.at, name: last.name, task, why: 'This is what the sample is made for.' } : guess, task, target, off: new Set(table.columns.filter((c) => !c.use && c.at !== target).map((c) => c.at)), tuned: false }
}

export function questionFor(model, table, set, { source, encode }) {
  const own = questionOf(table, set), fits = (q) => !whyNot(model, factsOf({ table, source, encode, ...q }))
  if (!model || fits(own)) return own
  const tasks = TASKS.map((t) => t.id).sort((a, b) => (b === model.task) - (a === model.task))
  for (const task of tasks) {
    const q = { ...own, ...questionTo({ ...own, table }, { task }), tuned: true }, c = table.columns.find((x) => x.at === q.target)
    if (fits(q) && (task !== 'classification' || c.kind === 'class')) return asksFor(task) ? { ...q, guess: { at: c.at, name: c.name, task, why: `${model.title} predicts a ${task === 'classification' ? 'category' : 'number'}.` } } : q // few different numbers are no category that anybody asked for
  }
  return own
}

export const answerAs = (s, c) => ({ task: asksFor(s.task) ? (c.kind === 'class' ? 'classification' : 'regression') : s.task })
export function questionTo(s, to) {
  const columns = s.table.columns.filter((c) => (c.slot ?? 0) >= 0), now = columns.find((c) => c.at === s.target)
  if ('target' in to) {
    const c = columns.find((x) => x.at === to.target), off = new Set(s.off)
    off.delete(to.target)
    if (now && now.at !== c?.at && now.kind === 'id') off.add(now.at)
    if (!c) return { target: null, off }
    return { target: c.at, off, task: c.kind === 'class' ? 'classification' : 'regression' }
  }
  const { task } = to
  if (!asksFor(task)) return { task }
  const few = (c) => c.kind === 'class' || (c.count !== null && c.count <= 20), suits = (c) => c && (task === 'classification' ? few(c) : c.kind === 'number' || c.kind === 'date')
  if (suits(now)) return { task }
  const other = [...columns].reverse().find(suits)
  return other ? { task, target: other.at } : { task, target: s.target }
}

export function choicesOf(table, recipe) {
  const ref = (v) => (v !== null && typeof v === 'object' ? v.name : v), at = (name) => table.columns.find((c) => c.name === name)?.at ?? null
  const target = recipe.target ? at(ref(recipe.target)) : null, used = recipe.features ?? recipe.columns, seen = used ? new Set(used.map((v) => at(ref(v)))) : null
  const c = table.columns.find((x) => x.at === target), as = recipe.target?.as ?? recipe.target?.kind ?? c?.kind
  return { target, touched: true, missing: recipe.missing ?? 'median', encode: recipe.encode ?? 'one-hot', scale: recipe.scale ?? 'none', ...(seen ? { off: new Set(table.columns.filter((x) => !seen.has(x.at) && x.at !== target).map((x) => x.at)) } : {}), ...(c ? { task: as === 'class' ? 'classification' : 'regression' } : { task: 'clustering' }) }
}

export function factsOf({ table, source, task, target, off, encode }) {
  const answer = target === null ? null : table.columns.find((c) => c.at === target), asks = asksFor(task)
  const used = table.columns.filter((c) => !off.has(c.at) && c.at !== target && (c.slot ?? 0) >= 0)
  return { task, answer, asks, used, large: source?.large ?? null, rows: source?.large?.rows ?? table.n, y: !asks ? 'none' : task === 'classification' ? 'class' : 'number', n: table.n, d: widthOf(used, encode), classes: answer?.classes?.length ?? answer?.count ?? 0, target: answer?.name, gaps: used.reduce((a, c) => a + c.missing, 0) }
}
