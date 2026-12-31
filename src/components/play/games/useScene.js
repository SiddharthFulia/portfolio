// The scene of a live game on its canvas. A device takes its graphics memory back at
// times, mostly while the tab sleeps. The scene is then built again on a new canvas, for
// it knows all it shows from `live`. When that goes on, `broken` says so.
//
//   const { canvas, turn, broken } = useScene((el, onLost) => { …; return () => scene.dispose() }, [live, me])
//   <canvas key={turn} ref={canvas} />             build returns null when there is no WebGL
import { useEffect, useRef, useState } from 'react'

const WAIT = 400, MOST = 3, WITHIN = 60000 // ms, times, ms

export default function useScene(build, needs) {
  const canvas = useRef(null), losses = useRef([]), [turn, setTurn] = useState(0), [broken, setBroken] = useState(false)
  useEffect(() => {
    let timer = 0
    const next = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', next); setTurn((n) => n + 1) } }
    const again = () => {
      const now = performance.now()
      losses.current = [...losses.current.filter((t) => now - t < WITHIN), now]
      if (losses.current.length > MOST) { setBroken(true); return }
      // Not while nobody looks: there it would be lost once more.
      timer = setTimeout(() => { document.addEventListener('visibilitychange', next); next() }, WAIT * losses.current.length)
    }
    const end = build(canvas.current, again)
    if (!end && turn) again(); else if (!end) setBroken(true)
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', next); end?.() }
  }, [...needs, turn]) // eslint-disable-line react-hooks/exhaustive-deps
  return { canvas, turn, broken }
}
