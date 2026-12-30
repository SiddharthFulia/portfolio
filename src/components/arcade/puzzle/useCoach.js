import { useCallback, useState } from 'react'

// The very first puzzle of a visitor points at its first moves. This says whether
// that is still on, and remembers for good once it is over.
//   const [coach, leave] = useCoach('nonogram')
// Ask isNew(slug) before anything of the game is saved, outside the component:
// whoever has played before is not shown how.
const KEY = (slug) => `codex.${slug}.coach`

export const isNew = (slug) => {
  try {
    const said = localStorage.getItem(KEY(slug))
    if (said) return said === 'on'
    const known = Object.keys(localStorage).some((k) => k.startsWith(`codex.${slug}.`) || k.startsWith(`arcade.${slug}.`))
    localStorage.setItem(KEY(slug), known ? 'done' : 'on')
    return !known
  } catch { return false }
}

export default function useCoach(slug) {
  const [on, setOn] = useState(() => isNew(slug))
  const leave = useCallback(() => {
    setOn(false)
    try { localStorage.setItem(KEY(slug), 'done') } catch { /* private window */ }
  }, [slug])
  return [on, leave]
}
