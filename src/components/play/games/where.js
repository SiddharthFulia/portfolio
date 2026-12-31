// Where things of the page lie over a canvas, in its CSS pixels. Asking the page makes it
// lay itself out at once, in the middle of a picture, so an answer is kept until the canvas
// or the thing gets another size.
//
//   const where = makeWhere(canvas)
//   where(el) → { left, right, top, bottom, width }     where.forget()     el was moved
export default function makeWhere(canvas) {
  const known = new Map(), seen = new Set(), box = new ResizeObserver(() => known.clear()), watch = (el) => { if (!seen.has(el)) { seen.add(el); box.observe(el) } }
  watch(canvas)
  const where = (el) => {
    if (!known.has(el)) {
      watch(el)
      const a = el.getBoundingClientRect(), b = canvas.getBoundingClientRect()
      known.set(el, { left: a.left - b.left, right: a.right - b.left, top: a.top - b.top, bottom: a.bottom - b.top, width: a.width })
    }
    return known.get(el)
  }
  where.forget = () => known.clear()
  return where
}
