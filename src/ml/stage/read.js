// Draws a part of the page again when what it takes out of a run changes, and not more often than every `ms` while it plays.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'

const same = (a, b) => Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => Object.is(v, b[i])))

export function useRead(run, pick, ms = 0) {
  const [value, set] = useState(() => pick(run)), get = useRef(pick)
  get.current = pick
  useLayoutEffect(() => {
    let last = 0, timer = 0
    const now = () => { clearTimeout(timer); timer = 0; last = performance.now(); set((old) => { const next = get.current(run); return same(old, next) ? old : next }) }
    const ear = () => { const left = run.playing ? ms - (performance.now() - last) : 0; if (left <= 0) now(); else if (!timer) timer = setTimeout(now, left) }
    now()
    const leave = run.subscribe(ear)
    return () => { leave(); clearTimeout(timer) }
  }, [run, ms])
  return value
}
/** Where a run stands, as a number of a frame: a clock that runs before the first frame has come may say −1. */
export const placeOf = (run) => Math.max(0, Math.min(Math.round(run.at) || 0, run.count - 1))
export const frameOf = (run, at = placeOf(run)) => run.frames[Math.min(at, run.count - 1)]

// All words of a run speak of the same frame: the count, the sentence, the phase and the formula change together, and while it goes
// quickly only about twice a second, or nobody could read them.
const clocks = new WeakMap(), PAUSE = 560
function clockOf(run) {
  let c = clocks.get(run)
  if (c) return c
  const ears = new Set()
  let leave = null, timer = 0, last = 0
  const now = () => { clearTimeout(timer); timer = 0; last = performance.now(); const at = placeOf(run); if (at === c.at && run.frames === c.frames && run.count > 0 === c.any) return; c.at = at; c.frames = run.frames; c.any = run.count > 0; c.version++; for (const ear of ears) ear() }
  const hear = () => { const left = run.playing && (run.pace ?? 4) > 2.2 ? PAUSE - (performance.now() - last) : 0; if (left <= 0) now(); else if (!timer) timer = setTimeout(now, left) }
  c = {
    at: placeOf(run), frames: run.frames, any: run.count > 0, version: 0,
    now: () => c.version,
    subscribe(ear) { ears.add(ear); if (!leave) { leave = run.subscribe(hear); hear() } return () => { ears.delete(ear); if (!ears.size) { leave(); leave = null; clearTimeout(timer); timer = 0 } } },
  }
  clocks.set(run, c)
  return c
}
/** The number of the frame that all words speak of now. */
export function useSaid(run) { const c = clockOf(run); useSyncExternalStore(c.subscribe, c.now); return Math.max(0, Math.min(c.at, run.count - 1)) }
