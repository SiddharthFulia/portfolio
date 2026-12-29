// Drawing for the atom on /atoms: a nucleus packed from lit spheres, electron
// shells tilted in space around it, and the quantum cloud in the two signs of
// its wave. Plain canvas 2D; the page owns the loop and passes the time in.

const GOLDEN = Math.PI * (3 - Math.sqrt(5))

// Nucleons sit in layers like an onion, so the ball has no holes whatever its
// size. The protons are drawn by lot (the same lot every time) and end up among
// the neutrons instead of in a band.
export function packNucleus(Z, A) {
  const R = Math.cbrt(A)
  const layers = []
  for (let r = R; r > 0.45; r -= 1.15) layers.push(r)
  const room = layers.reduce((sum, r) => sum + r * r, 0) || 1
  const places = []
  layers.forEach((r, k) => {
    const n = k === layers.length - 1 ? A - places.length : Math.min(A - places.length, Math.round((A * r * r) / room))
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 0 : 1 - (2 * (i + 0.5)) / n
      const ring = Math.sqrt(1 - y * y), a = GOLDEN * i + k
      places.push(A === 1 ? { x: 0, y: 0, z: 0 } : { x: r * ring * Math.cos(a), y: r * y, z: r * ring * Math.sin(a) })
    }
  })
  const lot = places.map((_, i) => i).sort((a, b) => ((a * 0.754877) % 1) - ((b * 0.754877) % 1))
  lot.forEach((i, order) => { places[i].proton = order < Z })
  return places
}

// "#rrggbb" moved towards white (to 255) or black (to 0).
const shade = (hex, to, by) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - by) + to * by)).join(',')})`

// One lit sphere per colour, drawn once and stamped from then on.
const balls = new Map()
function ball(color) {
  if (balls.has(color)) return balls.get(color)
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const light = g.createRadialGradient(24, 20, 2, 32, 32, 31)
  light.addColorStop(0, shade(color, 255, 0.55))
  light.addColorStop(0.35, color)
  light.addColorStop(1, shade(color, 0, 0.58))
  g.fillStyle = light
  g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill()
  balls.set(color, c)
  return c
}

// A single particle, lit the same way.
export function paintBall(ctx, x, y, r, color) {
  ctx.drawImage(ball(color), x - r, y - r, r * 2, r * 2)
}

// size: pixels per unit of nuclear radius. open: 0 → 1 while it forms.
export function paintNucleus(ctx, nucleons, { cx, cy, size, angle, open = 1, proton, neutron }) {
  const c = Math.cos(angle), s = Math.sin(angle)
  const seen = nucleons.map((n) => ({ n, x: n.x * c - n.z * s, z: n.x * s + n.z * c })).sort((a, b) => a.z - b.z)
  for (const { n, x, z } of seen) {
    const near = 1 + z * 0.02
    const r = size * 0.78 * near
    ctx.drawImage(ball(n.proton ? proton : neutron), cx + x * size * open * near - r, cy + n.y * size * open * near - r, r * 2, r * 2)
  }
}

// Shells are circles seen at a slant, each turned a little further than the
// last. `front` picks the half in front of the nucleus or the one behind it.
export function paintShells(ctx, shells, { cx, cy, inner, outer, spin, opens, front, electron, line }) {
  const TILT = 0.36
  shells.forEach((count, i) => {
    const open = opens(i)
    if (!open) return
    const r = (inner + ((outer - inner) * (i + 1)) / shells.length) * open
    const turn = -0.5 + (i * Math.PI) / Math.max(3, shells.length) + spin * 0.05
    const [from, to] = front ? [0, Math.PI] : [Math.PI, Math.PI * 2]
    ctx.strokeStyle = line
    ctx.globalAlpha = front ? 1 : 0.45
    ctx.lineWidth = 1
    ctx.beginPath(); ctx.ellipse(cx, cy, r, r * TILT, turn, from, to); ctx.stroke()

    const pace = (3 / (i + 1.6)) * spin * (i % 2 ? -1 : 1)
    const ct = Math.cos(turn), st = Math.sin(turn)
    for (let k = 0; k < count; k++) {
      const a = (((k / count) * Math.PI * 2 + pace) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
      if (a < Math.PI !== front) continue
      const px = Math.cos(a) * r, py = Math.sin(a) * r * TILT
      const near = Math.sin(a)                              // −1 far side … 1 near side
      const x = cx + px * ct - py * st, y = cy + px * st + py * ct
      const tail = 0.34 * (i % 2 ? 1 : -1)
      ctx.globalAlpha = 0.28 + near * 0.12
      ctx.strokeStyle = electron
      ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * TILT, turn, Math.min(a, a + tail), Math.max(a, a + tail)); ctx.stroke()
      ctx.globalAlpha = 0.75 + near * 0.25
      ctx.fillStyle = electron
      ctx.beginPath(); ctx.arc(x, y, 2.6 + near * 0.9, 0, Math.PI * 2); ctx.fill()
    }
  })
  ctx.globalAlpha = 1
}

// Which side of zero the wave is on at each sampled point.
export function signsOf(points, waveAt) {
  const signs = new Uint8Array(points.length / 3)
  for (let i = 0; i < signs.length; i++) {
    const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2]
    const r = Math.hypot(x, y, z)
    signs[i] = waveAt(r, r ? z / r : 1) < 0 ? 1 : 0
  }
  return signs
}

// Points are sorted into a few depths first, so the pen changes colour ten
// times a frame instead of once per point.
const DEPTHS = 5
export function paintCloud(ctx, points, signs, { cx, cy, scale, rx, ry, colors, reach }) {
  const cosX = Math.cos(rx), sinX = Math.sin(rx), cosY = Math.cos(ry), sinY = Math.sin(ry)
  const rows = Array.from({ length: DEPTHS * 2 }, () => [])
  for (let i = 0; i < signs.length; i++) {
    const x = points[3 * i], y = points[3 * i + 1], z = points[3 * i + 2]
    const up = y * cosX - z * sinX
    const z1 = y * sinX + z * cosX
    const depth = -x * sinY + z1 * cosY
    const near = 1 / (1 + (depth / reach) * 0.22)
    const d = Math.max(0, Math.min(DEPTHS - 1, Math.floor(((1 - depth / reach) / 2) * DEPTHS)))
    rows[signs[i] * DEPTHS + d].push(cx + (x * cosY + z1 * sinY) * scale * near, cy + up * scale * near)
  }
  rows.forEach((row, k) => {
    ctx.fillStyle = colors[k < DEPTHS ? 0 : 1]
    ctx.globalAlpha = 0.24 + ((k % DEPTHS) / DEPTHS) * 0.62
    for (let i = 0; i < row.length; i += 2) ctx.fillRect(row[i], row[i + 1], 1.5, 1.5)
  })
  ctx.globalAlpha = 1
}
