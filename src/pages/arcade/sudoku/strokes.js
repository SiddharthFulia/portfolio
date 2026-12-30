// The nine digits as strokes of a flat brush, so that they look painted and are
// the same on every device.
//
//   paintDigit(g, 7, x, y, high, '#1c3f94')    centred on x, y
//   chalkDigit(g, 7, x, y, high)               a thin one, for notes

// Each stroke starts at a point and goes on in curves of six numbers, in a box
// one unit high; y runs down.
const WAYS = {
  1: [[0.24, 0.27, [0.34, 0.22, 0.45, 0.13, 0.52, 0.05], [0.52, 0.35, 0.52, 0.65, 0.52, 0.95]], [0.3, 0.95, [0.44, 0.93, 0.6, 0.97, 0.74, 0.94]]],
  2: [[0.2, 0.27, [0.22, 0.02, 0.76, -0.04, 0.76, 0.28], [0.76, 0.54, 0.36, 0.7, 0.18, 0.94], [0.38, 0.88, 0.6, 1, 0.82, 0.9]]],
  3: [[0.21, 0.15, [0.38, -0.02, 0.74, 0.02, 0.72, 0.26], [0.71, 0.42, 0.54, 0.47, 0.4, 0.47], [0.62, 0.46, 0.8, 0.55, 0.79, 0.72], [0.77, 1.02, 0.32, 1.04, 0.17, 0.83]]],
  4: [[0.56, 0.04, [0.46, 0.28, 0.3, 0.5, 0.13, 0.68], [0.36, 0.67, 0.62, 0.69, 0.87, 0.67]], [0.63, 0.36, [0.62, 0.56, 0.63, 0.76, 0.62, 0.97]]],
  5: [[0.76, 0.06, [0.62, 0.1, 0.46, 0.06, 0.32, 0.07], [0.31, 0.2, 0.28, 0.32, 0.26, 0.46], [0.44, 0.32, 0.8, 0.36, 0.79, 0.68], [0.77, 1.03, 0.3, 1.03, 0.17, 0.84]]],
  6: [[0.69, 0.05, [0.36, 0.14, 0.18, 0.44, 0.2, 0.7], [0.22, 1.05, 0.79, 1.05, 0.79, 0.69], [0.78, 0.36, 0.3, 0.38, 0.21, 0.66]]],
  7: [[0.17, 0.09, [0.38, 0.04, 0.6, 0.12, 0.82, 0.06], [0.62, 0.32, 0.45, 0.62, 0.4, 0.96]], [0.34, 0.5, [0.46, 0.48, 0.58, 0.52, 0.72, 0.48]]],
  8: [[0.5, 0.46, [0.16, 0.4, 0.2, 0.03, 0.5, 0.04], [0.8, 0.03, 0.84, 0.4, 0.5, 0.46], [0.08, 0.55, 0.1, 0.97, 0.5, 0.96], [0.9, 0.97, 0.92, 0.55, 0.5, 0.46]]],
  9: [[0.31, 0.95, [0.64, 0.86, 0.82, 0.56, 0.8, 0.3], [0.78, -0.05, 0.21, -0.05, 0.21, 0.31], [0.22, 0.64, 0.7, 0.62, 0.79, 0.34]]],
}

function walk([x, y, ...curves], seen) {
  let left = curves.length
  for (const [ax, ay, bx, by, cx, cy] of curves) {
    left--
    const n = Math.ceil((Math.hypot(ax - x, ay - y) + Math.hypot(bx - ax, by - ay) + Math.hypot(cx - bx, cy - by)) * 90)
    for (let i = 0; i < n + (left ? 0 : 1); i++) {
      const t = i / n, u = 1 - t, p = u * u * u, q = 3 * u * u * t, r = 3 * u * t * t, s = t * t * t
      seen(p * x + q * ax + r * bx + s * cx, p * y + q * ay + r * by + s * cy)
    }
    x = cx; y = cy
  }
}

const NIB = -0.62 // the angle of the brush
function brush(g, n, dx, dy, wide, thin) {
  for (const way of WAYS[n]) walk(way, (x, y) => { g.beginPath(); g.ellipse(x - 0.5 + dx, y - 0.5 + dy, wide, thin, NIB, 0, 7); g.fill() })
}

export function paintDigit(g, n, x, y, high, ink, light) {
  g.save()
  g.translate(x, y); g.scale(high, high)
  g.fillStyle = ink
  brush(g, n, 0, 0, 0.096, 0.046)
  // The glaze is thinner in the middle of a stroke.
  g.fillStyle = light
  g.globalAlpha = 0.05
  brush(g, n, -0.01, -0.012, 0.04, 0.012)
  g.restore()
}

export function chalkDigit(g, n, x, y, high, ink) {
  g.save()
  g.translate(x, y); g.scale(high, high)
  g.strokeStyle = ink
  g.lineWidth = 0.13; g.lineCap = g.lineJoin = 'round'
  for (const [sx, sy, ...curves] of WAYS[n]) { g.beginPath(); g.moveTo(sx - 0.5, sy - 0.5); for (const c of curves) g.bezierCurveTo(...c.map((v) => v - 0.5)); g.stroke() }
  g.restore()
}
