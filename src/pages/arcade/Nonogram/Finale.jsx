import { memo, useEffect, useRef } from 'react'
import { speck } from '../../../components/arcade/sprite'
import { ALIVE, INK, PAPER } from './pictures'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const WAIT = 340, SWEEP = 1050, STROKE = 300 // ms: the last mark is seen, then colour runs over the sheet
export const ENDING = 2100 // colour, then the picture moves to the middle and gets its name

const sheetOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')] }
const inkOf = (ch) => INK[ch.toUpperCase()]

// A pixel on its own, touching no other, is a spark: a star, a bubble, a snowflake.
const alone = (art, w, i) => [-1, 0, 1].every((y) => [-1, 0, 1].every((x) => {
  const c = (i % w) + x, j = i + y * w + x
  return (!x && !y) || c < 0 || c >= w || (art[j] ?? '.') === '.'
}))
function spark(g, x, y, k, size) {
  const r = k * 0.46 * size, q = r * 0.14
  g.save()
  g.translate(x + k / 2, y + k / 2)
  g.beginPath(); g.moveTo(0, -r)
  g.quadraticCurveTo(q, -q, r, 0); g.quadraticCurveTo(q, q, 0, r); g.quadraticCurveTo(-q, q, -r, 0); g.quadraticCurveTo(-q, -q, 0, -r)
  g.fill()
  g.restore()
}

// Coloured by hand: each colour in one go over all its cells, with strokes of a
// lighter and a darker pencil that run on from cell to cell.
function colour(g, k, cells, ink) {
  g.save()
  g.beginPath()
  for (const c of cells) g.rect(c.x * k, c.y * k, k, k)
  g.fillStyle = ink
  g.fill()
  g.clip()
  g.lineCap = 'round'
  const seed = parseInt(ink.slice(1), 16) % 997, sums = cells.map((c) => c.x + c.y), rows = cells.map((c) => c.y)
  const top = Math.min(...rows), low = Math.max(...rows) + 1
  for (let n = Math.min(...sums) * 5; n < (Math.max(...sums) + 2) * 5; n++) {
    const s = n / 5 + (speck(seed, n) - 0.5) * 0.3
    for (let at = top - speck(seed, n, 1) * 1.5; at < low; at += 0.5 + speck(n, at) * 1.2) {
      const long = 0.8 + speck(seed, n, at) * 2.6, light = speck(n, seed, at + 1) > 0.42
      g.strokeStyle = light ? 'rgba(255,255,255,0.11)' : 'rgba(50,14,40,0.07)'
      g.lineWidth = k * (0.03 + speck(n, at, 4) * 0.05)
      g.beginPath(); g.moveTo((s - at) * k, at * k); g.lineTo((s - at - long) * k, (at + long) * k); g.stroke()
      at += long
    }
  }
  g.restore()
}

// What lives behind a picture, by the paper it is on. Each gets the time in
// seconds and draws in cells; `free` are the cells without a figure.
const BEHIND = {
  stars: (g, t, free, w) => free.filter((_, n) => n % 5 === 2).slice(0, 9).forEach((i, n) => { g.globalAlpha = 0.18 + 0.5 * Math.max(0, Math.sin(t * 1.3 + n * 2.1)); g.fillStyle = '#fff6da'; g.beginPath(); g.arc((i % w) + 0.3 + speck(i, 1) * 0.4, Math.floor(i / w) + 0.3 + speck(i, 2) * 0.4, 0.07 + 0.05 * speck(i, 3), 0, 7); g.fill() }),
  bubbles: (g, t, free, w, h) => { for (let n = 0; n < 7; n++) { const up = (speck(n, 4) + t * (0.05 + speck(n, 5) * 0.05)) % 1; g.globalAlpha = 0.5 * Math.min(1, 6 * (1 - up)); g.strokeStyle = '#e4f7ff'; g.lineWidth = 0.06; g.beginPath(); g.arc(speck(n, 6) * w + Math.sin(t + n) * 0.2, (1 - up) * (h + 1), 0.13 + speck(n, 7) * 0.16, 0, 7); g.stroke() } },
  clouds: (g, t, free, w, h) => { g.fillStyle = '#ffffff'; for (let n = 0; n < 3; n++) { const x = ((speck(n, 8) + t * 0.012 * (1 + n * 0.4)) % 1) * (w + 5) - 2.5, y = h * (0.12 + n * 0.21); g.globalAlpha = 0.5; g.beginPath(); g.arc(x, y, 0.5, 0, 7); g.arc(x + 0.6, y - 0.24, 0.62, 0, 7); g.arc(x + 1.3, y, 0.46, 0, 7); g.rect(x, y, 1.3, 0.46); g.fill() } },
  snow: (g, t, free, w, h) => { g.fillStyle = '#ffffff'; for (let n = 0; n < 16; n++) { const down = (speck(n, 9) + t * (0.05 + speck(n, 3) * 0.05)) % 1; g.globalAlpha = 0.9; g.beginPath(); g.arc(speck(n, 2) * w + Math.sin(t * 0.8 + n) * 0.35, down * (h + 1) - 0.5, 0.07 + speck(n, 1) * 0.08, 0, 7); g.fill() } },
}
const LIFE = { night: 'stars', dusk: 'stars', sea: 'bubbles', sky: 'clouds', snow: 'snow' }

// The finished picture comes alive: coloured in cell by cell from the top left,
// then the air behind it moves, and it blinks or gleams.
export default memo(function Finale({ puzzle }) {
  const ref = useRef(null)
  useEffect(() => {
    const { w, h, art, paper, name } = puzzle, canvas = ref.current, g = canvas.getContext('2d')
    const k = Math.max(8, Math.round((canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1)) / w))
    canvas.width = w * k
    canvas.height = h * k
    const cells = [...art].map((ch, i) => ({ i, x: i % w, y: Math.floor(i / w), ink: ch === '.' ? null : inkOf(ch), eye: ch === 'k', spark: ch !== '.' && alone(art, w, i) }))
    const [ground, gg] = sheetOf(canvas.width, canvas.height), [figure, fg] = sheetOf(canvas.width, canvas.height)
    const body = cells.filter((c) => c.ink && !c.spark)
    // One colour per frame, while the last mark is still being looked at.
    const pots = [() => colour(gg, k, cells, PAPER[paper]), ...[...new Set(body.map((c) => c.ink))].map((ink) => () => colour(fg, k, body.filter((c) => c.ink === ink), ink))]
    const sparks = cells.filter((c) => c.spark), free = cells.filter((c) => !c.ink).map((c) => c.i)
    // An eye closes in the colour that surrounds it most.
    const eyes = ALIVE.includes(name) ? cells.filter((c) => c.eye).map((c) => {
      const near = [-1, 1, -w, w].map((d) => cells[c.i + d]).filter((n) => n?.ink && !n.eye && inkOf('W') !== n.ink).map((n) => n.ink)
      return { ...c, lid: near.sort((a, b) => near.filter((n) => n === b).length - near.filter((n) => n === a).length)[0] }
    }).filter((c) => c.lid) : []
    const behind = BEHIND[LIFE[paper]], shape = new Path2D()
    for (const c of body) shape.rect(c.x * k, c.y * k, k, k)

    const whole = (t) => {
      g.drawImage(ground, 0, 0)
      if (behind) { g.save(); g.scale(k, k); behind(g, t, free, w, h); g.restore() }
      g.drawImage(figure, 0, 0)
      // What has no eyes gets a gleam now and then.
      const gleam = (t % 5.2) / 1.1
      if (!eyes.length && gleam < 1) {
        const x = (gleam * 2.6 - 0.8) * canvas.width, band = g.createLinearGradient(x, 0, x + canvas.width * 0.42, canvas.height * 0.3)
        for (const [at, a] of [[0, 0], [0.5, 0.34], [1, 0]]) band.addColorStop(at, `rgba(255,255,255,${a})`)
        g.save(); g.clip(shape); g.fillStyle = band; g.fillRect(0, 0, canvas.width, canvas.height); g.restore()
      }
      for (const c of sparks) { g.fillStyle = c.ink; spark(g, c.x * k, c.y * k, k, calm.matches ? 1 : 0.86 + 0.14 * Math.sin(t * 2.4 + c.i)) }
      if (t % 4.3 > 1.5 && t % 4.3 < 1.64) for (const c of eyes) { g.fillStyle = c.lid; g.fillRect(c.x * k, c.y * k, k, k) }
    }
    if (calm.matches) { pots.forEach((mix) => mix()); whole(1.3); return undefined }

    let frame = 0, first = 0, begun = 0, before = 0, seen = true
    const from = (c) => WAIT + ((c.x + c.y) / (w + h - 2)) * SWEEP + speck(c.i, 6) * 90
    const last = WAIT + SWEEP + STROKE + 100
    const tick = (now) => {
      frame = requestAnimationFrame(tick)
      if (pots.length) { pots.shift()(); if (now - (first ||= now) < WAIT || pots.length) return }
      if (now - first < WAIT) return
      begun ||= now - WAIT
      const t = now - begun
      if (t < last) {
        for (const c of cells) {
          const a = Math.max(0, Math.min(1, (before - from(c)) / STROKE)), b = Math.max(0, Math.min(1, (t - from(c)) / STROKE))
          if (b <= a) continue
          const X = c.x * k, Y = c.y * k
          if (b === 1) { g.drawImage(ground, X, Y, k, k, X, Y, k, k); g.drawImage(figure, X, Y, k, k, X, Y, k, k); continue }
          g.save()
          g.beginPath(); g.rect(X, Y, k, k); g.clip()
          g.strokeStyle = c.spark || !c.ink ? PAPER[paper] : c.ink
          g.lineWidth = k * 0.2; g.lineCap = 'round'; g.lineJoin = 'round'
          g.beginPath()
          for (let s = Math.floor(a * 9); s <= b * 9; s++) { const n = 0.1 + s * 0.2, up = s % 2; g.lineTo(X + (up ? n : n - 1) * k, Y + (up ? 0 : 1) * k); g.lineTo(X + (up ? n - 1 : n) * k, Y + (up ? 1 : 0) * k) }
          g.stroke()
          g.restore()
        }
        before = t
      } else if (seen && now - before > 40) { before = now; whole((t - last) / 1000) }
    }
    frame = requestAnimationFrame(tick)
    const eyesOn = new IntersectionObserver((entries) => { seen = entries.at(-1).isIntersecting })
    eyesOn.observe(canvas)
    return () => { cancelAnimationFrame(frame); eyesOn.disconnect() }
  }, [puzzle])
  return <div className="ng-picture" aria-hidden="true"><canvas ref={ref} data-scenery="" /><i className="sheet-tooth" /></div>
})
