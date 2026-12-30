// What lies over the camera picture: the three lanes, the lines for jump and
// slide, the hand itself, the ring that fills, and a drawn hand that shows how.
// `to` turns a point of the picture (0 to 1) into pixels of the canvas.

const FINGERS = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]]
const AMBER = '246, 178, 60'
const PAPER = '255, 246, 232'

// An open right hand as its owner sees it in a mirror, in hands from the middle of the knuckles.
const OPEN = [
  [0, 0.92], [-0.3, 0.74], [-0.56, 0.48], [-0.74, 0.2], [-0.86, -0.04],
  [-0.33, 0.02], [-0.42, -0.42], [-0.46, -0.68], [-0.49, -0.92],
  [-0.1, -0.08], [-0.12, -0.56], [-0.13, -0.86], [-0.14, -1.12],
  [0.13, -0.03], [0.18, -0.48], [0.21, -0.76], [0.23, -1.0],
  [0.32, 0.09], [0.43, -0.24], [0.5, -0.46], [0.56, -0.66],
]
export const drawnHand = (x, y, size, aspect) => OPEN.map(([dx, dy]) => ({ x: (x + dx * size) / aspect, y: y + dy * size }))

/** The movement the drawn hand shows, t in seconds: { x, y } in hands, and what it means. */
export function demo(t) {
  const glide = (from, T) => { const u = Math.max(0, Math.min(1, (t - from) / T)); return u * u * (3 - 2 * u) }
  const x = -1.25 * glide(0.7, 0.35) + 2.5 * glide(1.7, 0.5) - 1.25 * glide(2.9, 0.35)
  const y = 1 * (glide(3.8, 0.2) - glide(4.1, 0.35)) - 0.9 * (glide(5, 0.2) - glide(5.3, 0.35))
  return { x, y, lane: x < -0.55 ? 0 : x > 0.55 ? 2 : 1, act: t > 3.9 && t < 4.3 ? 'jump' : t > 5.1 && t < 5.5 ? 'slide' : null }
}
export const DEMO_S = 6.2

/** Where the drawn hand goes for one of the four movements. */
export function shown(step, t, still) {
  const u = still ? 1 : Math.min(1, Math.max(0, ((t % 1.7) - 0.25) / 0.45)), far = u * u * (3 - 2 * u)
  const seen = still ? 1 : Math.min(1, (t % 1.7) / 0.2) * Math.min(1, Math.max(0, (1.7 - (t % 1.7)) / 0.3))
  const [x, y] = [[-1.15, 0], [1.15, 0], [0, 1], [0, -0.9]][step]
  return { x: x * far, y: y * far, seen }
}

const run = (c, points, list) => list.forEach((i, n) => (n ? c.lineTo(points[i].x, points[i].y) : c.moveTo(points[i].x, points[i].y)))

// A hand of glass: one path, so nothing lies double where the fingers meet the palm.
function glove(c, points, k, { from = '#ffd58a', to = '#ff8a5c', alpha = 1, body = 0.42 } = {}) {
  const top = points[12], low = points[0]
  const g = c.createLinearGradient(top.x, top.y, low.x, low.y)
  g.addColorStop(0, from); g.addColorStop(1, to)
  c.save()
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = g
  c.beginPath()
  FINGERS.forEach((f) => run(c, points, [0, ...f]))
  run(c, points, [1, 5, 9, 13, 17, 0])
  c.lineWidth = k * 0.27
  c.globalAlpha = body * alpha
  c.stroke()
  c.beginPath()
  FINGERS.forEach((f) => run(c, points, f))
  c.lineWidth = Math.max(1.2, k * 0.035)
  c.strokeStyle = `rgb(${PAPER})`
  c.globalAlpha = 0.85 * alpha
  c.stroke()
  c.beginPath()
  for (const f of FINGERS) { const p = points[f[3]], r = Math.max(1.8, k * 0.065); c.moveTo(p.x + r, p.y); c.arc(p.x, p.y, r, 0, 7) }
  c.fillStyle = `rgb(${PAPER})`
  c.globalAlpha = alpha
  c.fill()
  c.restore()
}

function arrow(c, x, y, r, up) {
  c.beginPath()
  c.moveTo(x - r, y + (up ? r * 0.5 : -r * 0.5)); c.lineTo(x, y - (up ? r * 0.5 : -r * 0.5)); c.lineTo(x + r, y + (up ? r * 0.5 : -r * 0.5))
  c.stroke()
}

/** soft: an object that lives as long as the canvas; it keeps what glides. */
export function paintHand(c, { W, H, to, aspect, s, rules, points, ring = 0, ghost = null, act = null, sinceAct = 9e9, veil = 0.3, lanes = true, goal = null, soft }) {
  c.clearRect(0, 0, W, H)
  c.fillStyle = `rgba(8, 8, 12, ${veil})`
  c.fillRect(0, 0, W, H)
  const at = (x, y) => to({ x: x / aspect, y })
  const k = Math.abs(at(0, 1).y - at(0, 0).y) * (s.size || 0.2)

  if (lanes && s.rest) {
    const { rest, size, lane } = s
    const left = rest.x - (lane === 0 ? rules.home : rules.out) * size, right = rest.x + (lane === 2 ? rules.home : rules.out) * size
    soft.left = soft.left == null ? left : soft.left + (left - soft.left) * 0.4
    soft.right = soft.right == null ? right : soft.right + (right - soft.right) * 0.4
    const a = at(soft.left, 0).x, b = at(soft.right, 0).x
    const zones = [[0, a], [a, b], [b, W]]
    zones.forEach(([from, till], i) => {
      soft[i] = (soft[i] ?? 0) + ((i === lane ? 1 : 0) - (soft[i] ?? 0)) * 0.35
      const g = c.createLinearGradient(0, H, 0, 0)
      g.addColorStop(0, `rgba(${AMBER}, ${0.44 * soft[i]})`)
      g.addColorStop(0.75, `rgba(${AMBER}, ${0.05 * soft[i]})`)
      c.fillStyle = g
      c.fillRect(from, 0, till - from, H)
      if (goal === i) { c.fillStyle = `rgba(${PAPER}, 0.1)`; c.fillRect(from, 0, till - from, H) }
    })
    for (const x of [a, b]) {
      const g = c.createLinearGradient(0, 0, 0, H)
      g.addColorStop(0, `rgba(${PAPER}, 0)`); g.addColorStop(0.25, `rgba(${PAPER}, 0.55)`); g.addColorStop(1, `rgba(${PAPER}, 0.75)`)
      c.fillStyle = g
      c.fillRect(x - 0.75, 0, 1.5, H)
    }

    // The lines for jump and slide, across the lane the hand is in.
    const [from, till] = zones[lane], mid = Math.max(k * 0.5, Math.min(W - k * 0.5, (Math.max(0, from) + Math.min(W, till)) / 2)), half = Math.max(10, Math.min(k * 0.62, (Math.min(W, till) - Math.max(0, from)) / 2 - 4))
    for (const up of [true, false]) {
      const y = at(0, rest.y - (up ? rules.up : -rules.down) * size).y
      const lit = act === (up ? 'jump' : 'slide') ? Math.max(0, 1 - sinceAct / 450) : 0
      if (lit) {
        const g = c.createLinearGradient(0, y, 0, up ? 0 : H)
        g.addColorStop(0, `rgba(${PAPER}, ${0.5 * lit})`); g.addColorStop(1, `rgba(${PAPER}, 0)`)
        c.fillStyle = g
        c.fillRect(Math.max(0, from), up ? 0 : y, Math.min(W, till) - Math.max(0, from), up ? y : H - y)
      }
      c.strokeStyle = `rgba(${PAPER}, ${0.55 + 0.45 * lit})`
      c.lineWidth = 1.5 + 1.5 * lit
      c.lineCap = 'round'
      const r = Math.max(3.5, k * 0.09)
      c.beginPath(); c.moveTo(mid - half, y); c.lineTo(mid - r * 2, y); c.moveTo(mid + r * 2, y); c.lineTo(mid + half, y); c.stroke()
      arrow(c, mid, y, r, up)
    }
  } else soft.left = soft.right = null

  if (ghost) glove(c, ghost.points.map(to), k, { alpha: ghost.alpha, ...(ghost.own ? {} : { from: '#ffffff', to: '#cfd3e6', body: 0.3 }) })
  if (points) glove(c, points.map(to), k)

  if (ring > 0 && s.at) {
    const p = at(s.at.x, s.at.y), r = k * 1.42, w = Math.max(3, k * 0.075)
    c.lineWidth = w
    c.lineCap = 'round'
    c.strokeStyle = `rgba(${PAPER}, 0.22)`
    c.beginPath(); c.arc(p.x, p.y - k * 0.1, r, 0, 7); c.stroke()
    const g = c.createLinearGradient(p.x - r, p.y, p.x + r, p.y)
    g.addColorStop(0, '#f6b23c'); g.addColorStop(1, '#ff7a59')
    c.strokeStyle = g
    c.beginPath(); c.arc(p.x, p.y - k * 0.1, r, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * ring); c.stroke()
  }
}
