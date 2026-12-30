// The board of Asteroids: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// What leaves the field on one side comes back on the other. Where the stage
// is larger than the field, it shows in the shade what waits beyond the edge.
// On an upright phone the field lies on its side. Everything below is drawn in
// the picture as one sees it: P() and A() turn a spot and an angle of the
// rules into it.
import makeArena from '../../../components/arcade/arena'
import { glow, say, seeded } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import { put } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { SHARDS, drawRaider, drawShip, makeArt } from './art.js'
import { paintBelt } from './belt.js'
import makeDebris from './debris.js'
import { H, RADIUS, PAYS, RECHARGE, SAFE, W, newRun, step } from './rules.js'
import makeStones, { KINDS } from './stone.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 } // out, a little too far, back
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const some = (a) => (Math.random() - 0.5) * 2 * a
const FAR = (() => { const any = seeded(9); return Array.from({ length: 26 }, (_, i) => ({ x: any(), y: any(), v: 0.05 + any() * 0.12, k: 0.1 + any() ** 2 * 0.16, kind: i % KINDS, spin: some(0.01) })) })()

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), debris = makeDebris()
  const view = stageCanvas(canvas, W, H, { turn: true, redraw: () => { fit(); if (s) draw(0) } })
  let s = null, art = null, stones = null
  let wide = W, high = H, big = 1.25 // the field as one sees it, and the size of the ship
  let t = 0, dim = 0, look = {}, shown = ''
  const P = view.place, A = (a) => (view.turned ? a - Math.PI / 2 : a), V = (o) => (view.turned ? [o.vy, -o.vx] : [o.vx, o.vy])

  function fit() {
    const k = canvas.width / view.w
    canvas.dataset.k = k
    canvas.dataset.left = view.left
    ;[wide, high] = view.turned ? [H, W] : [W, H]
    big = view.dot > 1.4 ? 1.55 : 1.3
    art = makeArt(k)
    stones = makeStones(k)
  }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, wave: s.wave, ...((s.over || arena.mode === 'won') && { left: s.rocks.length, fired: s.fired, hits: s.hits, cracked: s.cracked, why: s.why }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const noseUp = () => { if (view.turned) s.ship.angle = 0 }
  const begin = () => {
    s = newRun(host.current.cfg)
    noseUp()
    look = { flame: 0, folds: [], words: null, small: false, beat: 0, hum: 0 }
    t = dim = 0
    debris.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const crunch = (size) => {
    sfx.noise({ dur: 0.16 + size * 0.13, gain: 0.07 + size * 0.035, filterFreq: 1500 / size, sweep: -900 / size })
    sfx.beep({ freq: 130 - size * 26, type: 'sine', dur: 0.12 + size * 0.08, gain: 0.05 + size * 0.03, sweep: -40 })
    for (let i = 0; i < size + 2; i++) sfx.noise({ dur: 0.03, gain: 0.05, filterFreq: 1100 + Math.random() * 1800, filter: 'bandpass', filterQ: 3, delay: 0.06 + i * 0.055 + Math.random() * 0.03 })
  }
  const on = {
    shoot() { sfx.beep({ freq: 620, type: 'triangle', dur: 0.09, gain: 0.06, sweep: -330 }); sfx.noise({ dur: 0.035, gain: 0.03, filterFreq: 5200, filter: 'highpass' }); look.flash = 1 },
    crack(r) {
      const { feel } = arena, [x, y] = P(r.x, r.y), [vx, vy] = V(r), R = RADIUS[r.size]
      for (let i = 0; i < 6 + r.size * 5; i++) { const a = Math.random() * 7, far = Math.random() * R * 0.8, fast = 0.5 + Math.random() * 1.9; debris.piece(x + Math.cos(a) * far, y + Math.sin(a) * far, 0.16 + Math.random() ** 2 * 0.2 * r.size, vx * 0.7 + Math.cos(a) * fast, vy * 0.7 + Math.sin(a) * fast) }
      for (let i = 0; i < 2 + r.size * 2; i++) debris.cloud(x + some(R * 0.5), y + some(R * 0.5), R * (0.7 + Math.random() * 0.6), vx * 0.5 + some(0.5), vy * 0.5 + some(0.5), 50 + r.size * 14)
      feel.sparks(x, y, { color: ['#ffd98a', '#ffffff'], n: 5 + r.size * 2, speed: 3.4, fall: 0, life: 24, size: 1.8 })
      feel.say(x, y - 6, `+${PAYS[r.size]}`, { color: r.size === 1 ? '#ffe08a' : '#ffffff', size: r.size === 1 ? 20 : 15, life: 42 })
      feel.knock(r.size * 0.7)
      crunch(r.size)
    },
    saucer(u) {
      look.hum = 0
      if (u.small && !look.small) { look.small = true; look.words = { t: 0, text: 'Small raider', more: 'It aims well, and pays 1,000 points', color: '#ffd24a', life: 130 } }
    },
    saucerGone() {},
    bolt(u) { const [x, y] = P(u.x, u.y); arena.feel.ring(x, y, { color: '#ff6a55', r: 24, life: 14, width: 2 }); sfx.beep({ freq: 240, type: 'sawtooth', dur: 0.16, gain: 0.04, sweep: -130 }) },
    saucerHit(u, pays) {
      const { feel } = arena, [x, y] = P(u.x, u.y)
      for (let i = 0; i < 16; i++) debris.piece(x + some(8), y + some(8), 1.1 + Math.random() * 0.5, some(3), some(3), { shard: { ...SHARDS[i % SHARDS.length], c: i % 3 ? [90, 84, 96] : [255, 210, 74] } })
      debris.cloud(x, y, 46, 0, 0, 60)
      feel.sparks(x, y, { color: ['#ffffff', '#ff6a45', '#ffd24a'], n: 34, speed: 5, fall: 0, life: 46, size: 3 })
      feel.ring(x, y, { color: '#ff7a5c', r: 90, life: 30, width: 4 })
      feel.say(x, y - 10, `+${pays.toLocaleString('en')}`, { color: '#ffd24a', size: pays > 500 ? 48 : 34, life: 100 })
      feel.knock(2.4); feel.hold(60); sfx.boom(); sfx.win(); sfx.buzz(30)
    },
    jump(from) {
      const [x, y] = P(...from), [x2, y2] = P(s.ship.x, s.ship.y)
      look.folds.push({ x, y, t: 0, into: true }, { x: x2, y: y2, t: -8 })
      sfx.beep({ freq: 1300, type: 'sine', dur: 0.2, gain: 0.07, sweep: -1150 }); sfx.beep({ freq: 180, type: 'sine', dur: 0.26, gain: 0.08, sweep: 900, delay: 0.16 })
    },
    charged() { sfx.beep({ freq: 880, type: 'sine', dur: 0.12, gain: 0.04 }); const [x, y] = P(s.ship.x, s.ship.y); arena.feel.ring(x, y, { color: '#c8a6ff', r: 34, life: 16, width: 2 }) },
    lose(why) {
      const { feel } = arena, [x, y] = P(s.ship.x, s.ship.y), [vx, vy] = V(s.ship)
      for (let i = 0; i < 18; i++) debris.piece(x + some(8), y + some(8), big * (0.6 + Math.random() * 0.6), vx * 0.5 + some(2.6), vy * 0.5 + some(2.6), { shard: SHARDS[i % SHARDS.length] })
      feel.sparks(x, y, { color: ['#ffffff', '#8fd0ff', '#ff9a4a'], n: 38, speed: 5.4, fall: 0, life: 52, size: 3 })
      feel.ring(x, y, { color: '#ffffff', r: 80, life: 22, width: 5 }); feel.ring(x, y, { color: '#5fa8ff', r: 170, life: 44, width: 3 })
      feel.knock(3.4); feel.hold(90); sfx.boom(); sfx.death(); sfx.buzz(80)
      dim = 1
      if (s.lives > 0) look.words = { t: 0, text: why === 'jump' ? 'Lost in the jump' : 'Ship lost', more: s.lives === 1 ? 'This is the last one' : `${s.lives} left`, color: '#ffb09a', life: 92 }
    },
    back() { noseUp(); look.home = { t: 0 }; sfx.beep({ freq: 260, type: 'triangle', dur: 0.3, gain: 0.05, sweep: 380 }) },
    wave() { look.words = { t: 0, text: `Wave ${s.wave}`, more: `${s.rocks.length} rocks`, color: '#ffe2ae', life: 110 }; look.comes = 0; sfx.level() },
    over() {},
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── Hands ───────────────────────────────────────── */
  // The ship turns to the mouse; its left button shoots, its right one gives thrust.
  const mouse = { fire: false, gas: false, finger: false }
  const buttons = (e) => {
    mouse.finger = e.pointerType !== 'mouse'
    const here = !mouse.finger && e.type !== 'pointerup' ? area.contains(e.target) : !mouse.finger && e.buttons > 0
    mouse.fire = here && (e.buttons & 1) > 0
    mouse.gas = here && (e.buttons & 2) > 0
  }
  const quiet = (e) => e.preventDefault()
  for (const what of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(what, buttons)
  area.addEventListener('contextmenu', quiet)

  // Even a press shorter than one frame counts.
  const press = (key) => { if (arena.mode === 'playing' && (key === 'x' || key === 'Shift')) look.once = true; arena.press(key) }

  const hands = { left: false, right: false, aim: null, thrust: false, fire: false, jump: false }
  const oneStep = () => {
    const { hand, held } = arena
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd')
    if (hands.left || hands.right) hand.x = null // keys take over from a resting mouse
    hands.aim = null
    if (hand.x !== null && (!mouse.finger || hand.down)) {
      const [x, y] = view.at({ clientX: hand.x, clientY: hand.y }), dx = x - s.ship.x, dy = y - s.ship.y
      if (Math.hypot(dx, dy) > 14) hands.aim = Math.atan2(dy, dx)
    }
    hands.thrust = held('ArrowUp', 'w') || mouse.gas
    hands.fire = held(' ', 'z', 'Enter') || mouse.fire || (mouse.finger && hand.down) || hand.tap
    hands.jump = held('x', 'Shift') || Boolean(look.once)
    look.once = false
    for (const list of [s.rocks, s.shots, s.bolts, [s.ship], s.saucer ? [s.saucer] : []]) for (const o of list) { o.px = o.x; o.py = o.y }
    step(s, hands, tell)
    arena.after(s)
  }

  const move = (n) => {
    const still = calm.matches, playing = arena.mode === 'playing'
    t += n
    stones.ahead(1.2)
    dim = Math.max(0, dim - 0.018 * n)
    look.comes = Math.min(40, (look.comes ?? 40) + n)
    look.flash = Math.max(0, (look.flash ?? 0) - 0.22 * n)
    const gas = playing && s.ship.thrust && !s.ship.dead
    look.flame += ((gas ? 1 : 0) - look.flame) * (1 - 0.75 ** n)
    if (gas && (look.hum -= n) <= 0) {
      look.hum = 5
      sfx.noise({ dur: 0.16, gain: 0.05, filterFreq: 210 })
      const a = A(s.ship.angle), [x, y] = P(s.ship.x, s.ship.y)
      if (!still) arena.feel.sparks(x - Math.cos(a) * 24, y - Math.sin(a) * 24, { color: ['#8fd0ff', '#4d8dff'], n: 2, speed: 2.4, fall: 0, life: 18, size: 2, dir: a + Math.PI, wide: 0.7 })
    }
    if (s.saucer && playing && (look.whir = (look.whir ?? 0) - n) <= 0) { look.whir = s.saucer.small ? 11 : 17; look.up = !look.up; sfx.beep({ freq: (s.saucer.small ? 330 : 190) * (look.up ? 1.2 : 1), type: 'triangle', dur: 0.13, gain: 0.035 }) }
    // A slow pulse, quicker the fewer stones are left.
    if (playing && (look.beat -= n) <= 0) { look.beat = 34 + Math.min(12, s.rocks.length) * 5; look.low = !look.low; sfx.beep({ freq: look.low ? 58 : 49, type: 'sine', dur: 0.16, gain: 0.09 }) }
    for (let i = look.folds.length - 1; i >= 0; i--) if ((look.folds[i].t += n) > 26) look.folds.splice(i, 1)
    if (look.words && (look.words.t += n) > look.words.life) look.words = null
    if (look.home && (look.home.t += n) > 34) look.home = null
    debris.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const where = (o, rest) => { const dx = o.x - (o.px ?? o.x), dy = o.y - (o.py ?? o.y), jump = Math.abs(dx) + Math.abs(dy) > 40; return P(o.x + (jump ? 0 : dx * rest), o.y + (jump ? 0 : dy * rest)) }
  // At its place, and wherever else the stage shows the same spot again.
  const all = (x, y, r, paint) => {
    for (const ox of [0, -wide, wide]) for (const oy of [0, -high, high]) if (x + ox > view.left - r && x + ox < view.right + r && y + oy > view.top - r && y + oy < view.bottom + r) paint(x + ox, y + oy)
  }
  const berth = (i) => [view.left + 26 + i * 27 * big, view.bottom - 26]
  const banner = ({ text, more, color, t: at, life }) => {
    const x = wide / 2, y = high * 0.27, a = Math.max(0, Math.min(1, at / 8, (life - at) / 20)), k = calm.matches ? 1 : 0.75 + 0.25 * spring(at / 16)
    ctx.globalAlpha = a
    glow(ctx, x, y - 12, 180, color, 0.2)
    say(ctx, text, x, y, color, Math.max(46, 30 * view.dot) * k, 800)
    say(ctx, more, x, y + Math.max(30, 21 * view.dot), '#ffffff', Math.max(18, 14 * view.dot), 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    const { feel } = arena, { ship } = s, still = calm.matches, turnOf = (r) => A(r.turn) + (arena.mode === 'ready' && !still ? t * r.spin : 0), go = arena.mode === 'playing' ? rest : 0
    view.stamp(ctx, 'belt', 'belt', (g) => paintBelt(g, view))
    ctx.globalAlpha = 0.5
    for (const f of FAR) stones.draw(ctx, 1, f.kind, view.left + ((f.x * view.w + (still ? 0 : t * f.v)) % (view.w + 20)) - 10, view.top + f.y * view.h, t * f.spin * (still ? 0 : 1), f.k)
    ctx.globalAlpha = 1

    feel.before(ctx, view)
    const grown = still ? 1 : 0.3 + 0.7 * soft(look.comes / 26)
    for (const r of s.rocks) {
      r.kind ??= look.kind = ((look.kind ?? 0) + 1) % KINDS
      const [x, y] = where(r, go)
      all(x, y, 52, (px, py) => stones.draw(ctx, r.size, r.kind, px, py, turnOf(r), r.size === 3 ? grown : 1))
    }
    debris.draw(ctx, art, stones)
    if (s.saucer) { const [x, y] = where(s.saucer, go); all(x, y, 40, (px, py) => drawRaider(ctx, art, px, py, still ? 8 : t, s.saucer.small)) }
    for (const b of s.shots) { const [x, y] = where(b, go), [vx, vy] = V(b), a = Math.atan2(vy, vx); all(x, y, 26, (px, py) => { glow(ctx, px, py, 24, '#3cffaa', 0.55 * Math.min(1, b.life / 10)); ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.scale(1.15, 1.15); put(ctx, art.shot, 0, 0); ctx.restore() }) }
    for (const b of s.bolts) { const [x, y] = where(b, go); all(x, y, 26, (px, py) => put(ctx, art.bolt, px, py)) }

    if (!ship.dead) {
      let [x, y] = where(ship, go), k = big
      const a = A(ship.angle), { home } = look
      if (home && !still) { const [bx, by] = berth(s.lives - 1), p = soft(home.t / 30); x = bx + (x - bx) * p; y = by + (y - by) * p; k = big * (0.6 + 0.4 * p) }
      const jumped = look.folds.find((f) => !f.into && f.t < 0)
      if (!jumped) all(x, y, 40, (px, py) => {
        if (look.flash) glow(ctx, px + Math.cos(a) * 24 * big, py + Math.sin(a) * 24 * big, 24, '#9affd4', look.flash)
        drawShip(ctx, px, py, a, { k, flame: look.flame, flick: still ? 0.5 : Math.sin(t * 1.7) * 0.6 + Math.sin(t * 3.9) * 0.4 })
        if (ship.safe > 0) {
          const part = Math.min(1, ship.safe / SAFE), fade = ship.safe < 30 && !still ? 0.5 + 0.5 * Math.sin(t * 0.7) : 1
          ctx.globalAlpha = (0.4 + part * 0.5) * fade; ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 1.4 + part * 1.6
          ctx.beginPath(); ctx.arc(px, py, 27 * big, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(140,220,255,0.12)'; ctx.fill(); ctx.globalAlpha = 1
        }
        if (ship.wait > 0) { // how soon it can jump again
          ctx.lineCap = 'round'; ctx.lineWidth = 5.4; ctx.strokeStyle = 'rgba(8,4,18,0.75)'; ctx.beginPath(); ctx.arc(px, py, 33 * big, 0, 7); ctx.stroke()
          ctx.lineWidth = 3; ctx.strokeStyle = '#c8a6ff'; ctx.beginPath(); ctx.arc(px, py, 33 * big, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - ship.wait / RECHARGE)); ctx.stroke()
        }
      })
    }
    for (const f of look.folds) if (f.t >= 0) {
      const p = f.t / 26, r = f.into ? (1 - p) ** 2 * 70 : (1 - (1 - p) ** 2) * 80, a = f.into ? 0.4 + p * 0.6 : 1 - p
      ctx.globalAlpha = a; glow(ctx, f.x, f.y, 26 + r * 0.8, '#a57bff', 0.7)
      ctx.strokeStyle = '#e4d4ff'
      for (let i = 0; i < 3; i++) { ctx.lineWidth = 3 - i * 0.8; ctx.beginPath(); ctx.ellipse(f.x, f.y, r * (1 - i * 0.26) + 0.5, r * (0.5 - i * 0.12) + 0.5, i * 1.05 + (still ? 0 : p * 2), 0, 7); ctx.stroke() }
      ctx.globalAlpha = 1
    }

    // Beyond the edge: the other side again, in the shade.
    ctx.fillStyle = 'rgba(3,3,5,0.58)'
    if (view.left < -1) { ctx.fillRect(view.left, view.top, -view.left, view.h); ctx.fillRect(wide, view.top, view.right - wide, view.h) }
    if (view.top < -1) { ctx.fillRect(Math.max(0, view.left), view.top, Math.min(wide, view.w), -view.top); ctx.fillRect(Math.max(0, view.left), high, Math.min(wide, view.w), view.bottom - high) }
    ctx.strokeStyle = 'rgba(255,217,154,0.5)'; ctx.lineWidth = 2
    for (const [x, y, dx, dy] of [[0, 0, 1, 1], [wide, 0, -1, 1], [0, high, 1, -1], [wide, high, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x + dx, y + dy * 26); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + dx * 26, y + dy); ctx.stroke() }
    for (let i = 0; i < s.lives - (ship.dead ? 0 : 1); i++) { const [x, y] = berth(i); drawShip(ctx, x, y, -Math.PI / 2, { k: big * 0.6 }) }
    if (look.words) banner(look.words)
    feel.after(ctx)
    if (dim && !still) { ctx.fillStyle = `rgba(3,3,8,${dim * 0.45})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => debris.busy || dim > 0 })
  fit()
  begin()
  return {
    begin, press, toggle: arena.toggle, goOn: arena.goOn,
    close() {
      arena.close(); view.stop()
      for (const what of ['pointerdown', 'pointermove', 'pointerup']) window.removeEventListener(what, buttons)
      area.removeEventListener('contextmenu', quiet)
    },
  }
}
