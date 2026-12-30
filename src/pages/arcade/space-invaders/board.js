// The board of Space Invaders: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// The rules know a field of 800 x 600. On a wide stage its picture is drawn
// wider (`wide`), on an upright phone taller (`tall`), measured from the
// ground up: ways, times and what hits what stay the same.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import makeScenes from '../../../components/arcade/scenes'
import { getSfx } from '../../../components/arcade/sfx'
import { put } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { BLOCKS, COLOURS, ACROSS, DOWN, makeArt, paintBunker } from './art.js'
import { GROUND, HOURS, LAMPS, clouds, paintDesert } from './desert.js'
import makeRubble from './rubble.js'
import { BUNKER_Y, CELL_H, CELL_W, GOAL, GUN_W, GUN_Y, H, MID, PIECE, SAFE, W, left, newRun, step } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const lowPhone = window.matchMedia('(max-width: 1023px) and (max-height: 779px), (max-height: 540px)') // here the goal stands on the board first (game-shell.css)
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 } // out, a little too far, back
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const hourOf = (wave) => (wave - 1) % HOURS.length
const STAND = GROUND + 7 // where the cannon stands: a little in front of the horizon
const BRASS = ['#ffd694', '#e8923e', '#a0501e', '#4a2a34'], STONE = ['#dba263', '#b77a49', '#8a5236'], METAL = ['#ffffff', '#c3c9f2', '#6c6fc4', '#9ff4ff']
const COMES = 30 // frames in which a new wave comes down; no shot is there sooner

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), rubble = makeRubble(GROUND)
  const view = stageCanvas(canvas, W, H, { box: [12, 24, W - 24, 574], up: 0.84, redraw: () => { fit(); if (s) draw(0) } })
  const scenes = makeScenes(canvas, view, { slow: (n) => clouds(view, n), paint: (g, n, made) => paintDesert(g, view, n, made) })
  let s = null, art = null
  let wide = 1, tall = 1, cell = 3.6, gun = 1, scale = 0
  let t = 0, dim = 0, look = {}, shown = ''
  const X = (x) => MID + (x - MID) * wide, Y = (y) => GROUND - (GROUND - y) * tall
  const side = () => (HOURS[hourOf(s.wave)].sun[0] > 0.5 ? 1 : -1)

  /* ── Sizes, and the land behind it all ───────────── */
  function fit() {
    scale = canvas.width / view.w
    canvas.dataset.k = scale
    canvas.dataset.left = view.left
    wide = Math.max(1, Math.min(1.5, (view.w / W) * 0.95))
    tall = Math.max(1, Math.min(1.75, (GROUND - view.top - 16) / (GROUND - 30)))
    cell = Math.min(3.85, 3.6 * wide)
    gun = tall > 1.3 ? 1.3 : 1.08
    art = makeArt(scale, cell, Math.min(1.35, tall))
    scenes.forget()
    if (s) stones()
  }
  const land = () => scenes.show(hourOf(s.wave), hourOf(s.wave + 1))
  const stones = () => { for (const b of s.bunkers) paintBunker(b, s.cfg.bunkerHp, scale, PIECE * wide, PIECE * tall, HOURS[hourOf(s.wave)], side()) }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, wave: s.wave, ...((s.over || arena.mode === 'won') && { left: left(s), fired: s.fired, hits: s.hits, landed: s.landed }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { gun: { tilt: 0, back: 0, roll: 0 }, under: 1, comes: COMES, step: 9, title: null, words: null, lost: null, beat: 0, hum: 0 }
    t = dim = 0
    rubble.clear(); arena.feel.clear()
    arena.set('ready')
    stones()
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const some = (a) => (Math.random() - 0.5) * 2 * a
  // A figure in its blocks: each flies away from where it was hit, then falls.
  const crumble = (a, shot) => {
    const { kind } = a, high = Math.min(1.35, tall), x0 = X(a.x + CELL_W / 2), y0 = Y(a.y + CELL_H / 2), hx = X(shot.x), size = cell * 1.75
    BLOCKS[kind][s.pose].forEach(([bx, by, ch], i) => {
      if (i % 3) return
      const x = x0 + (bx + 0.5 - ACROSS / 2) * cell, y = y0 + (by + 0.5 - DOWN / 2) * cell * high
      rubble.block(x, y, size, COLOURS[kind][ch] ?? '#ffffff', (x - hx) * 0.1 + some(0.9), (y - y0) * 0.06 - 1.6 - Math.random() * 1.8, true)
    })
  }
  const scatter = (x, y, n, colors, size, speed) => { for (let i = 0; i < n; i++) rubble.block(x + some(16), y + some(6), size * (0.7 + Math.random() * 0.7), colors[i % colors.length], some(speed), -Math.random() * speed * 1.3 - 0.6, true) }
  const knockWood = (freq, gain = 0.07) => { sfx.beep({ freq, type: 'triangle', dur: 0.07, gain, sweep: -freq * 0.45 }); sfx.noise({ dur: 0.05, gain: gain * 0.7, filterFreq: 1500, filter: 'bandpass', filterQ: 1.4 }) }
  const on = {
    shoot() {
      look.gun.back = 1
      const x = X(s.gun.x + GUN_W / 2), y = STAND - 40 * gun
      sfx.beep({ freq: 210, type: 'triangle', dur: 0.12, gain: 0.12, sweep: -140 }); sfx.noise({ dur: 0.09, gain: 0.07, filterFreq: 1500, sweep: -1100 })
      rubble.puff(x, y, 13, '#ffd9a0', some(0.3), -0.7, 20)
      look.flash = 1
    },
    march(edge) {
      look.step = 0; look.edge = edge
      look.beat = (look.beat + 1) % 4
      const freq = [98, 82, 92, 73][look.beat]
      sfx.beep({ freq, type: 'sine', dur: 0.12, gain: s.every < 9 ? 0.07 : 0.13, sweep: -freq * 0.35 })
      sfx.noise({ dur: 0.05, gain: 0.03, filterFreq: 260 })
      if (edge) sfx.noise({ dur: 0.2, gain: 0.05, filterFreq: 180, sweep: 240 })
    },
    bomb(a, smart) { a.drop = 1; sfx.beep(smart ? { freq: 980, type: 'sine', dur: 0.34, gain: 0.05, sweep: -420 } : { freq: 560, type: 'triangle', dur: 0.12, gain: 0.03, sweep: -260 }) },
    wall(b, x, y, gone) {
      stones()
      const lost = gone.filter((g) => g[2] <= 0)
      for (const [gx, gy] of lost) rubble.block(X(gx + PIECE / 2), Y(gy + PIECE), PIECE * 0.95, STONE[Math.floor(Math.random() * 3)], some(1.5), -Math.random() * 1.8, false)
      rubble.puff(X(x), Y(y), 20, '#d9a066', some(0.2), -0.25, 36)
      knockWood(lost.length ? 170 : 240, 0.06)
    },
    hit(a, shot) {
      const { feel } = arena, x = X(a.x + CELL_W / 2), y = Y(a.y + CELL_H / 2), c = COLOURS[a.kind], many = left(s)
      crumble(a, shot)
      rubble.puff(x, y, 27, c.glow, 0, -0.2, 26)
      feel.sparks(x, y, { color: ['#ffffff', c.L, c.M], n: 9, speed: 3.6, fall: 0.05, life: 22 })
      feel.say(x, y - 10, `+${a.pays}`, { color: a.pays === 30 ? '#ffe08a' : '#ffffff', size: 15, life: 38 })
      feel.knock(0.7)
      knockWood({ squid: 520, crab: 410, octo: 320 }[a.kind], 0.1)
      ;[0.05, 0.1, 0.17].forEach((delay, i) => sfx.beep({ freq: 900 - i * 190 + some(60), type: 'triangle', dur: 0.045, gain: 0.03, delay }))
      if (many === 10 || many === 1) { look.words = { t: 0, text: many === 1 ? 'One left' : 'Ten left', more: 'The fewer they are, the faster they march', color: '#ffe08a', life: 100 }; sfx.coin() }
    },
    ufo() { look.hum = 0 },
    ufoGone() {},
    ufoHit(u, pays) {
      const { feel } = arena, x = X(u.x), y = Y(u.y + 2)
      scatter(x, y, 34, METAL, 7, 3.4)
      rubble.puff(x, y, 46, '#b9a4ff', 0, 0, 40)
      feel.ring(x, y, { color: '#ffffff', r: 90, life: 26, width: 4 }); feel.ring(x, y, { color: '#c8ff6a', r: 150, life: 44 })
      feel.sparks(x, y, { color: ['#ffffff', '#c8ff6a', '#9ff4ff'], n: 28, speed: 5.4, fall: 0.06, life: 44, size: 3 })
      feel.say(x, y + 40, `+${pays}`, { color: '#c8ff6a', size: pays >= 150 ? 46 : 34, life: 90 })
      feel.knock(2.2); feel.hold(60); sfx.boom(); sfx.win(); sfx.buzz(30)
    },
    lose() {
      const { feel } = arena, x = X(s.gun.x + GUN_W / 2), y = STAND - 14
      scatter(x, y, 40, BRASS, 7, 3.8)
      for (let i = 0; i < 6; i++) rubble.puff(x + some(24), y + some(8), 34, i % 2 ? '#ffb46a' : '#5a3440', some(1.2), -0.5 - Math.random() * 0.7, 44 + i * 5)
      feel.ring(x, y, { color: '#ffffff', r: 70, life: 20, width: 5 }); feel.ring(x, y, { color: '#ff8a4a', r: 150, life: 40, width: 4 })
      feel.sparks(x, y, { color: ['#ffffff', '#ffd98a', '#ff6a3c'], n: 30, speed: 6, fall: 0.12, life: 46, size: 3 })
      feel.knock(3.4); feel.hold(90); sfx.boom(); sfx.death(); sfx.buzz(80)
      dim = 1
      look.lost = { t: 0, i: s.lives - 1 }
      if (s.lives > 0) look.words = { t: 0, text: 'Cannon lost', more: s.lives === 1 ? 'This is the last one' : `${s.lives} left`, color: '#ffb09a', life: 86 }
    },
    wave() {
      look.comes = 0; look.title = 0; look.words = null
      stones()
      sfx.level()
      if (s.wave !== GOAL + 1) sfx.win() // that one is the win, and has its own
    },
    over(landed) {
      if (!landed) return
      dim = 1
      arena.feel.knock(3); sfx.boom(); sfx.death(); sfx.buzz(80)
      for (const a of s.aliens) if (a.alive && Y(a.y + CELL_H) > Y(GUN_Y - 40)) rubble.puff(X(a.x + CELL_W / 2), GROUND, 40, '#d9a066', some(0.6), -0.3, 60)
    },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── One step, one frame ─────────────────────────── */
  const hands = { left: false, right: false, to: null, fire: false }
  const oneStep = () => {
    const { hand, held } = arena
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd')
    if (hands.left || hands.right) hand.x = null // keys take over from a resting mouse
    hands.to = hand.x === null ? null : MID + (view.at({ clientX: hand.x, clientY: 0 })[0] - MID) / wide
    hands.fire = held(' ', 'ArrowUp', 'w', 'z', 'Enter') || hand.down || hand.tap
    for (const list of [s.shots, s.bombs]) for (const o of list) { o.px = o.x; o.py = o.y }
    if (s.ufo) s.ufo.px = s.ufo.x
    s.gun.px = s.gun.x
    step(s, hands, tell)
    // Past the cannon, and no more.
    for (const m of s.bombs) if (m.y > GUN_Y && m.py <= GUN_Y && !s.gun.safe) { const off = Math.abs(m.x - s.gun.x - GUN_W / 2); if (off < GUN_W / 2 + 16) sfx.noise({ dur: 0.16, gain: 0.05, filterFreq: 700, sweep: 1800, filter: 'bandpass' }) }
    for (const m of s.bombs) if (Y(m.y) > STAND + 10 && !m.landed) { m.landed = true; rubble.puff(X(m.x), STAND + 8, 24, m.smart ? '#c79aff' : '#d9a066', 0, -0.25, 34); scatter(X(m.x), STAND + 4, 4, STONE, 3.4, 1.8) }
    arena.after(s)
  }
  const move = (n, gone) => {
    const still = calm.matches, v = look.gun
    t += n
    land()
    scenes.move(gone, arena.mode === 'playing')
    if (arena.mode === 'playing') look.under = Math.max(0, look.under - n / 30)
    look.step += n
    look.comes = Math.min(COMES, look.comes + n)
    look.flash = Math.max(0, (look.flash ?? 0) - 0.2 * n)
    dim = Math.max(0, dim - 0.018 * n)
    const push = s.gun.px === undefined || arena.mode !== 'playing' ? 0 : s.gun.x - s.gun.px
    v.roll += push * n * 0.2
    v.tilt += ((still ? 0 : push * 0.012) - v.tilt) * (1 - 0.82 ** n)
    v.back *= 0.8 ** n
    if (Math.abs(push) > 3 && !still && (look.dust = (look.dust ?? 0) - n) <= 0) { look.dust = 7; rubble.puff(X(s.gun.x + GUN_W / 2) - Math.sign(push) * 26 * gun, STAND + 3, 11, '#e0a878', -Math.sign(push) * 0.5, -0.25, 24) }
    for (const a of s.aliens) if (a.drop) a.drop = Math.max(0, a.drop - 0.06 * n)
    if (look.title !== null && (look.title += gone) > 120) look.title = null
    for (const key of ['words', 'lost']) if (look[key] && (look[key].t += gone) > (look[key].life ?? 40)) look[key] = null
    if (s.ufo && arena.mode === 'playing' && (look.hum -= n) <= 0) { look.hum = 13; look.up = !look.up; sfx.beep({ freq: look.up ? 640 : 480, type: 'sine', dur: 0.2, gain: 0.035, sweep: look.up ? -140 : 150 }) }
    rubble.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const where = (o, rest) => [X(o.x + (o.x - (o.px ?? o.x)) * rest), Y(o.y + (o.y - (o.py ?? o.y)) * rest)]
  const drawAliens = () => {
    const still = calm.matches, few = left(s) <= 5, under = lowPhone.matches ? Math.max(0, view.top + (canvas.clientWidth < 420 ? 74 : 50) * view.dot - Y(76)) * soft(look.under) : 0
    // They walk row by row, the lowest first, each with a small hop.
    const pace = Math.min(7, s.every * 0.6)
    for (const a of s.aliens) {
      if (!a.alive) continue
      const k = still ? 1 : soft((look.step - (4 - a.r) * Math.min(1.1, pace * 0.16)) / pace), back = 1 - k
      let x = X(a.x + CELL_W / 2), y = Y(a.y + CELL_H / 2) + under
      if (look.edge) y -= 14 * tall * back; else x -= s.dir * 10 * wide * back
      y -= still ? 0 : Math.sin(k * Math.PI) * 4
      if (look.comes < COMES && !still) y -= (1 - soft((look.comes - (4 - a.r) * 2.4 - Math.abs(a.c - 5) * 0.4) / 17)) * (Y(a.y) - view.top + 80)
      const angry = few || a.y + CELL_H > BUNKER_Y - 40
      if (angry) glow(ctx, x, y, 34, '#ff3d4e', 0.4)
      if (a.drop) glow(ctx, x, y + 16, 26, '#4ff0ff', a.drop * 0.7)
      put(ctx, (angry ? art.angry : art.alien)[a.kind][k > 0.5 ? s.pose : 1 - s.pose], x, y)
    }
  }
  const drawBunkers = (hour) => {
    // Roofs of stone on posts: the cannon drives below them.
    const top = Y(BUNKER_Y + 38), foot = STAND - 3, to = side()
    for (const b of s.bunkers) {
      for (const at of [2, 13]) {
        const x = X(b.x + at * PIECE)
        ctx.fillStyle = 'rgba(20,8,24,0.35)'; ctx.beginPath(); ctx.ellipse(x - to * 12, foot + 1, 19, 3, 0, 0, 7); ctx.fill()
        ctx.fillStyle = hour.near; ctx.fillRect(x - 4, top, 8, foot - top); ctx.fillRect(x - 8, foot - 4, 16, 5)
        ctx.fillStyle = hour.lit; ctx.globalAlpha = 0.6; ctx.fillRect(x + (to > 0 ? 2.6 : -4), top, 1.4, foot - top); ctx.globalAlpha = 1
      }
      ctx.drawImage(b.art, X(b.x) - 3, Y(b.y) - 3, b.art.width / scale, b.art.height / scale)
    }
  }
  const drawGun = (x, y, k, { tilt = 0, back = 0, roll = 0 } = {}) => {
    ctx.save()
    ctx.translate(x, y); ctx.scale(k, k); ctx.rotate(tilt)
    put(ctx, art.barrel, 0, -31 + back * 7)
    put(ctx, art.hull, 0, -19 + back * 1.6)
    for (const at of [-19, -6.5, 6.5, 19]) { ctx.save(); ctx.translate(at, -6); ctx.rotate(roll); put(ctx, art.wheel, 0, 0); ctx.restore() }
    ctx.restore()
  }
  // The cannons that wait: parked in the sand, down on the left.
  const berth = (i) => [view.left + 34 + i * 46, Math.min(view.bottom - 5, GROUND + 34)]
  const drawUfo = (rest) => {
    const { ufo } = s, still = calm.matches, [x, y0] = where({ ...ufo, y: ufo.y + 2, py: ufo.y + 2 }, rest), y = y0 + (still ? 0 : Math.sin(t * 0.09) * 3)
    const l = ctx.createLinearGradient(0, y, 0, y + 150)
    l.addColorStop(0, 'rgba(200,255,106,0.34)'); l.addColorStop(1, 'rgba(200,255,106,0)')
    ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(x - 10, y + 8); ctx.lineTo(x + 10, y + 8); ctx.lineTo(x + 46, y + 150); ctx.lineTo(x - 46, y + 150); ctx.fill()
    glow(ctx, x, y, 70, '#b9a4ff', 0.6)
    ctx.save(); ctx.translate(x, y); ctx.rotate(still ? 0 : Math.sin(t * 0.06) * 0.07 + Math.sign(ufo.vx) * 0.06); ctx.scale(1.12, 1.12)
    put(ctx, art.saucer, 0, 0)
    for (let i = -3; i <= 3; i++) { const lit = still ? i % 2 === 0 : (Math.floor(t / 7) + i + 9) % 3 === 0; ctx.fillStyle = lit ? '#f2ffc4' : '#7a4fd0'; ctx.beginPath(); ctx.arc(i * 9, 5 - Math.abs(i) * 0.9, 2.3, 0, 7); ctx.fill(); if (lit) glow(ctx, i * 9, 5 - Math.abs(i) * 0.9, 9, '#c8ff6a', 0.8) }
    ctx.restore()
  }
  const banner = (text, more, at, life, color, y, big) => {
    const a = Math.max(0, Math.min(1, at / 8, (life - at) / 20)), k = calm.matches ? 1 : 0.75 + 0.25 * spring(at / 16)
    ctx.globalAlpha = a
    glow(ctx, MID, y - 12, 190, color, 0.28)
    say(ctx, text, MID, y, color, big * k, 800)
    if (more) say(ctx, more, MID, y + Math.max(30, 21 * view.dot), '#ffffff', Math.max(18, 14 * view.dot), 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    land()
    const { feel } = arena, still = calm.matches, hour = HOURS[scenes.n]
    scenes.draw(ctx)
    for (const [x, y] of LAMPS(view)) { const beat = still ? 0.6 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.05 + x)); glow(ctx, x, y, 14, '#ff4a4a', beat); ctx.fillStyle = '#ff8a7a'; ctx.globalAlpha = beat; ctx.fillRect(x - 1.6, y - 1.6, 3.2, 3.2); ctx.globalAlpha = 1 }

    feel.before(ctx, view)
    for (let i = 0; i < s.lives - 1; i++) { const [x, y] = berth(i); drawGun(x, y, 0.62) }
    if (s.ufo) drawUfo(rest)
    drawBunkers(hour)
    drawAliens()

    const big = Math.max(44, 30 * view.dot), mid = Y(360)
    if (look.title !== null) banner(`Wave ${s.wave}`, s.wave === 3 ? 'Violet bombs follow the cannon' : null, look.title, 120, hour.lit, mid, big)
    else if (look.words && look.words.t > 0) banner(look.words.text, look.words.more, look.words.t, look.words.life, look.words.color, mid, big * 0.86)

    for (const b of s.shots) { const [x, y] = where(b, rest); glow(ctx, x, y, 32, '#ffb04a', 0.65); put(ctx, art.shell, x, y) }
    for (const m of s.bombs) {
      if (m.landed) continue
      const [x, y] = where(m, rest)
      ctx.save(); ctx.translate(x, y)
      if (m.smart) { ctx.rotate(still ? 0 : -m.vx * 0.3); const k = still ? 1.1 : 1.1 + Math.sin(t * 0.3) * 0.1; ctx.scale(k, k) } else if (!still && Math.floor(t / 5) % 2) ctx.scale(-1, 1)
      put(ctx, m.smart ? art.seeker : art.spark, 0, 0)
      ctx.restore()
    }

    if (s.lives > 0) {
      const { safe } = s.gun, [x] = where({ x: s.gun.x + GUN_W / 2, px: (s.gun.px ?? s.gun.x) + GUN_W / 2, y: 0 }, arena.mode === 'playing' ? rest : 0)
      let at = x, y = STAND, k = gun
      if (look.lost && !still) { const [bx, by] = berth(Math.max(0, look.lost.i)), p = soft((look.lost.t - 8) / 30); at = bx + (x - bx) * p; y = by + (STAND - by) * p; k = 0.62 + (gun - 0.62) * p }
      ctx.fillStyle = 'rgba(24,8,24,0.4)'; ctx.beginPath(); ctx.ellipse(at - side() * 12 * k, y + 1, 38 * k, 4.6 * k, 0, 0, 7); ctx.fill()
      drawGun(at, y, k, look.gun)
      if (look.flash) glow(ctx, at, y - 50 * k, 30 * look.flash, '#fff0c0', look.flash)
      if (safe > 0) {
        // Nothing can hurt it for a moment: a dome over it that gets thinner.
        const part = safe / SAFE, r = 40 * gun
        ctx.globalAlpha = Math.min(1, 0.35 + part * 0.65) * (part < 0.3 && !still ? 0.5 + 0.5 * Math.sin(t * 0.7) : 1)
        ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = 1 + part * 2.4
        ctx.beginPath(); ctx.arc(at, y - 8, r, Math.PI, 0); ctx.stroke()
        ctx.fillStyle = 'rgba(150,235,255,0.16)'; ctx.fill(); ctx.globalAlpha = 1
      }
    }
    rubble.draw(ctx, scale)

    feel.after(ctx)
    if (dim && !still) { ctx.fillStyle = `rgba(16,4,12,${dim * 0.45})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => rubble.busy || dim > 0 })
  fit()
  begin()
  return { begin, press: arena.press, toggle: arena.toggle, goOn: arena.goOn, close() { arena.close(); view.stop() } }
}
