import { useSyncExternalStore } from 'react'

// A wide map on an upright phone is drawn on its side and gets half as large
// again: what was its left edge is then at the top. Only the picture turns and
// the houses in it still stand upright. The world of the game keeps its units.
//
//   const upright = useUpright()
//   const [w, h] = upright ? [H, W] : [W, H]         the size to draw
//   const at = upright ? (x, y) => [y, x] : …         where a thing is drawn
//   boardPoint(event, W, H, upright)                  where a pointer is
const query = window.matchMedia('(max-width: 639px) and (orientation: portrait)')
const watch = (onChange) => { query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange) }

export const useUpright = () => useSyncExternalStore(watch, () => query.matches)

// In the units of the game, whatever the size or density of the canvas.
export const boardPoint = (e, w, h, upright = false) => {
  const box = e.currentTarget.getBoundingClientRect()
  const u = (e.clientX - box.left) / box.width, v = (e.clientY - box.top) / box.height
  return upright ? { x: v * w, y: u * h } : { x: u * w, y: v * h }
}
