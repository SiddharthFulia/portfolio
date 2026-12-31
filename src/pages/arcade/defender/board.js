// The board of Defender: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// The land is far wider than the stage: X() turns a spot of it into the
// picture. On an upright phone one sees less of it to the sides, and larger.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import { put, putTurned } from '../../../components/arcade/sprite'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { makeArt } from './art.js'
import makeFrost from './frost.js'
import makeNorth, { hueOf } from './north.js'
import { FEET, GROUND, H, LAND, PAYS, SKY, WARPS, apart, living, newRun, step, wrap } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const some = (a) => (Math.random() - 0.5) * 2 * a
const GLASS = { lander: ['#7b55d0', '#3b2280', '#c9b4ff', '#ff9a4a'], mutant: ['#ff5fb4', '#8a1f8f', '#ffd0ec', '#ffffff'] }
const FALL = 13 // from the middle of a person to their feet

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), frost = makeFrost(GROUND + 12)
  const view = stageCanvas(canvas, 720, H, { box: [90, 0, 540, H], up: 0.8, redraw: () => { fit(); if (s) draw(0) } })
  let s = null, art = null, north = null, big = 1
  let t = 0, dim = 0, look = {}, shown = '', cam = 0, run = 0

  function fit() {
    const k = canvas.width / view.w
    canvas.dataset.k = k
    canvas.dataset.left = view.left
    big = view.dot > 1.2 ? 1.3 : 1
    art = makeArt(k * big)
    north = makeNorth(view, k)
  }
  const X = (x) => view.left + view.w / 2 + apart(x, wrap(cam + view.w / 2))

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, wave: s.wave, bombs: s.bombs, warps: s.warps, people: living(s), ...((s.over || arena.mode === 'won') && { why: s.why, caught: s.caught, lost: s.lost }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const lead = () => (s.ship.dir > 0 ? 0.3 : 0.7) * view.w
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { off: lead(), light: 1, words: null, floats: [], folds: [], wave: null, engine: 0, wind: 0, lean: 0, roll: 1, once: {}, people: 1 }
    t = dim = run = 0
    cam = wrap(s.ship.x - look.off)
    frost.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const bells = (from, n, gain = 0.03) => { for (let i = 0; i < n; i++) sfx.beep({ freq: from * (1 + Math.random() * 1.4), type: 'sine', dur: 0.1 + Math.random() * 0.14, gain, delay: i * 0.028 + Math.random() * 0.02 }) }
  const glass = (n) => { sfx.noise({ dur: 0.1 + n * 0.05, gain: 0.07, filterFreq: 3600, filter: 'highpass' }); sfx.noise({ dur: 0.18, gain: 0.05, filterFreq: 900, sweep: -600 }); bells(2100, 4 + n * 3) }
  const float = (x, y, text, color, size, life = 60) => { if (look.floats.length < 14) look.floats.push({ x, y, text, color, size, life, t: 0 }) }
  const shatter = (kind, o, n) => {
    frost.burst(o.x, o.y, n, GLASS[kind], { speed: kind === 'mutant' ? 4.4 : 3.6, size: 8 * big })
    frost.star(o.x, o.y, (kind === 'mutant' ? 62 : 50) * big, kind === 'mutant' ? '#ff8ccc' : '#8ff0ff')
  }
  const at = (x) => X(x) + run // for feel: sparks and rings stay with the land
  const tellAll = (text, more, color, life = 100, hint = false) => { look.words = { t: 0, text, more, color, life, hint } }
  const on = {
    shoot() { look.flash = 1; sfx.beep({ freq: 1250, type: 'triangle', dur: 0.07, gain: 0.05, sweep: -760 }); sfx.noise({ dur: 0.03, gain: 0.02, filterFreq: 2600, filter: 'bandpass' }) },
    hit(kind, o, by) {
      shatter(kind, o, by === 'bomb' ? 9 : 20)
      float(o.x, o.y - 14, `+${PAYS[kind]}`, kind === 'mutant' ? '#ffb0dc' : '#d8fbff', by === 'bomb' ? 14 : 18)
      if (by === 'bomb') { look.struck++; return }
      arena.feel.knock(kind === 'mutant' ? 1.4 : 1)
      glass(kind === 'mutant' ? 2 : 1)
    },
    bomb() {
      look.struck = 0
      look.wave = { x: s.ship.x, y: s.ship.y, t: 0 }
      look.light = 2.4
      frost.star(s.ship.x, s.ship.y, 330, '#8ff6ff', 60)
      arena.feel.knock(3); arena.feel.hold(70)
      sfx.beep({ freq: 90, type: 'sine', dur: 0.7, gain: 0.16, sweep: -55 }); sfx.noise({ dur: 0.7, gain: 0.1, filterFreq: 500, sweep: 4200, filter: 'bandpass' }); bells(1500, 16); sfx.buzz(50)
    },
    warp(from) {
      look.folds.push({ x: from[0], y: from[1], t: 0, into: true }, { x: s.ship.x, y: s.ship.y, t: -6 })
      const was = cam
      cam = wrap(s.ship.x - look.off); run += apart(cam, was); look.blink = 1
      sfx.beep({ freq: 300, type: 'sine', dur: 0.2, gain: 0.07, sweep: 1500 }); sfx.beep({ freq: 1700, type: 'sine', dur: 0.3, gain: 0.06, sweep: -1300, delay: 0.14 })
    },
    charged() { look.ready = 1; sfx.beep({ freq: 1320, type: 'sine', dur: 0.12, gain: 0.04 }); sfx.beep({ freq: 1760, type: 'sine', dur: 0.16, gain: 0.04, delay: 0.09 }) },
    taken(l) {
      l.since = t
      for (let i = 0; i < 3; i++) { sfx.beep({ freq: 760, type: 'square', dur: 0.09, gain: 0.03, delay: i * 0.22 }); sfx.beep({ freq: 560, type: 'square', dur: 0.09, gain: 0.03, delay: i * 0.22 + 0.11 }) }
      if (!look.told) { look.told = true; tellAll('Somebody is being taken', 'Shoot the lander, then catch them', '#ffcf8a', 150, true) }
    },
    falls(p) { p.scream = true; sfx.beep({ freq: 1500, type: 'sine', dur: 0.7, gain: 0.035, sweep: -900 }) },
    lands(p) { frost.burst(p.x, FEET + 8, 5, ['#ffffff'], { speed: 1.6, size: 4 }); sfx.noise({ dur: 0.12, gain: 0.05, filterFreq: 700 }) },
    dies(p) { frost.burst(p.x, FEET + 8, 10, ['#ffffff', '#d8f4ff'], { speed: 2.4, size: 6 }); float(p.x, FEET - 20, 'Lost', '#ffb0a0', 16, 80); sfx.noise({ dur: 0.25, gain: 0.08, filterFreq: 420 }); sfx.beep({ freq: 220, type: 'triangle', dur: 0.5, gain: 0.05, sweep: -90 }) },
    caught(p) {
      p.glide = { y: p.y, t: 0 }
      arena.feel.ring(at(p.x), p.y, { color: '#ffd37a', r: 74, life: 30, width: 5 })
      arena.feel.sparks(at(p.x), p.y, { color: ['#ffd37a', '#ffffff', '#ff9a4a'], n: 22, speed: 3.4, life: 44, size: 2.6 })
      float(p.x, p.y - 26, `Caught +${PAYS.caught}`, '#ffd37a', 30, 100)
      sfx.win(); sfx.buzz(25)
    },
    mutant(l) {
      frost.star(l.x, l.y, 80, '#ff6ab8', 46); frost.burst(l.x, l.y, 12, GLASS.mutant, { speed: 3 })
      float(l.x, l.y + 34, 'A mutant', '#ffb0dc', 22, 100)
      sfx.beep({ freq: 180, type: 'sawtooth', dur: 0.5, gain: 0.07, sweep: 620 }); sfx.beep({ freq: 187, type: 'sawtooth', dur: 0.5, gain: 0.05, sweep: 640 })
    },
    bolt(o) { sfx.beep({ freq: 460, type: 'sawtooth', dur: 0.12, gain: 0.03, sweep: -260 }); o.shot = t },
    crash(kind, o) { shatter(kind, o, 14); glass(1) },
    lose(why) {
      const { feel } = arena, x = at(s.ship.x), { y } = s.ship
      frost.burst(s.ship.x, y, 26, ['#ffc42e', '#d7302f', '#fff0a8', '#31405a'], { vx: s.ship.vx / 60, speed: 4.4, size: 10 })
      feel.sparks(x, y, { color: ['#ffffff', '#ffd24a', '#ff7a2a'], n: 46, speed: 5.6, fall: 0.08, life: 60, size: 3.6 })
      feel.ring(x, y, { color: '#ffe9b0', r: 90, life: 24, width: 6 }); feel.ring(x, y, { color: '#ff7a3a', r: 170, life: 46, width: 3 })
      feel.knock(3.4); feel.hold(90); sfx.boom(); sfx.death(); sfx.buzz(80)
      dim = 1
      if (s.lives > 1) tellAll(why === 'warp' ? 'Lost in the warp' : 'Ship lost', s.lives === 2 ? 'This is the last one' : `${s.lives - 1} left`, '#ffb09a', 84)
    },
    back() { look.home = 0; sfx.beep({ freq: 300, type: 'triangle', dur: 0.3, gain: 0.05, sweep: 420 }) },
    wave(more) { tellAll(`Wave ${s.wave}`, `${s.landers.length} landers${more ? ', and one more bomb for you' : ''}`, '#c8ffe4', 120); look.gain = more ? 1 : 0; look.light = 1.7; sfx.level(); bells(1300, 6) },
    swarm() { tellAll('Nobody is left', 'Six mutants are coming', '#ffb0dc', 120); sfx.beep({ freq: 120, type: 'sawtooth', dur: 0.8, gain: 0.06, sweep: 90 }) },
    over() {},
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── Hands ───────────────────────────────────────── */
  // The ship flies to where the mouse is; its left button shoots, its right one
  // drops a bomb. A finger on the board flies and shoots.
  const mouse = { fire: false, bomb: false, finger: false }
  const buttons = (e) => {
    mouse.finger = e.pointerType !== 'mouse'
    const here = !mouse.finger && (e.type === 'pointerup' ? e.buttons > 0 : area.contains(e.target))
    mouse.fire = here && (e.buttons & 1) > 0
    mouse.bomb = here && (e.buttons & 2) > 0
  }
  const quiet = (e) => e.preventDefault()
  for (const what of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(what, buttons)
  area.addEventListener('contextmenu', quiet)
  // Even a press shorter than one frame counts.
  const press = (key) => { if (arena.mode === 'playing' && (key === 'b' || key === 'h')) look.once[key] = true; arena.press(key) }

  const hands = { left: false, right: false, up: false, down: false, fire: false, bomb: false, warp: false }
  const oneStep = () => {
    const { hand, held } = arena, { ship } = s
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd'); hands.up = held('ArrowUp', 'w'); hands.down = held('ArrowDown', 's')
    if (hands.left || hands.right || hands.up || hands.down) hand.x = null // keys take over from a resting mouse
    if (hand.x !== null && ship.alive && (!mouse.finger || hand.down)) {
      const [x, y] = view.at({ clientX: hand.x, clientY: hand.y }), dx = x - X(ship.x), dy = y - ship.y
      hands.left = dx < -44; hands.right = dx > 44; hands.up = dy < -9; hands.down = dy > 9
    }
    hands.fire = held(' ', 'z', 'Enter') || mouse.fire || (mouse.finger && hand.down) || hand.tap
    hands.bomb = held('b') || mouse.bomb || Boolean(look.once.b)
    hands.warp = held('h') || Boolean(look.once.h)
    look.once = {}
    for (const list of [s.landers, s.mutants, s.shots, s.bolts, s.people, [ship]]) for (const o of list) { o.px = o.x; o.py = o.y }
    step(s, hands, tell)
    look.pull = hands.left || hands.right || hands.up || hands.down
    arena.after(s)
  }

  const move = (n) => {
    const playing = arena.mode === 'playing', { ship } = s, ease = (now, to, slow) => now + (to - now) * (1 - slow ** n)
    t += n
    north.ahead()
    look.off = ease(look.off, lead(), 0.945)
    look.light = ease(look.light, 1, 0.965)
    look.roll = ease(look.roll, ship.dir, 0.72)
    look.lean = ease(look.lean, ship.alive ? ship.vy / 150 : 0, 0.86)
    look.radar = ease(look.radar ?? 0, arena.mode === 'ready' ? 0 : 1, 0.88)
    for (const [name, slow] of [['flash', 0.26], ['blink', 0.05], ['ready', 0.03], ['gain', 0.02]]) look[name] = Math.max(0, (look[name] ?? 0) - slow * n)
    dim = Math.max(0, dim - 0.018 * n)
    if (look.home !== undefined && (look.home += n) > 34) look.home = undefined
    if (look.wave && (look.wave.t += n) > 46) { if (look.struck) float(look.wave.x, look.wave.y - 40, look.struck === 1 ? '1 hit' : `${look.struck} hit`, '#c8fbff', 28, 80); look.wave = null }
    for (let i = look.folds.length - 1; i >= 0; i--) if ((look.folds[i].t += n) > 24) look.folds.splice(i, 1)
    for (let i = look.floats.length - 1; i >= 0; i--) if ((look.floats[i].t += n) > look.floats[i].life) look.floats.splice(i, 1)
    if (look.words && (look.words.t += n) > look.words.life) look.words = null
    for (const p of s.people) if (p.glide && (p.glide.t += n) > 70) p.glide = null
    if (playing && ship.alive && look.pull && (look.engine -= n) <= 0) { look.engine = 6; sfx.noise({ dur: 0.18, gain: 0.03, filterFreq: 420 + Math.abs(ship.vx) }) }
    if (playing && (look.wind -= n) <= 0) { look.wind = 150 + Math.random() * 120; sfx.noise({ dur: 2.2, gain: 0.012, filterFreq: 500, sweep: 500, filter: 'bandpass', filterQ: 2 }) }
    frost.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const where = (o, rest) => { const dx = apart(o.x, o.px ?? o.x), dy = o.y - (o.py ?? o.y); return Math.abs(dx) + Math.abs(dy) > 60 ? [X(o.x), o.y] : [X(o.x + dx * rest), o.y + dy * rest] }
  const seen = (x, r) => x > view.left - r && x < view.right + r
  const shadow = (x, y, w) => { const p = Math.max(0, 1 - (FEET - y) / 360); ctx.fillStyle = `rgba(14,48,82,${0.1 + p * 0.3})`; ctx.beginPath(); ctx.ellipse(x, FEET + FALL + 3, w * (1.3 - p * 0.3), 3.6, 0, 0, 7); ctx.fill() }

  const drawPerson = (p, rest) => {
    let [x, y] = where(p, p.falls || p.by ? rest : 0)
    if (!seen(x, 40)) return
    const wave = p.by || p.falls || p.glide, pose = wave ? 2 : Math.floor((t + p.x) / 13) % 2
    if (p.glide) { // hangs under a small parachute on the way down
      const q = calm.matches ? 1 : soft(p.glide.t / 66), sway = calm.matches ? 0 : Math.sin(p.glide.t * 0.12) * 0.16
      y = p.glide.y + (FEET - p.glide.y) * q
      ctx.save(); ctx.translate(x, y); ctx.rotate(sway); ctx.globalAlpha = Math.min(1, (70 - p.glide.t) / 10)
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 0.9; ctx.beginPath(); for (const a of [-15, -5, 5, 15]) { ctx.moveTo(0, -10); ctx.lineTo(a, -30) } ctx.stroke()
      for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#ff6a2e'; ctx.beginPath(); ctx.moveTo(-16 + i * 8, -30); ctx.quadraticCurveTo(-13 + i * 7, -46, 0, -47); ctx.quadraticCurveTo(-6 + i * 7, -44, -8 + i * 8, -30); ctx.fill() }
      ctx.restore()
    }
    glow(ctx, x, y, 26, '#ffb040', 0.5)
    ctx.save(); ctx.translate(x, y); if (p.falls && !calm.matches) ctx.rotate(Math.sin(t * 0.2) * 0.5); ctx.scale(p.dir * big, big); put(ctx, art.person[pose], 0, 0); ctx.restore()
  }
  const drawLander = (l, rest) => {
    const [x, y] = where(l, rest)
    if (!seen(x, 40)) return
    shadow(x, y, 15)
    if (l.lifts) {
      const p = calm.matches ? 0.8 : 0.65 + 0.35 * Math.sin(t * 0.25), ray = ctx.createLinearGradient(0, y + 8, 0, y + 62)
      ray.addColorStop(0, `rgba(255,190,110,${p})`); ray.addColorStop(1, 'rgba(255,120,60,0)')
      ctx.fillStyle = ray; ctx.beginPath(); ctx.moveTo(x - 6, y + 8); ctx.lineTo(x + 6, y + 8); ctx.lineTo(x + 20, y + 62); ctx.lineTo(x - 20, y + 62); ctx.fill()
    }
    const near = l.lifts || (l.to && Math.abs(apart(l.to.x, l.x)) < 30 && l.y > GROUND - 60)
    glow(ctx, x, y, 34, '#8a5cff', 0.45)
    ctx.save(); ctx.translate(x, y); ctx.rotate(calm.matches ? 0 : Math.sin(t * 0.05 + l.x) * 0.09); ctx.scale(big, big); put(ctx, art.lander[near ? 1 : 0], 0, 0)
    if (l.shot > t - 14) glow(ctx, 0, 0, 26, '#ffd9a0', 1 - (t - l.shot) / 14)
    ctx.restore()
  }
  const drawShip = (x, y, k) => {
    const { ship } = s, turn = Math.abs(look.roll) < 0.16 ? 0.16 * Math.sign(look.roll || 1) : look.roll, push = look.pull && arena.mode === 'playing' ? 1 : 0.35, flick = calm.matches ? 0 : Math.sin(t * 1.9) * 0.25
    ctx.save(); ctx.translate(x, y); ctx.scale(k * turn, k); ctx.rotate(look.lean * 0.28)
    const long = (16 + 22 * push) * (1 + flick), flame = ctx.createLinearGradient(-24, 0, -24 - long, 0)
    flame.addColorStop(0, '#ffffff'); flame.addColorStop(0.3, '#8ff0ff'); flame.addColorStop(1, 'rgba(60,150,255,0)')
    ctx.fillStyle = flame; ctx.beginPath(); ctx.moveTo(-24, -4); ctx.quadraticCurveTo(-30 - long * 0.4, -5, -24 - long, 0.5); ctx.quadraticCurveTo(-30 - long * 0.4, 6, -24, 5); ctx.fill()
    put(ctx, art.ship, 0, 0)
    if (look.flash) glow(ctx, 32, 2, 22, '#fff0b0', look.flash)
    ctx.restore()
    if (s.safe > 0 && ship.alive) { ctx.globalAlpha = 0.3 + 0.5 * Math.min(1, s.safe / 40); ctx.strokeStyle = '#eafcff'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(160,240,255,0.14)'; ctx.beginPath(); ctx.ellipse(x, y, 40 * k, 25 * k, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1 }
  }

  // A strip of the whole land; the middle of it is what the stage shows.
  const radar = () => {
    const w = Math.min(view.w - 24, view.dot > 1.2 ? 520 : 470), h = view.dot > 1.2 ? 46 : 36, x = view.left + (view.w - w) / 2, y = view.top + 5 - (1 - look.radar) * 60, mid = cam + view.w / 2
    const at2 = (o) => [x + w / 2 + (apart(o.x, wrap(mid)) / LAND) * w, y + 5 + ((o.y - SKY) / (FEET - SKY)) * (h - 12)], r = view.dot > 1.2 ? 3.4 : 2.7
    ctx.globalAlpha = look.radar
    ctx.fillStyle = 'rgba(3,16,28,0.78)'; ctx.strokeStyle = 'rgba(170,240,240,0.55)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke()
    ctx.save(); ctx.clip()
    ctx.fillStyle = 'rgba(214,248,255,0.28)'; ctx.fillRect(x, y + h - 5, w, 5)
    const part = (view.w / LAND) * w
    ctx.fillStyle = 'rgba(160,240,255,0.14)'; ctx.fillRect(x + (w - part) / 2, y, part, h); ctx.fillStyle = 'rgba(214,250,255,0.8)'; for (const side of [-1, 1]) ctx.fillRect(x + w / 2 + (side * part) / 2 - 0.8, y, 1.6, h)
    for (const p of s.people) if (p.alive) { const [px, py] = at2(p), on2 = p.by || p.falls; ctx.fillStyle = '#ffc24a'; ctx.beginPath(); ctx.arc(px, py - 1, on2 ? r : r * 0.72, 0, 7); ctx.fill(); if (on2 && (calm.matches || t % 24 < 14)) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(px, py - 1, r + 2.6, 0, 7); ctx.stroke() } }
    for (const [list, color, k] of [[s.landers, '#b48cff', 1], [s.mutants, '#ff5fb4', 1.35]]) for (const o of list) { const [px, py] = at2(o), q = r * k * 1.15; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(px, py - q); ctx.lineTo(px + q, py); ctx.lineTo(px, py + q); ctx.lineTo(px - q, py); ctx.fill() }
    if (s.ship.alive) { const [px, py] = at2(s.ship), d = s.ship.dir; glow(ctx, px, py, 11, '#ffc42e', 0.7); ctx.fillStyle = '#fff3b8'; ctx.beginPath(); ctx.moveTo(px + d * 6, py); ctx.lineTo(px - d * 4, py - 4); ctx.lineTo(px - d * 4, py + 4); ctx.fill() }
    ctx.restore(); ctx.globalAlpha = 1
  }
  // Somebody is in need beyond the edge of the stage: where, and what for.
  const calls = () => {
    for (const p of s.people) {
      if (!p.alive || !(p.by || p.falls)) continue
      const x = X(p.x)
      if (seen(x, -14)) continue
      const side = x < view.left + view.w / 2 ? -1 : 1, px = side < 0 ? view.left + 24 : view.right - 24, py = Math.max(SKY + 36, p.y), k = big * (calm.matches ? 1 : 1 + 0.1 * Math.sin(t * 0.22))
      glow(ctx, px, py, 34 * big, '#ff9a3a', 0.7)
      ctx.fillStyle = '#7a2a10'; ctx.strokeStyle = '#ffd37a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 15 * k, 0, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#ffd37a'; ctx.beginPath(); ctx.moveTo(px + side * 24 * k, py); ctx.lineTo(px + side * 16.5 * k, py - 7 * k); ctx.lineTo(px + side * 16.5 * k, py + 7 * k); ctx.fill()
      ctx.save(); ctx.translate(px, py + 1); ctx.scale(big * 0.8, big * 0.8); put(ctx, art.person[2], 0, 0); ctx.restore()
    }
  }
  // Bombs and warps, large, on the snow in front.
  const stock = () => {
    const y = view.bottom - 30 * big, gap = 28 * big, slots = Math.min(8, Math.max(host.current.cfg.smartBombs, s.bombs, 3)), size = Math.max(11, 9.6 * view.dot)
    const row = (n, of, img, x0, dir, hot, name) => {
      const wide = (of - 1) * gap, mid = x0 + (dir * wide) / 2
      ctx.fillStyle = 'rgba(5,26,46,0.55)'; ctx.beginPath(); ctx.roundRect(mid - wide / 2 - 18 * big, y - 17 * big, wide + 36 * big, 43 * big, 13); ctx.fill()
      for (let i = 0; i < of; i++) {
        const x = x0 + dir * i * gap, full = i < n, k = full && i === n - 1 ? 1 + 0.5 * hot : 1
        ctx.globalAlpha = full ? 1 : 0.2; ctx.save(); ctx.translate(x, y); ctx.scale(k * big, k * big); put(ctx, img, 0, 0); ctx.restore(); ctx.globalAlpha = 1
      }
      say(ctx, name, mid, y + 21 * big, '#eafcff', size, 700)
    }
    row(s.bombs, slots, art.bomb, view.left + 30 * big, 1, look.gain ?? 0, 'Bombs')
    row(s.warps, WARPS, art.warp, view.right - 30 * big, -1, look.ready ?? 0, 'Warps')
    if (s.recharge > 0 && s.warps) { const x = view.right - 30 * big - (s.warps - 1) * gap; ctx.lineCap = 'round'; ctx.lineWidth = 4.6; ctx.strokeStyle = 'rgba(4,20,34,0.8)'; ctx.beginPath(); ctx.arc(x, y, 13.4 * big, 0, 7); ctx.stroke(); ctx.lineWidth = 2.6; ctx.strokeStyle = '#7dffc4'; ctx.beginPath(); ctx.arc(x, y, 13.4 * big, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - s.recharge / s.cfg.warpCd)); ctx.stroke() }
  }
  const banner = ({ text, more, color, t: gone, life, hint }) => {
    const x = view.left + view.w / 2, y = hint ? 84 : 150, k = calm.matches ? 1 : 0.75 + 0.25 * spring(gone / 16), room = view.w / (text.length * 0.66)
    ctx.globalAlpha = Math.max(0, Math.min(1, gone / 8, (life - gone) / 20))
    glow(ctx, x, y - 12, 170, color, 0.16)
    say(ctx, text, x, y, color, Math.min(room, hint ? Math.max(18, 17 * view.dot) : Math.max(40, 30 * view.dot)) * k, 800)
    say(ctx, more, x, y + (hint ? 19 : 24) * Math.max(1, view.dot), '#ffffff', hint ? 13 * Math.max(1, view.dot) : Math.max(16, 14 * view.dot), 600)
    ctx.globalAlpha = 1
  }

  function draw(rest) {
    if (!s || !art) return
    const { feel } = arena, { ship } = s, go = arena.mode === 'playing' ? rest : 0, still = calm.matches, colors = hueOf(s.wave), was = cam
    const ahead = apart(ship.x, ship.px ?? ship.x)
    cam = wrap(ship.x + (ship.alive && Math.abs(ahead) < 60 ? ahead * go : 0) - look.off)
    run += apart(cam, was)
    feel.before(ctx, view)
    north.draw(ctx, cam, run, t, still ? 1 : look.light, colors)
    for (const p of s.people) if (p.alive && !p.by) drawPerson(p, go)
    for (const l of s.landers) drawLander(l, go)
    for (const p of s.people) if (p.alive && p.by) drawPerson(p, go)
    for (const m of s.mutants) { const [x, y] = where(m, go); if (seen(x, 40)) { shadow(x, y, 15); glow(ctx, x, y, 40, '#ff3fa0', 0.5); ctx.save(); ctx.translate(x, y); ctx.scale(big, big); putTurned(ctx, art.mutant, 0, 0, still ? 0 : t * 0.07); ctx.restore() } }
    for (const b of s.shots) { const [x, y] = where(b, go); if (seen(x, 90)) { ctx.save(); ctx.translate(x, y); ctx.scale(Math.sign(b.vx) * 1.05, 1.15); ctx.globalAlpha = Math.min(1, b.life / 8); put(ctx, art.ray, -40, 0); ctx.restore(); glow(ctx, x, y, 17, '#ffc46a', 0.5) } }
    for (const b of s.bolts) { const [x, y] = where(b, go); if (seen(x, 20)) { ctx.save(); ctx.translate(x, y); ctx.scale(big, big); putTurned(ctx, art.bolt, 0, 0, still ? 0 : t * 0.2); ctx.restore() } }
    if (ship.alive && !look.folds.some((f) => !f.into && f.t < 0)) {
      let [x, y] = where(ship, go)
      if (look.home !== undefined && !still) { const q = soft(look.home / 32); x -= ship.dir * (1 - q) * view.w * 0.4 }
      shadow(x, y, 26)
      drawShip(x, y, big)
    }
    frost.draw(ctx, X)
    if (look.wave && !still) {
      const p = look.wave.t / 46, r = 460 * (1 - (1 - p) ** 2.4), x = X(look.wave.x)
      ctx.globalAlpha = (1 - p) ** 1.2; ctx.strokeStyle = '#d8fcff'; ctx.lineWidth = 9 * (1 - p) + 1; ctx.beginPath(); ctx.ellipse(x, look.wave.y, r, r * 0.7, 0, 0, 7); ctx.stroke()
      ctx.strokeStyle = colors[0]; ctx.lineWidth = 26 * (1 - p); ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.ellipse(x, look.wave.y, r * 0.94, r * 0.65, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1
    }
    for (const f of look.folds) if (f.t >= 0) {
      const p = f.t / 24, x = X(f.x), r = f.into ? 1 - p : p
      ctx.globalAlpha = f.into ? 1 - p * 0.4 : 1 - p; glow(ctx, x, f.y, 70, '#5dffb4', 0.8)
      ctx.fillStyle = '#d8ffee'; for (let i = -3; i <= 3; i++) { const h = (150 - Math.abs(i) * 34) * (f.into ? 0.3 + p : 1.3 - p); ctx.fillRect(x + i * 15 * r - 1.4, f.y - h / 2, 2.8, h) }
      ctx.globalAlpha = 1
    }
    north.snow(ctx, run, t)
    for (const f of look.floats) { const p = f.t / f.life, x = X(f.x); if (!seen(x, 60)) continue; ctx.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3; say(ctx, f.text, x, f.y - (still ? 0 : (1 - (1 - p) ** 2) * f.size * 1.6), f.color, Math.max(f.size, f.size * 0.8 * view.dot), 800); ctx.globalAlpha = 1 }
    calls()
    stock()
    radar()
    if (look.words) banner(look.words)
    ctx.translate(-run, 0)
    feel.after(ctx)
    if (!still) {
      if (dim) { ctx.fillStyle = `rgba(3,10,20,${dim * 0.4})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
      if (look.blink) { ctx.fillStyle = `rgba(150,255,214,${look.blink * 0.34})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
    }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => frost.busy || dim > 0 || look.floats.length > 0 })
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
