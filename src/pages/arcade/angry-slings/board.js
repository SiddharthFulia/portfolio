// The wood under the hands of the player: drag, keys, loop, picture and sound.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, shut, onMode, onShow, onLevel, onClear, onAgain }
//   board.begin(level)   a new run · board.retry()   the same level once more
//   board.toggle()       pause, go on
//
// modes: playing, paused, over, won
import { glow, say, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { FLIES, drawBlock, drawJar, drawStone, jarLight, matterOf, shadeUnder, slingBefore, slingBehind, useScale } from './parts.js'
import { GROUND_Y, H, LEAST, LEVELS, PULL, SLING_X, SLING_Y, STONES, W, left, newLevel, shoot, special, step, whole } from './rules.js'
import { paintPlace, placeOf } from './scene.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2, REST = [SLING_X, SLING_Y - 5]
const near = (v, to, by) => v + (to - v) * Math.min(1, by)
const mix = (a, b, t) => a + (b - a) * t
const WOOD = ['#d9a972', '#a8733f', '#7a4d28'], STONE = ['#c3ccc8', '#8d9896', '#5d686a']
const NOTES = [784, 988, 1174.7, 1318.5, 1568, 1760]
const TAP = window.matchMedia('(hover: none)').matches ? 'tap' : 'press'
const SPECIAL = { flint: `Flint: ${TAP} in flight, it goes faster`, boulder: `Boulder: ${TAP} in flight, it drops` }

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), due = fixedSteps()
  const view = stageCanvas(canvas, W, H, { box: [-10, 92, 850, 404], up: 0.72, redraw: () => draw(1) })
  const air = sfx.going({ filterFreq: 900, filterQ: 0.7 }), creak = sfx.going({ filterFreq: 420, filterQ: 5 }), rolls = sfx.going({ filterFreq: 210, filterQ: 0.8 })
  const keys = { left: 0, right: 0, up: 0, down: 0 }
  let s, look, mode = '', last = 0, ended = 0, raf = 0, shown = '', base = 0
  let aim = null    // { x, y, by: 'hand' | 'keys' }  where the stone is held, seen from the sling
  let finger = null // { id, from, at }
  let keyed = { a: 0.55, p: 66 }

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const show = () => {
    const ui = { level: s.i, score: base + s.score, jars: whole(s), left: left(s), thrown: s.thrown, touched: look.touched }
    const text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const load = (level) => {
    const free = look?.free ?? [], touched = look?.touched ?? false
    s = newLevel(level, host.current.cfg)
    look = {
      t: 0, touched, free, chips: [], puffs: [], shards: [], lying: [], trail: [], slow: 0, beat: 0, shook: 0, hop: 99, dark: calm.matches ? 0 : 1,
      pouch: { x: REST[0], y: REST[1], vx: 0, vy: 0 }, turn: 0, mood: { look: [1, 0], angry: 0, glad: 0, sad: 0, shut: 0 }, joy: 0, blink: 200, was: 0, took: 0,
      sign: { t: 0, title: LEVELS[level].name, text: `Level ${level + 1}`, life: 130 },
    }
    aim = null
    host.current.onLevel(level)
    setMode('playing')
    show()
  }
  const begin = (level = 0) => { base = 0; if (look) look.free = []; feel.clear(); load(level) }
  const retry = () => { feel.clear(); load(s.i) } // what the failed try earned is gone

  const knock = (power) => { feel.knock(power); look.shook = 30 }

  /* ── What breaks off ─────────────────────────────── */
  const chips = (x, y, wood, n, force, dir) => {
    if (calm.matches) return
    for (let i = 0; i < n && look.chips.length < 110; i++) {
      const a = dir + (Math.random() - 0.5) * 2.2, v = force * (0.18 + Math.random() * 0.34) + 0.6
      look.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2, a: Math.random() * TAU, w: (Math.random() - 0.5) * 0.5, l: wood ? 4 + Math.random() * 9 : 2 + Math.random() * 3.4, h: wood ? 0.8 + Math.random() * 1.3 : 1.6 + Math.random() * 2.4, c: (wood ? WOOD : STONE)[i % 3], t: 0 })
    }
  }
  const dust = (x, y, n, wide, pale = '#93a596') => { for (let i = 0; i < n && look.puffs.length < 40 && !calm.matches; i++) look.puffs.push({ x: x + (Math.random() - 0.5) * wide, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 1.1, r: 7 + Math.random() * 12, t: 0, life: 34 + Math.random() * 26, c: pale }) }
  const heard = (b, gap = 7) => { if (look.t - (b.told ?? -99) < gap) return false; b.told = look.t; return true }
  const sizeOf = (b) => Math.max(0.6, Math.min(2.1, Math.sqrt(b.w * b.h) / 36))

  const on = {
    hit(b, x, y, force, nx, ny) {
      const wood = matterOf(b) === 'wood', f = force / 15
      if (force < 0.6) return
      strike(wood ? 'wood' : 'stone', 0.14 + f, { size: sizeOf(b) }); if (s.flying) strike('stone', f * 0.7, { size: s.flying.r / 14, gain: 0.7 })
      sfx.buzz(Math.min(30, force * 2.4))
      b.hurt = (b.hurt || 0) + Math.max(0, force - 1.6)
      const a = Math.atan2(ny, nx)
      if (force > 2) { chips(x, y, wood, Math.min(16, Math.round(force * 1.1)), force, a); dust(x, y, Math.min(6, force / 2.4), 10, wood ? '#c8ab86' : '#c2cdca') }
      if (s.flying?.kind === 'flint' && !wood) feel.sparks(x, y, { color: ['#fff3c4', '#ffb648', '#ff7a2e'], n: 16, speed: 3.4, size: 1.8, life: 22, fall: 0.1, dir: a, wide: 2 })
      if (force > 6) knock(Math.min(2.6, force / 6)); if (force > 5) feel.ring(x, y, { color: '#fff4d6', r: 12 + force * 2.2, life: 14, width: 2.4 })
      if (force > 3) feel.say(x, y - 16, '+50', { color: '#f3e6c8', size: Math.max(13, 12 * view.dot), life: 40 })
      if (force > (s.cfg.sloMoThreshold ?? 5) && !calm.matches) look.slow = 8
    },
    knock(a, b, force, nx, ny) {
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2
      for (const o of [a, b]) if (heard(o)) { strike(matterOf(o) === 'wood' ? 'wood' : 'stone', force / 13, { size: sizeOf(o), gain: 0.8 }); o.hurt = (o.hurt || 0) + Math.max(0, force - 2.4) }
      if (force > 3.4) chips(x, y, matterOf(a) === 'wood', Math.min(5, force - 2), force * 0.7, Math.atan2(ny, nx) - Math.PI / 2)
    },
    ground(b, x, force) {
      if (!heard(b)) return
      const wood = matterOf(b) === 'wood', big = sizeOf(b)
      strike(wood ? 'wood' : 'stone', force / 12, { size: big * 1.15 }); strike('felt', force / 10, { size: big })
      b.hurt = (b.hurt || 0) + Math.max(0, force - 2.6)
      dust(x, GROUND_Y, Math.min(5, Math.ceil(force * big * 0.6)), b.w * 0.7); if (force > 3) chips(x, GROUND_Y - 2, wood, 3, force * 0.6, -Math.PI / 2)
      if (force * big > 7) knock(Math.min(1.6, (force * big) / 9))
    },
    land(stone, force) {
      strike('felt', 0.2 + force / 12, { size: stone.r / 12 }); strike('stone', force / 24, { size: stone.r / 12 })
      dust(stone.x, GROUND_Y, Math.min(6, 1 + force / 2), 14)
      if (force > 3) feel.sparks(stone.x, GROUND_Y - 1, { color: ['#4c8a5f', '#2f5f45', '#8a7a58'], n: Math.min(14, force * 1.6), speed: 1 + force * 0.2, size: 1.7, life: 26, fall: 0.12, dir: -Math.PI / 2, wide: 2.4 })
      if (stone.r > 15 && force > 5) knock(1.6)
    },
    jar(j) {
      strike('glass', 0.95); strike('glass', 0.6, { size: 1.5, delay: 0.05 }); strike('glass', 0.35, { size: 0.8, delay: 0.13 }); sfx.buzz([18, 20, 34])
      const done = s.jars.length - whole(s)
      ;[0, 1, 2].forEach((n) => strike('bell', 0.5 - n * 0.09, { at: NOTES[Math.min(5, done - 1 + n)], delay: 0.08 + n * 0.09 }))
      feel.hold(45); knock(1.4); feel.ring(j.x, j.y, { color: '#ffe9a8', r: 58, life: 24, width: 3.4 })
      feel.say(j.x, j.y - j.r - 12, '+500', { color: '#ffe27a', size: Math.max(17, 15 * view.dot), life: 62 })
      if (!calm.matches) for (let i = 0; i < 15; i++) { const a = (i / 15) * TAU + Math.random() * 0.4, v = 1.4 + Math.random() * 3; look.shards.push({ x: j.x + Math.cos(a) * j.r * 0.5, y: j.y + Math.sin(a) * j.r * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, a, w: (Math.random() - 0.5) * 0.6, r: 2 + Math.random() * j.r * 0.4, t: 0 }) }
      look.flash = { x: j.x, y: j.y, t: 0 }
      for (let n = 0; n < FLIES && look.free.length < 72; n++) {
        const i = look.free.length, u = (Math.sin(i * 12.9898) * 43758.5453) % 1, w = (Math.sin(i * 78.233 + 4) * 12543.123) % 1
        look.free.push({ from: [j.x, j.y], to: [mix(150, 810, Math.abs(u)), mix(150, 400, Math.abs(w))], t: calm.matches ? 999 : -n * 5, a: n * 1.7 + i })
      }
      look.joy = 70
    },
    cleared(bonus) {
      const n = left(s)
      look.joy = 160
      ;[523, 659, 784, 1046.5].forEach((at, i) => strike('bell', 0.6, { at, delay: 0.32 + i * 0.12 }))
      look.sign = { t: calm.matches ? 0 : -26, title: s.i + 1 === LEVELS.length ? 'Every jar is open' : 'The light is out', text: bonus ? `${n} ${n === 1 ? 'stone' : 'stones'} left, ${bonus.toLocaleString()} points` : 'With the last stone', more: host.current.onClear(s.i, s.thrown, (look.took * 1000) / 60).text, life: 200, good: true }
    },
    gone(stone) {
      if (stone.y > GROUND_Y - stone.r - 2 && stone.x > -40 && stone.x < W + 40) look.lying.push({ kind: stone.kind, r: stone.r, x: stone.x, y: stone.y, vx: stone.vx, turn: look.turn })
    },
    next() { look.hop = calm.matches ? 99 : 0; strike('wood', 0.16, { size: 0.7, delay: 0.16 }) },
    over(how) {
      if (how === 'out') { ended = last; setMode('over'); strike('bell', 0.4, { at: 392 }); strike('bell', 0.4, { at: 311, delay: 0.16 }); return }
      if (s.i + 1 < LEVELS.length) { base += s.score; load(s.i + 1) } else { ended = last; setMode('won') }
    },
  }
  const tell = (what, ...more) => on[what](...more)

  const letFly = () => {
    const a = aim, far = Math.hypot(a.x, a.y), f = Math.min(1, far / PULL)
    aim = null
    if (!shoot(s, a.x, a.y)) { strike('rubber', 0.12); return }
    Object.assign(look.pouch, { vx: -a.x * 0.42, vy: -a.y * 0.42 })
    look.trail = []; look.turn = 0
    strike('rubber', 0.35 + f * 0.65); strike('wood', 0.2 + f * 0.3, { size: 0.9 }); sfx.noise({ dur: 0.2, gain: 0.04 + f * 0.06, filterFreq: 700, sweep: 1500, filter: 'bandpass' }); sfx.buzz(10 + f * 16)
    show()
  }
  const act = () => { // the one move of its own a stone has in flight
    const b = s.flying
    if (!b || !special(s)) return
    look.knows = { ...look.knows, [b.kind]: true }
    if (b.kind === 'flint') { strike('steel', 0.5, { size: 0.8 }); sfx.noise({ dur: 0.3, gain: 0.08, filterFreq: 1400, sweep: 2600, filter: 'bandpass' }); feel.sparks(b.x, b.y, { color: ['#fff3c4', '#ffb648'], n: 18, speed: 3, size: 1.8, life: 20, fall: 0.03, dir: Math.atan2(-b.vy, -b.vx), wide: 1.2 }) }
    else { sfx.beep({ freq: 210, type: 'sine', dur: 0.24, gain: 0.12, sweep: -130 }); sfx.noise({ dur: 0.26, gain: 0.07, filterFreq: 420, sweep: -200 }); feel.ring(b.x, b.y, { color: '#dfeedd', r: 34, life: 16, width: 2.4 }) }
  }

  /* ── One frame ───────────────────────────────────── */
  const fall = (list, most) => {
    for (const c of list) {
      c.t++
      if (c.still) continue
      c.vy += 0.24; c.x += c.vx; c.y += c.vy; c.a += c.w; c.vx *= 0.985
      if (c.y > GROUND_Y - 0.6) { c.y = GROUND_Y - 0.6; if (c.vy < 1.4) c.still = true; c.vy *= -0.34; c.vx *= 0.6; c.w *= 0.5 }
    }
    return list.filter((c) => c.t < most)
  }
  const move = (n) => {
    look.t += n
    look.sign.t += n; look.hop += n; look.shook -= n
    if (look.dark > 0) look.dark = Math.max(0, look.dark - n / 26)
    look.puffs = look.puffs.filter((p) => { p.x += p.vx * n; p.y -= 0.12 * n; p.r += 0.3 * n; return (p.t += n) < p.life })
    if (look.flash && (look.flash.t += n) > 30) look.flash = null
    for (const f of look.free) f.t += n
    const { pouch, mood } = look
    if (aim) Object.assign(pouch, { x: SLING_X + aim.x, y: SLING_Y + aim.y, vx: 0, vy: 0 })
    else if (calm.matches) Object.assign(pouch, { x: REST[0], y: REST[1] })
    else for (let i = 0; i < Math.round(n); i++) { pouch.vx = (pouch.vx + (REST[0] - pouch.x) * 0.32) * 0.8; pouch.vy = (pouch.vy + (REST[1] - pouch.y) * 0.32) * 0.8; pouch.x += pouch.vx; pouch.y += pouch.vy }
    // its temper
    if (look.joy > 0) look.joy -= n
    look.blink -= n; if (look.blink < -7) look.blink = 130 + Math.random() * 220
    const target = s.flying ? [s.flying.x - SLING_X, s.flying.y - SLING_Y] : aim ? [aim.x, aim.y] : s.jars.filter((j) => j.whole).map((j) => [j.x - SLING_X, j.y - SLING_Y])[0] ?? [1, -0.4]
    const far = Math.hypot(...target) || 1
    mood.look = [near(mood.look[0], target[0] / far, 0.2 * n), near(mood.look[1], target[1] / far, 0.2 * n)]
    mood.angry = near(mood.angry, aim ? Math.min(1, Math.hypot(aim.x, aim.y) / PULL) : 0.25, 0.2 * n)
    mood.glad = near(mood.glad, look.joy > 0 ? 1 : 0, 0.22 * n); mood.sad = near(mood.sad, mode === 'over' ? 1 : 0, 0.1 * n)
    mood.shut = look.blink < 0 && !calm.matches ? 1 - Math.abs(look.blink + 3.5) / 3.5 : 0
    // keys pull for as long as they are held
    if ((keys.left || keys.right || keys.up || keys.down) && s.ready && !s.flying && mode === 'playing') {
      const side = keys.left - keys.right, up = keys.up - keys.down
      keys.held = Math.min(1, (keys.held || 0) + 0.02 * n)
      keyed.a = Math.max(-1.2, Math.min(1.5, keyed.a + up * (0.004 + keys.held * 0.018) * n)); keyed.p = Math.max(LEAST + 1, Math.min(PULL, keyed.p + side * (0.35 + keys.held * 0.9) * n))
      pullKeys()
    }
    if (finger && !aim && s.ready && !s.flying && mode === 'playing' && !s.done) reach()
    const pull = aim ? Math.hypot(aim.x, aim.y) : 0, moved = Math.abs(pull - look.was) / n
    creak.to(aim && moved > 0.15 ? Math.min(0.1, 0.02 + moved * 0.02) : 0, 260 + pull * 5); look.was = pull
  }
  const rollOn = () => { // a spent stone rolls out and stays where it is
    for (const r of look.lying) {
      if (Math.abs(r.vx) < 0.05) { r.vx = 0; continue }
      r.x += r.vx; r.turn += r.vx / r.r; r.vx *= 0.972
      for (const b of s.blocks) if (Math.abs(r.x - b.x) < b.w / 2 + r.r && Math.abs(r.y - b.y) < b.h / 2 + r.r * 0.6 && Math.sign(b.x - r.x) === Math.sign(r.vx)) { if (Math.abs(r.vx) > 0.6) strike('stone', Math.abs(r.vx) / 14); r.x -= r.vx; r.vx *= -0.25 }
    }
  }
  const one = () => {
    for (const b of s.blocks) { b.px = b.x; b.py = b.y; b.pr = b.rot }
    for (const j of s.jars) { j.px = j.x; j.py = j.y }
    const f = s.flying, i = s.i
    if (f) { f.px = f.x; f.py = f.y }
    if (look.slow > 0) look.slow--
    step(s, tell)
    if (s.i !== i || !s.blocks.length) return
    if (s.flying) {
      const b = s.flying
      b.px ??= b.x; b.py ??= b.y
      look.turn = b.kind === 'flint' ? Math.atan2(b.vy, b.vx) : look.turn + b.vx * 0.022
      look.trail.push([b.x, b.y])
    }
    for (const j of s.jars) j.sway = Math.abs(j.vy) > 0.6 ? 1 : (j.sway ?? 0) * 0.94
    look.chips = fall(look.chips, 420); look.shards = fall(look.shards, 300); rollOn()
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), steps = due(now)
    last = now
    if (mode === 'paused' || host.current.shut || !gone) { for (const g of [air, creak, rolls]) g.to(0); return }
    s.cfg = host.current.cfg
    const free = feel.steps(gone)
    let part = due.part
    // Right after a hard hit the wood runs at a third of its speed.
    if (mode === 'playing' && free) for (let i = 0; i < steps; i++) if (look.slow <= 0 || ++look.beat % 3 === 0) one()
    if (mode === 'playing' && s.thrown && !s.done) look.took += gone // from the first stone on
    if (look.slow > 0) part = ((look.beat % 3) + part) / 3
    move(gone)
    const b = s.flying, v = b ? Math.hypot(b.vx, b.vy) : 0, rolling = Math.max(0, ...look.lying.map((r) => Math.abs(r.vx)))
    air.to(v > 4 ? Math.min(0.055, (v - 4) * 0.0035) : 0, 420 + v * 52); rolls.to(rolling > 0.3 ? Math.min(0.09, rolling * 0.02) : 0, 150 + rolling * 40)
    draw(mode === 'playing' && free ? part : 1)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const drawChips = () => {
    for (const c of look.chips) {
      ctx.globalAlpha = Math.min(1, (420 - c.t) / 60)
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.still ? 0 : c.a); ctx.fillStyle = c.c; ctx.fillRect(-c.l / 2, -c.h / 2, c.l, c.h); ctx.fillStyle = 'rgba(255,255,240,0.35)'; ctx.fillRect(-c.l / 2, -c.h / 2, c.l, 0.6); ctx.restore()
    }
    for (const g of look.shards) {
      ctx.globalAlpha = Math.min(1, (300 - g.t) / 60)
      ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a); if (g.still) ctx.scale(1, 0.4)
      ctx.fillStyle = 'rgba(206,246,236,0.55)'; ctx.strokeStyle = Math.sin(g.a * 3 + g.t * 0.2) > 0.4 ? '#ffffff' : 'rgba(214,250,242,0.8)'; ctx.lineWidth = 0.8
      ctx.beginPath(); ctx.moveTo(g.r, 0); ctx.lineTo(-g.r * 0.6, g.r * 0.55); ctx.lineTo(-g.r * 0.4, -g.r * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  const drawPuffs = () => { for (const p of look.puffs) glow(ctx, p.x, p.y, p.r * 1.7, p.c, (1 - p.t / p.life) * 0.34) }
  // The free ones: they swirl up out of the glass and stay between the trees.
  const drawFree = () => {
    ctx.globalCompositeOperation = 'lighter'
    for (const f of look.free) {
      const t = Math.max(0, Math.min(1, f.t / 150)), q = 1 - (1 - t) ** 2.4, clock = calm.matches ? f.a * 40 : look.t
      const swirl = Math.sin(t * Math.PI) * 44, x = mix(f.from[0], f.to[0], q) + Math.cos(t * 13 + f.a) * swirl + Math.sin(clock * 0.011 + f.a) * 16 * q, y = mix(f.from[1], f.to[1], q) + Math.sin(t * 13 + f.a) * swirl * 0.6 + Math.cos(clock * 0.014 + f.a * 2) * 11 * q
      const on = 0.55 + 0.45 * Math.sin(clock * 0.045 + f.a * 3)
      glow(ctx, x, y, 15 + 6 * on, '#ffd45e', 0.35 + 0.4 * on); ctx.fillStyle = '#fff8d0'; ctx.beginPath(); ctx.arc(x, y, 1.7, 0, TAU); ctx.fill()
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  const drawAim = () => {
    const { speed = 1, r } = STONES[s.ready], g = s.cfg.gravity ?? 0.4, size = Math.max(1, view.dot * 0.86)
    let x = SLING_X + aim.x, y = SLING_Y + aim.y, vx = -aim.x * 0.22 * speed, vy = -aim.y * 0.22 * speed
    if (Math.hypot(aim.x, aim.y) < LEAST) return
    for (let i = 0; i < 30; i++) {
      vy += g; x += vx; y += vy
      if (y > GROUND_Y) break
      if (i % 2) continue
      const q = (3.5 - i * 0.07) * size
      ctx.globalAlpha = 1 - i * 0.022; ctx.fillStyle = 'rgba(4,14,18,0.6)'; ctx.beginPath(); ctx.arc(x + 0.6, y + 0.9, q + 1, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff6d2'; ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fill()
    }
    ctx.globalAlpha = 1
    // how hard: ten notches round the stone
    const f = Math.min(1, Math.hypot(aim.x, aim.y) / PULL), away = r + 9
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + ((i + 0.5) / 10) * TAU; ctx.strokeStyle = 'rgba(4,14,18,0.6)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(SLING_X + aim.x, SLING_Y + aim.y, away, a - 0.25, a + 0.25); ctx.stroke(); ctx.strokeStyle = f >= (i + 0.4) / 10 ? (f > 0.85 ? '#ff8a5c' : '#ffd66b') : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(SLING_X + aim.x, SLING_Y + aim.y, away, a - 0.22, a + 0.22); ctx.stroke() }
  }
  const drawSign = () => {
    const { t, title, text, more, life, good } = look.sign
    if (t < 0 || t > life) return
    const fade = Math.min(1, calm.matches ? 1 : t / 14, (life - t) / 22), big = Math.min(38 * view.dot, view.w * 0.088, view.h * 0.075), x = view.left + view.w * (view.w > view.h * 1.2 ? 0.36 : 0.5), y = view.top + Math.max(view.h * 0.3, 98 * view.dot) - (calm.matches ? 0 : (1 - Math.min(1, t / 14)) ** 2 * 14)
    ctx.save(); ctx.globalAlpha = fade; ctx.textAlign = 'center'; ctx.lineJoin = 'round'
    if (good) glow(ctx, x, y - big * 0.2, big * 5, '#ffc04a', 0.4)
    for (const [words, size, dy, colour, weight] of [[title, big, 0, good ? '#ffe27a' : '#fdf6dc', 800], [text, Math.max(big * 0.5, 14 * view.dot), big * 0.86, '#fdf6dc', 600], [more, Math.max(big * 0.5, 14 * view.dot), big * 0.86 + Math.max(big * 0.62, 18 * view.dot), '#fdf6dc', 700]]) {
      if (!words) continue
      ctx.font = `${weight} ${textSize(ctx, size)}px Poppins, sans-serif`; ctx.lineWidth = size * 0.24; ctx.strokeStyle = 'rgba(3,12,18,0.72)'; ctx.strokeText(words, x, y + dy); ctx.fillStyle = colour; ctx.fillText(words, x, y + dy)
    }
    ctx.restore()
  }

  function draw(part) {
    if (!look) return
    useScale(canvas.width / view.w)
    const place = placeOf(s.i), land = () => view.stamp(ctx, 'land', place, (g) => paintPlace(g, view, place)), { pouch } = look
    land()
    feel.before(ctx, view)
    if (look.shook > 0) land() // the picture moves a little: what is behind its edge
    const jars = s.jars.filter((j) => j.whole), at = (o, k) => mix(o[`p${k}`] ?? o[k], o[k], part)
    ctx.globalCompositeOperation = 'lighter'
    for (const j of jars) { jarLight(ctx, at(j, 'x'), at(j, 'y'), j.r); ctx.save(); ctx.translate(at(j, 'x'), GROUND_Y + 4); ctx.scale(1, 0.16); glow(ctx, 0, 0, 70, '#ffb43a', 0.5 * Math.max(0, 1 - (GROUND_Y - j.y) / 260)); ctx.restore() }
    ctx.globalCompositeOperation = 'source-over'

    for (const r of look.lying) { shadeUnder(ctx, r.x, r.r * 1.6, GROUND_Y); drawStone(ctx, r.kind, r.x, r.y, r.turn) }
    s.stones.forEach((kind, i) => { // waiting beside it, they move up when one is taken
      const { r } = STONES[kind], x = SLING_X + 44 + i * 28 + (look.hop < 14 ? 28 * (1 - look.hop / 14) : 0), small = 0.8
      shadeUnder(ctx, x, r * 1.4, GROUND_Y); drawStone(ctx, kind, x, GROUND_Y - r * 0.72, kind === 'flint' ? -0.12 : i, small)
    })
    const pull = aim ? Math.min(1, Math.hypot(aim.x, aim.y) / PULL) : 0, hold = [pouch.x, pouch.y], lean = pull * -0.05 - (aim ? 0 : (pouch.x - REST[0]) * -0.0016)
    slingBehind(ctx, hold, pull)
    if (s.ready) {
      const q = Math.min(1, look.hop / 14), lands = q >= 1, x = mix(SLING_X + 44, pouch.x, q), y = mix(GROUND_Y - 10, pouch.y, q) - Math.sin(q * Math.PI) * 34
      drawStone(ctx, s.ready, lands ? pouch.x : x, lands ? pouch.y : y, aim ? (s.ready === 'flint' ? Math.atan2(-aim.y, -aim.x) : 0) : s.ready === 'flint' ? -0.3 : 0)
    }
    slingBefore(ctx, hold, pull, look.mood, lean, s.ready)

    for (const b of s.blocks) { const half = (Math.abs(Math.cos(b.rot)) * b.w + Math.abs(Math.sin(b.rot)) * b.h) / 2, low = b.y + (Math.abs(Math.sin(b.rot)) * b.w + Math.abs(Math.cos(b.rot)) * b.h) / 2; shadeUnder(ctx, b.x, half, low) }
    s.blocks.forEach((b, i) => drawBlock(ctx, b, i, at(b, 'x'), at(b, 'y'), mix(b.pr ?? b.rot, b.rot, part), jars.some((j) => Math.hypot(j.x - b.x, j.y - b.y) < 90)))
    ctx.globalCompositeOperation = 'lighter'
    for (const j of jars) jarLight(ctx, at(j, 'x'), at(j, 'y'), j.r, 1.25)
    ctx.globalCompositeOperation = 'source-over'
    jars.forEach((j) => drawJar(ctx, { ...j, x: at(j, 'x') }, s.jars.indexOf(j), at(j, 'y'), look.t, calm.matches))
    drawChips(); drawPuffs()

    ctx.fillStyle = '#eaf4e4'
    look.trail.forEach(([x, y], i) => { if (i % 3) return; ctx.globalAlpha = 0.55; ctx.beginPath(); ctx.arc(x, y, (i % 2 ? 1.6 : 2.3) * Math.max(1, view.dot * 0.7), 0, TAU); ctx.fill() })
    ctx.globalAlpha = 1
    if (aim && s.ready) drawAim()
    if (s.flying) { const b = s.flying; drawStone(ctx, b.kind, at(b, 'x'), at(b, 'y'), look.turn) }
    if (look.flash) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, look.flash.x, look.flash.y, 150, '#ffcf5a', (1 - look.flash.t / 30) * (calm.matches ? 0.35 : 0.85)); ctx.globalCompositeOperation = 'source-over' }
    drawFree()
    const tip = SPECIAL[s.ready ?? s.flying?.kind]
    if (tip && !look.knows?.[s.ready ?? s.flying.kind] && look.sign.t > 60) say(ctx, tip, view.left + view.w / 2, GROUND_Y + 27 + view.dot * 4, '#fdf6dc', Math.max(12, 13 * view.dot), 700)
    feel.after(ctx)
    drawSign()
    if (look.dark > 0) { ctx.fillStyle = `rgba(2,8,14,${look.dark ** 1.5})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  // One can begin to pull anywhere. On a small screen the stone moves less than
  // the finger, so that a finger can aim as finely as a mouse.
  const reach = () => {
    const k = Math.min(view.dot, PULL / 95) / view.dot, was = aim ? Math.hypot(aim.x, aim.y) : 0
    let x = (finger.at[0] - finger.from[0]) * k, y = (finger.at[1] - finger.from[1]) * k
    const far = Math.hypot(x, y)
    if (far > PULL) { x *= PULL / far; y *= PULL / far }
    aim = { x, y, by: 'hand' }
    if (Math.floor(Math.min(far, PULL) / 8) !== Math.floor(was / 8)) sfx.beep({ freq: 150 + Math.min(far, PULL) * 2.2, type: 'sine', dur: 0.03, gain: 0.018 })
  }
  const pullKeys = () => { aim = { x: -Math.cos(keyed.a) * keyed.p, y: Math.sin(keyed.a) * keyed.p, by: 'keys' }; look.touched = true }
  const press = (e) => {
    if (e.button || mode !== 'playing' || finger || host.current.shut) return
    look.touched = true
    if (s.flying) { act(); return }
    const at = view.at(e)
    finger = { id: e.pointerId, from: at, at }
    aim = null
    if (s.ready && !s.done) reach()
  }
  const drag = (e) => { if (finger?.id === e.pointerId) { finger.at = view.at(e); if (aim?.by === 'hand') reach() } }
  const lift = (e) => {
    if (finger?.id !== e.pointerId) return
    if (aim?.by === 'hand') { finger.at = view.at(e); reach() }
    finger = null
    if (aim?.by !== 'hand') return
    if (mode === 'playing' && e.type === 'pointerup') letFly(); else aim = null
  }
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Enter: 'go', Space: 'go', Escape: 'drop' }
  const key = (e) => {
    const what = KEYS[e.code], pressed = e.type === 'keydown'
    if (!what || (pressed && (e.ctrlKey || e.metaKey || e.altKey || mode === 'paused' || host.current.shut || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')))) return
    if (what in keys) { keys[what] = pressed ? 1 : 0; if (!pressed && !(keys.left || keys.right || keys.up || keys.down)) keys.held = 0; if (pressed) e.preventDefault(); return }
    if (!pressed) return
    e.preventDefault()
    if (e.repeat) return
    if (mode !== 'playing') { if (what === 'go' && last - ended > 700) host.current.onAgain(); return }
    if (what === 'drop') { aim = null; finger = null; return }
    if (s.flying) { act(); return }
    if (!s.ready || s.done) return
    if (aim?.by !== 'keys') { pullKeys(); return } // the first press shows where it goes, the second lets go
    letFly()
  }
  const still = (e) => e.preventDefault() // or Chrome swallows the tap that follows a flick
  const letGo = () => { finger = null; if (aim?.by === 'hand') aim = null; keys.left = keys.right = keys.up = keys.down = 0 }
  const pause = () => { if (mode === 'playing') { letGo(); setMode('paused') } }
  const away = () => { if (document.hidden) pause() }
  const wired = [[window, 'keydown', key], [window, 'keyup', key], [area, 'pointerdown', press], [area, 'touchstart', still], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  wired.forEach(([to, what, does]) => to.addEventListener(what, does, { passive: !/keydown|touchstart/.test(what) }))

  raf = requestAnimationFrame((now) => { last = now; if (look) frame(now) })
  return {
    begin,
    retry,
    pause,
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); for (const g of [air, creak, rolls]) g.stop(); view.stop(); wired.forEach(([to, what, does]) => to.removeEventListener(what, does)) },
  }
}
