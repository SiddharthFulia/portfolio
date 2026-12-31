// The board of Breakout: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, shut, onMode, onShow, onLevel, onClear, onAgain }
//   board.begin(level)  a new run from there · board.toggle()  pause, go on
//
// modes: ready (the first ball waits), playing, paused, over, won
import { glow, say, stamps, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { GIFTS, drawBall, drawBlock, drawGift, drawPaddle, drawStar, drawTrail, makePieces, makeWall } from './glass.js'
import { HALLS, makeLight, paintHall, windowOf } from './hall.js'
import { COLS, hallOf, rowsOf, timeFor } from './levels.js'
import { FLOOR, H, LAST, LASTS, PADDLE_H, PADDLE_Y, W, newRun, starsNow, steer, step, toLevel, waiting } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 } // out, a little too far, back

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), pieces = makePieces(), stamp = stamps(), wall = makeWall(stamps())
  const view = stageCanvas(canvas, W, H, { box: [-12, -14, W + 24, H + 50], up: 0.34, redraw: () => { draw(); show(true) } })
  const light = makeLight(view)
  const hands = { left: false, right: false, to: null, fire: false, go: false }
  let s, mode = 'ready', last = 0, raf = 0, scale = 0
  let since = 0       // frames since the last block fell
  let won = null      // what became of the time of this level (lib/player/times.js)
  let ended = 0       // when the round was over: Enter begins again, but not by accident
  let dim = 0, flood = 0, stale = true, lit = -9
  let look = null     // what the rules do not know: how the paddle bends, who glows
  let shown = '', told = 0

  /* ── A new level ─────────────────────────────────── */
  const dress = () => {
    const gaps = Array.from({ length: rowsOf(s.cfg) }, () => Array(COLS).fill(null))
    for (const b of s.bricks) { gaps[b.r][b.c] = b; b.kind = (b.r * 5 + b.c * 7) % 3; b.wait = calm.matches ? 0 : 6 + (gaps.length - b.r) * 3 + b.c * 1.3; b.jolt = 0 }
    look = { n: hallOf(s.level), hall: HALLS[hallOf(s.level)], rows: gaps.length, gaps, open: gaps.map((row) => row.map((b) => (b ? 0 : 1))), paddle: { y: 0, vy: 0, tilt: 0, vt: 0, spot: 0, hit: 0, w: s.paddle.w }, lights: [], born: 0, ball: 0, starsOut: 0 }
    since = 0; flood = 0; stale = true
    pieces.clear()
  }
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const begin = (level) => {
    s = newRun(level, host.current.cfg)
    feel.clear()
    dim = 0
    hands.fire = hands.go = false
    dress()
    setMode('ready')
    show(true)
  }

  // Where a hint covers neither blocks nor paddle, in pixels of the page.
  const room = () => {
    const [, y, , h] = windowOf(look.rows), over = [y + h + 8, PADDLE_Y - 26], under = [FLOOR, view.bottom], [a, b] = over[1] - over[0] > under[1] - under[0] || (over[1] - over[0]) / view.dot > 132 ? over : under
    return [Math.round((a - view.top) / view.dot), Math.round((b - a) / view.dot)]
  }

  /* ── What the frame around the board shows ───────── */
  const show = (now) => {
    if (!look) return
    const t = performance.now()
    if (!now && t - told < 100) return
    const time = Math.min(Math.floor(s.time), timeFor(s.level, s.cfg))
    const ui = { level: s.level, score: s.score, lives: s.lives, stars: starsNow(s), time, wait: waiting(s) && !s.cleared && !s.over, first: s.time === 0 && s.clean, cleared: s.cleared, room: room(), left: s.over ? s.left : 0, longest: s.over ? s.longest : 0, down: s.over ? s.down : 0 }
    const text = JSON.stringify(ui)
    if (text === shown) return
    shown = text; told = t
    host.current.onShow(ui)
  }

  /* ── What happened: seen and heard ───────────────── */
  const flash = (x, y, r, color, life = 16) => { if (look.lights.length < 40) look.lights.push({ x, y, r, color, life, t: 0 }) }
  let rang = 0
  const glass = (big) => { // three thin tones and a hiss, never two in one blink
    const now = performance.now()
    if (now - rang < 38) return
    rang = now
    const f = 2300 + Math.random() * 700
    sfx.beep({ freq: f, type: 'sine', dur: big ? 0.2 : 0.07, gain: big ? 0.03 : 0.018 })
    if (!big) return
    sfx.beep({ freq: f * 1.52, type: 'sine', dur: 0.14, gain: 0.018, delay: 0.02 })
    sfx.noise({ dur: 0.13, gain: 0.05, filterFreq: 7000, sweep: -3500 })
  }
  const on = {
    launch(b) { sfx.jump(); feel.ring(b.x, PADDLE_Y, { color: '#ffe3a6', r: 34 }) },
    wall(x, y, b) { sfx.beep({ freq: 210, type: 'triangle', dur: 0.06, gain: 0.05, sweep: -40 }); b.soft = 1; flash(x, y, 46, look.hall.hue, 14) },
    paddle(b, at) {
      const p = look.paddle, hard = Math.hypot(b.vx, b.vy) / 9
      sfx.beep({ freq: 300 + hard * 60, type: 'triangle', dur: 0.1, gain: 0.08, sweep: -110 }); sfx.noise({ dur: 0.04, gain: 0.04, filterFreq: 1500 })
      b.soft = 1; p.hit = Math.max(-1, Math.min(1, at)); p.spot = 1
      if (!calm.matches) { p.vy += 1.5 + hard * 1.6; p.vt += p.hit * 0.022 }
      feel.sparks(b.x, PADDLE_Y - 2, { color: ['#ffe3a6', '#ffb347'], n: 5, speed: 2, size: 2, dir: -Math.PI / 2, wide: 2.2, life: 18 })
    },
    crack(b, x, y, run) {
      b.jolt = 1; b.jx = Math.sign(b.x + b.w / 2 - x) * 0.6; b.jy = Math.sign(b.y + b.h / 2 - y) || -1
      glass(false); if (run) sfx.climb(run - 1); else sfx.tick()
      feel.sparks(x, y, { color: look.hall.glass[b.maxHp - 1][0], n: 5, speed: 2, size: 1.8, life: 20 })
      flash(x, y, 30, look.hall.glass[b.maxHp - 1][1], 10)
    },
    break(b, x, y, run) {
      const colors = look.hall.glass[b.maxHp - 1], cx = b.x + b.w / 2, cy = b.y + b.h / 2
      glass(true); if (run) sfx.climb(run - 1); else sfx.pop()
      if (!calm.matches) pieces.add(b, colors, x, y)
      feel.ring(cx, cy, { color: colors[0], r: 40, life: 18, width: 2.4 })
      flash(cx, cy, 78, colors[1], 18)
      if (b.maxHp > 2) feel.knock(Math.min(1.1, b.maxHp * 0.2))
      if (run >= 5 && run % 5 === 0) feel.say(x, y + 34, `${run} in a row`, { color: '#fff1c2', size: 17 })
    },
    laser() { sfx.laser(); const p = s.paddle; flash(p.x + 10, PADDLE_Y - 8, 24, '#7ce6ff', 7); flash(p.x + p.w - 10, PADDLE_Y - 8, 24, '#7ce6ff', 7) },
    take(type) {
      const x = s.paddle.x + s.paddle.w / 2, { say: words, color } = GIFTS[type]
      feel.ring(x, PADDLE_Y, { color, r: 58, life: 24 }); flash(x, PADDLE_Y, 110, color, 24)
      feel.say(x, PADDLE_Y - 26, words, { color, size: 20 })
      sfx.coin(); sfx.buzz(15)
      if (type === 'multi') sfx.chirp()
      look.paddle.vy += calm.matches ? 0 : 1.6
    },
    floor(b) {
      if (s.cleared) return
      sfx.noise({ dur: 0.2, gain: 0.08, filterFreq: 420, sweep: -260 })
      feel.sparks(b.x, FLOOR, { color: ['#ffb347', '#ff6a3d'], n: 16, speed: 3.2, dir: -Math.PI / 2, wide: 2.8, fall: 0.12 })
      flash(b.x, FLOOR, 90, '#ff5a3c', 26)
    },
    life() { sfx.death(); sfx.buzz(60); feel.knock(3); feel.hold(70); dim = 1; look.ball = 0 },
    over() { on.life(); sfx.buzz(120) },
    clear() { since = 0; feel.hold(90); feel.knock(1.6); sfx.win(); won = host.current.onClear(s.level, starsNow(s), s.time * 1000) },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── One frame ───────────────────────────────────── */
  const move = (n) => {
    const p = look.paddle
    look.born += n; look.ball += n
    p.w += (s.paddle.w - p.w) * Math.min(1, 0.22 * n)
    p.vy = (p.vy - p.y * 0.2 * n) * 0.76 ** n; p.y += p.vy * n
    p.vt = (p.vt - p.tilt * 0.2 * n) * 0.78 ** n; p.tilt += p.vt * n
    p.spot = Math.max(0, p.spot - 0.045 * n)
    dim = Math.max(0, dim - 0.022 * n)
    for (const b of s.bricks) if (b.jolt) b.jolt = b.jolt < 0.02 ? 0 : b.jolt * 0.8 ** n
    for (const l of look.lights) l.t += n
    look.lights = look.lights.filter((l) => l.t < l.life)
    look.open.forEach((row, r) => row.forEach((v, c) => {
      const to = look.gaps[r][c]?.alive ? 0 : 1
      if (v !== to) { row[c] = Math.min(1, v + (calm.matches ? 1 : 0.05 * n)); stale = true }
    }))
    for (const b of s.balls) {
      b.soft = b.soft > 0.03 ? b.soft * 0.74 ** n : 0
      const trail = b.trail ??= [], far = 5 + Math.hypot(b.vx, b.vy) * 1.7
      if (b.stuck) { trail.length = 0; continue }
      if (trail.length > 1 && trail.at(-1).t - trail.at(-2).t < 0.9) trail.pop() // a fast screen makes no longer list
      trail.push({ x: b.x, y: b.y, t: look.born })
      while (trail.length && look.born - trail[0].t > far) trail.shift()
    }
    pieces.move(n)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60))
    last = now
    if (mode === 'paused' || !gone) return
    if ((mode === 'over' || mode === 'won') && !feel.busy && !pieces.busy && !dim && !look.lights.length) return
    let n = feel.steps(gone)
    if (s.cleared) {
      since += gone
      flood = Math.min(1, flood + 0.012 * gone)
      if (!calm.matches) n *= since < 34 ? 0.2 : Math.min(1, 0.2 + (since - 34) / 50)
      if (since > 175 || (hands.go && since > 60)) { hands.go = false; forward() }
    }
    if (mode === 'ready' && hands.go && !host.current.shut) setMode('playing')
    if (n && mode === 'ready') steer(s, n, hands)
    if (n && mode === 'playing') {
      const parts = Math.max(1, Math.round(n)) // a late frame is made of whole steps: no ball flies through a block
      for (let i = 0; i < parts && !s.over; i++) { step(s, n / parts, hands, tell); hands.go = false }
      if (s.over) { ended = now; setMode('over') }
    }
    move(n)
    draw()
    show(s.over)
  }
  const forward = () => {
    if (mode !== 'playing') return
    if (s.level === LAST) { setMode('won'); show(true); return }
    toLevel(s, s.level + 1)
    dress()
    sfx.level()
    host.current.onLevel(s.level)
    show(true)
  }

  /* ── The picture ─────────────────────────────────── */
  const bars = () => {
    // How much longer the paddle is wide, armed, and the ball slow.
    const p = s.paddle, x = p.x + p.w / 2
    let y = PADDLE_Y + PADDLE_H + 7
    for (const [left, all, type] of [[p.wideT, LASTS.wide, 'wide'], [p.laserT, LASTS.laser, 'laser'], [s.slowT, LASTS.slow, 'slow']]) {
      if (left <= 0) continue
      const w = (s.cfg.paddleW * 0.8 * left) / all, h = Math.max(2.4, 1.5 * view.dot)
      ctx.fillStyle = 'rgba(8,5,20,0.7)'; ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, h + 2)
      ctx.fillStyle = GIFTS[type].color; ctx.fillRect(x - w / 2, y, w, h)
      y += h + 3
    }
  }
  const result = () => {
    const t = since - 44, d = view.dot
    if (t < 0) return
    const big = Math.max(40, 25 * d), r = Math.max(27, 17 * d), gap = Math.max(132, 92 * d), small = Math.max(16, 13 * d), y = 330
    const quick = s.time <= timeFor(s.level, s.cfg), best = clock(timeFor(s.level, s.cfg))
    ctx.globalAlpha = Math.min(1, t / 8)
    say(ctx, `Level ${s.level + 1} done`, W / 2, y, '#ffffff', big, 800)
    ctx.globalAlpha = 1
    const list = [[true, 'cleared'], [s.clean, s.clean ? 'no life lost' : 'a life lost'], [quick, quick ? `in ${clock(s.time)}` : `${clock(s.time)}, not ${best}`]]
    list.forEach(([full, words], i) => {
      const a = t - 10 - i * 13, x = W / 2 + (i - 1) * gap, at = y + big * 0.7 + r
      if (a < 0) return
      if (look.starsOut <= i) { look.starsOut = i + 1; if (full) { sfx.climb(3 + i * 3); feel.ring(x, at, { color: '#ffcf52', r: r * 2.2 }); feel.sparks(x, at, { color: ['#ffcf52', '#fff3c4'], n: 12, speed: 3 }) } else sfx.tick() }
      const grow = calm.matches ? 1 : spring(a / 16)
      drawStar(ctx, x, at, r * grow, full)
      ctx.globalAlpha = Math.min(1, a / 10)
      say(ctx, words, x, at + r + textSize(ctx, small) * 1.35, full ? '#fff3c4' : '#d6cfe6', small, 600)
      ctx.globalAlpha = 1
    })
    if (!won || t < 56) return
    ctx.globalAlpha = Math.min(1, (t - 56) / 10)
    say(ctx, won.word, W / 2 + gap, y + big * 0.7 + r * 2 + textSize(ctx, small) * 2.9, '#fff3c4', small, 700)
    ctx.globalAlpha = 1
  }
  const blockAt = (b, came, few) => {
    if (came <= 0) return
    const x = b.x + (b.jolt ? b.jx * b.jolt * 4 : 0), y = b.y + (b.jolt ? b.jy * b.jolt * 4 : 0) - (came < 1 ? (1 - spring(came)) * 46 : 0)
    if (came < 1) ctx.globalAlpha = Math.min(1, came * 1.6)
    if (few) glow(ctx, b.x + b.w / 2, b.y + b.h / 2, 74, '#fff1c2', few * 0.8)
    drawBlock(ctx, stamp, look.hall, look.n, b, x, y, b.kind)
    ctx.globalAlpha = 1
  }
  function draw() {
    if (!look) return
    const k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k; stale = true }
    const { hall, n, rows, lights } = look, still = calm.matches
    view.stamp(ctx, 'hall', `${n}-${rows}`, (g) => paintHall(g, view, hall, rows))
    if (stale && (look.born - lit > 2 || look.born < lit || mode === 'paused')) {
      stale = false; lit = look.born
      light.paint(hall, rows, (r, c) => look.open[r][c], (r, c) => hall.glass[(look.gaps[r][c]?.maxHp || 1) - 1][1])
    }
    light.draw(ctx, 0.9)
    if (flood) {
      light.draw(ctx, flood * 0.6)
      if (!still) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, W / 2, 150, 620, hall.hue, flood * 0.42); ctx.globalCompositeOperation = 'source-over' }
    }

    feel.before(ctx, view)
    const few = s.left <= 3 && !s.cleared ? 0.5 + (still ? 0.2 : 0.35 * Math.sin(look.born * 0.12)) : 0
    const came = (b) => (still ? 1 : (look.born - b.wait) / 16), live = (b) => !!few || b.jolt > 0 || came(b) < 1
    wall.draw(ctx, hall, n, s.bricks, live)
    for (const b of s.bricks) if (b.alive && live(b)) blockAt(b, came(b), few)
    ctx.globalCompositeOperation = 'lighter'
    if (!still) for (const l of lights) { const t = 1 - l.t / l.life; glow(ctx, l.x, l.y, l.r * (1.1 - t * 0.3), l.color, t * 0.85) }
    for (const b of s.balls.slice(0, 3)) if (!b.stuck) glow(ctx, b.x, b.y, 88, '#ffb45c', 0.22) // it lights what it passes
    ctx.globalCompositeOperation = 'source-over'

    pieces.draw(ctx, hall.hue)
    for (const l of s.lasers) {
      glow(ctx, l.x, l.y - 3, 14, '#5fdcff', 0.8)
      ctx.fillStyle = '#e6fbff'; ctx.fillRect(l.x - 1.6, l.y - 11, 3.2, 14)
    }
    for (const b of s.balls) { if (!b.stuck && !still) drawTrail(ctx, b.trail ?? [], Math.min(1, Math.hypot(b.vx, b.vy) / 11)) }
    drawPaddle(ctx, stamp, s.paddle, look.paddle, { laser: s.paddle.laserT > 0, lit: '#ffdf9a' })
    bars()
    for (const b of s.balls) if (!s.over) drawBall(ctx, stamp, b, still ? 0 : b.soft || 0, s.slowT > 0, b.stuck && !still ? spring(look.ball / 14) : 1)
    for (const q of s.powers) drawGift(ctx, stamp, q, view.dot, still)
    if (s.cleared && mode !== 'won') result()
    feel.after(ctx)
    if (dim && !still) { ctx.fillStyle = `rgba(6,3,14,${dim * 0.5})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Enter: 'fire', ArrowUp: 'fire', KeyW: 'fire' }
  const key = (e) => {
    const what = KEYS[e.code], pressed = e.type === 'keydown'
    if (!what || (pressed && (e.ctrlKey || e.metaKey || e.altKey || host.current.shut || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')))) return
    hands[what] = pressed
    if (!pressed) return
    if (what !== 'fire') { hands.to = null; return } // keys take over from a resting mouse
    e.preventDefault()
    if (e.repeat) return
    if (mode !== 'over') hands.go = true
    else if (last - ended > 700) host.current.onAgain()
  }
  // A finger steers from anywhere on the stage, the mouse from anywhere at all:
  // it may leave the board at the side and the paddle still reaches the wall.
  const point = (e) => { if (e.pointerType === 'mouse' || area.contains(e.target)) hands.to = view.at(e)[0] }
  const press = (e) => { if (e.button) return; point(e); hands.fire = hands.go = true }
  const release = () => { hands.fire = false }
  const pause = () => { if (mode === 'playing') setMode('paused') }
  const away = () => { if (document.hidden) pause() }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [window, 'pointermove', point], [area, 'pointerdown', press], [window, 'pointerup', release], [window, 'pointercancel', release], [window, 'blur', () => { hands.left = hands.right = hands.fire = false }], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  raf = requestAnimationFrame((now) => { last = now; frame(now) })
  return {
    begin,
    pause,
    toggle: () => { if (mode === 'playing') setMode('paused'); else if (mode === 'paused') { hands.go = hands.fire = false; setMode('playing') } },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
