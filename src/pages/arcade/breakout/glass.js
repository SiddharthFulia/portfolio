// Everything that moves in the hall: the blocks of glass and their cracks, the
// pieces they break into, the ball, the brass paddle and what falls down.
// Painted around once per size of the board (stamps in canvasArt.js).
import { glow, seeded } from '../../../components/arcade/canvasArt'
import { BRICK_H, BRICK_W, FLOOR, PADDLE_H, PADDLE_Y } from './rules.js'

const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const down = (g, y, h, ...colors) => {
  const l = g.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c))
  return l
}

/* ── Blocks ──────────────────────────────────────── */
const EDGE = 5 // room for the shadow
// One stud of lead for each hit a block still takes, so strength is not told by
// colour alone. A block that falls at the next hit has none.
const studs = (g, left) => {
  if (left < 2) return
  const gap = Math.min(8, 40 / left), x0 = BRICK_W / 2 - ((left - 1) * gap) / 2
  for (let i = 0; i < left; i++) {
    g.fillStyle = 'rgba(12,6,28,0.72)'; g.beginPath(); g.arc(x0 + i * gap, BRICK_H / 2 + 0.5, 2.7, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.beginPath(); g.arc(x0 + i * gap - 0.3, BRICK_H / 2, 1.5, 0, 7); g.fill()
  }
}
const paintBlock = ([light, mid, deep], kind) => (g) => {
  g.translate(EDGE, EDGE)
  g.fillStyle = 'rgba(6,4,18,0.4)'; box(g, 0.5, 3, BRICK_W, BRICK_H, 3); g.fill()
  g.fillStyle = '#0d0820'; box(g, -1.1, -1.1, BRICK_W + 2.2, BRICK_H + 2.2, 3.4); g.fill()
  g.save()
  box(g, 0, 0, BRICK_W, BRICK_H, 2.4); g.clip()
  // Cut like a stone: four slanting sides around a face the light shines through.
  const cut = 4.6, [r, b] = [BRICK_W, BRICK_H]
  for (const [color, ...p] of [[light, 0, 0, r, 0, r - cut, cut, cut, cut], [mid, 0, 0, cut, cut, cut, b - cut, 0, b], [deep, r, 0, r, b, r - cut, b - cut, r - cut, cut], [deep, 0, b, cut, b - cut, r - cut, b - cut, r, b]]) {
    g.fillStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill()
  }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(0, 0, r, 1.2)
  g.beginPath(); g.rect(cut, cut, r - cut * 2, b - cut * 2); g.clip()
  g.fillStyle = mid; g.fillRect(cut, cut, r, b)
  const x = [20, 31, 40][kind], through = g.createRadialGradient(x, b * 0.62, 1, x, b * 0.62, 30)
  through.addColorStop(0, light); through.addColorStop(0.35, mid); through.addColorStop(1, deep)
  g.globalAlpha = 0.72; g.fillStyle = through; g.fillRect(0, 0, r, b)
  g.globalAlpha = 0.2; g.fillStyle = '#ffffff'
  for (const [from, w] of [[[7, 8], [13, 4], [36, 9]][kind], [[19, 3], [41, 8], [14, 3]][kind]]) { g.beginPath(); g.moveTo(from + 8, 0); g.lineTo(from + 8 + w, 0); g.lineTo(from + w - 6, b); g.lineTo(from - 6, b); g.fill() }
  g.globalAlpha = 1
  g.restore()
}
// Cracks run from where the ball struck: further with every hit.
const paintCracks = (deep, kind) => (g) => {
  const any = seeded(17 + kind * 31), x0 = [17, 30, 42][kind], y0 = [13, 9, 14][kind]
  g.beginPath(); g.rect(1, 1, BRICK_W - 2, BRICK_H - 2); g.clip()
  const rays = Array.from({ length: 4 + deep * 2 }, (_, i) => {
    const a = (i / (4 + deep * 2)) * Math.PI * 2 + any() * 0.6, far = (deep === 1 ? 12 : deep === 2 ? 24 : 44) * (0.7 + any() * 0.5), bend = (any() - 0.5) * 0.7
    return [[x0 + Math.cos(a) * far * 0.45, y0 + Math.sin(a) * far * 0.35], [x0 + Math.cos(a + bend) * far, y0 + Math.sin(a + bend) * far * 0.6]]
  })
  for (const [color, wide, dy] of [['rgba(10,4,24,0.6)', 2, 0.9], ['rgba(255,255,255,0.95)', 1, 0]]) {
    g.strokeStyle = color; g.lineWidth = wide; g.lineJoin = 'round'
    g.beginPath()
    for (const [p, q] of rays) { g.moveTo(x0, y0 + dy); g.lineTo(p[0], p[1] + dy); g.lineTo(q[0], q[1] + dy) }
    if (deep > 1) rays.forEach(([p], i) => { const [n] = rays[(i + 1) % rays.length]; if (i % 2 || deep > 2) { g.moveTo(p[0], p[1] + dy); g.lineTo(n[0], n[1] + dy) } })
    g.stroke()
  }
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x0, y0, 1.2 + deep * 0.7, 0, 7); g.fill()
}
export function drawBlock(ctx, stamp, hall, n, b, x, y, kind) {
  const deep = b.hp < b.maxHp ? Math.min(3, Math.ceil((1 - b.hp / b.maxHp) * 3)) : 0
  stamp(ctx, `${n}-${b.maxHp}-${b.hp}-${kind}`, x - EDGE, y - EDGE, BRICK_W + EDGE * 2, BRICK_H + EDGE * 2, (g) => {
    paintBlock(hall.glass[b.maxHp - 1], kind)(g)
    if (deep) { g.save(); paintCracks(deep, kind)(g); g.restore() }
    studs(g, b.hp)
  })
}

// Blocks that stand still lie on one picture and cost one copy a frame. A block
// that moves (`live`) is lifted off, drawn by itself, and laid back.
export function makeWall(stamp) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), X = 20, Y = 50, WIDE = 760, HIGH = 300
  let k = 0, of = null
  const wipe = (b) => { g.clearRect(b.x - 2, b.y - 1.6, BRICK_W + 4, BRICK_H + 4.4); b.laid = 0 }
  return {
    draw(ctx, hall, n, bricks, live) {
      const scale = Number(ctx.canvas.dataset.k)
      if (k !== scale || of !== bricks) {
        k = scale; of = bricks
        c.width = Math.ceil(WIDE * k); c.height = Math.ceil(HIGH * k); c.dataset.k = k
        g.setTransform(k, 0, 0, k, -Math.round(X * k), -Math.round(Y * k))
        for (const b of bricks) b.laid = 0
      }
      for (const b of bricks) {
        const still = b.alive && !live(b)
        if (b.laid && (!still || b.laid !== b.hp)) wipe(b)
        if (still && !b.laid) { drawBlock(g, stamp, hall, n, b, b.x, b.y, b.kind); b.laid = b.hp }
      }
      // On whole pixels of the board, or all of it would be a little soft.
      const m = ctx.getTransform(), at = (v, off) => (Math.round(Math.round(v * k) + off) - off) / k
      ctx.drawImage(c, at(X, m.e), at(Y, m.f), c.width / k, c.height / k)
    },
  }
}

/* ── Pieces of a broken block ────────────────────── */
const MOST = 150
export function makePieces() {
  const all = []
  return {
    clear() { all.length = 0 },
    get busy() { return all.length > 0 },
    // The block comes apart where it stood, away from where it was struck.
    add(b, [light, mid, deep], hx, hy) {
      const full = all.length > MOST * 0.6, across = full ? 2 : 4, rows = full ? 1 : 2, w = b.w / across, h = b.h / rows
      for (let r = 0; r < rows; r++) for (let c = 0; c < across; c++) {
        if (all.length >= MOST) return
        const x = b.x + (c + 0.5) * w, y = b.y + (r + 0.5) * h, far = Math.hypot(x - hx, y - hy) + 8, push = 2.2 + Math.random() * 1.6
        const jag = () => 0.32 + Math.random() * 0.26
        all.push({
          x, y, vx: ((x - hx) / far) * push + (Math.random() - 0.5), vy: ((y - hy) / far) * push - 0.9 - Math.random(),
          a: 0, va: (Math.random() - 0.5) * 0.3, t: 0, down: 0, color: [light, mid, mid, deep][(Math.random() * 4) | 0],
          pts: [-w * jag(), -h * jag(), w * jag(), -h * jag(), w * jag(), h * jag(), -w * jag() * (Math.random() > 0.5 ? 1 : 0.1), h * jag()],
        })
      }
    },
    move(n) {
      for (let i = all.length - 1; i >= 0; i--) {
        const p = all[i]
        p.t += n
        if (p.down) { p.down += n; if (p.down > 34) { all[i] = all[all.length - 1]; all.pop() } continue }
        p.vy += 0.17 * n; p.vx *= 0.992 ** n
        p.x += p.vx * n; p.y += p.vy * n; p.a += p.va * n
        const floor = FLOOR + 5 + (i % 5) * 3
        if (p.y > floor) {
          p.y = floor
          if (p.vy > 2.4) { p.vy *= -0.26; p.vx *= 0.5; p.va *= 0.5 } else p.down = 1
        }
      }
    },
    draw(ctx, lit) {
      for (const p of all) {
        const left = p.down ? 1 - p.down / 36 : 1
        if (p.down) glow(ctx, p.x, p.y, 15, lit, left * 0.5)
        const cos = Math.cos(p.a), sin = Math.sin(p.a), q = p.pts
        ctx.globalAlpha = left * 0.94
        ctx.fillStyle = p.color
        ctx.beginPath()
        for (let i = 0; i < 8; i += 2) ctx.lineTo(p.x + q[i] * cos - q[i + 1] * sin, p.y + q[i] * sin + q[i + 1] * cos)
        ctx.fill()
        ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 0.9
        ctx.beginPath(); ctx.moveTo(p.x + q[0] * cos - q[1] * sin, p.y + q[0] * sin + q[1] * cos); ctx.lineTo(p.x + q[2] * cos - q[3] * sin, p.y + q[2] * sin + q[3] * cos); ctx.stroke()
      }
      ctx.globalAlpha = 1
    },
  }
}

/* ── Ball ────────────────────────────────────────── */
const paintBall = (g) => {
  g.translate(10, 10)
  g.fillStyle = 'rgba(14,6,26,0.7)'; g.beginPath(); g.arc(0, 0, 8.6, 0, 7); g.fill()
  const l = g.createRadialGradient(-2.2, -2.6, 0.4, 0, 0, 7.2)
  l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#fffaf0'); l.addColorStop(0.82, '#ffe3a6'); l.addColorStop(1, '#ffb347')
  g.fillStyle = l; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill()
}
// The trail is as long and as hot as the ball is fast.
export function drawTrail(ctx, trail, fast) {
  const n = trail.length - 1
  if (n < 1) return
  // One long wedge, laid around the way the ball came.
  const wedge = (wide) => {
    ctx.beginPath()
    for (let k = 0; k <= n * 2 + 1; k++) {
      const back = k > n, i = back ? n * 2 + 1 - k : k, p = trail[Math.max(0, i - 1)], q = trail[Math.min(n, i + 1)], far = Math.hypot(q.x - p.x, q.y - p.y) || 1, w = (back ? -wide : wide) * (i / n) ** 0.8
      ctx.lineTo(trail[i].x - ((q.y - p.y) / far) * w, trail[i].y + ((q.x - p.x) / far) * w)
    }
    ctx.fill()
  }
  const [a, z] = [trail[0], trail[n]], fade = ctx.createLinearGradient(a.x, a.y, z.x, z.y), hot = fast > 0.75 ? '255,138,74' : '255,180,92'
  fade.addColorStop(0, `rgba(${hot},0)`); fade.addColorStop(1, `rgba(${hot},${0.35 + fast * 0.4})`)
  ctx.fillStyle = fade; wedge(6)
  const core = ctx.createLinearGradient(a.x, a.y, z.x, z.y)
  core.addColorStop(0, 'rgba(255,244,216,0)'); core.addColorStop(0.4, 'rgba(255,244,216,0)'); core.addColorStop(1, `rgba(255,244,216,${0.3 + fast * 0.5})`)
  ctx.fillStyle = core; wedge(2.4)
}
// `soft` is how flat it is just after a blow, 1 to 0.
export function drawBall(ctx, stamp, b, soft, slow, size = 1) {
  const speed = Math.hypot(b.vx, b.vy), long = 1 + Math.min(0.14, speed * 0.013) - soft * 0.3
  glow(ctx, b.x, b.y, 26, slow ? '#8fb4ff' : '#ffc46b', 0.75)
  ctx.save()
  ctx.translate(b.x, b.y)
  if (speed) ctx.rotate(Math.atan2(b.vy, b.vx))
  ctx.scale(long * size, (2 - long) * size)
  stamp(ctx, 'ball', -10, -10, 20, 20, paintBall)
  ctx.restore()
  if (!slow) return
  ctx.strokeStyle = '#bcd2ff'; ctx.lineWidth = 1.6; ctx.globalAlpha = 0.8
  ctx.beginPath(); ctx.arc(b.x, b.y, 12.5, 0, 7); ctx.stroke()
  ctx.globalAlpha = 1
}

/* ── Paddle ──────────────────────────────────────── */
const BRASS = ['#fff1c2', '#f0b445', '#b06f1c', '#6b3d10'], CAP = 18
const paintBar = (w, end) => (g) => {
  // `end`: -1 the left end, 1 the right end, 0 the middle that is drawn out.
  const from = end < 0 ? 0 : -20, to = end > 0 ? w : w + 20
  g.save()
  g.translate(0, 4)
  g.fillStyle = '#140a1c'; box(g, from, -1.6, to - from, PADDLE_H + 3.2, 8.6); g.fill()
  g.fillStyle = down(g, 0, PADDLE_H, ...BRASS); box(g, from + 1.6 * (end < 0), 0, to - from - 1.6 * (end !== 0), PADDLE_H, 7); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.8)'; box(g, from + (end < 0 ? 7 : 0), 1.5, to - from - (end !== 0 ? 7 : 0), 2, 1); g.fill()
  g.fillStyle = 'rgba(40,16,4,0.55)'; box(g, from + (end < 0 ? CAP - 2 : 0), 6, to - from - (end !== 0 ? CAP - 2 : 0), 4.4, end ? 2 : 0); g.fill()
  if (end) { g.fillStyle = 'rgba(70,30,6,0.55)'; g.fillRect(end < 0 ? CAP - 3.4 : 2, 0, 1.4, PADDLE_H) }
  g.restore()
}
const paintGun = (g) => {
  g.fillStyle = 'rgba(8,4,18,0.8)'; box(g, 0, 0, 10, 13, 3); g.fill()
  g.fillStyle = down(g, 1, 11, '#e2fbff', '#3fc6ee', '#12698c'); box(g, 1.4, 1.4, 7.2, 11.6, 2); g.fill()
}
// `at` is the look of it: where it stands, how far it gives way, how it tilts,
// and the spot the ball struck.
export function drawPaddle(ctx, stamp, p, at, { laser, lit }) {
  const w = at.w, mid = p.x + p.w / 2
  ctx.fillStyle = 'rgba(0,0,0,0.3)'
  ctx.beginPath(); ctx.ellipse(mid, FLOOR + 9, w * 0.5, 4.5, 0, 0, 7); ctx.fill()
  ctx.save()
  ctx.translate(mid, PADDLE_Y + PADDLE_H / 2 + at.y)
  ctx.rotate(at.tilt)
  glow(ctx, 0, 4, w * 0.62, laser ? '#5fdcff' : '#ffb84d', 0.34)
  ctx.translate(-w / 2, -PADDLE_H / 2 - 4)
  if (laser) { stamp(ctx, 'gun', 5, -5, 10, 13, paintGun); stamp(ctx, 'gun', w - 15, -5, 10, 13, paintGun) }
  ctx.save()
  ctx.beginPath(); ctx.rect(CAP - 0.5, 0, w - CAP * 2 + 1, PADDLE_H + 8); ctx.clip()
  for (let x = CAP - 0.5; x < w - CAP; x += 38) stamp(ctx, 'bar0', x, 0, 40, PADDLE_H + 8, paintBar(40, 0))
  ctx.restore()
  stamp(ctx, 'bar-1', 0, 0, CAP, PADDLE_H + 8, paintBar(CAP, -1))
  stamp(ctx, 'bar1', w - CAP, 0, CAP, PADDLE_H + 8, paintBar(CAP, 1))
  // The line of light in the brass: dark at rest, lit around the spot.
  const inner = w - CAP * 2 + 4
  ctx.save()
  ctx.beginPath(); ctx.rect(CAP - 2, 10, inner, 4.4); ctx.clip()
  ctx.globalAlpha = 0.5; ctx.fillStyle = lit; ctx.fillRect(CAP - 2, 11.6, inner, 1.2); ctx.globalAlpha = 1
  if (at.spot > 0) glow(ctx, w / 2 + at.hit * (w / 2 - CAP), 12, 20 + (1 - at.spot) * 60, '#fff2c8', at.spot * 2)
  ctx.restore()
  if (at.spot > 0) {
    const x = w / 2 + at.hit * w / 2
    glow(ctx, x, 4, 30, '#ffe9b0', at.spot * 0.9)
    ctx.globalAlpha = at.spot; ctx.fillStyle = '#ffffff'
    box(ctx, x - 7, 2.6, 14, 3, 1.5); ctx.fill()
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

/* ── What falls down ─────────────────────────────── */
// Told apart by their shape first: three pearls, a double arrow, a bolt, an
// hourglass, a heart and a cut stone. All in a circle of radius 1.
const poly = (g, ...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath() }
const SHAPES = {
  multi: (g) => { g.beginPath(); for (const [x, y] of [[0, -0.46], [-0.5, 0.4], [0.5, 0.4]]) { g.moveTo(x + 0.44, y); g.arc(x, y, 0.44, 0, 7) } },
  wide: (g) => poly(g, -1.12, 0, -0.52, -0.6, -0.52, -0.24, 0.52, -0.24, 0.52, -0.6, 1.12, 0, 0.52, 0.6, 0.52, 0.24, -0.52, 0.24, -0.52, 0.6),
  laser: (g) => poly(g, 0.3, -1.05, -0.62, 0.16, -0.08, 0.16, -0.32, 1.05, 0.64, -0.26, 0.1, -0.26),
  slow: (g) => poly(g, -0.68, -0.95, 0.68, -0.95, 0.68, -0.7, 0.14, 0, 0.68, 0.7, 0.68, 0.95, -0.68, 0.95, -0.68, 0.7, -0.14, 0, -0.68, -0.7),
  life: (g) => { g.beginPath(); g.moveTo(0, 0.92); g.bezierCurveTo(-1.5, -0.1, -0.86, -1.16, 0, -0.44); g.bezierCurveTo(0.86, -1.16, 1.5, -0.1, 0, 0.92); g.closePath() },
  points: (g) => poly(g, -0.52, -0.72, 0.52, -0.72, 0.98, -0.16, 0, 0.92, -0.98, -0.16),
}
export const GIFTS = {
  multi:  { say: 'Three balls', color: '#fff6e0', deep: '#c9a56a' },
  wide:   { say: 'Wide paddle', color: '#a5f07c', deep: '#3f8f2c' },
  laser:  { say: 'Laser', color: '#7ce6ff', deep: '#1c86b4' },
  slow:   { say: 'Slow ball', color: '#b9c8ff', deep: '#4d62c4' },
  life:   { say: 'One more life', color: '#ff7088', deep: '#b01c40' },
  points: { say: '+500', color: '#ffd95e', deep: '#b8790f' },
}
const paintGift = (type) => (g) => {
  const { color, deep } = GIFTS[type], shape = SHAPES[type]
  g.translate(20, 20); g.scale(13, 13)
  g.lineJoin = 'round'
  shape(g); g.strokeStyle = 'rgba(10,5,24,0.9)'; g.lineWidth = 0.5; g.stroke()
  g.fillStyle = down(g, -1, 2, '#ffffff', color, deep); shape(g); g.fill()
  g.save(); shape(g); g.clip()
  g.fillStyle = 'rgba(255,255,255,0.4)'
  if (type === 'points') { poly(g, -0.98, -0.16, 0.98, -0.16, 0.5, -0.72, -0.5, -0.72); g.fill(); g.fillStyle = 'rgba(120,70,0,0.35)'; poly(g, 0.36, -0.16, 0.98, -0.16, 0, 0.92); g.fill() }
  if (type === 'slow') { g.fillStyle = 'rgba(20,30,90,0.55)'; poly(g, -0.46, -0.7, 0.46, -0.7, 0, -0.1); g.fill(); poly(g, -0.46, 0.7, 0.46, 0.7, 0, 0.24); g.fill() }
  g.restore()
  shape(g); g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 0.1; g.stroke()
}
export function drawGift(ctx, stamp, q, dot, still) {
  const k = Math.max(1, (13.5 * dot) / 13), swing = still ? 0 : Math.sin(q.t * 0.09)
  glow(ctx, q.x, q.y, 30 * k, GIFTS[q.type].color, 0.5)
  ctx.save()
  ctx.translate(q.x, q.y); ctx.rotate(swing * 0.16); ctx.scale(k, k)
  stamp(ctx, q.type, -20, -20, 40, 40, paintGift(q.type))
  ctx.restore()
}

/* ── Stars at the end of a level ─────────────────── */
export function drawStar(ctx, x, y, r, full) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, s = i % 2 ? r * 0.5 : r; ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s) }
  ctx.closePath()
  ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.3
  ctx.strokeStyle = 'rgba(10,6,24,0.75)'; ctx.stroke()
  ctx.fillStyle = full ? '#ffcf52' : 'rgba(22,16,44,0.9)'; ctx.fill()
  ctx.lineWidth = r * 0.09
  ctx.strokeStyle = full ? '#fff3c4' : 'rgba(255,255,255,0.5)'; ctx.stroke()
}
