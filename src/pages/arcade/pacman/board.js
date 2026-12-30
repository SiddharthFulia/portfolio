// The board of Pac-Man: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, host)
//   host.current = { cfg, onMode, onScore, onEnd }
//   board.begin()  a new round · board.goOn()  after the win · board.toggle()  pause, go on · board.steer(dir)  the arrows on a phone
//
// modes: ready, playing, paused, won (GOAL rooms are clean), over
import { glow, say, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { LOOKS, drawCleaner } from './cleaners.js'
import { drawFluff, makeFluff } from './fluff.js'
import makeRoom, { H, ROOMS, W, placeOf } from './room.js'
import { COLS, DOOR, GOAL, TREAT, canGo, newRun, nextLevel, step } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const part = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => t * t * (3 - 2 * t)
const pop = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 // a little too far, and back
const CLEAR = 96, HOP = 30, DUST = ['#fbf4ff', '#d3c2ee', '#ffffff'], ZAP = ['#8fe4ff', '#ffffff', '#ffe27a']
const BATTERIES = [[1, 3], [26, 3], [1, 23], [26, 23]]

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel()
  const view = stageCanvas(canvas, W, H, { redraw: () => draw() })
  const room = makeRoom(view), { X, Y, fit } = room
  const fluff = makeFluff(), friends = Array.from({ length: 4 }, makeFluff)
  let s, was, mode = 'ready', now = 0, last = 0, raf = 0, left = 0, told = '', sized = ''
  let lost = null, from = null, clear = 0, veil = null, sign = null, joy = 0, munched = 0
  let cheered = false, wonAt = 0 // the win was shown, and when
  let eaten = [], seen = null, moves = new Map() // the sweets so far, the one that lies there, what the cleaners do besides the rules
  const u = () => 1.07 * Math.sqrt(fit.sx * fit.sy)
  const i = () => placeOf(s.level)

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const show = () => { const t = `${s.score} ${s.level} ${s.lives}`; if (t !== told) { told = t; host.current.onScore(s.score, s.level, Math.max(0, s.lives)) } }
  const note = () => { was = [s.pac, ...s.chasers].map(({ x, y }) => [x, y]) }
  const begin = () => {
    s = newRun(host.current.cfg)
    feel.clear()
    lost = from = veil = sign = seen = null; clear = joy = left = 0; cheered = false; eaten = []; moves.clear()
    note()
    setMode('ready')
    show()
  }

  /* ── What happened ───────────────────────────────── */
  const spot = (o) => [X(o.x), Y(o.y)]
  const on = {
    go() { sfx.beep({ freq: 620, type: 'triangle', dur: 0.09, gain: 0.06 }); sfx.beep({ freq: 930, type: 'triangle', dur: 0.16, gain: 0.06, delay: 0.09 }) },
    dot(x, y) {
      room.wipe(x, y); fluff.munch()
      munched = 1 - munched
      sfx.noise({ dur: 0.045, gain: 0.075, filterFreq: munched ? 2700 : 2000, filter: 'bandpass', filterQ: 1.4 }); sfx.beep({ freq: munched ? 330 : 262, type: 'triangle', dur: 0.05, gain: 0.03, sweep: 70 })
      if (s.left % 2) feel.sparks(X(x), Y(y), { color: ROOMS[i()].crumb, n: 2, speed: 1.1, size: 1.5, fall: 0.05, life: 16 })
    },
    power(x, y) {
      fluff.jolt()
      feel.ring(X(x), Y(y), { color: '#8fe4ff', r: 54 }); feel.sparks(X(x), Y(y), { color: ZAP, n: 20, speed: 4, size: 2.4, life: 30 }); feel.knock(1.4); feel.hold(50)
      sfx.noise({ dur: 0.3, gain: 0.09, filterFreq: 3600, sweep: -1800, filter: 'bandpass' }); [0, 0.07, 0.14, 0.21].forEach((delay, j) => sfx.beep({ freq: 330 * 1.26 ** j, type: 'square', dur: 0.08, gain: 0.035, delay })); sfx.buzz(24)
    },
    fruit(points) {
      const [x, y] = spot(TREAT)
      eaten = [...eaten, placeOf(s.level)].slice(-4); joy = 50
      feel.ring(x, y, { color: '#ffe27a', r: 44 }); feel.sparks(x, y, { color: ['#ffe27a', '#ffffff', '#ff8fc0'], n: 16, speed: 3, size: 2.4 })
      feel.say(x, y - 14, `+${points}`, { color: '#ffe27a', size: 20, life: 70 })
      sfx.coin(); sfx.beep({ freq: 1568, type: 'sine', dur: 0.4, gain: 0.05, delay: 0.14 }); sfx.buzz(16)
    },
    caught(g, points) {
      const [x, y] = spot(g), n = Math.log2(points / 100)
      feel.ring(x, y, { color: LOOKS[g.name][0], r: 46 }); feel.sparks(x, y, { color: [...LOOKS[g.name], '#ffffff'], n: 16 + n * 4, speed: 3.4 + n * 0.4, size: 3, fall: 0.1, life: 36 }); feel.knock(0.9 + n * 0.35); feel.hold(80)
      feel.say(x, y - 10, points.toLocaleString('en-US'), { color: '#ffffff', size: 15 + n * 3, life: 60 })
      ;[0, 0.06, 0.12].forEach((delay, j) => sfx.beep({ freq: 392 * 1.19 ** (n * 2 + j * 2), type: 'triangle', dur: 0.12, gain: 0.08, delay })); sfx.noise({ dur: 0.08, gain: 0.08, filterFreq: 1300 }); sfx.buzz(20)
    },
    life() { feel.say(X(2), Y(8.7), 'One more', { color: '#ffe27a', size: 15, life: 100 }); sfx.win(); joy = 90 },
    lost(g) {
      lost = { g, t: 0, end: s.lives <= 1 }
      sfx.beep({ freq: 880, type: 'triangle', dur: 0.1, gain: 0.08, sweep: 260 }); feel.hold(110); feel.knock(1.4); sfx.buzz(s.lives <= 1 ? 80 : 40)
    },
    again() { lost = null; moves.clear(); note(); if (!calm.matches) from = { t: 0, x: X(waiting(s.lives - 1)), y: Y(11.4) }; sfx.jump() },
    clear() { clear = 0; joy = CLEAR; sfx.win(); sfx.level(); feel.say(W / 2, Y(17.4), 'All clean', { color: '#ffffff', size: 30, life: 90 }) },
    end() { setMode('over'); host.current.onEnd({ level: s.level, left: s.left, total: s.total, caught: s.caught, longest: s.longest, by: lost.g.name, score: s.score }) },
  }
  const tell = (what, ...more) => on[what](...more)
  const waiting = (n) => 0.6 + n * 1.55 // where those stand that wait for their turn

  /* ── One frame ───────────────────────────────────── */
  const advance = () => { // one step of the rules
    if (s.clear) {
      if (++clear === 20) room.prepare(ctx, i(), placeOf(s.level + 1))
      if (clear < CLEAR) return
      if (s.level === GOAL && !cheered) { cheered = true; wonAt = now; joy = 9999; setMode('won'); host.current.onEnd({ won: true, lives: s.lives, level: s.level }); return }
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
      c.getContext('2d').drawImage(canvas, 0, 0)
      veil = { c, t: 0 }
      nextLevel(s); moves.clear(); seen = null; joy = 0
      sign = { text: ROOMS[i()].name, t: 0 }
      note(); show()
      return
    }
    if (point) follow()
    note()
    const modes = s.chasers.map((g) => [g.mode, g.home])
    step(s, tell)
    s.chasers.forEach((g, j) => {
      const m = moves.get(g.name) ?? {}, [x, y] = was[j + 1]
      if (modes[j][1] && !g.home && !s.ready) moves.set(g.name, { out: 0, x, y })
      if (modes[j][0] === 'eyes' && g.mode !== 'eyes' && !g.home) { moves.set(g.name, { back: 0 }); sfx.beep({ freq: 240, type: 'square', dur: 0.05, gain: 0.03 }); sfx.beep({ freq: 480, type: 'square', dur: 0.07, gain: 0.03, delay: 0.06 }) }
      if ('out' in m && ++m.out > 16) moves.delete(g.name)
      if ('back' in m && ++m.back > 16) moves.delete(g.name)
    })
    if (s.treat && !seen) { seen = { t: 0 }; sfx.beep({ freq: 1047, type: 'sine', dur: 0.12, gain: 0.05 }); sfx.beep({ freq: 1319, type: 'sine', dur: 0.2, gain: 0.05, delay: 0.1 }) }
    if (seen) { seen.t++; if (!s.treat) seen = null }
    if (s.mode === 'frightened' && s.power < 2 && Math.floor(s.power * 4) !== Math.floor((s.power + 1 / 60) * 4)) sfx.tick()
    if (s.ready === 45 && !lost) sfx.beep({ freq: 310, type: 'square', dur: 0.05, gain: 0.025 })
    show()
  }
  const swallow = (n) => { // caught: drawn in, a moment in the bag, and a sneeze
    const before = lost.t, past = (t) => before < t && lost.t >= t, [x, y] = spot(lost.g)
    lost.t += n
    if (past(12)) { sfx.noise({ dur: 0.42, gain: 0.13, filterFreq: 500, sweep: 2600, filter: 'bandpass', filterQ: 1.2 }); sfx.beep({ freq: 180, type: 'sawtooth', dur: 0.4, gain: 0.035, sweep: 420 }) }
    if (past(34)) { sfx.beep({ freq: 150, type: 'sine', dur: 0.12, gain: 0.16, sweep: -60 }); feel.knock(0.8) }
    if (past(60)) { sfx.noise({ dur: 0.2, gain: 0.16, filterFreq: 1900, sweep: -1300 }); sfx.beep({ freq: 520, type: 'triangle', dur: 0.14, gain: 0.07, sweep: -320 }); feel.sparks(x, y - 4, { color: DUST, n: 24, speed: 3.6, size: 4.4, fall: -0.01, life: 44 }); feel.knock(1.8) }
  }
  const frame = (time) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(2, (time - last) / (1000 / 60))
    last = time
    if (mode === 'paused' || !(gone > 0)) return
    const n = feel.steps(gone)
    now += gone
    if (n) {
      if (mode === 'playing') for (left += n; left >= 1; left--) { advance(); if (mode !== 'playing') { left = 0; break } }
      if (lost && lost.t < 200) swallow(n)
      fluff.move(n, s.pac.dir, mode === 'playing' && !s.pac.stands && !s.ready && !s.clear && s.pac.alive, s.mode === 'frightened' && s.pac.alive)
      friends.forEach((f) => f.move(n, 'down', false, false))
      if (from && (from.t += n) >= HOP) { from = null; fluff.jolt(); const [x, y] = spot(s.pac); feel.sparks(x, y + 8, { color: DUST, n: 8, speed: 1.6, size: 3, life: 20 }) }
    }
    joy -= gone
    if (veil && (veil.t += gone) > 44) veil = null
    if (sign && (sign.t += gone) > 130) sign = null
    draw()
  }

  /* ── The picture ─────────────────────────────────── */
  // Between two steps, so that it runs smoothly on every screen. Near the way
  // under the furniture it is there twice: half in here, half over there.
  const place = (o, j) => {
    const [x0, y0] = was[j], far = Math.abs(o.x - x0) + Math.abs(o.y - y0) > 1.5, t = mode === 'playing' && !far ? left : 1
    return [x0 + (o.x - x0) * (far ? 1 : t), y0 + (o.y - y0) * (far ? 1 : t)]
  }
  const twice = (x, paint) => { paint(X(x)); if (x < 1) paint(X(x + COLS)); if (x > COLS - 2) paint(X(x - COLS)) }
  const shade = (x, y, r) => { ctx.fillStyle = 'rgba(10,4,16,0.42)'; ctx.beginPath(); ctx.ellipse(x + 0.6, y + 9 * r, 9 * r, 3.6 * r, 0, 0, 7); ctx.fill() }

  const cleaner = (g, j) => {
    let [x, y] = place(g, j + 1), size = u()
    const m = moves.get(g.name), held = lost?.g === g
    if (m && 'out' in m && !calm.matches) { // through the curtain of its house
      const t = ease(part((m.out + left) / 16)), way = t < 0.4 ? [m.x + (DOOR.x - m.x) * t / 0.4, m.y] : [DOOR.x, m.y + (DOOR.y - m.y) * (t - 0.4) / 0.6]
      x = way[0] + (x - way[0]) * t ** 3; y = way[1] + (y - way[1]) * t ** 3
    }
    if (m && 'back' in m && !calm.matches) size *= Math.max(0.3, pop(part(m.back / 14)))
    const soon = g.leaves - s.eaten, sleep = mode !== 'over' && (s.clear || (s.ready ? s.ready > 40 - j * 8 && !lost : g.home && soon > 4) || mode === 'ready')
    const full = held && !calm.matches ? (lost.t < 60 ? ease(part((lost.t - 20) / 16)) + (lost.t > 34 ? Math.sin(lost.t * 0.7) * 0.07 : 0) : -0.16 * (1 - part((lost.t - 60) / 14))) : 0
    const bob = calm.matches || lost ? 0 : g.home ? Math.sin(now / 13 + j * 2) * 1.1 : Math.sin(now * 0.42 + j) * 0.35
    twice(x, (px) => {
      if (g.mode !== 'eyes') shade(px, Y(y), size)
      drawCleaner(ctx, g.name, px, Y(y) + bob, { t: now + j * 40, dir: g.dir, mode: g.mode, late: s.power < 2, size, sleep, full, glad: (held && lost.t > 34 && lost.t < 60) || (mode === 'over' && !held), away: held && lost.t < 34 })
    })
    if (g.mode === 'eyes' && !calm.matches && mode === 'playing' && Math.floor(now) % 3 === 0) feel.sparks(X(x), Y(y) + 4, { color: LOOKS[g.name][0], n: 1, speed: 0.4, size: 2, life: 18 })
  }
  const hero = () => {
    const size = u() * 1.04, [x, y] = place(s.pac, 0), danger = !s.power && s.chasers.some((g) => g.mode === 'normal' && !g.home && Math.hypot(g.x - s.pac.x, g.y - s.pac.y) < 3.4)
    if (lost) return gone(size)
    if (from) { const t = from.t / HOP, e = ease(t), px = from.x + (X(x) - from.x) * e, py = from.y + (Y(y) - from.y) * e; shade(px, py, size * 0.8); drawFluff(ctx, fluff, px, py - Math.sin(t * Math.PI) * 60, { size, mood: 'glad' }); return }
    const charged = s.mode === 'frightened' && s.power > 0, joyful = s.clear || joy > 0 || mode === 'ready' && Math.sin(now / 60) > 0.86
    const leap = s.clear && !calm.matches ? Math.abs(Math.sin(clear * 0.17)) * 12 : 0
    twice(x, (px) => {
      if (charged) glow(ctx, px, Y(y), 30, '#8fe4ff', 0.55)
      shade(px, Y(y), size)
      drawFluff(ctx, fluff, px, Y(y) - leap, { size, mood: charged ? 'brave' : joyful ? 'glad' : danger ? 'fear' : 'calm' })
      if (charged) { // how long the charge still lasts
        const t = part(s.power / s.full), late = s.power < 2
        ctx.lineCap = 'round'
        for (const [c, w, a] of [['rgba(16,10,30,0.4)', 3.4, 1], [late ? '#ff8a5a' : '#8fe4ff', 2.6, t]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(px, Y(y), 19 * size, -Math.PI / 2, -Math.PI / 2 + a * 6.283); ctx.stroke() }
      }
    })
  }
  const gone = (size) => {
    const [x, y] = place(s.pac, 0), [gx, gy] = spot(lost.g), t = lost.t
    if (calm.matches) { shade(X(x), Y(y), size); drawFluff(ctx, fluff, X(x), Y(y), { size, mood: 'flat' }); return }
    if (t < 34) { // stretched toward the cleaner, and in
      const e = ease(part((t - 10) / 22)), dx = gx - X(x), dy = gy - Y(y), pull = Math.sin(e * Math.PI) * 0.5
      drawFluff(ctx, fluff, X(x) + dx * e, Y(y) + dy * e, { size: size * (1 - e * 0.8), mood: 'fear', turn: e * 5, long: pull })
      return
    }
    if (t < 60) return
    const e = part((t - 60) / 22), side = gx < W / 2 ? 1 : -1, px = gx + side * 24 * ease(e), py = gy + 2 - Math.sin(e * Math.PI) * 26 // out again, and flat on its back
    shade(px, gy + 2, size * 0.9)
    drawFluff(ctx, fluff, px, py, { size: size * (0.5 + 0.45 * part(e * 2)), mood: 'flat', turn: side * (1 - e) * -6 })
  }
  // The empty corners beside the ways under the furniture: who waits for a
  // turn, and what sweet things there were.
  const corners = () => {
    for (let n = 0; n < s.lives - 1; n++) {
      const x = X(waiting(n)), y = Y(11.4), f = friends[n % 4], hop = joy > 0 && !calm.matches ? Math.abs(Math.sin(joy * 0.17 + n)) * 7 : 0
      shade(x, y, 0.9); drawFluff(ctx, f, x, y - hop, { size: 0.92 * u(), mood: lost ? 'fear' : joy > 0 ? 'glad' : 'calm' })
    }
    eaten.forEach((n, j) => room.treat(ctx, n, X(COLS - 1.1 - (j % 3) * 1.6), Y(11.4), 0.66))
  }
  const pickups = () => {
    const beat = calm.matches ? 0 : Math.sin(now / 9)
    for (const [x, y] of BATTERIES) if (s.grid[y][x] === 'o') { glow(ctx, X(x), Y(y), 24 + beat * 3, '#8fe4ff', 0.55); room.battery(ctx, X(x), Y(y) - 1 + beat, 1.02 * u() * (1 + beat * 0.05)) }
    if (s.left < 13) for (const [y, row] of s.grid.entries()) for (const [x, c] of row.entries()) if (c === '.') glow(ctx, X(x), Y(y), 15 + beat * 3, ROOMS[i()].crumb, 0.8)
    if (s.treat && seen) {
      const [x, y] = spot(TREAT), late = s.treat.left < 3 && !calm.matches && Math.floor(s.treat.left * 5) % 2
      glow(ctx, x, y, 34, '#ffe27a', 0.6)
      if (late) ctx.globalAlpha = 0.45
      room.treat(ctx, i(), x, y - 1 + beat, 1.04 * u() * (calm.matches ? 1 : Math.max(0.1, pop(part(seen.t / 16)))))
      ctx.globalAlpha = 1
    }
  }

  function draw() {
    if (!s) return
    if (sized !== (sized = `${canvas.width}x${canvas.height}`)) { canvas.dataset.k = canvas.width / view.w; room.size() }
    feel.before(ctx, view)
    room.ground(ctx, i())
    room.crumbs(ctx, i(), s)
    corners()
    ctx.save(); ctx.beginPath(); ctx.rect(X(-0.5) - 5, view.top - 40, X(COLS - 0.5) - X(-0.5) + 10, view.h + 80); ctx.clip()
    pickups()
    // Whoever stands lower is in front.
    const all = s.chasers.map((g, j) => [g.home ? 0 : g.y, () => cleaner(g, j)])
    if (!lost || lost.t < 60) all.push([s.pac.y + 0.01, hero])
    all.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint())
    if (lost?.t >= 60) hero()
    ctx.restore()
    room.over(ctx, i(), now)
    if (veil) { ctx.globalAlpha = 1 - ease(veil.t / 44); ctx.drawImage(veil.c, view.left, view.top, view.w, view.h); ctx.globalAlpha = 1 }
    feel.after(ctx)
    if (sign) {
      const size = Math.max(24, 20 * view.dot)
      ctx.globalAlpha = Math.min(1, sign.t / 12, (130 - sign.t) / 25)
      say(ctx, sign.text[0].toUpperCase() + sign.text.slice(1), W / 2, Y(17) + textSize(ctx, size) * 0.36, '#ffffff', size, 800)
      ctx.globalAlpha = 1
    }
  }

  /* ── Keys, mouse, finger ─────────────────────────── */
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }
  const steer = (dir) => { if (mode === 'ready') { setMode('playing'); sfx.beep({ freq: 392, type: 'triangle', dur: 0.12, gain: 0.05 }) } if (mode === 'playing' && !s.clear) s.pac.next = dir }
  const toggle = () => { letGo(); if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') }
  const goOn = () => { if (mode === 'won') { letGo(); setMode('playing') } }
  const key = (e) => {
    if (e.code === 'Enter' && !e.repeat && now - wonAt > 40) goOn()
    const dir = KEYS[e.code]
    if ((!dir && e.code !== 'KeyP') || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || e.target.closest?.('input, [role="slider"]')) return
    e.preventDefault()
    if (e.repeat) return
    if (dir) steer(dir); else toggle()
  }
  // A finger swipes; a tap or the mouse shows where to go, and held down it
  // leads the way.
  let point = null
  const toward = () => {
    const [px, py] = spot(s.pac), dx = point.at[0] - px, dy = point.at[1] - py, across = Math.abs(dx) > Math.abs(dy)
    const ways = [dx < 0 ? 'left' : 'right', dy < 0 ? 'up' : 'down']; if (!across) ways.reverse()
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 9) return null
    const second = Math.min(Math.abs(dx), Math.abs(dy)) > 9 ? ways[1] : null
    return canGo(s, ways[0]) || !second || !canGo(s, second) ? ways[0] : second
  }
  const follow = () => { if (point.leads) { const dir = toward(); if (dir) s.pac.next = dir } }
  const down = (e) => {
    if (e.button) return
    point = { id: e.pointerId, x: e.clientX, y: e.clientY, at: view.at(e), leads: e.pointerType === 'mouse', swiped: false }
    if (point.leads) steer(toward() ?? s.pac.next)
  }
  const drag = (e) => {
    if (point?.id !== e.pointerId) return
    point.at = view.at(e)
    if (point.leads) return
    const dx = e.clientX - point.x, dy = e.clientY - point.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
    steer(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down')
    Object.assign(point, { x: e.clientX, y: e.clientY, swiped: true })
  }
  const lift = (e) => { if (point?.id !== e.pointerId) return; if (!point.leads && !point.swiped && e.type === 'pointerup') steer(toward() ?? s.pac.next); point = null }
  const letGo = () => { point = null }
  const away = () => { letGo(); if (document.hidden && mode === 'playing') setMode('paused') }
  const heard = [[window, 'keydown', key], [canvas, 'pointerdown', down], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([target, what, does]) => target.addEventListener(what, does))

  begin()
  raf = requestAnimationFrame((t) => { last = t; frame(t); draw() })
  return {
    begin, steer, toggle, goOn,
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([target, what, does]) => target.removeEventListener(what, does)) },
  }
}
