// A match ends while fingers are still on the keys. The page after it begins at its top, and
// a key that was already held then does nothing until it was let go once.
import { useLayoutEffect } from 'react'

export default function useFreshStart(on) {
  useLayoutEffect(() => {
    if (!on) return undefined
    window.scrollTo(0, 0)
    const pressed = new Set() // since the page is there
    const down = (e) => { if (!e.repeat) pressed.add(e.code); else if (!pressed.has(e.code)) e.preventDefault() }
    window.addEventListener('keydown', down, true)
    return () => window.removeEventListener('keydown', down, true)
  }, [on])
}
