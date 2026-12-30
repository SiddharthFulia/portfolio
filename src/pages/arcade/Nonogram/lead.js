// The marks on the sheet, drawn into one canvas under the cells. Only a cell that
// changes is drawn again; the rest of the picture is left alone, however full.
import { crossing, shading } from '../../../components/arcade/puzzle/pencil'
import { speck } from '../../../components/arcade/sprite'
import { CROSS, FILL } from './engine'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const DRAW = 210, RUB = 140 // ms the pencil and the rubber need for one cell
const REACH = 2.1 // the edge of the pencil, in cells, once it is over a whole one

// Nine ways to shade a cell and five to cross one, so that no two next to each
// other look printed.
const strokes = (list) => list.map(([d, ink, width]) => [new Path2D(d), ink, width])
const LOOKS = {
  [FILL]: Array.from({ length: 9 }, (_, k) => strokes([[shading(0, 0, k, 7, 0.12), '#6b6774', 0.2], [shading(0, 0, k + 300, 12, 0.07), '#36333e', 0.085]])),
  [CROSS]: Array.from({ length: 5 }, (_, k) => strokes([[crossing(0, 0, k), '#837a6c', 0.065]])),
}
const MARKS = [FILL, CROSS]

// lead(canvas, w, h) -> { set(marks, wait), close }. `wait` says how long each
// cell waits for its turn, in ms. The first marks are there at once.
export default function lead(canvas, w, h) {
  const g = canvas.getContext('2d'), stamps = new Map(), moving = new Set()
  // How far the pencil has gone over each cell, for shading and cross: 0 to 1.
  const over = MARKS.map(() => Array.from({ length: w * h }, () => ({ at: 0, from: 0, to: 0, start: 0 })))
  let frame = 0, begun = false

  const stamp = (mark, look, wide, high) => {
    const key = `${mark} ${look} ${wide} ${high}`
    if (!stamps.has(key)) {
      const c = document.createElement('canvas'), s = c.getContext('2d')
      c.width = wide
      c.height = high
      s.scale(wide, high)
      s.lineCap = s.lineJoin = 'round'
      for (const [path, ink, width] of LOOKS[mark][look]) { s.strokeStyle = ink; s.lineWidth = width; s.stroke(path) }
      stamps.set(key, c)
    }
    return stamps.get(key)
  }
  const cell = (i) => {
    const c = i % w, r = Math.floor(i / w), x = Math.round((c * canvas.width) / w), y = Math.round((r * canvas.height) / h)
    const wide = Math.round(((c + 1) * canvas.width) / w) - x, high = Math.round(((r + 1) * canvas.height) / h) - y
    g.clearRect(x, y, wide, high)
    MARKS.forEach((mark, m) => {
      const { at } = over[m][i]
      if (!at) return
      const picture = stamp(mark, Math.floor(speck(i, 3) * LOOKS[mark].length), wide, high)
      if (at === 1) { g.drawImage(picture, x, y); return }
      g.save()
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + wide * REACH * at, y); g.lineTo(x, y + high * REACH * at); g.clip()
      g.drawImage(picture, x, y)
      g.restore()
    })
  }
  const step = (now) => {
    frame = 0
    for (const i of moving) {
      let still = true
      for (const list of over) {
        const o = list[i]
        if (o.at === o.to) continue
        const t = Math.min(1, Math.max(0, (now - o.start) / (o.to ? DRAW : RUB)))
        o.at = t === 1 ? o.to : o.from + (o.to - o.from) * (o.to ? 1 - (1 - t) ** (5 / 3) : t ** (5 / 3))
        if (t < 1) still = false
      }
      cell(i)
      if (still) moving.delete(i)
    }
    if (moving.size) frame = requestAnimationFrame(step)
  }
  // As many pixels as the screen has there, so that the strokes stay sharp. The
  // browser knows the number to the pixel, but not on a screen it only imitates.
  const pixels = (css, real) => { const n = Math.round(css * (window.devicePixelRatio || 1)); return Math.abs(real - n) < 2 ? real : n }
  const seen = new ResizeObserver(([e]) => {
    const real = e.devicePixelContentBoxSize?.[0]
    canvas.width = pixels(e.contentRect.width, real?.inlineSize)
    canvas.height = pixels(e.contentRect.height, real?.blockSize)
    stamps.clear()
    for (let i = 0; i < w * h; i++) cell(i)
  })
  seen.observe(canvas)

  return {
    set(marks, wait) {
      const now = performance.now()
      marks.forEach((mark, i) => MARKS.forEach((m, k) => {
        const o = over[k][i], to = mark === m ? 1 : 0
        if (o.to === to) return
        if (!begun || calm.matches) { o.at = o.to = to; cell(i); return }
        Object.assign(o, { from: o.at, to, start: now + (wait?.[i] ?? 0) })
        moving.add(i)
      }))
      begun = true
      if (moving.size && !frame) frame = requestAnimationFrame(step)
    },
    close() { cancelAnimationFrame(frame); seen.disconnect() },
  }
}
