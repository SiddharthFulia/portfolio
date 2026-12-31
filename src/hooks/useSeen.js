import { useEffect, useState } from 'react'

// Is the thing in `ref` on screen right now? A 3D canvas uses it to stand still
// while it is scrolled away or its tab is hidden.
export default function useSeen(ref) {
  const [seen, setSeen] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver((entries) => setSeen(entries.at(-1).isIntersecting), { rootMargin: '80px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return seen
}
