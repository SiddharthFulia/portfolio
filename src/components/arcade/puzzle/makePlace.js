// The place around a puzzle, drawn as one picture with the board: two canvases
// over the whole stage, one for what stands still, one for what moves.
//
//   still(g, view)        painted once per size, and again after paint()
//   live(g, view, now)    drawn from wake() on for as long as it answers how many
//                         ms the next picture may wait; 0 lets it rest
//
// `view`, in pixels of the page: { w, h } the stage, { x, y, size, tall } the
// board on it, `side` what stands beside or under it: { x, y, w, h }, `tools` the
// part of that where the tools are (or were, once a puzzle is solved), `k` the
// scale of the canvas, `calm` for people who asked for less motion, and `faces`,
// another number each time a font has come: whoever keeps pictures with words in
// them paints those again.
const MOST = 2.4e6 // pixels: a 4K window must not cost more than it shows
const AGAIN = 400 // ms until a picture that failed is tried again
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

export default function makePlace({ ground, top, board, side, still, live }) {
  const host = ground.parentElement
  let view = null, frame = 0, timer = 0, shown = true, faces = 0, unpainted = false
  const boxOf = (el, from) => { const b = el.getBoundingClientRect(); return { x: b.left - from.left, y: b.top - from.top, w: b.width, h: b.height } }

  // A picture can fail, as when there is no graphics memory for a moment. That
  // must neither stop the ones after it nor take the page along.
  const fill = (canvas, picture) => {
    try {
      const g = canvas.getContext('2d')
      g.setTransform(view.k, 0, 0, view.k, 0, 0)
      g.clearRect(0, 0, view.w, view.h)
      return picture(g)
    } catch (error) {
      reportError(error)
      canvas.width = Math.round(view.w * view.k) // forgets the clip or blend it stopped in
      return AGAIN
    }
  }
  const draw = (now) => {
    frame = 0
    if (unpainted) paint()
    const wait = fill(top, (g) => live(g, view, now)) || (unpainted && AGAIN)
    if (wait > 20) timer = setTimeout(wake, wait)
    else if (wait) wake()
  }
  const wake = () => { clearTimeout(timer); if (view && shown && !frame) frame = requestAnimationFrame(draw) }
  const paint = () => { if (view) unpainted = fill(ground, (g) => { still(g, view) }) === AGAIN }
  const measure = () => {
    const w = host.clientWidth, h = host.clientHeight, from = host.getBoundingClientRect(), at = boxOf(board, from)
    if (!w || !h || !at.w) return
    const tools = side?.querySelector('.desk-tools')
    const next = { tools: tools ? boxOf(tools, from) : view?.tools, w, h, k: Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h))), x: at.x, y: at.y, size: at.w, tall: at.h, side: side && boxOf(side, from), calm: calm.matches, faces }
    if (view && ['w', 'h', 'k', 'x', 'y', 'size', 'tall', 'calm'].every((name) => Math.abs(view[name] - next[name]) < 0.5)) return
    view = next
    for (const c of [ground, top]) { c.width = Math.round(w * view.k); c.height = Math.round(h * view.k); c.dataset.k = view.k }
    paint()
    draw(performance.now())
  }

  const sizes = new ResizeObserver(measure), sight = new IntersectionObserver((entries) => { shown = entries.at(-1).isIntersecting; if (shown) wake() })
  for (const el of [host, board, side]) if (el) sizes.observe(el)
  sight.observe(host)
  calm.addEventListener('change', measure)
  // Numbers painted before their font has come would keep the wrong one.
  const typed = () => { faces++; if (view) { view.faces = faces; paint(); wake() } }
  document.fonts.addEventListener('loadingdone', typed)
  measure()
  return { wake, paint, stop: () => { document.fonts.removeEventListener('loadingdone', typed); cancelAnimationFrame(frame); clearTimeout(timer); sizes.disconnect(); sight.disconnect(); calm.removeEventListener('change', measure) } }
}
