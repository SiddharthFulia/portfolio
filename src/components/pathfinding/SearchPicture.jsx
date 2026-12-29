// How an algorithm searches, drawn by the algorithm itself: it runs on a small
// made-up town and every crossing it looks at becomes a dot, coloured by when
// it was reached. The way it found lies on top.
import { useEffect, useRef } from 'react'
import { useSiteTheme, cssVar } from '../redesign/theme'
import { still } from '../redesign/motion'

const COLS = 21, ROWS = 13
const at = (c, r) => r * COLS + c
const FROM = at(4, 8), TO = at(16, 4)

let town = null
function getTown() {
  if (town) return town
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const nodes = new Map(), adj = new Map()
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    nodes.set(at(c, r), { lng: (c + (rnd() - 0.5) * 0.5) * 0.01, lat: -(r + (rnd() - 0.5) * 0.5) * 0.01 })
    adj.set(at(c, r), [])
  }
  const link = (a, b) => {
    const p = nodes.get(a), q = nodes.get(b)
    const w = Math.hypot(p.lng - q.lng, p.lat - q.lat) * 111320 * (1.02 + rnd() * 0.25)
    adj.get(a).push({ to: b, w }); adj.get(b).push({ to: a, w })
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    // a river with one bridge between the two pins
    if (c < COLS - 1 && !(c === 10 && r > 1 && r < 9) && rnd() > 0.06) link(at(c, r), at(c + 1, r))
    if (r < ROWS - 1 && rnd() > 0.06) link(at(c, r), at(c, r + 1))
  }
  return (town = { nodes, adj })
}

const runs = new Map()
function getRun(key, makeGenerator, routeOf) {
  if (runs.has(key)) return runs.get(key)
  const { nodes, adj } = getTown()
  const seen = new Set(), order = []
  const gen = makeGenerator(key, { nodes, adj }, adj, FROM, TO)
  let end = null
  for (let i = 0; i < 30000; i++) {
    const { done, value } = gen.next()
    if (done) { end = value; break }
    if (value?.u !== undefined && !value.skipped && !seen.has(value.u)) { seen.add(value.u); order.push(value.u) }
  }
  const way = (end?.found && routeOf(key, end, FROM, TO)) || []
  const run = { order, way }
  runs.set(key, run)
  return run
}

export default function SearchPicture({ algo, makeGenerator, routeOf, replay, className = '' }) {
  const ref = useRef(null)
  const theme = useSiteTheme()

  useEffect(() => {
    const canvas = ref.current, dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w) return
    canvas.width = w * dpr; canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    const { nodes } = getTown(), { order, way } = getRun(algo, makeGenerator, routeOf)
    const step = Math.min(w / (COLS + 1), h / (ROWS + 1))
    const X = (n) => w / 2 + (n.lng * 100 - (COLS - 1) / 2) * step, Y = (n) => h / 2 + (-n.lat * 100 - (ROWS - 1) / 2) * step
    const ramp = ['--cat-eng', '--cat-ai', '--fuchsia', '--rose'].map((k) => cssVar(k))
    const dot = (id, r) => { const n = nodes.get(id); ctx.beginPath(); ctx.arc(X(n), Y(n), r, 0, 7); ctx.fill() }
    const paint = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = `rgb(${cssVar('--ink-1-c')})`
      ctx.globalAlpha = 0.16
      for (const id of nodes.keys()) dot(id, step * 0.13)
      ctx.globalAlpha = 1
      const shown = Math.ceil(order.length * Math.min(1, t / 0.8))
      for (let i = 0; i < shown; i++) { ctx.fillStyle = ramp[Math.min(3, Math.floor((i / nodes.size) * 5))]; dot(order[i], step * 0.3) }
      const steps = Math.round(way.length * Math.max(0, (t - 0.8) / 0.2))
      if (steps > 1) {
        ctx.strokeStyle = cssVar('--accent'); ctx.lineWidth = step * 0.42; ctx.lineJoin = ctx.lineCap = 'round'
        ctx.beginPath()
        for (const id of way.slice(0, steps)) ctx.lineTo(X(nodes.get(id)), Y(nodes.get(id)))
        ctx.stroke()
      }
      ctx.fillStyle = cssVar('--cat-game'); dot(FROM, step * 0.6)
      ctx.fillStyle = cssVar('--rose'); dot(TO, step * 0.6)
    }
    if (!replay || still()) { paint(1); return }
    let raf, t0 = 0
    const tick = (now) => { t0 ||= now; const t = Math.min(1, (now - t0) / 1100); paint(t); if (t < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [algo, makeGenerator, routeOf, replay, theme])

  return <canvas ref={ref} aria-hidden className={`block w-full ${className}`} />
}
