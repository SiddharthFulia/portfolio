// The place of Wordle: a station hall in the evening. Everything stands still
// and is painted once per size of the stage, in two sheets with room for a train
// between them.
//
//   paintOutside(g, plan)   the evening sky, the town, the track
//   paintInside(g, plan)    the wall with its arch, lamps, clock and floor, the
//                           case of the board and the ticket machine
//   paintTrain(g, w, h)     a train of the old kind, its engine on the left
import { glow, seeded } from '../../../components/arcade/canvasArt'

const mix = (g, x0, y0, x1, y1, ...stops) => { const t = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([at, c]) => t.addColorStop(at, c)); return t }
const box = (g, x, y, w, h, r = 0) => { g.beginPath(); if (r) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h) }
const BRASS = [[0, '#6e4c1d'], [0.22, '#f3d48b'], [0.45, '#b98a3b'], [0.7, '#8a6226'], [1, '#d9b364']]

export const trackOf = ({ arch, h, wide }) => ({ rail: arch.ground - h * (wide ? 0.045 : 0.02), high: h * (wide ? 0.17 : 0.15) })

export function paintOutside(g, plan) {
  const { w, h, arch } = plan, { rail, high } = trackOf(plan), next = seeded(41), ground = arch.ground, u = high / 130
  g.fillStyle = mix(g, 0, 0, 0, rail, [0, '#12253f'], [0.3, '#2c5270'], [0.55, '#7d97a0'], [0.74, '#e9b98a'], [0.9, '#f6cf98'], [1, '#f2b77a'])
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 34; i++) { g.globalAlpha = 0.25 + next() * 0.6; g.fillStyle = '#fff6df'; g.beginPath(); g.arc(next() * w, next() * rail * 0.34, 0.5 + next() * 0.7, 0, 7); g.fill() }
  g.globalAlpha = 1
  glow(g, arch.x + arch.half * 0.42, rail - high * 0.5, arch.half * 1.1, '#ffd89a', 0.75)
  // Long clouds, lit from below.
  for (let i = 0; i < 13; i++) {
    const y = rail * (0.16 + next() * 0.56), x = arch.x + (next() - 0.5) * arch.half * 2.2, l = arch.half * (0.25 + next() * 0.5), t = l * (0.035 + next() * 0.035)
    for (let j = 0; j < 7; j++) { const px = x + (next() - 0.5) * l * 1.3, s = 0.5 + next() * 0.6; g.fillStyle = `rgba(52,72,98,${0.2})`; g.beginPath(); g.ellipse(px, y, l * 0.42 * s, t * s, 0, 0, 7); g.fill(); g.fillStyle = `rgba(255,196,142,${0.16 + (y / rail) * 0.24})`; g.beginPath(); g.ellipse(px, y + t * 0.55, l * 0.4 * s, t * 0.42 * s, 0, 0, 7); g.fill() }
  }
  // The town: far roofs in the haze, nearer ones with lit windows.
  for (const [tone, tall, lit] of [['#9aa3a4', 0.62, 0], ['#5b7180', 0.5, 0.1], ['#2b4051', 0.4, 0.34]]) {
    let x = arch.x - arch.half - 20
    while (x < arch.x + arch.half + 40) {
      const bw = (26 + next() * 40) * u, bh = high * tall * (0.5 + next() * 0.75), y = rail - bh, roof = bw * (0.22 + next() * 0.3)
      g.fillStyle = tone; g.beginPath(); g.moveTo(x, rail); g.lineTo(x, y); g.lineTo(x + bw / 2, y - roof); g.lineTo(x + bw, y); g.lineTo(x + bw, rail); g.fill()
      if (next() > 0.5) g.fillRect(x + bw * 0.68, y - roof * 0.95, bw * 0.13, roof)
      if (lit) for (let wy = y + 5 * u; wy < rail - 8 * u; wy += 9.5 * u) for (let wx = x + 5 * u; wx < x + bw - 6 * u; wx += 8.5 * u) if (next() < lit) { g.fillStyle = next() > 0.4 ? '#ffd27c' : '#ffb765'; g.fillRect(wx, wy, 3.4 * u, 4.6 * u); g.fillStyle = tone }
      x += bw * (0.86 + next() * 0.2)
    }
    if (tall === 0.5) { const cx = arch.x - arch.half * 0.42, th = high * 1.25; g.fillStyle = tone; g.fillRect(cx - 11 * u, rail - th * 0.62, 22 * u, th * 0.62); g.beginPath(); g.moveTo(cx - 14 * u, rail - th * 0.62); g.lineTo(cx, rail - th * 1.12); g.lineTo(cx + 14 * u, rail - th * 0.62); g.fill(); g.fillRect(cx - 0.8 * u, rail - th * 1.2, 1.6 * u, 12 * u); g.fillStyle = '#ffe2a2'; g.beginPath(); g.arc(cx, rail - th * 0.52, 5.5 * u, 0, 7); g.fill() }
  }
  g.fillStyle = mix(g, 0, rail - high * 0.3, 0, rail, [0, 'rgba(246,190,130,0)'], [1, 'rgba(246,190,130,0.42)']); g.fillRect(0, rail - high * 0.3, w, high * 0.3)
  // A signal mast on the far side.
  const sx = arch.x + arch.half * 0.72
  g.fillStyle = '#1a2833'; g.fillRect(sx - 1.6 * u, rail - high * 1.32, 3.2 * u, high * 1.32)
  for (let y = rail - high * 1.2; y < rail - 6 * u; y += 9 * u) g.fillRect(sx + 2 * u, y, 6 * u, 1.3 * u)
  box(g, sx - 8 * u, rail - high * 1.42, 16 * u, 34 * u, 6 * u); g.fill()
  // Ballast and rails, with the evening on the steel.
  g.fillStyle = mix(g, 0, rail - 4 * u, 0, ground + 4, [0, '#5b4b41'], [1, '#2c2521']); g.fillRect(0, rail - 4 * u, w, ground - rail + 40)
  for (let i = 0; i < w * 0.9; i++) { g.fillStyle = next() > 0.5 ? 'rgba(255,214,170,0.2)' : 'rgba(0,0,0,0.32)'; g.fillRect(next() * w, rail - 3 * u + next() * (ground - rail + 8), 1.5 + next() * 1.6, 1.2) }
  for (const [y, t] of [[rail, 2.4], [rail + 9 * u, 3.2]]) { g.fillStyle = '#1b1613'; g.fillRect(0, y + t * u, w, 1.8 * u); g.fillStyle = mix(g, arch.x - arch.half, 0, arch.x + arch.half, 0, [0, '#7f7469'], [0.68, '#ffe3b4'], [1, '#93806e']); g.fillRect(0, y, w, t * u) }
}

// Cast iron: a rib that follows the arch.
const ribs = (g, path, wide, tone, light) => { g.lineWidth = wide; g.strokeStyle = tone; g.stroke(path); g.lineWidth = wide * 0.3; g.strokeStyle = light; g.stroke(path) }

function lampAt(g, x, y, r, drop) {
  g.fillStyle = '#2a2117'; g.fillRect(x - r * 0.07, y - drop, r * 0.14, drop - r * 0.9)
  glow(g, x, y, r * 7.5, '#ffbe62', 0.42); glow(g, x, y, r * 3.1, '#ffd58d', 0.75)
  const globe = g.createRadialGradient(x - r * 0.2, y - r * 0.25, r * 0.1, x, y, r)
  globe.addColorStop(0, '#fffdf2'); globe.addColorStop(0.55, '#ffeab8'); globe.addColorStop(1, '#f1b75f')
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = globe; g.fill()
  g.fillStyle = mix(g, x - r * 0.5, 0, x + r * 0.5, 0, ...BRASS)
  box(g, x - r * 0.46, y - r * 1.2, r * 0.92, r * 0.34, r * 0.1); g.fill(); box(g, x - r * 0.2, y - r * 1.5, r * 0.4, r * 0.34, r * 0.08); g.fill(); box(g, x - r * 0.16, y + r * 0.93, r * 0.32, r * 0.2, r * 0.08); g.fill()
}

export function paintInside(g, plan) {
  const { w, h, arch, machine: m, board: b, clock, wide } = plan, next = seeded(9), { x: ax, half, crown, ground } = arch
  const u = wide ? h / 776 : Math.min(w / 390, 1.4) * 0.72, spring = crown + half * 0.92, pitch = half * 2 + 26 * u
  const opening = new Path2D(), rims = []
  for (let i = -2; i <= 2; i++) {
    const cx = ax + i * pitch
    if (cx + half < -10 || cx - half > w + 10) continue
    const p = new Path2D(); p.moveTo(cx - half, ground); p.lineTo(cx - half, spring); p.ellipse(cx, spring, half, half * 0.92, 0, Math.PI, 0); p.lineTo(cx + half, ground); p.closePath()
    opening.addPath(p); rims.push([cx, p])
  }
  // The wall: glazed tiles, green at evening.
  const wall = new Path2D(); wall.rect(0, 0, w, h); wall.addPath(opening)
  g.save(); g.clip(wall, 'evenodd')
  g.fillStyle = mix(g, 0, 0, 0, h, [0, '#17302f'], [0.55, '#24494a'], [1, '#152a2b']); g.fillRect(0, 0, w, h)
  const tw = 34 * u, th = 17 * u
  for (let y = 0, r = 0; y < h; y += th, r++) for (let x = (r % 2) * -tw / 2; x < w; x += tw) {
    g.fillStyle = next() > 0.5 ? `rgba(190,235,220,${next() * 0.075})` : `rgba(0,10,12,${next() * 0.16})`; g.fillRect(x, y, tw - 1.2 * u, th - 1.2 * u)
    g.fillStyle = 'rgba(214,250,236,0.1)'; g.fillRect(x + 1, y + 0.6, tw - 3 * u, 1.1 * u)
  }
  g.restore()
  // Glazing in the head of the arch.
  for (const [cx, p] of rims) {
    g.save(); g.clip(p)
    g.strokeStyle = '#10201f'; g.lineWidth = 3.4 * u
    for (const s of [0.56, 0.3]) { g.beginPath(); g.ellipse(cx, spring, half * s * 1.18, half * s * 1.1, 0, Math.PI, 0); g.stroke() }
    for (let i = 1; i < 8; i++) { const a = Math.PI * (1 + i / 8), from = 0.33; g.beginPath(); g.moveTo(cx + Math.cos(a) * half * from, spring + Math.sin(a) * half * from * 0.94); g.lineTo(cx + Math.cos(a) * half, spring + Math.sin(a) * half * 0.92); g.stroke() }
    g.lineWidth = 6 * u; g.beginPath(); g.moveTo(cx - half, spring); g.lineTo(cx + half, spring); g.stroke()
    g.strokeStyle = 'rgba(255,205,140,0.34)'; g.lineWidth = 1.2 * u; g.beginPath(); g.moveTo(cx - half, spring + 2.6 * u); g.lineTo(cx + half, spring + 2.6 * u); g.stroke()
    g.restore()
    ribs(g, p, 15 * u, '#0f211f', '#2f5a53')
    g.lineWidth = 1.4 * u; g.strokeStyle = 'rgba(255,210,140,0.5)'; g.stroke(p)
    // Columns, with rings of brass.
    for (const x of [cx - half - 13 * u, cx + half + 13 * u]) {
      const r = 12 * u
      g.fillStyle = mix(g, x - r, 0, x + r, 0, [0, '#0c1b1a'], [0.3, '#3d6f66'], [0.45, '#5d948a'], [0.62, '#274d48'], [1, '#0a1716']); g.fillRect(x - r, spring - 26 * u, r * 2, h)
      for (const [y, big] of [[spring - 30 * u, 1.55], [spring - 12 * u, 1.24], [ground - 26 * u, 1.24]]) { g.fillStyle = mix(g, x - r * big, 0, x + r * big, 0, ...BRASS); box(g, x - r * big, y, r * big * 2, 7 * u, 2 * u); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - r, y + 7 * u, r * 2, 3 * u) }
    }
  }
  // The platform and the floor of the hall, wet with light.
  g.fillStyle = mix(g, 0, ground, 0, h, [0, '#5a4a3b'], [0.1, '#3c332c'], [1, '#1c1a19']); g.fillRect(0, ground, w, h - ground)
  g.fillStyle = '#e8d9b4'; g.fillRect(0, ground + 3 * u, w, 3.2 * u)
  const deep = h - ground
  g.strokeStyle = 'rgba(0,0,0,0.34)'; g.lineWidth = 1.1
  for (let i = 1; i < 9; i++) { const y = ground + 8 * u + deep * (i / 9) ** 1.7; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke() }
  for (let i = -16; i <= 16; i++) { g.beginPath(); g.moveTo(ax + i * 34 * u, ground + 8 * u); g.lineTo(ax + i * 96 * u, h); g.stroke() }
  for (const x of [ax - half * 0.55, ax + half * 0.55]) { g.save(); g.translate(x, ground + deep * 0.4); g.scale(0.5, 1); glow(g, 0, 0, deep * 0.7, '#ffc06a', 0.24); g.restore() }

  if (wide) { const r = 15 * u; lampAt(g, ax - half * 0.6, spring * 0.86, r, h); lampAt(g, ax + half * 0.6, spring * 0.86, r, h); if (b.x > 60) lampAt(g, b.x * 0.42, h * 0.3, r * 0.86, h) }
  else for (const x of [b.x * 0.48, w - b.x * 0.48]) if (b.x > 18) lampAt(g, x, b.y + b.h * 0.3, Math.min(9, b.x * 0.24), h)
  if (clock) paintClock(g, clock)
  paintCase(g, plan, u)
  paintMachine(g, m, u, wide)
}

function paintClock(g, { x, y, r }) {
  g.fillStyle = '#1a1712'; g.fillRect(x - r * 0.05, 0, r * 0.1, y - r)
  glow(g, x, y, r * 2.5, '#ffd99a', 0.5)
  g.beginPath(); g.arc(x, y, r * 1.14, 0, 7); g.fillStyle = mix(g, x - r, y - r, x + r, y + r, ...BRASS); g.fill()
  g.beginPath(); g.arc(x, y, r * 1.01, 0, 7); g.fillStyle = '#1c140a'; g.fill()
  const face = g.createRadialGradient(x, y - r * 0.2, r * 0.1, x, y, r)
  face.addColorStop(0, '#fffaf0'); face.addColorStop(0.75, '#fbecc8'); face.addColorStop(1, '#dfbf86')
  g.beginPath(); g.arc(x, y, r * 0.95, 0, 7); g.fillStyle = face; g.fill()
  for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, big = i % 5 === 0; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#1d1712'; g.fillRect(-r * (big ? 0.028 : 0.01), -r * 0.88, r * (big ? 0.056 : 0.02), r * (big ? 0.19 : 0.06)); g.restore() }
}

// The case of the board: black steel on two rods, a cream head with the hidden
// word, a number and a lamp for every row.
function paintCase(g, plan, u) {
  const { x, y, w, h, head, pad, side, th } = plan.board, r = Math.min(14, pad * 1.2)
  for (const rx of [x + w * 0.16, x + w * 0.84]) { g.fillStyle = mix(g, rx - 4 * u, 0, rx + 4 * u, 0, ...BRASS); g.fillRect(rx - 3.4 * u, 0, 6.8 * u, y + 4) }
  g.save(); g.shadowColor = 'rgba(2,8,9,0.75)'; g.shadowBlur = 34 * u; g.shadowOffsetY = 16 * u
  g.fillStyle = '#121315'; box(g, x, y, w, h, r); g.fill(); g.restore()
  g.fillStyle = mix(g, x, y, x, y + h, [0, '#3b3d41'], [0.04, '#232528'], [0.96, '#17181b'], [1, '#0b0c0d']); box(g, x, y, w, h, r); g.fill()
  g.lineWidth = Math.max(1.4, 2.4 * u); g.strokeStyle = mix(g, x, y, x + w, y + h, ...BRASS); box(g, x + 1.2, y + 1.2, w - 2.4, h - 2.4, r - 1); g.stroke()
  // The head.
  const hy = y + pad * 0.55, hh = head - pad * 0.45, hx = x + pad * 0.7, hw = w - pad * 1.4
  g.fillStyle = mix(g, 0, hy, 0, hy + hh, [0, '#fbf2dc'], [0.6, '#f0e1bd'], [1, '#d7c293']); box(g, hx, hy, hw, hh, r * 0.6); g.fill()
  g.strokeStyle = 'rgba(80,52,14,0.55)'; g.lineWidth = 1; box(g, hx + 2.5, hy + 2.5, hw - 5, hh - 5, r * 0.45); g.stroke()
  const s = plan.small(0), e = plan.small(4), size = Math.max(12, Math.min(head * 0.34, 21))
  g.fillStyle = '#3a1a14'; g.font = `700 ${size}px Poppins, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; const d = Math.max(2, pad * 0.3), tx = hx + pad + size * 0.15
  g.fillText(tx + g.measureText('Hidden word').width < s.x - d - 6 ? 'Hidden word' : 'Word', tx, hy + hh * 0.53)
  g.fillStyle = '#1a1512'; box(g, s.x - d, s.y - d, e.x + e.w - s.x + 2 * d, s.h + 2 * d, 4); g.fill()
  // The rows.
  for (let i = 0; plan.tile(i, 0).y + th < y + h; i++) {
    const a = plan.tile(i, 0), z = plan.tile(i, 4), d = Math.max(1.5, plan.board.gap * 0.42)
    g.fillStyle = '#060708'; box(g, a.x - d, a.y - d, z.x + z.w - a.x + 2 * d, th + 2 * d, 5); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(a.x, a.y + th + d, z.x + z.w - a.x, 1)
    const cy = a.y + th / 2, pr = Math.min(side * 0.36, 15), cx = x + pad + side * 0.4
    g.beginPath(); g.arc(cx, cy, pr, 0, 7); g.fillStyle = mix(g, 0, cy - pr, 0, cy + pr, [0, '#fbf2dc'], [1, '#d3bd8d']); g.fill(); g.lineWidth = 1; g.strokeStyle = '#6e4c1d'; g.stroke()
    g.fillStyle = '#3a1a14'; g.font = `700 ${Math.max(10.5, pr * 1.12)}px Poppins, sans-serif`; g.textAlign = 'center'; g.fillText(String(i + 1), cx, cy + pr * 0.08)
  }
  for (const [sx, sy] of [[x + r * 0.7, y + h - r * 0.7], [x + w - r * 0.7, y + h - r * 0.7]]) { g.beginPath(); g.arc(sx, sy, Math.max(1.6, 2.6 * u), 0, 7); g.fillStyle = '#c79b4e'; g.fill() }
}

// The ticket machine: lacquered steel with brass, a slot for the paper on top.
function paintMachine(g, { x, y, w, h, rim, say, key }, u, wide) {
  const r = wide ? 22 * u : 16
  g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 30 * u; g.shadowOffsetY = 10 * u; g.fillStyle = '#3b0d10'; box(g, x, y, w, h + (wide ? 0 : r), r); g.fill(); g.restore()
  if (wide) for (const fx of [x + w * 0.1, x + w * 0.82]) { g.fillStyle = '#130c0a'; box(g, fx, y + h - 2, w * 0.08, 14 * u, 3); g.fill() }
  g.save(); box(g, x, y, w, h + (wide ? 0 : r), r); g.clip()
  g.fillStyle = mix(g, 0, y, 0, y + h, [0, '#a4312d'], [0.05, '#84201f'], [0.5, '#6d1719'], [1, '#470c10']); g.fillRect(x, y, w, h + r)
  g.fillStyle = mix(g, x, y, x + w, y + h, [0, 'rgba(255,220,190,0.2)'], [0.28, 'rgba(255,220,190,0.02)'], [0.6, 'rgba(255,220,190,0.09)'], [0.72, 'rgba(255,220,190,0)']); g.fillRect(x, y, w, h + r)
  g.restore()
  g.lineWidth = Math.max(2, rim * 0.34); g.strokeStyle = mix(g, x, y, x + w, y + h, ...BRASS); box(g, x + g.lineWidth / 2, y + g.lineWidth / 2, w - g.lineWidth, h + (wide ? 0 : r) - g.lineWidth, r - 2); g.stroke()
  // The well of the keys.
  const ky = y + rim + say, kh = key * 3 + rim * 0.5, kx = x + rim * 0.55
  g.fillStyle = mix(g, 0, ky, 0, ky + kh, [0, '#1d0608'], [1, '#33090c']); box(g, kx, ky, w - rim * 1.1, kh, 12); g.fill()
  g.lineWidth = 1.2; g.strokeStyle = 'rgba(236,190,110,0.5)'; g.stroke()
  // The slot the paper comes out of.
  const sw = Math.min(w * 0.82, 460), sx = x + (w - sw) / 2, sy = y + rim * 0.62 + say * 0.02
  g.fillStyle = mix(g, sx, 0, sx + sw, 0, ...BRASS); box(g, sx - 8, sy, sw + 16, 9, 4.5); g.fill()
  g.fillStyle = '#120405'; box(g, sx - 2, sy + 2.6, sw + 4, 3.8, 2); g.fill()
  for (const px of [x + rim * 0.95, x + w - rim * 0.95]) { const py = y + rim * 0.95, s = Math.max(2.4, rim * 0.24); g.beginPath(); g.arc(px, py, s, 0, 7); g.fillStyle = '#d9b364'; g.fill(); g.fillStyle = '#5a3b12'; g.fillRect(px - s * 0.7, py - 0.6, s * 1.4, 1.2) }
}

export function paintTrain(g, w, h) {
  const rail = h * 0.93, wheel = (x, r) => { g.fillStyle = '#0e0f12'; g.beginPath(); g.arc(x, rail - r, r, 0, 7); g.fill(); g.lineWidth = r * 0.16; g.strokeStyle = '#7a7f86'; g.stroke(); g.fillStyle = '#5c6067'; g.beginPath(); g.arc(x, rail - r, r * 0.22, 0, 7); g.fill() }
  const long = h * 2.55, engine = h * 1.7, u = h / 100
  // The engine: electric, green, with a face of cream.
  g.fillStyle = mix(g, 0, h * 0.2, 0, h * 0.84, [0, '#3a7f62'], [0.5, '#1f5a44'], [1, '#123629'])
  g.beginPath(); g.moveTo(8 * u, h * 0.8); g.lineTo(5 * u, h * 0.52); g.quadraticCurveTo(7 * u, h * 0.24, 26 * u, h * 0.2); g.lineTo(engine, h * 0.2); g.lineTo(engine, h * 0.8); g.closePath(); g.fill()
  g.fillStyle = '#efdfb8'; g.fillRect(6 * u, h * 0.56, engine - 6 * u, h * 0.05)
  for (const x of [17 * u, engine - 30 * u]) { g.fillStyle = '#ffd98e'; box(g, x, h * 0.28, 17 * u, h * 0.18, 3 * u); g.fill() }
  g.fillStyle = '#143a2c'; for (let i = 0; i < 6; i++) { box(g, 46 * u + i * 14.5 * u, h * 0.3, 10 * u, h * 0.17, 2 * u); g.fill() }
  g.strokeStyle = '#20242a'; g.lineWidth = 1.8 * u; g.beginPath(); g.moveTo(70 * u, h * 0.2); g.lineTo(82 * u, h * 0.08); g.lineTo(70 * u, 1.5 * u); g.moveTo(58 * u, 1.5 * u); g.lineTo(84 * u, 1.5 * u); g.stroke()
  g.fillStyle = '#17191c'; g.fillRect(10 * u, h * 0.8, engine - 16 * u, h * 0.07)
  for (const x of [28, 52, 116, 140]) wheel(x * u, 8.5 * u)
  g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(9.5 * u, h * 0.67, 3.6 * u, 0, 7); g.fill(); glow(g, 9.5 * u, h * 0.67, 30 * u, '#ffe6a8', 0.9)
  // The coaches: warm windows with a small lamp on every table.
  for (let x = engine + 5 * u; x < w - 10 * u; x += long + 5 * u) {
    const l = Math.min(long, w - x - 6 * u)
    g.fillStyle = '#101215'; g.fillRect(x - 6 * u, h * 0.62, 8 * u, h * 0.12)
    g.fillStyle = mix(g, 0, h * 0.17, 0, h * 0.22, [0, '#6a7178'], [1, '#363b41']); box(g, x, h * 0.16, l, h * 0.12, 5 * u); g.fill()
    g.fillStyle = mix(g, 0, h * 0.22, 0, h * 0.82, [0, '#f2e4c2'], [0.52, '#e2cd9d'], [0.53, '#2a6b52'], [1, '#133a2c']); box(g, x, h * 0.22, l, h * 0.6, 3 * u); g.fill()
    g.fillStyle = '#c99a48'; g.fillRect(x, h * 0.53, l, 1.6 * u)
    for (let i = 0, wx = x + 27 * u; wx < x + l - 34 * u; wx += 25.5 * u, i++) {
      g.fillStyle = '#2b1c10'; box(g, wx - 1.4 * u, h * 0.275, 20.8 * u, h * 0.235, 3 * u); g.fill()
      g.fillStyle = mix(g, 0, h * 0.28, 0, h * 0.5, [0, '#ffedb6'], [1, '#ffb84f']); box(g, wx, h * 0.29, 18 * u, h * 0.205, 2.4 * u); g.fill()
      g.fillStyle = i % 3 === 1 ? 'rgba(150,40,34,0.75)' : 'rgba(170,70,40,0.5)'
      g.beginPath(); g.moveTo(wx, h * 0.29); g.quadraticCurveTo(wx + 5 * u, h * 0.4, wx, h * 0.495); g.fill(); g.beginPath(); g.moveTo(wx + 18 * u, h * 0.29); g.quadraticCurveTo(wx + 13 * u, h * 0.4, wx + 18 * u, h * 0.495); g.fill()
      g.fillStyle = '#9a4a20'; g.beginPath(); g.moveTo(wx + 6.4 * u, h * 0.445); g.lineTo(wx + 8 * u, h * 0.4); g.lineTo(wx + 10 * u, h * 0.4); g.lineTo(wx + 11.6 * u, h * 0.445); g.fill(); g.fillRect(wx + 8.6 * u, h * 0.445, 0.9 * u, h * 0.05)
    }
    for (const dx of [x + 7 * u, x + l - 20 * u]) { g.fillStyle = '#184a38'; box(g, dx, h * 0.27, 13 * u, h * 0.53, 2 * u); g.fill(); g.fillStyle = '#ffdc92'; box(g, dx + 2.6 * u, h * 0.31, 7.8 * u, h * 0.16, 1.6 * u); g.fill() }
    g.fillStyle = '#17191c'; g.fillRect(x + 4 * u, h * 0.82, l - 8 * u, h * 0.05)
    for (const wx of [18, 38, l / u - 38, l / u - 18]) wheel(x + wx * u, 7 * u)
  }
  g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(w - 8 * u, h * 0.68, 2.6 * u, 0, 7); g.fill(); glow(g, w - 8 * u, h * 0.68, 20 * u, '#ff4a2c', 0.8)
}
