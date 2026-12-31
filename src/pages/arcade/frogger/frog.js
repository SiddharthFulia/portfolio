// The frog: lime green, orange feet and a lotus bud for a cap. Seen from
// behind when it hops away, from the side, and from the front when it waits.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#17352c', SKIN = '#a4e437', DARK = '#6fb722', BELLY = '#f7f6c8', FEET = '#ff8a2b', PINK = '#ff5fa2', ROSE = '#ffa6cb'
const BUD = new Path2D('M-7.6 0 C-10 -6 -5 -11.6 0 -17.6 C5 -11.6 10 -6 7.6 0 C5 2.6 -5 2.6 -7.6 0 Z')
const LEAF = new Path2D('M0 1.4 C-3.8 -3 -3.4 -8.6 0 -13 C3.4 -8.6 3.8 -3 0 1.4 Z')
const EGG = new Path2D('M0 -25.6 C9.6 -25.6 16.6 -19.6 16.6 -12 C16.6 -4.6 10 -1 0 -1 C-10 -1 -16.6 -4.6 -16.6 -12 C-16.6 -19.6 -9.6 -25.6 0 -25.6 Z')
const FLANK = new Path2D('M-16.6 -8 C-17 -14.6 -9.4 -19.4 -1.4 -23 C4.6 -27.4 14.6 -26 18.4 -19.4 C20.4 -14.6 16.6 -10.4 11.6 -9 C7.6 -4.4 -1 -1.6 -8 -1.8 C-13 -2 -16.2 -4.4 -16.6 -8 Z')

export function makeFrog() {
  const f = { t: 0, tall: 0, vt: 0, cap: 0, vc: 0, blink: 80, still: 0, view: 'up', air: 0 }
  return Object.assign(f, {
    hop(view) { f.view = view; f.still = 0; if (!calm.matches) { f.vt = 0.13; f.vc += view === 'left' ? 0.2 : view === 'right' ? -0.2 : 0.14 } },
    land(hard = 1) { if (!calm.matches) { f.vt = -0.09 * hard; f.vc -= 0.12 * hard } },
    move(n) {
      f.t += n; f.still += n
      f.vt = (f.vt - f.tall * 0.17 * n) * 0.8 ** n; f.tall += f.vt * n
      f.vc = (f.vc - f.cap * 0.1 * n) * 0.88 ** n; f.cap += f.vc * n
      if (f.t > f.blink + 7) f.blink = f.t + 60 + Math.random() * 170
    },
  })
}

const ball = (g, x, y, rx, ry, fill, turn = 0, ink = 2.2) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fillStyle = fill; g.fill(); if (ink) { g.lineWidth = ink; g.strokeStyle = INK; g.stroke() } }
const limb = (g, wide, color, ...p) => { for (const [c, w] of [[INK, wide + 4], [color, wide]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke() } }
const foot = (g, x, y, turn = 0, size = 1) => {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size)
  for (const [c, r] of [[INK, 3.3], [FEET, 1.9]]) { g.fillStyle = c; g.beginPath(); for (const [dx, dy] of [[-4.2, 0], [0, 1], [4.2, 0], [0, -1.2]]) { g.moveTo(dx + r, dy); g.arc(dx, dy, r, 0, 7) } g.fill() }
  g.restore()
}
function cap(g, x, y, turn, size = 1) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size)
  g.lineWidth = 2.2; g.strokeStyle = INK
  g.fillStyle = PINK; g.fill(BUD); g.stroke(BUD)
  g.lineWidth = 1.2; g.fillStyle = ROSE; g.fill(LEAF); g.stroke(LEAF)
  g.fillStyle = '#58b947'; g.beginPath(); g.ellipse(0, 1, 7, 2.2, 0, 0, 7); g.fill(); g.lineWidth = 1.4; g.stroke()
  g.restore()
}
function eye(g, x, y, mood, f, look, r = 6.6) {
  ball(g, x, y, r, r, SKIN)
  const shut = mood === 'glad' || mood === 'sleep' || f.t > f.blink
  g.strokeStyle = INK; g.lineWidth = 2
  if (mood === 'dizzy') { g.lineWidth = 1.7; ball(g, x, y, r - 1.8, r - 1.8, '#ffffff', 0, 0); g.beginPath(); for (let a = 0; a < 11; a += 0.5) g.lineTo(x + Math.cos(a + f.t * 0.12) * a * 0.4, y + Math.sin(a + f.t * 0.12) * a * 0.4); g.stroke(); return }
  if (shut) { g.beginPath(); if (mood === 'glad') g.arc(x, y + 2, 3.4, Math.PI * 1.1, Math.PI * 1.9); else g.arc(x, y - 1.4, 3.4, Math.PI * 0.12, Math.PI * 0.88); g.stroke(); return }
  ball(g, x, y, r - 1.8, r - 1.8, '#ffffff', 0, 0)
  const p = mood === 'fear' ? 1.7 : 2.9
  ball(g, x + look[0], y + look[1], p, p, '#142420', 0, 0); ball(g, x + look[0] - 0.9, y + look[1] - 1.1, p * 0.36, p * 0.36, '#ffffff', 0, 0)
  if (mood === 'cross') { g.fillStyle = DARK; g.beginPath(); g.arc(x, y, r - 1, Math.PI * 1.06, Math.PI * 1.94); g.fill(); g.beginPath(); g.moveTo(x - 5.4, y - 1.2); g.lineTo(x + 5.4, y - 1.2); g.stroke() }
}
const cheeks = (g, ...at) => { g.fillStyle = 'rgba(255,120,80,0.55)'; for (const [x, y] of at) { g.beginPath(); g.ellipse(x, y, 3.2, 2.2, 0, 0, 7); g.fill() } }

// Seen from the front: it looks at whoever plays.
function front(g, f, a, mood, look, bare) {
  for (const d of [-1, 1]) { limb(g, 6, DARK, d * 11, -8, d * (17 + a * 3), -8 + a * 2, d * (14 + a * 5), -1 + a * 6); foot(g, d * (15 + a * 6), a * 7, d * a * 0.6) }
  g.fillStyle = SKIN; g.fill(EGG)
  g.fillStyle = BELLY; g.beginPath(); g.ellipse(0, -7, 10.4, 5.8, 0, 0, 7); g.fill()
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(EGG)
  for (const d of [-1, 1]) { limb(g, 3.6, SKIN, d * 8, -8, d * (7 + a * 9), -1 - a * 9); foot(g, d * (7 + a * 10), -a * 10, 0, 0.8) }
  cheeks(g, [-11.6, -13.4], [11.6, -13.4])
  for (const d of [-1, 1]) eye(g, d * 8.6, -25.6, mood, f, look)
  g.strokeStyle = INK; g.lineWidth = 2.1; g.beginPath()
  if (mood === 'fear' || mood === 'spit') { g.ellipse(0, -13, mood === 'spit' ? 2.6 : 3.2, mood === 'spit' ? 2.6 : 3.8, 0, 0, 7); g.fillStyle = '#7a2436'; g.fill() }
  else if (mood === 'glad') { g.moveTo(-8, -16); g.quadraticCurveTo(0, -5.6, 8, -16); g.closePath(); g.fillStyle = '#8a2a3c'; g.fill() }
  else if (mood === 'cross' || mood === 'dizzy') { g.moveTo(-6, -11.4); g.quadraticCurveTo(-3, -14.6, 0, -12); g.quadraticCurveTo(3, -9.6, 6, -12.6) }
  else { g.moveTo(-8.6, -15.4); g.quadraticCurveTo(0, -8.4, 8.6, -15.4) }
  g.stroke()
  if (!bare) cap(g, 0, -28.6, f.cap * 0.7, 0.84)
}
// Going away from us: its back, and the eyes look ahead over the head.
function back(g, f, a, mood) {
  for (const d of [-1, 1]) { limb(g, 3.6, SKIN, d * 10, -16, d * (13 + a * 4), -18 - a * 13); foot(g, d * (13 + a * 5), -18 - a * 14, Math.PI, 0.72) }
  for (const d of [-1, 1]) eye(g, d * 8.8, -27, mood === 'fear' ? 'fear' : 'calm', f, [d * 0.6, -2.2])
  g.fillStyle = SKIN; g.fill(EGG)
  g.fillStyle = DARK; for (const [x, y, r] of [[0, -19.6, 2.8], [-5.2, -14, 2.2], [5.4, -13.4, 2.4], [0.4, -8.4, 2.5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(EGG)
  for (const d of [-1, 1]) {
    ball(g, d * (12.4 - a * 2), -7 + a * 3, 7, 6.4 - a * 1.6, SKIN, d * (0.5 + a * 0.7))
    limb(g, 4.4, DARK, d * (13 - a * 2), -5 + a * 4, d * (15 + a * 1), -1 + a * 14); foot(g, d * (15.4 + a), a * 15, d * (0.3 - a * 0.3))
  }
  cap(g, 0, -25.4, f.cap * 0.7, 0.92)
}
function side(g, f, a, mood) {
  limb(g, 3.4, DARK, 7, -11, 12 + a * 9, -1 - a * 11); foot(g, 13 + a * 10, -a * 12, 0, 0.75)
  eye(g, 12.4, -26.4, mood === 'fear' ? 'fear' : 'calm', f, [1.8, 0.2], 5.8)
  g.fillStyle = SKIN; g.fill(FLANK)
  g.fillStyle = BELLY; g.beginPath(); g.ellipse(8, -10.6, 7.6, 3.8, -0.5, 0, 7); g.fill()
  g.strokeStyle = INK; g.lineWidth = 2.4; g.stroke(FLANK)
  g.lineWidth = 2; g.beginPath(); g.moveTo(18, -17.4); g.quadraticCurveTo(12.6, -13, 7, -15.6); g.stroke()
  cheeks(g, [6.4, -17.6])
  limb(g, 3.6, SKIN, 5, -9, 8 + a * 10, -0.6 - a * 8); foot(g, 9 + a * 11, -a * 9, 0, 0.8)
  limb(g, 5, SKIN, -8 - a * 4, -7 + a * 1, -13 - a * 12, -3 + a * 3); foot(g, -11 - a * 17, -0.4 + a * 1.4, a * 0.5)
  ball(g, -7.4 - a * 3, -8 + a, 8.2 + a * 1.4, 6.6 - a * 1.4, SKIN, 0.35 - a * 0.5)
  eye(g, 5.4, -26, mood === 'fear' ? 'fear' : 'calm', f, [2.2, 0.2])
  cap(g, -2.6, -25.6, -0.42 + f.cap * 0.7, 0.96)
}

// Feet on x, y. `air` from 0 (sits) to 1 (stretched in the hop).
export function drawFrog(g, f, x, y, { size = 1, air = 0, view = f.view, mood = 'calm', look, turn = 0, wide = 0, bare = false } = {}) {
  const tall = Math.max(0.5, 1 + f.tall + air * 0.1)
  g.save()
  g.translate(x, y)
  if (turn) { g.translate(0, -14 * size); g.rotate(turn); g.translate(0, 14 * size) }
  g.scale((view === 'left' ? -1 : 1) * size * (1 / tall + wide), size * tall)
  g.lineJoin = g.lineCap = 'round'
  if (view === 'up') back(g, f, air, mood)
  else if (view === 'down') front(g, f, air, mood, look ?? [0, 0.6], bare)
  else side(g, f, air, mood)
  g.restore()
}
export const drawCap = cap
