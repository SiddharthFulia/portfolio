// The lane under the hands of the player: drag, keys, loop, picture and sound.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, onMode, onShow, onWon, onAgain }
//   board.begin()  a new round · board.toggle()  pause, go on
//
// modes: playing, paused, won (the round is over)
import { glow, say, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { DAY, IN, LANTERNS, overhead, paintCourse } from './course.js'
import { BALL_R, H, HOLES, HOLE_R, MAX_POWER, W, called, newRound, parSoFar, rolls, shoot, step, windOf } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2, REACH = 8 // units of drag for one unit of power
const near = (v, to, by) => (Math.abs(to - v) < 0.004 ? to : v + (to - v) * Math.min(1, by))
const over = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.2 * u ** 3 + 1.2 * u ** 2 }

// Points on the ball, to see it roll: a band round it and two dots.
const marks = () => [
  ...Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * TAU; return [Math.cos(a), Math.sin(a) * 0.34, Math.sin(a) * 0.94, 0] }),
  [0, 0.94, -0.34, 1], [0, -0.94, 0.34, 1],
]

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), due = fixedSteps()
  const view = stageCanvas(canvas, W, H, { box: [9, 9, W - 18, H - 18], turn: true, redraw: () => draw(1) })
  const roll = sfx.going({ filterFreq: 260, filterQ: 0.5 }), shadows = {}
  const keys = { left: 0, right: 0, up: 0, down: 0 }
  let s, look, mode = 'playing', last = 0, ended = 0, raf = 0, shown = ''
  let aim = null // { a, p, by: 'hand' | 'keys', from, id }
  let finger = null, snap = null

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const hole = () => HOLES[s.i], day = () => DAY[s.i]
  const arrive = () => {
    Object.assign(look, { trail: [], groove: [], sign: { t: 0, title: hole().name, text: `Hole ${s.i + 1}, par ${hole().par}`, life: 150, lifts: true, up: 0 }, swing: null, drop: { t: 0, high: 1 }, sink: null, flag: 0, ripples: [], cup: null, wait: 0 })
    aim = null
  }
  const begin = () => {
    s = newRound(host.current.cfg)
    look = { t: 0, marks: marks(), slide: 1, leaves: Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * W, y: Math.random() * H, a: i, s: 0.7 + (i % 4) * 0.2 })), gull: 300, touched: false, took: 0 }
    arrive()
    feel.clear()
    mode = ''
    setMode('playing')
    show()
  }
  const show = () => {
    const ui = { i: s.i, strokes: s.strokes, total: s.total, holed: s.holed, sum: parSoFar(s), card: s.card, touched: look.touched }
    const text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const pic = (x, y) => view.place(x, y)

  /* ── What happened: seen and heard ───────────────── */
  const on = {
    wood(x, y, into, nx, ny) {
      const f = into / 13
      strike('wood', 0.12 + f); if (f > 0.5) sfx.buzz(10)
      const n = Math.min(12, Math.round(into * 1.1)), [px, py] = pic(x, y), a = Math.atan2(ny, nx) - (view.turned ? Math.PI / 2 : 0)
      if (into > 1.2) feel.sparks(px, py, { color: ['#f3d49b', '#b98046', '#8dd37a'], n, speed: 0.8 + into * 0.16, size: 1.6, life: 22, fall: 0, dir: a, wide: 2.2 })
      if (into > 7) feel.knock(Math.min(1, into / 18))
    },
    stone(x, y, into, nx, ny) {
      strike('stone', 0.2 + into / 12); if (into > 6) sfx.buzz(12)
      const [px, py] = pic(x, y), a = Math.atan2(ny, nx) - (view.turned ? Math.PI / 2 : 0)
      feel.sparks(px, py, { color: ['#e7e8ec', '#a3a7b2', '#ffe9a8'], n: Math.min(14, 3 + into), speed: 1 + into * 0.18, size: 1.5, life: 18, fall: 0, dir: a, wide: 2 })
      if (into > 7) feel.knock(Math.min(1.2, into / 15))
    },
    water(x, y, more) {
      sfx.noise({ dur: 0.36, gain: 0.13, filterFreq: 1700, sweep: -1300 }); sfx.noise({ dur: 0.5, gain: 0.05, filterFreq: 3400, sweep: -1500, filter: 'bandpass', delay: 0.05 })
      sfx.beep({ freq: 190, type: 'sine', dur: 0.12, gain: 0.12, sweep: 330, delay: 0.09 }); sfx.beep({ freq: 260, type: 'sine', dur: 0.1, gain: 0.08, sweep: 420, delay: 0.24 })
      sfx.buzz(35)
      const [px, py] = pic(x, y)
      feel.sparks(px, py, { color: ['#ffffff', '#c9f4fb', '#7cd3e6'], n: 30, speed: 3.4, size: 2.2, life: 30, fall: 0.05 })
      for (let i = 0; i < 3; i++) look.ripples.push({ x, y, t: -i * 9 })
      look.sink = { x, y, t: 0 }
      look.drop = { t: -34, high: 1 }; look.trail = []
      feel.say(px, py - 18, more ? `+${more} ${more === 1 ? 'stroke' : 'strokes'}` : 'No penalty', { color: '#dff8ff', size: Math.max(16, 14 * view.dot), life: 70 })
    },
    fast() {
      const [px, py] = pic(...s.cup)
      strike('wood', 0.3, { size: 0.6 }); feel.ring(px, py, { color: '#ffffff', r: 22, life: 16, width: 2 })
      feel.say(px, py - 34, 'Too fast', { color: '#ffffff', size: Math.max(15, 13 * view.dot), life: 50 })
    },
    cup(strokes, came) {
      const [px, py] = pic(...s.cup), under = strokes - hole().par, ace = strokes === 1
      look.cup = { ...came, t: 0 }; look.trail = []
      ;[0, 0.07, 0.13, 0.18].forEach((delay, i) => strike('wood', 0.5 - i * 0.1, { size: 0.62 + i * 0.05, delay }))
      strike('felt', 0.7, { delay: 0.2 }); sfx.buzz(30)
      const tune = ace ? [523, 659, 784, 1046.5, 1318.5, 1568] : under < 0 ? [659, 784, 1046.5, 1318.5] : under === 0 ? [587, 784, 988] : [494, 587]
      tune.forEach((at, i) => strike('bell', 0.7, { at, delay: 0.3 + i * 0.1 }))
      const n = ace ? 60 : under < 0 ? 36 : under === 0 ? 20 : 0
      if (n) { feel.sparks(px, py, { color: ['#ffd34d', '#ffffff', '#ff7a5c', '#6fd3e6'], n, speed: ace ? 5 : 3.4, size: 2.6, life: 44, fall: 0.02 }); feel.ring(px, py, { color: '#ffe08a', r: ace ? 120 : 64, life: 28, width: 4 }) }
      look.sign = { t: 0, title: called(strokes, hole().par), text: `${strokes} ${strokes === 1 ? 'stroke' : 'strokes'}, par ${hole().par}`, life: 400, good: under <= 0 }
    },
    next() {
      if (!calm.matches && canvas.width) {
        snap ??= document.createElement('canvas'); snap.width = canvas.width; snap.height = canvas.height
        snap.getContext('2d').drawImage(canvas, 0, 0); look.slide = 0
      }
      sfx.noise({ dur: 0.5, gain: 0.035, filterFreq: 500, sweep: 900, filter: 'bandpass' })
      arrive()
    },
    over() { ended = last; if (s.won) sfx.win(); if (s.won) host.current.onWon((look.took * 1000) / 60); setMode('won') },
  }
  const tell = (what, ...more) => on[what](...more)

  const hit = (x, y) => {
    const { x: bx, y: by } = s.ball, power = shoot(s, x, y)
    if (!power) return false
    const f = power / MAX_POWER
    strike('steel', 0.1 + f * 0.35, { size: 1.5 }); strike('wood', 0.25 + f * 0.6, { size: 0.8 }); sfx.buzz(8 + f * 16)
    look.swing = { x: bx, y: by, a: Math.atan2(y, x), f, t: 0 }
    look.trail = [{ x: bx, y: by, t: look.t }]
    if (f > 0.6) { const [px, py] = pic(bx, by); feel.sparks(px, py, { color: ['#bfe9a0', '#7fc874'], n: Math.round(f * 9), speed: 1.6, size: 1.4, life: 20, fall: 0, dir: Math.atan2(-y, -x) - (view.turned ? Math.PI / 2 : 0), wide: 1.6 }) }
    return true
  }

  /* ── One frame ───────────────────────────────────── */
  // Turns the ball by the way it has gone: what is on top moves on with it.
  const turn = (dx, dy) => {
    const far = Math.hypot(dx, dy)
    if (far < 0.001) return
    const ux = dx / far, uy = dy / far, c = Math.cos(far / BALL_R), d = Math.sin(far / BALL_R)
    for (const m of look.marks) { const along = m[0] * ux + m[1] * uy, z = m[2], now = along * c + z * d; m[2] = z * c - along * d; m[0] += (now - along) * ux; m[1] += (now - along) * uy }
  }
  const move = (n) => {
    look.t += n
    const { ball } = s
    if (look.slide < 1) look.slide = Math.min(1, look.slide + n / 46)
    look.sign.t += n
    if (look.sign.lifts && (aim || look.sign.up)) look.sign.up = Math.min(1, look.sign.up + n / 15) // out of the way of who aims
    if (look.drop.high) { look.drop.t += n; if (look.drop.t > 20) look.drop.high = 0 }
    if (look.swing && (look.swing.t += n) > 34) look.swing = null
    if (look.sink && (look.sink.t += n) > 40) look.sink = null
    if (look.cup) look.cup.t += n
    look.ripples = look.ripples.filter((r) => (r.t += n) < 60)
    // The pin is lifted out for a ball that comes close.
    const dx = ball.x - s.cup[0], dy = ball.y - s.cup[1]
    look.flag = near(look.flag, s.holed || Math.hypot(dx, dy) < 78 ? 1 : 0, 0.13 * n)
    const wind = windOf(s)
    for (const l of look.leaves) {
      const vx = (wind ? wind[0] : 0) * 62, vy = (wind ? wind[1] : 0) * 62
      l.x += (vx + Math.sin(look.t * 0.03 + l.a) * 0.4) * l.s * n; l.y += (vy + Math.cos(look.t * 0.024 + l.a * 2) * 0.35) * l.s * n
      l.x = ((l.x + 30) % (W + 60) + W + 60) % (W + 60) - 30; l.y = ((l.y + 30) % (H + 60) + H + 60) % (H + 60) - 30
    }
    look.gull += n; if (look.gull > 1500) look.gull = 0
    const keyed = (keys.left || keys.right || keys.up || keys.down) && !s.holed && !rolls(s)
    if (keyed && mode === 'playing') {
      startKeys()
      const side = keys.right - keys.left, up = keys.up - keys.down
      if (side) { keys.held = Math.min(1, (keys.held || 0) + 0.018 * n); aim.a += side * (0.007 + keys.held * 0.036) * n } else keys.held = 0
      if (up) { const was = Math.round(aim.p); aim.p = Math.max(1, Math.min(MAX_POWER, aim.p + up * 0.17 * n)); if (Math.round(aim.p) !== was) sfx.tick() }
    }
    if (finger && !aim && !s.holed && !rolls(s) && mode === 'playing') aim = { by: 'hand', from: finger.at, a: 0, p: 0 }
  }
  const startKeys = () => { if (aim?.by === 'keys') return; const [cx, cy] = s.cup; aim = { by: 'keys', a: Math.atan2(cy - s.ball.y, cx - s.ball.x), p: aim?.p || 8 }; look.touched = true }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), steps = due(now)
    last = now
    if (mode === 'paused' || !gone) { roll.to(0); return }
    s.cfg = host.current.cfg
    const free = feel.steps(gone), { ball } = s
    if (mode === 'playing' && look.touched) look.took += gone // the time of the round, from the first stroke on
    if (mode === 'playing' && free) for (let i = 0; i < steps; i++) {
      const x = ball.x, y = ball.y, was = s.i, strokes = s.strokes
      ball.px = x; ball.py = y
      step(s, tell)
      if (s.i !== was || s.strokes !== strokes || s.holed) { s.ball.px = s.ball.x; s.ball.py = s.ball.y; break }
      turn(ball.x - x, ball.y - y)
      const end = look.trail.at(-1)
      if (end && Math.hypot(ball.x - end.x, ball.y - end.y) > 5) { look.trail.push({ x: ball.x, y: ball.y, t: look.t }); if (look.trail.length > 160) look.trail.shift() }
      if (ball.sand && rolls(s)) { const g = look.groove.at(-1); if (!g || Math.hypot(ball.x - g.x, ball.y - g.y) > 2.4) { look.groove.push({ x: ball.x, y: ball.y, go: !!g && Math.hypot(ball.x - g.x, ball.y - g.y) < 14 }); if (look.groove.length > 400) look.groove.shift() } }
    }
    const v = mode === 'playing' && !s.holed ? Math.hypot(s.ball.vx, s.ball.vy) : 0
    if (s.ball.sand && v > 1 && Math.random() < v * 0.12) { const [px, py] = pic(s.ball.x, s.ball.y); feel.sparks(px, py, { color: ['#f7e2b2', '#d3a761'], n: 2, speed: 1 + v * 0.2, size: 1.4, life: 16, fall: 0 }) }
    roll.to(v < 0.12 ? 0 : s.ball.sand ? Math.min(0.12, 0.02 + v * 0.012) : Math.min(0.05, v * 0.0042), s.ball.sand ? 2300 : 180 + v * 24)
    move(gone)
    draw(free ? due.part : 1)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const drawWater = () => {
    for (const w of hole().water) {
      ctx.save(); ctx.beginPath(); ctx.rect(w.x, w.y, w.w, w.h); ctx.clip()
      // light on the ripples, two nets that slide over each other
      const net = view.tile('net', 90, 90, (g) => {
        g.lineCap = 'round'; g.strokeStyle = 'rgba(226,252,248,0.75)'
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const [ox, oy] of [[0, 0], [90, 0], [0, 90], [-90, 0], [0, -90]]) {
          const x = i * 30 + ((j * 13 + i * 7) % 11) + ox, y = j * 30 + ((i * 17 + j * 5) % 13) + oy
          g.lineWidth = 0.8 + ((i + j * 2) % 3) * 0.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 13, y - 8, x + 27, y + 3); g.quadraticCurveTo(x + 22, y + 16, x + 29, y + 27); g.stroke()
        }
      })
      const t = calm.matches ? 0 : look.t
      ctx.globalCompositeOperation = 'lighter'
      for (const [dx, dy, a] of [[t * 0.13, Math.sin(t * 0.011) * 9, 0.16], [-t * 0.09 + 40, t * 0.05 + 20, 0.12]]) {
        ctx.save(); ctx.globalAlpha = a * (day().lanterns ? 0.6 : 1); ctx.translate(dx % 90, dy % 90); ctx.fillStyle = net; ctx.fillRect(w.x - 100, w.y - 100, w.w + 200, w.h + 200); ctx.restore()
      }
      ctx.globalCompositeOperation = 'source-over'
      for (const r of look.ripples) {
        if (r.t < 0) continue
        const q = r.t / 60
        ctx.globalAlpha = (1 - q) * 0.85; ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 2.2 * (1 - q) + 0.4
        ctx.beginPath(); ctx.arc(r.x, r.y, 6 + 46 * (1 - (1 - q) ** 2), 0, TAU); ctx.stroke(); ctx.globalAlpha = 1
      }
      ctx.restore()
    }
    if (look.sink) { const q = look.sink.t / 40; ctx.globalAlpha = (1 - q) * 0.75; ball(look.sink.x, look.sink.y, 1 - q * 0.45); ctx.globalAlpha = 1 }
  }

  const drawGround = () => {
    const { trail, groove } = look
    if (groove.length > 1) { // a furrow in the sand
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const [d, colour, width] of [[0.7, day().lanterns ? 'rgba(206,196,204,0.5)' : 'rgba(255,250,226,0.75)', 5.4], [0, day().lanterns ? 'rgba(62,48,58,0.55)' : 'rgba(146,98,36,0.62)', 4.4]]) {
        ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.beginPath()
        for (const p of groove) (p.go ? ctx.lineTo(p.x + d, p.y + d) : ctx.moveTo(p.x + d, p.y + d))
        ctx.stroke()
      }
    }
    if (trail.length > 1) { // the nap lies down where it has rolled
      ctx.lineCap = 'butt'; ctx.lineWidth = BALL_R * 1.3
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i], left = 1 - (look.t - b.t) / 150
        if (left <= 0) continue
        ctx.strokeStyle = `rgba(232,255,206,${0.2 * left})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
      }
    }
  }

  const drawCup = () => {
    const [x, y] = s.cup, [sx, sy] = day().shade, far = Math.hypot(sx, sy) || 1
    ctx.fillStyle = 'rgba(0,40,20,0.35)'; ctx.beginPath(); ctx.arc(x, y, HOLE_R + 1.6, 0, TAU); ctx.fill()
    ctx.fillStyle = '#f4f1e6'; ctx.beginPath(); ctx.arc(x, y, HOLE_R + 0.4, 0, TAU); ctx.fill()
    ctx.fillStyle = '#0a0f0d'; ctx.beginPath(); ctx.arc(x, y, HOLE_R - 1, 0, TAU); ctx.fill()
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, HOLE_R - 1, 0, TAU); ctx.clip()
    ctx.fillStyle = '#33423a'; ctx.beginPath(); ctx.arc(x, y, HOLE_R, 0, TAU); ctx.arc(x - (sx / far) * 4.5, y - (sy / far) * 4.5, HOLE_R - 1.5, 0, TAU, true); ctx.fill('evenodd')
    if (look.cup) { // it falls: smaller and darker, from rim to rim
      const { t, x: fx, y: fy } = look.cup, q = calm.matches ? 1 : Math.min(1, t / 16), wob = Math.sin(t * 0.9) * 3.4 * Math.max(0, 1 - t / 20)
      ball(fx + (x - fx) * q + wob, fy + (y - fy) * q, 1 - 0.3 * q); ctx.fillStyle = `rgba(6,12,10,${0.62 * q})`; ctx.fillRect(x - 14, y - 14, 28, 28)
    }
    ctx.restore()
  }

  // One ball of white rubber with a red band, seen from above.
  const ball = (x, y, size = 1) => {
    const r = BALL_R * size
    ctx.save(); ctx.translate(x, y)
    if (view.turned) ctx.rotate(Math.PI / 2) // the light on it comes from the same side of the picture
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r)
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#f1efe9'); g.addColorStop(1, '#a9a69e')
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill()
    if (view.turned) ctx.rotate(-Math.PI / 2)
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip()
    ctx.strokeStyle = '#e2452f'; ctx.lineWidth = r * 0.36; ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    let pen = false
    for (let i = 0; i <= 26; i++) { const m = look.marks[i % 26]; if (m[2] < -0.05) { pen = false; continue } if (pen) ctx.lineTo(m[0] * r, m[1] * r); else ctx.moveTo(m[0] * r, m[1] * r); pen = true }
    ctx.stroke()
    ctx.fillStyle = '#e2452f'
    for (let i = 26; i < 28; i++) { const m = look.marks[i]; if (m[2] > 0) { ctx.beginPath(); ctx.ellipse(m[0] * r, m[1] * r, r * 0.2, r * 0.2 * Math.max(0.3, m[2]), Math.atan2(m[1], m[0]) + Math.PI / 2, 0, TAU); ctx.fill() } }
    ctx.strokeStyle = 'rgba(40,40,52,0.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, 0, r - 0.3, 0, TAU); ctx.stroke()
    ctx.restore()
  }

  const drawAim = () => {
    if (!aim || aim.p < 1 || rolls(s) || s.holed) return
    const { x, y } = s.ball, f = aim.p / MAX_POWER, colour = f > 0.7 ? '#ff7a5c' : f > 0.4 ? '#ffd34d' : '#ffffff'
    const cx = Math.cos(aim.a), cy = Math.sin(aim.a), far = aim.p * REACH * 2
    for (let d = 20 + ((calm.matches ? 0 : look.t * 0.35) % 12); d < far; d += 12) {
      const r = 2.7 * (1 - 0.55 * (d / Math.max(120, far))) * Math.max(1, view.dot * 0.8)
      ctx.fillStyle = 'rgba(0,34,20,0.55)'; ctx.beginPath(); ctx.arc(x + cx * d + 0.6, y + cy * d + 1, r + 0.9, 0, TAU); ctx.fill()
      ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(x + cx * d, y + cy * d, r, 0, TAU); ctx.fill()
    }
    // how hard: twelve teeth round the ball fill up
    const top = view.turned ? 0 : -Math.PI / 2
    for (let i = 0; i < 12; i++) {
      const a = top + ((i + 0.5) / 12) * TAU, lit = f >= (i + 0.35) / 12
      ctx.strokeStyle = 'rgba(0,34,20,0.6)'; ctx.lineWidth = 6.4; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.arc(x, y, 20, a - 0.21, a + 0.21); ctx.stroke()
      ctx.strokeStyle = lit ? colour : 'rgba(255,255,255,0.28)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 20, a - 0.19, a + 0.19); ctx.stroke()
    }
  }
  // The putter: a head of steel on a shaft, drawn back as far as the stroke is hard.
  const putter = (x, y, a, back, alpha) => {
    const [sx, sy] = day().shade
    ctx.save(); ctx.globalAlpha = alpha
    for (const shade of [true, false]) {
      ctx.save(); ctx.translate(x + (shade ? sx * 0.5 : 0), y + (shade ? sy * 0.5 : 0)); ctx.rotate(a); ctx.translate(-BALL_R - 3.5 - back, 0)
      ctx.lineCap = 'round'
      ctx.strokeStyle = shade ? 'rgba(4,28,24,0.4)' : '#3c434c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-2, 9); ctx.lineTo(-30, 58); ctx.stroke()
      if (!shade) { ctx.strokeStyle = '#e4e9ee'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-2.4, 9); ctx.lineTo(-30, 57); ctx.stroke(); ctx.strokeStyle = '#1b1f24'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, 47.5); ctx.lineTo(-30, 58); ctx.stroke() }
      if (shade) ctx.fillStyle = 'rgba(4,28,24,0.4)'
      else { const g = ctx.createLinearGradient(-7, 0, 1, 0); g.addColorStop(0, '#7b8590'); g.addColorStop(0.55, '#f4f7fa'); g.addColorStop(1, '#a8b2bd'); ctx.fillStyle = g }
      ctx.beginPath(); ctx.roundRect(-7, -13, 8, 26, 2.2); ctx.fill()
      if (!shade) { ctx.fillStyle = '#e2452f'; ctx.fillRect(-6, -0.8, 6, 1.6) }
      ctx.restore()
    }
    ctx.restore()
  }

  const drawFlag = () => {
    const [x, y] = pic(...s.cup), wind = windOf(s), t = calm.matches ? 0 : look.t
    const [wx, wy] = wind ? (view.turned ? [wind[1], -wind[0]] : wind) : [0.02, 0]
    const up = look.flag * 30, high = 52, size = Math.max(1, view.dot * 0.86), dir = wx < 0 ? -1 : 1
    const [sx, sy] = view.turned ? [day().shade[1], -day().shade[0]] : day().shade
    const alpha = 1 - look.flag * 0.82
    ctx.save(); ctx.lineCap = 'round'
    ctx.globalAlpha = alpha * 0.4; ctx.strokeStyle = '#04281e'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * 5, y + sy * 5); ctx.stroke()
    ctx.globalAlpha = alpha
    const top = y - high * size - up
    ctx.strokeStyle = '#4a4f55'; ctx.lineWidth = 3 * size; ctx.beginPath(); ctx.moveTo(x, y - up); ctx.lineTo(x, top); ctx.stroke()
    ctx.strokeStyle = '#fbfaf4'; ctx.lineWidth = 1.9 * size; ctx.stroke()
    const speed = 0.09 + Math.hypot(wx, wy) * 2.4, w = 31 * size, h = 20 * size
    ctx.beginPath(); ctx.moveTo(x, top)
    for (let i = 0; i <= 8; i++) ctx.lineTo(x + dir * (i / 8) * w, top + Math.sin(t * speed - i * 0.8) * 1.6 * size * (i / 8) + (i / 8) * wy * 120)
    for (let i = 8; i >= 0; i--) ctx.lineTo(x + dir * (i / 8) * w, top + h + Math.sin(t * speed - i * 0.8) * 1.6 * size * (i / 8) + (i / 8) * wy * 120)
    ctx.closePath(); ctx.fillStyle = '#d8392a'; ctx.fill()
    const g = ctx.createLinearGradient(x, 0, x + dir * w, 0); g.addColorStop(0, 'rgba(70,0,0,0.35)'); g.addColorStop(0.35, 'rgba(255,255,255,0.18)'); g.addColorStop(0.7, 'rgba(70,0,0,0.2)'); g.addColorStop(1, 'rgba(255,255,255,0.1)'); ctx.fillStyle = g; ctx.fill()
    ctx.fillStyle = '#fff'; ctx.font = `800 ${textSize(ctx, 12.5 * size)}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.i + 1, x + dir * w * 0.5, top + h * 0.57 + wy * 60)
    ctx.textBaseline = 'alphabetic'
    ctx.restore()
  }

  // The shade of leaves, palm or pennants lies over everything and moves a little.
  const drawOverhead = () => {
    const kind = day().ground, img = shadows[kind] ??= overhead(kind), wind = windOf(s), t = calm.matches ? 0 : look.t
    const sway = Math.sin(t * (wind ? 0.034 : 0.016)) * (wind ? 0.035 : 0.014)
    ctx.save(); ctx.beginPath(); ctx.rect(...IN); ctx.clip()
    ctx.globalAlpha = day().lanterns ? 0.1 : 0.17
    const [x, y, a] = [[520, 20, 0.4], [110, 40, 2.2], [560, 330, 1.2], [80, 350, 0.2], [600, 70, 2.6], [330, 210, -0.12], [330, 200, 0.14], [50, 60, 1.8], [330, 190, -0.08]][s.i]
    ctx.translate(x, y); ctx.rotate(a + sway); ctx.drawImage(img, -290 + Math.sin(t * 0.012) * 4, -240, 580, 471)
    ctx.restore()
    if (!calm.matches && !day().lanterns && look.gull < 220) { // a gull goes over
      const q = look.gull / 220, gx = -60 + q * (W + 120), gy = 120 + Math.sin(q * 5) * 60 + s.i * 12, flap = Math.sin(look.gull * 0.22) * 6
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(Math.cos(q * 5) * 0.4); ctx.globalAlpha = 0.24; ctx.fillStyle = '#04281e'
      ctx.beginPath(); ctx.moveTo(16, 0)
      for (const side of [1, -1]) { // wing, body, tail, and back along the other side
        const far = (x, y) => ctx.lineTo(x, y * side), bend = (a, b, x, y) => ctx.quadraticCurveTo(a, b * side, x, y * side)
        if (side > 0) { bend(11, 4, 6, 4); bend(12 + flap, 20, -8 + flap, 42); bend(-2 + flap, 20, -7, 4); far(-20, 5); far(-17, 0) } else { far(-20, 5); far(-7, 4); bend(-2 + flap, 20, -8 + flap, 42); bend(12 + flap, 20, 6, 4); bend(11, 4, 16, 0) }
      }
      ctx.fill(); ctx.restore(); ctx.globalAlpha = 1
    }
  }

  const drawWind = () => {
    const wind = windOf(s)
    if (!wind) return
    if (!calm.matches) for (const l of look.leaves) {
      const a = look.t * 0.05 * l.s + l.a
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#04281e'; ctx.beginPath(); ctx.ellipse(l.x + 7, l.y + 9, 4.6, 2 * Math.abs(Math.cos(a)) + 0.6, a, 0, TAU); ctx.fill()
      ctx.globalAlpha = 1; ctx.fillStyle = ['#ffb84d', '#ff8f6b', '#e9e07a'][Math.floor(l.a) % 3]; ctx.beginPath(); ctx.ellipse(l.x, l.y, 4.8, 2.2 * Math.abs(Math.cos(a)) + 0.7, a, 0, TAU); ctx.fill()
    }
  }
  // Which way it blows and how hard: a wind sock on a board at the side.
  const drawSock = () => {
    const wind = windOf(s)
    if (!wind) return
    const text = Math.max(11, 12 * view.dot), [x, y] = pic(300, 63), wide = text * 7.4, high = text * 2.4
    plate(x - wide / 2, y - high / 2, wide, high, text * 0.5)
    ctx.fillStyle = '#4a2a10'; ctx.font = `700 ${text}px Poppins, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('Wind', x - text * 0.1, y + text * 0.08); ctx.textBaseline = 'alphabetic'
    ctx.save(); ctx.translate(x - text * 1.85, y); ctx.rotate(Math.atan2(wind[1], wind[0]) - (view.turned ? Math.PI / 2 : 0)); ctx.scale(text / 11, text / 11)
    const flap = calm.matches ? 0 : Math.sin(look.t * 0.2) * 0.9
    ctx.strokeStyle = '#4a2a10'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(-9, 0, 4.6, 0, TAU); ctx.stroke()
    for (let i = 0; i < 4; i++) { const a = 4.6 - i * 0.85, b = 4.6 - (i + 1) * 0.85, u = (i / 4) * flap, v = ((i + 1) / 4) * flap; ctx.fillStyle = i % 2 ? '#fff8ea' : '#d8392a'; ctx.beginPath(); ctx.moveTo(-9 + i * 5.2, -a + u); ctx.lineTo(-9 + (i + 1) * 5.2, -b + v); ctx.lineTo(-9 + (i + 1) * 5.2, b + v); ctx.lineTo(-9 + i * 5.2, a + u); ctx.fill() }
    ctx.restore()
  }

  // A board of light wood, for words.
  const plate = (x, y, w, h, r) => {
    ctx.fillStyle = 'rgba(20,14,8,0.36)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 4, w, h, r); ctx.fill()
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#fbe4b8'); g.addColorStop(1, '#e2b877')
    ctx.fillStyle = '#8a5524'; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill()
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x + 1.2, y + 1, w - 2.4, h - 2.8, r); ctx.fill()
    ctx.strokeStyle = 'rgba(138,85,36,0.28)'; ctx.lineWidth = 0.8
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x + r, y + (h * i) / 5); ctx.quadraticCurveTo(x + w / 2, y + (h * i) / 5 + (i % 2 ? 2 : -2), x + w - r, y + (h * i) / 5); ctx.stroke() }
  }
  const drawSign = () => {
    const { t, title, text, life, good, up = 0 } = look.sign
    if (t > life || up === 1 || (up && calm.matches)) return
    const big = Math.min(33 * view.dot, view.w * 0.085), x = view.left + view.w / 2, h = big * 2.75
    ctx.font = `800 ${big}px Poppins, sans-serif`
    const w = Math.max(ctx.measureText(title).width + big * 1.9, big * 7)
    const came = calm.matches ? 1 : over(t / 26), goes = calm.matches ? 0 : Math.max(up, (t - life + 18) / 18), rest = view.top + view.h * 0.2
    const y = rest - (1 - came) * (rest - view.top + h) - goes ** 2 * (rest - view.top + h * 1.4)
    ctx.save()
    if (!calm.matches) { ctx.translate(x, view.top - 40); ctx.rotate(Math.sin(t * 0.13) * 0.028 * Math.exp(-t / 40) + up * 0.09); ctx.translate(-x, -view.top + 40) }
    for (const side of [-1, 1]) { ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(x + side * w * 0.36, view.top - 60); ctx.lineTo(x + side * w * 0.36, y + 6); ctx.stroke(); ctx.strokeStyle = '#ead9b0'; ctx.lineWidth = 2; ctx.stroke() }
    plate(x - w / 2, y, w, h, big * 0.32)
    for (const side of [-1, 1]) { ctx.fillStyle = '#6d451c'; ctx.beginPath(); ctx.arc(x + side * w * 0.36, y + 7, 3.2, 0, TAU); ctx.fill() }
    ctx.textAlign = 'center'; ctx.fillStyle = good ? '#a8281b' : '#3f230c'; ctx.fillText(title, x, y + big * 1.36)
    ctx.font = `600 ${Math.max(big * 0.5, 13 * view.dot)}px Poppins, sans-serif`; ctx.fillStyle = '#5b3612'; ctx.fillText(text, x, y + big * 2.16)
    ctx.restore()
  }

  function draw(part) {
    if (!look) return
    const slides = look.slide < 1, q = 1 - (1 - look.slide) ** 3
    feel.before(ctx, view)
    if (slides) { ctx.save(); ctx.drawImage(snap, view.left - view.w * q, view.top, view.w, view.h); ctx.translate(view.w * (1 - q), 0); ctx.beginPath(); ctx.rect(view.left, view.top, view.w, view.h); ctx.clip() }

    view.stamp(ctx, 'course', `${s.i} ${s.cup}`, (g) => { view.lay(g); paintCourse(g, s.i, view.turned ? { left: W - view.bottom, top: view.left, w: view.h, h: view.w } : view, s.cup) })
    ctx.save(); view.lay(ctx)
    drawWater(); drawGround(); drawCup()
    const b = s.ball, x = b.px === undefined ? b.x : b.px + (b.x - b.px) * part, y = b.py === undefined ? b.y : b.py + (b.y - b.py) * part
    const [sx, sy] = day().shade, away = look.drop.high && look.drop.t < 0
    drawAim()
    if (!s.holed && !away) {
      const t = look.drop.high && !calm.matches ? Math.min(1, look.drop.t / 20) : 1, high = (1 - t) ** 2 + Math.max(0, Math.sin(t * Math.PI * 2)) * (t > 0.5 ? 0 : 0.12)
      ctx.globalAlpha = 0.42 * (1 - high * 0.6); ctx.fillStyle = '#04281e'; ctx.beginPath()
      const l = 0.55 + high * 3, sa = Math.atan2(sy, sx), sf = Math.hypot(sx, sy) * l
      ctx.ellipse(x + sx * l * 0.6, y + sy * l * 0.6, BALL_R + sf * 0.3, BALL_R * 0.94, sa, 0, TAU); ctx.fill(); ctx.globalAlpha = 1
      ball(x, y, 1 + high * 0.8)
      if (!rolls(s) && !aim && look.sign.t > 40 && !look.touched) { const p = calm.matches ? 0.4 : (look.t % 70) / 70; ctx.globalAlpha = (1 - p) * 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, BALL_R + 4 + p * 16, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1 }
    }
    if (aim && aim.p >= 1 && !rolls(s) && !s.holed) putter(b.x, b.y, aim.a, 4 + (aim.p / MAX_POWER) * 34, 1)
    if (look.swing) { const w = look.swing, t = Math.min(1, w.t / 7), back = (4 + w.f * 34) * (1 - t ** 1.6) - (t >= 1 ? 6 + Math.min(1, (w.t - 7) / 10) * 10 * w.f : 0); putter(w.x, w.y, w.a, back, Math.min(1, (34 - w.t) / 16)) }
    drawOverhead(); drawWind()
    if (day().lanterns) { ctx.globalCompositeOperation = 'lighter'; for (const [lx, ly] of LANTERNS) glow(ctx, lx, ly, 34, '#ffc766', 0.34 + (calm.matches ? 0 : Math.sin(look.t * 0.07 + lx) * 0.05)); glow(ctx, ...s.cup, 60, '#ffd98a', 0.3); ctx.globalCompositeOperation = 'source-over' }
    ctx.restore()
    drawFlag()
    drawSock()
    drawSign()
    if (slides) ctx.restore()
    feel.after(ctx)
    if (aim?.by === 'keys' && !look.told && !rolls(s)) { const [px, py] = pic(b.x, b.y); say(ctx, 'Enter strikes', px, py - 34, '#ffffff', Math.max(13, 13 * view.dot), 800) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const read = () => {
    if (!aim || aim.by !== 'hand' || !finger) return
    const dx = aim.from[0] - finger.at[0], dy = aim.from[1] - finger.at[1], was = Math.round(aim.p)
    aim.p = Math.min(MAX_POWER, Math.hypot(dx, dy) / REACH); aim.a = Math.atan2(dy, dx)
    if (Math.round(aim.p) !== was && aim.p >= 1) sfx.beep({ freq: 240 + aim.p * 22, type: 'sine', dur: 0.03, gain: 0.02 })
  }
  const press = (e) => {
    if (e.button || mode !== 'playing' || finger) return
    finger = { id: e.pointerId, at: view.at(e) }
    aim = null
    if (!rolls(s) && !s.holed) aim = { by: 'hand', from: finger.at, a: 0, p: 0 }
    look.touched = true
  }
  const drag = (e) => { if (finger?.id === e.pointerId) { finger.at = view.at(e); read() } }
  const lift = (e) => {
    if (finger?.id !== e.pointerId) return
    finger.at = view.at(e); read(); finger = null
    const a = aim; aim = null
    if (a?.by === 'hand' && mode === 'playing' && e.type === 'pointerup') hit(Math.cos(a.a) * a.p, Math.sin(a.a) * a.p)
  }
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Enter: 'go', Space: 'go', Escape: 'drop' }
  const key = (e) => {
    const what = KEYS[e.code], pressed = e.type === 'keydown'
    if (!what || (pressed && (e.ctrlKey || e.metaKey || e.altKey || mode === 'paused' || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')))) return
    if (what in keys) { keys[what] = pressed ? 1 : 0; if (!pressed) keys.held = 0; return }
    if (!pressed) return
    e.preventDefault()
    if (e.repeat) return
    if (mode === 'won') { if (what === 'go' && last - ended > 700) host.current.onAgain(); return }
    if (what === 'drop') { aim = null; finger = null; return }
    if (rolls(s) || s.holed) return
    if (aim?.by !== 'keys') { startKeys(); return } // the first press shows the line, the second strikes
    const { a, p } = aim
    if (hit(Math.cos(a) * p, Math.sin(a) * p)) { aim = null; look.told = true }
  }
  const still = (e) => e.preventDefault() // or Chrome swallows the tap that follows a flick
  const letGo = () => { finger = null; if (aim?.by === 'hand') aim = null; keys.left = keys.right = keys.up = keys.down = 0 }
  const pause = () => { if (mode === 'playing') { letGo(); setMode('paused') } }
  const away = () => { if (document.hidden) pause() }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [area, 'pointerdown', press], [area, 'touchstart', still], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: !/keydown|touchstart/.test(what) }))

  raf = requestAnimationFrame((now) => { last = now; if (look) frame(now) })
  return {
    begin,
    pause,
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); roll.stop(); view.stop(); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
