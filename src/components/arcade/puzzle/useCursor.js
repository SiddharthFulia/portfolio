import { useCallback, useState } from 'react'

export const STEP = { arrowup: [-1, 0], arrowdown: [1, 0], arrowleft: [0, -1], arrowright: [0, 1] }

// A keyboard cursor over a rows x cols board. `on` is false until an arrow key
// is used, and again after a pointer is, so mouse and touch never see it.
export default function useCursor(rows, cols) {
  const [at, setAt] = useState({ r: 0, c: 0, on: false })
  const key = useCallback((k, e) => {
    const step = STEP[k]
    if (!step) return false
    e?.preventDefault()
    setAt((a) => (a.on ? { r: Math.min(rows - 1, Math.max(0, Math.min(a.r, rows - 1) + step[0])), c: Math.min(cols - 1, Math.max(0, Math.min(a.c, cols - 1) + step[1])), on: true } : { r: Math.min(a.r, rows - 1), c: Math.min(a.c, cols - 1), on: true }))
    return true
  }, [rows, cols])
  const point = useCallback((r, c) => setAt({ r, c, on: false }), [])
  // The board can shrink under the cursor when the difficulty changes.
  return { on: at.on, r: Math.min(at.r, rows - 1), c: Math.min(at.c, cols - 1), key, point }
}
