// What the visitor has decided so far, and what follows from it. One plan for the page:
//   source → table → question (task, target) → columns → model with its settings → place
// Every step has a good answer as soon as the one before is there, so the whole plan stands after one press on a sample.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { loadSet, setOf } from '../../data/index.js'
import { MODELS as LIST } from '../../list.js'
import { loadNumbers } from '../load.js'
import { startValues } from '../parts/Param'
import { advise, factsOnCard, whyNot } from './advice.js'
import { beginningOf, nameOfLarge } from './job.js'
import { settingsOn } from './measured.js'
import { answerAs, choicesOf, factsOf, questionFor, questionTo } from './asks.js'
import { changeKind, LIMITS, prepare, readTable, tableOf } from '../../data/import.js'

const MODELS = LIST.filter((m) => m.title)
const EMPTY = {
  stage: 'empty', source: null, progress: null, trouble: null, table: null, guess: null,
  task: 'classification', target: null, off: new Set(), missing: 'median', encode: 'one-hot', scale: 'none',
  slug: null, chosen: false, way: null, settings: null, where: 'browser', open: null, seed: 1, most: null, show: [null, null], touched: false,
}
const HEAD = 4 * 1024 * 1024 // of a large file the beginning is shown
const step = (s, now) => (typeof now === 'function' ? { ...s, ...now(s) } : { ...s, ...now })

/** Its answer is still the answer or stays aside, every other column takes part, and none was made something else. */
function asSample({ table, data, target, off, task, asks }) {
  const own = data?.target && [...data.columns, data.target]
  return !!own && off.size === 0 && target === table.columns.at(-1).at && table.columns.every((c, i) => c.kind === own[i].kind) && (!asks || task === (data.target.kind === 'class' ? 'classification' : 'regression'))
}

/** About so many lines has a file, told from its beginning. */
async function linesIn(file) { const part = new Uint8Array(await file.slice(0, HEAD).arrayBuffer()); let n = 0; for (const b of part) if (b === 10) n++; return n * file.size / part.length }

// The question that comes with a table. A model that was chosen before it, by hand or in the address, is asked what it can answer.
const asking = (old, table, source, set) => questionFor(old.chosen === true ? MODELS.find((m) => m.slug === old.slug) : null, table, set, { source, encode: old.encode })

/** `held`: something else of the address comes first (a run that is opened). */
export function usePlan({ set: asked, model: wanted, held = false }) {
  const [s, put] = useReducer(step, { ...EMPTY, slug: wanted ?? null, chosen: !!wanted })
  const turn = useRef(0), stop = useRef(null)

  const arrive = useCallback((table, source, more = {}) => {
    const { set, ...kept } = more
    put((old) => ({ stage: 'ready', table, source, trouble: null, progress: null, show: [null, null], open: old.stage === 'ready' ? old.open : 'data', ...asking(old, table, source, set), ...kept }))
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
      if (source.file && table.format === 'csv' && !table.whole) source.more = { rows: Math.max(table.n, Number((await linesIn(source.file)).toPrecision(3))), bytes: source.file.size, about: true } // cut: a model that learns in pieces can have them all
      if (mine === turn.current) put((old) => (old.stage === 'ready' && old.table?.columns.length === table.columns.length ? { table, progress: null, ...(old.touched ? {} : asking(old, table, source)), source } : { ...asking(old, table, source), stage: 'ready', table, source, progress: null, open: 'data' }))
      return true
    } catch (e) {
      if (mine !== turn.current) return false
      put((old) => ({ ...(same && old.stage === 'ready' ? {} : { stage: 'empty', source: null }), progress: null, trouble: { code: e.code ?? 'FILE', title: source.kind === 'file' ? `“${source.name}” could not be read` : 'This text could not be read', message: e.friendly ? e.message : 'Something in it can’t be read as a table. Save it as CSV with one row in each line, and try again.' } }))
      return false
    }
  }, [arrive])
  /** A table that was cut is learned from to its last row, as a file too large to be held: in pieces. And back. */
  const inPieces = useCallback((on) => put((old) => (old.source?.more ? { source: { ...old.source, large: on ? old.source.more : undefined } } : {})), [])
  /** A sample. One that lies only on the graphics card (`only`) has no table here: the plan stands on its description. */
  const take = useCallback(async (id, options, more = {}) => {
    const set = setOf(id), mine = ++turn.current
    if (!set) return
    stop.current?.abort()
    if (set.only) { put((old) => ({ ...EMPTY, slug: old.slug, chosen: old.chosen, stage: 'ready', source: { kind: 'sample', id, name: set.title, only: set.only }, open: 'data', ...more })); return }
    put({ stage: 'reading', source: { kind: 'sample', id, name: set.title }, trouble: null, progress: null })
    try {
      const data = await loadSet(id, options)
      if (mine === turn.current) arrive(tableOf(data), { kind: 'sample', id, name: set.title, options, data }, { set })
    } catch (e) { if (mine === turn.current) put({ stage: 'empty', source: null, trouble: { code: 'SAMPLE', ...(e.friendly ? { title: 'This sample can’t be opened here', message: e.message } : { title: 'The sample did not arrive', message: 'The connection was lost on the way. Try it again.' }) } }) }
  }, [arrive])
  /** Rows that are made while a model learns: { id, bytes, seed, rows, title, task }. Some of them stand in the table. */
  const makeLarge = useCallback(async (large) => {
    const mine = ++turn.current, set = setOf(large.id)
    stop.current?.abort()
    put({ stage: 'reading', source: { kind: 'made', name: large.title ?? set.title }, trouble: null, progress: null })
    const data = await beginningOf(large.id, large.rows, large.seed)
    if (mine === turn.current) arrive(Object.assign(tableOf(data), { whole: false }), { kind: 'made', id: large.id, name: nameOfLarge(large.id), data, large: { rows: large.rows, bytes: large.bytes, made: { id: large.id, bytes: large.bytes, seed: large.seed } } }, { set })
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
  const byHand = s.chosen && s.slug ? MODELS.find((m) => m.slug === s.slug) ?? null : null
  const facts = useMemo(() => (table ? factsOf({ table, source, task, target, off, encode }) : source?.only ? factsOnCard(setOf(source.id), byHand) : null), [table, source, task, target, off, encode, byHand])
  const advice = useMemo(() => (facts ? advise(MODELS, facts) : null), [facts])

  // the model: the chosen one as long as it can take the data, else the first on the list
  const liked = byHand, why = facts && liked ? whyNot(liked, facts) : null
  const best = advice?.first[0]?.model.slug ?? null, slug = facts && liked && !why ? liked.slug : best
  const [model, setModel] = useState(null)
  useEffect(() => {
    let here = true
    if (!slug) { setModel(null); return undefined }
    loadNumbers(slug).then((m) => { if (here && m) setModel(m) })
    return () => { here = false }
  }, [slug])
  const ready = model?.slug === slug ? model : null
  const entry = MODELS.find((m) => m.slug === slug) ?? null
  // a set that only the graphics card has is so large that the model's own settings don't suit it
  const way = ready?.ways?.some((w) => w.id === s.way) ? s.way : ready?.ways?.[0]?.id ?? null
  const first = useMemo(() => (ready ? { ...startValues(ready.params), ...(facts?.only && settingsOn(facts.only, slug, way)?.params) } : {}), [ready, facts?.only, slug, way]) // eslint-disable-line react-hooks/exhaustive-deps
  const params = useMemo(() => ({ ...first, ...(ready && s.settings?.slug === slug ? s.settings.values : {}) }), [first, ready, s.settings, slug])

  /** The numbers the training gets. Throws a friendly error. */
  const wish = useMemo(() => facts && !facts.only && ({
    target: facts.answer ? (facts.asks ? { name: facts.answer.name, as: task === 'regression' ? 'number' : 'class' } : facts.answer.name) : null,
    features: facts.used.map((c) => c.name), missing: facts.gaps ? s.missing : 'drop', encode, scale: s.scale,
  }), [facts, task, s.missing, encode, s.scale])
  const made = useRef({})
  const numbers = useCallback(() => {
    if (made.current.table !== table || made.current.wish !== wish) made.current = { table, wish, got: prepare(table, wish) }
    return made.current.got
  }, [table, wish])

  return {
    ...s, ...(facts?.only ? { task: facts.task, where: 'gpu' } : {}), facts, advice, slug, entry, model: ready, params, way, numbers, wish, put, read, take, makeLarge, bring, leave, kind,
    /** Is a setting another one than it began with? */
    moved: Object.keys(first).some((k) => params[k] !== first[k]),
    /** The model somebody chose, also while it can't take these data: `unfit` says why then. */
    liked: liked?.slug ?? null, unfit: why && { title: liked.title, why },
    /** The numbers of a sample are as they were, whatever is asked of them: the set itself can be used, and the server can make it on its own. */
    plain: source?.kind === 'sample' && encode === 'one-hot' && s.scale === 'none' && (source.only ? !s.touched && !s.tuned : asSample({ table, data: source.data, target, off, task, asks: facts?.asks })),
    ask: useCallback((to) => put((old) => ({ touched: true, ...questionTo(old, to) })), []),
    use: useCallback((at, on) => put((old) => { const next = new Set(old.off); for (const a of [at].flat()) if (on) next.delete(a); else next.add(a); return { off: next, touched: true } }), []),
    choose: useCallback((to) => put({ slug: to, chosen: true, way: null }), []),
    /** A table that was cut: 'on' when it is learned from in pieces, 'offer' when it could be, as far as the chosen model can do that. */
    pieces: !source?.more || !facts ? null : source.large ? 'on' : (byHand && !why ? byHand.stream : MODELS.some((m) => m.stream && !whyNot(m, facts))) ? 'offer' : null, inPieces,
    /** A large file was counted to its end: from now on its rows are known exactly. */
    counted: useCallback((rows) => put((old) => (old.source?.large?.about ? { source: { ...old.source, large: { ...old.source.large, rows, about: false }, ...(old.source.more && { more: { ...old.source.more, rows, about: false } }) } } : {})), []),
    set: useCallback((values) => put((old) => ({ settings: { slug, values: old.settings?.slug === slug ? { ...old.settings.values, ...values } : values } })), [slug]),
  }
}
