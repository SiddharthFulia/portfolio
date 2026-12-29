// Lets a piece travel to its new place, jump by jump, instead of appearing
// there. `steps` are its earlier places, [x, y] from where it stands now: in
// per cent of its own box, or in the units of an svg with `unit` 'px'. `lift`
// raises it on the way, for jumps over another piece.
// The browser runs the movement by itself, so it goes on while an engine thinks.

export const GLIDE_MS = 230 // one step

export default function glide(el, steps, { unit = '%', lift = false } = {}) {
  if (!el?.animate || !steps.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const at = (x, y, scale = 1) => ({ transform: `translate(${x}${unit}, ${y}${unit}) scale(${scale})`, easing: 'ease-in-out' })
  const way = [...steps, [0, 0]]
  el.animate(way.flatMap(([x, y], i) => (
    i && lift ? [at((way[i - 1][0] + x) / 2, (way[i - 1][1] + y) / 2, 1.18), at(x, y)] : [at(x, y)]
  )), { duration: GLIDE_MS * steps.length })
}
