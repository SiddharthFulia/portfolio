// Lists that fill themselves while the visitor scrolls.
//
//   const feed = useAutoLoad({ key: `${search}|${status}`, load })
//   <AutoLoad feed={feed} className="grid …" skeleton={<Card />}>{feed.items.map(…)}</AutoLoad>
//
//   load({ page, count, limit, signal }) → { items, total, done, meta } or { error }
//     page counts from 1, count is how many are already here. Without `done` the
//     list ends when `total` is reached or an answer comes back empty.
//   key      another key is another list: it starts from the top and whatever is
//            still on its way for the old one is dropped. null = nothing to load.
//   size     rows per page, for lists that change while you look at them. The next
//            page then follows from what is loaded, so a deleted row never makes
//            the next page skip one, and refresh() works.
//   gap      least time between two requests, in ms.
//   again    another value asks for the newest rows again, like refresh().
//   live     (item) => true while it still changes; refresh() covers these rows.
//   remember a name: Back from a detail page finds the list where it was left.
//
// A source that says "too many requests" is asked again after a while, twice. The
// placeholders stay meanwhile and `waits` ({ from, until }) says until when, so the
// list can tell the visitor. Only then, or after another error, it stops.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigationType } from 'react-router-dom'

export const BUSY = /429|rate.?limit|too many/i
const WAITS = [8, 20]    // seconds before asking a busy source again, unless it names a time
const DRY = 3            // answers in a row without anything new
const GIVE_UP = 35_000

const places = new Map()
const byId = (x) => x.id
const BLANK = { key: undefined, items: [], total: null, meta: null, status: 'first', error: '', waits: null, added: 0, batches: 0, stale: '' }

// The newest rows on top of what is loaded: rows that are still the same keep
// their object, rows that left the window are gone, the rest stays as it was.
function merge(old, top, id, whole) {
  const ids = new Set(top.map(id))
  const had = new Map(old.map((x) => [id(x), x]))
  let cut = -1
  old.forEach((x, i) => { if (ids.has(id(x))) cut = i })
  const head = top.map((x) => (JSON.stringify(had.get(id(x))) === JSON.stringify(x) ? had.get(id(x)) : x))
  const list = whole ? head : [...head, ...old.slice(cut + 1)]
  return list.length === old.length && list.every((x, i) => x === old[i]) ? old : list
}

export function useAutoLoad(options) {
  const { key, remember, again } = options
  const opts = useRef(options)
  opts.current = options

  const back = useNavigationType() === 'POP'
  const [state, setState] = useState(() => {
    const was = back && remember && places.get(remember)
    return was && was.state.key === key ? { ...was.state, place: was.place } : BLANK
  })
  const now = useRef(state)
  const set = useCallback((patch) => { now.current = { ...now.current, ...patch }; setState(now.current) }, [])

  const run = useRef(null)
  const lastAsked = useRef(0)
  const host = useRef(null)      // the list element, given by <AutoLoad>
  const waiting = useRef(null)

  // One request, never sooner than the gap allows. null: the list has moved on.
  const askOnce = useCallback(async (mine, request, least) => {
    const { signal } = mine.over
    const wait = lastAsked.current + least - Date.now()
    if (wait > 0) await new Promise((r) => { setTimeout(r, wait) })
    if (signal.aborted) return null
    lastAsked.current = Date.now()
    let timer
    const late = new Promise((r) => { timer = setTimeout(() => r({ error: 'No answer' }), GIVE_UP) })
    const answer = await Promise.race([
      Promise.resolve(opts.current.load({ ...request, signal })).catch((e) => ({ error: e?.message || 'No answer' })),
      late,
    ])
    clearTimeout(timer)
    return signal.aborted ? null : answer || { error: 'No answer' }
  }, [])

  const ask = useCallback(async (mine, request, least) => {
    let answer = await askOnce(mine, request, least)
    for (const wait of WAITS) {
      if (!BUSY.test(answer?.error)) break
      const told = Number(/in (\d+) ?s/.exec(answer.error)?.[1])
      const ms = Math.min(told || wait, 60) * 1000 + 500
      set({ waits: { from: Date.now(), until: Date.now() + ms } })
      answer = await askOnce(mine, request, ms)
    }
    if (answer && now.current.waits) set({ waits: null })
    return answer
  }, [askOnce, set])

  const refreshRef = useRef(null)
  const go = useCallback(async (quiet) => {
    const mine = run.current
    if (!mine || (mine.page && now.current.status === 'done')) return
    if (mine.busy) { mine.wanted = true; return }
    mine.busy = true
    const { id = byId, size, gap = 400 } = opts.current
    const first = !mine.page
    if (!quiet) set({ status: first ? 'first' : 'more', error: '', waits: null })

    const count = first ? 0 : now.current.items.length
    const page = !first && size && !mine.dry ? Math.floor(count / size) + 1 : mine.page + 1
    const answer = await ask(mine, { page, count, limit: size }, first ? 250 : gap)
    if (!answer) return
    mine.busy = false
    mine.wanted = false
    if (answer.error) {
      set({ status: 'error', error: answer.error, ...(first && { key: mine.key, items: [], total: null, meta: null }) })
      return
    }

    const old = first ? [] : now.current.items
    const known = new Set([...old.map(id), ...mine.gone])
    const fresh = (answer.items || []).filter((x) => { const k = id(x); return !known.has(k) && known.add(k) })
    const items = [...old, ...fresh]
    const total = answer.total === undefined ? (first ? null : now.current.total) : answer.total
    mine.page = page
    mine.dry = fresh.length ? 0 : mine.dry + 1
    const done = mine.dry >= DRY || (answer.done ?? (!answer.items?.length || (total != null && items.length >= total)))
    set({
      key: mine.key, items, total, error: '',
      meta: answer.meta ?? now.current.meta,
      added: fresh.length, batches: first ? 1 : now.current.batches + 1,
      status: done ? 'done' : 'idle',
    })
    if (mine.again) refreshRef.current()
  }, [ask, set])

  const next = useCallback(() => go(false), [go])

  // The newest rows again, without touching the place in the list. With `quiet`
  // (background polling) rows that are new wait until the top is on screen.
  const refresh = useCallback(async ({ quiet } = {}) => {
    const mine = run.current
    const { id = byId, size, live, maxSize = 100 } = opts.current
    if (!mine) return
    if (mine.busy) { mine.again = true; return }
    if (!mine.page) { go(quiet); return }
    mine.busy = true
    mine.again = false
    let last = -1
    if (live) now.current.items.forEach((x, i) => { if (live(x)) last = i })
    const limit = Math.min(maxSize, Math.ceil(Math.max(size, last + 1) / size) * size)
    const answer = await askOnce(mine, { page: 1, count: 0, limit }, 250) // polling comes by again anyway
    if (!answer) return
    mine.busy = false

    if (answer.error) set({ stale: answer.error })
    else {
      const was = now.current
      const had = new Set(was.items.map(id))
      let top = (answer.items || []).filter((x) => !mine.gone.has(id(x)))
      const total = answer.total ?? was.total
      const whole = total != null && top.length >= total
      if (quiet && host.current?.getBoundingClientRect().top < -80 && top.some((x) => !had.has(id(x)))) {
        top = top.filter((x) => had.has(id(x)))
        waiting.current?.disconnect()
        waiting.current = new IntersectionObserver((seen) => {
          if (!seen.some((e) => e.isIntersecting)) return
          waiting.current.disconnect()
          refreshRef.current()
        })
        if (host.current.firstElementChild) waiting.current.observe(host.current.firstElementChild)
      }
      const items = merge(was.items, top, id, whole)
      const more = total != null && items.length < total
      let { status } = was
      if (total != null && !more) status = 'done'
      else if (status === 'done' && total > was.total) status = 'idle'
      else if (status === 'error' && !was.items.length) status = 'idle'
      set({ items, total, status, stale: '', added: 0, meta: answer.meta ?? was.meta })
    }
    if (mine.again) refreshRef.current()
    else if (mine.wanted) go()
  }, [askOnce, go, set])
  refreshRef.current = refresh

  const lastAgain = useRef(again)
  useEffect(() => {
    if (lastAgain.current === again) return
    lastAgain.current = again
    refreshRef.current()
  }, [again])

  const remove = useCallback((ids) => {
    const { id = byId } = opts.current
    const gone = new Set([].concat(ids))
    gone.forEach((x) => run.current?.gone.add(x))
    const was = now.current
    const items = was.items.filter((x) => !gone.has(id(x)))
    const total = was.total == null ? null : Math.max(items.length, was.total - (was.items.length - items.length))
    set({ items, total, added: 0 })
  }, [set])

  // One row has changed.
  const change = useCallback((which, patch) => {
    const { id = byId } = opts.current
    set({ items: now.current.items.map((x) => (id(x) === which ? { ...x, ...patch } : x)) })
  }, [set])

  useEffect(() => {
    if (key == null) return undefined
    const mine = { key, page: 0, dry: 0, busy: false, gone: new Set(), over: new AbortController() }
    run.current = mine
    const was = now.current
    if (was.place && was.key === key) {
      mine.page = Math.max(1, was.batches)
      places.delete(remember)
      if (opts.current.size) refreshRef.current()
    } else go()
    return () => {
      mine.over.abort()
      waiting.current?.disconnect()
      if (run.current === mine) run.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, go])

  // Called with the card that was clicked, before the click leads away. A click
  // that does not is forgotten when the page is left later on.
  const keep = useCallback((card) => {
    const { remember: name } = opts.current
    if (!name || !card || !host.current) return
    const { place, ...rest } = now.current
    if (rest.key === undefined) return
    if (rest.status === 'more') { rest.status = 'idle'; rest.waits = null }
    places.set(name, { at: Date.now(), state: rest, place: { index: [...host.current.children].indexOf(card), top: card.getBoundingClientRect().top } })
  }, [])
  useEffect(() => () => {
    if (Date.now() - places.get(remember)?.at > 3000) places.delete(remember)
  }, [remember])

  return useMemo(() => ({
    ...state,
    busy: key != null && (state.status === 'first' || state.status === 'more' || state.key !== key),
    old: state.key !== key,       // these are still the rows of the list before
    host, next, refresh, remove, change, keep,
  }), [state, key, next, refresh, remove, change, keep])
}

// The same, for lists that are already here in full: shown a part at a time.
// `from` is the useAutoLoad() the list came out of, for its waiting and errors.
export function useReveal(list, { key = '', step = 24, from } = {}) {
  const loading = !!from?.busy
  const error = from?.error || ''
  const [at, setAt] = useState({ key, n: step })
  const n = at.key === key ? at.n : step
  const more = useCallback(() => setAt((s) => ({ key, n: (s.key === key ? s.n : step) + step })), [key, step])
  const items = useMemo(() => list.slice(0, n), [list, n])
  const host = useRef(null)
  const waits = loading && !from.items.length
  const failed = !loading && !!error
  return {
    key, items, host, error, added: n > step ? items.length - (n - step) : 0,
    total: waits || failed ? null : list.length,
    status: waits ? 'first' : failed ? 'error' : n >= list.length ? 'done' : 'idle',
    batches: Math.ceil(items.length / step), waits: waits ? from.waits : null,
    busy: loading, old: !!from?.old && !waits,
    next: failed ? from.next : more,
  }
}
