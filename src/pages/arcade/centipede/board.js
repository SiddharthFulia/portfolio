// The board of Centipede: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// The rules know cells; the picture has 16 units for one. The centipede goes
// from cell to cell in the rules and glides in the picture.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import { put, putTurned } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawSpider, makeArt } from './art.js'
import { CELL, H, W, drawLight, paintFloor } from './floor.js'
import { COLS, ROWS, every, newRun, parts, step } from './rules.js'
import makeSplat from './splat.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const mid = (v) => v * CELL + CELL / 2
const LITTER = ['#8ab44a', '#6d9a3a', '#c98a3a', '#a4622c']

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), splat = makeSplat()
  const view = stageCanvas(canvas, W, H, { up: 0.8, redraw: () => { fit(); if (s) draw(0) } })
  let s = null, art = null, t = 0, look = {}, shown = '', dim = 0

  function fit() {
    const k = canvas.width / view.w
    canvas.dataset.k = k
    canvas.dataset.left = view.left
    art = makeArt(k)
  }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, wave: s.wave, ...((s.over || arena.mode === 'won') && { why: s.why, fired: s.fired, shot: s.shot }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { words: null, born: {}, shaken: {}, lean: 0, gait: 0, bird: 200, step: 0 }
    t = dim = 0
    splat.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const squash = (n, gain = 0.1) => { sfx.noise({ dur: 0.09 + n * 0.05, gain, filterFreq: 900, sweep: -620, filterQ: 5 }); sfx.beep({ freq: 260 + n * 60, type: 'sine', dur: 0.09, gain: gain * 0.7, sweep: -170 }); sfx.noise({ dur: 0.05, gain: gain * 0.5, filterFreq: 420, delay: 0.05 }) }
  const worth = (o, pays, color, size) => arena.feel.say(mid(o.x), mid(o.y) - 8, `+${pays.toLocaleString('en')}`, { color, size, life: size > 20 ? 90 : 44 })
  const words = (text, more, color, life = 100) => { look.words = { t: 0, text, more, color, life } }
  const key = (x, y) => y * COLS + x
  const at = (o) => [mid(o.sx ?? o.x), mid(o.sy ?? o.y)]
  const on = {
    shoot() { look.kick = 1; sfx.beep({ freq: 980, type: 'triangle', dur: 0.05, gain: 0.06, sweep: -520 }); sfx.noise({ dur: 0.02, gain: 0.04, filterFreq: 3200, filter: 'bandpass' }) },
    chip(x, y, v) {
      const gone = Math.abs(v) === 1, X = mid(x), Y = mid(y)
      look.shaken[key(x, y)] = t
      splat.puff(X, Y - 3, gone ? 4 : 1, gone ? 15 : 8, v < 0)
      if (gone) splat.fling(X, Y, 4, 'shell', v < 0 ? ['#a03cf0', '#e8d8ff'] : ['#e0302c', '#ffe3b4'], { size: 3.4, speed: 1.4 })
      sfx.beep({ freq: gone ? 150 : 210, type: 'sine', dur: 0.07, gain: 0.08, sweep: -70 }); sfx.noise({ dur: gone ? 0.14 : 0.04, gain: 0.04, filterFreq: gone ? 1400 : 800 })
    },
    part(p, pays, split) {
      const c = art.worm(s.wave).coat, [x, y] = at(p), big = pays > 10
      splat.stain(x, y, big ? 15 : 11, c.juice)
      splat.fling(x, y, big ? 9 : 5, 'shell', [big ? c.face : c.body, c.dark], { size: big ? 6 : 5, speed: big ? 2.8 : 2.1 }); splat.fling(x, y, 4, 'leg', [c.leg], { size: 5 })
      arena.feel.sparks(x, y, { color: [c.juice, c.light], n: big ? 20 : 12, speed: 2.7, fall: 0, life: 22, size: 2.8 })
      worth({ x: p.x, y: p.y }, pays, big ? '#fff0a0' : '#ffffff', big ? 24 : 15)
      if (big) { arena.feel.knock(1.4); arena.feel.ring(x, y, { color: c.light, r: 40, life: 20 }) } else if (split) arena.feel.knock(0.8)
      look.born[key(p.x, p.y)] = t + 5
      squash(big ? 2 : 1, big ? 0.14 : 0.1)
    },
    spiderComes() { sfx.buzz(10) },
    spider(o, pays) {
      const x = mid(o.x), y = mid(o.y)
      splat.stain(x, y, 17, '#f2b7a0'); splat.fling(x, y, 8, 'leg', ['#efe2cf'], { size: 9, speed: 3 }); splat.fling(x, y, 6, 'shell', ['#e4d3bd', '#e8364a'], { size: 6, speed: 2.6 })
      arena.feel.ring(x, y, { color: '#ffd9c0', r: 56, life: 26, width: 4 }); arena.feel.knock(2); arena.feel.hold(50)
      worth(o, pays, pays > 300 ? '#ffd24a' : '#ffffff', pays > 600 ? 44 : pays > 300 ? 36 : 28); squash(3, 0.16); sfx.win()
    },
    fleaComes() { sfx.beep({ freq: 1900, type: 'sine', dur: 1.3, gain: 0.03, sweep: -1300 }) },
    faster(o) { arena.feel.sparks(mid(o.x), mid(o.y), { color: '#dcc4ff', n: 8, life: 18 }); sfx.beep({ freq: 1200, type: 'sine', dur: 0.4, gain: 0.05, sweep: -800 }) },
    flea(o, pays) { const x = mid(o.x), y = mid(o.y); splat.stain(x, y, 11, '#dcc4ff'); splat.fling(x, y, 6, 'shell', ['#dcc4ff', '#8a5cd6'], { size: 4.4 }); worth(o, pays, '#f0dcff', 24); arena.feel.knock(1); squash(1, 0.14) },
    scorpionComes() { for (let i = 0; i < 7; i++) sfx.noise({ dur: 0.03, gain: 0.05, filterFreq: 4200, filter: 'bandpass', filterQ: 4, delay: i * 0.055 }) },
    scorpion(o, pays) {
      const x = mid(o.x), y = mid(o.y)
      splat.stain(x, y, 20, '#c8ff5a'); splat.fling(x, y, 10, 'shell', ['#8f58dc', '#d0a4ff', '#3c1670'], { size: 7, speed: 3 }); splat.fling(x, y, 6, 'leg', ['#8a5ad0'], { size: 7 }); splat.puff(x, y, 6, 22, true)
      arena.feel.ring(x, y, { color: '#d8ff5a', r: 80, life: 30, width: 5 }); arena.feel.knock(2.4); arena.feel.hold(60); worth(o, pays, '#e4ff8a', 48); squash(3, 0.18); sfx.win(); sfx.buzz(30)
    },
    poison(x, y) { look.shaken[key(x, y)] = t; splat.puff(mid(x), mid(y), 2, 12, true); sfx.beep({ freq: 340, type: 'triangle', dur: 0.12, gain: 0.03, sweep: -120 }) },
    plunge(p) { splat.puff(mid(p.x), mid(p.y), 4, 16, true); sfx.beep({ freq: 760, type: 'sawtooth', dur: 0.45, gain: 0.04, sweep: -560 }) },
    eaten(x, y) { splat.puff(mid(x), mid(y), 2, 10); sfx.noise({ dur: 0.08, gain: 0.05, filterFreq: 1200 }) },
    grows(x, y) { look.born[key(x, y)] = t + (arena.mode === 'playing' ? Math.random() * 14 : 0) },
    tread() { if (++look.step % 2) return; sfx.noise({ dur: 0.025, gain: 0.02, filterFreq: 1500 + Math.random() * 500, filter: 'bandpass', filterQ: 3 }); sfx.beep({ freq: look.step % 4 ? 92 : 78, type: 'sine', dur: 0.06, gain: 0.05 }) },
    lose(why, from) {
      const { feel } = arena, x = mid(from.x), y = mid(from.y)
      splat.fling(x, y, 6, 'shell', ['#46a8ff', '#1656cc', '#ffd45a'], { size: 8, speed: 3, high: 3.4 }); splat.fling(x, y, 6, 'leg', ['#7fc4ff'], { size: 6 }); splat.fling(x, y, 20, 'leaf', LITTER, { size: 6, speed: 4.4, high: 3 })
      splat.stain(x, y, 16, '#8fd0ff')
      feel.sparks(x, y, { color: ['#d2f4ff', '#46a8ff', '#ffffff'], n: 30, speed: 4.4, fall: 0, life: 40, size: 3 }); feel.ring(x, y, { color: '#ffffff', r: 80, life: 26, width: 5 })
      feel.knock(3); feel.hold(90); squash(3, 0.2); sfx.death(); sfx.buzz(80)
      dim = 1; look.home = -18
      if (s.lives > 0) words('Beetle lost', s.lives === 1 ? 'This is the last one' : `${s.lives} left`, '#ffd0b0', 90)
    },
    extra() { words('One more beetle', '12,000 points', '#ffe27a', 130); arena.feel.ring(mid(s.me.x), mid(s.me.y), { color: '#ffe27a', r: 110, life: 44, width: 6 }); sfx.win() },
    wave() { words(`Wave ${s.wave}`, `A centipede of ${parts(s)}, ${every(s) < every({ ...s, wave: s.wave - 1 }) ? 'and faster' : 'just as fast'}`, '#fff0b0', 110); look.comes = 0; sfx.level() },
    over() {},
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── Hands ───────────────────────────────────────── */
  // The beetle walks to the mouse. A finger covers what it touches: with one,
  // the beetle walks a little above it.
  let finger = false
  const kind = (e) => { finger = e.pointerType !== 'mouse' }
  for (const what of ['pointerdown', 'pointermove']) window.addEventListener(what, kind)

  const hands = { left: false, right: false, up: false, down: false, fire: false, to: null }
  const oneStep = () => {
    const { hand, held } = arena, { me } = s
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd'); hands.up = held('ArrowUp', 'w'); hands.down = held('ArrowDown', 's')
    if (hands.left || hands.right || hands.up || hands.down) hand.x = null // keys take over from a resting mouse
    hands.to = null
    if (hand.x !== null && (!finger || hand.down)) { const [x, y] = view.at({ clientX: hand.x, clientY: hand.y }); hands.to = [x / CELL - 0.5, y / CELL - 0.5 - (finger ? 3 : 0)] }
    hands.fire = held(' ', 'z', 'Enter') || hand.down || hand.tap
    const all = s.worms.flat(), was = all.map((p) => [p.x, p.y])
    for (const o of [me, s.spider, s.flea, s.scorpion, ...s.shots]) if (o) { o.px = o.x; o.py = o.y }
    step(s, hands, tell)
    all.forEach((p, i) => { const [x, y] = was[i]; if (p.x !== x || p.y !== y) { p.fx = p.sx ?? x; p.fy = p.sy ?? y; p.since = 0 } else p.since = (p.since ?? 99) + 1 })
    look.gait += Math.min(1, Math.hypot(me.x - me.px, me.y - me.py) / 0.2) * 0.35
    look.lean += ((me.x - me.px) * 1.1 - look.lean) * 0.2
    arena.after(s)
  }

  const move = (n) => {
    t += n
    dim = Math.max(0, dim - 0.02 * n)
    look.kick = Math.max(0, (look.kick ?? 0) - 0.2 * n)
    look.comes = Math.min(60, (look.comes ?? 60) + n)
    if (look.home !== undefined && (look.home += n) > 26) look.home = undefined
    if (look.words && (look.words.t += n) > look.words.life) look.words = null
    if (arena.mode === 'playing') {
      if ((look.bird -= n) <= 0) { look.bird = 260 + Math.random() * 420; const high = 2600 + Math.random() * 1400; for (let i = 0; i < 2 + Math.random() * 4; i++) sfx.beep({ freq: high, type: 'sine', dur: 0.07, gain: 0.012, sweep: i % 2 ? -700 : 900, delay: i * 0.12 }) }
      if (s.spider && (look.scuttle = (look.scuttle ?? 0) - n) <= 0) { look.scuttle = 9; sfx.beep({ freq: 420 + Math.random() * 320, type: 'square', dur: 0.025, gain: 0.014 }) }
      if (s.scorpion && (look.rattle = (look.rattle ?? 0) - n) <= 0) { look.rattle = 13; sfx.noise({ dur: 0.03, gain: 0.025, filterFreq: 4600, filter: 'bandpass', filterQ: 4 }) }
    }
    splat.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const where = (o, rest) => { const dx = o.x - (o.px ?? o.x), dy = o.y - (o.py ?? o.y); return Math.abs(dx) + Math.abs(dy) > 2 ? [mid(o.x), mid(o.y)] : [mid(o.x - dx * (1 - rest)), mid(o.y - dy * (1 - rest))] }
  const shadow = (x, y, rx, ry) => { ctx.fillStyle = 'rgba(8,12,2,0.4)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 4.6, rx, ry, 0, 0, 7); ctx.fill() }

  const drawWorm = (worm, rest) => {
    const looks = art.worm(s.wave), glide = every(s) * 0.8, still = calm.matches
    const list = worm.map((p, i) => {
      const q = still || p.fx === undefined ? 1 : soft(((p.since ?? 99) + rest) / glide), x = p.fx === undefined ? p.x : p.fx + (p.x - p.fx) * q, y = p.fx === undefined ? p.y : p.fy + (p.y - p.fy) * q
      p.sx = x; p.sy = y
      const front = worm[i - 1], to = i ? Math.atan2((front.sy ?? front.y) - y, (front.sx ?? front.x) - x) : p.fx !== undefined && p.fy !== p.y ? Math.atan2(p.y - p.fy, 0) * (1 - q) + (p.dir > 0 ? 0 : Math.PI * Math.sign(p.y - p.fy || 1)) * q : p.dir > 0 ? 0 : Math.PI
      return [mid(x), mid(y) - (s.wave > 1 ? (1 - soft(look.comes / 34)) * 60 : 0), to]
    })
    for (const [x, y] of list) shadow(x, y, 9, 7)
    for (let i = worm.length - 1; i >= 0; i--) {
      const [x, y, a] = list[i], phase = still || arena.mode === 'ready' ? 0 : Math.floor(t / 2.2 + i * 1.7) % 6, set = worm[i].head ? looks.head : i === worm.length - 1 ? looks.tail : looks.part
      putTurned(ctx, set[phase], x, y, a)
      put(ctx, art.shine, x - 2.6, y - 3.4)
    }
  }
  const drawBeetle = (x, y, k = 1) => {
    shadow(x, y + 2, 10 * k, 12 * k)
    ctx.save(); ctx.translate(x, y + (look.kick ?? 0) * 2.4); ctx.rotate(calm.matches ? 0 : look.lean); ctx.scale(k, k); put(ctx, art.beetle[Math.floor(look.gait) % 2], 0, 0); ctx.restore()
  }
  const banner = ({ text, more, color, t: gone, life }) => {
    const x = W / 2, y = H * 0.4, k = calm.matches ? 1 : 0.75 + 0.25 * spring(gone / 16)
    ctx.globalAlpha = Math.max(0, Math.min(1, gone / 8, (life - gone) / 20))
    glow(ctx, x, y - 10, 190, '#142008', 0.6)
    say(ctx, text, x, y, color, 42 * k, 800); say(ctx, more, x, y + 27, '#ffffff', 17, 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    const { feel } = arena, still = calm.matches, go = arena.mode === 'playing' ? rest : 1
    view.stamp(ctx, 'floor', 'floor', (g) => paintFloor(g, view))
    feel.before(ctx, view)
    splat.drawStains(ctx)
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const v = s.field[y][x]
      if (!v) continue
      const id = key(x, y), born = look.born[id], shaken = t - (look.shaken[id] ?? -99), k = born === undefined || still ? 1 : spring((t - born) / 16)
      if (k <= 0) continue
      const img = art.caps[v][(x * 7 + y * 3) % 2], X = mid(x), Y = mid(y)
      if (k !== 1 || shaken < 12) { ctx.save(); ctx.translate(X, Y + 6); if (shaken < 12 && !still) { ctx.rotate(Math.sin(shaken * 1.5) * 0.16 * (1 - shaken / 12)); ctx.scale(1 + 0.12 * (1 - shaken / 12), 1 - 0.12 * (1 - shaken / 12)) } ctx.scale(k, k); put(ctx, img, 0, -6); ctx.restore() } else put(ctx, img, X, Y)
      if (born !== undefined && t - born > 20) delete look.born[id]
    }
    for (const worm of s.worms) drawWorm(worm, go)
    if (s.scorpion) { const [x, y] = where(s.scorpion, go); glow(ctx, x, y, 44, '#b05aff', 0.4); shadow(x, y, 22, 9); put(ctx, art.scorpion[still ? 0 : Math.floor(t / 4) % 4], x, y) }
    if (s.flea) { const [x, y] = where(s.flea, go); shadow(x + 6, y + 8, 8, 6); put(ctx, art.flea[Math.floor(t / 5) % 2], x, y) }
    if (s.spider) { const [x, y] = where(s.spider, go); shadow(x, y, 12, 10); drawSpider(ctx, art, x, y + (still ? 0 : Math.abs(Math.sin(t * 0.21)) * -3), t, still) }
    for (const b of s.shots) { const [x, y] = where(b, go); glow(ctx, x, y - 10, 13, '#ffe27a', 0.6); put(ctx, art.seed, x, y + 6) }
    if (!s.over) {
      let [x, y] = where(s.me, go)
      if (look.home !== undefined && !still) y += (1 - soft(look.home / 24)) * 70
      if (look.home === undefined || look.home > 0) drawBeetle(x, y)
      if (s.safe > 0 && look.home === undefined) { ctx.globalAlpha = Math.min(1, s.safe / 30); ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(190,240,255,0.22)'; ctx.beginPath(); ctx.arc(x, y - 2, 23, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1 }
    }
    splat.draw(ctx, art)
    drawLight(ctx, view, t)
    // The beetles still to come sit on the birch.
    if (view.left < -34) for (let i = 0; i < Math.min(5, s.lives - 1); i++) drawBeetle(-5 - Math.min(38, -view.left - 4) / 2, view.bottom - 34 - i * 42, 0.82)
    if (look.words) banner(look.words)
    feel.after(ctx)
    if (dim && !still) { ctx.fillStyle = `rgba(10,16,4,${dim * 0.4})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => splat.busy || dim > 0 })
  fit()
  begin()
  return {
    begin, press: arena.press, toggle: arena.toggle, goOn: arena.goOn,
    close() { arena.close(); view.stop(); for (const what of ['pointerdown', 'pointermove']) window.removeEventListener(what, kind) },
  }
}
