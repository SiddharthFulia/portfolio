// The board of Icy Tower: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, host)
//   host.current = { cfg, best, onMode, onScore, onEnd }
//   board.begin()  a new climb · board.toggle()  pause, go on
//
// modes: ready, playing, falling (out of the lava and onto a floe), paused, over
import { glow, say, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { pick } from '../../../components/arcade/scenery'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawKid, makeKid } from './kid.js'
import { EYE, FLOOR, GOAL, H, HALF, W, WALL, newRun, step } from './rules.js'
import { LEDGE_AT, PLACES, makeShaft, paintLedge, placeOf } from './shaft.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const JUMP = 58, SIT = 64 // frames from the lava to the floe, and how long it cools down there
const CHAIN = ['#ffffff', '#ffffff', '#a9ecff', '#8ff5d8', '#d9b8ff', '#ff9fd6', '#ffd25e'] // a row of kicks, 1 to 6 and more
const ease = (t) => t * t * (3 - 2 * t)
const part = (v) => Math.max(0, Math.min(1, v))

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel()
  const view = stageCanvas(canvas, W, H, { redraw: () => draw() })
  const shaft = makeShaft(view, canvas), { X } = shaft
  const hands = { left: false, right: false, up: false }, keys = {}, fingers = new Map()
  let s, kid, mode = 'ready', now = 0, last = 0, raf = 0, told = -1
  let place = 0, next = 0, turn = 0, wait = 20 // the place one is in, the one that comes
  let bits = [], cracks = [], trail = [], fall = null, sign = null, record = 0, beaten = false, won = false, flick = 0, lit = 0, growl = 0, knocks = 0

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const begin = () => {
    s = newRun(host.current.cfg, (Math.random() * 0xffffffff) >>> 0)
    kid = makeKid()
    feel.clear()
    bits = []; cracks = []; trail = []; fall = sign = null
    place = next = turn = lit = 0; beaten = won = false; record = host.current.best; told = -1
    setMode('ready')
    show()
  }
  const show = () => { if (s.floor !== told) { told = s.floor; host.current.onScore(told) } }

  /* ── Sounds ──────────────────────────────────────── */
  const bell = (n, gain = 0.07) => { const f = 620 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][Math.min(9, n)] / 12); sfx.beep({ freq: f, type: 'sine', dur: 0.55, gain }); sfx.beep({ freq: f * 2.76, type: 'sine', dur: 0.24, gain: gain * 0.4 }); sfx.beep({ freq: f * 5.4, type: 'sine', dur: 0.07, gain: gain * 0.2 }) }
  const bleat = (freq, long, delay = 0) => { for (let i = 0; i < long; i++) sfx.beep({ freq: freq + (i % 2 ? 34 : -16) - i * 5, type: 'sawtooth', dur: 0.055, gain: 0.05, delay: delay + i * 0.045 }) }
  const crack = (gain) => { sfx.noise({ dur: 0.06, gain, filterFreq: 3400, sweep: -1900, filter: 'bandpass', filterQ: 0.7 }); sfx.noise({ dur: 0.16, gain: gain * 0.5, filterFreq: 5200, sweep: -2400, filter: 'highpass', delay: 0.03 }) }
  const hooves = (gain = 0.08) => [0, 0.045].forEach((delay) => sfx.noise({ dur: 0.03, gain, filterFreq: 1500, sweep: -700, filter: 'bandpass', filterQ: 1.4, delay }))
  const hiss = (dur, gain) => sfx.noise({ dur, gain, filterFreq: 6200, sweep: -4200, filter: 'highpass' })

  /* ── What happened ───────────────────────────────── */
  // Everything that flies stays where it is in the tower while the picture moves: y is counted from the ground.
  const fling = (kind, x, y, n, { speed = 3, dir = -Math.PI / 2, wide = 2, fallBy = 0.16, size = 3, life = 40, color = '#ffffff' } = {}) => {
    if (calm.matches) return
    for (let i = 0; i < n && bits.length < 130; i++) { const a = dir + (Math.random() - 0.5) * wide, v = speed * (0.35 + Math.random() * 0.9); bits.push({ kind, x, y: y - s.up, vx: Math.cos(a) * v, vy: Math.sin(a) * v, fallBy, size: size * (0.6 + Math.random() * 0.8), a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, t: 0, life: life * (0.6 + Math.random() * 0.7), color: Array.isArray(color) ? color[i % color.length] : color }) }
  }
  const snow = (x, y, n, speed) => fling('dot', x, y, n, { speed, wide: 2.7, size: 2.4, life: 26, color: ['#ffffff', '#dff2ff'] })
  const on = {
    kick(side, chain, hop) {
      const x = shaft.faces[side < 0 ? 0 : 1], y = s.y - 18, strong = hop ? 0.4 : Math.min(1.6, 0.7 + chain * 0.16)
      kid.push(side)
      cracks.push({ x, side, y: y - s.up, size: 13 + strong * 16, seed: ++knocks * 13, t: 0, text: chain > 1 && !hop ? `×${chain}` : null, color: CHAIN[Math.min(6, chain)] })
      if (cracks.length > 16) cracks.shift()
      fling('shard', x, y, Math.round(5 + strong * 8), { speed: 3 + strong * 2.4, dir: side < 0 ? -0.5 : Math.PI + 0.5, wide: 2.2, size: 4.4, fallBy: 0.26, life: 54, color: ['#ffffff', PLACES[place].ledge[0], PLACES[place].side[2]] })
      crack(0.1 + strong * 0.06); hooves(0.06); sfx.buzz(8)
      if (!hop) { bell(chain - 1, 0.05 + Math.min(0.04, chain * 0.008)); lit = 14 }
      if (chain === 5) { kid.glad = 30; sfx.win() }
      if (chain >= 5) feel.knock(0.5)
    },
    land(b, speed) {
      const hard = Math.min(1.5, speed / 620)
      kid.land(0.6 + hard * 0.8)
      b.dip = calm.matches ? 0 : 3 + hard * 3; b.vd = 0
      snow(X(s.x), s.y, Math.round(6 + hard * 8), 1.6 + hard * 1.8)
      hooves(0.06 + hard * 0.05); sfx.noise({ dur: 0.12, gain: 0.05 + hard * 0.04, filterFreq: 900, sweep: -500 })
    },
    jump(from) {
      kid.land(0.5)
      snow(X(s.x), s.y, from === 'air' ? 4 : 8, 2)
      hooves(0.05); sfx.beep({ freq: 300, type: 'triangle', dur: 0.12, gain: 0.07, sweep: 260 }); bell(0, 0.03)
    },
    end() {
      const x = X(s.x), [l, r] = shaft.faces, low = view.bottom - 176
      fall = { x, to: Math.max(l + 74, Math.min(r - 74, x + (x < W / 2 ? 60 : -60))), t: calm.matches ? JUMP - 1 : 0, pan: Math.max(0, s.heat - low), dir: x < W / 2 ? 1 : -1, dip: 0, vd: 0, sat: false }
      trail = []
      fling('spark', x, s.heat, 26, { speed: 6.5, wide: 1.8, size: 4, fallBy: 0.26, life: 46, color: ['#fff0a0', '#ff9a2a', '#ff5a1f'] })
      hiss(0.35, 0.14); bleat(520, 9, 0.05); sfx.beep({ freq: 150, type: 'sine', dur: 0.3, gain: 0.14, sweep: -80 }); sfx.buzz(60)
      feel.knock(2.6); feel.hold(80)
      setMode('falling')
    },
  }
  const tell = (what, ...more) => on[what](...more)
  const cool = (n) => {
    const f = fall
    f.t += n
    f.vd = (f.vd - f.dip * 0.09 * n) * 0.9 ** n; f.dip += f.vd * n
    if (f.t >= JUMP && !f.sat) {
      f.sat = true; f.vd = calm.matches ? 0 : 2.6
      kid.land(1.1)
      hiss(1.1, 0.17); hiss(0.4, 0.1); sfx.beep({ freq: 170, type: 'sine', dur: 0.16, gain: 0.14, sweep: -70 }); bleat(300, 5, 0.62)
      fling('steam', f.to - f.dir * 12, floeY() - 4, 18, { speed: 2.6, wide: 2.4, size: 9, fallBy: -0.02, life: 62 })
      fling('spark', f.to, floeY() + 12, 10, { speed: 3.4, wide: 2.8, size: 3, fallBy: 0.2, color: ['#ffb02e', '#ff6a1f'] })
    }
    if (f.sat && !calm.matches && f.t < JUMP + 260 && Math.random() < 0.16 * n) fling('steam', f.to - f.dir * 16, floeY() - 8, 1, { speed: 1, wide: 0.6, size: 6, fallBy: -0.012, life: 70 })
    if (mode === 'falling' && f.t > JUMP + SIT) { setMode('over'); host.current.onEnd({ floor: s.floor, most: s.most, won }) }
  }
  const heatNow = () => s.heat - (fall ? fall.pan * ease(part(fall.t / 30)) : 0)
  const floeY = () => heatNow() - 13 + fall.dip + (calm.matches ? 0 : Math.sin(now / 24) * 1.6) + (1 - ease(part((fall.t - 14) / 24))) * 74

  /* ── One frame ───────────────────────────────────── */
  const play = (n) => {
    hands.left = keys.left || [...fingers.values()].some((f) => f.what === 'left')
    hands.right = keys.right || [...fingers.values()].some((f) => f.what === 'right')
    hands.up = keys.up || flick > 0 || [...fingers.values()].some((f) => f.what === 'up')
    flick -= n
    const many = Math.ceil(n - 0.01)
    for (let i = 0; i < many; i++) step(s, n / many / 60, hands, tell)
    show()
    trail.push([X(s.x), s.y - 18 - s.up])
    if (trail.length > 26) trail.shift()
    const near = s.heat - s.y
    if (near < 210 && (growl -= n) < 0) { growl = 46; sfx.noise({ dur: 0.7, gain: 0.05 + 0.08 * part(1 - near / 210), filterFreq: 150, sweep: 60 }) }
    if (placeOf(s.floor) > next) { next = placeOf(s.floor); turn = 0; sign = { text: PLACES[next].name, t: 0 }; sfx.level() }
    if (!won && s.floor >= GOAL) { // up on the rim: the win, in the middle of a jump
      won = true; kid.glad = 160; sign = { text: 'You reached the rim', t: 0, gold: true }
      sfx.win(); for (let i = 0; i < 6; i++) bell(i + 2, 0.05)
      for (const side of [0, 1]) fling('shard', shaft.faces[side], s.y - 30, 26, { speed: 9, dir: side ? Math.PI + 0.8 : -0.8, wide: 1.4, size: 5, fallBy: 0.14, life: 110, color: ['#ffd25e', '#ff9fd6', '#8ff5d8', '#ffffff'] })
    }
    if (!beaten && record > 0 && s.floor > record && !(won && sign?.gold)) { beaten = true; kid.glad = 50; sfx.win(); sign = { text: 'New best', t: 0, gold: true }; snow(X(s.x), s.y, 22, 5) }
  }
  const frame = (at) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(2, (at - last) / (1000 / 60))
    last = at
    if (mode === 'paused' || !(gone > 0)) return
    const n = feel.steps(gone)
    now += gone
    if (n) {
      if (mode === 'playing') play(n)
      if (fall) cool(n)
      kid.move(n, mode === 'playing' ? s.vx : 0, fall ? (fall.sat ? 0 : 420) : s.vy, fall ? fall.dir : s.dir, fall ? (fall.sat ? 'sit' : 'air') : s.stands && s.vy < 60 ? 'floor' : 'air')
      for (const b of s.ledges) if (b.dip) { b.vd = (b.vd - b.dip * 0.16 * n) * 0.84 ** n; b.dip += b.vd * n; if (Math.abs(b.dip) + Math.abs(b.vd) < 0.05) b.dip = 0 }
    }
    for (const b of bits) { b.t += gone; b.vy += b.fallBy * gone; b.vx *= 0.985 ** gone; b.x += b.vx * gone; b.y += b.vy * gone; b.a += b.va * gone }
    bits = bits.filter((b) => b.t < b.life)
    for (const c of cracks) c.t += gone
    lit = Math.max(0, lit - gone)
    if (sign && (sign.t += gone) > 130) sign = null
    if (next !== place) { turn = Math.min(1, turn + gone / 80); if (turn >= 1) { place = next; turn = 0 } }
    else if ((wait -= gone) < 0) { wait = 16; shaft.prepare(ctx, Math.min(PLACES.length - 1, place + 1)) }
    draw()
  }

  /* ── The picture ─────────────────────────────────── */
  const word = (x, ...rest) => { ctx.save(); ctx.translate(x - W / 2, 0); say(ctx, rest[0], W / 2, ...rest.slice(1)); ctx.restore() } // also beside the world, where say() would push it back in
  const ledges = (up, pan) => {
    const k = canvas.width / view.w, size = `${canvas.width}x${canvas.height}`, [l, r] = shaft.faces
    for (const b of s.ledges) {
      const y = b.y - pan + (b.dip || 0)
      if (y < view.top - 50 || y > view.bottom + 10) continue
      const floor = b.w > 300, x0 = Math.max(l, X(b.x - 12) + 12), x1 = Math.min(r, X(b.x + b.w + 12) - 12)
      if (b.size !== size) { b.size = size; b.pic = paintLedge(x1 - x0, k, placeOf((EYE + s.up - b.y) / FLOOR), floor, Math.round(b.x * 31 + b.w * 7)) }
      if (b.shade ??= placeOf((EYE + s.up - b.y) / FLOOR) < PLACES.length - 1) { ctx.globalAlpha = 0.3; ctx.fillStyle = '#04102a'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2 + 16, y + 34, (x1 - x0) / 2, 15, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
      ctx.drawImage(b.pic.c, x0 - LEDGE_AT[0], y - LEDGE_AT[1], b.pic.w, b.pic.h)
    }
  }
  const ribbon = (up) => {
    if (s.chain < 2 || !s.wall || trail.length < 3 || calm.matches) return
    ctx.lineCap = 'round'
    ctx.strokeStyle = CHAIN[Math.min(6, s.chain)]
    for (let i = 1; i < trail.length; i++) { const t = i / trail.length; ctx.globalAlpha = t * t * 0.62; ctx.lineWidth = 2 + t * (7 + Math.min(6, s.chain) * 1.7); ctx.beginPath(); ctx.moveTo(trail[i - 1][0], trail[i - 1][1] + up); ctx.lineTo(trail[i][0], trail[i][1] + up); ctx.stroke() }
    ctx.globalAlpha = 1
  }
  const marks = (up) => { // every floor a notch in the ice, every fifth its number
    const [l, r] = shaft.faces, first = Math.max(1, Math.floor((EYE + up - view.bottom) / FLOOR)), roomy = l - view.left > 60, size = roomy ? 21 : 13
    ctx.lineCap = 'round'
    for (let f = first; EYE + up - f * FLOOR > view.top - 20; f++) {
      const y = EYE + up - f * FLOOR, big = f % 5 === 0
      for (const [x, d] of [[l, -1], [r, 1]]) {
        ctx.strokeStyle = 'rgba(8,20,60,0.55)'; ctx.lineWidth = big ? 3 : 2; ctx.beginPath(); ctx.moveTo(x + d * 3, y); ctx.lineTo(x + d * (big ? 17 : 9), y); ctx.stroke()
        if (big && (roomy || d < 0)) word(roomy ? x + d * 44 : (view.left + l) / 2 + 2, f, y + size * (roomy ? 0.36 : 1.3), '#ffffff', size, 800)
      }
    }
    if (!record || beaten || fall) return
    const y = EYE + up - record * FLOOR // the best climb so far: a flag stuck into the wall
    if (y < view.top - 30 || y > view.bottom + 40) return
    const fly = calm.matches ? 0 : Math.sin(now / 13) * 2.4
    ctx.strokeStyle = '#3a2233'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(l - 7, y + 8); ctx.lineTo(l + 22, y - 32); ctx.stroke()
    ctx.fillStyle = '#e23d52'; ctx.beginPath(); ctx.moveTo(l + 21, y - 31); ctx.quadraticCurveTo(l + 42, y - 37 + fly, l + 62, y - 24 + fly); ctx.quadraticCurveTo(l + 40, y - 20 - fly, l + 13, y - 18); ctx.fill()
    say(ctx, `Best ${record}`, l + 44, y + 4, '#ffffff', 15, 800)
  }
  const struck = (up) => {
    for (const c of cracks) {
      const y = c.y + up, d = c.side
      if (y < view.top - 50 || y > view.bottom + 50) continue
      ctx.lineCap = ctx.lineJoin = 'round'
      for (const [color, wide, dy] of [['rgba(10,30,80,0.4)', 2.6, 1.4], ['rgba(255,255,255,0.95)', 1.6, 0]]) {
        ctx.strokeStyle = color; ctx.lineWidth = wide; ctx.beginPath()
        for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62 + (pick(c.seed + i) - 0.5) * 0.4, q = c.size * (0.6 + pick(c.seed + i * 3) * 0.7); ctx.moveTo(c.x + d, y + dy); ctx.lineTo(c.x + d * Math.cos(a) * q * 0.5, y + dy + Math.sin(a) * q * 0.5 + 2); ctx.lineTo(c.x + d * Math.cos(a + 0.2) * q, y + dy + Math.sin(a + 0.2) * q) }
        ctx.stroke()
      }
      if (c.t < 12) glow(ctx, c.x, y, 60, '#ffffff', (1 - c.t / 12) * 0.9)
    }
  }
  const counted = (up) => {
    for (const c of cracks) {
      if (!c.text || c.t > 62 || mode === 'over') continue
      ctx.globalAlpha = part((62 - c.t) / 16)
      say(ctx, c.text, c.x - c.side * 34, c.y + up + 8 - (calm.matches ? 0 : ease(part(c.t / 20)) * 10), c.color, 25 * (calm.matches || c.t > 6 ? 1 : 1.5 - c.t / 12), 800)
    }
    ctx.globalAlpha = 1
  }
  const flying = (up) => {
    for (const b of bits) {
      const left = 1 - b.t / b.life, y = b.y + up
      ctx.fillStyle = b.color
      if (b.kind === 'steam') { ctx.globalAlpha = left * 0.5; ctx.beginPath(); ctx.arc(b.x, y, b.size * (1.9 - left), 0, 7); ctx.fill() }
      else if (b.kind === 'shard') { ctx.globalAlpha = Math.min(1, left * 2); ctx.save(); ctx.translate(b.x, y); ctx.rotate(b.a); ctx.beginPath(); ctx.moveTo(-b.size, -b.size * 0.5); ctx.lineTo(b.size * 1.2, 0); ctx.lineTo(-b.size * 0.4, b.size * 0.7); ctx.fill(); ctx.restore() }
      else { ctx.globalAlpha = Math.min(1, left * 1.8); ctx.beginPath(); ctx.arc(b.x, y, b.size * (0.4 + left * 0.6), 0, 7); ctx.fill() }
    }
    ctx.globalAlpha = 1
  }
  const bells = () => { // the row of kicks as bells: each one lifts higher, five are the most
    if (!s.chain || !s.wall || mode !== 'playing' && mode !== 'paused') return // a landing ends the row
    const u = Math.max(1, view.dot * 0.94), left = part(1 - s.since / s.cfg.comboTimeout), y = view.top + 20 * u
    ctx.fillStyle = 'rgba(8,14,44,0.5)'; ctx.beginPath(); ctx.roundRect(W / 2 - 84 * u, view.top + 9 * u, 168 * u, 47 * u, 14 * u); ctx.fill()
    for (let i = 0; i < 5; i++) {
      const on = i < s.chain, x = W / 2 + (i - 2) * 31 * u, fresh = i === Math.min(5, s.chain) - 1 && !calm.matches ? lit / 14 : 0
      ctx.save(); ctx.translate(x, y - 3 * u); ctx.scale(u * (1.5 + fresh * 0.5), u * (1.5 + fresh * 0.5)); ctx.rotate(Math.sin(lit * 1.1) * fresh * 0.6)
      if (on) glow(ctx, 0, 6, 15, '#ffd25e', 0.5 + fresh * 0.5)
      ctx.fillStyle = on ? '#fff0b0' : 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(0, 11.6, 2.1, 0, 7); ctx.fill()
      ctx.fillStyle = on ? '#ffc93c' : 'rgba(255,255,255,0.2)'; ctx.strokeStyle = on ? '#6b3b12' : 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(-2, 0); ctx.bezierCurveTo(-4.8, 2.4, -4, 6.6, -6, 10); ctx.lineTo(6, 10); ctx.bezierCurveTo(4, 6.6, 4.8, 2.4, 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke()
      ctx.restore()
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.roundRect(W / 2 - 70 * u, view.top + 46 * u, 140 * u, 4 * u, 2 * u); ctx.fill()
    ctx.fillStyle = left > 0.35 ? '#ffd25e' : '#ff8a5a'; ctx.beginPath(); ctx.roundRect(W / 2 - 70 * u * left, view.top + 46 * u, 140 * u * left, 4 * u, 2 * u); ctx.fill()
  }
  function draw() {
    if (!s) return
    const k = canvas.width / view.w
    if (+canvas.dataset.k !== k) canvas.dataset.k = k
    const pan = fall ? fall.pan * ease(part(fall.t / 30)) : 0, up = s.up - pan, heat = heatNow()
    shaft.behind(ctx, place, next, turn, up)
    feel.before(ctx, view)
    ledges(up, pan)
    shaft.walls(ctx, up)
    marks(up)
    struck(up)
    ribbon(up)
    if (!fall) {
      const c = kid.kick < 9 && mode === 'playing' && !calm.matches ? 1 - ease(kid.kick / 9) : 0, x = X(s.x) + (X(kid.side < 0 ? WALL + HALF : W - WALL - HALF) - X(s.x)) * c, near = s.heat - s.y < 120 || s.vy > 560
      if (s.stands && s.vy < 60) { ctx.fillStyle = 'rgba(40,70,140,0.35)'; ctx.beginPath(); ctx.ellipse(x, s.y - 0.6, 17, 2.8, 0, 0, 7); ctx.fill() }
      drawKid(ctx, kid, x, s.y, { vy: s.vy, mood: near ? 'fear' : 'calm' })
    }
    flying(up)
    counted(up)
    shaft.glow(ctx, heat)
    if (fall) {
      const y = floeY(), t = part(fall.t / JUMP), fx = fall.x + (fall.to - fall.x) * ease(t)
      if (fall.t > 14) floe(fall.to, y)
      shaft.lava(ctx, heat + 6, now)
      if (fall.t > 14) { ctx.save(); ctx.beginPath(); ctx.rect(fall.to - 80, heat - 90, 160, 101); ctx.clip(); floe(fall.to, y); ctx.restore() } // its foot stays in the lava
      if (fall.sat) drawKid(ctx, kid, fall.to, y + 1, { mood: 'ease' })
      else drawKid(ctx, kid, fx, heat + (y - heat) * t - Math.sin(t * Math.PI) * 200, { vy: 420, mood: 'hot', spin: -ease(t) * 6.283 })
      for (const b of bits) if (b.kind === 'steam') { const left = 1 - b.t / b.life; ctx.globalAlpha = left * 0.55; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(b.x, b.y + up, b.size * (1.9 - left), 0, 7); ctx.fill() }
      ctx.globalAlpha = 1
    } else shaft.lava(ctx, heat, now)
    feel.after(ctx)
    bells()
    if (sign) {
      const size = Math.max(28, 21 * view.dot)
      ctx.globalAlpha = Math.min(1, sign.t / 12, (130 - sign.t) / 25)
      say(ctx, sign.text[0].toUpperCase() + sign.text.slice(1), W / 2, view.top + Math.max(98, 60 * view.dot + textSize(ctx, size)), sign.gold ? '#ffe08a' : '#ffffff', size, 800)
      ctx.globalAlpha = 1
    }
  }
  const floe = (x, y) => {
    ctx.fillStyle = '#5fb0ea'; ctx.beginPath(); ctx.moveTo(x - 50, y + 2); ctx.lineTo(x + 52, y + 2); ctx.lineTo(x + 40, y + 21); ctx.lineTo(x + 8, y + 27); ctx.lineTo(x - 36, y + 20); ctx.fill()
    ctx.fillStyle = '#b9e4fb'; ctx.beginPath(); ctx.moveTo(x - 50, y + 2); ctx.lineTo(x + 6, y + 2); ctx.lineTo(x - 6, y + 25); ctx.lineTo(x - 36, y + 20); ctx.fill()
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x - 54, y - 4, 109, 10, 5); ctx.fill()
  }

  /* ── Hands ───────────────────────────────────────── */
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', Space: 'up' }
  const start = () => { if (mode === 'ready') { setMode('playing'); bleat(430, 3) } }
  const key = (e) => {
    const what = KEYS[e.code], down = e.type === 'keydown'
    if (!what) return
    if (!down) { keys[what] = false; return }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || (e.code === 'Space' && e.target.closest?.('button, a, input'))) return
    e.preventDefault()
    keys[what] = true
    if (e.repeat) return
    if (mode === 'over') { if (what === 'up' && fall.t > JUMP + SIT + 24) begin(); return }
    start()
  }
  // A finger or the mouse: the upper third jumps, below it steers to its side, and a flick upwards jumps too.
  const zone = (e) => { const r = canvas.getBoundingClientRect(); return (e.clientY - r.top) / r.height < 0.35 ? 'up' : view.at(e)[0] < W / 2 ? 'left' : 'right' }
  const press = (e) => { if (e.button) return; fingers.set(e.pointerId, { what: zone(e), y: e.clientY }); start() }
  const drag = (e) => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    if (f.what !== 'up') f.what = view.at(e)[0] < W / 2 ? 'left' : 'right'
    if (e.clientY > f.y) f.y = e.clientY
    else if (f.y - e.clientY > 26) { f.y = e.clientY; flick = 9 }
  }
  const lift = (e) => fingers.delete(e.pointerId)
  const letGo = () => { keys.left = keys.right = keys.up = false; fingers.clear(); flick = 0 }
  const away = () => { letGo(); if (document.hidden && mode === 'playing') setMode('paused') }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [canvas, 'pointerdown', press], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([target, what, does]) => target.addEventListener(what, does))

  begin()
  raf = requestAnimationFrame((at) => { last = at; frame(at); draw() })
  return {
    begin,
    toggle: () => { if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([target, what, does]) => target.removeEventListener(what, does)) },
  }
}
