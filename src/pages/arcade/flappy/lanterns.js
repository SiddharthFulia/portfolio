// The lanterns: boxes of paper and lacquered wood, stacked on a stone in the
// water and hung from above. They fill the width that counts in the rules, so
// what looks free is free. Dark until the bird has passed, then they light up
// one after the other, away from the gap.
import { FRONT, HOURS } from './lake.js'
import { GATE_W, WATER } from './rules.js'

const BOX = 46, ROOF = 13
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

const MOTIFS = [
  (g) => { // a leaf
    g.beginPath(); g.moveTo(-9, 10); g.quadraticCurveTo(-12, -8, 9, -11); g.quadraticCurveTo(11, 8, -9, 10); g.fill()
    g.beginPath(); g.moveTo(-12, 14); g.quadraticCurveTo(-4, 4, 5, -6); g.stroke()
  },
  (g) => { // waves
    for (const y of [-7, 0, 7]) { g.beginPath(); g.moveTo(-15, y + 2); for (let i = 0; i < 3; i++) g.quadraticCurveTo(-12 + i * 10, y - 6, -7 + i * 10, y + 1); g.stroke() }
  },
  (g) => { // moon and star
    g.beginPath(); g.arc(-2, 0, 11, 0.9, 5.4); g.arc(3, -1, 9, 5, 1.2, true); g.fill()
    g.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 1.6 : 5, a = i * Math.PI / 4; g.lineTo(9 + Math.sin(a) * r, -1 - Math.cos(a) * r) } g.fill()
  },
  (g) => { // a fish
    g.beginPath(); g.moveTo(13, 0); g.quadraticCurveTo(2, -11, -8, 0); g.lineTo(-15, -7); g.lineTo(-13, 0); g.lineTo(-15, 7); g.lineTo(-8, 0); g.quadraticCurveTo(2, 11, 13, 0); g.fill()
  },
]

function paintBox(g, n, kind, lit) {
  const { paper, wood } = HOURS[n], w = GATE_W, h = BOX
  g.fillStyle = wood
  g.fillRect(0, 0, w, h)
  const c = lit ? g.createRadialGradient(w / 2, h * 0.56, 2, w / 2, h / 2, w * 0.56) : g.createLinearGradient(0, 0, w, 0)
  if (lit) { c.addColorStop(0, '#fff4c8'); c.addColorStop(0.4, '#ffc766'); c.addColorStop(1, '#ec7429') } else { c.addColorStop(0, paper[1]); c.addColorStop(0.62, paper[0]); c.addColorStop(1, paper[1]) }
  g.fillStyle = c
  g.fillRect(5, 3.5, w - 10, h - 7)
  if (!lit) { g.fillStyle = 'rgba(20,8,34,0.2)'; g.fillRect(5, 3.5, w - 10, 4) } // the frame throws a little shade
  g.save()
  g.translate(w / 2, h / 2)
  g.fillStyle = g.strokeStyle = lit ? '#c4481c' : wood
  g.globalAlpha = lit ? 0.62 : 0.36
  g.lineWidth = 2.2
  g.lineCap = 'round'
  MOTIFS[kind](g)
  g.restore()
  g.strokeStyle = lit ? 'rgba(150,54,14,0.42)' : `${wood}55`
  g.lineWidth = 1.1
  g.beginPath()
  for (const x of [w * 0.26, w * 0.74]) { g.moveTo(x, 3.5); g.lineTo(x, h - 3.5) }
  g.stroke()
  g.fillStyle = lit ? 'rgba(255,214,130,0.75)' : 'rgba(255,255,255,0.16)' // the edge that catches the light
  g.fillRect(w - 1.6, 0, 1.6, h)
  g.fillStyle = '#e6ab55'
  for (const [x, y] of [[0, 0], [w - 6, 0], [0, h - 6], [w - 6, h - 6]]) { g.globalAlpha = 0.75; g.fillRect(x, y + (y ? 3 : 0), 6, 3) }
  g.globalAlpha = 1
}

// The board at the gap: always the same strong edge, day or night.
function paintRoof(g, n, down) {
  const w = GATE_W + 8
  if (down) { g.translate(0, ROOF); g.scale(1, -1) }
  const c = g.createLinearGradient(0, 0, 0, ROOF)
  c.addColorStop(0, '#c23a46'); c.addColorStop(1, '#7d1f35')
  g.fillStyle = c
  g.beginPath(); g.roundRect(0, 0, w, ROOF, 3); g.fill()
  g.fillStyle = '#ffd37c'
  g.beginPath(); g.roundRect(0, 0, w, 3.4, 2); g.fill()
  g.fillStyle = 'rgba(0,0,0,0.28)'
  g.fillRect(0, ROOF - 2.6, w, 2.6)
  g.fillStyle = '#ffd37c'
  for (const x of [9, w / 2, w - 9]) { g.beginPath(); g.arc(x, 7.4, 1.6, 0, 7); g.fill() }
}

function paintStone(g, h) {
  const w = GATE_W, c = g.createLinearGradient(0, 0, w, 0)
  c.addColorStop(0, '#454766'); c.addColorStop(0.65, '#8587a3'); c.addColorStop(1, '#5a5c7b')
  g.fillStyle = c
  g.beginPath(); g.roundRect(0, 0, w, h, [2, 2, 5, 5]); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(1, 0, w - 2, 1.8)
  g.fillStyle = 'rgba(20,16,44,0.28)'
  for (let y = 12, i = 0; y < h; y += 13, i++) { g.fillRect(0, y, w, 1.4); g.fillRect(i % 2 ? w * 0.36 : w * 0.64, y - 13, 1.4, 13) }
  g.fillStyle = 'rgba(70,170,140,0.35)'; g.fillRect(0, h - 9, w, 9) // moss at the waterline
}

// A strip of light, stretched to the length of a stack; it fades out at the gap.
let halo = null
const light = () => {
  if (halo) return halo
  halo = document.createElement('canvas')
  halo.width = 64; halo.height = 64
  const g = halo.getContext('2d'), c = g.createLinearGradient(0, 0, 64, 0), fade = g.createLinearGradient(0, 0, 0, 64)
  c.addColorStop(0, '#ff8a2c00'); c.addColorStop(0.28, '#ff983c30'); c.addColorStop(0.42, '#ffa64a6e'); c.addColorStop(0.58, '#ffa64a6e'); c.addColorStop(0.72, '#ff983c30'); c.addColorStop(1, '#ff8a2c00')
  g.fillStyle = c; g.fillRect(0, 0, 64, 64)
  fade.addColorStop(0, '#000000ff'); fade.addColorStop(0.36, '#000000ff'); fade.addColorStop(0.68, '#0000004d'); fade.addColorStop(1, '#00000000')
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = fade; g.fillRect(0, 0, 64, 64)
  return halo
}
const FADE = 58 // how far the light reaches past the last lantern
// Full at `from`, gone behind `to`. Light adds up, so the two pieces meet on a whole canvas pixel:
// an overlap would be a bright line across the glow.
const shine = (ctx, x, from, to) => {
  const { d, f } = ctx.getTransform(), long = Math.abs((Math.round(to * d + f) - f) / d - from), up = to < from ? -1 : 1
  ctx.save(); ctx.translate(x, from); ctx.scale(1, up)
  if (long > 0) ctx.drawImage(light(), 0, 0, 64, 22, 0, 0, GATE_W + 156, long)
  ctx.drawImage(light(), 0, 22, 64, 42, 0, long, GATE_W + 156, FADE)
  ctx.restore()
}

export function drawGate(ctx, view, stamp, g, x, now) {
  const w = GATE_W, { n, kind } = g.dress, since = g.lit === undefined ? -1 : now - g.lit
  const glowAt = (i) => (since < 0 ? 0 : calm.matches ? 1 : Math.max(0, Math.min(1, (since - i * 3) / 9)))
  const box = (i, y) => {
    const t = glowAt(i), k = (kind + i) % MOTIFS.length
    if (t < 1) stamp(ctx, `box${n}-${k}`, x, y, w, BOX, (c) => paintBox(c, n, k, false))
    if (t > 0) { const was = ctx.globalAlpha; ctx.globalAlpha = was * t; stamp(ctx, `lit${n}-${k}`, x, y, w, BOX, (c) => paintBox(c, n, k, true)); ctx.globalAlpha = was }
  }
  const bright = glowAt(1)
  // Every piece covers one canvas pixel of the next. Side by side they would leave a hairline of the
  // lake wherever rounding, a canvas on half a pixel or the swing opens the joint.
  const k = ctx.canvas.width / view.w, whole = (v) => Math.round(v * k) / k, one = 1 / k, step = whole(BOX) - one

  // Hung from above, and it swings a little when the bird has gone by.
  ctx.save()
  if (since > 0 && since < 200 && !calm.matches) {
    const a = 0.021 * Math.exp(-since / 60) * Math.sin(since / 11)
    ctx.translate(x + w / 2, -260); ctx.rotate(a); ctx.translate(-x - w / 2, 260)
  }
  for (let y = whole(g.top - ROOF) - step, i = 0; y > view.top - BOX; y -= step, i++) box(i, y)
  stamp(ctx, 'roof-down', x - 4, g.top - ROOF, w + 8, ROOF, (c) => paintRoof(c, n, true))
  ctx.restore()

  // Standing in the water.
  const all = Math.floor((WATER - 6 - g.low - ROOF) / BOX), from = whole(g.low) + whole(ROOF) - one, foot = from + all * step
  for (let i = 0; i < all; i++) box(i, from + i * step)
  const high = Math.round(FRONT + 4 - foot)
  stamp(ctx, `stone${high}`, x, foot, w, high, (c) => paintStone(c, high))
  stamp(ctx, 'roof', x - 4, g.low, w + 8, ROOF, (c) => paintRoof(c, n, false))

  // In the water: the stack upside down, broken by the waves.
  const deep = Math.min(150, view.bottom - FRONT), shade = ctx.createLinearGradient(0, FRONT, 0, FRONT + deep)
  shade.addColorStop(0, 'rgba(16,10,40,0.42)'); shade.addColorStop(1, 'rgba(16,10,40,0)')
  ctx.fillStyle = shade
  ctx.fillRect(x + 2, FRONT, w - 4, deep)
  if (bright > 0) {
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = '#ffab4a'
    for (let i = 0; i < 9; i++) {
      const y = FRONT + 5 + i * 10
      if (y > view.bottom) break
      ctx.globalAlpha = bright * (0.42 - i * 0.04)
      ctx.beginPath(); ctx.ellipse(x + w / 2 + (calm.matches ? 0 : Math.sin(now / 15 + i * 1.7) * (2 + i * 0.5)), y, 27 - i * 1.6, 2.4, 0, 0, 7); ctx.fill()
    }
    ctx.globalAlpha = bright * (calm.matches ? 0.8 : 0.76 + 0.08 * Math.sin(now / 9 + g.n))
    shine(ctx, x - 78, view.top, g.top - 22)
    shine(ctx, x - 78, FRONT, g.low + 22)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
}

// Where the bird waits before the first flap: a mooring post with a lamp.
export function drawPost(ctx, x, top, n) {
  const c = ctx.createLinearGradient(x - 11, 0, x + 11, 0)
  c.addColorStop(0, '#3a2440'); c.addColorStop(0.6, '#8b5f63'); c.addColorStop(1, '#5b3a4c')
  ctx.fillStyle = 'rgba(16,10,40,0.35)'
  ctx.fillRect(x - 10, FRONT, 20, 60)
  ctx.fillStyle = c
  ctx.beginPath(); ctx.roundRect(x - 11, top, 22, FRONT + 4 - top, [6, 6, 3, 3]); ctx.fill()
  ctx.fillStyle = 'rgba(255,220,180,0.3)'
  ctx.beginPath(); ctx.ellipse(x, top + 4, 10, 3.4, 0, 0, 7); ctx.fill()
  ctx.strokeStyle = '#e0bd8a'; ctx.lineWidth = 3
  for (const y of [38, 43, 48]) { ctx.beginPath(); ctx.moveTo(x - 11, top + y); ctx.quadraticCurveTo(x, top + y + 5, x + 11, top + y); ctx.stroke() }
  ctx.strokeStyle = HOURS[n].wood; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(x + 10, top + 70); ctx.lineTo(x + 30, top + 70); ctx.lineTo(x + 30, top + 78); ctx.stroke()
  ctx.fillStyle = HOURS[n].wood; ctx.fillRect(x + 20, top + 78, 20, 4); ctx.fillRect(x + 20, top + 104, 20, 4)
  const l = ctx.createRadialGradient(x + 30, top + 94, 1, x + 30, top + 94, 15)
  l.addColorStop(0, '#fffbe0'); l.addColorStop(0.5, '#ffd77a'); l.addColorStop(1, '#f58a35')
  ctx.fillStyle = l; ctx.fillRect(x + 21.5, top + 82, 17, 22)
}
