// The board of Doodle Jump: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, host)
//   host.current = { cfg, best, onMode, onScore, onEnd }
//   board.begin()  a new climb · board.toggle()  pause, go on
//
// modes: ready, playing, falling (back down to the bed), paused, over
import { glow, say, stamps, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { pick } from '../../../components/arcade/scenery'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { GROUND, PLACES, makeGarden, placeOf } from './garden.js'
import { GIFTS, drawBug, drawFound, drawGift, drawHalf, drawLeaf, drawSeed } from './plants.js'
import { drawRadish, makeRadish } from './radish.js'
import { GOAL, H, LASTS, LEAF_W, W, newRun, step } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const FALL = 74 // frames from the lower edge back to the bed
const ease = (t) => t * t * (3 - 2 * t)

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), stamp = stamps()
  const view = stageCanvas(canvas, W, H, { box: [-8, 0, W + 16, H], up: 1, redraw: () => draw() })
  const garden = makeGarden(view, canvas)
  const hands = { left: false, right: false, touch: 0, tilt: 0 }
  let s, radish, mode = 'ready', now = 0, last = 0, raf = 0, told = ''
  let loose = [], got = null, fall = null, place = 0, record = 0, beaten = false, won = false, sign = null

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const begin = () => {
    s = newRun(host.current.cfg, (Math.random() * 0xffffffff) >>> 0)
    radish = makeRadish()
    feel.clear()
    loose = []; got = fall = sign = null
    place = 0; beaten = won = false; record = host.current.best; told = ''
    setMode('ready')
    show()
  }
  const show = () => { const t = `${s.score} ${s.saves}`; if (t !== told) { told = t; host.current.onScore(s.score, s.saves) } }

  /* ── What happened: seen and heard ───────────────── */
  const boing = (low, wide, gain = 0.09) => { sfx.beep({ freq: low, type: 'triangle', dur: 0.13, gain, sweep: wide }); sfx.beep({ freq: low * 1.5, type: 'sine', dur: 0.1, gain: gain * 0.4, sweep: wide, delay: 0.03 }) }
  const on = {
    land(p) {
      const hard = Math.min(1.5, 0.75 + Math.abs(s.x - p.x - LEAF_W / 2) / 90)
      radish.land(p.type === 'spring' ? 1.7 : 1)
      p.look = { dip: calm.matches ? 0 : 7, v: 0, tilt: 0, turn: calm.matches ? 0 : (s.x - p.x - LEAF_W / 2) / 34 * 0.13 }
      if (p.type === 'spring') { boing(300, 620, 0.12); radish.glad = 26; feel.ring(p.x + LEAF_W / 2, p.y, { color: '#ffd3c2', r: 58 }); feel.sparks(s.x, p.y, { color: ['#fff4e4', '#ff8a6a'], n: 12, speed: 4, dir: -Math.PI / 2, wide: 2.4, life: 26 }); feel.knock(0.7) }
      else if (p.type === 'breakable') {
        sfx.noise({ dur: 0.16, gain: 0.16, filterFreq: 2600, sweep: -1700 }); sfx.noise({ dur: 0.05, gain: 0.1, filterFreq: 5200, delay: 0.05 })
        for (const side of [-1, 1]) loose.push({ kind: 'half', side, x: p.x + LEAF_W / 2, y: p.y, vx: side * 0.9, vy: -0.6, a: 0, va: side * 0.045, fall: 0.17, t: 0, life: 70 })
        feel.sparks(s.x, p.y + 4, { color: ['#d8a45c', '#8a5428'], n: 10, speed: 2.4, fall: 0.12 })
      } else if (p.type === 'cloud') {
        boing(330, 240, 0.06); sfx.noise({ dur: 0.3, gain: 0.06, filterFreq: 5200, sweep: -3000 })
        if (!calm.matches) for (let i = 0; i < 11; i++) loose.push({ kind: 'seed', x: p.x + 4 + i * 6, y: p.y + 2, vx: (pick(i + now) - 0.5) * 2.4, vy: -0.7 - pick(i + 9) * 1.5, a: (pick(i) - 0.5) * 0.9, va: 0, fall: 0.006, t: 0, life: 90 + i * 5 })
      } else {
        boing(p.type === 'moving' ? 290 : 240 + pick(p.x) * 40, 210)
        feel.sparks(s.x, p.y + 1, { color: p.type === 'moving' ? '#cfe2ff' : ['#e6ffd0', '#8ce070'], n: 5, speed: 2 * hard, size: 2, dir: -Math.PI / 2, wide: 2.6, life: 18 })
      }
    },
    beat(m) {
      sfx.pop(); sfx.beep({ freq: 520, type: 'triangle', dur: 0.2, gain: 0.08, sweep: -330 }); sfx.coin(); sfx.buzz(20)
      radish.land(1.2); radish.glad = 40
      loose.push({ kind: 'bug', m: { ...m }, x: m.x, y: m.y, vx: m.dir * 1.2, vy: -3, a: 0.1, va: m.dir * 0.16, fall: 0.3, t: 0, life: 80 })
      feel.say(m.x, m.y - 26, '+20', { color: '#fff0b8', size: 24 }); feel.ring(m.x, m.y, { color: '#e3c0ff', r: 46 }); feel.sparks(m.x, m.y, { color: ['#c98af0', '#ffd34d', '#ffffff'], n: 16, speed: 3.6 }); feel.knock(1.1); feel.hold(50)
    },
    take(g) {
      got = { type: g.type, t: 0, x: g.x, y: g.y }
      radish.glad = 60
      sfx.coin(); sfx.buzz(20)
      if (g.type === 'rocket') { sfx.noise({ dur: 0.9, gain: 0.13, filterFreq: 600, sweep: 2600 }) } else if (g.type === 'jetpack') { sfx.noise({ dur: 1.1, gain: 0.12, filterFreq: 3000, sweep: 3000, filter: 'bandpass' }) } else [0, 0.09, 0.18, 0.27].forEach((delay, i) => sfx.beep({ freq: 420 + i * 90, type: 'sine', dur: 0.09, gain: 0.07, sweep: 60, delay }))
      feel.ring(g.x, g.y, { color: GIFTS[g.type].color, r: 74, life: 28 }); feel.sparks(g.x, g.y, { color: [GIFTS[g.type].color, '#ffffff'], n: 16, speed: 3.6 })
    },
    saved() { // a seed it had in reserve: it opens over it, and off they go
      on.take({ type: 'propeller', x: s.x, y: Math.min(s.y, H - 30) })
      got.says = s.saves ? `Saved, ${s.saves} ${s.saves === 1 ? 'seed' : 'seeds'} left` : 'Saved by the last seed'
      feel.knock(1.2)
    },
    gone(type) {
      sfx.beep({ freq: 380, type: 'sine', dur: 0.18, gain: 0.05, sweep: -160 })
      loose.push({ kind: 'gift', type, x: s.x - s.dir * 14, y: s.y - 14, vx: -s.dir * 1.4, vy: -2, a: 0, va: -s.dir * 0.12, fall: 0.24, t: 0, life: 90 })
    },
    end(why, m) {
      fall = { why, x: s.x, y: s.y, vx: 0, vy: s.vy / 60, a: 0, va: 0, t: -1, from: 0 }
      if (why === 'bug') {
        fall.vx = s.x < m.x ? -2.4 : 2.4; fall.vy = -5; fall.va = fall.vx * 0.07
        sfx.place(); sfx.noise({ dur: 0.14, gain: 0.14, filterFreq: 1200, sweep: -800 }); sfx.beep({ freq: 640, type: 'triangle', dur: 0.4, gain: 0.08, sweep: -480, delay: 0.05 }); sfx.buzz(60)
        feel.knock(2.4); feel.hold(100); feel.sparks((s.x + m.x) / 2, (s.y + m.y) / 2, { color: ['#ffffff', '#ffd34d', '#ff7694'], n: 18, speed: 4.6 })
      } else sfx.beep({ freq: 760, type: 'triangle', dur: 0.75, gain: 0.07, sweep: -600 })
      setMode('falling')
    },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── The way back down ───────────────────────────── */
  const tumble = (n) => {
    const f = fall
    if (f.t < 0) { // still in the picture
      f.vy = Math.min(14, f.vy + 0.42 * n)
      f.x += f.vx * n; f.y += f.vy * n; f.a += calm.matches ? 0 : f.va * n
      if (f.y < H + 40 && f.why === 'bug') return
      f.t = calm.matches ? FALL - 1 : 0
      f.x = Math.max(60, Math.min(W - 60, f.x))
      f.va = f.va || 0.11 * s.dir
      f.at = f.x; loose = []
      return
    }
    const before = f.t
    f.t += n
    if (f.t < FALL) f.a += calm.matches ? 0 : f.va * n * 1.4
    if (before < FALL && f.t >= FALL) {
      sfx.place(); sfx.noise({ dur: 0.26, gain: 0.2, filterFreq: 520, sweep: -380 }); sfx.beep({ freq: 120, type: 'sine', dur: 0.2, gain: 0.16, sweep: -60 }); sfx.buzz(50)
      feel.clear(); feel.knock(2.6)
      feel.sparks(f.at, GROUND - 6, { color: ['#8a5638', '#6d3f2b', '#c08a5e'], n: 30, speed: 5.4, size: 4, dir: -Math.PI / 2, wide: 2.2, fall: 0.24, life: 48 })
    }
    if (mode === 'falling' && f.t > FALL + 52) { setMode('over'); host.current.onEnd({ why: f.why, score: s.score, beaten: s.beaten, won }) }
  }

  /* ── One frame ───────────────────────────────────── */
  const frame = (at) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(2, (at - last) / (1000 / 60))
    last = at
    if (mode === 'paused' || !(gone > 0)) return
    const n = feel.steps(gone)
    now += gone
    if (n) {
      if (mode === 'playing') {
        const was = s.up, steer = Math.max(-1, Math.min(1, (hands.right ? 1 : 0) - (hands.left ? 1 : 0) + hands.touch)) + hands.tilt
        step(s, n / 60, steer, tell)
        const rose = s.up - was
        for (const o of loose) o.y += rose
        if (s.power && !calm.matches && now % 2 < gone) puff()
        show()
        news()
      }
      if (fall) tumble(n)
      radish.move(n, mode === 'playing' ? s.vx : 0, mode === 'playing' ? s.vy : fall && fall.t < FALL ? 500 : 0, s.dir)
      for (const p of s.leaves) if (p.look) { const l = p.look; l.v = (l.v - l.dip * 0.14 * n) * 0.86 ** n; l.dip += l.v * n; l.tilt += (l.turn - l.tilt) * 0.3 * n; l.turn *= 0.86 ** n; if (Math.abs(l.dip) + Math.abs(l.tilt) < 0.02 && Math.abs(l.v) < 0.02) p.look = null }
    }
    for (const o of loose) { o.t += gone; o.vy += o.fall * gone; o.x += (o.vx + (o.kind === 'seed' ? Math.sin(o.t / 14 + o.a * 9) * 0.5 : 0)) * gone; o.y += o.vy * gone; o.a += o.va * gone }
    loose = loose.filter((o) => o.t < o.life)
    if (got) { got.t += gone; if (got.t > 100) got = null }
    if (sign) { sign.t += gone; if (sign.t > 130) sign = null }
    draw()
  }
  const puff = () => {
    const x = s.x - s.dir * 15, type = s.power
    if (type === 'propeller') return
    if (loose.length < 90) for (let i = 0; i < 2; i++) loose.push({ kind: type === 'rocket' ? 'spark' : 'foam', x: x + (Math.random() - 0.5) * 7, y: s.y + 6, vx: (Math.random() - 0.5) * 1.6, vy: 3 + Math.random() * 2.4, a: 0, va: 0, fall: type === 'rocket' ? 0.02 : -0.02, r: 2.4 + Math.random() * 4, t: 0, life: 22 + Math.random() * 14, color: ['#ffd34d', '#ff8a3c', '#ff5a5a'][Math.floor(Math.random() * 3)] })
  }
  const news = () => {
    if (placeOf(s.score) > place) { place = placeOf(s.score); sign = { text: PLACES[place].name, t: 0 }; sfx.level() }
    if (!won && s.score >= GOAL) { // up among the stars: the win, in the middle of a jump
      won = true; radish.glad = 160; sign = { text: 'You reached the stars', t: 0, gold: true }
      sfx.win()
      for (const x of [60, W / 2, W - 60]) feel.sparks(x, 150, { color: ['#ffd34d', '#ff7694', '#8ce070', '#5fe0ff'], n: 26, speed: 5.4, life: 70 })
    }
    if (!beaten && record > 0 && s.score > record && !(won && sign?.gold)) { beaten = true; sfx.win(); feel.sparks(s.x, s.y - 20, { color: ['#ffd34d', '#ff7694', '#8ce070', '#5fe0ff'], n: 34, speed: 5 }); sign = { text: 'New best', t: 0, gold: true } }
  }

  /* ── The picture ─────────────────────────────────── */
  const vine = (p) => { // what a leaf hangs on: it grows out of the nearer stalk
    if (p.type === 'moving' || p.type === 'cloud') return
    const left = p.x + LEAF_W / 2 < W / 2, x = left ? p.x + 2 : p.x + LEAF_W - 2, to = left ? -36 : W + 36, y = p.y + 8 + (p.look?.dip ?? 0)
    ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + (to - x) * 0.4, y + 20, to + (x - to) * 0.25, y + 12, to, y + 46); ctx.stroke()
  }
  const bestAt = () => { // where the best climb so far ended
    const y = H * 0.4 + s.up - (record - s.bonus) * 10
    return !record || beaten || fall || y < view.top - 30 || y > view.bottom + 20 ? null : y
  }
  const best = () => {
    const y = bestAt()
    if (y === null) return
    ctx.strokeStyle = '#5a1233'; ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.moveTo(-30, y - 11); ctx.quadraticCurveTo(W / 2, y + 14, W + 30, y - 11); ctx.stroke()
    for (let i = 0; i < 15; i++) { const x = 6 + i * 27.4, q = (x - W / 2) / (W / 2 + 14), fy = y + 2 - q * q * 10; ctx.fillStyle = ['#ff7694', '#ffd34d', '#5fe0ff', '#8ce070'][i % 4]; ctx.beginPath(); ctx.moveTo(x - 9, fy); ctx.lineTo(x + 9, fy); ctx.lineTo(x, fy + 15); ctx.fill() }
  }
  const bestWord = () => { // over the leaves, and in the widest gap between them
    const y = bestAt()
    if (y === null) return
    const near = s.leaves.filter((p) => p.alive && p.type !== 'moving' && p.y > y - 34 && p.y < y + 14).map((p) => p.x + LEAF_W / 2)
    const free = (x) => Math.min(130, ...near.map((n) => Math.abs(n - x)))
    say(ctx, `Best ${record}`, [W / 2, W * 0.25, W * 0.75, 54, W - 54].reduce((a, x) => (free(x) > free(a) ? x : a)), y - 6, '#ffffff', 17, 800)
  }
  const gauge = () => { // how long the gift still lasts
    const part = s.powerT / LASTS[s.power], y = s.y - 20
    ctx.lineCap = 'round'
    ctx.strokeStyle = 'rgba(20,16,44,0.4)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(s.x, y, 42, 0, 7); ctx.stroke()
    ctx.strokeStyle = GIFTS[s.power].color; ctx.lineWidth = 4.6; ctx.beginPath(); ctx.arc(s.x, y, 42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); ctx.stroke()
  }
  const words = () => {
    const x = W / 2, size = Math.max(26, 20 * view.dot)
    if (got) {
      const t = got.t, come = calm.matches ? 1 : Math.min(1, t / 14), y = view.top + 86 + (1 - ease(come)) * 60, k = 2.1 + (1 - come) * 0.8
      ctx.globalAlpha = Math.min(come, (100 - t) / 16)
      glow(ctx, x, y, 82, GIFTS[got.type].color, 0.8)
      ctx.save(); ctx.translate(x, y); ctx.scale(k, k); drawGift(ctx, got.type, now); ctx.restore()
      say(ctx, got.says ?? GIFTS[got.type].name, x, y + 50 + textSize(ctx, size) * 0.9, '#ffffff', size, 800)
      ctx.globalAlpha = 1
    } else if (sign) {
      ctx.globalAlpha = Math.min(1, sign.t / 12, (130 - sign.t) / 25)
      say(ctx, sign.gold ? sign.text : sign.text[0].toUpperCase() + sign.text.slice(1), x, view.top + 84, sign.gold ? '#ffe08a' : '#ffffff', size * 1.15, 800)
      ctx.globalAlpha = 1
    }
  }
  function draw() {
    if (!s) return
    const k = canvas.width / view.w
    if (+canvas.dataset.k !== k) canvas.dataset.k = k
    const back = fall && fall.t >= 0 ? ease(Math.min(1, fall.t / FALL)) : 0, up = s.up * (1 - back), sink = back ? s.up - up + back * 900 : 0
    garden.draw(ctx, up, now)
    feel.before(ctx, view)
    if (!back) {
      ctx.strokeStyle = 'rgba(31,112,68,0.62)'; ctx.lineWidth = 3; ctx.lineCap = 'round'
      for (const p of s.leaves) if (p.alive && p.y > view.top - 60) vine(p)
    }
    best()
    if (sink < 900) {
      ctx.save(); ctx.translate(0, -sink)
      for (const p of s.leaves) if (p.alive && p.y > view.top - 50 + sink) drawLeaf(ctx, stamp, p, now)
      for (const g of s.gifts) if (g.alive) drawFound(ctx, g, now)
      for (const m of s.bugs) if (m.alive) drawBug(ctx, m, now)
      ctx.restore()
    }
    bestWord()
    for (const o of loose) {
      ctx.globalAlpha = Math.min(1, (o.life - o.t) / 20)
      if (o.kind === 'half') drawHalf(ctx, stamp, o.side, o.x, o.y, o.a)
      else if (o.kind === 'seed') drawSeed(ctx, o.x, o.y, o.a)
      else if (o.kind === 'bug') drawBug(ctx, { ...o.m, x: o.x, y: o.y }, now, o.a || 0.1)
      else if (o.kind === 'gift') { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); drawGift(ctx, o.type, now); ctx.restore() }
      else { ctx.fillStyle = o.kind === 'foam' ? '#ffffff' : o.color; ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (o.kind === 'foam' ? 0.6 + o.t / o.life : 1 - o.t / o.life), 0, 7); ctx.fill() }
    }
    ctx.globalAlpha = 1

    if (fall && fall.t >= FALL) {
      // In the bed again: first only the leaves, then it looks out.
      const t = fall.t - FALL, out = calm.matches ? 1 : ease(Math.max(0, Math.min(1, (t - 20) / 18)))
      drawRadish(ctx, radish, fall.at, GROUND + 22 - out * 15 + (t < 20 && !calm.matches ? Math.sin(t * 0.9) * 2 * (1 - t / 20) : 0), 0, { mode: 'earth', now })
    } else if (fall && fall.t >= 0) {
      const t = fall.t / FALL, y = t < 0.3 ? H + 40 - ease(t / 0.3) * 330 : t > 0.8 ? 310 + ((t - 0.8) / 0.2) ** 2 * (GROUND - 310) : 310
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'
      const fast = Math.sin(t * Math.PI)
      for (let i = 0; i < 16; i++) { const x = 14 + pick(i) * (W - 28), ly = H - ((pick(i + 40) * 900 + fall.t * 34) % 900); ctx.globalAlpha = fast * 0.6; ctx.beginPath(); ctx.moveTo(x, ly); ctx.lineTo(x, ly + 60 * fast); ctx.stroke() }
      ctx.globalAlpha = 1
      drawRadish(ctx, radish, fall.at, y, 500, { mode: 'hit', spin: fall.a, now })
    } else if (fall) drawRadish(ctx, radish, fall.x, fall.y, 500, { mode: fall.why === 'bug' ? 'hit' : 'jump', spin: fall.a, now })
    else {
      if (s.power) gauge()
      const top = s.leaves[0]
      drawRadish(ctx, radish, s.x, mode === 'ready' ? top.y - 6 : s.y, s.vy, { mode: mode === 'ready' ? 'stand' : 'jump', power: s.power, now })
      if (s.power === 'propeller') { ctx.save(); ctx.translate(s.x + radish.lean * 70, s.y - 66); ctx.scale(1.5, 1.2); drawGift(ctx, 'propeller', now * 1.6); ctx.restore() }
    }
    garden.front(ctx, up, now)
    feel.after(ctx)
    words()
  }

  /* ── Hands ───────────────────────────────────────── */
  const start = () => {
    if (mode !== 'ready') return
    setMode('playing')
    boing(250, 230)
    radish.land(1.2)
    s.leaves[0].look = { dip: calm.matches ? 0 : 7, v: 0, tilt: 0, turn: 0 }
    feel.sparks(s.x, s.leaves[0].y, { color: ['#e6ffd0', '#8ce070'], n: 7, speed: 2.4, size: 2, dir: -Math.PI / 2, wide: 2.6, life: 20 })
  }
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }
  const key = (e) => {
    const down = e.type === 'keydown', what = KEYS[e.code], go = ['Space', 'ArrowUp', 'KeyW', 'Enter'].includes(e.code)
    if (!what && !go) return
    if (down && (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || (go && e.target.closest?.('button, a, input')))) return
    if (what) hands[what] = down
    if (!down) return
    e.preventDefault()
    if (e.repeat) return
    if (mode === 'over' && go && fall.t > FALL + 74) begin(); else start()
  }
  // A finger, or the mouse held down, steers to its side of the climber's world.
  const point = (e) => { if (e.button) return; hands.id = e.pointerId; steerTo(e); start() }
  const steerTo = (e) => { if (e.pointerId === hands.id) hands.touch = view.at(e)[0] < W / 2 ? -1 : 1 }
  const release = (e) => { if (e.pointerId === hands.id) { hands.id = null; hands.touch = 0 } }
  const tilt = (e) => { hands.tilt = Math.max(-1, Math.min(1, (e.gamma || 0) / 30)) }
  const letGo = () => { hands.left = hands.right = false; hands.touch = 0; hands.id = null }
  const away = () => { letGo(); if (document.hidden && mode === 'playing') setMode('paused') }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [canvas, 'pointerdown', point], [window, 'pointermove', steerTo], [window, 'pointerup', release], [window, 'pointercancel', release], [window, 'deviceorientation', tilt], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does))

  begin()
  raf = requestAnimationFrame((at) => { last = at; frame(at); draw() })
  return {
    begin,
    toggle: () => { if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
