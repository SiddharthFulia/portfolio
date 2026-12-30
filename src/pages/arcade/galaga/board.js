// The board of Galaga: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//
// The rules know a field of 480 x 640. Where the stage is wider, only its
// picture is drawn wider (`wide`, up to 1.6 times): ways, times and what hits
// what stay the same, but insects and ships are as large as they can be.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import { put, sprite } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { makeArt } from './art.js'
import makeBursts from './burst.js'
import { BESIDE, H, INTRO, MID, SECOND_FOR, SHIP_Y, W, left, newRun, slot, kindOf, step } from './rules.js'
import { REGIONS, RIFT, makeRoad, nebula, paintRift, paintSky } from './sky.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 } // out, a little too far, back
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const regionOf = (stage) => Math.floor((stage - 1) / 2) % REGIONS.length
const lowPhone = window.matchMedia('(max-width: 1023px) and (max-height: 779px), (max-height: 540px)') // here the goal stands on the board first (game-shell.css)
const PARADE = Array.from({ length: 50 }, (_, i) => ({ row: Math.floor(i / 10), col: i % 10 })).filter(({ row, col }) => row || col === 4 || col === 5)

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), bursts = makeBursts(), road = makeRoad()
  const view = stageCanvas(canvas, W, H, { box: [0, 32, W, H - 32], up: 0.35, redraw: () => { fit(); if (s) draw(0) } })
  let s = null, art = null, rift = null, sky = null, next = null
  let wide = 1, size = 1, scale = 0
  let t = 0, rush = 0, dim = 0, open = 0 // frames, speed of the stars, darkness after a loss, the rifts
  let look = {}, shown = ''
  const X = (x) => MID + (x - MID) * wide

  /* ── Sizes, and the sky behind it all ────────────── */
  function fit() {
    scale = canvas.width / view.w
    canvas.dataset.k = scale
    canvas.dataset.left = view.left
    wide = Math.max(1, Math.min(1.6, (view.w / W) * 0.94))
    size = Math.min(1.04, 0.8 + (wide - 1) * 0.4)
    art = makeArt(scale)
    rift = sprite(scale, RIFT, RIFT, paintRift)
    sky = next = null
  }
  const paint = (n, clouds) => {
    const c = document.createElement('canvas'), g = c.getContext('2d')
    c.width = canvas.width; c.height = canvas.height
    g.setTransform(scale, 0, 0, scale, -view.left * scale, -view.top * scale)
    paintSky(g, view, n, clouds)
    return { n, c }
  }
  // The next region is painted while this one is played, a little each frame.
  const ahead = () => {
    const n = regionOf(s.stage), then = regionOf(s.stage + 1)
    if (sky?.n !== n) { look.old = sky; look.fade = calm.matches || !sky ? 1 : 0; sky = next?.n === n && next.c ? next : paint(n, nebula(view, n).go()); next = null }
    if (then !== n && next?.n !== then) next = { n: then, job: nebula(view, then) }
    if (next?.job && arena.mode === 'playing') { const clouds = next.job.go(1.5); if (clouds) next = paint(then, clouds) }
  }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, stage: s.stage, ...(s.over && { left: left(s), fired: s.fired, hits: s.hits }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { ship: { tilt: 0, back: 0 }, parade: 0, words: null, taken: null, home: null, next: null, fade: 1 }
    t = rush = dim = 0
    bursts.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const crack = (deep) => { sfx.noise({ dur: 0.09, gain: 0.08, filterFreq: 3800, sweep: -2400, filter: 'bandpass', filterQ: 0.8 }); sfx.beep({ freq: deep, type: 'triangle', dur: 0.13, gain: 0.08, sweep: -deep * 0.6 }) }
  let whistled = 0
  const on = {
    shoot() {
      const v = look.ship
      v.back = 1
      sfx.beep({ freq: 1700, type: 'triangle', dur: 0.075, gain: 0.04, sweep: -1250 }); sfx.noise({ dur: 0.03, gain: 0.018, filterFreq: 6000 })
      for (const b of s.shots.slice(s.ship.second > 0 ? -2 : -1)) bursts.light(X(b.x), b.y - 2, 20 * size, '#6fe6ff', 6)
    },
    enter(e) { look.gust = 1; if (e.col % 3 === 0) sfx.noise({ dur: 0.24, gain: 0.02, filterFreq: 500, sweep: 1500, filter: 'bandpass' }) },
    dive(e) {
      const v = lookOf(e)
      v.hot = 1
      if (t - whistled < 16) return
      whistled = t
      sfx.beep({ freq: e.boss ? 760 : 1180, type: 'sine', dur: 0.62, gain: 0.03, sweep: e.boss ? -480 : -720 })
    },
    drop(e) { lookOf(e).hot = 1; sfx.beep({ freq: 300, type: 'sine', dur: 0.09, gain: 0.03, sweep: 160 }) },
    hurt(e, shot) {
      const v = lookOf(e)
      v.white = 1; v.kick = 5
      crack(520); sfx.beep({ freq: 1250, type: 'sine', dur: 0.18, gain: 0.03 })
      arena.feel.sparks(X(shot.x), e.y + 12, { color: ['#c9ffd9', '#ffd24a'], n: 9, speed: 3, fall: 0, dir: Math.PI / 2, wide: 2.4, life: 22 })
      arena.feel.ring(X(e.x), e.y, { color: '#7cc4ff', r: 30 * size, life: 16, width: 2 })
    },
    hit(e, points) {
      const kind = kindOf(e), x = X(e.x), diving = e.state === 'attacking', { feel } = arena
      bursts.insect(kind, x, e.y, size, e.boss ? 1.5 : diving ? 1.2 : 1)
      feel.sparks(x, e.y, { color: { bee: ['#ffd98a', '#ffb52e'], moth: ['#ff9aa8', '#7cb8ff'] }[kind] ?? ['#c4c8ff', '#ffd24a'], n: e.boss ? 18 : 8, speed: e.boss ? 4.4 : 3.2, fall: 0, life: 26 })
      crack({ bee: 420, moth: 340 }[kind] ?? 240)
      if (s.run > 1) sfx.beep({ freq: 523 * 2 ** (Math.min(s.run, 16) / 12), type: 'triangle', dur: 0.09, gain: 0.035 })
      if (e.boss) { sfx.boom(); feel.ring(x, e.y, { color: '#ffd24a', r: 70, life: 28 }); feel.knock(1.6); feel.hold(50) } else if (diving) feel.knock(0.6)
      feel.say(x, e.y - 8, `+${points}`, { color: points >= 300 ? '#ffd24a' : points >= 100 ? '#ffe9b0' : '#dbe8ff', size: points >= 300 ? 25 : points >= 100 ? 18 : 13, life: points >= 100 ? 52 : 34 })
      if (s.run === 10 || (s.run && s.run % 25 === 0)) { feel.say(X(s.ship.x), SHIP_Y - 46, `${s.run} hits in a row`, { color: '#9ff0ff', size: 18, life: 70 }); sfx.coin() }
    },
    ram(e) { bursts.insect(kindOf(e), X(e.x), e.y, size, 1.4) },
    lose() {
      const x = X(s.ship.x), { feel } = arena
      bursts.ship(x, SHIP_Y, size)
      if (s.ship.second > 0) bursts.ship(X(s.ship.x + BESIDE), SHIP_Y, size)
      feel.ring(x, SHIP_Y, { color: '#ffffff', r: 90, life: 26, width: 5 }); feel.ring(x, SHIP_Y, { color: '#ff8a4a', r: 170, life: 46, width: 4 })
      feel.sparks(x, SHIP_Y, { color: ['#ffffff', '#ffd98a', '#ff6a3c'], n: 34, speed: 6, fall: 0, life: 50, size: 3 })
      feel.knock(3.4); feel.hold(90); sfx.boom(); sfx.death(); sfx.buzz(80)
      dim = 1
    },
    next() { look.next = { t: 0, i: s.lives - 1 }; look.taken = null; sfx.beep({ freq: 220, type: 'triangle', dur: 0.3, gain: 0.05, sweep: 440 }) },
    beam() { look.hum = 0 },
    shut() {},
    taken(boss) {
      look.taken = { t: 0, x: X(s.ship.x), boss }
      look.words = { t: 0, text: 'Ship taken', more: 'Hit that boss to win it back', color: '#ff8a9c' }
      arena.feel.knock(1.6); sfx.buzz(60)
      ;[660, 520, 410, 320].forEach((freq, i) => sfx.beep({ freq, type: 'square', dur: 0.13, gain: 0.05, delay: i * 0.1 }))
    },
    freed(e) {
      look.home = { t: 0, x: X(e.x), y: e.y - 30 }
      look.words = { t: 0, text: 'Second ship', more: `Twice the shots for ${SECOND_FOR} seconds`, color: '#a8ffc4' }
      sfx.win(); sfx.buzz(30)
    },
    alone() { const x = X(s.ship.x + BESIDE); arena.feel.ring(x, SHIP_Y, { color: '#9ff0ff', r: 30 }); look.leave = { t: 0, x }; sfx.beep({ freq: 620, type: 'triangle', dur: 0.3, gain: 0.05, sweep: -380 }) },
    stage(swept) {
      sfx.level()
      if (swept) { look.words = { t: 0, text: 'All of them', more: '+10,000', color: '#ffe08a' }; sfx.win() }
    },
    over() {},
  }
  const tell = (what, ...more) => on[what](...more)
  const lookOf = (e) => e.look ??= { a: 0, hot: 0, white: 0, kick: 0, beat: e.col * 1.7 + e.row, trail: [] }

  /* ── One step, one frame ─────────────────────────── */
  const hands = { left: false, right: false, to: null, fire: false }
  const oneStep = () => {
    const { hand, held } = arena
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd')
    if (hands.left || hands.right) hand.x = null // keys take over from a resting mouse
    hands.to = hand.x === null ? null : Math.max(0, Math.min(W, MID + (view.at({ clientX: hand.x, clientY: 0 })[0] - MID) / wide))
    hands.fire = held(' ', 'ArrowUp', 'w') || hand.down || hand.tap
    for (const list of [s.enemies, s.shots, s.drops]) for (const o of list) { o.px = o.x; o.py = o.y }
    s.ship.px = s.ship.x
    step(s, hands, tell)
    // Past the wing, and no more.
    for (const d of s.drops) if (s.ship.alive && d.y >= SHIP_Y && d.y - d.vy < SHIP_Y && Math.abs(d.x - s.ship.x) < 22) { sfx.noise({ dur: 0.16, gain: 0.05, filterFreq: 900, sweep: 2600, filter: 'bandpass' }); arena.feel.sparks(X(d.x), d.y, { color: '#ffb3c8', n: 4, speed: 1.6, fall: 0, life: 16 }) }
    if (s.over) arena.set('over')
  }
  const near = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
  const move = (n, gone) => {
    const still = calm.matches, v = look.ship
    t += n
    ahead()
    if (arena.mode === 'playing') look.parade = Math.min(1, look.parade + n / 46)
    look.fade = Math.min(1, look.fade + gone / 70)
    const going = arena.mode !== 'over' && s.intro > 12 && s.stage > 1
    rush += ((going && !still ? 1 : 0) - rush) * (1 - 0.93 ** n)
    if (!still) road.move((1 + rush * 9) * n)
    dim = Math.max(0, dim - 0.018 * n)
    look.gust = Math.max(0, (look.gust ?? 0) - 0.06 * n)
    open += (((s.queue.length && arena.mode !== 'over') ? 1 : 0) - open) * (1 - 0.95 ** n)
    const push = s.ship.alive && s.ship.px !== undefined ? s.ship.x - s.ship.px : 0
    v.tilt += ((still ? 0 : push * 0.045) - v.tilt) * (1 - 0.84 ** n)
    v.back *= 0.72 ** n
    for (const e of s.enemies) {
      const l = lookOf(e), flies = e.state !== 'formation'
      l.a += near(l.a, flies && e.dx !== undefined ? Math.atan2(e.dy, e.dx * wide) - Math.PI / 2 : 0) * (1 - 0.74 ** n)
      l.beat += (flies ? 0.62 : 0.26) * n * (still ? 0 : 1)
      l.white = Math.max(0, l.white - 0.12 * n); l.kick *= 0.8 ** n
      l.hot = e.state === 'attacking' ? Math.max(0.55, l.hot - 0.02 * n) : Math.max(0, l.hot - 0.05 * n)
      if (e.state === 'attacking' && !still) { l.trail.push(X(e.x), e.y); if (l.trail.length > 26) l.trail.splice(0, 2) } else if (l.trail.length) l.trail.splice(0, 2)
    }
    for (const key of ['words', 'taken', 'home', 'next', 'leave']) if (look[key]) { look[key].t += key === 'words' ? gone : n; if (look[key].t > { words: 110, taken: 72, home: 34, next: 26, leave: 60 }[key]) look[key] = null }
    if (s.beam && (look.hum -= n) <= 0) { look.hum = 11; [310, 390].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.15, gain: 0.05, sweep: 70, delay: i * 0.07 })) }
    bursts.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const drawInsect = (kind, x, y, l, k, alpha = 1) => {
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(x, y - l.kick)
    if (l.a) ctx.rotate(l.a)
    ctx.scale(k, k * 0.88)
    const beat = kind === 'bee' ? 0.86 + 0.14 * Math.sin(l.beat * 1.7) : 0.82 + 0.18 * Math.sin(l.beat)
    for (const flip of [1, -1]) { ctx.save(); ctx.scale(flip * beat, 1); put(ctx, art.wing[kind], 0, 0); ctx.restore() }
    put(ctx, art.body[kind], 0, 0)
    if (l.white) { ctx.globalAlpha = alpha * l.white; put(ctx, art.white[kind], 0, 0) }
    ctx.restore()
  }
  const ahead1 = (o, rest) => { const dx = o.x - (o.px ?? o.x), dy = o.y - (o.py ?? o.y); return Math.abs(dx) + Math.abs(dy) < 24 ? [X(o.x + dx * rest), o.y + dy * rest] : [X(o.x), o.y] }
  const drawEnemy = (e, rest) => {
    const l = lookOf(e), kind = kindOf(e), waits = !s.ship.alive && !calm.matches ? Math.sin(t * 0.09 + e.col) * 1.6 : 0
    const [x, y0] = ahead1(e, rest), y = y0 + waits, born = e.state === 'entering' && e.part === 0 ? Math.min(1, e.t / 0.14) : 1
    if (l.trail.length > 4) {
      ctx.lineCap = 'round'; ctx.strokeStyle = { bee: '#ffb52e', moth: '#ff5f7c' }[kind] ?? '#9a7bff'
      for (let i = 2; i < l.trail.length; i += 2) { const k = i / l.trail.length; ctx.globalAlpha = k * 0.3; ctx.lineWidth = 15 * k * size; ctx.beginPath(); ctx.moveTo(l.trail[i - 2], l.trail[i - 1]); ctx.lineTo(l.trail[i], l.trail[i + 1]); ctx.stroke() }
      ctx.globalAlpha = 1
    }
    if (l.hot) glow(ctx, x, y, 40 * size, '#ff5a6a', l.hot * 0.5)
    if (e.captor && look.taken?.boss !== e) {
      // The one that has the ship: it carries it on a line and wears a ring.
      const beat = calm.matches ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.12), cx = x + Math.sin(l.a) * 34 * size, cy = y - Math.cos(l.a) * 34 * size
      ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + beat * 0.4
      ctx.beginPath(); ctx.arc(x, y, (30 + beat * 5) * size, 0, 7); ctx.stroke()
      ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(cx, cy); ctx.stroke(); ctx.globalAlpha = 1
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(l.a); ctx.scale(size * 0.8, size * 0.8); put(ctx, art.lost, 0, 0); ctx.restore()
    }
    drawInsect(kind, x, y, l, size * (born < 1 ? 0.25 + born * 0.75 : 1), born)
  }
  const drawShip = (x, y, { k = 1, turn = 0, tilt = 0, back = 0, picture = art.ship } = {}) => {
    ctx.save()
    ctx.translate(x, y + back * 3)
    ctx.rotate(turn + tilt)
    ctx.scale(size * k * (1 - Math.abs(tilt) * 0.9), size * k)
    if (picture === art.ship) {
      const flick = calm.matches ? 1 : 0.86 + 0.24 * Math.sin(t * 1.9) + 0.1 * Math.sin(t * 4.3), long = flick * (1 + rush * 1.6)
      glow(ctx, 0, 26, 22, '#ff9a4a', 0.55)
      for (const at of [-6.4, 6.4]) { ctx.save(); ctx.translate(at, 26); ctx.scale(1, long); put(ctx, art.flame, 0, 0); ctx.restore() }
    }
    put(ctx, picture, 0, 0)
    ctx.restore()
  }
  const cone = (x, y, to, on) => {
    const long = SHIP_Y + 24 - y, top = 7 * size, low = 22 * wide
    ctx.save()
    const l = ctx.createLinearGradient(0, y, 0, y + long)
    l.addColorStop(0, `rgba(190,250,255,${0.85 * on})`); l.addColorStop(0.35, `rgba(96,200,255,${0.42 * on})`); l.addColorStop(1, `rgba(120,110,255,${0.2 * on})`)
    ctx.beginPath(); ctx.moveTo(x - top, y); ctx.lineTo(x + top, y); ctx.lineTo(x + low, y + long); ctx.quadraticCurveTo(x, y + long + 16, x - low, y + long); ctx.closePath()
    ctx.fillStyle = l; ctx.fill()
    ctx.strokeStyle = `rgba(200,248,255,${0.8 * on})`; ctx.lineWidth = 1.6; ctx.stroke(); ctx.clip()
    ctx.strokeStyle = '#eaffff'; ctx.lineWidth = 3
    for (let i = 0; i < 9; i++) {
      const k = calm.matches ? i / 9 : ((to < 0 ? 1 - ((t / 60 + i / 9) % 1) : (t / 60 + i / 9) % 1)), w = top + (low - top) * k
      ctx.globalAlpha = on * 0.75 * (1 - k * 0.6)
      ctx.beginPath(); ctx.ellipse(x, y + long * k, w * 1.05, 3 + 7 * k, 0, 0.15, Math.PI - 0.15); ctx.stroke()
    }
    ctx.restore()
  }
  // The ships that wait: parked over home, down on the left.
  const berth = (i) => [view.left + 26 + i * 32 * (0.62 + size * 0.38), view.bottom - 22]
  const medals = () => {
    // One mark a stage, a star for five.
    let x = view.right - 20, y = view.bottom - 21
    const n = s.stage
    for (let i = 0; i < n % 5; i++, x -= 14) {
      ctx.fillStyle = 'rgba(6,10,30,0.75)'; ctx.beginPath(); ctx.moveTo(x - 6.4, y - 11); ctx.lineTo(x + 6.4, y - 11); ctx.lineTo(x + 6.4, y + 6); ctx.lineTo(x, y + 12); ctx.lineTo(x - 6.4, y + 6); ctx.fill()
      ctx.fillStyle = '#ff5a74'; ctx.beginPath(); ctx.moveTo(x - 4.6, y - 9); ctx.lineTo(x + 4.6, y - 9); ctx.lineTo(x + 4.6, y + 5); ctx.lineTo(x, y + 9.6); ctx.lineTo(x - 4.6, y + 5); ctx.fill()
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4.6, y - 4, 9.2, 3)
    }
    x -= 5
    for (let i = 0; i < Math.min(8, Math.floor(n / 5)); i++, x -= 22) {
      ctx.beginPath(); for (let p = 0; p < 10; p++) { const a = (p / 10) * Math.PI * 2 - Math.PI / 2, r = p % 2 ? 4.6 : 11; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) }
      ctx.closePath(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,30,0.8)'; ctx.stroke(); ctx.fillStyle = '#ffd24a'; ctx.fill()
    }
  }
  const title = () => {
    const at = INTRO - s.intro, a = Math.min(1, at / 10, s.intro / 14), k = calm.matches ? 1 : 0.8 + 0.2 * spring(at / 16), big = Math.max(46, 30 * view.dot), y = 330, { hue } = REGIONS[regionOf(s.stage)]
    if (a <= 0) return
    ctx.globalAlpha = a
    glow(ctx, MID, y - 14, 190, s.bonus ? '#ffc94a' : hue, 0.3)
    say(ctx, s.bonus ? 'Challenging stage' : `Stage ${s.stage}`, MID, y, '#ffffff', (s.bonus ? 0.72 : 1) * big * k, 800)
    const long = 130 * soft(at / 26)
    ctx.fillStyle = s.bonus ? '#ffc94a' : hue; ctx.fillRect(MID - long, y + 15, long * 2, 2.4)
    if (s.bonus) say(ctx, 'They do not shoot, and each one pays double', MID, y + 42, '#ffe9b4', 17, 600)
    ctx.globalAlpha = 1
  }
  const words = () => {
    const w = look.words
    if (!w) return
    const a = Math.min(1, w.t / 8, (110 - w.t) / 20), k = calm.matches ? 1 : 0.75 + 0.25 * spring(w.t / 16), y = s.intro > 0 && w.color === '#ffe08a' ? 236 : 316
    ctx.globalAlpha = Math.max(0, a)
    glow(ctx, MID, y - 10, 170, w.color, 0.26)
    say(ctx, w.text, MID, y, w.color, Math.max(36, 26 * view.dot) * k, 800)
    say(ctx, w.more, MID, y + Math.max(28, 21 * view.dot), '#ffffff', Math.max(18, 14 * view.dot), 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    ahead()
    const { feel } = arena, { ship } = s, still = calm.matches, { hue } = REGIONS[sky.n]
    ctx.drawImage(sky.c, view.left, view.top, view.w, view.h)
    if (look.fade < 1 && look.old) { ctx.globalAlpha = 1 - look.fade; ctx.drawImage(look.old.c, view.left, view.top, view.w, view.h); ctx.globalAlpha = 1 }
    road.draw(ctx, view, still ? 0 : rush, hue)

    feel.before(ctx, view)
    if (view.w > W * 1.12) road.lamps(ctx, view, X(4), X(W - 4), hue)
    if (open > 0.02) for (const x of [Math.max(view.left + 8, X(-30)), Math.min(view.right - 8, X(W + 30))]) {
      const k = (0.3 + 0.7 * open) * (1 + look.gust * 0.12)
      glow(ctx, x, 96, 120 * k, '#8a5cff', open * 0.6)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, open * 1.2); ctx.translate(x, 96); ctx.scale(k * 0.42, k); ctx.rotate(still ? 0 : (x < MID ? 1 : -1) * t * 0.05); put(ctx, rift, 0, 0); ctx.restore()
    }

    if (s.beam) cone(X(s.beam.boss.x), s.beam.boss.y + 16 * size, 1, s.beam.open)
    const { taken } = look
    if (taken) cone(X(taken.boss.x), taken.boss.y + 16 * size, -1, Math.max(0, 1 - Math.max(0, taken.t - 40) / 24))

    // Before the first move the whole hive shows itself, then it is off.
    const under = lowPhone.matches ? Math.max(0, view.top + 50 * view.dot - 66) * (1 - look.parade) : 0
    if (look.parade < 1) for (const p of PARADE) {
      const at = slot(p.row, p.col, still ? 0 : t * 0.01), go = still ? 0 : soft(look.parade * 1.5 - (p.row + Math.abs(p.col - 4.5)) * 0.055), kind = p.row === 0 ? 'boss' : p.row < 3 ? 'moth' : 'bee'
      drawInsect(kind, X(at.x) + (p.col - 4.5) * go * 60, at.y + under - go * go * 330, { a: 0, white: 0, kick: 0, beat: t * (0.2 + go) + p.col * 1.7 + p.row }, size, still ? 1 - look.parade : 1 - Math.max(0, go - 0.6) * 2.5)
    }
    for (const e of s.enemies) if (e.state === 'formation') drawEnemy(e, rest)
    for (const e of s.enemies) if (e.state !== 'formation') drawEnemy(e, rest)
    bursts.draw(ctx, art)

    ctx.globalCompositeOperation = 'lighter'
    for (const b of s.shots) glow(ctx, X(b.x), b.y, 26, '#3cc8ff', 0.6)
    ctx.globalCompositeOperation = 'source-over'
    for (const b of s.shots) { const [x, y] = ahead1(b, rest); put(ctx, art.bolt, x, y) }
    const pulse = still ? 1.2 : 1.2 + 0.14 * Math.sin(t * 0.5)
    for (const d of s.drops) { const [x, y] = ahead1(d, rest); ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse); if (!still) ctx.rotate(t * 0.08); put(ctx, art.drop, 0, 0); ctx.restore() }

    if (ship.alive) {
      let [x] = ahead1({ x: ship.x, px: ship.px, y: 0 }, rest), y = SHIP_Y
      const v = look.ship, about = { tilt: v.tilt, back: v.back }
      if (look.next && !still) { const k = soft(look.next.t / 24), [bx, by] = berth(Math.max(0, look.next.i)); x = bx + (x - bx) * k; y = by + (y - by) * k; about.k = 0.55 + 0.45 * k }
      drawShip(x, y, about)
      if (ship.second > 0) {
        const x2 = x + BESIDE * wide, { home } = look, k = home ? soft(home.t / 30) : 1
        drawShip(home ? home.x + (x2 - home.x) * k : x2, home ? home.y + (y - home.y) * k : y, { ...about, turn: home && !still ? (1 - k) * 9 : 0 })
        // How much longer it stays.
        const part = ship.second / SECOND_FOR, long = 58 * size, mx = (x + x2) / 2, low = ship.second < 5
        ctx.fillStyle = 'rgba(4,8,26,0.8)'; ctx.beginPath(); ctx.roundRect(mx - long / 2 - 2, y + 33, long + 4, 8, 4); ctx.fill()
        ctx.fillStyle = low ? '#ff8a5c' : '#a8ffc4'; ctx.beginPath(); ctx.roundRect(mx - long / 2, y + 35, Math.max(4, long * part), 4, 2); ctx.fill()
      }
    } else if (ship.taken && taken) {
      const k = soft(taken.t / 62), bx = X(taken.boss.x), by = taken.boss.y - 30 * size
      drawShip(taken.x + (bx - taken.x) * k, SHIP_Y + (by - SHIP_Y) * k, { turn: still ? 0 : k * 12, k: 1 - k * 0.2, picture: k > 0.35 ? art.lost : art.ship })
    }
    if (look.leave) drawShip(look.leave.x + look.leave.t * 1.2, SHIP_Y - look.leave.t ** 1.5 * 0.9, { tilt: 0.1 })
    for (let i = 0; i < s.lives - 1; i++) { const [x, y] = berth(i); drawShip(x, y, { k: 0.55 }) }
    medals()

    if (arena.mode === 'playing' || s.stage > 1) if (s.intro > 0) title()
    words()
    feel.after(ctx)
    if (dim && !still) { ctx.fillStyle = `rgba(3,4,16,${dim * 0.45})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => bursts.busy || dim > 0 })
  fit()
  begin()
  return { begin, press: arena.press, toggle: arena.toggle, close() { arena.close(); view.stop() } }
}
