import { useEffect, useRef } from 'react'

// Game shortcuts on window, so they work without clicking the canvas first.
// Typing in a field, key repeat, modifier combos and an open dialog (rules)
// are ignored. The handler gets the lower-cased key.
export default function useGameKeys(handler) {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || document.querySelector('[role="dialog"]')) return
      ref.current(e.key.toLowerCase(), e)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
