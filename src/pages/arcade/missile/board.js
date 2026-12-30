// The board of Missile Command: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// One aims with the mouse, a finger or the arrow keys. The circle around the
// spot is as large as the fire will be.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import { put, putTurned } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import makeArt from './art.js'
import makeBay, { WATER } from './bay.js'
import makeFire from './fire.js'
import { GROUND, H, PAYS, REACH, SILOS, W, newRun, standing, step, toCome } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const TRAIL = { plain: '255,74,48', splits: '255,176,42', smart: '255,112,224', shot: '132,255,236' }
const kindOf = (m) => (m.smart ? 'smart' : m.splits ? 'splits' : 'plain')
const KEYS = ['q', 'a', 'e']

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), fire = makeFire()
  const view = stageCanvas(canvas, W, H, { up: 0.42, redraw: () => { fit(); if (s) draw(0) } })
  let s = null, art = null, mirrors = null, bay = null, t = 0, look = {}, shown = ''

  function fit() {
    canvas.dataset.k = canvas.width / view.w
    canvas.dataset.left = view.left
    art = makeArt(canvas.dataset.k)
    mirrors = { city: art.city.map((c) => art.mirror(c)), ruin: art.ruin.map((c) => art.mirror(c, 0.35)) }
    bay = makeBay(view)
  }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, level: s.level, cities: standing(s), toCome: toCome(s), ...((s.over || arena.mode === 'won') && { fired: s.fired, hits: s.hits }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const words = (text, more, color, life = 130) => { look.words = { t: 0, text, more, color, life } }
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { words: null, flash: [], ghosts: [], pay: [], once: null, kick: [0, 0, 0], barrel: [0, 0, 0], short: [0, 0, 0] }
    aim.x = W / 2; aim.y = 170; aim.push = 0
    t = 0
    fire.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const boom = (deep, gain, delay = 0) => { sfx.noise({ dur: 0.5 + deep * 0.5, gain, filterFreq: 900 - deep * 480, sweep: -(700 - deep * 340), delay }); sfx.beep({ freq: 118 - deep * 52, type: 'sine', dur: 0.36 + deep * 0.4, gain: gain * 1.5, sweep: -(70 - deep * 36), delay }) }
  const siren = (n = 2) => { for (let i = 0; i < n; i++) { sfx.beep({ freq: 392, type: 'triangle', dur: 0.42, gain: 0.05, sweep: 262, delay: i * 0.84 }); sfx.beep({ freq: 654, type: 'triangle', dur: 0.42, gain: 0.05, sweep: -262, delay: i * 0.84 + 0.42 }) } }
  const flash = (x, y, r, power, life, color) => { if (look.flash.length > 14) look.flash.shift(); look.flash.push({ x, y, r, power, life, color, t: 0 }) }
  const ghost = (m, kind) => { if (look.ghosts.length > 40) look.ghosts.shift(); look.ghosts.push({ line: [...(m.line ?? [[m.x0, m.y0]]), [m.x, m.y]], kind, t: 0 }) }
  const on = {
    wave() {
      words(`Wave ${s.level}`, s.level === 2 ? 'The golden ones split on the way' : s.level === 3 ? 'The pink ones dodge your fire' : 'All silos are full again', '#d8fff6')
      siren()
    },
    comes(m) { sfx.beep({ freq: m.smart ? 1500 : m.splits ? 820 : 1150, type: 'sine', dur: 0.5, gain: 0.018, sweep: -520 }) },
    launch(o, silo) {
      const i = s.silos.indexOf(silo)
      look.kick[i] = 1; look.short[i] = silo.ammo ? 0 : 60
      fire.smoke(o.x0 + (o.vx / 6.4) * 20, o.y0 - 14, 9, 0.2)
      sfx.noise({ dur: 0.34, gain: 0.055, filterFreq: 700, sweep: 2600, filter: 'bandpass' }); sfx.beep({ freq: 170, type: 'triangle', dur: 0.12, gain: 0.05, sweep: -80 })
    },
    empty(silo) {
      const i = silo ? s.silos.indexOf(silo) : -1
      if (look.short[Math.max(0, i)]) return // said once a second, however long one holds on
      for (let j = 0; j < 3; j++) if (i < 0 || i === j) look.short[j] = 60; sfx.beep({ freq: 170, type: 'square', dur: 0.05, gain: 0.04 }); sfx.beep({ freq: 130, type: 'square', dur: 0.07, gain: 0.04, delay: 0.07 })
    },
    blast(b) {
      b.seed = Math.floor(Math.random() * 50)
      const o = s.shots.find((q) => q.dead && q.x === b.x && q.y === b.y)
      if (o) ghost(o, 'shot')
      flash(b.x, b.y, REACH, 0.95, 46)
      arena.feel.ring(b.x, b.y, { color: '#ffe6b0', r: 64, life: 20, width: 2.4 })
      arena.feel.knock(0.5)
      boom(0.35, 0.1)
    },
    hit(m, pays, b) {
      ghost(m, kindOf(m))
      arena.feel.say(m.x, m.y - 14, `+${pays}`, { color: m.smart ? '#ffc4f2' : '#fff2c4', size: Math.max(19, 13 * view.dot) + Math.min(4, b.hits) * 3, life: 58 })
      arena.feel.sparks(m.x, m.y, { color: ['#ffffff', '#ffd27a', `rgb(${TRAIL[kindOf(m)]})`], n: 20, speed: 3.6, fall: 0.05, life: 40, size: 2.4 })
      flash(m.x, m.y, 26, 0.7, 26)
      sfx.noise({ dur: 0.2, gain: 0.07, filterFreq: 2600, sweep: -1900 }); sfx.climb(Math.min(9, b.hits + 1))
      if (b.hits === 3) arena.feel.say(b.x, b.y + 30, 'Three at once', { color: '#ffe2a0', size: Math.max(26, 15 * view.dot), life: 80 })
    },
    split(m) { ghost(m, 'splits'); flash(m.x, m.y, 14, 0.5, 20, '#ffb02a'); arena.feel.ring(m.x, m.y, { color: '#ffd27a', r: 30, life: 18, width: 2 }); arena.feel.sparks(m.x, m.y, { color: ['#ffe6a0', '#ffb02a'], n: 12, speed: 2.4, fall: 0.04, life: 24, size: 2 }); for (let i = 0; i < 3; i++) sfx.beep({ freq: 900 + i * 160, type: 'triangle', dur: 0.07, gain: 0.04, delay: i * 0.05 }) },
    lands(m, city, silo) {
      ghost(m, kindOf(m))
      const big = city || silo, x = big ? big.x : m.x
      look.burst = [...(look.burst ?? []).slice(-5), { x: m.x, y: GROUND - 6, reach: big ? 74 : 42, t: 0, life: big ? 70 : 48, seed: Math.floor(Math.random() * 50) }, ...(big ? [{ x: x + 17, y: GROUND - 30, reach: 48, t: -9, life: 52, seed: 4 }, { x: x - 19, y: GROUND - 18, reach: 44, t: -17, life: 50, seed: 8 }] : [])]
      flash(m.x, GROUND - 40, big ? 90 : 46, 1, big ? 80 : 50, '#ff6a3a')
      arena.feel.sparks(m.x, GROUND - 12, { color: ['#ffd27a', '#ff7a3a', '#5a7a80'], n: big ? 46 : 20, speed: big ? 6 : 4, fall: 0.13, life: 62, size: 3.4, dir: -Math.PI / 2, wide: 1.15 })
      for (let i = 0; i < (big ? 6 : 3); i++) fire.smoke(x + (Math.random() - 0.5) * 44, GROUND - 14 - Math.random() * 24, 22, 0.7)
      arena.feel.knock(big ? 3.2 : 1.6)
      boom(big ? 1 : 0.7, big ? 0.2 : 0.13)
      if (!big) return
      arena.feel.hold(70); boom(0.8, 0.13, 0.15); sfx.buzz(70)
      const left = standing(s)
      if (left) look.toll = { x, text: silo ? 'Silo lost' : left === 1 ? 'One city left' : `${left} cities left`, t: 0 } // only the last one is true
    },
    clear(city, ammo) {
      words(`Wave ${s.level} is over`, `+${(city + ammo).toLocaleString('en')}`, '#ffe2a0', 72)
      s.cities.forEach((c) => { if (c.alive) look.pay.push({ x: c.x, y: GROUND - 92, text: `+${PAYS.city}` }) })
      s.silos.forEach((o) => { if (o.ammo) look.pay.push({ x: o.x, y: GROUND - 60, text: `+${o.ammo * PAYS.shot}` }) })
      look.next = 0; look.paid = 0
    },
    over() { sfx.death() },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── Hands ───────────────────────────────────────── */
  const aim = { x: W / 2, y: 170, push: 0 }
  // Even a press shorter than one frame counts.
  const press = (key) => {
    const n = KEYS.indexOf(key.toLowerCase())
    if (n < 0) { arena.press(key); return }
    if (arena.mode === 'ready') arena.set('playing')
    if (arena.mode === 'playing') look.once = n
  }
  const point = () => {
    const { hand } = arena
    if (hand.x === null || (hand.x === look.hx && hand.y === look.hy && !hand.down)) return // the keys have taken over
    look.hx = hand.x; look.hy = hand.y
    ;[aim.x, aim.y] = view.at({ clientX: hand.x, clientY: hand.y })
  }
  const steer = () => {
    const { held } = arena, dx = held('ArrowRight') - held('ArrowLeft'), dy = held('ArrowDown') - held('ArrowUp')
    aim.push = dx || dy ? Math.min(1, aim.push + 0.05) : 0
    const v = (2.6 + aim.push * 9) / (dx && dy ? Math.SQRT2 : 1)
    aim.x += dx * v; aim.y += dy * v
  }
  const keep = () => { aim.x = Math.max(Math.max(-40, view.left) + 8, Math.min(Math.min(W + 40, view.right) - 8, aim.x)); aim.y = Math.max(Math.max(-20, view.top) + 10, Math.min(GROUND - 6, aim.y)) }

  const hands = { x: 0, y: 0, fire: false, fresh: false, silo: null }
  const oneStep = () => {
    const { hand, held } = arena, key = KEYS.findIndex((k) => held(k))
    point(); steer(); keep()
    hands.x = aim.x; hands.y = aim.y
    hands.silo = look.once ?? (key >= 0 ? key : null)
    hands.fire = hands.silo !== null || held(' ', 'Enter') || hand.down || hand.tap
    hands.fresh = hand.tap || look.once !== null
    look.once = null
    for (const list of [s.missiles, s.shots]) for (const o of list) { o.px = o.x; o.py = o.y }
    step(s, hands, tell)
    arena.after(s)
  }

  const move = (n) => {
    t += n
    if (arena.mode === 'ready') { point(); keep() }
    for (const list of [look.flash, look.ghosts, look.burst ?? []]) for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += n) > (list[i].life ?? 54)) list.splice(i, 1)
    for (let i = 0; i < 3; i++) {
      look.kick[i] = Math.max(0, look.kick[i] - 0.09 * n); look.short[i] = Math.max(0, look.short[i] - n)
      const want = Math.max(-1.25, Math.min(1.25, Math.atan2(aim.x - SILOS[i], GROUND - 10 - aim.y)))
      look.barrel[i] += (want - look.barrel[i]) * Math.min(1, 0.22 * n)
    }
    for (const m of s.missiles) if (m.smart && t - (m.told ?? -9) > 5) { m.told = t; (m.line ??= [[m.x0, m.y0]]).push([m.x, m.y]) }
    look.puff = (look.puff ?? 0) + n
    if (look.puff > 7) { look.puff = 0; const gone = [...s.cities, ...s.silos].filter((c) => !c.alive); if (gone.length) { const c = gone[Math.floor(Math.random() * gone.length)]; fire.smoke(c.x + (Math.random() - 0.5) * 26, GROUND - 24, 17, 0.8) } for (const b of s.blasts) if (b.own && b.left < 22) fire.smoke(b.x + (Math.random() - 0.5) * 40, b.y + (Math.random() - 0.5) * 30, 17, 0.25) }
    if (look.pay.length && (look.next -= n) <= 0) { const p = look.pay.shift(); look.next = 5; arena.feel.say(p.x, p.y, p.text, { color: '#ffe2a0', size: Math.max(22, 14 * view.dot), life: 58 }); sfx.climb(look.paid++) }
    if (look.words && (look.words.t += n) > look.words.life) look.words = null
    if (look.toll && (look.toll.t += n) > 110) look.toll = null
    if (arena.mode === 'playing') { const low = s.missiles.reduce((y, m) => Math.max(y, m.y), 0); if (low > 400 && (look.alarm = (look.alarm ?? 0) - n) <= 0) { look.alarm = 26; sfx.beep({ freq: 560, type: 'square', dur: 0.07, gain: 0.016 }) } }
    fire.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const trail = (points, kind, alpha, width) => {
    const [x0, y0] = points[0], [x, y] = points.at(-1), line = ctx.createLinearGradient(x0, y0, x, y), rgb = TRAIL[kind]
    line.addColorStop(0, `rgba(${rgb},${kind === 'shot' ? 0 : 0.12 * alpha})`); line.addColorStop(0.7, `rgba(${rgb},${0.45 * alpha})`); line.addColorStop(1, `rgba(${rgb},${alpha})`)
    ctx.beginPath(); for (const p of points) ctx.lineTo(...p)
    ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = line; ctx.globalAlpha = 0.28; ctx.lineWidth = width * 3.4; ctx.stroke(); ctx.globalAlpha = 1; ctx.lineWidth = width; ctx.stroke()
  }
  const flyer = (o, kind, rest) => {
    const x = o.x - (o.px === undefined ? 0 : (o.x - o.px) * (1 - rest)), y = o.y - (o.py === undefined ? 0 : (o.y - o.py) * (1 - rest)), a = Math.atan2(o.vy, o.vx), f = calm.matches ? 1 : 0.85 + 0.25 * Math.sin(t * 0.9 + o.x0)
    trail([...(o.line ?? [[o.x0, o.y0]]), [x, y]], kind, 0.95, kind === 'splits' ? 4.2 : kind === 'shot' ? 2.8 : 3)
    glow(ctx, x - Math.cos(a) * 10, y - Math.sin(a) * 10, 17 * f, kind === 'shot' ? '#c8fff4' : '#ffd27a', 0.95)
    putTurned(ctx, art[kind], x, y, a)
  }
  const target = () => {
    const own = arena.mode === 'ready' || arena.mode === 'playing', best = s.silos.reduce((b, o) => (o.ammo && (!b || Math.abs(o.x - aim.x) < Math.abs(b.x - aim.x)) ? o : b), null), color = best ? '#d8fff6' : '#ff8a72', { x, y } = aim
    if (!own) return
    ctx.strokeStyle = 'rgba(2,14,18,0.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, REACH, 0, 7); ctx.stroke()
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.setLineDash([9, 7.5]); ctx.lineDashOffset = calm.matches ? 0 : t * 0.2; ctx.stroke(); ctx.setLineDash([])
    for (const [w, c] of [[5, 'rgba(2,14,18,0.6)'], [2.4, '#ffffff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(x + i * 6, y + j * 6); ctx.lineTo(x + i * 17, y + j * 17) } ctx.stroke() }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 1.9, 0, 7); ctx.fill()
  }
  const silo = (o, i) => {
    if (!o.alive) { put(ctx, art.gone, o.x, GROUND); fire.flames(ctx, o.x, GROUND, 25, t, i * 3); say(ctx, 'Lost', o.x, WATER + 27, '#ff9a84', Math.max(17, 12 * view.dot), 700); return }
    const a = look.barrel[i], k = calm.matches ? 0 : look.kick[i] * 5
    putTurned(ctx, art.tube, o.x - Math.sin(a) * k, GROUND - 18 + Math.cos(a) * k, a)
    if (look.kick[i] > 0.3) glow(ctx, o.x + Math.sin(a) * 26, GROUND - 18 - Math.cos(a) * 26, 26 * look.kick[i], '#e2fff8', 0.9)
    put(ctx, art.silo, o.x, GROUND)
    // What is left in it: a light for each shot, and the number.
    const of = s.cfg.siloAmmo, row = of > 10 ? Math.ceil(of / 2) : of, gap = 36 / row, low = o.ammo <= 3
    for (let j = 0; j < of; j++) { ctx.fillStyle = j >= o.ammo ? 'rgba(120,200,196,0.16)' : low ? '#ffb45a' : '#9dfff0'; ctx.fillRect(o.x - 18 + (j % row) * gap + gap * 0.14, GROUND - 13 + Math.floor(j / row) * 4.6, gap * 0.72, of > 10 ? 3.6 : 8.2) }
    const short = look.short[i] / 60, size = Math.max(25, 17 * view.dot) * (1 + short * (o.ammo ? 0.35 : 0.14))
    say(ctx, o.ammo ? String(o.ammo) : 'Empty', o.x, WATER + size * 1.02, o.ammo > 3 ? '#d8fff6' : o.ammo ? '#ffc27a' : '#ff9a84', o.ammo ? size : size * 0.66, 800)
  }
  const toll = ({ x, text, t: gone }) => {
    const size = Math.max(25, 15 * view.dot), edge = size * 4
    ctx.globalAlpha = Math.min(1, (110 - gone) / 33)
    say(ctx, text, Math.max(view.left + edge, Math.min(view.right - edge, x)), GROUND - 96 - (calm.matches ? 0 : soft(gone / 60) * size), '#ffc0ae', size, 800)
    ctx.globalAlpha = 1
  }
  const banner = ({ text, more, color, t: gone, life }) => {
    const x = view.left + view.w / 2, y = 268, k = calm.matches ? 1 : 0.75 + 0.25 * spring(gone / 16), room = view.w / (text.length * 0.64)
    ctx.globalAlpha = Math.max(0, Math.min(1, gone / 8, (life - gone) / 20))
    say(ctx, text, x, y, color, Math.min(room, Math.max(54, 31 * view.dot)) * k, 800); if (more) say(ctx, more, x, y + Math.max(36, 24 * view.dot), '#ffffff', Math.max(21, 15 * view.dot), 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    const { feel } = arena, still = calm.matches, go = arena.mode === 'playing' ? rest : 1
    const bright = [...look.flash.map((f) => { const q = f.t / f.life; return { ...f, power: f.power * (q < 0.12 ? q / 0.12 : (1 - q) ** 1.4) * (still ? 0.45 : 1) } }), ...s.cities.filter((c) => !c.alive).map((c) => ({ x: c.x, y: GROUND, r: 0, power: 0.2 + (still ? 0 : 0.05 * Math.sin(t * 0.17 + c.x)), color: '#ff5a2a' }))]
    feel.before(ctx, view)
    view.stamp(ctx, 'bay', 1, bay.paint)
    // Searchlights feel for what is coming.
    ctx.globalCompositeOperation = 'lighter'
    for (const [i, x] of [[0, 118], [1, 288], [2, 512], [3, 688]]) {
      const a = (still ? 0 : Math.sin(t * 0.0035 * (1 + i * 0.17) + i * 2.4) * 0.42) + (i - 1.5) * -0.12, l = 430, x2 = x + Math.sin(a) * l, y2 = GROUND - Math.cos(a) * l, w = 34, light = ctx.createLinearGradient(x, GROUND, x2, y2)
      light.addColorStop(0, 'rgba(150,255,238,0.26)'); light.addColorStop(1, 'rgba(150,255,238,0)'); ctx.fillStyle = light; ctx.beginPath(); ctx.moveTo(x - 1.5, GROUND); ctx.lineTo(x2 - Math.cos(a) * w, y2 - Math.sin(a) * w); ctx.lineTo(x2 + Math.cos(a) * w, y2 + Math.sin(a) * w); ctx.lineTo(x + 1.5, GROUND); ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'

    s.cities.forEach((c, i) => { put(ctx, c.alive ? mirrors.city[i] : mirrors.ruin[i], c.x, WATER) })
    for (const f of bright) bay.shine(ctx, f.x, f.y, 20 + f.r * 0.7, f.power * 1.1, t)
    s.cities.forEach((c, i) => {
      put(ctx, c.alive ? art.city[i] : art.ruin[i], c.x, GROUND)
      if (!c.alive) { glow(ctx, c.x, GROUND - 8, 52, '#ff5a2a', 0.5); fire.flames(ctx, c.x, GROUND, 36, t, i * 5) }
      else if (!i && !still) { const a = t * 0.02, w = Math.cos(a) * 120, x = c.x - 10, y = GROUND - 61, l = ctx.createLinearGradient(x, y, x + w, y); l.addColorStop(0, 'rgba(255,240,184,0.5)'); l.addColorStop(1, 'rgba(255,240,184,0)'); ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y - 13); ctx.lineTo(x + w, y + 13); ctx.fill() }
    })
    s.silos.forEach(silo)

    for (const g of look.ghosts) trail(g.line, g.kind, 0.6 * (1 - g.t / 54), 2.4 + (still ? 0 : g.t * 0.05))
    for (const o of s.shots) { ctx.strokeStyle = 'rgba(200,255,246,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); for (const d of [-1, 1]) { ctx.moveTo(o.tx - 5, o.ty - 5 * d); ctx.lineTo(o.tx + 5, o.ty + 5 * d) } ctx.stroke(); flyer(o, 'shot', go) }
    for (const m of s.missiles) flyer(m, kindOf(m), go)
    bay.clouds(ctx, bright, still ? 0 : Math.sin(t * 0.0012) * 24)
    fire.draw(ctx)
    // What goes off on the ground stays behind the edge of the quay.
    ctx.save(); ctx.beginPath(); ctx.rect(view.left, view.top, view.w, WATER - 6 - view.top); ctx.clip()
    for (const b of look.burst ?? []) { if (b.t < 0) continue; const q = b.t / b.life, r = b.reach * Math.sin(Math.min(1, 0.16 + q * 0.84) * Math.PI) ** 0.7; glow(ctx, b.x, b.y, r * 2.4, '#ff4a24', 0.5); fire.ball(ctx, b.x, b.y - q * 22, r, 0.2 + q * 0.8, b.seed) }
    ctx.restore()
    for (const b of s.blasts) if (b.own) { const q = 1 - b.left / 40; glow(ctx, b.x, b.y, b.r * 2.5, '#ff9a3a', 0.6); fire.ball(ctx, b.x, b.y, b.r, q, b.seed ?? 1) }

    target()
    if (look.toll) toll(look.toll)
    if (look.words) banner(look.words)
    feel.after(ctx)
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => fire.busy || look.flash.length > 0 || (look.burst ?? []).length > 0 })
  fit()
  begin()
  return { begin, press, toggle: arena.toggle, goOn: arena.goOn, close() { arena.close(); view.stop() } }
}
