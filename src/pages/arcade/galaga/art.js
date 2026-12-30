// The hive, the ships and what they shoot. Painted once per size of the board
// (sprite.js) and then only turned, scaled and copied. Light falls from the
// upper left. Insects look down, the way they dive; the ship looks up.
import { sprite } from '../../../components/arcade/sprite'

const oval = (g, x, y, rx, ry, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7) }
const INK = '#070a1e'

// A lacquered shell: dark edge, one light, a glint, and a rim lit from behind.
const shell = (g, x, y, rx, ry, [light, mid, deep], rim = 'rgba(150,214,255,0.7)') => {
  g.fillStyle = INK; oval(g, x, y, rx + 1.1, ry + 1.1); g.fill()
  const l = g.createRadialGradient(x - rx * 0.4, y - ry * 0.45, 0.5, x - rx * 0.1, y - ry * 0.1, Math.max(rx, ry) * 1.35)
  l.addColorStop(0, light); l.addColorStop(0.42, mid); l.addColorStop(1, deep)
  g.fillStyle = l; oval(g, x, y, rx, ry); g.fill()
  g.strokeStyle = rim; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, rx - 0.6, ry - 0.6, 0, 0.1, 1.5); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.75)'; oval(g, x - rx * 0.38, y - ry * 0.5, rx * 0.26, ry * 0.15, -0.5); g.fill()
}
const both = (g, draw) => { draw(g); g.save(); g.scale(-1, 1); draw(g); g.restore() }
const eye = (g, x, y, r, color) => {
  g.fillStyle = INK; oval(g, x, y, r + 0.9, r + 0.9); g.fill()
  g.fillStyle = color; oval(g, x, y, r, r); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.95)'; oval(g, x - r * 0.3, y - r * 0.35, r * 0.36, r * 0.36); g.fill()
}
const legs = (g, color, list) => { g.strokeStyle = color; g.lineWidth = 1.3; g.lineCap = 'round'; both(g, () => { for (const [a, b, c, d, e, f] of list) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke() } }) }

/* ── Bodies, 24 wide and 44 high around 0,0 ──────── */
const queen = (coat, trim) => (g) => {
  legs(g, '#1c1440', [[5, -4, 11, -5, 12, 1], [6, 2, 11, 3, 11, 9]])
  shell(g, 0, -15.5, 3.6, 4.6, coat); shell(g, 0, -10.5, 5.8, 5.2, coat); shell(g, 0, -4, 7.6, 6.8, coat)
  g.strokeStyle = trim; g.lineWidth = 1.2
  g.beginPath(); g.moveTo(0, -10.4); g.lineTo(0, 2.4); g.stroke()
  for (const [y, r] of [[-12, 3.8], [-6.6, 6]]) { g.beginPath(); g.moveTo(-r, y); g.quadraticCurveTo(0, y + 3.2, r, y); g.stroke() }
  // The crown: two horns that point where it flies.
  both(g, () => {
    g.fillStyle = INK; g.beginPath(); g.moveTo(3, 5); g.bezierCurveTo(12.6, 4, 13.4, 13, 8.2, 20.6); g.bezierCurveTo(9.4, 13.6, 7, 10.6, 3, 11); g.fill()
    const l = g.createLinearGradient(3, 5, 11, 18); l.addColorStop(0, '#fff3c0'); l.addColorStop(0.5, trim); l.addColorStop(1, '#8a5410')
    g.fillStyle = l; g.beginPath(); g.moveTo(3.6, 6); g.bezierCurveTo(11.4, 5.4, 12, 12.6, 8.6, 18.4); g.bezierCurveTo(9.2, 12.8, 7, 9.6, 3.6, 10); g.fill()
  })
  shell(g, 0, 9, 6.4, 5.8, coat)
  both(g, () => eye(g, 3.7, 11, 2.3, '#ff3d5e'))
}
const moth = (g) => {
  const coat = ['#ffc2b8', '#f2425c', '#7d0d33']
  g.strokeStyle = '#ffd0c4'; g.lineWidth = 1; g.lineCap = 'round'
  both(g, () => {
    g.beginPath(); g.moveTo(2, 12); g.quadraticCurveTo(4, 18, 9, 19); g.stroke()
    for (let i = 0; i < 4; i++) { const t = 0.35 + i * 0.2, x = 2 + t * 7, y = 12 + t * 7.4 - t * t; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1.6, y - 2.6); g.stroke() }
  })
  shell(g, 0, -13, 3.2, 4.4, coat); shell(g, 0, -8, 4.5, 4.8, coat); shell(g, 0, -1.6, 5.6, 6, coat)
  g.strokeStyle = 'rgba(90,6,36,0.6)'; g.lineWidth = 1
  for (const [y, r] of [[-13.6, 2.6], [-9.4, 3.8], [-6, 4]]) { g.beginPath(); g.moveTo(-r, y); g.quadraticCurveTo(0, y + 2, r, y); g.stroke() }
  // A collar of down.
  g.strokeStyle = '#ffe7da'; g.lineWidth = 1.5
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 1.1, 3.6); g.lineTo(i * 1.55, 6.8 - Math.abs(i) * 0.3); g.stroke() }
  shell(g, 0, 9, 4.6, 4.4, coat)
  both(g, () => eye(g, 3, 10.4, 2.1, '#ffe9a8'))
}
const bee = (g) => {
  const coat = ['#fff2b0', '#ffb52e', '#a8500c']
  legs(g, '#5a2a08', [[4, 3, 9, 4, 9, 9], [4, 6, 8, 9, 7, 14]])
  g.fillStyle = INK; g.beginPath(); g.moveTo(-2, -15); g.lineTo(0, -22); g.lineTo(2, -15); g.fill()
  shell(g, 0, -7, 6.8, 9.6, coat)
  g.save(); oval(g, 0, -7, 6.8, 9.6); g.clip()
  g.strokeStyle = 'rgba(48,18,6,0.92)'; g.lineWidth = 2.5
  for (const y of [-13.6, -8.6, -3.4]) { g.beginPath(); g.moveTo(-8, y); g.quadraticCurveTo(0, y + 3.6, 8, y); g.stroke() }
  g.restore()
  g.fillStyle = 'rgba(255,255,255,0.65)'; oval(g, -2.8, -11, 1.6, 2.6, 0.3); g.fill()
  shell(g, 0, 4, 5.4, 5, ['#ffe2a0', '#d98820', '#7a3a08'])
  shell(g, 0, 11, 5, 4.2, ['#8a6a4a', '#42240c', '#1c0c04'])
  both(g, () => eye(g, 3.2, 12, 2.4, '#4ff0e0'))
}

/* ── Right wings, from the shoulder at 0,0 outwards ─ */
const membrane = (g, path, [light, mid, deep], alpha, veins, edge) => {
  g.save()
  g.globalAlpha = alpha
  const l = g.createLinearGradient(2, -14, 20, 14)
  l.addColorStop(0, light); l.addColorStop(0.5, mid); l.addColorStop(1, deep)
  g.fillStyle = l; g.fill(path)
  g.save(); g.clip(path); g.strokeStyle = 'rgba(8,6,32,0.4)'; g.lineWidth = 0.9; g.stroke(veins); g.restore()
  g.globalAlpha = 1
  g.strokeStyle = INK; g.lineWidth = 2.2; g.globalAlpha = 0.65; g.stroke(path)
  g.strokeStyle = edge; g.lineWidth = 1; g.globalAlpha = 1; g.stroke(path)
  g.restore()
}
const fan = (...ends) => new Path2D(ends.map(([x, y]) => `M0 0Q${x * 0.5 - y * 0.12} ${y * 0.5 - 1.5} ${x} ${y}`).join(''))
const WINGS = {
  boss: (light) => (g) => membrane(g, new Path2D('M1 -2C6 -15 16 -19 25 -15C23 -10 25 -6 27 -1C21 -1 20 3 21 9C15 6 11 9 9 14C6 8 3 5 0 5Z'), light, 0.95, fan([25, -14], [26, -2], [20, 8], [9, 13]), '#e6ccff'),
  moth: (g) => {
    membrane(g, new Path2D('M1 2C8 2 18 4 19 9C18 16 9 17 5 12C3 9 1 6 1 2Z'), ['#9fd2ff', '#2f6fe0', '#132c84'], 1, fan([18, 9], [12, 15]), '#bfe2ff')
    membrane(g, new Path2D('M0 1C4 -9 14 -17 25 -14C27 -7 23 3 14 4C8 5 3 4 0 1Z'), ['#b8e0ff', '#3f86f2', '#173a9c'], 1, fan([24, -13], [23, -4], [13, 4]), '#cfe8ff')
    for (const [x, y, r] of [[17.4, -6.6, 3.7], [12, 10, 2.4]]) { g.fillStyle = '#0c1444'; oval(g, x, y, r, r); g.fill(); g.fillStyle = '#ff8aa4'; oval(g, x, y, r * 0.64, r * 0.64); g.fill(); g.fillStyle = '#ffffff'; oval(g, x - r * 0.2, y - r * 0.24, r * 0.26, r * 0.26); g.fill() }
  },
  bee: (g) => {
    membrane(g, new Path2D('M0 1C7 1 17 3 18 7C17 11 7 10 2 5Z'), ['#e6fffb', '#58dcd2', '#1b7f8e'], 0.62, fan([17, 7]), '#d8fffa')
    membrane(g, new Path2D('M0 0C5 -7 16 -14 24 -11C26 -5 13 2 1 3Z'), ['#f2fffd', '#6ee8de', '#2291a0'], 0.7, fan([23, -10], [20, -5]), '#e6fffb')
  },
}

/* ── The ship, 40 wide and 48 high, nose up ──────── */
const ship = (g) => {
  const across = (x0, x1, ...c) => { const l = g.createLinearGradient(x0, 0, x1, 0); c.forEach((v, i) => l.addColorStop(i / (c.length - 1), v)); return l }
  for (const s of [-1, 1]) { // wings, seen from above: the left one has the light
    g.save(); g.scale(s, 1)
    g.fillStyle = INK; g.beginPath(); g.moveTo(2, -7); g.lineTo(17.6, 8.4); g.lineTo(17.6, 18.6); g.lineTo(8, 15.6); g.lineTo(2, 18.6); g.fill()
    g.fillStyle = s < 0 ? '#e9f0ff' : '#aebbd8'; g.beginPath(); g.moveTo(3, -4.4); g.lineTo(16.4, 9); g.lineTo(16.4, 16.8); g.lineTo(8, 14); g.lineTo(3, 16); g.fill()
    g.fillStyle = s < 0 ? '#ff4562' : '#c41c40'; g.beginPath(); g.moveTo(7.4, 0); g.lineTo(11, 3.6); g.lineTo(11, 14.8); g.lineTo(7.4, 13.8); g.fill()
    g.fillStyle = 'rgba(20,32,74,0.3)'; g.fillRect(12.8, 6.4, 0.8, 9.4)
    // The gun at the end of the wing.
    g.fillStyle = INK; g.beginPath(); g.roundRect(14, -7, 5.4, 26, 2.4); g.fill()
    g.fillStyle = across(14.8, 18.6, ...(s < 0 ? ['#9f1030', '#ff5d74', '#ffd0d4'] : ['#ff6a80', '#d02446', '#6e0a24'])); g.beginPath(); g.roundRect(15, 1, 3.4, 17, 1.6); g.fill()
    g.fillStyle = '#dfe8fb'; g.fillRect(15.8, -6, 1.8, 7.4)
    g.fillStyle = '#1a2348'; g.beginPath(); g.roundRect(3.6, 14, 5.6, 6, 1.4); g.fill()
    g.fillStyle = '#5a6b9c'; g.fillRect(4.4, 14, 4, 1.6)
    g.restore()
  }
  g.fillStyle = INK; g.beginPath(); g.moveTo(0, -24.6); g.bezierCurveTo(5.4, -16, 6.6, -4, 6, 18); g.lineTo(-6, 18); g.bezierCurveTo(-6.6, -4, -5.4, -16, 0, -24.6); g.fill()
  g.fillStyle = across(-5, 5, '#c9d6f2', '#ffffff', '#dbe5fa', '#8896bd'); g.beginPath(); g.moveTo(0, -22.6); g.bezierCurveTo(4.2, -15, 5.2, -4, 4.7, 16.8); g.lineTo(-4.7, 16.8); g.bezierCurveTo(-5.2, -4, -4.2, -15, 0, -22.6); g.fill()
  g.fillStyle = '#ff4562'; g.beginPath(); g.moveTo(0, -22.6); g.bezierCurveTo(1.8, -19.4, 2.7, -17, 3.2, -14.4); g.lineTo(-3.2, -14.4); g.bezierCurveTo(-2.7, -17, -1.8, -19.4, 0, -22.6); g.fill()
  g.fillStyle = '#2b5bd8'; g.beginPath(); g.moveTo(-4.7, 9); g.lineTo(0, 5.6); g.lineTo(4.7, 9); g.lineTo(4.7, 12); g.lineTo(0, 8.6); g.lineTo(-4.7, 12); g.fill()
  g.fillStyle = INK; oval(g, 0, -5.4, 3.6, 7.6); g.fill()
  const l = g.createLinearGradient(-3, -12, 3, 2); l.addColorStop(0, '#d8fbff'); l.addColorStop(0.4, '#38c6f2'); l.addColorStop(1, '#0c3f86')
  g.fillStyle = l; oval(g, 0, -5.4, 2.7, 6.6); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.9)'; oval(g, -0.9, -8.6, 0.7, 2.2, 0.15); g.fill()
}

const flame = (g) => {
  for (const [w, h, color] of [[4.4, 12, '#ff6a2a'], [3, 9, '#ffc45c'], [1.6, 5.6, '#ffffff']]) { g.fillStyle = color; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(-w, -12); g.quadraticCurveTo(-w, h - 14, 0, h); g.quadraticCurveTo(w, h - 14, w, -12); g.fill() }
}
const bolt = (g) => {
  const l = g.createLinearGradient(0, -14, 0, 15)
  l.addColorStop(0, 'rgba(122,236,255,0.95)'); l.addColorStop(0.5, 'rgba(56,180,255,0.6)'); l.addColorStop(1, 'rgba(56,120,255,0)')
  g.fillStyle = l; oval(g, 0, 0, 5, 15); g.fill()
  g.fillStyle = '#d6fbff'; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(3, -7, 1.7, 8); g.lineTo(-1.7, 8); g.quadraticCurveTo(-3, -7, 0, -14); g.fill()
  g.fillStyle = '#ffffff'; oval(g, 0, -4, 1.3, 7); g.fill()
}
// Round, hollow and thorny: nothing else on the board looks like it.
const drop = (g) => {
  const l = g.createRadialGradient(0, 0, 3, 0, 0, 13)
  l.addColorStop(0, 'rgba(255,72,120,0.85)'); l.addColorStop(1, 'rgba(255,40,110,0)')
  g.fillStyle = l; oval(g, 0, 0, 13, 13); g.fill()
  g.fillStyle = '#4a0422'; g.beginPath()
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 5.4 : 8.8; g.lineTo(Math.sin(a) * r, Math.cos(a) * r) }
  g.fill()
  g.fillStyle = '#ff4f86'; oval(g, 0, 0, 5.4, 5.4); g.fill()
  g.fillStyle = '#fff0f4'; oval(g, 0, 0, 3, 3); g.fill()
}

export const COLOURS = { boss: ['#c9ffd9', '#2fd67c', '#ffd24a', '#a56bff'], hurt: ['#dff0ff', '#4f9dff', '#ffd24a', '#7d6bff'], moth: ['#ffd0c8', '#ff4a66', '#5ca2ff', '#ffffff'], bee: ['#fff2b0', '#ffb52e', '#6ee8de', '#8a4208'] }

// Everything as pictures of `k` canvas pixels per unit.
export function makeArt(k) {
  const lit = (w, h, draw, color, how = 'source-atop') => sprite(k, w, h, (g) => { draw(g); g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(-w, -h, w * 2, h * 2) })
  const bodies = { boss: queen(['#d2ffd8', '#27c46c', '#0a4a36'], '#ffd24a'), hurt: queen(['#d8ecff', '#3d86f0', '#152f86'], '#ff9ad5'), moth, bee }
  const wings = { boss: WINGS.boss(['#d9b8ff', '#8a45e8', '#3a1282']), hurt: WINGS.boss(['#c4c8ff', '#5a5ae0', '#23207c']), moth: WINGS.moth, bee: WINGS.bee }
  const art = { body: {}, wing: {}, white: {}, ship: sprite(k, 44, 54, ship), lost: lit(44, 54, ship, 'rgba(214,16,62,0.6)'), flash: lit(44, 54, ship, '#ffffff'), flame: sprite(k, 12, 28, flame), bolt: sprite(k, 16, 42, (g) => { g.scale(1.3, 1.3); bolt(g) }), drop: sprite(k, 28, 28, drop) }
  for (const kind in bodies) {
    art.body[kind] = sprite(k, 30, 48, bodies[kind])
    art.white[kind] = lit(30, 48, bodies[kind], 'rgba(255,255,255,0.92)')
    art.wing[kind] = sprite(k, 60, 44, wings[kind])
  }
  return art
}
