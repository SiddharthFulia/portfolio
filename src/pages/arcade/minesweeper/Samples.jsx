// Small pieces of the garden beside the board and on the buttons, painted with
// the same hand as the board itself (stones.js).
import { memo, useEffect, useRef } from 'react'
import makeStones from './stones'

const arts = new Map()
const artOf = (c) => { if (!arts.has(c)) arts.set(c, makeStones(c)); return arts.get(c) }
const dots = () => Math.min(3, window.devicePixelRatio || 1)

// `what`: 'slab', 'flag', or a number on raked gravel.
export const Stone = memo(function Stone({ what, size = 40 }) {
  const ref = useRef(null)
  useEffect(() => {
    const paint = () => {
      const c = ref.current
      if (!c) return
      c.width = c.height = Math.round(size * dots())
      const g = c.getContext('2d'), art = artOf(c.width), put = (img) => g.drawImage(img, 0, 0)
      if (typeof what === 'number') { put(art.gravel(16)); put(art.number(what)); return }
      put(art.slab(what === 'flag' ? 8 : 3))
      if (what === 'flag') { put(art.shade()); put(art.flag()) }
    }
    paint()
    if (typeof what === 'number') document.fonts?.load('800 40px Poppins', '2').then(() => { artOf(Math.round(size * dots())).fresh(); paint() }).catch(() => {})
  }, [what, size])
  return <canvas ref={ref} className="ms-stone" style={{ width: size, height: size }} aria-hidden="true" />
})

// The flags that are still to be set stand ready beside the court; one that is
// taken leaves its hole.
export const Flags = memo(function Flags({ left, total }) {
  const ref = useRef(null), across = total > 15 ? 10 : 5, size = across === 10 ? 21 : 42, rows = Math.ceil(total / across), high = size * 0.92
  useEffect(() => {
    const c = ref.current, k = dots()
    c.width = Math.round(across * size * k); c.height = Math.round((rows * high + size * 0.1) * k)
    const g = c.getContext('2d'), art = artOf(Math.round(size * k))
    g.scale(k, k)
    for (let i = 0; i < total; i++) {
      const x = (i % across) * size, y = Math.floor(i / across) * high
      if (i < left) { g.drawImage(art.shade(), x, y, size, size); g.drawImage(art.flag(), x, y, size, size) }
      else { g.fillStyle = 'rgba(0, 0, 0, 0.55)'; g.beginPath(); g.ellipse(x + size * 0.36, y + size * 0.84, size * 0.09, size * 0.05, 0, 0, 7); g.fill() }
    }
  }, [left, total, across, size, rows, high])
  return <canvas ref={ref} className="ms-flags" style={{ width: across * size, height: rows * high + size * 0.1 }} aria-hidden="true" />
})
