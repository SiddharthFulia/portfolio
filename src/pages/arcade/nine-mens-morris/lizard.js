// The wall lizard that lives on the edge of the flagstone and plays for the
// computer. The head runs, the back follows it, the feet stand still until they
// have to take the next step.
import { soft } from '../../../components/arcade/tabletop/kit'
import { SKIN, girthOf } from './paint'

const PARTS = 16, LONG = 1.85, GAP = LONG / PARTS
const LEGS = [[4.2, 1], [4.2, -1], [9, 1], [9, -1]] // how far behind the nose, and which side

// `way` turns a distance along the edge into a place: way(s) => [x, y].
export default function makeLizard() {
  let way = null, at = 0, goal = 0, speed = 0, rest = 0, tongue = -9999, glance = 0
  const x = new Float32Array(PARTS + 1), y = new Float32Array(PARTS + 1), feet = LEGS.map(() => ({ x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, p: 1 }))
  const hip = (n) => { const i = Math.floor(LEGS[n][0]), f = LEGS[n][0] - i, a = Math.atan2(y[i - 1] - y[i + 1], x[i - 1] - x[i + 1]); return [x[i] + (x[i + 1] - x[i]) * f, y[i] + (y[i + 1] - y[i]) * f, a] }
  const wanted = (n) => { const [hx, hy, a] = hip(n), side = LEGS[n][1], b = a + side * (n < 2 ? 0.95 : 1.95); return [hx + Math.cos(b) * 0.27, hy + Math.sin(b) * 0.27] }
  const follow = () => { for (let i = 1; i <= PARTS; i++) { const dx = x[i] - x[i - 1], dy = y[i] - y[i - 1], l = Math.hypot(dx, dy) || 1; if (l > GAP) { x[i] = x[i - 1] + dx / l * GAP; y[i] = y[i - 1] + dy / l * GAP } } }

  return {
    get busy() { return Math.abs(goal - at) > 0.02 || feet.some((f) => f.p < 1) },
    // A new edge to live on; it starts there lying still.
    settle(next, s) {
      way = next; at = goal = s; speed = 0
      for (let i = 0; i <= PARTS; i++) { const [px, py] = way(s - i * GAP * 0.96); x[i] = px + Math.sin(i * 0.55) * 0.05; y[i] = py + Math.cos(i * 0.6) * 0.03 }
      feet.forEach((f, n) => { [f.x, f.y] = wanted(n); f.p = 1 })
    },
    run(s, towards) { goal = s; glance = towards ?? 0; rest = 0 },
    look(a) { glance = a },
    flick(t) { tongue = t },
    move(dt, t) {
      if (!way) return
      rest += dt
      const far = goal - at, want = Math.sign(far) * Math.min(11, Math.abs(far) * 9)
      speed += (want - speed) * Math.min(1, dt * 0.02)
      if (Math.abs(far) < 0.015) { at = goal; speed = 0 } else at += speed * dt / 1000
      const [px, py] = way(at)
      // The back swings from side to side while it runs.
      const wag = Math.sin(at * 7) * Math.min(0.05, Math.abs(speed) * 0.012), [qx, qy] = way(at + 0.05), a = Math.atan2(qy - py, qx - px)
      x[0] = px - Math.sin(a) * wag; y[0] = py + Math.cos(a) * wag
      follow()
      feet.forEach((f, n) => {
        const [wx, wy] = wanted(n)
        if (f.p >= 1 && Math.hypot(wx - f.x, wy - f.y) > 0.13 && feet[n ^ 1].p >= 0.6) { f.fx = f.x; f.fy = f.y; f.p = 0 }
        if (f.p < 1) { f.p = Math.min(1, f.p + dt / 55); f.x = f.fx + (wx - f.fx) * f.p; f.y = f.fy + (wy - f.fy) * f.p }
        if (Math.hypot(wx - f.x, wy - f.y) > 0.4) { f.x = wx; f.y = wy; f.p = 1 }
      })
      if (rest > 3000 && Math.random() < dt / 5000) { tongue = t; rest = 900 }
    },
    draw(g, skin, t, view) {
      if (!way) return
      const { k, left, top } = view
      g.globalAlpha = 0.5
      for (let i = 2; i < PARTS; i += 2) { const r = girthOf(1 - i / PARTS) * LONG * 1.9; g.drawImage(soft, x[i] - r + 0.05, y[i] - r + 0.075, r * 2, r * 2) }
      g.globalAlpha = 1
      // Legs with three toes each.
      g.lineCap = 'round'
      feet.forEach((f, n) => {
        const [hx, hy] = hip(n), mx = (hx + f.x) / 2 + (f.y - hy) * 0.28 * LEGS[n][1] * (n < 2 ? 1 : -1), my = (hy + f.y) / 2 - (f.x - hx) * 0.28 * LEGS[n][1] * (n < 2 ? 1 : -1), a = Math.atan2(f.y - my, f.x - mx)
        for (const [color, wide, off] of [['rgb(20 24 10 / 0.35)', 0.09, 0.03], ['#255c26', 0.085, 0], ['#6aa52b', 0.045, -0.008]]) {
          g.strokeStyle = color; g.lineWidth = wide
          g.beginPath(); g.moveTo(hx + off, hy + off); g.quadraticCurveTo(mx + off, my + off, f.x + off, f.y + off); g.stroke()
          g.lineWidth = wide * 0.42
          g.beginPath(); for (const b of [-0.7, -0.1, 0.5]) { g.moveTo(f.x + off, f.y + off); g.lineTo(f.x + off + Math.cos(a + b) * 0.085, f.y + off + Math.sin(a + b) * 0.085) } g.stroke()
        }
      })
      const lick = (t - tongue) / 260, ha = Math.atan2(y[0] - y[2], x[0] - x[2]), bend = Math.max(-0.6, Math.min(0.6, Math.atan2(Math.sin(glance - ha), Math.cos(glance - ha)))) * Math.min(1, rest / 200)
      if (lick > 0 && lick < 1) { const l = Math.sin(lick * Math.PI) * 0.16, b = ha + bend; g.strokeStyle = '#e8486a'; g.lineWidth = 0.022; g.beginPath(); const tx = x[0] + Math.cos(b) * l, ty = y[0] + Math.sin(b) * l; g.moveTo(x[0], y[0]); g.lineTo(tx, ty); for (const c of [-0.5, 0.5]) { g.moveTo(tx, ty); g.lineTo(tx + Math.cos(b + c) * 0.045, ty + Math.sin(b + c) * 0.045) } g.stroke() }
      g.lineCap = 'butt'
      if (!skin) return
      const cut = skin.width / PARTS, high = SKIN * LONG
      for (let i = PARTS - 1; i >= 0; i--) {
        let dx = x[i] - x[i + 1], dy = y[i] - y[i + 1], ox = x[i + 1], oy = y[i + 1]
        const l = Math.hypot(dx, dy) || 1
        if (i < 2) { // the head turns to what it looks at
          const b = bend * (i ? 0.5 : 1), px = x[2], py = y[2], c = Math.cos(b), s = Math.sin(b), rx = ox - px, ry = oy - py
          ;[dx, dy] = [dx * c - dy * s, dx * s + dy * c]
          if (!i) { ox = px + (x[1] - x[2]) * Math.cos(bend * 0.5) - (y[1] - y[2]) * Math.sin(bend * 0.5); oy = py + (x[1] - x[2]) * Math.sin(bend * 0.5) + (y[1] - y[2]) * Math.cos(bend * 0.5) } else { ox = px + rx; oy = py + ry }
        }
        const c = k * dx / l, s = k * dy / l
        g.setTransform(c, s, -s, c, (ox - left) * k, (oy - top) * k)
        g.drawImage(skin, skin.width - (i + 1) * cut, 0, cut, skin.height, -0.01, -high / 2, l + 0.02, high)
      }
      g.setTransform(k, 0, 0, k, -left * k, -top * k)
    },
  }
}
