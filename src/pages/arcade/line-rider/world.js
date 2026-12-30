// What stands in a level, drawn in the units of the world: ground, lines, stars,
// flag and everything that helps or hurts. `look` is the mood from backdrop.js.
import { pick } from '../../../components/arcade/scenery'
import { H, groundShape, moverAt } from './ride'
import { curve, lengthOf } from './strokes'

const TAU = Math.PI * 2
const FAR = 1600 // a tall phone sees a long way over and under a level
const trace = (path, pts) => { pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); return path }
const memo = (make) => { const kept = new WeakMap(); return (key, ...more) => { if (!kept.has(key)) kept.set(key, make(key, ...more)); return kept.get(key) } }

/* ── Ground ────────────────────────────────────────── */

// The snow on a piece of ground: along its upper edge, thicker and thinner.
const groundPaths = memo((g) => {
  const shape = groundShape(g).map(([x, y]) => [x, y < -90 ? -FAR : y > H - 6 ? FAR : y]), body = trace(new Path2D(), shape)
  body.closePath()
  const tops = []
  if (g.top) tops.push(g.smooth ? curve(g.top, 4) : g.top)
  else for (let i = 0; i < shape.length; i++) { const a = shape[i], b = shape[(i + 1) % shape.length]; if (b[0] - a[0] > 12 && Math.abs(b[1] - a[1]) < b[0] - a[0] && a[1] > -100) tops.push([a, b]) }
  const cap = new Path2D(), under = new Path2D(), lines = new Path2D()
  const xs = shape.map((p) => p[0]), left = Math.min(...xs), right = Math.max(...xs), low = Math.min(H + 20, Math.max(...shape.map((p) => p[1])))
  const topAt = (x) => { const t = tops[0]; if (!t) return Math.min(...shape.map((p) => p[1])); for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [ax, ay] = t[i - 1], [bx, by] = t[i]; return ay + ((by - ay) * (x - ax)) / (bx - ax || 1) } return t[t.length - 1][1] }
  for (const top of tops) {
    const a = top[0], z = top[top.length - 1], long = z[0] - a[0], thick = Math.min(11, (low - a[1]) * 0.42), n = Math.max(3, Math.round(long / 9))
    for (const [path, more] of [[under, 2.6], [cap, 0]]) {
      path.moveTo(a[0] - 2.5, a[1] + 1)
      for (const [x, y] of top) path.lineTo(x, y - 0.4)
      path.lineTo(z[0] + 2.5, z[1] + 1)
      let px = z[0] + 2.5, py = z[1] + thick * 0.55 + more
      path.lineTo(px, py)
      for (let i = n; i >= 0; i--) {
        const x = a[0] - 2.5 + ((long + 5) * i) / n, y = topAt(Math.max(a[0], Math.min(z[0], x))) + thick * (0.55 + pick(i + Math.round(a[0])) * 0.75) + more
        path.quadraticCurveTo(px, py + 3, (px + x) / 2, (py + y) / 2); px = x; py = y
      }
      path.closePath()
    }
  }
  // cracks and layers in the rock
  for (let k = 0; k < 40; k++) {
    const x = left + pick(k + left) * (right - left), y = topAt(x) + 22 + pick(k * 3 + right) * (low - topAt(x))
    const s = 7 + pick(k + 7) * 15
    if (x < left + 4 || x + s > right - 4 || y > low - 6 || topAt(x + s) + 16 > y) continue
    lines.moveTo(x, y); lines.lineTo(x + s * 0.55, y + (pick(k + 3) - 0.3) * 6); lines.lineTo(x + s, y + (pick(k + 4) - 0.5) * 9)
  }
  const high = Math.max(-20, Math.min(...shape.map((p) => p[1])))
  if (Math.min(...shape.map((p) => p[1])) < -100) {
    // a rock that hangs from above: icicles at its lower edge
    for (let i = 0; i < shape.length; i++) {
      const [ax, ay] = shape[i], [bx, by] = shape[(i + 1) % shape.length]
      if (ay < 0 || by < 0 || Math.abs(ax - bx) < 12) continue
      const x0 = Math.min(ax, bx), wide = Math.abs(ax - bx), n = Math.round(wide / 8)
      for (let k = 0; k < n; k++) { const x = x0 + (k * wide) / n, w = wide / n; cap.moveTo(x, ay - 2); cap.lineTo(x + w, ay - 2); cap.lineTo(x + w * 0.5, ay + 2 + pick(k + x0) * 6); cap.closePath() }
    }
  }
  return { body, cap, under, lines, tops, high, low, open: Math.max(...shape.map((p) => p[1])) >= FAR }
})

export function drawGround(ctx, level, look, night, ride) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ;(level.ground || []).forEach((g, i) => {
    if (g.thin) return thinIce(ctx, g, i, look, ride)
    const p = groundPaths(g), rock = ctx.createLinearGradient(0, p.high, 0, p.open ? H + 40 : p.low)
    rock.addColorStop(0, look.rock[0]); rock.addColorStop(0.55, look.rock[1]); rock.addColorStop(1, look.rock[2])
    ctx.fillStyle = rock; ctx.strokeStyle = rock; ctx.lineWidth = 2.5
    ctx.fill(p.body); ctx.stroke(p.body)
    if (night) { ctx.strokeStyle = 'rgba(176,202,250,0.3)'; ctx.lineWidth = 1.4; ctx.stroke(p.body) }
    ctx.strokeStyle = night ? 'rgba(160,190,240,0.13)' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1.5
    ctx.stroke(p.lines)
    ctx.fillStyle = look.cap[1]; ctx.fill(p.under)
    ctx.fillStyle = look.cap[0]; ctx.fill(p.cap)
  })
}

const cracks = memo((g) => {
  const s = groundShape(g), x0 = Math.min(...s.map((p) => p[0])), x1 = Math.max(...s.map((p) => p[0])), y0 = Math.min(...s.map((p) => p[1]))
  const path = new Path2D()
  for (let x = x0 + 14, k = 0; x < x1 - 10; x += 22 + pick(k++) * 16) { path.moveTo(x, y0 + 1); path.lineTo(x + 5, y0 + 6); path.lineTo(x + 1, y0 + 12); path.moveTo(x + 5, y0 + 6); path.lineTo(x + 13, y0 + 9) }
  return { path, x0, x1, y0 }
})

function thinIce(ctx, g, i, look, ride) {
  const { path, x0, x1, y0 } = cracks(g), at = ride?.thin?.[i], gone = at !== undefined && ride.time > at ? ride.time - at : 0
  if (gone > 1.2) return
  const n = 7, w = (x1 - x0) / n
  for (let k = 0; k < (gone ? n : 1); k++) {
    ctx.save()
    if (gone) {
      const mid = x0 + (k + 0.5) * w
      ctx.globalAlpha = Math.max(0, 1 - gone / 1.2)
      ctx.translate(mid, y0 + 7 + gone * gone * 210 * (0.8 + pick(k) * 0.5)); ctx.rotate((pick(k + 9) - 0.5) * gone * 4); ctx.translate(-mid, -y0 - 7)
      ctx.beginPath(); ctx.rect(x0 + k * w + 1, y0 - 2, w - 2, 20); ctx.clip()
    }
    const ice = ctx.createLinearGradient(0, y0, 0, y0 + 14)
    ice.addColorStop(0, '#f2fdff'); ice.addColorStop(0.3, '#a5e8fb'); ice.addColorStop(1, '#4fb4dc')
    ctx.fillStyle = ice; ctx.beginPath(); ctx.roundRect(x0, y0, x1 - x0, 14, 3); ctx.fill()
    ctx.strokeStyle = at !== undefined ? '#1f6f98' : 'rgba(31,111,152,0.65)'; ctx.lineWidth = at !== undefined ? 1.8 : 1.1; ctx.stroke(path)
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + 1, y0, x1 - x0 - 2, 2)
    ctx.restore()
  }
}

/* ── Lines ─────────────────────────────────────────── */

export const INKS = {
  snow:   { edge: null, fill: '#ffffff', shine: '#dbe9f8' },
  fast:   { edge: '#8f1616', fill: '#ff5b3f', shine: '#ffd0a8' },
  bounce: { edge: '#4a1c96', fill: '#a880ff', shine: '#ecdfff' },
  slow:   { edge: '#0f5132', fill: '#3fcf83', shine: '#c9ffdf' },
}

const linePaths = memo((stroke) => {
  let pts = curve(stroke.pts)
  if (pts[0][0] > pts[pts.length - 1][0]) pts = [...pts].reverse()
  const line = trace(new Path2D(), pts), marks = new Path2D(), long = lengthOf(pts)
  const spots = []
  if (stroke.kind && stroke.kind !== 'snow') {
    const gap = { fast: 15, bounce: 9, slow: 5 }[stroke.kind]
    let due = gap * 0.6, run = 0
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2) || 1, tx = (bx - ax) / l, ty = (by - ay) / l
      while (due <= run + l) { const t = due - run; spots.push([ax + tx * t, ay + ty * t, tx, ty]); due += gap }
      run += l
    }
    for (const [x, y, tx, ty] of spots) {
      if (stroke.kind === 'fast') { marks.moveTo(x - tx * 2.4 + ty * 2.2, y - ty * 2.4 - tx * 2.2); marks.lineTo(x + tx * 1.6, y + ty * 1.6); marks.lineTo(x - tx * 2.4 - ty * 2.2, y - ty * 2.4 + tx * 2.2) }
      else if (stroke.kind === 'slow') { marks.moveTo(x, y); marks.lineTo(x + ty * 6.4 - tx * 1.6, y - tx * 6.4 - ty * 1.6) }
      else { marks.moveTo(x - tx * 3.4, y - ty * 3.4); marks.quadraticCurveTo(x + ty * 5.6, y - tx * 5.6, x + tx * 3.4, y + ty * 3.4) }
    }
  }
  return { line, marks, long, pts }
})

export function drawLines(ctx, strokes, look, { night, faint = 1, dot = 1 } = {}) {
  if (!strokes.length) return
  const k = Math.max(1, Math.min(1.35, dot))
  ctx.save()
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  ctx.globalAlpha = faint
  ctx.translate(0, 5.5)
  ctx.strokeStyle = night ? 'rgba(3,8,28,0.34)' : 'rgba(32,66,112,0.17)'; ctx.lineWidth = 9 * k
  for (const s of strokes) ctx.stroke(linePaths(s).line)
  ctx.translate(0, -5.5)
  for (const s of strokes) {
    const { line, marks } = linePaths(s), ink = INKS[s.kind] || INKS.snow
    ctx.strokeStyle = ink.edge || look.edge; ctx.lineWidth = 8 * k
    if (s.kind === 'slow') { ctx.lineWidth = 3.4 * k; ctx.stroke(marks); ctx.lineWidth = 8 * k }
    ctx.stroke(line)
  }
  for (const s of strokes) {
    const { line, marks } = linePaths(s), ink = INKS[s.kind] || INKS.snow
    ctx.strokeStyle = ink.fill
    if (s.kind === 'slow') { ctx.lineWidth = 1.7 * k; ctx.stroke(marks) }
    ctx.lineWidth = 4.6 * k; ctx.stroke(line)
    if (s.kind === 'fast' || s.kind === 'bounce') { ctx.strokeStyle = ink.shine; ctx.lineWidth = 1.6 * k; ctx.stroke(marks) }
  }
  ctx.restore()
}

// The way of a shown solution or of the line in the first level: a dotted path.
export function drawDots(ctx, pts, colour, time, dot = 1) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.setLineDash([0.1, 11 * Math.max(1, dot * 0.9)]); ctx.lineDashOffset = -time * 16
  ctx.strokeStyle = 'rgba(8,18,44,0.35)'; ctx.lineWidth = 6.4 * Math.max(1, dot * 0.9)
  ctx.stroke(trace(new Path2D(), pts))
  ctx.strokeStyle = colour; ctx.lineWidth = 4.2 * Math.max(1, dot * 0.9)
  ctx.stroke(trace(new Path2D(), pts))
  ctx.restore()
}

// Where he went on the last try, and where it ended.
export function drawTrail(ctx, way, night, dot) {
  if (!way || way.length < 2) return
  const k = Math.max(1, dot * 0.9)
  ctx.fillStyle = night ? 'rgba(255,214,128,0.85)' : 'rgba(190,52,24,0.6)'
  ctx.beginPath()
  for (let i = 0; i < way.length - 4; i += 6) { ctx.moveTo(way[i][0] + 1.7 * k, way[i][1]); ctx.arc(way[i][0], way[i][1], 1.7 * k, 0, TAU) }
  ctx.fill()
  const [x, y] = way[way.length - 1], r = 5.5 * k
  if (y > H + 10) return
  ctx.lineCap = 'round'
  for (const [c, w] of [['rgba(8,18,44,0.5)', 5.6], [night ? '#ffd680' : '#d9381e', 3]]) { ctx.strokeStyle = c; ctx.lineWidth = w * k; ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke() }
}

/* ── Start and finish ──────────────────────────────── */

export function drawStart(ctx, { start: [x, y], left }, look, time, waiting, dot = 1) {
  const d = left ? -1 : 1
  ctx.save()
  ctx.translate(x, y); ctx.scale(d, 1)
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'
  // two posts down into the mist, with a cross beam
  const post = ctx.createLinearGradient(0, 0, 0, Math.min(250, H - y))
  post.addColorStop(0, '#7a4a27'); post.addColorStop(1, 'rgba(122,74,39,0)')
  ctx.strokeStyle = post; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(-41, -10); ctx.lineTo(-46, 250); ctx.moveTo(-9, 0); ctx.lineTo(-13, 250); ctx.stroke()
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-41, 8); ctx.lineTo(-11, 38); ctx.moveTo(-10, 10); ctx.lineTo(-43, 40); ctx.stroke()
  ctx.strokeStyle = '#4e2c14'; ctx.lineWidth = 8.5; ctx.beginPath(); ctx.moveTo(-46, -11.5); ctx.lineTo(-2.5, 2.7); ctx.stroke()
  ctx.strokeStyle = '#c4834a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-46, -12.4); ctx.lineTo(-2.5, 1.8); ctx.stroke()
  ctx.strokeStyle = '#8a5429'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 1; i < 6; i++) { ctx.moveTo(-46 + i * 7.6, -14.6 + i * 2.48); ctx.lineTo(-46 + i * 7.6, -10 + i * 2.48) } ctx.stroke()
  ctx.strokeStyle = '#6b4021'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-46, -13); ctx.lineTo(-46, -46); ctx.stroke()
  const wave = Math.sin(time * 3.2) * 1.6
  ctx.fillStyle = '#ff5b3f'; ctx.beginPath(); ctx.moveTo(-45, -46); ctx.quadraticCurveTo(-37, -47 + wave, -29, -40 + wave); ctx.quadraticCurveTo(-37, -36 + wave, -45, -34); ctx.fill()
  ctx.restore()
  if (waiting) drawRing(ctx, [x, y], time, dot)
}

// Here a line may begin or end.
export function drawRing(ctx, [x, y], time, dot = 1, strong = 1) {
  const k = Math.max(1, dot), p = (time * 0.75) % 1
  ctx.strokeStyle = `rgba(255,196,64,${(1 - p) * 0.9 * strong})`; ctx.lineWidth = 2.4 * k
  ctx.beginPath(); ctx.arc(x, y, (5 + p * 13) * k, 0, TAU); ctx.stroke()
  ctx.fillStyle = '#3a2405'; ctx.beginPath(); ctx.arc(x, y, 5.6 * k, 0, TAU); ctx.fill()
  ctx.fillStyle = '#ffc440'; ctx.beginPath(); ctx.arc(x, y, 4 * k, 0, TAU); ctx.fill()
}

// `side`: at the right edge of a level the cloth flies to the left.
export function drawFlag(ctx, [x, y], time, reached, dot = 1, side) {
  const k = Math.max(1, Math.min(1.25, dot * 0.8)), high = 56 * k
  ctx.save()
  ctx.translate(x, y)
  if (side) ctx.scale(-1, 1)
  const glow = ctx.createRadialGradient(0, -high * 0.5, 0, 0, -high * 0.5, 46 * k)
  glow.addColorStop(0, `rgba(255,205,92,${0.42 + 0.12 * Math.sin(time * 2.4)})`); glow.addColorStop(1, 'rgba(255,205,92,0)')
  ctx.fillStyle = glow; ctx.fillRect(-46 * k, -high * 0.5 - 46 * k, 92 * k, 92 * k)
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.ellipse(0, 0.5, 13 * k, 4.4 * k, 0, Math.PI, 0); ctx.fill()
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 4.6 * k; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -high); ctx.stroke()
  ctx.strokeStyle = '#f3c26b'; ctx.lineWidth = 2.4 * k; ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -high); ctx.stroke()
  // black and white cloth, five columns that follow the wave
  const w = 33 * k, h = 21 * k, cols = 6, at = (i) => Math.sin(time * 5 - i * 0.85) * 1.5 * k * (i / cols) * (reached ? 1.8 : 1)
  for (let c = 0; c < cols; c++) for (let r = 0; r < 4; r++) {
    const x0 = 1.4 * k + (w * c) / cols, x1 = 1.4 * k + (w * (c + 1)) / cols + 0.3, y0 = -high + 1 + (h * r) / 4, y1 = y0 + h / 4 + 0.3
    ctx.fillStyle = (c + r) % 2 ? '#14161f' : '#ffffff'
    ctx.beginPath(); ctx.moveTo(x0, y0 + at(c)); ctx.lineTo(x1, y0 + at(c + 1)); ctx.lineTo(x1, y1 + at(c + 1)); ctx.lineTo(x0, y1 + at(c)); ctx.fill()
  }
  ctx.strokeStyle = '#14161f'; ctx.lineWidth = 1.1 * k; ctx.beginPath(); ctx.moveTo(1.4 * k, -high + 1)
  for (let c = 1; c <= cols; c++) ctx.lineTo(1.4 * k + (w * c) / cols, -high + 1 + at(c))
  for (let c = cols; c >= 0; c--) ctx.lineTo(1.4 * k + (w * c) / cols, -high + 1 + h + at(c))
  ctx.stroke()
  ctx.fillStyle = '#ffcf5a'; ctx.beginPath(); ctx.arc(0, -high - 1.5 * k, 3.4 * k, 0, TAU); ctx.fill()
  ctx.restore()
}

/* ── Stars and bells ───────────────────────────────── */

const starPath = (() => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.47 : 1; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } p.closePath(); return p })()

export function drawStars(ctx, stars, got, time, dot = 1) {
  const k = Math.max(1, Math.min(1.3, dot * 0.85))
  stars.forEach(([x, y], i) => {
    if (got?.[i]) return
    ctx.save()
    ctx.translate(x, y + Math.sin(time * 2 + i * 1.7) * 1.8)
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 25 * k)
    glow.addColorStop(0, 'rgba(255,214,102,0.6)'); glow.addColorStop(1, 'rgba(255,214,102,0)')
    ctx.fillStyle = glow; ctx.fillRect(-25 * k, -25 * k, 50 * k, 50 * k)
    ctx.rotate(Math.sin(time * 1.3 + i) * 0.13); ctx.scale(11.5 * k, 11.5 * k)
    ctx.lineJoin = 'round'; ctx.strokeStyle = '#8a4d00'; ctx.lineWidth = 0.42; ctx.stroke(starPath)
    const gold = ctx.createLinearGradient(0, -1, 0, 1)
    gold.addColorStop(0, '#fff1b0'); gold.addColorStop(0.5, '#ffcb3d'); gold.addColorStop(1, '#ff9f1a')
    ctx.fillStyle = gold; ctx.strokeStyle = gold; ctx.lineWidth = 0.16; ctx.fill(starPath); ctx.stroke(starPath)
    ctx.restore()
  })
}

function drawBell(ctx, [x, y], rang, time, since) {
  ctx.save()
  ctx.translate(x, y - 12)
  if (!rang) { const p = (time * 0.7) % 1; ctx.strokeStyle = `rgba(255,205,92,${1 - p})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 11, 13 + p * 10, 0, TAU); ctx.stroke() }
  ctx.rotate(rang ? Math.sin(since * 17) * 0.55 * Math.exp(-since * 1.7) : Math.sin(time * 1.8) * 0.07)
  ctx.fillStyle = '#4a2a08'; ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 3.4; ctx.lineJoin = 'round'
  const bell = new Path2D('M0 -2C7 -2 8 5 8.6 11C9 15.5 11 17 12 19H-12C-11 17 -9 15.5 -8.6 11C-8 5 -7 -2 0 -2Z')
  ctx.stroke(bell); ctx.beginPath(); ctx.arc(0, 21.5, 4.4, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, -4, 3.4, 0, TAU); ctx.stroke()
  const gold = ctx.createLinearGradient(-10, 0, 11, 0)
  gold.addColorStop(0, '#ffe9a3'); gold.addColorStop(0.45, '#ffc53a'); gold.addColorStop(1, '#d8851a')
  ctx.fillStyle = rang ? '#8fe3a8' : gold; ctx.fill(bell)
  ctx.beginPath(); ctx.arc(0, 21.2, 2.7, 0, TAU); ctx.fill()
  ctx.restore()
}

/* ── What helps and what hurts ─────────────────────── */

export function drawWarm(ctx, level, time, dot, calm) {
  for (const [x, y, w, h] of level.warm || []) {
    const top = y <= 0 ? -FAR : y, low = y + h >= H ? FAR : y + h, heat = ctx.createLinearGradient(x, 0, x + w, 0)
    const wide = w > 400, side = wide ? 0.2 : 0.34
    heat.addColorStop(0, `rgba(255,122,60,${side})`); heat.addColorStop(0.5, `rgba(255,170,80,${wide ? 0.17 : 0.2})`); heat.addColorStop(1, `rgba(255,122,60,${side})`)
    ctx.fillStyle = heat; ctx.fillRect(x, top, w, low - top)
    ctx.save()
    ctx.beginPath(); ctx.rect(x, top, w, low - top); ctx.clip()
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,240,214,0.5)'; ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < Math.max(3, w / 34); i++) {
      const cx = x + ((i + 0.5) * w) / Math.max(3, w / 34), t = calm ? pick(i) : (time * 0.12 + pick(i)) % 1, y0 = Math.min(H, low) - t * (Math.min(H, low) - Math.max(0, top)) + 24
      for (let s = 0; s <= 8; s++) { const yy = y0 - s * 6; ctx[s ? 'lineTo' : 'moveTo'](cx + Math.sin(s * 0.8 + i) * 4.5, yy) }
    }
    ctx.stroke()
    ctx.restore()
    ctx.strokeStyle = 'rgba(214,72,20,0.85)'; ctx.lineWidth = 1.8; ctx.setLineDash([7, 6]); ctx.lineDashOffset = 0
    ctx.beginPath()
    if (x > 0) { ctx.moveTo(x, top); ctx.lineTo(x, low) }
    if (x + w < 640) { ctx.moveTo(x + w, top); ctx.lineTo(x + w, low) }
    if (y > 0) { ctx.moveTo(x, y); ctx.lineTo(x + w, y) }
    if (y + h < H) { ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h) }
    ctx.stroke(); ctx.setLineDash([])
    // The words are never smaller than 14 pixels on the screen.
    const size = Math.max(13, 14.5 * dot), cx = x + w / 2, words = w < size * 9 ? ['No lines', 'here'] : ['No lines here']
    const cy = y > 0 ? y + h - size * 0.9 : level.warmWords ?? 30
    ctx.font = `700 ${size}px Poppins, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    words.forEach((word, i) => { ctx.lineWidth = size * 0.28; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(255,247,234,0.94)'; ctx.strokeText(word, cx, cy + i * size * 1.12); ctx.fillStyle = '#a83208'; ctx.fillText(word, cx, cy + i * size * 1.12) })
  }
}

export function drawWind(ctx, level, time, night) {
  for (const { box: [x, y, w, h], push: [px, py] } of level.wind || []) {
    const top = y <= 0 ? -FAR : y, low = y + h >= H ? FAR : y + h, up = Math.abs(py) > Math.abs(px), sign = up ? Math.sign(py) : Math.sign(px)
    ctx.fillStyle = night ? 'rgba(150,225,255,0.13)' : 'rgba(255,255,255,0.32)'; ctx.fillRect(x, top, w, low - top)
    ctx.save(); ctx.beginPath(); ctx.rect(x, top, w, low - top); ctx.clip()
    ctx.lineCap = 'round'
    const n = up ? Math.round(w / 11) : Math.round(H / 26)
    for (let i = 0; i < n; i++) {
      const t = (time * (0.5 + pick(i) * 0.35) + pick(i + 30)) % 1, len = 26 + pick(i + 60) * 34, a = Math.sin(t * Math.PI)
      ctx.strokeStyle = night ? `rgba(190,238,255,${0.6 * a})` : `rgba(38,120,170,${0.5 * a})`; ctx.lineWidth = 1.3 + pick(i + 5) * 1.2
      ctx.beginPath()
      if (up) { const cx = x + ((i + 0.5) * w) / n, yy = sign < 0 ? H + 40 - t * (H + 80) : t * (H + 80) - 40; ctx.moveTo(cx, yy); ctx.bezierCurveTo(cx + 5, yy - sign * len * 0.35, cx - 5, yy - sign * len * 0.7, cx, yy - sign * len) }
      else { const cy = 14 + i * 26 + pick(i + 8) * 10, xx = sign < 0 ? x + w + 30 - t * (w + 60) : x - 30 + t * (w + 60); ctx.moveTo(xx, cy); ctx.bezierCurveTo(xx - sign * len * 0.35, cy + 5, xx - sign * len * 0.7, cy - 5, xx - sign * len, cy) }
      ctx.stroke()
    }
    ctx.restore()
    // broad arrows say which way it blows
    ctx.strokeStyle = night ? 'rgba(200,242,255,0.6)' : 'rgba(24,104,156,0.5)'; ctx.lineWidth = 5; ctx.lineJoin = 'round'
    ctx.beginPath()
    for (const t of [0.24, 0.5, 0.76]) { const s = 9; if (up) { const cy = t * H, cx = x + w / 2; ctx.moveTo(cx - s, cy - sign * s * 0.5); ctx.lineTo(cx, cy + sign * s * 0.5); ctx.lineTo(cx + s, cy - sign * s * 0.5) } else { const cx = x + t * w, cy = H * 0.3; ctx.moveTo(cx - sign * s * 0.5, cy - s); ctx.lineTo(cx + sign * s * 0.5, cy); ctx.lineTo(cx - sign * s * 0.5, cy + s) } }
    ctx.stroke()
  }
}

function drawSpikes(ctx, { box: [x, y, w, h], down }) {
  const n = Math.max(3, Math.round(w / 15)), base = down ? -FAR : FAR, tip = down ? y + h : y
  const ice = ctx.createLinearGradient(0, tip, 0, down ? Math.max(-10, tip - 170) : Math.min(H + 10, tip + 150))
  ice.addColorStop(0, '#ff3d5e'); ice.addColorStop(0.16, '#ff9aac'); ice.addColorStop(0.45, '#e9e2f7'); ice.addColorStop(1, '#9fb6dd')
  ctx.lineJoin = 'round'
  for (const row of [1, 0]) for (let i = 0; i < n; i++) {
    const cx = x + ((i + 0.5 + row * 0.5 * (i < n - 1 ? 1 : -1)) * w) / n, half = (w / n) * 0.62, reach = row ? 22 + pick(i + x) * 24 : i % 2 ? pick(i + y) * 12 : 0, end = down ? tip - reach : tip + reach
    ctx.fillStyle = ice; ctx.strokeStyle = '#7a1734'; ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.moveTo(cx - half, base); ctx.lineTo(cx - half * 0.8, down ? end - 60 : end + 60); ctx.lineTo(cx, end); ctx.lineTo(cx + half * 0.8, down ? end - 60 : end + 60); ctx.lineTo(cx + half, base); ctx.closePath(); ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.moveTo(cx - half * 0.45, base); ctx.lineTo(cx - half * 0.4, down ? end - 58 : end + 58); ctx.lineTo(cx - 0.6, down ? end - 6 : end + 6); ctx.lineTo(cx - half * 0.1, base); ctx.fill()
  }
}

function drawMover(ctx, m, time) {
  const [x, y, w, h] = moverAt(m, time), [, y0] = m.box, y1 = y0 + m.to[1] + h
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(12,20,44,0.38)'; ctx.lineWidth = 1.8; ctx.setLineDash([3, 6]); ctx.strokeRect(x + 1, y0, w - 2, y1 - y0); ctx.setLineDash([])
  ctx.strokeStyle = '#23262f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + w / 2, -FAR); ctx.lineTo(x + w / 2, y + 4); ctx.stroke()
  ctx.strokeStyle = '#8e97ab'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(x + w / 2, -FAR); ctx.lineTo(x + w / 2, y + 4); ctx.stroke(); ctx.setLineDash([])
  const steel = ctx.createLinearGradient(x, 0, x + w, 0)
  steel.addColorStop(0, '#7f8aa3'); steel.addColorStop(0.35, '#c5cddd'); steel.addColorStop(1, '#59637c')
  ctx.fillStyle = steel; ctx.strokeStyle = '#1f2533'; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill(); ctx.stroke()
  // stripes at the end that strikes
  ctx.save(); ctx.beginPath(); ctx.roundRect(x + 1.2, y + h - 24, w - 2.4, 22.8, [0, 0, 6, 6]); ctx.clip()
  ctx.fillStyle = '#ffc531'; ctx.fillRect(x, y + h - 24, w, 24); ctx.fillStyle = '#1f2533'
  for (let i = -2; i < w / 8; i += 2) { ctx.beginPath(); ctx.moveTo(x + i * 9, y + h); ctx.lineTo(x + i * 9 + 9, y + h); ctx.lineTo(x + i * 9 + 27, y + h - 24); ctx.lineTo(x + i * 9 + 18, y + h - 24); ctx.fill() }
  ctx.restore()
  ctx.fillStyle = '#4b556d'; for (const [dx, dy] of [[8, 10], [w - 8, 10], [8, h - 34], [w - 8, h - 34]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 2.2, 0, TAU); ctx.fill() }
}

function drawGate(ctx, { box: [x, y, w, h] }, since) {
  const up = since === null ? 0 : Math.min(1, since / 0.4), lift = (up * up * (3 - 2 * up)) * (h + 6), mid = x + w / 2
  ctx.save(); ctx.beginPath(); ctx.rect(x - 14, y - 2, w + 28, h + 4); ctx.clip()
  ctx.translate(0, -lift)
  ctx.lineCap = 'butt'
  for (const [c, more] of [['#26160a', 3], ['#c98a45', 0]]) {
    ctx.strokeStyle = c; ctx.lineWidth = 4 + more
    ctx.beginPath(); for (const dx of [-7, 0, 7]) { ctx.moveTo(mid + dx, y - 4); ctx.lineTo(mid + dx, y + h + (more ? 0 : -1)) } ctx.stroke()
    ctx.lineWidth = 5 + more
    ctx.beginPath(); for (const t of [0.18, 0.5, 0.82]) { ctx.moveTo(mid - 11 - more / 2, y + h * t); ctx.lineTo(mid + 11 + more / 2, y + h * t) } ctx.stroke()
  }
  ctx.restore()
  // a lamp above: red while it is shut
  ctx.fillStyle = '#1b1f2b'; ctx.beginPath(); ctx.roundRect(mid - 8, y - 17, 16, 15, 4); ctx.fill()
  ctx.fillStyle = since === null ? '#ff4d4d' : '#46e08a'; ctx.beginPath(); ctx.arc(mid, y - 9.5, 4.6, 0, TAU); ctx.fill()
}

function drawHoles(ctx, { from, to, out }, time, look) {
  for (const [[x, y], entry] of [[from, true], [to, false]]) {
    ctx.save(); ctx.translate(x, y)
    ctx.fillStyle = look.cap[1]; ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.moveTo(Math.cos(a) * 19 + 8, Math.sin(a) * 19); ctx.arc(Math.cos(a) * 19, Math.sin(a) * 19, 6.4 + pick(i) * 2, 0, TAU) } ctx.fill()
    ctx.fillStyle = look.cap[0]; ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ctx.moveTo(Math.cos(a) * 18.4 + 8, Math.sin(a) * 18.4 - 1.5); ctx.arc(Math.cos(a) * 18.4, Math.sin(a) * 18.4 - 1.5, 5.4 + pick(i) * 2, 0, TAU) } ctx.fill()
    const dark = ctx.createRadialGradient(0, 0, 2, 0, 0, 18)
    dark.addColorStop(0, entry ? '#05060d' : '#5a3aa8'); dark.addColorStop(1, entry ? '#2f2467' : '#1a1140')
    ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fill()
    ctx.strokeStyle = '#b79bff'; ctx.lineWidth = 2; ctx.lineCap = 'round'
    for (let i = 0; i < 3; i++) { const t = ((time * 0.45 + i / 3) % 1), r = entry ? 16 * (1 - t) : 16 * t, a = time * (entry ? 2 : -2) + i * 2.1; ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9; ctx.beginPath(); ctx.arc(0, 0, Math.max(0.5, r), a, a + 1.9); ctx.stroke() }
    ctx.globalAlpha = 1
    if (!entry) { ctx.rotate(Math.atan2(out[1], out[0])); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.6; ctx.lineJoin = 'round'; const dx = 27 + Math.sin(time * 4) * 2; ctx.beginPath(); ctx.moveTo(dx, -6); ctx.lineTo(dx + 6, 0); ctx.lineTo(dx, 6); ctx.stroke() }
    ctx.restore()
  }
}

// Behind the ground: air, wind, and the foot of the spikes.
export function drawBehind(ctx, level, look, { time, night, dot, calm }) {
  drawWind(ctx, level, time, night)
  drawWarm(ctx, level, time, dot, calm)
  for (const s of level.spikes || []) drawSpikes(ctx, s)
}
export function drawThings(ctx, level, look, { time, clock, ride }) {
  for (const h of level.holes || []) drawHoles(ctx, h, time, look)
  for (const m of level.movers || []) drawMover(ctx, m, clock)
  for (const g of level.gates || []) drawGate(ctx, g, ride?.bells[g.bell] ? ride.time - ride.rang : null)
  ;(level.bells || []).forEach(({ at }, i) => drawBell(ctx, at, ride?.bells[i], time, ride?.bells[i] ? ride.time - ride.rang : 0))
}

// The deep below a level is mist: what falls into it is gone.
export function drawMist(ctx, view, look, top = H - 34) {
  const low = Math.max(view.bottom, H + 34), mist = ctx.createLinearGradient(0, top, 0, low)
  for (let k = 0; k <= 6; k++) mist.addColorStop(k / 6, look.haze + Math.round(242 * (1 - (1 - k / 6) ** 1.6)).toString(16).padStart(2, '0'))
  ctx.fillStyle = mist; ctx.fillRect(view.left - 40, top, view.w + 80, low - top + 60)
}
