// The way up: out of the vegetable bed, past the hedge and the trees, through
// the clouds, into the evening and on to the stars. Two bean stalks stand left
// and right all the way; who leaves behind one comes out behind the other.
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { blend, pick, wrap } from '../../../components/arcade/scenery'
import { H, W } from './rules.js'

export const GROUND = H - 16
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

// The same numbers as the score: ten units of the world are one point.
export const PLACES = [
  { from: 0,    name: 'the vegetable bed', top: '#7fcfe6', low: '#fff4c9' },
  { from: 150,  name: 'the treetops',      top: '#5cb8ea', low: '#dcf5e0' },
  { from: 400,  name: 'the clouds',        top: '#3f8fdc', low: '#bfe7fb' },
  { from: 800,  name: 'the evening sky',   top: '#4b4aa8', low: '#ffb48c' },
  { from: 1300, name: 'the stars',         top: '#0a0f33', low: '#39407f' },
]
export const placeOf = (score) => PLACES.findLastIndex((p) => score >= p.from)
const skyAt = (up) => {
  const at = up / 10, i = placeOf(at), next = PLACES[i + 1]
  if (!next) return [PLACES[i].top, PLACES[i].low]
  const t = Math.max(0, (at - PLACES[i].from) / (next.from - PLACES[i].from))
  return [blend(PLACES[i].top, next.top, t), blend(PLACES[i].low, next.low, t)]
}

const sheet = (w, h, k, paint) => {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * k); c.height = Math.ceil(h * k)
  const g = c.getContext('2d')
  g.scale(k, k)
  paint(g)
  return { c, w: c.width / k, h: c.height / k }
}

/* ── The garden at the foot, in three depths ───────── */
function crown(g, x, y, r, dark, light, seed) {
  const next = seeded(seed)
  for (const [color, n, dx, dy, part] of [[dark, 15, 0, 0, 0.52], [light, 11, 0.12, -0.2, 0.36]]) {
    g.fillStyle = color
    for (let i = 0; i < n; i++) { const a = next() * 7, q = r * 0.7 * Math.sqrt(next()); g.beginPath(); g.arc(x + Math.cos(a) * q + dx * r, y + Math.sin(a) * q * 0.85 + dy * r, r * part * (0.7 + next() * 0.5), 0, 7); g.fill() }
  }
}

function paintFar(g, w, h) { // the house, its glasshouse and the trees behind
  const next = seeded(9)
  for (let x = -20, i = 0; x < w + 40; x += 62 + next() * 40, i++) crown(g, x, h - 60 - next() * 60, 46 + next() * 30, '#a9d8b4', '#c3e6bd', 40 + i)
  g.fillStyle = '#a9d8b4'; g.fillRect(0, h - 70, w, 70)
  const at = (px) => w * 0.5 + px
  g.fillStyle = '#f0d9c0'; g.fillRect(at(60), h - 150, 116, 150)
  g.fillStyle = '#e08e72'; g.beginPath(); g.moveTo(at(46), h - 148); g.lineTo(at(84), h - 204); g.lineTo(at(152), h - 204); g.lineTo(at(190), h - 148); g.fill()
  g.fillStyle = '#d07a62'; g.fillRect(at(140), h - 224, 17, 34)
  g.fillStyle = '#9fcfd8'; for (const [x, y] of [[80, -128], [136, -128], [80, -78], [136, -78]]) g.fillRect(at(x), h + y, 21, 27)
  g.fillStyle = '#fff6df'; for (const [x, y] of [[80, -128], [136, -128], [80, -78], [136, -78]]) { g.fillRect(at(x) + 9.5, h + y, 2, 27); g.fillRect(at(x), h + y + 12, 21, 2) }
  g.fillStyle = 'rgba(214,240,238,0.85)'
  g.beginPath(); g.moveTo(at(-190), h); g.lineTo(at(-190), h - 74); g.lineTo(at(-128), h - 112); g.lineTo(at(-66), h - 74); g.lineTo(at(-66), h); g.fill()
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.4
  g.beginPath(); for (const x of [-190, -159, -128, -97, -66]) { g.moveTo(at(x), h); g.lineTo(at(x), h - (x === -128 ? 112 : Math.abs(x + 128) === 31 ? 93 : 74)) } g.moveTo(at(-190), h - 74); g.lineTo(at(-128), h - 112); g.lineTo(at(-66), h - 74); g.lineTo(at(-190), h - 74); g.moveTo(at(-190), h - 36); g.lineTo(at(-66), h - 36); g.stroke()
}

function paintHedge(g, w, h) {
  const next = seeded(31)
  for (let x = -30, i = 0; x < w + 60; x += 40 + next() * 26, i++) crown(g, x, h - 78 - next() * 26, 40 + next() * 20, '#4fa873', '#72c383', 80 + i)
  g.fillStyle = '#4fa873'; g.fillRect(0, h - 90, w, 90)
  for (let i = 0; i < w / 15; i++) { // blossoms
    const x = next() * w, y = h - 20 - next() * 104, color = ['#ffffff', '#ffd9e4', '#ffe98f'][Math.floor(next() * 3)]
    g.fillStyle = color
    for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 3, 2.3, 0, 7); g.fill() }
    g.fillStyle = '#f2a93b'; g.beginPath(); g.arc(x, y, 1.7, 0, 7); g.fill()
  }
}

function paintBed(g, w, h) { // tall grass, poppies and daisies right behind the bed
  const next = seeded(57)
  for (let i = 0; i < w / 5; i++) {
    const x = next() * w, high = 34 + next() * 74, lean = (next() - 0.5) * 34
    g.fillStyle = ['#2f8a56', '#3b9b5b', '#27784e'][i % 3]
    g.beginPath(); g.moveTo(x - 3.4, h); g.quadraticCurveTo(x, h - high * 0.6, x + lean, h - high); g.quadraticCurveTo(x + 4, h - high * 0.5, x + 3.4, h); g.fill()
  }
  for (let i = 0; i < w / 44; i++) {
    const x = 14 + i * 44 + next() * 24, y = h - 62 - next() * 78, r = 9 + next() * 5, red = i % 3
    g.strokeStyle = '#27784e'; g.lineWidth = 2.4
    g.beginPath(); g.moveTo(x + 4, h); g.quadraticCurveTo(x - 6, (y + h) / 2, x, y); g.stroke()
    if (red) {
      for (const [a, c] of [[-0.8, '#e8433f'], [0.8, '#e8433f'], [0, '#ff6a55']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x + a * r * 0.7, y, r * 0.82, r, a * 0.5, 0, 7); g.fill() }
      g.fillStyle = '#4a1f3a'; g.beginPath(); g.ellipse(x, y + 1, r * 0.34, r * 0.28, 0, 0, 7); g.fill()
    } else {
      g.fillStyle = '#ffffff'
      for (let k = 0; k < 11; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 0.571) * r * 0.7, y + Math.sin(k * 0.571) * r * 0.7, r * 0.5, r * 0.2, k * 0.571, 0, 7); g.fill() }
      g.fillStyle = '#ffc93c'; g.beginPath(); g.arc(x, y, r * 0.4, 0, 7); g.fill()
    }
  }
}

function paintSoil(g, w, h) {
  const next = seeded(77), c = g.createLinearGradient(0, 0, 0, h)
  c.addColorStop(0, '#8a5638'); c.addColorStop(0.25, '#6d3f2b'); c.addColorStop(1, '#3f2320')
  g.fillStyle = c
  g.beginPath(); g.moveTo(0, h); g.lineTo(0, 8)
  for (let x = 0; x <= w + 26; x += 26) g.quadraticCurveTo(x + 13, 1 + pick(x) * 5, x + 26, 8)
  g.lineTo(w, h); g.fill()
  for (let i = 0; i < w * h / 420; i++) { g.fillStyle = i % 3 ? 'rgba(255,214,170,0.2)' : 'rgba(30,12,14,0.3)'; g.beginPath(); g.ellipse(next() * w, 14 + next() * h, 1.5 + next() * 3.6, 1.2 + next() * 2, next() * 3, 0, 7); g.fill() }
}

/* ── The stalks ────────────────────────────────────── */
const STALK_W = 92, STALK_H = 360, STALK_X = 38 // its middle, outside the world
function strand(g, phase, from, to) {
  const x = (y) => STALK_W / 2 + Math.sin(y / STALK_H * Math.PI * 4 + phase) * 11
  const trace = (dx) => { g.beginPath(); for (let y = from; y <= to; y += 4) g.lineTo(x(y) + dx, y) }
  g.lineCap = 'butt'
  for (const [dx, wide, color] of [[0, 25, '#1d5f3d'], [0, 21.5, '#2f8f4e'], [3.4, 12, '#4fb35d'], [6, 4.4, '#93dc7c']]) { trace(dx); g.lineWidth = wide; g.strokeStyle = color; g.stroke() }
}
function bigLeaf(g, x, y, size, turn, dark, mid, light) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size)
  g.fillStyle = dark; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(12, -26, 46, -30, 74, 0); g.bezierCurveTo(46, 26, 14, 24, 0, 0); g.fill()
  g.fillStyle = mid; g.beginPath(); g.moveTo(2, -1); g.bezierCurveTo(14, -23, 46, -26, 71, -1); g.quadraticCurveTo(36, 2, 2, -1); g.fill()
  g.strokeStyle = light; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(2, 0); g.quadraticCurveTo(36, 3, 69, 0); for (const q of [16, 30, 44]) { g.moveTo(q, 1); g.lineTo(q + 11, -13); g.moveTo(q, 1); g.lineTo(q + 11, 12) } g.stroke()
  g.restore()
}
function paintStalk(g) {
  const half = STALK_H / 4
  // Painted from above its top to below its foot, so the pieces join.
  strand(g, 0, -20, STALK_H + 20); strand(g, Math.PI, -20, STALK_H + 20)
  for (const at of [0, 2, 4]) { g.save(); g.beginPath(); g.rect(0, at * half - half * 0.5, STALK_W, half); g.clip(); strand(g, 0, -20, STALK_H + 20); g.restore() }
  g.strokeStyle = '#4fb35d'; g.lineWidth = 2.4 // tendrils
  for (const [y, dir] of [[70, -1], [250, 1]]) { g.beginPath(); g.moveTo(STALK_W / 2 + dir * 12, y); g.bezierCurveTo(STALK_W / 2 + dir * 40, y - 6, STALK_W / 2 + dir * 44, y - 34, STALK_W / 2 + dir * 30, y - 32); g.bezierCurveTo(STALK_W / 2 + dir * 20, y - 30, STALK_W / 2 + dir * 26, y - 18, STALK_W / 2 + dir * 33, y - 22); g.stroke() }
}

function paintCloud(g, w, h, seed) {
  const next = seeded(seed), foot = h * 0.76
  for (const [color, lift, part] of [['#a9cdeb', 0, 1], ['#dcedfa', -h * 0.05, 0.94], ['#ffffff', -h * 0.12, 0.84]]) {
    g.fillStyle = color
    const n2 = seeded(seed + 5)
    for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9, r = h * (0.16 + 0.24 * Math.sin(t * Math.PI)) * (0.8 + n2() * 0.35) * part; g.beginPath(); g.arc(w * (0.12 + t * 0.76), foot - r * 0.8 + lift, r, 0, 7); g.fill() }
    g.beginPath(); g.roundRect(w * 0.08, foot - h * 0.2 + lift, w * 0.84, h * 0.2, h * 0.1); g.fill()
  }
  next()
}

export function makeGarden(view, canvas) {
  let own = {}, scale = 0
  const part = (name, w, h, paint) => own[name] ??= sheet(w, h, canvas.width / view.w, paint)
  const put = (ctx, s, x, y) => ctx.drawImage(s.c, x, y, s.w, s.h)

  return {
    // `up` how high it is, `now` in frames
    draw(ctx, up, now) {
      const k = canvas.width / view.w
      if (k !== scale) { scale = k; own = {} }
      const still = calm.matches, wide = view.w + 40, left = view.left - 20
      const [top, low] = skyAt(up), high = up / 10
      const c = ctx.createLinearGradient(0, view.top, 0, view.bottom)
      c.addColorStop(0, top); c.addColorStop(1, low)
      ctx.fillStyle = c
      ctx.fillRect(view.left - 12, view.top - 12, view.w + 24, view.h + 24)

      const night = Math.max(0, Math.min(1, (high - 850) / 350))
      if (night) {
        for (let i = 0; i < 90; i++) {
          const size = 0.7 + pick(i + 300) ** 3 * 1.9
          ctx.globalAlpha = night * (0.35 + 0.65 * pick(i + 11)) * (still ? 1 : 0.8 + 0.2 * Math.sin(now / 30 + i))
          ctx.fillStyle = i % 5 ? '#ffffff' : '#ffe2b0'
          ctx.beginPath(); ctx.arc(left + pick(i) * wide, view.top + wrap(pick(i + 90) * view.h + up * (0.02 + pick(i + 5) * 0.03), view.h), size, 0, 7); ctx.fill()
        }
        ctx.globalAlpha = 1
      }
      // The sun sinks while one climbs; later the moon comes up over it.
      const sun = 0.17 + Math.min(0.75, high / 1250), sx = view.left + view.w * 0.8, sy = view.top + view.h * sun
      if (high < 1300) {
        const red = Math.max(0, Math.min(1, (high - 500) / 500))
        glow(ctx, sx, sy, 260, red > 0.5 ? '#ff9a5c' : '#fff3c2', 0.62)
        ctx.fillStyle = blend('#fffbe2', '#ffd08a', red)
        ctx.beginPath(); ctx.arc(sx, sy, 34 + red * 14, 0, 7); ctx.fill()
      }
      if (night > 0.3) {
        const mx = view.left + view.w * 0.22, my = view.top + 60 + (1 - night) * 160
        glow(ctx, mx, my, 120, '#cdd9ff', 0.5 * night)
        ctx.globalAlpha = night
        ctx.fillStyle = '#f3f0dc'; ctx.beginPath(); ctx.arc(mx, my, 27, 0.75, 4.4); ctx.arc(mx + 14, my - 5, 23, 4, 1.15, true); ctx.fill()
        ctx.globalAlpha = 1
      }

      // Clouds: few over the garden, many between 300 and 900.
      const thick = Math.max(0.22, Math.min(1, (high - 120) / 260)) * Math.max(0, Math.min(1, (1500 - high) / 500)), span = view.h + 260
      for (let i = 0; i < 12 * wide / 420; i++) {
        if (pick(i + 21) > thick) continue
        const near = pick(i + 33), w = 90 + near * 130, h = w * 0.5, kind = i % 3
        const y = view.top - 130 + wrap(pick(i + 70) * span + up * (0.1 + near * 0.16), span), x = left - 60 + wrap(pick(i + 50) * (wide + 120) + (still ? 0 : now * (0.06 + near * 0.08)), wide + 120)
        ctx.globalAlpha = 0.62 + near * 0.3 - night * 0.55
        const s = part(`cloud${kind}`, 200, 100, (g) => paintCloud(g, 200, 100, 11 + kind * 9))
        ctx.drawImage(s.c, x - w / 2, y - h / 2, w, h)
      }
      ctx.globalAlpha = 1

      // Two more stalks far behind, half as fast.
      const s = part('stalk', STALK_W, STALK_H, paintStalk), small = STALK_H * 0.6, slow = wrap(up * 0.5, small)
      ctx.globalAlpha = 0.34 * (1 - night * 0.5)
      for (const x of [-196, W + 176]) if (x > view.left - 60 && x < view.right + 60) for (let y = view.top - small + wrap(slow - view.top, small); y < view.bottom; y += small) ctx.drawImage(s.c, x, y, s.w * 0.6, small + 0.5)
      ctx.globalAlpha = 1

      for (const [name, tall, pace, foot, paint] of [['far', 280, 0.14, 40, paintFar], ['hedge', 190, 0.32, 34, paintHedge], ['bed', 160, 0.7, 18, paintBed]]) {
        const y = GROUND + foot + up * pace - tall
        if (y > view.bottom) continue
        put(ctx, part(name, wide, tall, (g) => paint(g, wide, tall)), left, y)
        if (name === 'far' && y + tall < view.bottom) { ctx.fillStyle = '#a9d8b4'; ctx.fillRect(left, y + tall - 1, wide, view.bottom - y - tall + 13) }
      }
    },

    // What stands in front: the stalks, and at the foot the bed itself.
    front(ctx, up, now) {
      const s = part('stalk', STALK_W, STALK_H, paintStalk), leaf = part('sleaf', 90, 70, (g) => bigLeaf(g, 6, 35, 1.05, 0, '#1f7044', '#3fa35a', '#8fdc84'))
      const lift = wrap(up, STALK_H)
      for (const [x, dir] of [[-STALK_X, -1], [W + STALK_X, 1]]) {
        for (let y = view.top - STALK_H + wrap(lift - view.top, STALK_H); y < view.bottom; y += STALK_H) ctx.drawImage(s.c, x - s.w / 2, y - 0.4, s.w, STALK_H + 0.8)
        for (let i = Math.floor((view.top - up - 90) / 126); i * 126 + up < view.bottom + 90; i++) {
          const y = i * 126 + up + (dir > 0 ? 60 : 0), size = 1 + pick(i * 3 + dir) * 0.45
          if (y > GROUND + up + 10) continue
          ctx.save(); ctx.translate(x + dir * 13, y); ctx.scale(dir * size, size)
          ctx.rotate(-0.35 + pick(i + 40) * 0.6 + (calm.matches ? 0 : Math.sin(now / 50 + i) * 0.035))
          ctx.drawImage(leaf.c, -6, -35, leaf.w, leaf.h)
          ctx.restore()
        }
      }
      const y = GROUND + up - 8
      if (y > view.bottom) return
      const w = view.w + 40, soil = part('soil', w, 120, (g) => paintSoil(g, w, 120))
      put(ctx, soil, view.left - 20, y)
      if (y + 119 < view.bottom) { ctx.fillStyle = '#3f2320'; ctx.fillRect(view.left - 20, y + 119, w, view.bottom - y) }
      for (let i = Math.floor(view.left / 58); i * 58 < view.right; i++) { // its neighbours, still in the ground
        const x = i * 58 + 20 + pick(i + 8) * 16
        if (Math.abs(x - W / 2) < 40) continue
        const root = i % 2 ? '#ff8a3c' : '#e23a68'
        ctx.fillStyle = root; ctx.beginPath(); ctx.ellipse(x, y + 9, 9, 5.5, 0, Math.PI, 0); ctx.fill()
        for (const a of [-0.6, 0, 0.6]) { ctx.save(); ctx.translate(x, y + 5); ctx.rotate(a + (calm.matches ? 0 : Math.sin(now / 40 + i + a) * 0.05)); ctx.fillStyle = a ? '#3fa35a' : '#5cc06a'; ctx.beginPath(); ctx.ellipse(0, -13, i % 2 ? 3 : 5, 13, 0, 0, 7); ctx.fill(); ctx.restore() }
      }
    },
  }
}
