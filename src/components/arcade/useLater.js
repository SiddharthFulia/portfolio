import { useEffect, useState } from 'react'

// True `ms` after `now` has become true: the board shows the last move, or the
// four in a row, before the end screen covers it.
export default function useLater(now, ms = 900) {
  const [later, setLater] = useState(false)
  useEffect(() => {
    if (!now) { setLater(false); return }
    const t = setTimeout(() => setLater(true), ms)
    return () => clearTimeout(t)
  }, [now, ms])
  return now && later
}
