// What moves on the table: ball, flippers, bumpers, targets, rubbers, plunger,
// the drums of the score, and lamps that are lit. Pictures are kept as sprites.
import { glow } from '../../../components/arcade/canvasArt'
import { put, sprite } from '../../../components/arcade/sprite'
import { BALL_R, BUMPERS, FLIPPERS, H, REST, SLINGS, TARGETS, W, aimOf } from './rules.js'
import { COLOURS, DIAL, LANES, SCORE, STARS, TROUGH, arrowShape, starShape } from './table.js'

const TAU = Math.PI * 2, { cream, red, wine, pale, gold } = COLOURS
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const radial = (g, x, y, r0, r1, stops, dx = 0, dy = 0) => { const s = g.createRadialGradient(x + dx, y + dy, r0, x, y, r1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }
const line = (g, y0, y1, stops) => { const s = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([at, c]) => s.addColorStop(at, c)); return s }

// Polished steel mirrors the lamp above, and the wood it rolls on below.
const steelBall = (floor) => (g) => {
  const r = BALL_R
  g.save(); disc(g, 0, 0, r); g.clip()
  g.fillStyle = line(g, -r, r, [[0, '#dfe5ec'], [0.4, '#ffffff'], [0.52, '#8b95a4'], [0.6, '#2a303b'], [0.78, floor], [1, '#f3e6cd']]); g.fillRect(-r, -r, r * 2, r * 2)
  g.fillStyle = 'rgba(28,34,44,0.55)'; g.beginPath(); g.ellipse(0, 1.8, r, 2.6, 0, 0, TAU); g.fill()
  g.fillStyle = radial(g, 0, 0, r * 0.55, r, [[0, 'rgba(10,14,22,0)'], [1, 'rgba(10,14,22,0.72)']]); g.fillRect(-r, -r, r * 2, r * 2)
  g.restore()
  g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(-3.1, -3.9, 2.7, 1.7, -0.7, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(16,18,26,0.85)'; g.lineWidth = 0.9; disc(g, 0, 0, r - 0.3); g.stroke()
}

const flipperShape = (g, len, grow) => { g.beginPath(); g.arc(0, 0, 9.4 + grow, Math.PI / 2 + 0.07, -Math.PI / 2 - 0.07); g.arc(len - 3, 0, 4.6 + grow, -Math.PI / 2 - 0.07, Math.PI / 2 + 0.07); g.closePath() }
function flipperArt(g) {
  const { len } = FLIPPERS[0]
  g.fillStyle = '#5c130a'; g.save(); g.translate(0.6, 1.6); flipperShape(g, len, 0.4); g.fill(); g.restore()
  g.fillStyle = red; flipperShape(g, len, 0); g.fill()
  g.fillStyle = line(g, -8, 8, [[0, '#fffaf0'], [0.55, '#f1e3c6'], [1, '#c9b089']]); flipperShape(g, len, -2.7); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, -5.2); g.lineTo(len - 7, -1.1); g.stroke()
  g.fillStyle = radial(g, 0, 0, 0.5, 6.4, [[0, '#ffe9ad'], [0.6, gold], [1, '#8f5a18']], -2, -2); disc(g, 0, 0, 6); g.fill()
  g.fillStyle = wine; starShape(g, 0, 0, 3.6); g.fill()
}

// The caps: a star on the line, the sun by day, the moon by night.
const capArt = (i, lit) => (g) => {
  const r = BUMPERS[i][2] - 4.6
  const base = [['#ffd982', gold, '#a8641c'], ['#ff8a5c', red, '#7d1c0d'], ['#5d82cf', '#27478b', '#0e1c40']][i]
  g.fillStyle = radial(g, 0, 0, 1, r, lit ? [[0, '#ffffff'], [0.55, base[0]], [1, base[1]]] : [[0, base[0]], [0.55, base[1]], [1, base[2]]], -r * 0.35, -r * 0.4); disc(g, 0, 0, r); g.fill()
  g.strokeStyle = lit ? '#fff' : 'rgba(255,240,205,0.75)'; g.lineWidth = 1.2; disc(g, 0, 0, r - 2.2); g.stroke()
  if (i === 0) { g.fillStyle = lit ? red : wine; starShape(g, 0, 0, r * 0.64); g.fill() }
  if (i === 1) { g.fillStyle = lit ? '#fffbe8' : '#ffd982'; starShape(g, 0, 0, r * 0.68, 12, 0.6); g.fill(); g.fillStyle = lit ? gold : red; disc(g, 0, 0, r * 0.27); g.fill() }
  if (i === 2) { g.save(); g.beginPath(); g.arc(-r * 0.06, 0, r * 0.56, 0, TAU); g.arc(r * 0.22, -r * 0.1, r * 0.44, 0, TAU, true); g.fillStyle = lit ? '#fff' : pale; g.fill('evenodd'); g.restore(); g.fillStyle = lit ? '#fff' : '#ffe9b8'; starShape(g, r * 0.26, -r * 0.08, r * 0.2, 4, 0.36); g.fill() }
  g.fillStyle = 'rgba(255,255,255,0.42)'; g.beginPath(); g.ellipse(-r * 0.34, -r * 0.5, r * 0.36, r * 0.17, -0.7, 0, TAU); g.fill()
}
const skirtArt = (r) => (g) => {
  g.fillStyle = radial(g, 0, 0, r * 0.5, r, [[0, '#8f8069'], [0.8, '#f6eedb'], [1, '#b7a788']]); disc(g, 0, 0, r); g.fill()
}
const ringArt = (r) => (g) => {
  g.lineWidth = 3.4; g.strokeStyle = '#4c5562'; disc(g, 0, 0, r - 2); g.stroke()
  const s = g.createLinearGradient(-r, -r, r, r); s.addColorStop(0, '#ffffff'); s.addColorStop(0.35, '#a4aebb'); s.addColorStop(0.6, '#6b7583'); s.addColorStop(1, '#e8edf3')
  g.lineWidth = 2.4; g.strokeStyle = s; disc(g, 0, 0, r - 2); g.stroke()
}

const digitArt = (d) => (g) => {
  g.fillStyle = '#f7ecd2'; g.fillRect(-CELL / 2, -SCORE.h / 2, CELL, SCORE.h)
  g.fillStyle = '#1d120c'; g.font = '800 21px Poppins, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(d, 0, 7.6)
}
export const DRUMS = 7
const CELL = SCORE.w / DRUMS

export default function makeParts() {
  let k = 0, art = null
  const ready = (ctx) => {
    const now = Number(ctx.canvas.dataset.k) || 1
    if (now === k) return
    k = now
    const size = BUMPERS[0][2] * 2 + 8
    art = {
      day: sprite(k, 24, 24, steelBall('#c98e4c')), night: sprite(k, 24, 24, steelBall('#3f5d9b')),
      shade: sprite(k, 34, 34, (g) => { g.fillStyle = radial(g, 0, 0, 3, 14, [[0, 'rgba(12,6,3,0.62)'], [0.55, 'rgba(12,6,3,0.42)'], [1, 'rgba(12,6,3,0)']]); disc(g, 0, 0, 14); g.fill() }),
      flipper: sprite(k, 176, 30, flipperArt),
      flipperShade: sprite(k, 176, 30, (g) => { g.fillStyle = 'rgba(10,5,2,0.42)'; flipperShape(g, FLIPPERS[0].len, 1); g.fill() }),
      cap: [0, 1, 2].map((i) => sprite(k, size, size, capArt(i, false))), capLit: [0, 1, 2].map((i) => sprite(k, size, size, capArt(i, true))),
      skirt: BUMPERS.map(([, , r]) => sprite(k, size, size, skirtArt(r))), ring: BUMPERS.map(([, , r]) => sprite(k, size, size, ringArt(r))),
      digits: Array.from({ length: 10 }, (_, d) => sprite(k, CELL, SCORE.h, digitArt(d))),
    }
  }

  return {
    ready,

    // Lamps shine through the wood: `on` from 0 to 1.
    dial(ctx, i, on) {
      if (on < 0.02) return
      const { x, y } = DIAL[i], day = x < W / 2 - 1
      glow(ctx, x, y, 26, day ? '#ff7a1a' : '#9cc4ff', on * 0.95)
      ctx.globalAlpha = on; ctx.fillStyle = day ? '#ffd23a' : '#d5e6ff'; disc(ctx, x, y, 6.2); ctx.fill(); ctx.fillStyle = '#ffffff'; disc(ctx, x - 0.8, y - 0.9, 3.1); ctx.fill(); ctx.globalAlpha = 1
    },
    star(ctx, i, on, size = 1) {
      if (on < 0.02) return
      const { x, y } = STARS[i]
      glow(ctx, x, y, 34 * size, '#ffd23f', on * 0.9)
      ctx.globalAlpha = on; ctx.fillStyle = '#fff6c9'; starShape(ctx, x, y, 10 * size); ctx.fill(); ctx.globalAlpha = 1
    },
    lane(ctx, i, on) {
      if (on < 0.02) return
      const { x, y, turn, day } = LANES[i]
      glow(ctx, x, y, 29, day ? '#ff5a1a' : '#66b4ff', on * 0.95)
      ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.globalAlpha = on
      ctx.fillStyle = day ? '#e8391a' : '#a9d2ff'; ctx.save(); ctx.scale(1.12, 1.12); arrowShape(ctx); ctx.fill(); ctx.restore()
      ctx.translate(0, 0.8); ctx.scale(0.72, 0.72); ctx.fillStyle = '#fffdf2'; arrowShape(ctx); ctx.fill(); ctx.restore()
    },

    // `up` is 1 when the target stands, 0 when it has dropped into the table.
    target(ctx, i, up, lit) {
      const { x, y, w, h } = TARGETS[i], tall = 9 * up
      if (up < 0.05) return
      ctx.fillStyle = 'rgba(12,6,3,0.4)'; ctx.beginPath(); ctx.roundRect(x + 4, y + 5, w, h + 4 * up, 3); ctx.fill()
      ctx.fillStyle = '#7d1c0d'; ctx.beginPath(); ctx.roundRect(x, y - tall * 0.4, w, h + tall * 0.75, 2.5); ctx.fill()
      ctx.fillStyle = lit ? '#fff' : red; ctx.beginPath(); ctx.roundRect(x + 0.8, y + h * 0.2, w - 1.6, h * 0.9, 2); ctx.fill()
      ctx.fillStyle = cream; ctx.fillRect(x + w / 2 - 5, y + h * 0.2, 10, h * 0.9)
      ctx.fillStyle = '#fff6df'; ctx.beginPath(); ctx.roundRect(x, y - tall * 0.4, w, 4.4, 2); ctx.fill()
    },

    // The band bends in under the ball and throws it out again.
    sling(ctx, i, bend, lit) {
      const [x1, y1, x2, y2] = SLINGS[i], far = Math.hypot(x2 - x1, y2 - y1), s = i ? 1 : -1
      const nx = (s * (y2 - y1) / far) * (i ? -1 : -1), ny = -Math.abs(x2 - x1) / far
      const cx = (x1 + x2) / 2 - nx * bend * 2, cy = (y1 + y2) / 2 + ny * bend * 2
      if (lit > 0.02) glow(ctx, x1 + (i ? -22 : 22), 496, 58, i ? '#7fb2ff' : '#ff8a4a', lit * 0.9)
      ctx.lineCap = 'round'
      for (const [dx, dy, colour, width] of [[3, 5, 'rgba(12,6,3,0.4)', 6], [0, 0, '#3d2c22', 6.4], [0, 0, '#f3ead6', 4.6], [-0.7, -1, '#ffffff', 1.4]]) {
        ctx.strokeStyle = colour; ctx.lineWidth = width
        ctx.beginPath(); ctx.moveTo(x1 + dx, y1 + dy); ctx.quadraticCurveTo(cx + dx, cy + dy, x2 + dx, y2 + dy); ctx.stroke()
      }
    },

    // `down`: the ring that pulls the ball off is drawn in. `lit`: its lamp.
    bumper(ctx, i, down, lit) {
      const [x, y] = BUMPERS[i]
      if (lit > 0.02) glow(ctx, x, y, 74, ['#ffd98a', '#ff9a5c', '#8fbcff'][i], lit)
      put(ctx, art.skirt[i], x, y)
      const s = art.ring[i], q = s.w * (1 - down * 0.17)
      ctx.drawImage(s.img, x - q / 2, y - q / 2 + down, q, q)
      put(ctx, art.cap[i], x, y - 1)
      if (lit > 0.02) { ctx.globalAlpha = Math.min(1, lit * 1.3); put(ctx, art.capLit[i], x, y - 1); ctx.globalAlpha = 1 }
    },

    // `dead` is 1 while the machine is tilted: they lie flat and let everything by.
    flipper(ctx, i, at, dead) {
      const { x, y } = FLIPPERS[i], flip = i ? -1 : 1
      const turned = (s, dx, dy) => { ctx.save(); ctx.translate(x + dx, y + dy); ctx.rotate(at); if (flip < 0) ctx.scale(1, -1); ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore() }
      if (dead < 0.5) turned(art.flipperShade, 3.5, 7)
      turned(art.flipper, 0, 0)
      if (dead > 0) { ctx.globalAlpha = dead * 0.62; ctx.fillStyle = '#0b0605'; ctx.save(); ctx.translate(x, y); ctx.rotate(at); flipperShape(ctx, FLIPPERS[i].len, 0.5); ctx.fill(); ctx.restore(); ctx.globalAlpha = 1 }
    },

    ballShade(ctx, x, y) { put(ctx, art.shade, x + 3.6, y + 6.4) },
    ball(ctx, x, y, size = 1) {
      const by = Math.max(0, Math.min(1, (x - W / 2 + 22) / 44)) // over the line it mirrors both sides
      const one = (s, alpha) => { if (alpha <= 0) return; ctx.globalAlpha = alpha; ctx.drawImage(s.img, x - (s.w * size) / 2, y - (s.h * size) / 2, s.w * size, s.h * size) }
      one(art.day, 1); one(art.night, by)
      ctx.globalAlpha = 1
    },
    streak(ctx, b) {
      const v = Math.hypot(b.vx, b.vy)
      if (v < 9) return
      const far = Math.min(34, (v - 7) * 1.9), ux = b.vx / v, uy = b.vy / v
      const s = ctx.createLinearGradient(b.x, b.y, b.x - ux * far, b.y - uy * far)
      s.addColorStop(0, 'rgba(255,255,255,0.5)'); s.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.strokeStyle = s; ctx.lineWidth = BALL_R * 1.5; ctx.lineCap = 'butt'
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - ux * far, b.y - uy * far); ctx.stroke()
    },

    // The lamp in the throat: as long as it is lit, a lost ball comes back.
    saver(ctx, on) {
      const x = W / 2, y = 655
      ctx.fillStyle = '#1b0f0a'; disc(ctx, x, y, 14.5); ctx.fill()
      ctx.fillStyle = '#54290f'; disc(ctx, x, y, 12); ctx.fill()
      if (on > 0.02) { glow(ctx, x, y, 40, '#ff9d2e', on * 0.8); ctx.globalAlpha = on; ctx.fillStyle = '#ffc45a'; disc(ctx, x, y, 12); ctx.fill(); ctx.globalAlpha = 1 }
      ctx.strokeStyle = ctx.fillStyle = on > 0.4 ? '#5a2205' : '#9a5a2c'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.arc(x, y, 6, -0.9, Math.PI * 1.25); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(x - 0.4, y - 7.4); ctx.lineTo(x + 7.6, y - 8.6); ctx.lineTo(x + 5.4, y - 0.8); ctx.fill()
    },
    // The balls that are still to come, in their trough.
    trough(ctx, n, roll) {
      for (let i = 0; i < n; i++) {
        const x = TROUGH.x + TROUGH.w - 8 - (i + roll) * 12.4, s = art.day
        if (x < TROUGH.x + 4) continue
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; disc(ctx, x + 1, TROUGH.y + 2.4, 6); ctx.fill()
        ctx.drawImage(s.img, x - 8, TROUGH.y - 8, 16, 16)
      }
    },

    // Head, rod and spring; between the rail and the slot they run under the plate.
    plunger(ctx, pull, waits, calm) {
      const far = pull * 0.8, head = REST.y + BALL_R + 2 + far, x = REST.x
      ctx.save()
      ctx.beginPath(); ctx.rect(x - 14, 530, 28, 36); ctx.rect(x - 8, 585, 16, 108); ctx.clip()
      ctx.fillStyle = '#c5ccd6'; ctx.fillRect(x - 2.4, head, 4.8, 200); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1.6, head, 1.3, 200)
      const top = 588 + far * 1.4, n = 9
      for (const [colour, width, dy] of [['#20242c', 3.6, 1.2], ['#d7dde6', 2.2, 0]]) {
        ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.beginPath()
        for (let i = 0; i <= n * 2; i++) ctx.lineTo(x + (i % 2 ? 6.4 : -6.4), top + (i * (694 - top)) / (n * 2) + dy)
        ctx.stroke()
      }
      ctx.fillStyle = '#5c130a'; ctx.beginPath(); ctx.roundRect(x - 9, head + 1.5, 18, 9, 3); ctx.fill()
      ctx.fillStyle = red; ctx.beginPath(); ctx.roundRect(x - 9, head, 18, 8, 3); ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillRect(x - 6, head + 1.4, 12, 1.4)
      ctx.restore()
      // the knob in front of the machine
      const ky = H + 19 + far * 0.7
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; disc(ctx, x + 2, ky + 4, 11); ctx.fill()
      ctx.fillStyle = radial(ctx, x, ky, 1, 11, [[0, '#ff9a7a'], [0.5, red], [1, '#6d160b']], -3, -4); disc(ctx, x, ky, 10.5); ctx.fill()
      // how hard: nine lamps in the side wall, dark as long as it is only a click
      const full = aimOf(pull)
      for (let i = 0; i < 9; i++) {
        const y = 553 - i * 15, on = full > i / 9 + 0.01, hue = i > 6 ? '#ff5b3a' : i > 3 ? '#ffc23d' : '#bfe08a'
        if (on && !calm) glow(ctx, W - 12, y, 15, hue, 0.8)
        ctx.fillStyle = on ? hue : waits ? '#5a3c28' : '#331f14'; disc(ctx, W - 12, y, 4); ctx.fill()
        if (on) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; disc(ctx, W - 13, y - 1.2, 1.4); ctx.fill() }
      }
    },

    // Seven drums with the numbers 0 to 9 on them. `at` is how far each is turned.
    drums(ctx, at, shine) {
      ctx.save()
      ctx.beginPath(); ctx.rect(SCORE.x, SCORE.y, SCORE.w, SCORE.h); ctx.clip()
      for (let i = 0; i < DRUMS; i++) {
        const x = SCORE.x + CELL * (i + 0.5), n = Math.floor(at[i]), part = at[i] - n, y = SCORE.y + SCORE.h / 2 - part * SCORE.h
        put(ctx, art.digits[((n % 10) + 10) % 10], x, y)
        if (part > 0.001) put(ctx, art.digits[(((n + 1) % 10) + 10) % 10], x, y + SCORE.h)
      }
      if (shine) { ctx.globalAlpha = shine * 0.34; ctx.fillStyle = gold; ctx.fillRect(SCORE.x, SCORE.y, SCORE.w, SCORE.h); ctx.globalAlpha = 1 }
      ctx.fillStyle = line(ctx, SCORE.y, SCORE.y + SCORE.h, [[0, 'rgba(24,12,6,0.62)'], [0.24, 'rgba(24,12,6,0.03)'], [0.45, 'rgba(255,255,255,0.25)'], [0.76, 'rgba(24,12,6,0.04)'], [1, 'rgba(24,12,6,0.66)']]); ctx.fillRect(SCORE.x, SCORE.y, SCORE.w, SCORE.h)
      ctx.fillStyle = '#1a0f09'; for (let i = 1; i < DRUMS; i++) ctx.fillRect(SCORE.x + CELL * i - 0.7, SCORE.y, 1.4, SCORE.h)
      ctx.restore()
    },

    // The pane over it all mirrors the lamp of the café.
    glass(ctx) {
      ctx.save()
      ctx.beginPath(); ctx.rect(4, -10, W - 8, H + 18); ctx.clip()
      for (const [x, w, a] of [[-40, 110, 0.085], [96, 26, 0.06]]) {
        const s = ctx.createLinearGradient(0, -10, 0, 430); s.addColorStop(0, `rgba(255,246,226,${a})`); s.addColorStop(1, 'rgba(255,246,226,0)')
        ctx.fillStyle = s; ctx.beginPath(); ctx.moveTo(x + 260, -10); ctx.lineTo(x + 260 + w, -10); ctx.lineTo(x - 20 + w, 430); ctx.lineTo(x - 20, 430); ctx.fill()
      }
      ctx.restore()
    },
  }
}
