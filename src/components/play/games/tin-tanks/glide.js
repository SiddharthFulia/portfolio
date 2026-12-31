// The other tanks are shown ahead, near where the server has them by now: whoever aims at
// where they were a moment ago loses. The guess for it hops when somebody turns, by more
// than a metre on a slow line. So the way ahead is taken by seven tenths, which is nearer
// to the truth than all of it, and what is drawn follows on a spring that never looks
// quicker than a tank that is in a hurry.
//
//   const g = makeGlide()
//   g.at(state, fence, ahead, told, dt) → [x, y]     ahead: the place in the own guess, told: in the newest picture
//   clear(state, fence, x, y, r)                      the nearest place where a round thing of radius r stands in no wall
import game from '../../shared/games/tin-tanks.js'

const PART = 0.7, QUICK = 20, MOST = 4.5, SPEED = 3.2 // metres a second
const R = game.look.TANK * 0.97

export function clear(s, f, x, y, r) {
  for (let again = 0; again < 2; again++) {
    x = Math.min(s.W - f[0] - r, Math.max(f[0] + r, x)); y = Math.min(s.H - f[1] - r, Math.max(f[1] + r, y))
    for (let cy = Math.floor(y - r); cy <= Math.floor(y + r); cy++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      if (!game.solid(s, cx + 0.5, cy + 0.5, f)) continue
      const dx = x - Math.min(cx + 1, Math.max(cx, x)), dy = y - Math.min(cy + 1, Math.max(cy, y)), d = Math.hypot(dx, dy)
      if (d >= r) continue
      if (d > 1e-6) { x += (dx / d) * (r - d); y += (dy / d) * (r - d); continue }
      // Its middle is in the wall: out by the shortest way that is free.
      const out = [[cx - r, y, x - cx], [cx + 1 + r, y, cx + 1 - x], [x, cy - r, y - cy], [x, cy + 1 + r, cy + 1 - y]].filter(([a, b]) => !game.solid(s, a, b, f)).sort((a, b) => a[2] - b[2])[0]
      if (out) [x, y] = out
    }
  }
  return [x, y]
}

export default function makeGlide() {
  let g = null
  return {
    at(s, f, ahead, told, dt) {
      const x = told.x + (ahead.x - told.x) * PART, y = told.y + (ahead.y - told.y) * PART
      if (!g || Math.hypot(x - g.x, y - g.y) > 3) g = { x, y, vx: 0, vy: 0, tx: x, ty: y }
      else if (dt > 0) {
        let wx = (x - g.tx) / dt, wy = (y - g.ty) / dt // how the place itself moves, without its hops
        const w = Math.min(1, SPEED / (Math.hypot(wx, wy) || 1)), n = Math.ceil(dt / 0.005), h = dt / n
        wx *= w; wy *= w
        for (let i = 0; i < n; i++) {
          g.vx += (QUICK * QUICK * (x - g.x) + 2 * QUICK * (wx - g.vx)) * h
          g.vy += (QUICK * QUICK * (y - g.y) + 2 * QUICK * (wy - g.vy)) * h
          const v = Math.hypot(g.vx, g.vy)
          if (v > MOST) { g.vx *= MOST / v; g.vy *= MOST / v }
          g.x += g.vx * h; g.y += g.vy * h
        }
        g.tx = x; g.ty = y
      }
      ;[g.x, g.y] = clear(s, f, g.x, g.y, R)
      return [g.x, g.y]
    },
    reset() { g = null },
  }
}
