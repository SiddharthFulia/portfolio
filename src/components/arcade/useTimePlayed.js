// How long somebody has been playing, for games that have no clock of their own.
// It runs while `runs` is true and the page is in sight.
//   { ms(), reset() }, the same object for as long as the game is open
import { useEffect, useRef } from 'react'

function makeClock() {
  let ms = 0, since = null
  return {
    go: () => { since ??= performance.now() },
    stop: () => { if (since !== null) ms += performance.now() - since; since = null },
    ms: () => ms + (since === null ? 0 : performance.now() - since),
    reset: () => { ms = 0; if (since !== null) since = performance.now() },
  }
}

export default function useTimePlayed(runs) {
  const own = useRef(null)
  const clock = own.current ??= makeClock()
  useEffect(() => {
    if (!runs) return undefined
    const seen = () => { if (document.hidden) clock.stop(); else clock.go() }
    seen()
    document.addEventListener('visibilitychange', seen)
    return () => { document.removeEventListener('visibilitychange', seen); clock.stop() }
  }, [runs, clock])
  return clock
}
