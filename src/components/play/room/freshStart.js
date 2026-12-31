// A match ends while fingers are still at it. The page after it begins at its top, and for a
// moment the keys of the games do not scroll it; one that is held then does nothing until it was let go.
import { useLayoutEffect } from 'react'

const PLAYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']), QUIET_MS = 1500

export default function useFreshStart(on) {
  useLayoutEffect(() => {
    if (!on) return undefined
    window.scrollTo(0, 0)
    const from = performance.now(), meant = new Set() // pressed when somebody could already see where they are
    const down = (e) => {
      if (!e.repeat && performance.now() - from > QUIET_MS) meant.add(e.code)
      if (PLAYS.has(e.code) && !meant.has(e.code)) e.preventDefault()
    }
    const up = (e) => meant.delete(e.code)
    window.addEventListener('keydown', down, true)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down, true); window.removeEventListener('keyup', up) }
  }, [on])
}
