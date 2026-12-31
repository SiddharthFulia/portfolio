// Who waits, once in a visit: the rooms are asked when the first of the games is in
// sight (net/waiting.js).
//
//   const waits = useWaiting(box)      { chess: { n: 2, to: '/play' } }
import { useEffect, useState } from 'react'

const NOBODY = {}
export default function useWaiting(box, known) {
  const [waits, setWaits] = useState(NOBODY)
  useEffect(() => {
    if (known) return
    let here = true
    const io = new IntersectionObserver((seen) => {
      if (!seen.some((e) => e.isIntersecting)) return
      io.disconnect()
      import('../net/waiting').then((m) => m.whoWaits()).then((tables) => { if (here) setWaits(Object.fromEntries(Object.entries(tables).map(([id, n]) => [id, { n, to: '/play' }]))) }).catch(() => {})
    }, { threshold: 0.1 })
    io.observe(box.current)
    return () => { here = false; io.disconnect() }
  }, [box, known])
  return known ?? waits
}
