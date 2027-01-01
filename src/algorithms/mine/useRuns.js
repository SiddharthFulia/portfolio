// The runs of a visitor as a list that grows: those of this visit (store.js) and, page by
// page, those the server has kept.
//
//   const list = useRuns({ slug })                         or { verdict, lang, level, section }
//   list.runs · list.total · list.state: 'loading' | 'ready' | 'away' | 'old'
//   list.more: () => …, null when that is all · list.busy · list.again() · list.drop(run)
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlgoError, deleteRun, listRuns } from './api.js'
import { known } from './begun.js'
import { dropFresh, useMine } from './store.js'

const among = (wanted, value) => !wanted || wanted.split(',').includes(value)

/** `placeOf(slug)` → { level: its path, sections } for the filters that a run itself doesn't know. */
export default function useRuns(where, placeOf) {
  const { fresh, phase } = useMine(), key = JSON.stringify(where)
  const [got, setGot] = useState({ key: null, runs: [], next: null, total: 0, state: 'loading' }), [busy, setBusy] = useState(false), [turn, setTurn] = useState(0)
  const stop = useRef(null)
  const old = phase === 'old'

  useEffect(() => {
    if (old) return undefined
    const mine = new AbortController()
    stop.current = mine
    setGot((was) => ({ ...was, state: was.key === key && was.runs.length ? 'ready' : 'loading' }))
    // Nobody is known here: then there is nothing to ask for.
    const asked = known() ? listRuns(JSON.parse(key), mine.signal) : Promise.resolve({ runs: [], next: null, total: 0 })
    asked.then(
      (page) => { if (!mine.signal.aborted) setGot({ key, runs: page.runs, next: page.next ?? null, total: page.total ?? page.runs.length, state: 'ready' }) },
      (e) => { if (!mine.signal.aborted) setGot({ key, runs: [], next: null, total: 0, state: e instanceof AlgoError && e.code === 'OLD' ? 'old' : 'away', say: e.message }) },
    )
    return () => mine.abort()
  }, [key, old, turn])

  const more = useCallback(() => {
    const signal = stop.current?.signal
    setBusy(true)
    listRuns({ ...JSON.parse(key), after: got.next }, signal).then(
      (page) => { if (!signal?.aborted) setGot((was) => ({ ...was, runs: [...was.runs, ...page.runs.filter((r) => !was.runs.some((x) => x.id === r.id))], next: page.next ?? null, missed: null })) },
      (e) => { if (!signal?.aborted) setGot((was) => ({ ...was, missed: e.message })) },
    ).finally(() => setBusy(false))
  }, [key, got.next])

  const drop = useCallback(async (run) => {
    if (run.id) await deleteRun(run.id)
    dropFresh(run)
    setGot((was) => (was.runs.some((r) => r.id === run.id) ? { ...was, runs: was.runs.filter((r) => r.id !== run.id), total: Math.max(0, was.total - 1) } : was))
  }, [])

  const here = got.key === key ? got : { ...got, state: old ? 'old' : 'loading' }
  const runs = useMemo(() => {
    const w = JSON.parse(key)
    const fits = (r) => among(w.slug, r.slug) && among(w.verdict, r.verdict) && among(w.lang, r.lang) && (!(w.level || w.section) || (() => { const p = placeOf?.(r.slug); return !!p && among(w.level, p.level) && (!w.section || p.sections.some((s) => among(w.section, s))) })())
    const mine = fresh.filter(fits), ids = new Set(mine.map((r) => r.id).filter(Boolean))
    return { mine, all: [...mine, ...here.runs.filter((r) => !ids.has(r.id))] }
  }, [fresh, here.runs, key, placeOf])
  const unseen = runs.mine.filter((r) => !here.runs.some((x) => x.id === r.id)).length
  return { runs: runs.all, total: Math.max(runs.all.length, here.total + unseen), state: old ? 'old' : here.state, say: here.say, missed: here.missed, more: here.next && !old ? more : null, busy, again: () => setTurn(turn + 1), drop }
}
