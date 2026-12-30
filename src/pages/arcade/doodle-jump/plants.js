// What one lands on, meets and picks up. Every kind has a shape of its own, so
// nothing has to be told apart by its colour alone:
//   static     a green leaf
//   moving     a blue petal that two wings carry from side to side
//   breakable  a dry leaf, torn, that falls apart
//   spring     a mushroom
//   cloud      dandelion down, gone after one landing
import { glow } from '../../../components/arcade/canvasArt'
import { LEAF_H, LEAF_W } from './rules.js'

const PAD = 14, INK = '#17402f'
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const ART = {
  static(g) {
    const c = g.createLinearGradient(0, 0, 0, LEAF_H + 6)
    c.addColorStop(0, '#8ce070'); c.addColorStop(0.45, '#46b257'); c.addColorStop(1, '#1f7a46')
    g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 1.8
    g.beginPath(); g.moveTo(-3, 5); g.bezierCurveTo(8, -1.5, 50, -2.5, 72, 3); g.bezierCurveTo(60, 17, 16, 23, -3, 5); g.closePath(); g.fill(); g.stroke()
    g.strokeStyle = 'rgba(214,255,176,0.85)'; g.lineWidth = 2
    g.beginPath(); g.moveTo(4, 3.4); g.bezierCurveTo(18, 0, 48, -0.4, 65, 3); g.stroke()
    g.strokeStyle = 'rgba(15,74,46,0.5)'; g.lineWidth = 1.3
    g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(34, 10, 68, 4); for (const x of [16, 30, 44]) { g.moveTo(x, 8); g.lineTo(x + 7, 14.5) } g.stroke()
  },
  moving(g) {
    const c = g.createLinearGradient(0, 0, 0, LEAF_H + 4)
    c.addColorStop(0, '#a9d2ff'); c.addColorStop(0.5, '#5a8df0'); c.addColorStop(1, '#3550b8')
    g.fillStyle = c; g.strokeStyle = '#1d2a72'; g.lineWidth = 1.8
    g.beginPath(); g.moveTo(0, 6)
    g.bezierCurveTo(4, -1.5, 14, 0, 20, 1.5); g.bezierCurveTo(28, -1.5, 40, -1.5, 48, 1.5); g.bezierCurveTo(54, 0, 64, -1.5, 68, 6)
    g.bezierCurveTo(66, 14, 52, 17, 34, 17); g.bezierCurveTo(16, 17, 2, 14, 0, 6); g.closePath(); g.fill(); g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1.8
    g.beginPath(); g.moveTo(6, 3.6); g.quadraticCurveTo(34, 0.6, 62, 3.6); g.stroke()
    g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round' // it goes left and right
    g.beginPath(); g.moveTo(17, 6.4); g.lineTo(13, 9.6); g.lineTo(17, 12.8); g.moveTo(51, 6.4); g.lineTo(55, 9.6); g.lineTo(51, 12.8); g.stroke()
  },
  spring(g) {
    g.fillStyle = '#f6e6cf'; g.strokeStyle = '#6b2430'; g.lineWidth = 1.8
    g.beginPath(); g.moveTo(26, 9); g.quadraticCurveTo(28, 20, 23, 26); g.lineTo(45, 26); g.quadraticCurveTo(40, 20, 42, 9); g.fill(); g.stroke()
    const c = g.createLinearGradient(0, -4, 0, 14)
    c.addColorStop(0, '#ff8a6a'); c.addColorStop(0.5, '#ea4147'); c.addColorStop(1, '#b11f3e')
    g.fillStyle = c
    g.beginPath(); g.moveTo(0, 11); g.bezierCurveTo(2, -6, 24, -5, 34, -5); g.bezierCurveTo(44, -5, 66, -6, 68, 11); g.quadraticCurveTo(34, 17, 0, 11); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = '#fff4e4'
    for (const [x, y, r] of [[15, 3.5, 4], [32, -0.4, 4.8], [51, 2.6, 4.2], [62, 8.4, 2.4], [25, 9, 2.4], [42, 9.4, 2.8]]) { g.beginPath(); g.ellipse(x, y, r, r * 0.68, 0, 0, 7); g.fill() }
  },
  breakable(g) {
    const c = g.createLinearGradient(0, 0, 0, LEAF_H + 6)
    c.addColorStop(0, '#d8a45c'); c.addColorStop(1, '#8a5428')
    g.fillStyle = c; g.strokeStyle = '#4f2d18'; g.lineWidth = 1.8
    g.beginPath(); g.moveTo(-2, 1); g.lineTo(9, 3); g.lineTo(14, 0); g.lineTo(27, 3.4); g.lineTo(33, 0.6); g.lineTo(37, 4); g.lineTo(50, 0); g.lineTo(57, 3.4); g.lineTo(70, -1)
    g.quadraticCurveTo(66, 11, 55, 12); g.lineTo(50, 16); g.lineTo(42, 12.4); g.lineTo(34, 17); g.lineTo(28, 12.6); g.lineTo(18, 15); g.quadraticCurveTo(4, 12, -2, 1); g.closePath(); g.fill(); g.stroke()
    g.beginPath(); g.moveTo(33, 1); g.lineTo(30, 6); g.lineTo(36, 9); g.lineTo(33, 16); g.moveTo(15, 1); g.lineTo(18, 8); g.moveTo(52, 1); g.lineTo(49, 8); g.stroke()
    g.fillStyle = '#4f2d18'; for (const [x, y] of [[23, 8], [58, 7]]) { g.beginPath(); g.ellipse(x, y, 3, 1.9, 0.4, 0, 7); g.fill() }
  },
  cloud(g) {
    for (const [r, a, color] of [[1.18, 0.5, '#ffffff'], [1, 0.95, '#f4fbff']]) {
      g.fillStyle = color; g.globalAlpha = a
      for (const [x, y, q] of [[9, 8, 8], [21, 6, 10], [34, 5, 11], [47, 6, 10], [59, 8, 8]]) { g.beginPath(); g.arc(x, y, q * r, 0, 7); g.fill() }
    }
    g.globalAlpha = 1
    g.strokeStyle = 'rgba(92,132,160,0.75)'; g.lineWidth = 1.2; g.lineCap = 'round' // the little parachutes
    g.beginPath()
    for (const [x, y, a] of [[8, 9, -0.7], [18, 4, -0.4], [29, 2, -0.15], [40, 2, 0.15], [50, 4, 0.4], [60, 9, 0.7], [24, 11, -0.3], [45, 11, 0.3]]) { const tx = x + Math.sin(a) * 9, ty = y - Math.cos(a) * 9; g.moveTo(x, y); g.lineTo(tx, ty); for (const b of [-0.6, 0, 0.6]) { g.moveTo(tx, ty); g.lineTo(tx + Math.sin(a + b) * 4.4, ty - Math.cos(a + b) * 4.4) } }
    g.stroke()
    g.fillStyle = '#8a6a4a'; for (const [x, y] of [[8, 9], [18, 4], [29, 2], [40, 2], [50, 4], [60, 9], [24, 11], [45, 11]]) { g.beginPath(); g.ellipse(x, y + 1, 1.3, 2.2, 0, 0, 7); g.fill() }
  },
}

const wing = (ctx, x, y, dir, now, size) => {
  const beat = calm.matches ? 0.75 : Math.abs(Math.sin(now * 0.9))
  ctx.save(); ctx.translate(x, y); ctx.rotate(dir * (0.25 + beat * 0.75)); ctx.fillStyle = 'rgba(240,250,255,0.82)'; ctx.strokeStyle = 'rgba(60,90,160,0.7)'; ctx.lineWidth = 1.1
  ctx.beginPath(); ctx.ellipse(0, -size * 0.62, size * 0.3, size * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore()
}

// A leaf gives way under a landing (`dip`) and swings back; `tilt` with it.
export function drawLeaf(ctx, stamp, p, now) {
  const { x, y, type } = p, look = p.look, mid = x + LEAF_W / 2
  if (type === 'moving') { wing(ctx, x + 6, y + 5, -1, now + x, 21); wing(ctx, x + LEAF_W - 6, y + 5, 1, now + x, 21) }
  ctx.save()
  ctx.translate(mid, y + (look?.dip ?? 0))
  if (look?.tilt) ctx.rotate(look.tilt)
  if (type === 'spring' && look) ctx.scale(1 + look.dip * 0.012, 1 - look.dip * 0.035)
  else if (type === 'static' && Math.floor(p.x) % 2) ctx.scale(-1, 1)
  stamp(ctx, type, -LEAF_W / 2 - PAD, -PAD, LEAF_W + PAD * 2, 46, (g) => { g.translate(PAD, PAD); ART[type](g) })
  ctx.restore()
}
// The two halves of a dry leaf, or the seeds of the down, fly off.
export function drawHalf(ctx, stamp, side, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a)
  ctx.beginPath(); ctx.rect(side < 0 ? -LEAF_W / 2 - PAD : 0, -PAD, LEAF_W / 2 + PAD, 46); ctx.clip()
  stamp(ctx, 'breakable', -LEAF_W / 2 - PAD, -PAD, LEAF_W + PAD * 2, 46, (g) => { g.translate(PAD, PAD); ART.breakable(g) })
  ctx.restore()
}
export function drawSeed(ctx, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a)
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(0, -2); for (const b of [-0.9, -0.45, 0, 0.45, 0.9]) { ctx.moveTo(0, -2); ctx.lineTo(Math.sin(b) * 7, -2 - Math.cos(b) * 7) } ctx.stroke()
  ctx.fillStyle = '#8a6a4a'; ctx.beginPath(); ctx.ellipse(0, 8, 1.3, 2.4, 0, 0, 7); ctx.fill()
  ctx.restore()
}

/* ── The beetle in the way ─────────────────────────── */
export function drawBug(ctx, m, now, dead) {
  ctx.save(); ctx.translate(m.x, m.y); if (dead) ctx.rotate(dead)
  const beat = dead || calm.matches ? 0.5 : Math.abs(Math.sin(now * 0.8 + m.phase))
  for (const dir of [-1, 1]) { ctx.save(); ctx.translate(dir * 7, -7); ctx.rotate(dir * (0.55 + beat * 0.75)); ctx.fillStyle = 'rgba(232,244,255,0.72)'; ctx.strokeStyle = 'rgba(40,20,60,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(0, -13, 6, 14, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore() }
  ctx.strokeStyle = '#26123a'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'
  ctx.beginPath(); for (const x of [-9, 0, 9]) { ctx.moveTo(x, 11); ctx.lineTo(x + Math.sin(now * 0.3 + x) * 2, 18) } ctx.stroke()
  // tongs
  for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(dir * 5, -13); ctx.bezierCurveTo(dir * 15, -17, dir * 13, -27, dir * 4, -25); ctx.stroke() }
  const c = ctx.createRadialGradient(-5, -8, 2, 0, 0, 19)
  c.addColorStop(0, '#c98af0'); c.addColorStop(0.45, '#7d3fb8'); c.addColorStop(1, '#431c74')
  ctx.fillStyle = c; ctx.strokeStyle = '#26123a'; ctx.lineWidth = 2
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 15.5, 0, 0, 7); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(0, 15); ctx.moveTo(-15.6, 4); ctx.quadraticCurveTo(0, 9, 15.6, 4); ctx.lineWidth = 1.5; ctx.stroke()
  ctx.fillStyle = '#ffd34d'; for (const x of [-8, 8]) { ctx.beginPath(); ctx.ellipse(x, 10.4, 2.3, 1.8, 0, 0, 7); ctx.fill() }
  const look = m.dir * 1.4
  for (const x of [-6, 6]) {
    if (dead) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 3, -6); ctx.lineTo(x + 3, 0); ctx.moveTo(x + 3, -6); ctx.lineTo(x - 3, 0); ctx.stroke(); continue }
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, -3, 4.6, 0, 7); ctx.fill()
    ctx.fillStyle = '#26123a'; ctx.beginPath(); ctx.arc(x + look, -2.2, 2.2, 0, 7); ctx.fill()
  }
  if (!dead) { ctx.strokeStyle = '#26123a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-11, -9.6); ctx.lineTo(-3, -6.4); ctx.moveTo(11, -9.6); ctx.lineTo(3, -6.4); ctx.stroke() }
  ctx.restore()
}

/* ── Gifts ─────────────────────────────────────────── */
export const GIFTS = {
  rocket:    { name: 'Firework', color: '#ff8a3c' },
  propeller: { name: 'Maple seed', color: '#ffd34d' },
  jetpack:   { name: 'Fizzy bottle', color: '#5fe0ff' },
}
// Around 0,0; about 30 high. `now` turns the maple seed.
export function drawGift(ctx, type, now = 0) {
  ctx.lineJoin = ctx.lineCap = 'round'
  if (type === 'rocket') {
    ctx.strokeStyle = '#8a5a34'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(5.4, -2); ctx.lineTo(5.4, 19); ctx.stroke()
    ctx.fillStyle = '#fff1de'; ctx.strokeStyle = '#6b1a2a'; ctx.lineWidth = 1.7
    ctx.beginPath(); ctx.roundRect(-6, -7, 12, 18, 1.5); ctx.fill()
    ctx.save(); ctx.clip(); ctx.strokeStyle = '#e8433f'; ctx.lineWidth = 3.6; ctx.beginPath(); for (let y = -10; y < 20; y += 8) { ctx.moveTo(-8, y + 6); ctx.lineTo(8, y - 2) } ctx.stroke(); ctx.restore()
    ctx.strokeStyle = '#6b1a2a'; ctx.beginPath(); ctx.roundRect(-6, -7, 12, 18, 1.5); ctx.stroke()
    ctx.fillStyle = '#ff8a3c'; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(0, -19); ctx.lineTo(9, -6); ctx.closePath(); ctx.fill(); ctx.stroke()
  } else if (type === 'propeller') {
    const turn = calm.matches ? 1 : Math.cos(now * 0.55)
    ctx.save(); ctx.scale(Math.max(0.12, Math.abs(turn)) * Math.sign(turn || 1), 1)
    for (const dir of [-1, 1]) {
      const c = ctx.createLinearGradient(0, 0, dir * 22, 0); c.addColorStop(0, '#d98a2b'); c.addColorStop(1, '#ffe08a')
      ctx.fillStyle = c; ctx.strokeStyle = '#7a4a14'; ctx.lineWidth = 1.5
      ctx.beginPath(); ctx.moveTo(0, 1); ctx.quadraticCurveTo(dir * 9, -13, dir * 21, -9); ctx.quadraticCurveTo(dir * 24, -2, dir * 14, 1); ctx.quadraticCurveTo(dir * 7, 3, 0, 5); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(dir * 4, 0); ctx.quadraticCurveTo(dir * 11, -7, dir * 18, -6); ctx.lineWidth = 0.9; ctx.stroke()
    }
    ctx.restore()
    ctx.fillStyle = '#8fc25a'; ctx.strokeStyle = '#4a6a24'; ctx.lineWidth = 1.5
    for (const x of [-3.4, 3.4]) { ctx.beginPath(); ctx.ellipse(x, 5, 3.8, 5, 0, 0, 7); ctx.fill(); ctx.stroke() }
  } else {
    ctx.fillStyle = 'rgba(120,226,240,0.92)'; ctx.strokeStyle = '#0f5a72'; ctx.lineWidth = 1.7
    ctx.beginPath(); ctx.moveTo(-3, -17); ctx.lineTo(3, -17); ctx.lineTo(3.4, -10); ctx.quadraticCurveTo(8.4, -7, 8.4, -1); ctx.lineTo(8.4, 13); ctx.quadraticCurveTo(8.4, 16, 5, 16); ctx.lineTo(-5, 16); ctx.quadraticCurveTo(-8.4, 16, -8.4, 13); ctx.lineTo(-8.4, -1); ctx.quadraticCurveTo(-8.4, -7, -3.4, -10); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#e8433f'; ctx.fillRect(-4, -20, 8, 4.4); ctx.strokeRect(-4, -20, 8, 4.4)
    ctx.fillStyle = '#fff6df'; ctx.fillRect(-7.6, 1, 15.2, 8); ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(0, 5, 2.7, 0, 7); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y, r] of [[-4, -4, 1.4], [3, -6, 1.1], [1, -2, 1.5], [4.6, 12.6, 1.2], [-4, 12, 1.4]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill() }
  }
}
export function drawFound(ctx, g, now) {
  const bob = calm.matches ? 0 : Math.sin(now / 18 + g.x) * 2.4, { color } = GIFTS[g.type]
  glow(ctx, g.x, g.y + bob, 38, color, 0.75)
  ctx.save(); ctx.translate(g.x, g.y + bob)
  ctx.fillStyle = 'rgba(255,255,255,0.34)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.8
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, 7); ctx.fill(); ctx.stroke()
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 17.6, 3.5, 4.5); ctx.stroke()
  ctx.scale(0.86, 0.86); drawGift(ctx, g.type, now)
  ctx.restore()
}
