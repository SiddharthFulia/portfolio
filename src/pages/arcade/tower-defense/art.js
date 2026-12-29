// TowerDefense — everything that is drawn: the meadow with its road, the four
// towers in three stages, the five kinds of enemy, and what they shoot.
//
// The units are those of the game, 36 to a tile. Each function paints around
// 0,0 and is kept as a picture (sprite.js), the rail shows the same drawings.

import { speck } from '../../../components/arcade/sprite'

const TAU = Math.PI * 2

const across = (ctx, x0, y0, x1, y1, ...stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1)
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s))
  return g
}
const ball = (ctx, x, y, r, light, dark) => {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.05)
  g.addColorStop(0, light); g.addColorStop(1, dark)
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}
const oval = (ctx, x, y, rx, ry, fill, turn = 0) => {
  ctx.fillStyle = fill
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, turn, 0, TAU); ctx.fill()
}
const shape = (ctx, pts, fill) => {
  ctx.fillStyle = fill
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill()
}

// ── Ground ─────────────────────────────────────────────────────
// `road` are the points of the road on the picture, from edge to edge.
export function drawGround(ctx, w, h, tile, road) {
  ctx.fillStyle = across(ctx, 0, 0, w, h, '#4a9150', '#357c43', '#27633a')
  ctx.fillRect(0, 0, w, h)
  for (let r = 0; r < h / tile; r++) {
    for (let c = 0; c < w / tile; c++) {
      if ((c + r) % 2) { ctx.fillStyle = 'rgba(8,40,20,0.13)'; ctx.fillRect(c * tile, r * tile, tile, tile) }
      for (let i = 0; i < 7; i++) {
        const x = (c + speck(c, r, i)) * tile, y = (r + speck(r, c, i + 9)) * tile, tall = 2.5 + speck(c, r, i + 20) * 3
        ctx.strokeStyle = i % 2 ? 'rgba(190,235,140,0.30)' : 'rgba(8,45,22,0.32)'
        ctx.lineWidth = 0.9
        ctx.beginPath(); ctx.moveTo(x - 1.5, y - tall * 0.8); ctx.lineTo(x, y); ctx.lineTo(x + 1.6, y - tall); ctx.stroke()
      }
      if (speck(c, r, 40) > 0.86) {
        const tint = ['#fff7d6', '#ffd66b', '#ffb3c8'][Math.floor(speck(c, r, 41) * 3)]
        for (let i = 0; i < 3; i++) oval(ctx, (c + 0.2 + 0.6 * speck(c, r, 42 + i)) * tile, (r + 0.2 + 0.6 * speck(c, r, 46 + i)) * tile, 1.2, 1.2, tint)
      }
    }
  }

  const line = (width, colour, dy = 0) => {
    ctx.strokeStyle = colour; ctx.lineWidth = width
    ctx.beginPath(); road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + dy) : ctx.moveTo(x, y + dy))); ctx.stroke()
  }
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt'
  line(35, 'rgba(6,30,14,0.38)', 2.5)
  line(32, '#5d4a33')
  line(29, '#8d7450')
  line(26, '#a98e64')
  line(11, 'rgba(255,238,198,0.12)')
  road.slice(1, -1).forEach(([x, y], n) => {
    for (let i = 0; i < 6; i++) {
      const sx = x - 9 + (i % 3) * 9 + (speck(n, i) - 0.5) * 5, sy = y - 6 + Math.floor(i / 3) * 12 + (speck(i, n, 5) - 0.5) * 6
      const rx = 2.6 + speck(n, i, 7) * 1.9, ry = rx * 0.72
      oval(ctx, sx, sy + 1.2, rx, ry, 'rgba(70,50,28,0.55)')
      oval(ctx, sx, sy, rx, ry, i % 2 ? '#c4ab7d' : '#b79c6e')
      oval(ctx, sx - rx * 0.25, sy - ry * 0.3, rx * 0.5, ry * 0.4, 'rgba(255,244,214,0.35)')
    }
  })

  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.68)
  g.addColorStop(0, 'rgba(4,16,12,0)'); g.addColorStop(1, 'rgba(4,16,12,0.42)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

// Where they come from: a hole in the rock.
export function drawCave(ctx) {
  oval(ctx, 0, 16, 21, 7, 'rgba(6,24,12,0.45)')
  shape(ctx, [[-20, 17], [-19, -4], [-11, -17], [2, -20], [14, -14], [20, -1], [20, 17]], across(ctx, 0, -20, 0, 18, '#8b8f9c', '#3a3e4b'))
  shape(ctx, [[-11, -17], [2, -20], [4, -12], [-8, -8]], 'rgba(255,255,255,0.16)')
  shape(ctx, [[14, -14], [20, -1], [20, 17], [13, 17], [12, -2]], 'rgba(0,0,0,0.18)')
  ctx.fillStyle = across(ctx, 0, -10, 0, 17, '#07070d', '#241a33')
  ctx.beginPath(); ctx.moveTo(-12, 17); ctx.lineTo(-12, 1); ctx.arc(0, 1, 12, Math.PI, 0); ctx.lineTo(12, 17); ctx.closePath(); ctx.fill()
  oval(ctx, -4, 3, 1.5, 2, '#fbbf24'); oval(ctx, 4, 3, 1.5, 2, '#fbbf24')
}

// What they want: the keep.
export function drawKeep(ctx) {
  oval(ctx, 0, 19, 23, 6, 'rgba(6,24,12,0.45)')
  const wall = across(ctx, -20, 0, 20, 0, '#d3d7e2', '#a4aabb', '#6f7689')
  ctx.fillStyle = wall
  ctx.fillRect(-13, -8, 26, 27)
  for (const x of [-22, 10]) {
    ctx.fillStyle = across(ctx, x, 0, x + 12, 0, '#dfe3ec', '#838a9d')
    ctx.fillRect(x, -13, 12, 32)
    shape(ctx, [[x - 2, -13], [x + 6, -26], [x + 14, -13]], across(ctx, x, 0, x + 12, 0, '#fb7185', '#9f1239'))
    ctx.fillStyle = '#252a38'; ctx.fillRect(x + 4.5, -6, 3, 6)
  }
  ctx.fillStyle = wall
  for (let i = 0; i < 3; i++) ctx.fillRect(-10 + i * 8, -12, 5, 5)
  ctx.fillStyle = across(ctx, 0, 2, 0, 19, '#1a1420', '#46331f')
  ctx.beginPath(); ctx.moveTo(-7, 19); ctx.lineTo(-7, 7); ctx.arc(0, 7, 7, Math.PI, 0); ctx.lineTo(7, 19); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = '#c9a063'; ctx.lineWidth = 1.2; ctx.stroke()
  ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -29); ctx.stroke()
  shape(ctx, [[0, -29], [12, -25.5], [0, -21.5]], '#fbbf24')
}

// ── Towers ─────────────────────────────────────────────────────
// The stone drum under every tower, with a gold stud for each stage.
export function drawBase(ctx, tier, hue) {
  oval(ctx, 1, 13, 18, 6.5, 'rgba(5,22,12,0.42)')
  ctx.fillStyle = across(ctx, -15, 0, 15, 0, '#a9afbf', '#747b8d', '#434957')
  ctx.beginPath(); ctx.moveTo(-15, 3); ctx.lineTo(-15, 9); ctx.ellipse(0, 9, 15, 7, 0, Math.PI, 0, true); ctx.lineTo(15, 3); ctx.closePath(); ctx.fill()
  oval(ctx, 0, 3, 15, 7.5, across(ctx, -10, -4, 10, 10, '#d5dae6', '#8b92a5'))
  oval(ctx, 0, 3.4, 11.5, 5.4, '#555c6d')
  ctx.strokeStyle = hue; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.ellipse(0, 3.4, 11.5, 5.4, 0, 0, TAU); ctx.stroke()
  const xs = tier === 0 ? [0] : tier === 1 ? [-4, 4] : [-7, 0, 7]
  for (const x of xs) ball(ctx, x, 12.6 - Math.abs(x) * 0.12, 2.1, '#fff3c4', '#d08a0a')
}

// The part that turns towards the enemy, drawn pointing right.
export const HEADS = {
  arrow(ctx, tier) {
    const s = 1 + tier * 0.1
    ctx.scale(s, s)
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#3d2210'; ctx.lineWidth = 6.4
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(9, 0); ctx.stroke()
    ctx.strokeStyle = '#a4672f'; ctx.lineWidth = 4.2
    ctx.beginPath(); ctx.moveTo(-10, -0.4); ctx.lineTo(9, -0.4); ctx.stroke()
    ctx.strokeStyle = 'rgba(255,250,235,0.85)'; ctx.lineWidth = 0.9
    ctx.beginPath(); ctx.moveTo(1, -11); ctx.lineTo(-5, 0); ctx.lineTo(1, 11); ctx.stroke()
    for (const [w, col] of [[4.4, '#3d2210'], [2.6, tier ? '#fbbf24' : '#d59a4e']]) {
      ctx.strokeStyle = col; ctx.lineWidth = w
      ctx.beginPath(); ctx.moveTo(1, -11); ctx.quadraticCurveTo(13, 0, 1, 11); ctx.stroke()
    }
    for (const y of tier === 2 ? [-2.6, 2.6] : [0]) {
      ctx.strokeStyle = '#f5ead0'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(-6, y); ctx.lineTo(12, y); ctx.stroke()
      shape(ctx, [[17, y], [11, y - 2.6], [11, y + 2.6]], '#e5e7eb')
    }
  },
  cannon(ctx, tier) {
    const long = 15 + tier * 1.8, half = 4.8 + tier * 0.5
    ball(ctx, -4, 0, 8.2 + tier * 0.5, '#8a93a5', '#161b26')
    ctx.fillStyle = across(ctx, 0, -half, 0, half, '#9aa3b5', '#4b5363', '#12161f')
    ctx.beginPath(); ctx.roundRect(-6, -half, long + 6, half * 2, 3); ctx.fill()
    ctx.fillStyle = tier === 2 ? '#fbbf24' : '#f97316'
    ctx.fillRect(long - 6.5, -half - 0.8, 2.6, half * 2 + 1.6)
    if (tier) ctx.fillRect(0, -half - 0.8, 2.2, half * 2 + 1.6)
    oval(ctx, long, 0, 1.8, half - 0.8, '#05070b')
  },
}

// These stand still.
export const TOPS = {
  frost(ctx, tier) {
    const s = 1 + tier * 0.12
    ctx.scale(s, s)
    const g = ctx.createRadialGradient(0, -7, 1, 0, -7, 17)
    g.addColorStop(0, 'rgba(165,243,252,0.65)'); g.addColorStop(1, 'rgba(103,232,249,0)')
    ctx.fillStyle = g; ctx.fillRect(-18, -25, 36, 36)
    const shard = (x, y, w, h, lean) => {
      shape(ctx, [[x + lean, y - h], [x + w + lean * 0.4, y - h * 0.55], [x + w * 0.7, y], [x - w * 0.7, y], [x - w + lean * 0.4, y - h * 0.55]], '#22b8d6')
      shape(ctx, [[x + lean, y - h], [x - w + lean * 0.4, y - h * 0.55], [x - w * 0.7, y], [x, y]], '#c9f7ff')
      shape(ctx, [[x + lean, y - h], [x, y], [x + w * 0.2, y - h * 0.5]], '#7fe6f7')
    }
    shard(-7, 4, 3.4, 12, -4); shard(7, 4, 3.4, 13, 4); shard(0, 6, 5.4, 24, 0)
  },
  lightning(ctx, tier) {
    ctx.fillStyle = across(ctx, -4, 0, 4, 0, '#c7b7f5', '#4c3a86')
    shape(ctx, [[-4.5, 5], [-2.4, -12], [2.4, -12], [4.5, 5]], ctx.fillStyle)
    ctx.lineWidth = 2
    for (let i = 0; i <= tier + 1; i++) {
      ctx.strokeStyle = i % 2 ? '#fbbf24' : '#f0c674'
      ctx.beginPath(); ctx.ellipse(0, 1.5 - i * 4.2, 7.4 - i * 1.1, 2.7, 0, 0, TAU); ctx.stroke()
    }
    const r = 5.6 + tier * 0.9, g = ctx.createRadialGradient(0, -16, 1, 0, -16, r * 2.4)
    g.addColorStop(0, 'rgba(216,180,254,0.85)'); g.addColorStop(1, 'rgba(139,92,246,0)')
    ctx.fillStyle = g; ctx.fillRect(-18, -34, 36, 36)
    ball(ctx, 0, -16, r, '#ffffff', '#7c3aed')
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.lineJoin = 'round'
    ctx.beginPath(); ctx.moveTo(-2, -19); ctx.lineTo(1, -16.5); ctx.lineTo(-1, -15.5); ctx.lineTo(2, -13); ctx.stroke()
  },
}

// A whole tower as the rail shows it.
export const towerPicture = (type, hue) => (ctx) => {
  ctx.translate(0, 4)
  drawBase(ctx, 0, hue)
  if (HEADS[type]) { ctx.translate(0, -3); ctx.rotate(-0.5); HEADS[type](ctx, 0) } else TOPS[type](ctx, 0)
}

// ── Enemies ────────────────────────────────────────────────────
// Looking to the right; `r` is the radius the game counts with.
const eyes = (ctx, x, y, gap, r, angry) => {
  for (const dx of [0, gap]) {
    oval(ctx, x + dx, y, r, r * 1.15, '#fffdf5')
    oval(ctx, x + dx + r * 0.35, y + r * 0.15, r * 0.52, r * 0.62, '#17131c')
  }
  if (!angry) return
  ctx.strokeStyle = '#1c0b0e'; ctx.lineWidth = r * 0.55; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x - r, y - r * 1.7); ctx.lineTo(x + r * 0.7, y - r); ctx.moveTo(x + gap + r * 1.1, y - r * 1.7); ctx.lineTo(x + gap - r * 0.5, y - r); ctx.stroke()
}
const feet = (ctx, r, col) => { oval(ctx, -r * 0.45, r * 0.95, r * 0.36, r * 0.24, col); oval(ctx, r * 0.45, r * 0.95, r * 0.36, r * 0.24, col) }

export const ENEMIES = {
  grunt(ctx, r) {
    feet(ctx, r, '#5f1118')
    shape(ctx, [[-r * 0.75, -r * 0.5], [-r * 0.65, -r * 1.35], [-r * 0.15, -r * 0.8]], '#fde9c8')
    shape(ctx, [[r * 0.75, -r * 0.5], [r * 0.75, -r * 1.35], [r * 0.2, -r * 0.8]], '#fde9c8')
    ball(ctx, 0, 0, r, '#ff9d8a', '#b0202a')
    eyes(ctx, r * 0.05, -r * 0.15, r * 0.6, r * 0.25, true)
    ctx.strokeStyle = '#4c0a12'; ctx.lineWidth = r * 0.14
    ctx.beginPath(); ctx.arc(r * 0.35, r * 0.4, r * 0.28, 0.15, Math.PI - 0.15); ctx.stroke()
  },
  runner(ctx, r) {
    feet(ctx, r, '#6b3d05')
    shape(ctx, [[-r * 0.2, -r * 0.7], [-r * 1.7, -r * 1.05], [-r * 0.8, -r * 0.1]], '#d98b10')
    ball(ctx, 0, 0, r, '#fff0a8', '#cf7c08')
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-r * 0.9, -r * 0.72, r * 1.85, r * 0.26)
    shape(ctx, [[-r * 0.85, -r * 0.7], [-r * 1.8, -r * 0.35], [-r * 0.85, -r * 0.45]], '#ef4444')
    eyes(ctx, r * 0.1, -r * 0.08, r * 0.62, r * 0.26)
  },
  tank(ctx, r) {
    feet(ctx, r, '#1f2530')
    ball(ctx, 0, 0, r, '#e2e8f0', '#4b5768')
    ctx.fillStyle = across(ctx, 0, -r, 0, 0, '#aeb9c9', '#5b6779')
    ctx.beginPath(); ctx.arc(0, -r * 0.05, r * 1.02, Math.PI, 0); ctx.closePath(); ctx.fill()
    ctx.fillStyle = '#141923'; ctx.beginPath(); ctx.roundRect(-r * 0.35, -r * 0.42, r * 1.25, r * 0.42, r * 0.15); ctx.fill()
    oval(ctx, r * 0.1, -r * 0.2, r * 0.13, r * 0.13, '#ff5a4d'); oval(ctx, r * 0.55, -r * 0.2, r * 0.13, r * 0.13, '#ff5a4d')
    for (const [x, y] of [[-0.7, 0.35], [-0.2, 0.6], [0.35, 0.6], [0.8, 0.3]]) oval(ctx, r * x, r * y, r * 0.1, r * 0.1, '#e8edf4')
  },
  shielded(ctx, r) {
    feet(ctx, r, '#3b2170')
    ball(ctx, 0, 0, r * 0.92, '#e9ddff', '#6d3fd1')
    eyes(ctx, 0, -r * 0.1, r * 0.58, r * 0.25)
    const g = ctx.createRadialGradient(-r * 0.5, -r * 0.6, r * 0.1, 0, 0, r * 1.4)
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(196,181,253,0.10)'); g.addColorStop(1, 'rgba(167,139,250,0.55)')
    ctx.fillStyle = g
    ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, TAU); ctx.fill()
    ctx.strokeStyle = 'rgba(237,233,254,0.9)'; ctx.lineWidth = 1; ctx.stroke()
  },
  boss(ctx, r) {
    feet(ctx, r, '#2b0508')
    shape(ctx, [[-r * 0.85, -r * 0.4], [-r * 1.25, -r * 1.15], [-r * 0.35, -r * 0.8]], '#f2dcb3')
    shape(ctx, [[r * 0.85, -r * 0.4], [r * 1.25, -r * 1.15], [r * 0.35, -r * 0.8]], '#f2dcb3')
    ball(ctx, 0, 0, r, '#ff6b5e', '#5e0a12')
    shape(ctx, [[-r * 0.55, -r * 0.72], [-r * 0.62, -r * 1.35], [-r * 0.25, -r * 1], [0, -r * 1.5], [r * 0.25, -r * 1], [r * 0.62, -r * 1.35], [r * 0.55, -r * 0.72]], across(ctx, 0, -r * 1.5, 0, -r * 0.7, '#fff0ad', '#e09a0c'))
    eyes(ctx, -r * 0.05, -r * 0.18, r * 0.62, r * 0.24, true)
    ctx.fillStyle = '#2b0508'; ctx.beginPath(); ctx.roundRect(-r * 0.15, r * 0.25, r * 0.95, r * 0.32, r * 0.12); ctx.fill()
    for (let i = 0; i < 3; i++) shape(ctx, [[r * (-0.05 + i * 0.28), r * 0.26], [r * (0.15 + i * 0.28), r * 0.26], [r * (0.05 + i * 0.28), r * 0.45]], '#fffdf5')
  },
}
