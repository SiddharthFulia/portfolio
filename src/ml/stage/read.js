// Draws a part of the page again when what it takes out of a run changes, and not more often than every `ms` while it plays.
import { useLayoutEffect, useRef, useState } from 'react'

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
export const frameOf = (run, at = run.at) => run.frames[Math.min(at, run.count - 1)]
