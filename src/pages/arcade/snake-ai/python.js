// The snake and what it eats, seen from above. `u` is the size of a cell.
//
//   drawPython(g, points, u, { t, alive })   points from the head to the end of the tail, in pixels
//   drawApple(g, u)                          its middle at (0, 0)
//   drawTiny(g, body, x, y, u, alive)        the same animal a few pixels wide
const { PI, sin, cos, min, max, hypot, atan2 } = Math
const oval = (g, x, y, rx, ry, color, turn = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, max(0, rx), max(0, ry), turn, 0, 7); g.fill() }

// A soft line through the points, and a dot on it every `gap` pixels: [x, y, angle, way so far].
function along(points, gap) {
  const line = [], p = points
  const add = (x, y) => { const l = line.at(-1), d = l ? hypot(x - l[0], y - l[1]) : 0; if (!l || d > 0.01) line.push([x, y, 0, l ? l[3] + d : 0]) }
  add(...p[0])
  for (let i = 1; i < p.length; i++) {
    const a = i === 1 ? p[0] : [(p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2], b = i === p.length - 1 ? p[i] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], c = p[i], n = Math.ceil((hypot(c[0] - a[0], c[1] - a[1]) + hypot(b[0] - c[0], b[1] - c[1])) / 4) + 1
    for (let j = 1; j <= n; j++) { const q = j / n, r = 1 - q; add(r * r * a[0] + 2 * r * q * c[0] + q * q * b[0], r * r * a[1] + 2 * r * q * c[1] + q * q * b[1]) }
  }
  const all = line.at(-1)[3], out = []
  let i = 1
  for (let s = 0; s <= all; s += gap) { while (i < line.length - 1 && line[i][3] < s) i++; const a = line[i - 1], b = line[i], k = (s - a[3]) / (b[3] - a[3] || 1); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, atan2(a[1] - b[1], a[0] - b[0]), s]) }
  return [out, all]
}

export function drawPython(g, points, u, { t = 0, alive = true } = {}) {
  const [dots, all] = along(points, u * 0.1), wide = (s) => u * 0.4 * min(1, 0.62 + s / u * 0.5) * min(1, 0.16 + (all - s) / (u * 1.9)), coat = alive ? ['#7a4214', '#e79a1f', '#ffc94a', '#ffe79a'] : ['#4c4a3e', '#8d897a', '#a8a493', '#c9c5b4']
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = 'rgba(4,10,6,0.42)'; g.lineWidth = u * 0.74; g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x + u * 0.13, y + u * 0.18) : g.moveTo(x + u * 0.13, y + u * 0.18))); g.stroke()
  const pass = (grow, color, dx = 0, dy = 0) => { g.fillStyle = color; for (let i = dots.length - 1; i >= 0; i--) { const [x, y, , s] = dots[i], r = wide(s) * grow; g.beginPath(); g.arc(x + dx * r, y + dy * r, r, 0, 7); g.fill() } }
  pass(1.1, coat[0]); pass(0.97, coat[1]); pass(0.72, coat[2], -0.16, -0.2)
  for (let i = 0; i < dots.length; i++) { // saddles, darker in the middle, and spots between them
    const [x, y, a, s] = dots[i], k = s / (u * 0.62), n = Math.round(k)
    if (n < 1 || Math.abs(k - n) > 0.081 || all - s < u * 0.5) continue
    const r = wide(s)
    oval(g, x, y, r * 0.42, r * 0.78, alive ? '#8a4a17' : '#6b6858', a); oval(g, x, y, r * 0.2, r * 0.46, alive ? '#4f2410' : '#55523f', a)
  }
  g.strokeStyle = coat[3]; g.globalAlpha = 0.55; g.lineWidth = max(1, u * 0.05); g.beginPath()
  dots.forEach(([x, y, , s], i) => { const r = wide(s); if (i && s < all - u) g.lineTo(x - r * 0.45, y - r * 0.55); else if (!i) g.moveTo(x - r * 0.45, y - r * 0.55) }); g.stroke(); g.globalAlpha = 1
  const [x, y] = points[0], [bx, by] = dots[min(dots.length - 1, 3)], a = atan2(y - by, x - bx)
  g.save(); g.translate(x, y); g.rotate(a); g.scale(u, u)
  const flick = alive ? max(0, sin(t * 2.6)) ** 6 : 0
  if (flick > 0.05) { g.strokeStyle = '#ff5a6e'; g.lineWidth = 0.055; g.beginPath(); g.moveTo(0.4, 0); g.lineTo(0.4 + flick * 0.34, 0); g.lineTo(0.5 + flick * 0.42, -0.1); g.moveTo(0.4 + flick * 0.34, 0); g.lineTo(0.5 + flick * 0.42, 0.1); g.stroke() }
  const head = (k) => { g.beginPath(); g.moveTo(-0.34 * k, -0.24 * k); g.bezierCurveTo(-0.1 * k, -0.5 * k, 0.24 * k, -0.42 * k, 0.46 * k, -0.17 * k); g.quadraticCurveTo(0.56 * k, 0, 0.46 * k, 0.17 * k); g.bezierCurveTo(0.24 * k, 0.42 * k, -0.1 * k, 0.5 * k, -0.34 * k, 0.24 * k); g.closePath(); g.fill() }
  g.fillStyle = coat[0]; head(1.08); g.fillStyle = coat[1]; head(0.96)
  g.save(); g.rotate(-a); g.translate(-0.04, -0.05); g.rotate(a); g.fillStyle = coat[2]; head(0.74); g.restore()
  g.fillStyle = alive ? '#8a4a17' : '#6b6858'; g.beginPath(); g.moveTo(-0.3, -0.08); g.lineTo(0.16, -0.05); g.lineTo(0.26, 0); g.lineTo(0.16, 0.05); g.lineTo(-0.3, 0.08); g.closePath(); g.fill()
  for (const q of [-1, 1]) { oval(g, 0.17, q * 0.25, 0.115, 0.1, '#1c0f08'); oval(g, 0.17, q * 0.25, 0.088, 0.076, alive ? '#d8ff7a' : '#8d897a'); oval(g, 0.185, q * 0.25, 0.07, 0.026, '#12210a'); if (alive) oval(g, 0.14, q * 0.25 - 0.03, 0.022, 0.022, '#ffffff'); oval(g, 0.44, q * 0.065, 0.022, 0.016, '#4f2410') }
  g.restore()
}

export function drawApple(g, u) {
  oval(g, u * 0.1, u * 0.2, u * 0.34, u * 0.22, 'rgba(4,10,6,0.42)')
  const l = g.createRadialGradient(-u * 0.13, -u * 0.14, 0, 0, 0, u * 0.42); l.addColorStop(0, '#ff9a7c'); l.addColorStop(0.35, '#ee3f3f'); l.addColorStop(1, '#8c1226'); g.fillStyle = l
  g.beginPath(); g.moveTo(0, -u * 0.22); g.bezierCurveTo(u * 0.24, -u * 0.42, u * 0.44, -u * 0.12, u * 0.33, u * 0.14); g.bezierCurveTo(u * 0.25, u * 0.36, u * 0.08, u * 0.36, 0, u * 0.3); g.bezierCurveTo(-u * 0.08, u * 0.36, -u * 0.25, u * 0.36, -u * 0.33, u * 0.14); g.bezierCurveTo(-u * 0.44, -u * 0.12, -u * 0.24, -u * 0.42, 0, -u * 0.22); g.fill()
  g.strokeStyle = '#5a3416'; g.lineWidth = u * 0.06; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -u * 0.2); g.quadraticCurveTo(u * 0.01, -u * 0.36, u * 0.07, -u * 0.42); g.stroke()
  g.fillStyle = '#a7d94c'; g.beginPath(); g.moveTo(u * 0.05, -u * 0.32); g.quadraticCurveTo(u * 0.16, -u * 0.52, u * 0.36, -u * 0.42); g.quadraticCurveTo(u * 0.24, -u * 0.26, u * 0.05, -u * 0.32); g.fill(); oval(g, -u * 0.15, -u * 0.09, u * 0.07, u * 0.1, 'rgba(255,255,255,0.7)', 0.5)
}

export function drawTiny(g, body, x, y, u, alive) {
  g.lineCap = g.lineJoin = 'round'
  for (const [w, c] of alive ? [[1, '#5f3310'], [0.72, '#ffc23c']] : [[1, '#1b1d16'], [0.72, '#8d8a75']]) { g.strokeStyle = c; g.lineWidth = max(w === 1 ? 3 : 1.8, u * w); g.beginPath(); body.forEach(([cx, cy], i) => { const px = x + (cx + 0.5) * u, py = y + (cy + 0.5) * u; if (i) g.lineTo(px, py); else g.moveTo(px, py) }); if (body.length === 1) g.lineTo(x + (body[0][0] + 0.5) * u + 0.1, y + (body[0][1] + 0.5) * u); g.stroke() }
  const [hx, hy] = body[0]; g.fillStyle = alive ? '#fff0b0' : '#a9a68f'; g.beginPath(); g.arc(x + (hx + 0.5) * u, y + (hy + 0.5) * u, max(1.8, u * 0.56), 0, 7); g.fill()
}
