import { useCallback, useEffect, useState } from 'react'

// "Show solution" for puzzles made of moves: plays a list of positions one at a
// time. Anything else that changes the board (undo, restart, a move) stops it.
export default function useReplay(game, ms = 420) {
  const { marks, reveal } = game
  const [show, setShow] = useState(null) // { after: the marks it expects, left: [marks...] }
  useEffect(() => {
    if (!show) return undefined
    if (marks !== show.after || !show.left.length) { setShow(null); return undefined }
    const id = setTimeout(() => {
      const [now, ...left] = show.left
      reveal(now)
      setShow({ after: now, left })
    }, ms)
    return () => clearTimeout(id)
  }, [show, marks, reveal, ms])
  return { showing: Boolean(show), play: useCallback((left) => setShow({ after: marks, left }), [marks]), stop: useCallback(() => setShow(null), []) }
}
