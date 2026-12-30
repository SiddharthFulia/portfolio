// The place of 2048: a joiner's bench in the morning, seen from above. In the
// middle lies the tray, lined with green cloth, beside it the board of samples.
//
//   layout(wide, high)            what the stage must show; on an upright phone the
//                                 samples lie over the tray and Undo under it
//   paintBench(g, view, plan)     bench, light and tools, painted once per size
//   paintTray(g, n)               the tray with n x n places
//   paintSamples(g, plan, …)      the board of samples with the woods made so far
import { seeded } from '../../../components/arcade/canvasArt'
import { WOODS, drawTile, grain } from './woods.js'

export const T = 400, RIM = 22 // the cloth, and the frame around it
export const sizes = (n) => { const cell = T / (n + (n + 1) * 0.11); return { cell, gap: cell * 0.11 } }
export const placeOf = (at, n) => { const { cell, gap } = sizes(n); return [gap + (at % n) * (cell + gap), gap + Math.floor(at / n) * (cell + gap)] }

export function layout(wide, high) {
  const upright = wide / high < 1.12
  const [x, y, w] = upright ? [-RIM - 6, -RIM - 60, T + RIM * 2 + 12] : [-RIM - 10, -RIM - 9, T + RIM * 2 + 192], full = T + RIM * 2
  // Undo is at least 44 px high for a finger, however small the bench is.
  let h = upright ? full + 128 : full + 20, tall = 0
  for (let i = 0; i < 3; i++) { tall = Math.max(upright ? 50 : 42, 45 * Math.max(w / wide, h / high)); if (upright) h = full + 60 + 10 + tall + 7 }
  return {
    upright, box: [x, y, w, h],
    samples: upright ? { x: -RIM, y: -RIM - 50, w: full, h: 40 } : { x: T + RIM + 16, y: -RIM, w: 156, h: full - tall - 12 },
    undo: upright ? { x: T / 2 - 90, y: T + RIM + 10, w: 180, h: tall } : { x: T + RIM + 16, y: T + RIM - tall, w: 156, h: tall },
  }
}

const BEECH = { tone: ['#d8b588', '#c69e6d', '#8d6338'], lines: 11, sway: 2.4, pores: 26 }
const FRAME = { tone: ['#7a5136', '#5c3a25', '#2e1a0e'], lines: 10, sway: 1.6, pores: 20 }
const shade = (g, x, y, w, h, r, steps) => { for (const [d, a] of steps) { g.fillStyle = `rgba(46,24,8,${a})`; g.beginPath(); g.roundRect(x + d * 0.6, y + d, w, h, r + d * 0.4); g.fill() } }

// A shaving from the plane: a thin strip rolled up.
function shaving(g, x, y, size, turn, rounds = 2.1) {
  const at = (t, off) => { const a = t * Math.PI * 2 * rounds, r = size * (0.2 + 0.8 * t) + off; return [Math.cos(a) * r, Math.sin(a) * r * 0.62] }
  g.save(); g.translate(x, y); g.rotate(turn)
  g.fillStyle = 'rgba(60,32,10,0.24)'; g.beginPath(); g.ellipse(size * 0.16, size * 0.3, size * 1.02, size * 0.62, 0, 0, 7); g.fill()
  for (let i = 0, n = 46; i < n; i++) {
    const t = i / n, wide = size * 0.3 * Math.min(1, (1 - t) * 6), [ax, ay] = at(t, 0), [bx, by] = at(t + 1.25 / n, 0), lit = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * rounds - 0.9)
    g.fillStyle = `hsl(36 ${58 + lit * 12}% ${58 + lit * 30}%)`
    g.beginPath(); g.moveTo(ax, ay - wide / 2); g.lineTo(bx, by - wide / 2); g.lineTo(bx, by + wide / 2); g.lineTo(ax, ay + wide / 2); g.fill()
  }
  g.restore()
}

function rule(g, x, y, long, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  shade(g, 0, 0, long, 25, 3, [[7, 0.1], [4, 0.18], [2, 0.24]])
  g.save(); g.beginPath(); g.roundRect(0, 0, long, 25, 2.5); g.clip()
  grain(g, long, 25, { tone: ['#f0cc6c', '#e0b34b', '#a9781f'], lines: 5, sway: 0.4 }, 61)
  g.restore()
  g.fillStyle = '#3a2408'
  for (let i = 1; i * 5 < long - 4; i++) g.fillRect(i * 5, 0, 0.8, i % 10 ? (i % 5 ? 5 : 8) : 12)
  g.font = '700 9px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  for (let i = 1; i * 50 < long - 12; i++) g.fillText(String(i), i * 50 + 6, 20)
  g.fillStyle = '#c99a3c'; for (const at of [6, long - 6]) { g.beginPath(); g.arc(at, 12.5, 3.2, 0, 7); g.fill() }
  g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(2, 0.4, long - 4, 1)
  g.restore()
}

function chisel(g, x, y, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  shade(g, 0, -9, 190, 18, 6, [[8, 0.1], [4.5, 0.16], [2, 0.2]])
  const steel = g.createLinearGradient(0, -8, 0, 8); ['#f4f7fa', '#aeb8c2', '#e3e9ee', '#7b8690'].forEach((c, i) => steel.addColorStop(i / 3, c))
  g.fillStyle = steel; g.beginPath(); g.moveTo(0, -8); g.lineTo(80, -8); g.lineTo(92, -4); g.lineTo(100, -4); g.lineTo(100, 4); g.lineTo(92, 4); g.lineTo(80, 8); g.lineTo(0, 8); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(0, -8); g.lineTo(12, -8); g.lineTo(12, 8); g.lineTo(0, 8); g.fill()
  g.fillStyle = '#c6923b'; g.beginPath(); g.roundRect(98, -7.5, 11, 15, 2); g.fill()
  g.save(); g.beginPath(); g.moveTo(108, -6.5); g.quadraticCurveTo(128, -13, 152, -10); g.quadraticCurveTo(178, -12, 188, -8); g.quadraticCurveTo(193, 0, 188, 8); g.quadraticCurveTo(178, 12, 152, 10); g.quadraticCurveTo(128, 13, 108, 6.5); g.clip()
  g.translate(108, -13); grain(g, 86, 26, { tone: ['#c9573a', '#a03a22', '#5c1a0d'], lines: 7, sway: 0.8 }, 17)
  g.fillStyle = 'rgba(255,240,220,0.36)'; g.fillRect(0, 6, 86, 3); g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(0, 18, 86, 9)
  g.restore(); g.restore()
}

function mallet(g, x, y, turn) {
  g.save(); g.translate(x, y); g.rotate(turn)
  shade(g, -11, 40, 22, 170, 9, [[9, 0.1], [5, 0.16], [2.5, 0.2]])
  g.save(); g.beginPath(); g.roundRect(-11, 30, 22, 180, 9); g.clip(); g.translate(11, 30); g.rotate(Math.PI / 2); grain(g, 180, 22, { tone: ['#ecd3a4', '#d8b57c', '#a37c42'], lines: 6, sway: 0.7 }, 29); g.restore()
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(-8, 60, 3, 142)
  shade(g, -52, -28, 104, 66, 9, [[11, 0.12], [6, 0.18], [3, 0.24]])
  g.save(); g.beginPath(); g.roundRect(-52, -28, 104, 66, 8); g.clip(); g.translate(-52, -28); grain(g, 104, 66, { tone: ['#dba877', '#c48a57', '#855227'], lines: 13, sway: 1.6, pores: 50 }, 83)
  g.fillStyle = 'rgba(255,248,230,0.4)'; g.fillRect(0, 0, 104, 2); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, 60, 104, 6); g.fillRect(0, 0, 7, 66); g.fillRect(97, 0, 7, 66)
  g.restore(); g.restore()
}

export function paintBench(g, view, plan) {
  const { left, top, right, bottom, w, h } = view, any = seeded(77), plank = 118
  for (let y = Math.floor((top - 40) / plank) * plank + 40, i = 0; y < bottom; y += plank, i++) {
    g.save(); g.beginPath(); g.rect(left, y, w, plank); g.clip(); g.translate(left, y)
    grain(g, w, plank, BEECH, 211 + i * 17)
    g.fillStyle = ['rgba(255,236,200,0.1)', 'rgba(90,50,16,0.1)', 'rgba(255,236,200,0.02)'][i % 3]; g.fillRect(0, 0, w, plank)
    g.fillStyle = 'rgba(58,32,12,0.62)'; g.fillRect(0, plank - 1.6, w, 1.6); g.fillStyle = 'rgba(255,244,220,0.35)'; g.fillRect(0, 0, w, 1)
    g.restore()
  }
  // Holes for the bench dogs, and old cuts.
  for (let x = T / 2 - 640; x < right; x += 160) { const y = bottom - 16; if (y > T + RIM + 76 || x < -RIM - 14 || x > plan.samples.x + plan.samples.w + 14) { g.fillStyle = '#3a2210'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,240,212,0.4)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y + 0.7, 9, 0.3, 2.8); g.stroke() } }
  g.strokeStyle = 'rgba(70,38,12,0.22)'
  for (let i = 0; i < 26; i++) { const x = left + any() * w, y = top + any() * h, a = any() * 0.7 - 0.35 + (any() < 0.3 ? 1.4 : 0), far = 12 + any() * 44; g.lineWidth = 0.5 + any() * 0.8; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); g.stroke() }

  // The window: two rows of panes, soft at the edge.
  for (const [ox, oy] of [[-300, -150], [-86, -150], [128, -150], [342, -150], [-300 + 118, 130], [-86 + 118, 130], [128 + 118, 130], [342 + 118, 130]]) for (let s = 0; s < 6; s++) {
    const e = s * 3.4; g.fillStyle = 'rgba(255,240,196,0.055)'
    g.beginPath(); g.moveTo(ox + e, oy + e); g.lineTo(ox + 192 - e, oy + e); g.lineTo(ox + 192 + 108 - e, oy + 258 - e); g.lineTo(ox + 108 + e, oy + 258 - e); g.fill()
  }
  const dusk = g.createRadialGradient(T * 0.36, T * 0.24, T * 0.5, T * 0.5, T * 0.5, Math.max(w, h) * 0.78)
  dusk.addColorStop(0, 'rgba(48,24,6,0)'); dusk.addColorStop(1, 'rgba(48,24,6,0.52)'); g.fillStyle = dusk; g.fillRect(left, top, w, h)

  if (plan.upright) {
    if (bottom > T + RIM + 74) { shaving(g, 26, T + RIM + 44, 19, 0.4); shaving(g, 372, T + RIM + 52, 15, -0.8); shaving(g, 404, T + RIM + 22, 10, 1.9, 1.6) }
    if (top < -150) { chisel(g, 118, top + (-RIM - 50 - top) * 0.52, -0.05); shaving(g, 52, -RIM - 72, 14, 0.9) }
    return
  }
  if (left < -76) { rule(g, -58, T + RIM - 6, T - 20, -Math.PI / 2 - 0.035); shaving(g, -54, -8, 17, 0.3) }
  if (left < -140) { chisel(g, -112, 300, -Math.PI / 2 + 0.07); shaving(g, -128, 366, 24, 1.1); shaving(g, -92, 404, 13, -0.4, 1.7) }
  const free = plan.samples.x + plan.samples.w
  if (right > free + 60) { mallet(g, free + 80, 118, 0.2); shaving(g, free + 40, 372, 21, 2.2); shaving(g, free + 84, 396, 13, 0.2, 1.7) }
}

export function paintTray(g, n) {
  const R = RIM, full = T + R * 2, { cell } = sizes(n)
  shade(g, -R, -R, full, full, 13, [[20, 0.07], [13, 0.1], [8, 0.13], [4, 0.18], [2, 0.2]])
  // Four boards, mitred, each with the grain along it.
  for (let i = 0; i < 4; i++) {
    g.save()
    g.beginPath(); g.roundRect(-R, -R, full, full, 11); g.clip()
    g.translate(T / 2, T / 2); g.rotate((i * Math.PI) / 2); g.translate(-T / 2, -T / 2)
    g.beginPath(); g.moveTo(-R, -R); g.lineTo(T + R, -R); g.lineTo(T, 0); g.lineTo(0, 0); g.closePath(); g.clip()
    g.save(); g.translate(-R, -R); grain(g, full, R + 1, FRAME, 401 + i); g.restore()
    g.fillStyle = ['rgba(255,236,206,0.17)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.2)', 'rgba(255,236,206,0.07)'][i]; g.fillRect(-R, -R, full, R)
    g.strokeStyle = 'rgba(20,8,2,0.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-R, -R); g.lineTo(0, 0); g.stroke()
    g.restore()
  }
  // A key of maple across every mitre.
  for (const [x, y, a] of [[0, 0, 1], [T, 0, -1], [T, T, 1], [0, T, -1]]) for (const d of [7.5, 14]) { const sx = x ? 1 : -1, sy = y ? 1 : -1; g.save(); g.translate(x + sx * d, y + sy * d); g.rotate(a * -Math.PI / 4); g.fillStyle = '#e8cd98'; g.fillRect(-4.6, -1.1, 9.2, 2.2); g.fillStyle = 'rgba(60,30,8,0.5)'; g.fillRect(-4.6, 1.1, 9.2, 0.7); g.restore() }
  g.strokeStyle = 'rgba(255,240,214,0.42)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-R + 0.7, -R + 0.7, full - 1.4, full - 1.4, 10.5); g.stroke()

  // The cloth, in the shadow of the frame, with a hollow for every tile.
  g.save()
  g.beginPath(); g.roundRect(0, 0, T, T, 7); g.clip()
  const cloth = g.createLinearGradient(0, 0, T, T); cloth.addColorStop(0, '#1c4a3a'); cloth.addColorStop(1, '#12342a'); g.fillStyle = cloth; g.fillRect(0, 0, T, T)
  const any = seeded(9)
  for (let i = 0; i < 2600; i++) { g.fillStyle = any() < 0.5 ? 'rgba(200,255,226,0.05)' : 'rgba(0,14,8,0.12)'; g.fillRect(any() * T, any() * T, 0.7 + any() * 1.8, 0.8) }
  for (let at = 0; at < n * n; at++) {
    const [x, y] = placeOf(at, n), r = cell * 0.11
    g.fillStyle = 'rgba(2,20,13,0.44)'; g.beginPath(); g.roundRect(x, y, cell, cell, r); g.fill()
    g.save(); g.clip(); g.strokeStyle = 'rgba(0,10,6,0.35)'; for (const lw of [cell * 0.13, cell * 0.06]) { g.lineWidth = lw; g.beginPath(); g.moveTo(x, y + cell); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.lineTo(x + cell, y); g.stroke() } g.restore()
    g.strokeStyle = 'rgba(178,240,208,0.13)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + r, y + cell + 0.5); g.lineTo(x + cell - r, y + cell + 0.5); g.arcTo(x + cell + 0.5, y + cell + 0.5, x + cell + 0.5, y + cell - r, r); g.lineTo(x + cell + 0.5, y + r); g.stroke()
  }
  for (const [d, a] of [[14, 0.13], [8, 0.18], [4, 0.26]]) { g.fillStyle = `rgba(0,10,6,${a})`; g.fillRect(0, 0, T, d); g.fillRect(0, 0, d * 0.75, T) }
  g.restore()
  g.strokeStyle = 'rgba(12,4,0,0.7)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(0, 0, T, T, 7); g.stroke()
}

// Where the sample of the i-th wood lies: the corner of its slot and its size.
export function sampleAt({ samples: b, upright }, i, many) {
  if (upright) { const step = (b.w - 12) / many, size = Math.min(step - 4, b.h - 9); return [b.x + 6 + i * step + (step - size) / 2, b.y + (b.h - size) / 2, size] }
  const step = (b.h - 16) / many, size = Math.min(step - 4.5, 34)
  return [b.x + 11, b.y + 8 + i * step + (step - size) / 2, size]
}
export const samplesFor = (target, best) => Math.max(Math.ceil(Math.log2(target)), Math.log2(best))

export function paintSamples(g, stamp, view, plan, { target, best }) {
  const { samples: b, upright } = plan, many = samplesFor(target, best), goal = Math.ceil(Math.log2(target)), type = Math.max(11.5, 12 * view.dot)
  shade(g, b.x, b.y, b.w, b.h, 9, [[14, 0.08], [8, 0.12], [4, 0.18], [2, 0.2]])
  g.save(); g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 8); g.clip(); g.translate(b.x, b.y); grain(g, b.w, b.h, FRAME, 907); g.restore()
  g.strokeStyle = 'rgba(255,240,214,0.36)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(b.x + 0.7, b.y + 0.7, b.w - 1.4, b.h - 1.4, 7.4); g.stroke()
  for (let i = 0; i < many; i++) {
    const value = 2 ** (i + 1), [x, y, size] = sampleAt(plan, i, many), made = value <= best, last = value === best
    if (made) drawTile(g, stamp, value, x, y, size, 0, false)
    else { g.fillStyle = 'rgba(14,5,0,0.55)'; g.beginPath(); g.roundRect(x, y, size, size, size * 0.11); g.fill(); g.strokeStyle = 'rgba(255,232,200,0.16)'; g.lineWidth = 1; g.stroke() }
    if (i + 1 === goal) { g.strokeStyle = '#f0c25e'; g.lineWidth = 1.8; g.beginPath(); g.roundRect(x - 2.4, y - 2.4, size + 4.8, size + 4.8, size * 0.15); g.stroke() }
    if (upright) continue
    g.font = `${last || i + 1 === goal ? 700 : 500} ${type}px Poppins, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'
    g.fillStyle = made ? '#ffefd2' : i + 1 === goal ? '#f7d382' : '#d3b28d'
    g.fillText((made && WOODS[value]?.name) || String(value), x + size + 10, y + size / 2 + 0.6, b.x + b.w - x - size - 16)
  }
}
