// The desk under the hands of the player: keys, mouse, finger, loop, picture
// and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, onMode, onShow, onAgain }
//   board.begin()     a new run · board.toggle()   pause, go on
//   board.focus(on)   the button for fingers · board.splash()
//   board.onward()    after the win: on without an end
//
// modes: ready (waits for the first press), playing, paused, won, over
import { glow, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawFigure, drawPlane, figureOf, papersOf, shadowFigure, shadowPlane } from './figures.js'
import { INKS, clearDrop, makeInk, paintLife, paintSeal } from './ink.js'
import { BEAM_W, GOAL, GRAZE_R, H, LASTS, MOST, SHOTS, SHOT_SPEED, W, bossAt, flyOn, inkOf, newRun, splash, step } from './rules.js'
import { BAND, LONG, PLACES, makeSheets, paintDesk, paintRollers, paintSilk } from './scroll.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const TAU = Math.PI * 2, STAMPED = 52 // frames after the last figure, the seal comes down
const near = (v, to, by) => v + (to - v) * Math.min(1, by)
const placeOf = (wave) => (wave - 1) % PLACES.length
const NOTES = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5]

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), due = fixedSteps()
  const view = stageCanvas(canvas, W, H, { box: [-8, -14, W + 16, H + 28], redraw: () => draw(1) })
  const flow = sfx.going({ filterFreq: 900, filterQ: 1.4 }), broad = sfx.going({ filterFreq: 260, filterQ: 0.7 }), runs = sfx.going({ filterFreq: 1700, filterQ: 0.5 })
  const down = new Set(), hands = { left: 0, right: 0, up: 0, down: 0, focus: false, to: null, drag: null }
  let s, look, mode = '', last = 0, ended = 0, raf = 0, shown = '', sheets, ink
  let finger = null, padFocus = false, mouseFocus = false

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const show = () => {
    const ui = { score: Math.round(s.score), wave: s.wave, lives: s.lives, bombs: s.bombs, graze: s.graze, far: s.far }
    const text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const knock = (power) => { feel.knock(power); look.shook = 30 }
  const sign = (wave) => ({ t: 0, title: figureOf(wave).name, text: s.far ? `Wave ${wave}` : `Wave ${wave} of ${GOAL}`, life: 110 })

  const begin = () => {
    s = newRun(host.current.cfg)
    tools()
    look = { t: 0, bank: 0, flash: 0, plane: 0, shook: 0, sheet: 0, was: null, at: 300, joint: 0, rush: 0, ghosts: [], blots: [], scraps: [], open: 1, chain: 0, chained: 0, sign: { ...sign(1), life: 0 }, water: null, stroke: 0, felled: null, home: null, caught: false }
    feel.clear(); down.clear(); aim(); finger = null; hands.to = hands.drag = null
    setMode('ready'); show()
  }
  const start = () => { look.sign = sign(1); setMode('playing'); sfx.paper() }

  const rollOn = () => { // the scroll runs on to the next sheet
    look.was = calm.matches ? null : { sheet: look.sheet, at: look.at }
    look.sheet = placeOf(s.wave + 1); look.joint = 0; look.at = 0; look.rush = 1
  }
  const onward = () => { if (mode !== 'won') return; flyOn(s); rollOn(); down.clear(); aim(); hands.to = hands.drag = null; setMode('playing'); sfx.paper(); show() }

  /* ── What the rules tell ─────────────────────────── */
  const washed = (x, y, slow) => { // the ink that was in the air runs out on the paper
    for (let i = 0; i < MOST; i++) if (s.live[i] && look.ghosts.length < 700) look.ghosts.push({ x: s.x[i], y: s.y[i], r: s.r[i], kind: s.kind[i], t: calm.matches ? 0 : -Math.hypot(s.x[i] - x, s.y[i] - y) / slow, n: i % 3 })
  }
  const stain = (x, y, kind, big) => { look.blots.push({ x, y, kind, big, a: Math.random() * TAU, n: Math.floor(Math.random() * 3), t: 0 }); if (look.blots.length > 44) look.blots.shift() }
  const scraps = (x, y, colours, n, force) => {
    if (calm.matches) return
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = force * (0.3 + Math.random()); look.scraps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 9, a, w: (Math.random() - 0.5) * 0.24, c: colours[i % colours.length], t: 0, life: 70 + Math.random() * 60, k: Math.random() * TAU }) }
  }
  const on = {
    shot() { sfx.noise({ dur: 0.028, gain: 0.02, filterFreq: 3600, filter: 'bandpass' }) },
    struck(x, y) {
      look.flash = Math.max(look.flash, 0.5)
      if (look.beat = !look.beat) return
      strike('paper', 0.28, { size: 1.3 })
      feel.sparks(x, y, { color: papersOf(s.wave), n: 2, speed: 1.8, size: 2.2, life: 20, fall: 0.03, dir: Math.PI / 2, wide: 2.4 })
    },
    turns(pattern) { strike('paper', 0.6, { size: 1.8 }); if (pattern === 'beam') { sfx.noise({ dur: 0.5, gain: 0.16, filterFreq: 500, sweep: -260 }); knock(1.4); look.stroke = look.t } },
    aims() { strike('wood', 0.18, { size: 0.7 }) },
    warns() { [0, 1, 2].forEach((i) => strike('wood', 0.4, { size: 1.2 - i * 0.2, delay: i * 0.26 })) },
    rains() { [0, 1].forEach((n) => sfx.beep({ freq: 880 + n * 440, type: 'sine', dur: 0.12, gain: 0.04, sweep: 220, delay: n * 0.1 })) },
    caught(x, y) {
      washed(x, y, 15); look.water = { x, y, t: 0 }; look.caught = true
      sfx.noise({ dur: 0.5, gain: 0.14, filterFreq: 420, sweep: 2600, filter: 'bandpass' }); [0, 1, 2, 3].forEach((n) => sfx.beep({ freq: 900 + n * 260, type: 'sine', dur: 0.09, gain: 0.04, sweep: 340, delay: n * 0.07 })); sfx.buzz(20)
    },
    mended() { feel.say(s.px, s.py - 34, '+1 plane', { color: '#ffe27a', size: Math.max(20, 15 * view.dot), life: 70 }) },
    home() { look.home = { t: 0, y: H * 0.66 }; look.rush = 0; look.sign = { t: -14, title: 'All five down', text: `Planes home: ${s.lives}`, life: 230 } },
    won() { ended = last; setMode('won') },
    grazed(n) {
      look.chain = look.t - look.chained < 45 ? look.chain + n : n
      if (look.t - look.chained > 3) sfx.beep({ freq: NOTES[Math.min(7, Math.floor(look.chain / 6))] * 2, type: 'sine', dur: 0.05, gain: 0.022 })
      look.chained = look.t
    },
    washed() {
      washed(s.px, s.py, 15)
      look.water = { x: s.px, y: s.py, t: 0 }
      sfx.noise({ dur: 0.7, gain: 0.2, filterFreq: 420, sweep: 2600, filter: 'bandpass' }); sfx.beep({ freq: 150, type: 'sine', dur: 0.4, gain: 0.14, sweep: -90 }); [0, 1, 2, 3].forEach((n) => sfx.beep({ freq: 900 + n * 260, type: 'sine', dur: 0.09, gain: 0.03, sweep: 340, delay: 0.1 + n * 0.07 }))
      sfx.buzz([20, 30, 40]); knock(2)
    },
    hit(how) {
      washed(s.px, s.py, 22)
      stain(s.px, s.py, how === 'beam' ? 3 : 0, 2.4)
      look.plane = 1; look.chain = 0
      strike('paper', 1, { size: 0.8 }); sfx.noise({ dur: 0.34, gain: 0.17, filterFreq: 2600, sweep: -1700, filter: 'bandpass' }); sfx.beep({ freq: 170, type: 'sine', dur: 0.3, gain: 0.14, sweep: -100 }); sfx.buzz([40, 40, 60])
      feel.sparks(s.px, s.py, { color: ['#fffdf6', '#e9a13a', '#d9531f'], n: 22, speed: 4, size: 3, life: 36, fall: 0.05 }); feel.ring(s.px, s.py, { color: '#d9531f', r: 70, life: 26, width: 4 })
      knock(2.8); feel.hold(80)
    },
    felled() {
      const { x, y } = s.boss
      look.felled = { x, y, t: 0 }
      scraps(x, y, papersOf(s.wave), 46, 6); stain(x, y, 3, 4.6); stain(x - 34, y + 30, 1, 2.4); stain(x + 38, y - 22, 0, 2)
      feel.ring(x, y, { color: papersOf(s.wave)[0], r: 150, life: 34, width: 7 }); feel.say(x, y + 6, '+3,000', { color: '#ffe27a', size: Math.max(24, 18 * view.dot), life: 56 })
      strike('paper', 1, { size: 2.2 }); sfx.noise({ dur: 0.6, gain: 0.2, filterFreq: 1900, sweep: -1500, filter: 'bandpass' }); sfx.boom()
      ;[392, 523.25, 659.25, 784].forEach((at, i) => strike('bell', 0.55, { at, delay: 0.1 + i * 0.1 }))
      sfx.buzz([30, 30, 60]); knock(3); feel.hold(90)
      if (s.wave !== GOAL || s.far) rollOn()
    },
    arrives(wave) { look.open = calm.matches ? 1 : 0; look.sign = sign(wave); look.felled = null; sfx.paper(); strike('bell', 0.4, { at: 294 }) },
    over() {
      ended = last; setMode('over'); strike('bell', 0.5, { at: 392 }); strike('bell', 0.5, { at: 311, delay: 0.18 }); strike('bell', 0.4, { at: 233, delay: 0.4 })
    },
  }
  const tell = (what, ...more) => on[what]?.(...more)
  const wash = () => { if (mode === 'playing' && !splash(s, tell)) strike('stone', 0.2); show() }

  /* ── One frame ───────────────────────────────────── */
  const advance = (n) => { // the paper runs on
    look.rush = look.rush > 0 && look.joint < H + BAND ? look.rush : near(look.rush, 0, 0.06 * n)
    const by = calm.matches ? 0 : (0.42 + look.rush * 11) * n
    look.at += by; look.joint += by
    if (look.was) { look.was.at += by; if (look.joint > H + BAND + 4) look.was = null }
    for (const b of look.blots) { b.y += by; b.t += n }
    look.blots = look.blots.filter((b) => b.y < H + 60 && b.t < 1500)
    return by
  }
  const move = (n) => {
    look.t += n
    look.sign.t += n; look.shook -= n; look.flash = Math.max(0, look.flash - 0.08 * n); look.plane = Math.max(0, look.plane - n / 26)
    look.open = near(look.open, 1, 0.13 * n)
    const by = advance(n)
    runs.to(by > 2 * n ? 0.05 : 0, 1100 + by * 60)
    for (const g of look.ghosts) g.t += n
    look.ghosts = look.ghosts.filter((g) => g.t < 26)
    look.scraps = look.scraps.filter((p) => { p.t += n; p.vx = p.vx * 0.955 ** n + Math.sin(p.k + p.t * 0.09) * 0.07 * n; p.vy = p.vy * 0.955 ** n + 0.045 * n; p.x += p.vx * n; p.y += p.vy * n + by * 0.5; p.a += p.w * n; return p.t < p.life })
    if (look.water && (look.water.t += n) > 40) look.water = null
    if (look.felled) look.felled.t += n
    if (look.home) {
      const h = look.home, was = h.t
      h.t += n; h.y += by
      if (was < STAMPED && h.t >= STAMPED) { strike('wood', 1, { size: 2.4 }); strike('paper', 0.8, { size: 1.6 }); sfx.buzz(50); knock(2.4); [523.25, 659.25, 784, 1046.5].forEach((at, i) => strike('bell', 0.55, { at, delay: 0.2 + i * 0.13 })) }
      // Scraps of all five figures rain on the paper.
      if (h.t < 170 && Math.floor(was / 3) < Math.floor(h.t / 3)) scraps(Math.random() * W, -8, papersOf(1 + Math.floor(Math.random() * GOAL)), 1, 2.4)
      if (h.y > H + 80) look.home = null
    }
    // The next landscape is painted now, a little at a time.
    if (mode === 'ready') { sheets.bit(0, 5); if (look.t > 30) sheets.bit(placeOf(2), 3) } else sheets.bit(placeOf(s.wave + 1), 0.8)
  }
  const sound = () => {
    const b = s.boss, live = b.alive && mode === 'playing', p = live ? b.pattern : ''
    flow.to(p === 'spiral' ? 0.022 : p === 'wave' ? 0.024 : p === 'aimed' ? 0.018 : 0, p === 'spiral' ? 1050 + 420 * Math.sin(b.spin * 9) : p === 'wave' ? 620 + 300 * Math.sin(b.spin * 4) : 1500)
    broad.to(s.beam.on && live ? 0.13 : 0, 230 + 40 * Math.sin(look.t * 0.2))
  }
  const quiet = () => { for (const g of [flow, broad, runs]) g.to(0) }

  const silks = {}
  const tools = () => { // sheets and drops, as sharp as the screen shows them
    const k = canvas.width / view.w, sharp = Math.min(2, Math.max(1, Math.ceil(k * 2) / 2))
    if (sheets?.k !== sharp) { sheets = makeSheets(sharp); for (const i in silks) delete silks[i] }
    if (ink?.k !== k || ink.size !== inkOf(s).size) ink = makeInk(k, inkOf(s).size)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), steps = due(now)
    last = now
    if (mode === 'paused' || !gone) { quiet(); return }
    s.cfg = host.current.cfg
    hands.focus = padFocus || mouseFocus || down.has('ShiftLeft') || down.has('ShiftRight') || down.has('KeyC')
    const free = feel.steps(gone), x = s.px
    if (mode === 'playing' && free) for (let i = 0; i < steps; i++) step(s, hands, tell)
    look.bank = near(look.bank, Math.max(-1, Math.min(1, (s.px - x) / (4 * gone))), 0.24 * gone)
    const done = mode === 'over' || mode === 'won'
    if (done) { quiet(); if (last - ended > 1500 && !feel.busy) return }
    move(gone)
    if (!done) sound()
    draw(mode === 'playing' && free ? due.part : 1)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const paper = (i, at, from, to) => { // a sheet between two heights, `at` units run through
    if (to <= from) return
    const c = sheets.get(i), k = c.height / LONG
    let y = from, v = (((from - at) % LONG) + LONG) % LONG
    while (y < to) { const n = Math.min(to - y, LONG - v); ctx.drawImage(c, 0, v * k, c.width, n * k, 0, y, W, n + 0.4); y += n; v = 0 }
  }
  const drawPaper = () => {
    if (look.was) { paper(look.was.sheet, look.was.at, look.joint, H); paper(look.sheet, look.at, 0, Math.min(H, look.joint - BAND)) } else { paper(look.sheet, look.at, 0, H) }
    if (look.was && look.joint - BAND < H) silk(ctx, look.sheet, look.joint - BAND)
    for (const b of look.blots) {
      const q = Math.min(1, 0.4 + b.t / 22), size = 50 * b.big * (calm.matches ? 1 : q)
      ctx.globalAlpha = 0.62 * (1 - b.t / 1500); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); ctx.drawImage(ink.blots[b.kind][b.n].img, -size / 2, -size / 2, size, size); ctx.restore()
    }
    ctx.globalAlpha = 1
  }
  const silk = (g, i, y) => {
    if (!silks[i]) { const c = document.createElement('canvas'), k = sheets.k; c.width = W * k; c.height = BAND * k; const q = c.getContext('2d'); q.scale(k, k); paintSilk(i)(q); silks[i] = c }
    g.fillStyle = 'rgba(40, 24, 16, 0.3)'; g.fillRect(0, y + BAND, W, 5); g.drawImage(silks[i], 0, y, W, BAND)
  }

  // Water first: a pale lane where the brush will come down.
  const drawBeam = () => {
    const b = s.boss
    if (s.beam.on && b.alive) {
      const age = look.t - look.stroke, to = calm.matches ? H : Math.min(H, b.y + 10 + age * 170)
      ink.stroke(ctx, s.beam.x, b.y + 12, to, calm.matches ? 0 : look.t * 17)
      return
    }
    if (!s.beam.soon) return
    const q = 1 - (LASTS - b.patternT) / inkOf(s).warn, x = s.beam.x, y = b.y + 30
    ctx.globalAlpha = 0.2 + q * 0.28; ctx.fillStyle = '#5d5a78'; ctx.fillRect(x - BEAM_W / 2, y, BEAM_W, H - y)
    ctx.globalAlpha = 0.6 + q * 0.4; ctx.strokeStyle = '#15141c'; ctx.lineWidth = 2; ctx.setLineDash([11, 9])
    for (const side of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + side * BEAM_W / 2, y); ctx.lineTo(x + side * BEAM_W / 2, H); ctx.stroke() }
    ctx.setLineDash([]); ctx.globalAlpha = 1
  }
  // Where the red tears will go, as long as the figure takes aim.
  const drawAim = () => {
    const b = s.boss, { fan, gap, warn, every } = inkOf(s).aimed
    if (!b.alive || b.aim === null) return
    const q = Math.min(1, 1 - (every - b.last) / warn)
    ctx.save(); ctx.translate(b.x, b.y + 10); ctx.strokeStyle = INKS[0]; ctx.lineCap = 'round'; ctx.setLineDash([2, 13]); ctx.lineDashOffset = calm.matches ? 0 : -look.t * 1.4
    for (let k = -fan; k <= fan; k++) { const a = b.aim + k * gap; ctx.globalAlpha = (0.3 + q * 0.5) * (k ? 0.75 : 1); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 46, Math.sin(a) * 46); ctx.lineTo(Math.cos(a) * 900, Math.sin(a) * 900); ctx.stroke() }
    ctx.restore()
  }
  const drawRain = () => {
    const { x, y, t } = s.rain, beat = calm.matches ? 0 : (t % 60) / 60
    ctx.save(); ctx.translate(x, y); clearDrop(ctx)
    ctx.globalAlpha = 0.8 * (1 - beat); ctx.strokeStyle = '#1f86b4'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, 26 + beat * 14, 0, TAU); ctx.stroke()
    if (!look.caught) { const size = Math.max(17, 13 * view.dot); ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = `700 ${textSize(ctx, size)}px Poppins, sans-serif`; ctx.lineWidth = size * 0.3; ctx.strokeStyle = 'rgba(255, 252, 242, 0.95)'; ctx.strokeText('Catch it', 0, 30 + size); ctx.fillStyle = '#17506b'; ctx.fillText('Catch it', 0, 30 + size) }
    ctx.restore()
  }
  const drawSeal = () => {
    const { t, y } = look.home
    if (t < STAMPED - 10 || (calm.matches && t < STAMPED)) return
    const q = Math.min(1, (t - STAMPED + 10) / 10), size = 116 * (calm.matches ? 1 : 1 + (1 - q) ** 2 * 1.6)
    if (look.seal?.k !== ink.k) { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(120 * ink.k); const g = c.getContext('2d'); g.scale(ink.k, ink.k); paintSeal(g); look.seal = { k: ink.k, c } }
    ctx.save(); ctx.globalAlpha = 0.25 + 0.7 * q; ctx.translate(W / 2, y); ctx.rotate(-0.07); ctx.drawImage(look.seal.c, -size / 2, -size / 2, size, size); ctx.restore()
  }
  const drawBoss = () => {
    const b = s.boss
    if (!b.alive) {
      // The next sheet of paper comes flying, and folds itself on arrival.
      if (!s.next || calm.matches) return
      const q = 1 - s.next / 48, [x, y] = bossAt(s.t + s.next), size = 74
      ctx.save(); ctx.translate(x + (1 - q) * 60, y - (1 - q) ** 1.5 * 260); ctx.rotate((1 - q) * 5); ctx.fillStyle = papersOf(s.wave + 1)[0]; ctx.fillRect(-size / 2, -size / 2, size, size * (0.75 + 0.25 * Math.cos(q * 14))); ctx.restore()
      return
    }
    const how = { still: calm.matches, open: Math.max(0.05, look.open) }, spin = (1 - look.open) * 1.4
    ctx.save(); ctx.translate(b.x + 13, b.y + 22); ctx.rotate(spin); shadowFigure(ctx, s.wave, s.t, how); ctx.restore()
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(spin); drawFigure(ctx, s.wave, s.t, { ...how, flash: look.flash * 0.36, torn: 1 - Math.max(0, b.hp) / b.hpMax }); ctx.restore()
  }
  const drawLife = () => {
    const f = s.boss.alive ? Math.max(0, s.boss.hp / s.boss.hpMax) : 0, y = 12
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#2a1c1c'; ctx.beginPath(); ctx.roundRect(20, y + 3, 440, 8, 4); ctx.fill(); ctx.globalAlpha = 1
    if (f <= 0) return
    const name = `life${s.wave % 10}`
    if (look.lifeOf !== name + ink.k) { look.lifeOf = name + ink.k; const c = document.createElement('canvas'); c.width = 440 * ink.k; c.height = 14 * ink.k; const g = c.getContext('2d'); g.scale(ink.k, ink.k); paintLife(papersOf(s.wave)[0])(g); look.life = c }
    ctx.drawImage(look.life, 0, 0, look.life.width * f, look.life.height, 20, y, 440 * f, 14)
  }
  const drawSign = () => {
    const { t, title, text, life } = look.sign
    if (t > life) return
    const fade = Math.min(1, calm.matches ? 1 : t / 12, (life - t) / 26), big = Math.min(46, view.w * 0.1), y = H * 0.44 - (calm.matches ? 0 : (1 - Math.min(1, t / 14)) ** 2 * 12)
    ctx.save(); ctx.globalAlpha = Math.max(0, fade); ctx.textAlign = 'center'; ctx.lineJoin = 'round'
    for (const [words, size, dy, weight] of [[title, big, 0, 800], [text, Math.max(big * 0.46, 14 * view.dot), big * 0.86, 700]]) { ctx.font = `${weight} ${textSize(ctx, size)}px Poppins, sans-serif`; ctx.lineWidth = size * 0.26; ctx.strokeStyle = 'rgba(255, 252, 242, 0.9)'; ctx.strokeText(words, W / 2, y + dy); ctx.fillStyle = '#251a22'; ctx.fillText(words, W / 2, y + dy) }
    ctx.restore()
  }
  const drawWater = () => {
    const { x, y, t } = look.water, q = t / 40, r = 760 * (1 - (1 - q) ** 2)
    if (calm.matches) return
    for (const [wide, a, c] of [[58, 0.2, '#bfe6ee'], [26, 0.4, '#e6f8fb'], [4, 0.95, '#ffffff'], [2, 0.7, '#3f8fa6']]) { ctx.globalAlpha = a * (1 - q); ctx.strokeStyle = c; ctx.lineWidth = wide; ctx.beginPath(); ctx.arc(x, y, r + (wide < 3 ? 5 : 0), 0, TAU); ctx.stroke() }
    ctx.globalAlpha = 1
  }
  const drawTrophies = () => { // those one has brought down stand on the desk
    const down = s.wave - (s.boss.alive ? 1 : 0), n = Math.min(5, down), room = view.right - W - 52
    if (!n || room < 90) return
    view.stamp(ctx, 'trophies', down, (g) => { for (let i = 0; i < n; i++) { const wave = down - n + 1 + i, x = W + 52 + Math.min(room, 300) / 2 + (i % 2 ? 46 : -46), y = 92 + i * 66; g.save(); g.translate(x + 6, y + 9); g.scale(0.5, 0.5); shadowFigure(g, wave, 0, { still: true }); g.restore(); g.save(); g.translate(x, y); g.scale(0.5, 0.5); drawFigure(g, wave, 0, { still: true }); g.restore() } })
  }

  function draw(part) {
    if (!look) return
    tools()
    const desk = () => { view.stamp(ctx, 'desk', 1, (g) => paintDesk(g, view)); drawTrophies() }
    desk()
    feel.before(ctx, view)
    if (look.shook > 0) desk() // the picture moves a little: what is behind its edge
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip()
    drawPaper()
    if (look.home) drawSeal()
    drawSign()
    drawBeam()
    drawAim()
    const b = s.boss, back = 1 - part, far = Math.hypot(s.px - b.x, s.py - b.y) > 130
    // Ink comes out from under the figure, unless the plane is close to it.
    const drops = (under) => { for (let i = 0; i < MOST; i++) if (s.live[i] && under === (far && b.alive && Math.abs(s.x[i] - b.x) < 30 && Math.abs(s.y[i] - b.y) < 34)) ink.drop(ctx, s.kind[i], s.x[i] - s.vx[i] * back, s.y[i] - s.vy[i] * back, s.vx[i], s.vy[i]) }
    drops(true)
    drawBoss()
    for (let i = 0; i < SHOTS; i++) if (s.shot[i]) ink.dart(ctx, s.sx[i], s.sy[i] + SHOT_SPEED * back)

    if (s.rain) drawRain()
    const px = s.px, py = s.py
    if (mode !== 'over') {
      const big = Math.min(1.25, Math.max(1, view.dot * 0.85)) // a little larger on a phone; what hits stays as it is
      ctx.save(); ctx.translate(px + 7, py + 13); ctx.scale(big, big); shadowPlane(ctx, look.bank); ctx.restore()
      if (s.invuln > 0 && mode === 'playing') { ctx.strokeStyle = 'rgba(217, 83, 31, 0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 27, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.invuln / inkOf(s).safe)); ctx.stroke() } // nothing hits as long as it lasts
      ctx.save(); ctx.translate(px, py); ctx.scale(big, big); if (look.plane && !calm.matches) ctx.rotate(Math.sin(look.plane * 9) * look.plane * 0.7)
      if (s.invuln > 0 && mode === 'playing') ctx.globalAlpha = calm.matches || Math.floor(look.t / 4) % 2 ? 0.62 : 1
      drawPlane(ctx, look.bank, look.plane); ctx.restore()
    }
    for (const g of look.ghosts) { // ink that no longer counts: it spreads and fades
      if (g.t < 0) { ctx.globalAlpha = 0.5; ink.drop(ctx, g.kind, g.x, g.y, 0, 1); continue }
      const q = g.t / 26, size = g.r * (3 + q * 7); ctx.globalAlpha = (1 - q) * 0.7; ctx.drawImage(ink.blots[g.kind][g.n].img, g.x - size / 2, g.y - size / 2, size, size)
    }
    ctx.globalAlpha = 1
    drops(false)

    if (mode !== 'over') {
      if (hands.focus) { ctx.strokeStyle = 'rgba(40, 26, 34, 0.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.arc(px, py, GRAZE_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]) }
      const r = s.cfg.hitboxR // all that can be hit
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, r + 1.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#e3142f'; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill()
      const fresh = 1 - (look.t - look.chained) / 12
      if (fresh > 0) { ctx.globalAlpha = fresh; ctx.strokeStyle = '#e08a12'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(px, py, GRAZE_R + 1, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1 }
    }
    if (look.felled && look.felled.t < 22 && !calm.matches) glow(ctx, look.felled.x, look.felled.y, 170, '#fff6da', 1 - look.felled.t / 22)
    if (look.water) drawWater()
    for (const p of look.scraps) { ctx.globalAlpha = Math.min(1, (p.life - p.t) / 24); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.scale(1, Math.cos(p.k + p.t * 0.15)); ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(p.r, 0); ctx.lineTo(-p.r * 0.7, p.r * 0.8); ctx.lineTo(-p.r * 0.5, -p.r * 0.8); ctx.fill(); ctx.restore() }
    ctx.globalAlpha = 1
    drawLife()
    ctx.restore()
    view.stamp(ctx, 'rollers', 1, (g) => paintRollers(g, view))
    feel.after(ctx)
  }

  /* ── Hands ───────────────────────────────────────── */
  const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', KeyX: 'splash', Space: 'go', Enter: 'go', KeyZ: 'go', ShiftLeft: 'focus', ShiftRight: 'focus', KeyC: 'focus' }
  function aim() { for (const way of ['left', 'right', 'up', 'down']) hands[way] = Object.keys(KEYS).some((code) => KEYS[code] === way && down.has(code)) ? 1 : 0; if (hands.left || hands.right || hands.up || hands.down) hands.to = null }
  const key = (e) => {
    const what = KEYS[e.code], pressed = e.type === 'keydown'
    if (!what) return
    if (!pressed) { down.delete(e.code); aim(); return }
    if ((e.ctrlKey && !e.code.startsWith('Arrow')) || e.metaKey || e.altKey || mode === 'paused' || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')) return
    e.preventDefault()
    down.add(e.code); aim()
    if (e.repeat) return
    if (mode === 'over') { if (what === 'go' && last - ended > 700) host.current.onAgain(); return }
    if (mode === 'won') { if (e.code === 'Enter' && last - ended > 700) onward(); return }
    if (mode === 'ready' && what !== 'focus') { start(); return }
    if (what === 'splash') wash()
  }
  const press = (e) => {
    if (mode !== 'playing' && mode !== 'ready') return
    const first = mode === 'ready'
    if (e.pointerType === 'touch') { if (!finger) finger = { id: e.pointerId, at: view.at(e) } } else {
      hands.to = view.at(e)
      if (e.button === 2) mouseFocus = true; else if (!first && !e.button) wash()
    }
    if (first) start()
  }
  // A finger never lies on the plane: the plane moves as the finger moves.
  const drag = (e) => {
    if (e.pointerType !== 'touch') { if (mode === 'playing' && !down.size) hands.to = view.at(e); return }
    if (finger?.id !== e.pointerId) return
    const at = view.at(e), k = padFocus ? 0.55 : 1.2, was = hands.drag ?? [0, 0]
    if (mode === 'playing') hands.drag = [was[0] + (at[0] - finger.at[0]) * k, was[1] + (at[1] - finger.at[1]) * k]
    finger.at = at
  }
  const lift = (e) => { if (e.pointerType !== 'touch') { if (e.button === 2) mouseFocus = false } else if (finger?.id === e.pointerId) finger = null }
  const still = (e) => e.preventDefault() // or Chrome swallows the tap that follows a flick
  const letGo = () => { down.clear(); aim(); mouseFocus = padFocus = false; finger = null; hands.drag = null }
  const pause = () => { if (mode === 'playing') { letGo(); setMode('paused') } }
  const away = () => { if (document.hidden) pause() }
  const wired = [[window, 'keydown', key], [window, 'keyup', key], [area, 'pointerdown', press], [area, 'contextmenu', still], [area, 'touchstart', still], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  wired.forEach(([to, what, does]) => to.addEventListener(what, does, { passive: !/keydown|touchstart|contextmenu/.test(what) }))

  raf = requestAnimationFrame((now) => { last = now; if (look) frame(now) })
  return {
    begin,
    onward,
    pause,
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing') },
    focus: (on) => { padFocus = on; if (on && mode === 'ready') start() },
    splash: () => { if (mode === 'ready') start(); else wash() },
    close() { cancelAnimationFrame(raf); for (const g of [flow, broad, runs]) g.stop(); view.stop(); wired.forEach(([to, what, does]) => to.removeEventListener(what, does)) },
  }
}
