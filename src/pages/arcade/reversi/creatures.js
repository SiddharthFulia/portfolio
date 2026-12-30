// What lives in the pond of Reversi: koi that swim round the slab, a red
// dragonfly that is the computer, a lotus that opens when you win.
import { girth } from './paint'

const TAU = Math.PI * 2

/* ── koi ─────────────────────────────────────────────────────── */
const PARTS = 12
export function makeKoi(coat, at, speed, off) {
  let way = at, swing = at * 3, hurry = 0
  const x = new Float32Array(PARTS + 1), y = new Float32Array(PARTS + 1)
  return {
    coat,
    fright() { hurry = 1 },
    move(dt) { const v = speed * (1 + hurry * 3.2); hurry *= 0.985 ** (dt / 16); way += v * dt * 0.001; swing += dt * (0.0042 + Math.abs(v) * 0.011) },
    // The way round the board; `a` and `b` are half its width and height.
    lay(cx, cy, a, b, long) {
      const dir = Math.sign(speed), ring = (w) => {
        const wob = Math.sin(w * 3 + off * 5) * 0.28 + off
        return [cx + Math.cos(w) * (a + wob), cy + Math.sin(w) * (b + wob * 0.6)]
      }
      const round = (a + b) / 2
      for (let i = 0; i <= PARTS; i++) {
        const t = i / PARTS, w = way - dir * (t * long) / round, [px, py] = ring(w), [qx, qy] = ring(w - dir * 0.02)
        const l = Math.hypot(px - qx, py - qy) || 1, bend = Math.sin(swing - t * 4.4) * 0.11 * t * t * long * 0.62
        x[i] = px - (py - qy) / l * bend
        y[i] = py + (px - qx) / l * bend
      }
    },
    shadow(g, long, dx, dy) {
      g.beginPath()
      for (let i = 0; i <= PARTS; i++) g.lineTo(x[i] + dx, y[i] + dy)
      g.lineCap = g.lineJoin = 'round'
      g.strokeStyle = 'rgb(0 28 36 / 0.16)'
      for (const wide of [0.3, 0.2]) { g.lineWidth = long * wide; g.stroke() }
    },
    draw(g, skin, long, view) {
      const high = long * 0.28, dir = (i) => Math.atan2(y[Math.max(0, i - 1)] - y[Math.min(PARTS, i + 1)], x[Math.max(0, i - 1)] - x[Math.min(PARTS, i + 1)])
      const flap = Math.sin(swing * 0.8)
      const fin = (i, side, size, back, open) => {
        const a = dir(i), w = girth(i / PARTS) * high * 0.8
        g.save()
        g.translate(x[i] - Math.sin(a) * w * side, y[i] + Math.cos(a) * w * side)
        g.rotate(a + Math.PI - side * (open + flap * 0.16 * side))
        g.beginPath()
        g.moveTo(0, 0)
        g.quadraticCurveTo(size * 0.35, -side * size * 0.5, size, -side * size * 0.24)
        g.quadraticCurveTo(size * 0.95, side * size * 0.2, size * back, side * size * 0.16)
        g.closePath()
        g.fill()
        g.restore()
      }
      g.fillStyle = 'rgb(255 236 214 / 0.62)'
      for (const side of [-1, 1]) { fin(3, side, long * 0.17, 0.4, 0.75); fin(7, side, long * 0.09, 0.4, 0.6) }
      // The tail follows a little later than the body.
      const a = Math.atan2(y[PARTS] - y[PARTS - 2], x[PARTS] - x[PARTS - 2]) + Math.sin(swing - 5) * 0.34, s = long * 0.27
      g.save()
      g.translate(x[PARTS], y[PARTS])
      g.rotate(a)
      g.beginPath()
      g.moveTo(-s * 0.25, 0)
      g.quadraticCurveTo(s * 0.3, -s * 0.12, s, -s * 0.44)
      g.quadraticCurveTo(s * 0.78, -s * 0.06, s * 0.62, 0)
      g.quadraticCurveTo(s * 0.78, s * 0.06, s, s * 0.44)
      g.quadraticCurveTo(s * 0.3, s * 0.12, -s * 0.25, 0)
      g.fill()
      g.restore()
      if (!skin) return
      const cut = skin.width / PARTS
      const { k, left, top } = view
      for (let i = PARTS - 1; i >= 0; i--) {
        const dx = x[i] - x[i + 1], dy = y[i] - y[i + 1], l = Math.hypot(dx, dy) || 1, c = k * dx / l, s = k * dy / l
        g.setTransform(c, s, -s, c, (x[i + 1] - left) * k, (y[i + 1] - top) * k)
        g.drawImage(skin, skin.width - (i + 1) * cut, 0, cut, skin.height, -0.012, -high / 2, l + 0.024, high)
      }
      g.setTransform(k, 0, 0, k, -left * k, -top * k)
    },
  }
}

/* ── the dragonfly ───────────────────────────────────────────── */
// Where it sits and where it flies. It looks at the squares the computer thinks about.
export function makeDragonfly() {
  let x = 0, y = 0, a = -0.6, z = 0, vx = 0, vy = 0, beat = 0, placed = false
  const to = { x: 0, y: 0, a: -0.6, fly: false }
  const wing = (g, ang, side, long, wide, open, alpha) => {
    g.save()
    g.rotate(ang * side)
    g.scale(1, open * side)
    g.globalAlpha *= alpha
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(long * 0.25, -wide * 0.5, long * 0.8, -wide * 0.62, long, -wide * 0.1)
    g.bezierCurveTo(long * 1.02, wide * 0.4, long * 0.5, wide * 0.72, long * 0.12, wide * 0.32)
    g.closePath()
    g.fillStyle = 'rgb(236 250 255 / 0.46)'
    g.fill()
    g.lineWidth = 0.012
    g.strokeStyle = 'rgb(48 32 36 / 0.62)'
    g.stroke()
    g.beginPath()
    for (const v of [-0.22, 0.05, 0.3]) { g.moveTo(long * 0.06, wide * v * 0.4); g.quadraticCurveTo(long * 0.5, wide * v * 1.3, long * 0.94, wide * v * 0.5) }
    g.lineWidth = 0.006
    g.stroke()
    g.fillStyle = '#7d1f1c'
    g.fillRect(long * 0.8, -wide * 0.42, long * 0.09, wide * 0.17)
    g.restore()
  }
  const shape = (g, flat) => {
    const flying = z > 0.12, wings = flying ? [[Math.abs(Math.sin(beat)) * 0.7 + 0.3, 0.8], [Math.abs(Math.sin(beat + 0.9)) * 0.7 + 0.3, 0.45]] : [[1, 1]]
    if (flat) {
      g.fillStyle = 'rgb(0 22 18 / 0.32)'
      for (const side of [-1, 1]) for (const ang of [1.36, 1.86]) { g.save(); g.rotate(ang * side); g.beginPath(); g.ellipse(0.29, 0, 0.29, 0.055, 0, 0, TAU); g.fill(); g.restore() }
      g.beginPath(); g.ellipse(-0.28, 0, 0.36, 0.035, 0, 0, TAU); g.ellipse(0.03, 0, 0.13, 0.07, 0, 0, TAU); g.fill()
      return
    }
    for (const [open, alpha] of wings) for (const side of [-1, 1]) { wing(g, -1.86, side, 0.54, 0.17, open, alpha); wing(g, -1.32, side, 0.58, 0.14, open, alpha) }
    // The long tail, part by part, thicker at both ends.
    for (let i = 7; i >= 0; i--) {
      const px = -0.1 - i * 0.068, w = 0.034 - 0.009 * Math.sin((i / 7) * Math.PI)
      g.fillStyle = i === 7 ? '#5e1210' : '#d62b20'
      g.beginPath(); g.ellipse(px, 0, 0.041, w, 0, 0, TAU); g.fill()
      g.fillStyle = 'rgb(255 190 160 / 0.55)'
      g.beginPath(); g.ellipse(px, -w * 0.38, 0.026, w * 0.24, 0, 0, TAU); g.fill()
    }
    g.fillStyle = '#a81d18'
    g.beginPath(); g.ellipse(0.0, 0, 0.115, 0.068, 0, 0, TAU); g.fill()
    g.fillStyle = 'rgb(255 170 140 / 0.6)'
    g.beginPath(); g.ellipse(0.0, -0.024, 0.075, 0.02, 0, 0, TAU); g.fill()
    for (const side of [-1, 1]) {
      g.fillStyle = '#6b1512'
      g.beginPath(); g.ellipse(0.135, side * 0.036, 0.046, 0.042, side * 0.5, 0, TAU); g.fill()
      g.fillStyle = 'rgb(255 255 255 / 0.75)'
      g.beginPath(); g.arc(0.142, side * 0.036 - 0.014, 0.011, 0, TAU); g.fill()
    }
  }
  return {
    get high() { return z },
    get x() { return x }, get y() { return y },
    sit(px, py, pa) { to.x = px; to.y = py; to.a = pa; to.fly = false; if (!placed) { placed = true; x = px; y = py; a = pa } },
    fly(px, py) { to.x = px; to.y = py; to.fly = true },
    get busy() { return z > 0.02 || Math.hypot(to.x - x, to.y - y) > 0.02 },
    move(dt) {
      const far = Math.hypot(to.x - x, to.y - y), up = to.fly || far > 0.5 ? 1 : far > 0.05 ? 0.4 : 0
      z += (up - z) * (1 - 0.988 ** dt)
      beat += dt * 0.075
      // A spring with much damping: it darts, stands in the air, darts on.
      const n = Math.max(1, Math.ceil(dt / 8)), h = dt / n / 1000
      for (let i = 0; i < n; i++) { vx += ((to.x - x) * 260 - vx * 27) * h; vy += ((to.y - y) * 260 - vy * 27) * h; x += vx * h; y += vy * h }
      const fast = Math.hypot(vx, vy), want = fast > 1.4 ? Math.atan2(vy, vx) : to.fly ? a : to.a
      a += Math.atan2(Math.sin(want - a), Math.cos(want - a)) * (1 - 0.986 ** dt)
    },
    shadow(g, size) { g.save(); g.translate(x + 0.05 + z * 0.34, y + 0.07 + z * 0.46); g.rotate(a); g.scale(size, size); g.globalAlpha = 1 - z * 0.35; shape(g, true); g.restore() },
    draw(g, size, clock) { g.save(); g.translate(x + Math.sin(clock * 0.006) * 0.025 * z, y + Math.cos(clock * 0.0075) * 0.025 * z); g.rotate(a); const s = size * (1 + z * 0.18); g.scale(s, s); shape(g, false); g.restore() },
  }
}

/* ── the lotus ───────────────────────────────────────────────── */
export function lotus(g, x, y, size, open) {
  g.save()
  g.translate(x, y)
  g.scale(size, size)
  const petal = (a, long, wide, light) => {
    g.save()
    g.rotate(a)
    const f = g.createLinearGradient(0, 0, 0, -long)
    f.addColorStop(0, '#ffe9c4'); f.addColorStop(0.3, light); f.addColorStop(1, '#ef6fa0')
    g.beginPath()
    g.moveTo(0, 0)
    g.bezierCurveTo(-wide, -long * 0.3, -wide * 0.85, -long * 0.8, 0, -long)
    g.bezierCurveTo(wide * 0.85, -long * 0.8, wide, -long * 0.3, 0, 0)
    g.fillStyle = f
    g.shadowColor = 'rgb(60 0 30 / 0.4)'
    g.shadowBlur = 5
    g.shadowOffsetY = 1.5
    g.fill()
    g.shadowColor = 'transparent'
    g.lineWidth = 0.008
    g.strokeStyle = 'rgb(200 60 120 / 0.4)'
    g.stroke()
    g.restore()
  }
  const reach = 0.2 + open * 0.3
  for (let i = 0; i < 9; i++) petal((i / 9) * TAU + 0.2, reach, 0.06 + open * 0.05, '#ffd9e6')
  for (let i = 0; i < 8; i++) petal((i / 8) * TAU, reach * 0.78, 0.065 + open * 0.035, '#ffe6ee')
  for (let i = 0; i < 6; i++) petal((i / 6) * TAU + 0.3, 0.17 + open * 0.07, 0.07 + open * 0.01, '#fff2f5')
  if (open > 0.25) {
    g.globalAlpha = Math.min(1, (open - 0.25) * 2)
    g.fillStyle = '#f7c331'
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; g.beginPath(); g.arc(Math.cos(a) * 0.075 * (0.7 + open * 0.3), Math.sin(a) * 0.075 * (0.7 + open * 0.3), 0.014, 0, TAU); g.fill() }
    g.fillStyle = '#c9d64b'
    g.beginPath(); g.arc(0, 0, 0.055, 0, TAU); g.fill()
    g.fillStyle = '#7f8f22'
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.beginPath(); g.arc(Math.cos(a) * 0.031, Math.sin(a) * 0.031, 0.0075, 0, TAU); g.fill() }
  }
  g.restore()
}
