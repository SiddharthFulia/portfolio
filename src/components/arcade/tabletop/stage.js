// One canvas over the whole table of a board game: the place, the board and
// everything on it in one light. It lies behind the names of the players and
// is drawn in the units of the board.
//
//   const stage = makeStage(canvas, box, { sized(view), draw(g, view, clock, dt) })
//
// `box` { x, y, w, h } is the part of the world the board element shows. The
// world goes on to the edge of the stage: view.left … view.bottom.
// draw() says whether something is on its way: 'all' for every frame, 'some'
// for things that only drift (30 a second), nothing to stand still until
// stage.wake(). The clock stands still while nobody can see the table.

const MOST = 2.6e6 // pixels: a 4K window must not cost more than it shows

export default function makeStage(canvas, box, { sized, draw }) {
  const board = canvas.parentElement, table = canvas.closest('.table-top, [data-table]') ?? board, g = canvas.getContext('2d')
  const view = { k: 1, dot: 1, left: 0, top: 0, right: 1, bottom: 1, w: 1, h: 1, wide: true }
  let raf = 0, last = 0, clock = 0, seen = true, pace = 'all', over = false

  const tick = (now) => {
    raf = 0
    if (over || !seen || document.hidden || !view.px) return
    const passed = now - last
    if (pace === 'some' && passed < 30) { raf = requestAnimationFrame(tick); return }
    last = now
    const dt = Math.min(50, passed)
    clock += dt
    g.setTransform(view.k, 0, 0, view.k, -view.left * view.k, -view.top * view.k)
    pace = draw(g, view, clock, dt)
    if (pace) raf = requestAnimationFrame(tick)
  }
  const wake = () => { pace = 'all'; if (!raf && !over) raf = requestAnimationFrame(tick) }

  const fit = () => {
    const t = table.getBoundingClientRect(), b = board.getBoundingClientRect()
    if (!t.width || !b.width) return
    const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST / (t.width * t.height)))
    const w = Math.round(t.width * sharp), h = Math.round(t.height * sharp), unit = b.width / box.w
    canvas.style.left = `${t.left - b.left}px`
    canvas.style.top = `${t.top - b.top}px`
    canvas.style.width = `${t.width}px`
    canvas.style.height = `${t.height}px`
    const next = { k: unit * sharp, dot: 1 / unit, left: box.x - (b.left - t.left) / unit, top: box.y - (b.top - t.top) / unit, w: w / (unit * sharp), h: h / (unit * sharp), px: w, py: h } // whole pixels, or the last row is never filled
    if (canvas.width === w && canvas.height === h && Math.abs(next.k - view.k) < 1e-3 && Math.abs(next.left - view.left) < 1e-3 && Math.abs(next.top - view.top) < 1e-3) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    Object.assign(view, next, { right: next.left + next.w, bottom: next.top + next.h, wide: t.width >= t.height })
    canvas.dataset.k = view.k
    sized(view)
    last = performance.now() - 16
    if (raf) cancelAnimationFrame(raf)
    raf = 0
    pace = 'all'
    tick(performance.now()) // a canvas is empty after a resize: fill it at once
  }
  const sizes = new ResizeObserver(fit)
  sizes.observe(table)
  sizes.observe(board)
  const sight = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting; if (seen) back() })
  sight.observe(canvas)
  const back = () => { if (!document.hidden) { last = performance.now(); wake() } }
  document.addEventListener('visibilitychange', back)
  fit()

  return {
    view,
    wake,
    get clock() { return clock },
    fit,
    // Where a mouse or a finger is, in the units of the board.
    at(e) { const r = canvas.getBoundingClientRect(); return [view.left + (e.clientX - r.left) * view.dot, view.top + (e.clientY - r.top) * view.dot] },
    // A picture as large as (w x h) units on this screen, to keep something that stands still.
    layer(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * view.k - 0.01)); c.height = Math.max(1, Math.ceil(h * view.k - 0.01)); const q = c.getContext('2d'); q.scale(view.k, view.k); return [c, q] },
    close() { over = true; cancelAnimationFrame(raf); sizes.disconnect(); sight.disconnect(); document.removeEventListener('visibilitychange', back) },
  }
}
