// What the visitor has decided so far, and what follows from it. One plan for the page:
//   source → table → question (task, target) → columns → model with its settings → place
// Every step has a good answer as soon as the one before is there, so the whole plan stands after one press on a sample.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { loadSet, setOf } from '../../data/index.js'
import { MODELS as LIST } from '../../list.js'
import { loadNumbers } from '../load.js'
import { startValues } from '../parts/Param'
import { advise, whyNot } from './advice.js'
import { widthOf } from './facts.js'
import { changeKind, guessTarget, LIMITS, prepare, readTable, tableOf } from '../../data/import.js'

const MODELS = LIST.filter((m) => m.title)
const EMPTY = {
  stage: 'empty', source: null, progress: null, trouble: null, table: null, guess: null,
  task: 'classification', target: null, off: new Set(), missing: 'median', encode: 'one-hot', scale: 'none',
  slug: null, chosen: false, way: null, settings: null, where: 'browser', open: null, seed: 1, most: null, show: [null, null], touched: false,
}
const HEAD = 4 * 1024 * 1024, SHOWN = 20000 // of a large file the beginning is shown, of made rows so many
const step = (s, now) => (typeof now === 'function' ? { ...s, ...now(s) } : { ...s, ...now })

// The question that comes with a table: what the sample is for, else the column that looks like an answer.
function questionOf(table, set) {
  const guess = guessTarget(table), last = table.columns.at(-1)
  const task = set ? ({ pictures: 'classification' }[set.task] ?? set.task) : guess?.task ?? 'clustering'
  const target = set ? last.at : guess?.at ?? null
  return { guess: set ? { at: last.at, name: last.name, task, why: 'This is what the sample is made for.' } : guess, task, target, off: new Set(table.columns.filter((c) => !c.use && c.at !== target).map((c) => c.at)) }
}

/** `held`: something else of the address comes first (a run that is opened). */
export function usePlan({ set: asked, model: wanted, held = false }) {
  const [s, put] = useReducer(step, { ...EMPTY, slug: wanted ?? null, chosen: !!wanted })
  const turn = useRef(0), stop = useRef(null)

  const arrive = useCallback((table, source, more = {}) => {
    const { set, ...kept } = more
    put((old) => ({ stage: 'ready', table, source, trouble: null, progress: null, show: [null, null], open: old.stage === 'ready' ? old.open : 'data', ...questionOf(table, set), ...kept }))
  }, [])
  /** A file or a text. The page goes on with the first piece; the rest follows. `how`: { separator, decimal, header } set by hand. */
  const read = useCallback(async (from, { name, how } = {}) => {
    const mine = ++turn.current
    stop.current?.abort(); stop.current = new AbortController()
    const source = { kind: typeof from === 'string' ? 'text' : 'file', name: name ?? from.name ?? 'Pasted table', file: typeof from === 'string' ? null : from, from, how }
    const same = !!how // the same file, read in another way: the page stays where it is
    put((old) => ({ ...(same && old.stage === 'ready' ? {} : { stage: 'reading', source }), trouble: null, most: null, touched: false, progress: { read: 0, bytes: from.size ?? from.length, rows: 0 } }))
    const here = (f) => (...a) => { if (mine === turn.current) f(...a) }
    try {
      if (from.size > LIMITS.fileBytes && !/\.(json|jsonl|ndjson|geojson)$/i.test(source.name)) { // too large to be held: its beginning is shown, and the training reads it in pieces
        const text = await from.slice(0, HEAD).arrayBuffer(), cut = new Uint8Array(text).lastIndexOf(10) + 1
        const table = await readTable(new Blob([text.slice(0, cut || HEAD)]), { ...how, name: source.name, signal: stop.current.signal })
        if (mine === turn.current) arrive(Object.assign(table, { whole: false }), { ...source, large: { rows: Number((table.n * from.size / (cut || HEAD)).toPrecision(2)), bytes: from.size, about: true } })
        return true
      }
      const table = await readTable(from, { ...how, name: source.name, signal: stop.current.signal, onProgress: here((progress) => put({ progress })), onPiece: here((first) => arrive(first, source, { progress: { read: 0, bytes: from.size ?? from.length, rows: first.n } })) })
      if (mine === turn.current) put((old) => (old.stage === 'ready' && old.table?.columns.length === table.columns.length ? { table, progress: null, ...(old.touched ? {} : questionOf(table)), source } : { ...questionOf(table), stage: 'ready', table, source, progress: null, open: 'data' }))
      return true
    } catch (e) {
      if (mine !== turn.current) return false
      put((old) => ({ ...(same && old.stage === 'ready' ? {} : { stage: 'empty', source: null }), progress: null, trouble: { code: e.code ?? 'FILE', title: source.kind === 'file' ? `“${source.name}” could not be read` : 'This text could not be read', message: e.friendly ? e.message : 'Something in it can’t be read as a table. Save it as CSV with one row in each line, and try again.' } }))
      return false
    }
  }, [arrive])
  const take = useCallback(async (id, options) => {
    const set = setOf(id), mine = ++turn.current
    if (!set) return
    stop.current?.abort()
    put({ stage: 'reading', source: { kind: 'sample', id, name: set.title }, trouble: null, progress: null })
    try {
      const data = await loadSet(id, options)
      if (mine === turn.current) arrive(tableOf(data), { kind: 'sample', id, name: set.title, options, data }, { set })
    } catch { if (mine === turn.current) put({ stage: 'empty', source: null, trouble: { code: 'SAMPLE', title: 'The sample did not arrive', message: 'The connection was lost on the way. Try it again.' } }) }
  }, [arrive])
  /** Rows that are made while a model learns: { id, bytes, seed, rows, title, task }. Some of them stand in the table. */
  const makeLarge = useCallback(async (large) => {
    const mine = ++turn.current, set = setOf(large.id)
    stop.current?.abort()
    put({ stage: 'reading', source: { kind: 'made', name: large.title ?? set.title }, trouble: null, progress: null })
    const data = await loadSet(large.id, { rows: Math.min(SHOWN, large.rows), seed: large.seed })
    if (mine === turn.current) arrive(Object.assign(tableOf(data), { whole: false }), { kind: 'made', id: large.id, name: set.title.replace(', large', ''), data, large: { rows: large.rows, bytes: large.bytes, made: { id: large.id, bytes: large.bytes, seed: large.seed } } }, { set })
  }, [arrive])
  /** A table that was saved, or that belongs to a run found again: { id, name, table, recipe }, recipe being the choices made with it. */
  const bring = useCallback(({ table, recipe, name, ...source }, more = {}) => {
    turn.current++; stop.current?.abort()
    arrive(table, { kind: 'dataset', name, ...source }, { ...(recipe ? choicesOf(table, recipe) : {}), ...more })
  }, [arrive])
  const taken = useRef(null), now = useRef(asked) // the sample of the address is taken once: after “Another table” it stays away
  now.current = asked
  // the model stays when it was chosen by hand; that of a run found again goes with it
  const leave = useCallback(() => { taken.current = now.current; turn.current++; stop.current?.abort(); put((old) => ({ ...EMPTY, slug: old.chosen === true ? old.slug : null, chosen: old.chosen === true })) }, [])
  const kind = useCallback(async (at, to) => {
    const table = await changeKind(s.table, at, to)
    put((old) => {
      const c = table.columns.find((x) => x.at === at), off = new Set(old.off)
      if (c.use) off.delete(at); else off.add(at)
      return { table, off, touched: true, ...(old.target === at ? answerAs(old, c) : {}) }
    })
  }, [s.table])

  useEffect(() => { if (!asked) taken.current = null; else if (!held && s.stage === 'empty' && !s.trouble && taken.current !== asked) { taken.current = asked; take(asked) } }, [asked, held]) // eslint-disable-line react-hooks/exhaustive-deps

  const { table, source, task, target, off, encode } = s
  const facts = useMemo(() => {
    if (!table) return null
    const answer = target === null ? null : table.columns.find((c) => c.at === target), asks = task === 'classification' || task === 'regression'
    const used = table.columns.filter((c) => !off.has(c.at) && c.at !== target && (c.slot ?? 0) >= 0)
    return { task, answer, asks, used, large: source?.large ?? null, rows: source?.large?.rows ?? table.n, y: !asks ? 'none' : task === 'classification' ? 'class' : 'number', n: table.n, d: widthOf(used, encode), classes: answer?.classes?.length ?? answer?.count ?? 0, target: answer?.name, gaps: used.reduce((a, c) => a + c.missing, 0) }
  }, [table, source, task, target, off, encode])
  const advice = useMemo(() => (facts ? advise(MODELS, facts) : null), [facts])

  // the model: the chosen one as long as it can take the data, else the first on the list
  const fits = facts && s.slug && MODELS.some((m) => m.slug === s.slug) && !whyNot(MODELS.find((m) => m.slug === s.slug), facts)
  const best = advice?.first[0]?.model.slug ?? null, slug = s.chosen && fits ? s.slug : best
  const [model, setModel] = useState(null)
  useEffect(() => {
    let here = true
    if (!slug) { setModel(null); return undefined }
    loadNumbers(slug).then((m) => { if (here && m) setModel(m) })
    return () => { here = false }
  }, [slug])
  const ready = model?.slug === slug ? model : null
  const entry = MODELS.find((m) => m.slug === slug) ?? null
  const params = useMemo(() => (ready ? { ...startValues(ready.params), ...(s.settings?.slug === slug ? s.settings.values : {}) } : {}), [ready, s.settings, slug])
  const way = ready?.ways?.some((w) => w.id === s.way) ? s.way : ready?.ways?.[0]?.id ?? null

  /** The numbers the training gets. Throws a friendly error. */
  const wish = useMemo(() => facts && ({
    target: facts.answer ? (facts.asks ? { name: facts.answer.name, as: task === 'regression' ? 'number' : 'class' } : facts.answer.name) : null,
    features: facts.used.map((c) => c.name), missing: facts.gaps ? s.missing : 'drop', encode, scale: s.scale,
  }), [facts, task, s.missing, encode, s.scale])
  const made = useRef({})
  const numbers = useCallback(() => {
    if (made.current.table !== table || made.current.wish !== wish) made.current = { table, wish, got: prepare(table, wish) }
    return made.current.got
  }, [table, wish])

  return {
    ...s, facts, advice, slug, entry, model: ready, params, way, numbers, wish, put, read, take, makeLarge, bring, leave, kind,
    /** Nothing was changed about a sample: the set itself can be used, and the server can make it on its own. */
    plain: source?.kind === 'sample' && !s.touched && encode === 'one-hot' && s.scale === 'none',
    ask: useCallback((to) => put((old) => ({ touched: true, ...questionTo(old, to) })), []),
    use: useCallback((at, on) => put((old) => { const next = new Set(old.off); for (const a of [at].flat()) if (on) next.delete(a); else next.add(a); return { off: next, touched: true } }), []),
    choose: useCallback((to) => put({ slug: to, chosen: true, way: null }), []),
    set: useCallback((values) => put((old) => ({ settings: { slug, values: old.settings?.slug === slug ? { ...old.settings.values, ...values } : values } })), [slug]),
  }
}

// The choices of a recipe or of the small form of it, as they stand in the plan.
function choicesOf(table, recipe) {
  const ref = (v) => (v !== null && typeof v === 'object' ? v.name : v), at = (name) => table.columns.find((c) => c.name === name)?.at ?? null
  const target = recipe.target ? at(ref(recipe.target)) : null, used = recipe.features ?? recipe.columns, seen = used ? new Set(used.map((v) => at(ref(v)))) : null
  const c = table.columns.find((x) => x.at === target), as = recipe.target?.as ?? recipe.target?.kind ?? c?.kind
  return { target, touched: true, missing: recipe.missing ?? 'median', encode: recipe.encode ?? 'one-hot', scale: recipe.scale ?? 'none', ...(seen ? { off: new Set(table.columns.filter((x) => !seen.has(x.at) && x.at !== target).map((x) => x.at)) } : {}), ...(c ? { task: as === 'class' ? 'classification' : 'regression' } : { task: 'clustering' }) }
}

// Another question: { task } or { target }, and the other one follows.
const answerAs = (s, c) => ({ task: s.task === 'classification' || s.task === 'regression' ? (c.kind === 'class' ? 'classification' : 'regression') : s.task })
function questionTo(s, to) {
  const columns = s.table.columns.filter((c) => (c.slot ?? 0) >= 0), now = columns.find((c) => c.at === s.target)
  if ('target' in to) {
    const c = columns.find((x) => x.at === to.target), off = new Set(s.off)
    off.delete(to.target)
    if (now && now.at !== c?.at && now.kind === 'id') off.add(now.at)
    if (!c) return { target: null, off }
    return { target: c.at, off, task: c.kind === 'class' ? 'classification' : 'regression' }
  }
  const { task } = to
  if (task !== 'classification' && task !== 'regression') return { task }
  const few = (c) => c.kind === 'class' || (c.count !== null && c.count <= 20), suits = (c) => c && (task === 'classification' ? few(c) : c.kind === 'number' || c.kind === 'date')
  if (suits(now)) return { task }
  const other = [...columns].reverse().find(suits)
  return other ? { task, target: other.at } : { task, target: s.target }
}
