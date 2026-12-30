// The ink: drops, the broad brush stroke, blots that dry on the paper. The
// solid part of a drop is a little larger than what hits. Each kind has a shape
// of its own as well as a colour: 0 tears, 1 round drops, 2 rings, 3 splatter.
import { seeded } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2, TURNS = 48
export const INKS = ['#c21a30', '#3b2a94', '#04707c', '#15141c']
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
const wet = (g, r) => { g.fillStyle = 'rgba(255, 255, 255, 0.85)'; g.beginPath(); g.ellipse(-r * 0.36, -r * 0.4, r * 0.3, r * 0.19, -0.7, 0, TAU); g.fill() }
const PALE = 'rgba(255, 253, 246, 0.95)' // the dry rim round every drop

const tear = (g, r, a) => {
  g.rotate(a) // flies to the right
  for (const [grow, c] of [[1.7, PALE], [0, INKS[0]]]) { const q = r + grow; g.fillStyle = c; g.beginPath(); g.arc(0, 0, q, -Math.PI * 0.42, Math.PI * 0.42); g.quadraticCurveTo(-r * 0.6, q * 0.98, -r * 3.1 - grow, 0); g.quadraticCurveTo(-r * 0.6, -q * 0.98, Math.cos(-Math.PI * 0.42) * q, Math.sin(-Math.PI * 0.42) * q); g.fill() }
  g.rotate(-a); wet(g, r)
}
const round = (g, r) => { disc(g, 0, 0, r + 1.8, PALE); disc(g, 0, 0, r, INKS[1]); g.strokeStyle = 'rgba(178, 160, 255, 0.6)'; g.lineWidth = r * 0.2; g.beginPath(); g.arc(0, 0, r * 0.66, 0.2, 1.8); g.stroke(); wet(g, r) }
const hoop = (g, r) => { disc(g, 0, 0, r + 1.8, PALE); disc(g, 0, 0, r, INKS[2]); disc(g, 0, 0, r * 0.42, '#effbf8') }
const splat = (g, r) => { disc(g, 0, 0, r + 1.8, PALE); disc(g, 0, 0, r, INKS[3]); for (const [a, q, s] of [[0.4, 1.35, 0.32], [2.3, 1.4, 0.36], [4.3, 1.3, 0.28]]) disc(g, Math.cos(a) * r * q, Math.sin(a) * r * q, r * s, INKS[3]); wet(g, r) }

const dart = (g) => { g.fillStyle = 'rgba(70, 44, 20, 0.5)'; g.beginPath(); g.moveTo(0, -10); g.lineTo(3.8, 9); g.lineTo(0, 6); g.lineTo(-3.8, 9); g.fill(); g.fillStyle = '#ffcf5c'; g.beginPath(); g.moveTo(0, -8.4); g.lineTo(2.9, 7.4); g.lineTo(0, 5); g.fill(); g.fillStyle = '#d8901f'; g.beginPath(); g.moveTo(0, -8.4); g.lineTo(-2.9, 7.4); g.lineTo(0, 5); g.fill() }

const blot = (seed, c) => (g) => { // spread out in the paper, darker at its rim
  const next = seeded(seed), pts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, r = 11 + next() * 6; return [Math.cos(a) * r, Math.sin(a) * r] })
  const draw = () => { g.beginPath(); pts.forEach((p, i) => { const q = pts[(i + 1) % 14], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; g[i ? 'quadraticCurveTo' : 'moveTo'](...(i ? [p[0], p[1], mx, my] : [mx, my])) }); g.closePath() }
  draw(); g.globalAlpha = 0.34; g.fillStyle = c; g.fill(); g.globalAlpha = 0.5; g.strokeStyle = c; g.lineWidth = 1.4; g.stroke()
  for (let i = 0; i < 5; i++) { const a = next() * TAU, d = 17 + next() * 6; disc(g, Math.cos(a) * d, Math.sin(a) * d, 0.7 + next() * 1.5, c) }
}

// Small pictures on one sheet, so that a thousand of them are drawn in one go.
const BOX = 36, ROW = 8
const sheetOf = (dots, list, size = 1) => {
  const k = dots * size
  const px = Math.ceil(BOX * k), c = document.createElement('canvas')
  c.width = px * ROW; c.height = px * Math.ceil(list.length / ROW)
  const g = c.getContext('2d')
  list.forEach((paint, i) => { g.setTransform(k, 0, 0, k, (i % ROW + 0.5) * px, (Math.floor(i / ROW) + 0.5) * px); paint(g) })
  return (ctx, i, half, x, y) => { const h = half * k; ctx.drawImage(c, (i % ROW + 0.5) * px - h, (Math.floor(i / ROW) + 0.5) * px - h, h * 2, h * 2, x - half * size, y - half * size, half * size * 2, half * size * 2) }
}

export const STROKE = 300 // the brush stroke repeats after that many units
export function makeInk(k, size) { // size: how much larger the drops of a mode are
  const blots = INKS.map((c, i) => [0, 1, 2].map((n) => sprite(Math.min(k, 1.5), 50, 50, blot(5 + i * 7 + n, c))))
  // A broad dry brush: bristles in rows, some without ink.
  const stroke = sprite(Math.min(k, 1.5), 64, STROKE, (g) => {
    const next = seeded(23)
    g.fillStyle = '#2b2931'; g.fillRect(-29, -STROKE / 2, 58, STROKE)
    for (let x = -30; x < 30; x += 1.4) {
      const edge = Math.abs(x) / 30, dry = 0.1 + edge * 0.42
      for (let n = 0; n < 5; n++) if (next() < dry) { const y = -STROKE / 2 + next() * STROKE * 0.8, l = STROKE * (0.04 + next() * 0.16); g.fillStyle = `rgba(240, 232, 216, ${0.25 + next() * 0.45})`; g.fillRect(x, y, 0.8 + next() * 0.9, l) }
      if (next() < 0.3) { g.fillStyle = 'rgba(120, 118, 150, 0.3)'; g.fillRect(x, -STROKE / 2 + next() * STROKE * 0.6, 1, STROKE * 0.3) }
    }
    for (const x of [-30.4, 28.6]) for (let y = -STROKE / 2; y < STROKE / 2; y += 6) if (next() < 0.72) { g.fillStyle = 'rgba(21, 20, 28, 0.9)'; g.fillRect(x + next() * 0.8, y, 1.4, 3 + next() * 5) }
  })
  const small = sheetOf(k, [...Array.from({ length: TURNS }, (_, i) => (g) => tear(g, 4, (i / TURNS) * TAU)), (g) => round(g, 5), (g) => hoop(g, 4), (g) => splat(g, 3)], size), darts = sheetOf(k, [dart])
  return {
    k, size, blots,
    drop(g, kind, x, y, vx, vy) {
      if (kind) small(g, TURNS + kind - 1, 7.5, x, y)
      else small(g, (Math.round((Math.atan2(vy, vx) / TAU) * TURNS) + TURNS) % TURNS, 15, x, y)
    },
    dart: (g, x, y) => darts(g, 0, 11, x, y),
    stroke(g, x, y0, y1, slide) {
      g.save(); g.beginPath(); g.rect(x - 32, y0, 64, y1 - y0); g.clip()
      g.fillStyle = '#2b2931'; g.fillRect(x - 28.5, y0, 57, y1 - y0)
      for (let y = y0 - STROKE + (slide % STROKE); y < y1; y += STROKE) g.drawImage(stroke.img, x - 32, y, 64, STROKE + 0.5)
      g.restore()
    },
  }
}

// Clear water, to be caught: large, bright, with a light of its own.
export const clearDrop = (g) => { // about 0, 0
  g.fillStyle = 'rgba(255, 255, 255, 0.5)'; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill()
  for (const [q, c] of [[19, '#ffffff'], [16, '#2f9fd0'], [13.4, '#a9e4f7']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, -q * 1.45); g.bezierCurveTo(q * 0.5, -q * 0.7, q, -q * 0.3, q, q * 0.2); g.arc(0, q * 0.2, q, 0, Math.PI); g.bezierCurveTo(-q, -q * 0.3, -q * 0.5, -q * 0.7, 0, -q * 1.45); g.fill() }
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-5, 1, 2.6, 5, 0.5, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(255, 255, 255, 0.8)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 3, 9.4, 0.3, 1.4); g.stroke()
}

// The painter's seal, set on the paper when the last figure is down.
export const paintSeal = (g) => { // 120 x 120
  const next = seeded(61), rim = (q, rough) => { g.beginPath(); for (let i = 0; i < 48; i++) { const side = Math.floor(i / 12), u = (i % 12) / 6 - 1, n = q + (next() - 0.5) * rough, [x, y] = [[u * q, -n], [n, u * q], [-u * q, n], [-n, -u * q]][side]; g[i ? 'lineTo' : 'moveTo'](60 + x, 60 + y) } g.closePath() }
  g.fillStyle = '#c4202f'; rim(54, 4); g.fill()
  g.strokeStyle = '#fdf3e2'; g.lineWidth = 2.6; rim(45, 1.6); g.stroke()
  g.fillStyle = '#fdf3e2'
  for (const side of [-1, 1]) for (const wing of [[[1.4, -31], [28, 23], [8, 13]], [[1.4, -26], [6.4, 14.6], [1.4, 25]]]) { g.beginPath(); wing.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](60 + side * x, 60 + y)); g.fill() }
  g.globalCompositeOperation = 'destination-out' // the ink did not take everywhere
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.2 + next() * 0.6; disc(g, 6 + next() * 108, 6 + next() * 108, 0.4 + next() * 1.3, '#000') }
}

// What the figure has left: one stroke of the brush along the top edge.
export const paintLife = (colour) => (g) => { // 440 x 14
  const next = seeded(3)
  g.fillStyle = colour; g.beginPath(); g.moveTo(0, 7)
  for (let x = 0; x <= 440; x += 11) g.lineTo(x, 2.4 + next() * 1.8 - Math.sin((x / 440) * Math.PI) * 1.4)
  for (let x = 440; x >= 0; x -= 11) g.lineTo(x, 11.4 - next() * 1.8 + Math.sin((x / 440) * Math.PI) * 1.4)
  g.closePath(); g.fill()
  for (let i = 0; i < 34; i++) { g.fillStyle = `rgba(255, 246, 230, ${0.12 + next() * 0.24})`; g.fillRect(next() * 420, 3 + next() * 8, 20 + next() * 60, 0.7) }
}
