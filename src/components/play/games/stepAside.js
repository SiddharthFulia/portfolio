// A small map over the picture goes to the other side while the own figure is under it.
//
//   const aside = stepAside(map, canvas)     the CSS knows [data-side='right']
//   aside(x, y)                              where the figure is, in the canvas's CSS pixels
import makeWhere from './where.js'

const NEAR = 48 // pixels around the map

export default function stepAside(map, canvas) {
  const where = makeWhere(canvas)
  return (x, y) => {
    const at = where(map)
    if (!at.width || x < at.left - NEAR || x > at.right + NEAR || y < at.top - NEAR || y > at.bottom + NEAR) return
    map.dataset.side = map.dataset.side === 'right' ? 'left' : 'right'
    where.forget()
  }
}
