// A small map over the picture goes to the other side while the own figure is under it.
//
//   const aside = stepAside(map, canvas)     the CSS knows [data-side='right']
//   aside(x, y)                              where the figure is, in the canvas's CSS pixels
const NEAR = 48 // pixels around the map

export default function stepAside(map, canvas) {
  return (x, y) => {
    const a = map.getBoundingClientRect(), b = canvas.getBoundingClientRect()
    if (!a.width || x < a.left - b.left - NEAR || x > a.right - b.left + NEAR || y < a.top - b.top - NEAR || y > a.bottom - b.top + NEAR) return
    map.dataset.side = map.dataset.side === 'right' ? 'left' : 'right'
  }
}
