// The four cleaners, each with a shape and a colour of its own, and their eyes
// on a dark screen. Short of power they turn pale; caught, only the little cart
// with the eyes is left and hurries home to the plug.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#241a33'
export const LOOKS = { rusher: ['#ff5a45', '#c4302c', '#ffb09a'], cutter: ['#a472ff', '#6d3fce', '#dcc6ff'], pincer: ['#22c3a6', '#12806f', '#a9f2df'], shy: ['#ffc53a', '#cf8516', '#fff0ae'] }
const PALE = ['#a9b9dd', '#7384b0', '#e6eefc'], WHITE = ['#ffffff', '#b9c4dd', '#ffffff']
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const fill = (g, color, path, ink = 0) => { g.beginPath(); path(g); g.fillStyle = color; g.fill(); if (ink) { g.strokeStyle = INK; g.lineWidth = ink; g.stroke() } }

const SHAPES = {
  rusher: { body: (g) => g.ellipse(0, 0, 11, 10, 0, 0, 7), top: -0.6 },                      // a round one with a bumper
  cutter: { body: (g) => { g.moveTo(-10.6, 8); g.bezierCurveTo(-12, -4, -5, -11, 0, -11.4); g.bezierCurveTo(5, -11, 12, -4, 10.6, 8); g.quadraticCurveTo(0, 11, -10.6, 8); g.closePath() }, top: 0.4 }, // a bell with a lamp
  pincer: { body: (g) => g.roundRect(-10.8, -9.8, 21.6, 18.6, 5.2), top: -1.4 },            // square, with a mop below
  shy:    { body: (g) => g.ellipse(0, 0.4, 9.2, 10.4, 0, 0, 7), top: 0 },                    // an egg with a duster
}
const fringe = (g, t, from, to, y, color, n) => { // brushes that sweep under the edge
  g.lineCap = 'round'
  for (const [c, w] of [[INK, 3.8], [color, 2]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= n; i++) { const x = from + (to - from) * i / n; g.moveTo(x, y); g.lineTo(x + Math.sin(t * 0.34 + i * 1.3) * 1.5, y + 4.2) } g.stroke() }
}

// mode: normal, frightened, eyes. `late`: the power is nearly over. `glad`: it has caught someone.
export function drawCleaner(g, name, x, y, { t = 0, dir = 'left', mode = 'normal', late = false, size = 1, glad = false, full = 0, sleep = false, away = false } = {}) {
  const [dx, dy] = WAY[dir], time = calm.matches ? 0 : t, scared = mode === 'frightened'
  g.save(); g.translate(x + (scared && !calm.matches ? Math.sin(t * 1.9) * 0.5 : 0), y); g.scale(size, size); g.lineJoin = 'round'
  if (mode === 'eyes') {
    fill(g, INK, (c) => c.roundRect(-7.6, -5, 15.2, 10, 4.6)); fill(g, '#4a3d63', (c) => c.roundRect(-6.4, -4, 12.8, 5.4, 2.7))
    for (const d of [-1, 1]) { fill(g, '#8b7fa8', (c) => c.arc(d * 5.4, 5, 2.2, 0, 7), 1.2) }
    eyes(g, dx, dy, 1.2, time); g.restore(); return
  }
  const [skin, dark, light] = scared ? (late && Math.floor(t / 7) % 2 && !calm.matches ? WHITE : PALE) : LOOKS[name], { body, top } = SHAPES[name]
  g.rotate(dx * 0.07); g.scale(1 + full * 0.34, 1 + full * 0.3)
  if (name === 'rusher') { g.save(); g.translate(dx * 9 - dy * 5, 7 + dy * 2); g.rotate(time * 0.35); for (const [c, w] of [[INK, 3.4], ['#ffe9c9', 1.8]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 5.6, Math.sin(a) * 5.6) } g.stroke() } g.restore() }
  if (name === 'cutter') { // a lamp on a wire, always a little behind
    const lx = -dx * 4 + Math.sin(time * 0.15) * 0.8
    for (const [c, w] of [[INK, 3.4], [light, 1.3]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(0, -14, lx, -16.4); g.stroke() }
    fill(g, Math.sin(time * 0.2) > 0 || calm.matches ? '#ff9fe0' : light, (c) => c.arc(lx, -17, 2.7, 0, 7), 1.7)
  }
  if (name === 'pincer') fringe(g, time, -8.6, 8.6, 7, '#f2f6ff', 6)
  if (name === 'shy') { fringe(g, time, -5, 5, 8, '#c98a3a', 4); for (const [a, l] of [[-0.45, 5.6], [0, 7], [0.45, 5.6]]) { g.save(); g.translate(0, -9); g.rotate(a - dx * 0.4 + Math.sin(time * 0.13) * 0.1); fill(g, light, (c) => c.ellipse(0, -l * 0.5, 1.9, l * 0.6, 0, 0, 7), 1.4); g.restore() } }
  g.save(); g.translate(0, 2.2); fill(g, dark, body, 2.4); g.restore()
  fill(g, skin, body, 1.8)
  g.save(); g.beginPath(); body(g); g.clip()
  fill(g, light, (c) => c.ellipse(-3.4, -7.4, 5.4, 2, -0.35, 0, 7))
  if (name === 'rusher') { g.strokeStyle = dark; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, 9.4, Math.PI * 0.14, Math.PI * 0.86); g.stroke() }
  if (name === 'pincer') fill(g, dark, (c) => c.rect(-11, 5.4, 22, 1.6))
  g.restore()
  // The screen with the eyes slides to where it goes.
  const sx = dx * 2.4, sy = top + dy * 2
  fill(g, INK, (c) => c.roundRect(sx - 7.6, sy - 5, 15.2, 9.8, 4.4)); fill(g, '#3a2f55', (c) => c.roundRect(sx - 6.4, sy - 4.2, 12.8, 2.4, 1.2))
  g.translate(sx, sy)
  if (sleep) { g.strokeStyle = '#8fe4ff'; g.lineWidth = 1.4; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 3.4 - 1.8, 0.4); g.lineTo(d * 3.4 + 1.8, 0.4); g.stroke() } }
  else if (scared) { g.strokeStyle = g.fillStyle = '#ffe27a'; g.lineWidth = 1.2; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 3.4, -1.5, 1.4, 0, 7); g.fill() } g.beginPath(); g.moveTo(-4.4, 2.9); for (let i = 1; i <= 6; i++) g.lineTo(-4.4 + i * 1.47, i % 2 ? 1.4 : 2.9); g.stroke() }
  else if (glad) { g.strokeStyle = light; g.lineWidth = 1.5; g.lineCap = 'round'; for (const d of [-1, 1]) { g.beginPath(); g.arc(d * 3.4, 0.9, 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke() } }
  else eyes(g, away ? -dx : dx, away ? -dy : dy, 1, time)
  g.restore()
}
function eyes(g, dx, dy, big, t) {
  const shut = t % 190 > 183 ? 0.2 : 1
  for (const d of [-1, 1]) {
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(d * 3.3 * big, -0.2, 2.5 * big, 3.1 * big * shut, 0, 0, 7); g.fill()
    if (shut < 1) continue
    g.fillStyle = INK; g.beginPath(); g.arc(d * 3.3 * big + dx * 1.1 * big, -0.2 + dy * 1.4 * big, 1.45 * big, 0, 7); g.fill()
  }
}
