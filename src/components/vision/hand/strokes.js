// The drawing: strokes that are kept as lines and not as pixels, so they stay
// sharp in every size and can be taken back one by one. Several pens at once,
// each with its own key.
import { clean } from './paper.js'

const TAIL = 60       // ms at the end of a stroke that belong to opening the fingers
const AGAIN = 450     // ms in which a pen that was lost goes on where it was

export function makeStrokes(onChange = () => {}) {
  let list = [], canvas, W = 0, H = 0
  const pens = new Map(), lost = new Map()
  // Kept as shares of the width, counted from the middle.
  const put = (p) => ({ x: (p.x - W / 2) / W, y: (p.y - H / 2) / W, t: performance.now() })
  const line = (ctx, s, from, w, h) => {
    const X = (p) => w / 2 + p.x * w, Y = (p) => h / 2 + p.y * w, p = s.points
    ctx.strokeStyle = ctx.fillStyle = s.color; ctx.lineWidth = s.width * w; ctx.lineCap = ctx.lineJoin = 'round'
    if (p.length === 1) { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[0]), (s.width * w) / 2, 0, 7); ctx.fill(); return }
    const mid = (a, b) => [(X(a) + X(b)) / 2, (Y(a) + Y(b)) / 2]
    ctx.beginPath()
    const i0 = Math.max(1, from)
    ctx.moveTo(...(i0 === 1 ? [X(p[0]), Y(p[0])] : mid(p[i0 - 2], p[i0 - 1])))
    for (let i = i0; i < p.length; i++) ctx.quadraticCurveTo(X(p[i - 1]), Y(p[i - 1]), ...(i === p.length - 1 && !pens.has(s.key) ? [X(p[i]), Y(p[i])] : mid(p[i - 1], p[i])))
    ctx.stroke()
  }
  const draw = () => { if (!canvas) return; const c = clean(canvas); W = c.W; H = c.H; for (const s of list) line(c.ctx, s, 1, W, H) }

  return {
    attach(c) {
      canvas = c; draw()
      const watch = new ResizeObserver(draw); watch.observe(c)
      return () => { watch.disconnect(); canvas = null }
    },
    get size() { return list.length },
    /** p in CSS pixels of the canvas; width in the same. */
    down(key, p, { color, width }) {
      const old = lost.get(key); lost.delete(key)
      if (old && performance.now() - old.t < AGAIN && Math.hypot((old.end.x - put(p).x) * W, (old.end.y - put(p).y) * W) < 70) { old.stroke.key = key; pens.set(key, old.stroke); this.move(key, p); return }
      const s = { key, color, width: width / W, points: [put(p)] }
      list.push(s); pens.set(key, s); draw(); onChange(list.length)
    },
    move(key, p) {
      const s = pens.get(key), q = put(p), e = s?.points.at(-1)
      if (!s || Math.hypot((q.x - e.x) * W, (q.y - e.y) * W) < 0.8) return
      s.points.push(q)
      line(clean(canvas, false).ctx, s, s.points.length - 1, W, H)
    },
    /** how: 'open' for fingers that opened, 'lost' for a hand that is gone, or nothing for a mouse. */
    up(key, how) {
      const s = pens.get(key)
      if (!s) return
      pens.delete(key)
      if (how === 'open') { const now = performance.now(); while (s.points.length > 3 && now - s.points.at(-1).t < TAIL) s.points.pop() }
      if (how === 'lost') lost.set(key, { t: performance.now(), end: s.points.at(-1), stroke: s })
      draw()
    },
    get held() { return [...pens.keys()] },
    undo() { const s = list.pop(); if (s) pens.delete(s.key); lost.clear(); draw(); onChange(list.length) },
    clear() { list = []; pens.clear(); lost.clear(); draw(); onChange(0) },
    draw,
    /** The drawing alone, 2400 pixels wide, on nothing. */
    picture() {
      const out = document.createElement('canvas'), w = 2400, h = Math.round((2400 * H) / W)
      out.width = w; out.height = h
      for (const s of list) line(out.getContext('2d'), s, 1, w, h)
      return new Promise((done) => out.toBlob(done, 'image/png'))
    },
  }
}
