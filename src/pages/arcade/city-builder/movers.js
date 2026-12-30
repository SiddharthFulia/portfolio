// What moves through the town: people, cars, vans, the fire engine, boats, birds.
// Wheels and boats are turned bodies seen at a slant, `a` is where they look.
import { tone } from './houses.js'

const SLANT = 0.72
// A flat outline at a height, turned to `a`.
const slab = (g, a, points, up, fill) => {
  const C = Math.cos(a), S = Math.sin(a)
  g.fillStyle = fill
  g.beginPath(); points.forEach(([f, s], i) => { const x = C * f - S * s, y = (S * f + C * s) * SLANT - up; if (i) g.lineTo(x, y); else g.moveTo(x, y) }); g.closePath(); g.fill()
}
const block = (f0, f1, half, round = 0.7) => [[f0 + round, -half], [f1 - round, -half], [f1, -half + round], [f1, half - round], [f1 - round, half], [f0 + round, half], [f0, half - round], [f0, -half + round]]
const rise = (g, a, points, from, to, side, top) => { for (let u = from; u < to; u += 0.5) slab(g, a, points, u, side); slab(g, a, points, to, top) }

export function drawWheels(g, kind, color, a) {
  const long = kind === 'car' ? 3.7 : kind === 'van' ? 4.5 : 5.4, half = kind === 'car' ? 1.75 : 2
  g.save(); g.translate(1.1, 0.9); slab(g, a, block(-long, long, half + 0.4), 0, 'rgba(40,44,54,0.4)'); g.restore()
  for (const f of [-long * 0.6, long * 0.58]) for (const s of [-half, half]) slab(g, a, block(f - 0.8, f + 0.8, 0.45, 0.2).map(([x, y]) => [x, y + s]), 0.2, '#23242e')
  if (kind === 'car') {
    rise(g, a, block(-long, long, half, 1), 0.6, 1.8, tone(color, -0.34), tone(color, 0.12))
    rise(g, a, block(-2.3, 1.5, half - 0.25, 0.7), 1.9, 3.1, '#2e4356', tone(color, 0.36))
  } else if (kind === 'van') {
    rise(g, a, block(1.7, long, half, 0.7), 0.6, 2.7, '#3f5262', tone(color, 0.2))
    rise(g, a, block(-long, 1.9, half, 0.4), 0.6, 4, '#c9c0b0', '#fbf6ea')
  } else {
    rise(g, a, block(-long, long, half, 0.6), 0.6, 3, '#9c2620', '#e8493c')
    slab(g, a, block(-long + 0.6, 1.6, 0.8, 0.2), 3.6, '#f3efe6')
    slab(g, a, block(2.2, 3.4, half - 0.2, 0.2), 3.8, '#6fd0ff')
  }
  for (const s of [-half + 0.5, half - 0.5]) { slab(g, a, block(long - 0.5, long + 0.1, 0.35, 0.1).map(([x, y]) => [x, y + s]), 1.6, '#fff4c2'); slab(g, a, block(-long - 0.1, -long + 0.4, 0.35, 0.1).map(([x, y]) => [x, y + s]), 1.6, '#ff5b45') }
}

const SKIN = ['#f1c9a5', '#c98f66', '#8a5a3c']
export function drawPerson(g, x, y, color, pace, dx) {
  const n = Math.sin(pace * 1.5), bob = Math.abs(n) * 0.35
  g.fillStyle = 'rgba(40,44,54,0.35)'; g.beginPath(); g.ellipse(x + 0.7, y + 0.1, 1.7, 0.6, 0, 0, 7); g.fill()
  g.lineCap = 'round'
  g.strokeStyle = '#38405a'; g.lineWidth = 0.75; g.beginPath(); g.moveTo(x, y - 1.8); g.lineTo(x + n * 0.9, y - 0.1); g.moveTo(x, y - 1.8); g.lineTo(x - n * 0.9, y - 0.1); g.stroke()
  g.strokeStyle = tone(color, -0.1); g.lineWidth = 1.9; g.beginPath(); g.moveTo(x, y - 2.3 - bob); g.lineTo(x, y - 3.5 - bob); g.stroke()
  g.fillStyle = SKIN[color.charCodeAt(2) % 3]; g.beginPath(); g.arc(x + Math.sign(dx) * 0.15, y - 5.2 - bob, 0.95, 0, 7); g.fill()
  g.fillStyle = '#43303a'; g.beginPath(); g.arc(x - Math.sign(dx) * 0.1, y - 5.5 - bob, 0.9, Math.PI, 0); g.fill()
}

const HULL = [[7.4, 0], [4.6, 1.9], [0, 2.5], [-5.4, 2.1], [-6.2, 0], [-5.4, -2.1], [0, -2.5], [4.6, -1.9]]
export function drawBoat(g, kind, x, y, a, t, dark) {
  g.save(); g.translate(x, y + Math.sin(t * 1.6 + x) * 0.4)
  g.strokeStyle = 'rgba(240,252,252,0.55)'; g.lineWidth = 0.9 // its wake
  for (const s of [-1, 1]) { g.beginPath(); const C = Math.cos(a), S = Math.sin(a), at = (f, w) => [C * f - S * w * s, (S * f + C * w * s) * SLANT]; g.moveTo(...at(5, 2)); g.quadraticCurveTo(...at(-6, 4.4), ...at(-17, 6.6)); g.stroke() }
  const big = kind === 'barge' ? 1.35 : 0.95, hull = HULL.map(([f, s]) => [f * big, s * big])
  g.save(); g.translate(1.6, 1.8); slab(g, a, hull, 0, 'rgba(16,60,84,0.4)'); g.restore()
  if (kind === 'barge') {
    rise(g, a, hull, 0, 2, '#7a3b32', '#c9a071')
    for (const [f, c] of [[-1.6, '#e0a03c'], [1.8, '#4f9aa8'], [5, '#d8604a']]) rise(g, a, block(f - 1.4, f + 1.4, 1.9, 0.2), 2.2, 4.4, tone(c, -0.35), tone(c, 0.15))
    rise(g, a, block(-7, -4.2, 1.8, 0.3), 2.2, 5.4, '#8a94a6', '#f7f2e6')
  } else {
    rise(g, a, hull, 0, 1.6, '#8a5534', '#e6c08c')
    const lean = Math.cos(a) * 2.2
    g.strokeStyle = '#6a4630'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, -1); g.lineTo(0, -17); g.stroke()
    g.fillStyle = '#fffaf0'; g.beginPath(); g.moveTo(-0.5, -16.4); g.quadraticCurveTo(-7.4 + lean, -8, -6.4, -3.2); g.lineTo(-0.5, -2.6); g.fill()
    g.fillStyle = '#f0846a'; g.beginPath(); g.moveTo(0.6, -14.6); g.quadraticCurveTo(5 + lean, -8, 5.6, -3); g.lineTo(0.6, -2.8); g.fill()
  }
  if (dark > 0.2) { g.globalAlpha = dark; g.fillStyle = '#ffe2a0'; g.beginPath(); g.arc(0, kind === 'barge' ? -7 : -17.6, 1, 0, 7); g.fill() }
  g.restore()
}

export function drawBird(g, x, y, flap) {
  g.strokeStyle = '#ffffff'; g.lineWidth = 1.2; g.lineCap = 'round'; g.lineJoin = 'round'
  g.beginPath(); g.moveTo(x - 4, y - flap * 1.8); g.quadraticCurveTo(x - 1.8, y - 1.6, x, y); g.quadraticCurveTo(x + 1.8, y - 1.6, x + 4, y - flap * 1.8); g.stroke()
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x, y + 0.1, 0.8, 1.5, 0, 0, 7); g.fill()
}

// The tool that clears a place.
export function drawDigger(g) {
  g.fillStyle = 'rgba(20,18,30,0.4)'; g.beginPath(); g.ellipse(0, 8, 10, 2, 0, 0, 7); g.fill()
  g.fillStyle = '#343846'; g.beginPath(); g.roundRect(-8.6, 2.4, 13.4, 5.6, 2.8); g.fill()
  g.fillStyle = '#9aa3b4'; for (const x of [-5.6, -1.9, 1.8]) { g.beginPath(); g.arc(x, 5.2, 1.4, 0, 7); g.fill() }
  g.fillStyle = tone('#f2ae2e', -0.24); g.fillRect(-7.6, 0.8, 11.4, 2)
  g.fillStyle = '#f2ae2e'; g.fillRect(-7.6, -2.6, 11.4, 3.6); g.fillStyle = tone('#f2ae2e', 0.4); g.fillRect(-7.6, -2.6, 11.4, 0.9)
  g.fillStyle = '#5b4a3a'; g.fillRect(-7.2, -8.6, 7, 6); g.fillStyle = '#9fd8e8'; g.fillRect(-6.2, -7.6, 5, 4.4); g.fillStyle = '#dff5fa'; g.fillRect(-6.2, -7.6, 2, 2.4)
  g.fillStyle = '#d98a1e'; g.fillRect(-8, -9.8, 8.6, 1.5)
  g.strokeStyle = '#7d8798'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(2.4, 1.6); g.lineTo(7, 3.2); g.stroke()
  g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(6.6, -3); g.quadraticCurveTo(8.4, 2.4, 10.6, 8); g.lineTo(6.8, 8); g.quadraticCurveTo(5.6, 2, 6.6, -3); g.fill()
}
