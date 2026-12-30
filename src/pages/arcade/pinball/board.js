// The table under the hands of the player: keys, fingers, loop, picture, sound.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, best, onMode, onShow, onAgain }
//   board.begin()  a new game · board.toggle()  pause, go on
//
// modes: ready (the first ball waits), playing, paused, over
import { glow, say } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import makeParts, { DRUMS } from './parts.js'
import { BUMPERS, H, TILT_STEPS, W, newGame, nudge, pullOf, step, towards } from './rules.js'
import { DIAL, LANES, OTHER_AT, SCORE, STARS, SUN, lampsOf, paintRoom, paintTable } from './table.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const finger = window.matchMedia('(pointer: coarse)')
const TAP = 4 // steps a flipper stays up at least, however short the press
const near = (v, to, by) => (Math.abs(to - v) < 0.004 ? to : v + (to - v) * Math.min(1, by))

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), parts = makeParts(), due = fixedSteps()
  const view = stageCanvas(canvas, W, H, { box: [0, -9, W, H + 13], up: 0.4, redraw: () => draw(1) })
  const roll = sfx.going({ filterFreq: 190, filterQ: 0.6 })
  const hands = { left: false, right: false, pull: false }, taps = { left: 0, right: 0 }
  let s, look, mode = 'ready', last = 0, raf = 0, ended = 0, shown = '', told = 0, k = 0

  const done = () => mode === 'over' || mode === 'won' // won: the dial was lit once at least
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const begin = () => {
    s = newGame(host.current.cfg)
    look = {
      t: 0, drums: Array(DRUMS).fill(0), dial: 0, stars: [0, 0, 0], lanes: LANES.map(() => ({ is: false, on: 0 })),
      bumpers: BUMPERS.map(() => ({ lit: 0, down: 0 })), slings: [0, 1].map(() => ({ bend: 0, v: 0, lit: 0 })), targets: s.targets.map(() => ({ up: 1, v: 0, lit: 0 })),
      dead: 0, dark: 0, shift: { x: 0, y: 0, vx: 0, vy: 0 }, show: 0, rise: 0, roll: 0, shine: 0, best: host.current.best, told: false, over: 0,
      run: 0, runs: 0, lit: 0, news: null,
    }
    feel.clear()
    setMode('ready')
    show(true)
  }

  const show = (now) => {
    const t = performance.now()
    if (!now && t - told < 100) return
    const ui = { score: s.score, balls: s.left, multi: s.multi, bar: Math.round(towards(s) * 50) / 50, hits: s.hits, banks: s.banks, short: Math.max(0, s.next - s.score), lit: look.lit, run: look.runs }
    const text = JSON.stringify(ui)
    if (text === shown) return
    shown = text; told = t
    host.current.onShow(ui)
  }

  /* ── What happened: seen and heard ───────────────── */
  const bells = (list, gap = 0.09, force = 0.7) => list.forEach((at, i) => strike('bell', force, { at, delay: i * gap }))
  // One thing at a time is written across the table, the more important one.
  const announce = (text, weight, { size = 26, color = '#ffe08a', life = 80 } = {}) => {
    if (!look.news || weight >= look.news.weight) look.news = { text, weight, size, color, life, t: 0 }
  }
  const on = {
    launch(power) {
      strike('coil', 0.5 + power * 0.4); strike('steel', power * 0.8)
      sfx.noise({ dur: 0.22, gain: 0.05 * power, filterFreq: 900, sweep: 1500, filter: 'bandpass' })
      sfx.buzz(12); feel.knock(power * 0.8)
      if (mode === 'ready') setMode('playing')
    },
    rail(x, y, into) {
      if (into < 0.7) return
      strike('steel', into / 15)
      if (into > 5) feel.sparks(x, y, { color: ['#ffffff', '#ffe2a8'], n: Math.min(7, into * 0.5), speed: 1.6 + into * 0.1, size: 1.5, life: 16, fall: 0.03 })
    },
    rubber(i, x, y, into) { strike('rubber', into / 16) },
    flip(i, x, y, turn) {
      strike('rubber', 0.4 + turn * 1.6)
      feel.sparks(x, y, { color: ['#fff7e4', '#ffc98a'], n: 5, speed: 2, size: 1.7, life: 16, dir: -Math.PI / 2, wide: 1.8 })
    },
    sling(i, x, y, into) {
      strike('coil', 0.55); strike('rubber', 0.4 + into / 20); strike('bell', 0.35, { at: 523 })
      const q = look.slings[i]; q.lit = 1; q.v = calm.matches ? 0 : 3.2
      feel.sparks(x, y, { color: i ? ['#cfe2ff', '#8fb8ff'] : ['#ffe3a0', '#ff9a5c'], n: 8, speed: 2.6, size: 1.9, life: 20 })
      sfx.buzz(8)
    },
    bumper(i, x, y) {
      const q = look.bumpers[i], [bx, by, r] = BUMPERS[i]
      q.lit = q.down = 1
      look.run += 1; look.runs = Math.max(look.runs, look.run)
      strike('coil', 0.85); strike('bell', 0.75, { at: [880, 698.5, 784][i] })
      feel.ring(bx, by, { color: ['#ffe3a0', '#ff9a5c', '#a9ccff'][i], r: r + 30, life: 16, width: 3 })
      feel.sparks(x, y, { color: ['#ffffff', '#ffe3a0'], n: 7, speed: 3, size: 1.8, life: 18 })
      feel.knock(0.55); sfx.buzz(8)
    },
    target(i) {
      const t = s.targets[i], q = look.targets[i]
      q.lit = 1
      strike('wood', 0.9, { size: 0.7 }); strike('bell', 0.8, { at: 1046.5 })
      feel.ring(t.x + 15, t.y + 4, { color: '#ffe3a0', r: 34, life: 18 })
      feel.say(t.x + 15, t.y + 34, '250', { color: '#fff3cf', size: 15, life: 40 })
      sfx.buzz(10)
    },
    bank() {
      for (const q of look.targets) q.v = 0
      bells([784, 1046.5, 1318.5], 0.08, 0.85); strike('coil', 0.9, { delay: 0.26 })
      announce('All three: 1,000', 2, { size: 24 })
      feel.ring(W / 2, 284, { color: '#ffd23f', r: 90, life: 26 }); feel.knock(1)
      look.show = 50
    },
    multi() {
      look.dial = 12; look.show = 150
      bells([784, 1046.5, 784, 1046.5, 784, 1046.5, 1318.5], 0.075, 0.9); strike('coil', 1)
      announce('Multiball', 4, { size: 44, life: 110 })
      feel.ring(...SUN, { color: '#ffd23f', r: 190, life: 34, width: 6 }); feel.sparks(W / 2, 170, { color: ['#ffe08a', '#ffffff', '#ff8a4a'], n: 34, speed: 5 })
      feel.knock(2.2); feel.hold(80); sfx.buzz(60)
    },
    nudge(side, spare) {
      push(side)
      strike('wood', 0.7, { size: 1.6 })
      if (spare === 1) announce('One more and it tilts', 1, { size: 20, color: '#ffd0bd', life: 60 })
    },
    loop() { announce(finger.matches ? 'Stuck? Swipe up' : 'Stuck? Push with N', 2, { size: 22, life: 130 }) },
    tilt(side) {
      push(side)
      look.news = null
      sfx.beep({ freq: 104, type: 'sawtooth', dur: 0.5, gain: 0.09, sweep: -40 }); strike('coil', 1, { size: 1.6 }); sfx.buzz(140)
      feel.knock(2.4)
    },
    back() { strike('coil', 0.8); bells([523, 659], 0.08, 0.4) },
    saved() {
      look.run = 0; look.rise = calm.matches ? 1 : 0
      strike('wood', 0.5, { size: 1.3 }); bells([659, 880, 1175], 0.09, 0.6); sfx.buzz(25)
      announce('Ball saved', 2, { size: 28, life: 70 })
    },
    drain(x, more) {
      strike('wood', 0.75, { size: 1.3 }); strike('steel', 0.3, { delay: 0.09 }); strike('steel', 0.18, { delay: 0.17 })
      if (more) return
      look.run = 0
      for (const l of look.lanes) l.is = false
      if (s.over) return
      look.rise = calm.matches ? 1 : 0; look.roll = 1
      bells([659, 523, 440], 0.13, 0.5); sfx.buzz(40)
    },
  }
  const tell = (what, ...more) => on[what]?.(...more)
  const push = (side) => { if (!calm.matches) { look.shift.vx += Math.sign(side || 1) * 2.4; look.shift.vy -= 2.6 } }

  /* ── One frame ───────────────────────────────────── */
  // What only the eye needs moves with the time that has gone, not with steps.
  const move = (n) => {
    look.t += n
    const still = calm.matches, spring = (q, to, stiff, damp) => { q.v = (q.v + (to - q.bend) * stiff * n) * damp ** n; q.bend += q.v * n }
    for (let i = 0; i < DRUMS; i++) {
      const to = Math.floor(s.score / 10 ** (DRUMS - 1 - i)) % 10, was = look.drums[i], far = (((to - was) % 10) + 10) % 10
      if (far < 0.004 || far > 9.996) { look.drums[i] = to; continue }
      const next = still ? to : was + Math.min(far, Math.max(0.05, Math.min(0.34, far * 0.24)) * n)
      if (Math.floor(next) !== Math.floor(was) && i < 6) strike('wood', 0.14, { size: 0.45 })
      look.drums[i] = next % 10
    }
    const full = towards(s) * 12
    look.dial = look.show && s.multi && look.dial > full ? look.dial : near(look.dial, full, 0.14 * n)
    look.show = Math.max(0, look.show - n)
    for (const b of look.bumpers) { b.lit = Math.max(0, b.lit - 0.055 * n); b.down = still ? 0 : Math.max(0, b.down - 0.13 * n) }
    for (const q of look.slings) { spring(q, 0, 0.42, 0.72); q.lit = Math.max(0, q.lit - 0.06 * n) }
    look.targets.forEach((q, i) => {
      q.lit = Math.max(0, q.lit - 0.08 * n)
      if (s.targets[i].hit) q.up = still ? 0 : Math.max(0, q.up - 0.16 * n)
      else { q.v = (q.v + (1 - q.up) * 0.16 * n) * 0.74 ** n; q.up = still ? 1 : q.up + q.v * n }
    })
    look.dead = near(look.dead, s.tilted > 0 ? 1 : 0, 0.2 * n)
    look.dark = near(look.dark, s.tilted > 0 ? 0.62 : s.over ? 0.4 : 0, 0.09 * n)
    look.rise = Math.min(1, look.rise + 0.05 * n); look.roll = Math.max(0, look.roll - 0.05 * n)
    look.shine = Math.max(0, look.shine - 0.008 * n)
    if (look.news && (look.news.t += n) > look.news.life) look.news = null
    const q = look.shift
    q.vx = (q.vx - q.x * 0.24 * n) * 0.8 ** n; q.vy = (q.vy - q.y * 0.24 * n) * 0.8 ** n; q.x += q.vx * n; q.y += q.vy * n
    // Lamps in the lanes come on under a ball and stay on until the last one is gone.
    look.lit = 0
    look.lanes.forEach((l, i) => {
      if (!l.is && !s.waiting && !s.tilted && s.balls.some((b) => Math.hypot(b.x - LANES[i].x, b.y - LANES[i].y) < 15)) { l.is = true; strike('bell', 0.16, { at: LANES[i].day ? 1174.7 : 987.8 }) }
      l.on = near(l.on, l.is && !s.tilted ? 1 : 0, 0.3 * n)
      if (l.is) look.lit += 1
    })
    if (look.lit === LANES.length) {
      look.show = 90; for (const l of look.lanes) l.is = false
      bells([523, 659, 784, 1046.5, 1318.5], 0.07, 0.6); announce('Every arrow lit', 3)
    }
    if (!look.told && look.best > 0 && s.score > look.best) {
      // The old machines knock on wood when somebody beats the best.
      look.told = true; look.shine = 1
      strike('wood', 1, { size: 0.85, gain: 1.5 }); feel.say(W / 2, 84, 'New best', { color: '#ffe08a', size: 24, life: 90 }); feel.knock(1)
    }
  }

  let was = [false, false]
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), steps = due(now)
    last = now
    if (mode === 'paused' || !gone) { roll.to(0); return }
    if (done() && !feel.busy && !look.shine && !look.news && now - ended > 1600) { roll.to(0); return }
    s.cfg = host.current.cfg
    const free = feel.steps(gone)
    if (!done() && free) {
      ;[hands.left, hands.right].forEach((held, i) => { if (held !== was[i]) { was[i] = held; if (s.tilted <= 0) strike(held ? 'coil' : 'wood', held ? 0.5 : 0.16) } })
      for (let i = 0; i < steps && !s.over; i++) {
        for (const b of s.balls) { b.px = b.x; b.py = b.y }
        s.flips.forEach((f) => { f.was = f.at })
        step(s, { left: hands.left || taps.left > 0, right: hands.right || taps.right > 0, pull: hands.pull }, tell)
        taps.left--; taps.right--
      }
      if (hands.pull && s.waiting && s.pull < 26.5 && Math.floor(s.pull / 3) !== look.pull) { look.pull = Math.floor(s.pull / 3); sfx.noise({ dur: 0.03, gain: 0.03 + s.pull * 0.0016, filterFreq: 900 + s.pull * 60, filter: 'bandpass', filterQ: 2 }) }
      if (s.over) { ended = now; sfx.beep({ freq: 220, type: 'triangle', dur: 0.7, gain: 0.08, sweep: -150 }); bells([523, 440, 349, 262], 0.16, 0.6); setMode(s.multi ? 'won' : 'over') }
    }
    const fast = s.waiting || s.over ? 0 : Math.max(...s.balls.map((b) => Math.hypot(b.vx, b.vy)))
    roll.to(Math.min(0.09, fast * 0.0065), 130 + fast * 26)
    move(gone)
    draw(free ? due.part : 1)
    show(s.over)
  }

  /* ── The picture ─────────────────────────────────── */
  // Which lamp is how bright: what is reached, or a light that runs round.
  const chase = (i, n, speed) => { const at = (look.t * speed) % n, far = (at - i + n) % n; return Math.max(0, 1 - far / 4) }
  const lamp = (i, n, own) => (look.show && !calm.matches ? Math.max(chase(i, n, 0.36), chase((i + n / 2) % n, n, 0.36)) : own)
  function draw(part) {
    if (!look) return
    const scale = canvas.width / view.w
    if (k !== scale) { k = scale; canvas.dataset.k = scale }
    parts.ready(ctx)
    view.stamp(ctx, 'room', '', (g) => paintRoom(g, view))
    ctx.globalCompositeOperation = 'lighter'
    if (view.left < -90) OTHER_AT.forEach((x, side) => lampsOf(side).forEach((l, i) => { const on = calm.matches ? 0.4 : 0.5 + 0.5 * Math.sin(look.t * 0.03 - i * 0.7 + side * 2); if (on > 0.05) glow(ctx, x + l.x, l.y, 24, l.colour, on * 0.42) }))
    ctx.globalCompositeOperation = 'source-over'

    feel.before(ctx, view)
    ctx.translate(look.shift.x, look.shift.y)
    view.stamp(ctx, 'table', '', paintTable)

    const waits = mode === 'ready', on = 1 - look.dead
    ctx.globalCompositeOperation = 'source-over'
    DIAL.forEach((_, i) => parts.dial(ctx, i, on * (waits && !calm.matches ? chase(i, 12, 0.1) * 0.9 : lamp(i, 12, Math.max(0, Math.min(1, look.dial - i))))))
    STARS.forEach((_, i) => { look.stars[i] = near(look.stars[i], i < s.multi ? 1 : 0, 0.1); parts.star(ctx, i, on * Math.max(look.stars[i], lamp(i, 3, 0) * (look.show ? 1 : 0))) })
    look.lanes.forEach((l, i) => parts.lane(ctx, i, on * lamp(i, LANES.length, l.on)))

    const at = (b) => [b.px === undefined || (s.waiting && b === s.balls[0]) ? b.x : b.px + (b.x - b.px) * part, b.py === undefined || (s.waiting && b === s.balls[0]) ? b.y : b.py + (b.y - b.py) * part]
    const balls = s.balls.map((b) => [b, ...at(b)])
    for (const [, x, y] of balls) if (y < 640) parts.ballShade(ctx, x, y)
    parts.plunger(ctx, s.pull, s.waiting, calm.matches)
    look.targets.forEach((t, i) => parts.target(ctx, i, Math.max(0, t.up), t.lit > 0.4))
    look.slings.forEach((q, i) => parts.sling(ctx, i, q.bend, q.lit))
    s.flips.forEach((f, i) => parts.flipper(ctx, i, f.was === undefined ? f.at : f.was + (f.at - f.was) * part, look.dead))
    look.bumpers.forEach((b, i) => parts.bumper(ctx, i, b.down, on * b.lit))
    for (const [b, x, y] of balls) {
      const lost = y > 606 // between the two plates, and under them
      if (lost) { ctx.save(); ctx.beginPath(); ctx.moveTo(122, 590); ctx.lineTo(W - 122, 590); ctx.lineTo(W - 113, H + 40); ctx.lineTo(113, H + 40); ctx.clip() }
      if (!calm.matches && !s.waiting) parts.streak(ctx, { ...b, x, y })
      parts.ball(ctx, x, y, s.waiting ? 0.5 + 0.5 * look.rise : 1)
      if (y > 636) { ctx.fillStyle = `rgba(6,3,2,${Math.min(0.9, (y - 636) / 50)})`; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill() }
      if (lost) ctx.restore()
    }
    parts.trough(ctx, Math.max(0, s.left - 1), look.roll)
    parts.saver(ctx, on * (s.over || !s.saver ? 0 : s.saver > 180 || calm.matches ? 1 : 0.5 + 0.5 * Math.sin(look.t * 0.35)))
    if (look.dark > 0.01) { ctx.fillStyle = `rgba(9,4,6,${look.dark})`; ctx.fillRect(4, -46, W - 8, H + 54) }
    parts.drums(ctx, look.drums, look.shine)
    if (look.shine) glow(ctx, W / 2, SCORE.y + 12, 120, '#ffc23d', look.shine * 0.5)
    parts.glass(ctx)
    if (look.news) {
      const { text, size, color, t, life } = look.news, grow = calm.matches ? 1 : t < 9 ? 0.6 + t * 0.055 : 1 + Math.max(0, 0.095 - (t - 9) * 0.012)
      ctx.globalAlpha = Math.min(1, (life - t) / 14)
      say(ctx, text, W / 2, 252, color, Math.max(size, size * 0.72 * view.dot) * grow, 800)
      ctx.globalAlpha = 1
    }
    if (s.tilted > 0) {
      const big = Math.max(46, 30 * view.dot), small = Math.max(17, 14 * view.dot)
      say(ctx, 'Tilt', W / 2, 262, '#ffb199', big, 800)
      say(ctx, `Flippers back in ${Math.ceil(s.tilted / 60)}`, W / 2, 262 + small * 1.7, '#fff1de', small, 600)
      ctx.fillStyle = 'rgba(255,241,222,0.25)'; ctx.fillRect(W / 2 - 70, 262 + small * 2.3, 140, 4)
      ctx.fillStyle = '#ffb199'; ctx.fillRect(W / 2 - 70, 262 + small * 2.3, 140 * (1 - s.tilted / TILT_STEPS), 4)
    }
    feel.after(ctx)
  }

  /* ── Hands ───────────────────────────────────────── */
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'pull', ArrowDown: 'pull', KeyN: 'nudge', Enter: 'go' }
  // How long the plunger was held is read from the events, not from the pictures
  // in between: on a slow machine a click can begin and end between two of them.
  let since = null
  const grip = (e) => { if (since === null && s.waiting && (mode === 'ready' || mode === 'playing')) since = e.timeStamp }
  const launch = (e) => {
    if (s.waiting && (since !== null || s.pull > 0)) s.pull = Math.max(s.pull, pullOf(since === null ? 0 : e.timeStamp - since))
    since = null
  }
  const key = (e) => {
    const what = KEYS[e.code], pressed = e.type === 'keydown'
    if (!what || (pressed && (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')))) return
    if (pressed && what === 'pull') e.preventDefault()
    if (what in hands) {
      if (what === 'pull') (pressed ? grip : launch)(e); else if (pressed && !e.repeat) taps[what] = TAP
      hands[what] = pressed
      return
    }
    if (!pressed || e.repeat) return
    if (what === 'nudge') { if (mode === 'playing') nudge(s, tell) } else if (done() && last - ended > 700) host.current.onAgain()
  }
  // The left half of the stage is the left flipper, the right half the right one:
  // two fingers, two flippers. A stroke upwards pushes the machine.
  const fingers = new Map()
  const read = () => {
    const sides = [...fingers.values()].map((f) => f.left)
    hands.left = sides.includes(true); hands.right = sides.includes(false); hands.pull = sides.length > 0 && s.waiting
  }
  const isLeft = (e) => { const r = area.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 }
  const press = (e) => { if (e.button) return; const left = isLeft(e); fingers.set(e.pointerId, { left, y: e.clientY, done: false }); taps[left ? 'left' : 'right'] = TAP; grip(e); read() }
  const slide = (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    f.left = isLeft(e)
    if (!f.done && f.y - e.clientY > 46 && mode === 'playing' && !s.waiting) { f.done = true; nudge(s, tell) }
    read()
  }
  const lift = (e) => { if (!fingers.delete(e.pointerId)) return; read(); if (!fingers.size) launch(e) }
  const still = (e) => e.preventDefault() // or Chrome swallows the tap that follows a flick
  const letGo = () => { fingers.clear(); hands.left = hands.right = hands.pull = false; since = null; s.pull = 0 }
  const pause = () => { if (mode === 'playing') { letGo(); setMode('paused') } }
  const away = () => { if (document.hidden) pause() }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [area, 'pointerdown', press], [area, 'touchstart', still], [window, 'pointermove', slide], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: !/keydown|touchstart/.test(what) }))

  raf = requestAnimationFrame((now) => { last = now; frame(now) })
  return {
    begin,
    pause,
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); roll.stop(); view.stop(); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
