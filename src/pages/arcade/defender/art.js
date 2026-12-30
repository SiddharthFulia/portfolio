// The rescue ship, the landers, what becomes of them, and the people. The ship
// and the people are warm in colour, what comes from above is glass and heat.
import { glow } from '../../../components/arcade/canvasArt'
import { sprite } from '../../../components/arcade/sprite'

const INK = '#06121e'
const path = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() }
const down = (g, y, h, ...colors) => { const l = g.createLinearGradient(0, y, 0, y + h); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l }
const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }

/* The ship, nose to the right: 60 x 30. */
const ship = (g) => {
  const body = () => { g.beginPath(); g.moveTo(-22, -5); g.quadraticCurveTo(-8, -9, 6, -7); g.quadraticCurveTo(20, -4, 28, 2); g.quadraticCurveTo(16, 7, -4, 7); g.lineTo(-20, 6); g.closePath() }
  g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 3.6
  path(g, -24, -14, -15, -14, -5, -5, -20, -4); g.stroke(); g.fillStyle = down(g, -14, 10, '#ff6a4a', '#b3232c'); g.fill()
  body(); g.stroke(); g.fillStyle = down(g, -9, 16, '#fff0a8', '#ffc42e', '#c9741a'); g.fill()
  g.save(); body(); g.clip(); g.fillStyle = '#d7302f'; path(g, -12, 9, -6, -10, 0, -10, -6, 9); g.fill(); g.fillStyle = 'rgba(255,255,255,0.75)'; path(g, -22, -5, -8, -9, 8, -7, 22, -3, 8, -5, -10, -6.6); g.fill(); g.restore()
  g.fillStyle = INK; g.beginPath(); g.moveTo(3, -5.6); g.quadraticCurveTo(12, -10, 19, -3); g.quadraticCurveTo(11, -0.6, 3, -1.6); g.fill()
  g.fillStyle = down(g, -8, 7, '#c8fbff', '#3aa6d8'); g.beginPath(); g.moveTo(5, -4.8); g.quadraticCurveTo(11, -8.4, 16.6, -3.4); g.quadraticCurveTo(11, -2, 5, -2.6); g.fill()
  path(g, -20, 4, -2, 5, -8, 13, -19, 12); g.stroke(); g.fillStyle = down(g, 4, 9, '#ffd34a', '#a8571a'); g.fill()
  g.fillStyle = INK; box(g, -27, -5, 9, 11, 3); g.fill(); g.fillStyle = '#7d8a9a'; box(g, -25.6, -3.6, 6, 8, 2); g.fill()
  g.fillStyle = '#ffffff'; g.beginPath(); g.arc(26, 1.6, 1.8, 0, 7); g.fill()
}

/* A lander: dark glass around a hot heart, with three claws. 44 x 44. */
const lander = (open) => (g) => {
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [w, c] of [[5.6, INK], [2.6, '#8f6bd0']]) { g.strokeStyle = c; g.lineWidth = w; for (const f of [-1, 0, 1]) { g.beginPath(); g.moveTo(f * 8, 5); g.lineTo(f * (12 + open * 3), 12); g.lineTo(f * (8 + open * 5) + (f ? 0 : open * 2 - 1), 19); g.stroke() } }
  const dome = () => { g.beginPath(); g.moveTo(-17, 3); g.quadraticCurveTo(-16, -16, 0, -17); g.quadraticCurveTo(16, -16, 17, 3); g.quadraticCurveTo(0, 13, -17, 3); g.closePath() }
  dome(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke()
  const l = g.createRadialGradient(-5, -9, 1, 0, -2, 20); l.addColorStop(0, '#c9b4ff'); l.addColorStop(0.3, '#5b3aa8'); l.addColorStop(1, '#1b0f3c'); g.fillStyle = l; g.fill()
  glow(g, 0, -1, 14, '#ff7a2a', 1); g.fillStyle = '#ffb35c'; g.beginPath(); g.ellipse(0, -1, 7, 5, 0, 0, 7); g.fill(); g.fillStyle = '#fff6dc'; g.beginPath(); g.ellipse(0, -1, 3.4, 2.6, 0, 0, 7); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -1, 14.5, Math.PI * 1.12, Math.PI * 1.42); g.stroke()
}
/* What one becomes with a human in it: a star of splinters. 48 x 48. */
const mutant = (g) => {
  glow(g, 0, 0, 23, '#ff3fa0', 0.9)
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = i % 2 ? 15 : 21, w = 0.26; g.fillStyle = i % 2 ? '#ff5fb4' : '#8a1f8f'; g.strokeStyle = INK; g.lineWidth = 1.6; path(g, Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + w) * 7, Math.sin(a + w) * 7, Math.cos(a - w) * 7, Math.sin(a - w) * 7); g.fill(); g.stroke() }
  const l = g.createRadialGradient(-2, -2, 0, 0, 0, 9); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#ffc0e6'); l.addColorStop(1, '#d62a8c'); g.fillStyle = l; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill()
}

/* The people: a thick parka and a lantern. 22 x 30, feet on 0,13. */
const person = (pose) => (g) => {
  const step = [2.6, 0.4, 3.4][pose], arm = pose === 2
  g.lineCap = 'round'; g.lineJoin = 'round'
  for (const [w, legs, coat, face] of [[2.6, INK, INK, INK], [0, '#31405a', '#ff6a2e', '#ffd9ae']]) {
    g.strokeStyle = legs; g.lineWidth = 3.4 + w; g.beginPath(); g.moveTo(0, 4); g.lineTo(-step, 11); g.moveTo(0, 4); g.lineTo(step, 11); g.stroke()
    g.strokeStyle = coat; g.lineWidth = 3 + w; g.beginPath(); if (arm) { g.moveTo(-3, -3); g.lineTo(-7, -11); g.moveTo(3, -3); g.lineTo(7, -11) } else { g.moveTo(-3, -3); g.lineTo(-5, 3); g.moveTo(3, -3); g.lineTo(6, 1) } g.stroke()
    g.fillStyle = coat; box(g, -5 - w / 2, -6 - w / 2, 10 + w, 12 + w, 3.4); g.fill(); g.beginPath(); g.arc(0, -9, 4.8 + w / 2, 0, 7); g.fill()
    if (!w) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0.6, -8.8, 3.8, 0, 7); g.fill(); g.fillStyle = face; g.beginPath(); g.arc(1, -8.6, 2.7, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.fillRect(-5, 0, 10, 1.6) }
  }
}
export function makeArt(k) {
  return {
    ship: sprite(k, 64, 36, ship), lander: [0, 1].map((o) => sprite(k, 46, 48, lander(o))), mutant: sprite(k, 50, 50, mutant), person: [0, 1, 2].map((p) => sprite(k, 24, 32, person(p))),
    ray: sprite(k, 104, 12, (g) => { const l = g.createLinearGradient(-50, 0, 48, 0); l.addColorStop(0, 'rgba(255,150,40,0)'); l.addColorStop(0.7, 'rgba(255,190,80,0.9)'); l.addColorStop(1, '#fffbe6'); g.fillStyle = l; box(g, -50, -2.8, 98, 5.6, 2.8); g.fill(); const w = g.createLinearGradient(-20, 0, 48, 0); w.addColorStop(0, 'rgba(255,255,255,0)'); w.addColorStop(1, '#ffffff'); g.fillStyle = w; box(g, -20, -1.3, 67, 2.6, 1.3); g.fill() }),
    bolt: sprite(k, 40, 40, (g) => { glow(g, 0, 0, 19, '#ff3f6a', 1); g.fillStyle = '#ff6a7c'; path(g, 0, -8, 5, 0, 0, 8, -5, 0); g.fill(); g.fillStyle = '#ffffff'; path(g, 0, -4.4, 2.6, 0, 0, 4.4, -2.6, 0); g.fill() }),
    bomb: sprite(k, 26, 26, (g) => { glow(g, 0, 0, 12, '#8ff6ff', 0.7); g.strokeStyle = INK; g.lineWidth = 5; const star = () => { g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; g.moveTo(0, 0); g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); for (const s of [-1, 1]) { g.moveTo(Math.cos(a) * 5.4, Math.sin(a) * 5.4); g.lineTo(Math.cos(a) * 5.4 + Math.cos(a + s) * 3.4, Math.sin(a) * 5.4 + Math.sin(a + s) * 3.4) } } g.stroke() }; g.lineCap = 'round'; star(); g.strokeStyle = '#eaffff'; g.lineWidth = 1.9; star() }),
    warp: sprite(k, 26, 26, (g) => { glow(g, 0, 0, 12, '#5dffb4', 0.6); g.lineCap = 'round'; g.lineJoin = 'round'; for (const [w, c] of [[5, INK], [2.2, '#a8ffd8']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-7, 8); g.lineTo(-7, -4); g.lineTo(-10, -1); g.moveTo(-7, -4); g.lineTo(-4, -1); g.moveTo(6, -8); g.lineTo(6, 6); g.lineTo(3, 3); g.moveTo(6, 6); g.lineTo(9, 3); g.stroke() } }),
  }
}
