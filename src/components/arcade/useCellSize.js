import { useEffect, useState } from 'react'

// Cell size for boards built from fixed-size cells: `want` px, or whatever
// fits the window when that is narrower. `beside` is everything next to the
// cells: page margins, padding, borders and gaps.
export const useCellSize = (want, cells, beside) => {
  const [vw, setVw] = useState(() => window.innerWidth)
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return Math.min(want, Math.floor((vw - beside) / cells))
}
