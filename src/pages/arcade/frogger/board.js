// The board of Frogger: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, host)
//   host.current = { cfg, onMode, onScore, onEnd }
//   board.begin()  a new round · board.goOn()  after the win · board.toggle()  pause, go on · board.press(dir, down)  the arrows on a phone
//
// modes: ready (the traffic runs, the time stands still), playing, paused, won (five are home for the first time), over
import { glow, say, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawCap, drawFrog, makeFrog } from './frog.js'
import { CELL, H, HOMES, HOP, W, depth, drift, hop, isRiver, isRoad, newRun, step } from './rules.js'
import makeScene, { PLACES, lotus, placeOf } from './scene.js'
import { makeTraffic } from './traffic.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const FLOWERS = 50, AGAIN = 18 // flowers on the string: the time; frames until a held key hops again
const part = (v) => Math.max(0, Math.min(1, v))
const ease = (t) => t * t * (3 - 2 * t)
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319]

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel()
  const view = stageCanvas(canvas, W, H, { redraw: () => draw() })
  const scene = makeScene(view), { X, Y, fit } = scene
  const frog = makeFrog(), friends = Array.from({ length: 9 }, makeFrog), sitting = makeFrog()
  const traffic = new Map() // of each place
  let s, mode = 'ready', now = 0, last = 0, raf = 0, wait = 0, told = ''
  let from = null, lost = null, party = null, veil = null, sign = null, joy = 0, scare = 0
  let light = null, sized = '' // of the head lamps; the stage as it was last drawn
  let cheer = 0, wonAt = 0 // frames since the fifth came home; when the card came
  let held = null, queue = [], landed = true, petals = [], fallen = 0, honked = 0
  const homes = HOMES.map(() => ({ open: 0, on: false }))
  const u = () => Math.min(1.18, Math.sqrt(fit.sx * fit.sy) * 1.02)

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const show = () => { const t = `${s.score} ${s.level} ${s.lives}`; if (t !== told) { told = t; host.current.onScore(s.score, s.level, Math.max(0, s.lives)) } }
  const begin = () => {
    s = newRun(host.current.cfg)
    feel.clear()
    from = lost = party = veil = sign = held = null; queue = []
    joy = scare = fallen = cheer = 0; petals = []; landed = true
    homes.forEach((h) => { h.open = 0; h.on = false })
    frog.view = 'up'; frog.still = 999
    setMode('ready')
    show()
  }

  /* ── Sounds ──────────────────────────────────────── */
  const croak = (f = 210, gain = 0.07, delay = 0) => { sfx.beep({ freq: f, type: 'triangle', dur: 0.07, gain, sweep: f * 0.5, delay }); sfx.beep({ freq: f * 1.12, type: 'sawtooth', dur: 0.1, gain: gain * 0.35, sweep: f * 0.6, delay: delay + 0.075 }) }
  const splash = (gain) => { sfx.noise({ dur: 0.34, gain, filterFreq: 2600, sweep: -2100 }); sfx.beep({ freq: 380, type: 'sine', dur: 0.16, gain: gain * 0.8, sweep: -250 }); [0.2, 0.3, 0.42].forEach((delay, i) => sfx.beep({ freq: 520 + i * 160, type: 'sine', dur: 0.05, gain: gain * 0.35, sweep: 320, delay })) }
  const horn = (row) => {
    if (row === 8) { sfx.beep({ freq: 330, type: 'sawtooth', dur: 0.4, gain: 0.07, sweep: 380 }); sfx.beep({ freq: 495, type: 'sawtooth', dur: 0.36, gain: 0.05, sweep: 420, delay: 0.03 }) }
    else for (const [d, f] of row === 11 ? [[0, 294], [0.12, 370], [0.24, 440]] : row === 9 ? [[0, 620], [0.11, 520]] : [[0, 440], [0.1, 440]]) sfx.beep({ freq: f, type: 'square', dur: 0.09, gain: 0.035, delay: d })
  }

  /* ── What happened ───────────────────────────────── */
  const stage = () => `${canvas.width}x${canvas.height}`
  const at = (x, y) => [X(x), Y(y - CELL / 2 + 32)] // the ground under a spot of the rules
  const on = {
    hop(dir) { landed = false; joy = 0; frog.hop(dir); sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 1300, sweep: 500 }) },
    new(row) { sfx.beep({ freq: NOTES[Math.max(0, Math.min(12, 13 - row))], type: 'triangle', dur: 0.13, gain: 0.05 }) },
    lost(why, item) {
      const [x, y] = at(s.x, s.y), low = s.lives <= 1
      lost = { why, x: s.x, y: s.y, t: 0, wet: false, dir: item && s.lanes.find((l) => l.items.includes(item))?.dir }
      from = held = null; queue = []
      if (why === 'hit') { sfx.noise({ dur: 0.12, gain: 0.2, filterFreq: 900, sweep: -600 }); sfx.beep({ freq: 170, type: 'sine', dur: 0.22, gain: 0.16, sweep: -110 }); horn(Math.floor(s.y / CELL)); feel.sparks(x, y - 12, { color: ['#ffd23f', '#ffffff', '#a4e437'], n: 16, speed: 4.6, size: 4, fall: 0.12 }); feel.knock(2.2); feel.hold(70) }
      if (why === 'wall') { sfx.beep({ freq: 240, type: 'square', dur: 0.06, gain: 0.07, sweep: -90 }); sfx.noise({ dur: 0.06, gain: 0.14, filterFreq: 1900 }); feel.sparks(x, y - 26, { color: ['#ffd23f', '#ffffff'], n: 9, speed: 3.4, size: 3.6 }); feel.knock(1) }
      if (why === 'time') { croak(150, 0.06); [0.2, 0.55].forEach((delay) => sfx.beep({ freq: 130, type: 'sawtooth', dur: 0.3, gain: 0.025, sweep: 40, delay })) }
      if (low) sfx.beep({ freq: 196, type: 'triangle', dur: 0.5, gain: 0.06, sweep: -60, delay: 0.5 })
      sfx.buzz(low ? 80 : 40)
      scare = 50
    },
    next() { lost = null; arrive(waiting(s.lives - 1), true); fallen = 0 },
    home(i, points) {
      const [x, y] = at(HOMES[i] * CELL + CELL / 2, CELL * 1.5)
      homes[i].on = true; homes[i].since = now; joy = 60
      feel.ring(x, y - 14, { color: '#ffd2e4', r: 60 }); feel.sparks(x, y - 16, { color: ['#ff8dbb', '#ffffff', '#ffd23f'], n: 18, speed: 4, size: 4, fall: 0.05, life: 46 })
      feel.say(x, y + 34 * fit.sy, `+${points}`, { color: '#ffe27a', size: 26, life: 80 })
      sfx.coin(); sfx.beep({ freq: 784, type: 'sine', dur: 0.6, gain: 0.06, delay: 0.1 }); croak(260, 0.06, 0.24); sfx.buzz(16)
      fallen = 0; queue = []
      arrive([W / 2, H + 46 / fit.sy], false)
    },
    level() {
      // The picture of the hour that is over stays for a moment and fades.
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height
      c.getContext('2d').drawImage(canvas, 0, 0)
      veil = { c, t: 0 }
      scene.forget(placeOf(s.level - 1)); traffic.delete(placeOf(s.level - 1))
      party = { t: 0 }
      if (s.level === 2) cheer = 1
      sign = { text: PLACES[placeOf(s.level)].name, t: 0 }
      homes.forEach((h) => { h.on = false })
      if (!calm.matches) petals = Array.from({ length: 46 }, (_, i) => ({ x: Math.random(), y: -Math.random() * 0.7, a: Math.random() * 6, v: 0.004 + Math.random() * 0.004, c: i % 3 }))
      feel.say(W / 2, Y(CELL * 5.4), '+1,000', { color: '#ffe27a', size: 40, life: 110 })
      sfx.win(); sfx.level(); [0, 0.13, 0.26, 0.39, 0.52].forEach((d, i) => croak(200 + i * 30, 0.05, 0.3 + d))
    },
    end() { setMode('over'); host.current.onEnd({ saved: s.saved, level: s.level, homes: s.homes.filter(Boolean).length, why: s.why }) },
  }
  const tell = (what, ...more) => on[what](...more)
  const waiting = (i) => [70 + i * 34 / fit.sx * u(), 15 * CELL + 22]
  const arrive = ([x, y], croaks) => { from = calm.matches ? null : { x, y, t: 0, of: 20, high: 46 }; landed = false; frog.view = 'up'; frog.still = 0; if (croaks) croak(220, 0.05, 0.1) }

  /* ── Hands ───────────────────────────────────────── */
  const jump = (dir) => {
    const x = s.x, y = s.y
    if (!hop(s, dir, tell)) return false
    from = calm.matches ? null : { x, y, t: 0, of: HOP, high: 15 }
    const row = Math.floor(s.y / CELL), lane = s.lanes.find((l) => l.row === row)
    if (lane && isRoad(row) && now - honked > 40 && lane.items.some((it) => { const gap = lane.dir > 0 ? s.x - it.x - it.w : it.x - s.x; return gap > 0 && gap < 74 })) { honked = now; horn(row) }
    return true
  }
  const press = (dir, down, by = 'pad') => {
    if (!down) { if (held?.by === by && (!dir || held.dir === dir)) held = null; return }
    if (mode === 'ready') { setMode('playing'); croak() }
    if (mode !== 'playing' || cheer) return
    held = { dir, by, t: 0 }
    if (queue.length || !jump(dir)) queue = [...queue, { dir, t: 9 * (queue.length + 1) }].slice(-2)
  }
  const hands = (n) => { // a press in the air counts when it lands, a held one hops on and on
    if (held) held.t += n
    queue = queue.filter((q) => (q.t -= n) > 0)
    if (s.air > 0 || s.down > 0) return
    if (queue.length) jump(queue.shift().dir)
    else if (held?.t > AGAIN && frog.still > HOP + 2) jump(held.aim?.() ?? held.dir)
  }

  /* ── One frame ───────────────────────────────────── */
  const rowOf = () => Math.floor(s.y / CELL)
  const play = (n) => {
    if (cheer) { // the first five are home: a moment to see it, then the card
      drift(s, n)
      if ((cheer += n) > 120) { cheer = 0; wonAt = now; setMode('won'); host.current.onEnd({ won: true, lives: s.lives, level: s.level }) }
      return
    }
    if (mode === 'playing') hands(n)
    const many = Math.ceil(n - 0.01)
    for (let i = 0; i < many && !s.over; i++) step(s, n / many, tell)
    if (mode === 'ready') s.timer = s.cfg.timer
    show()
  }
  const frame = (time) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(2, (time - last) / (1000 / 60))
    last = time
    if (mode === 'paused' || !(gone > 0)) return
    const n = feel.steps(gone)
    now += gone
    if (n) {
      if (mode === 'over' || mode === 'won') drift(s, n); else play(n)
      frog.move(n)
      friends.forEach((f) => f.move(n))
      if (from && (from.t += n) >= from.of) from = null
      if (!from && !landed && !s.down) touchDown()
      if (lost) lostOn(n)
    }
    joy -= gone; scare -= gone
    homes.forEach((h, i) => { h.on = party ? true : s.homes[i]; h.open += ((h.on ? 1 : 0) - h.open) * (1 - 0.84 ** gone) })
    if (party && (party.t += gone) > 110) party = null
    if (veil && (veil.t += gone) > 44) veil = null
    if (sign && (sign.t += gone) > 150) sign = null
    for (const p of petals) { p.y += p.v * gone; p.x += Math.sin(now / 24 + p.a) * 0.0012 * gone; p.a += 0.03 * gone }
    if (petals.length) petals = petals.filter((p) => p.y < 1.05)
    if ((wait -= gone) < 0) { wait = 3; prepare() }
    draw()
  }
  const touchDown = () => {
    landed = true
    const row = rowOf(), [x, y] = at(s.x, s.y)
    frog.land(from ? 1 : 0.9)
    if (isRiver(row) && s.rides) { if (row === 3 || row === 5) sfx.beep({ freq: 210, type: 'sine', dur: 0.09, gain: 0.08, sweep: 130 }); else sfx.place(); feel.ring(x, y + 4, { color: '#e6fff6', r: 26, width: 2 }) }
    else if (isRoad(row)) { sfx.noise({ dur: 0.05, gain: 0.05, filterFreq: 600, sweep: -200 }); feel.sparks(x, y, { color: ['#d99a78', '#e8b795'], n: 5, speed: 1.6, size: 3.4, dir: -Math.PI / 2, wide: 2.6, fall: 0.03, life: 20 }) }
    else sfx.noise({ dur: 0.04, gain: 0.04, filterFreq: 900, sweep: -300 })
  }
  const wetAt = (l) => (l.why === 'wall' ? 26 : 5)
  const lostOn = (n) => {
    lost.t += n
    if ((lost.why === 'water' || lost.why === 'wall') && !lost.wet && lost.t >= wetAt(lost)) {
      lost.wet = true
      const [x, y] = pool()
      splash(0.18); feel.ring(x, y, { color: '#e6fff6', r: 54, life: 34 }); feel.ring(x, y, { color: '#ffffff', r: 30 })
      feel.sparks(x, y - 4, { color: ['#d6fff0', '#ffffff', '#8fe3d6'], n: 20, speed: 5, size: 4.4, dir: -Math.PI / 2, wide: 1.7, fall: 0.24, life: 40 }); feel.knock(1.2)
    }
    if (lost.wet && !lost.spat && lost.t > wetAt(lost) + 32) { lost.spat = true; const [x, y] = pool(); sfx.noise({ dur: 0.2, gain: 0.06, filterFreq: 3200, sweep: -1200, filter: 'bandpass' }); feel.sparks(x + 4, y - 16, { color: ['#d6fff0', '#ffffff'], n: 12, speed: 3.6, size: 3.2, dir: -0.9, wide: 0.4, fall: 0.2, life: 36 }) }
    if (lost.why === 'hit' && !lost.up && lost.t > 32) { lost.up = true; frog.land(-1.6); sfx.beep({ freq: 190, type: 'triangle', dur: 0.16, gain: 0.08, sweep: 420 }) }
  }
  const pool = () => [X(Math.max(16, Math.min(W - 16, lost.x))), Y(lost.why === 'wall' ? CELL * 2 + 18 : lost.y + 8)]
  const prepare = () => {
    const i = placeOf(s.level), next = placeOf(s.level + 1)
    if (more(i) && s.homes.some(Boolean) && scene.prepare(ctx, next)) more(next)
  }
  const trafficOf = (i) => {
    const k = canvas.width / view.w
    let t = traffic.get(i)
    if (t?.stage !== stage()) { t = { stage: stage(), own: makeTraffic(k, fit.sx, fit.sy, PLACES[i].tint), left: null }; t.left = t.own.all(); traffic.set(i, t) }
    return t
  }
  const more = (i) => { const t = trafficOf(i); return t.done ||= t.left.next().done }

  /* ── The picture ─────────────────────────────────── */
  const things = (own, place, night) => {
    for (const row of [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]) {
      const lane = s.lanes.find((l) => l.row === row), round = lane.items.length * lane.gap
      for (const it of lane.items) for (const off of [-round, 0, round]) {
        const x0 = X(it.x + off), x1 = X(it.x + off + it.w)
        if (lane.kind === 'carp') for (let i = 0; i < 3; i++) {
          const x = X(it.x + off + i * CELL + CELL / 2), y = Y(row * CELL + 21), sunk = part((-0.3 - depth(it, i)) / 0.4)
          if (x < view.left - 50 || x > view.right + 50) continue
          own.carp(ctx, lane, x, y, sunk, now, i + it.n)
          if (sunk > 0 && sunk < 1) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.globalAlpha = 0.85 * Math.sin(sunk * Math.PI); ctx.beginPath(); ctx.ellipse(x, y + 4, 24 + sunk * 8, 11 + sunk * 4, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1 }
        } else if (x1 > view.left - 40 && x0 < view.right + 40) {
          const x = (x0 + x1) / 2
          if (row < 7) own.river(ctx, lane, it, x, Y(row * CELL + 21) + (calm.matches ? 0 : Math.sin(now / 22 + it.n + row) * 0.8))
          else {
            const y = Y(row * CELL + 34)
            if (night && row > 8) beam(x + lane.dir * (x1 - x0) / 2, y - 12, lane.dir, night)
            own.road(ctx, lane, it, x, y, now)
          }
        }
      }
    }
  }
  const beam = (x, y, dir, night) => {
    if (!light) {
      light = document.createElement('canvas'); light.width = 140; light.height = 48
      const g = light.getContext('2d'), c = g.createLinearGradient(0, 0, 140, 0); c.addColorStop(0, 'rgba(255,233,168,0.6)'); c.addColorStop(1, 'rgba(255,233,168,0)')
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 7); g.lineTo(140, 0); g.lineTo(140, 48); g.lineTo(0, 20); g.fill()
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = night; ctx.drawImage(light, 0, -5, 74, 25); ctx.restore()
    glow(ctx, x, y, 15, '#ffe9a8', night * 0.8)
  }
  // Small pictures, painted once for each way they look: the flowers, the
  // string of the time, the frogs that sit and wait.
  const kept = new Map()
  let strung = 0 // flowers in the picture of the string
  const keep = (key, w, h, foot, x, y, paint) => {
    let c = kept.get(key)
    if (!c) {
      const k = canvas.width / view.w
      c = document.createElement('canvas'); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); kept.set(key, c)
      const g = c.getContext('2d'); g.scale(k, k); g.translate(w / 2, h - foot); paint(g)
    }
    ctx.drawImage(c, x - w / 2, y - h + foot, w, h)
  }
  const friend = (f, x, y, size, mood, look = [0, 0.6], air = 0) => {
    if (air) { drawFrog(ctx, f, x, y, { size, view: 'down', mood, look, air }); return }
    const shut = f.t > f.blink, still = { ...sitting, t: shut ? 1 : 0, blink: shut ? 0 : 1 }
    keep(`frog ${mood} ${shut} ${look} ${size.toFixed(2)}`, 54 * size, 68 * size, 13 * size, x, y, (g) => drawFrog(g, still, 0, 0, { size, view: 'down', mood, look }))
  }
  const flower = (x, y, size, open, part) => {
    if (open > 0.02 && open < 0.98) { if (part !== 'front') lotus(ctx, x, y, size, open, false); if (part !== 'back') lotus(ctx, x, y, size, open, true); return }
    keep(`flower ${part} ${open > 0.5} ${size.toFixed(2)}`, 56 * size, 40 * size, 10 * size, x, y, (g) => { if (part !== 'front') lotus(g, 0, 0, size, Math.round(open), false); if (part !== 'back') lotus(g, 0, 0, size, Math.round(open), true) })
  }
  const nest = () => {
    HOMES.forEach((c, i) => {
      const [x, y0] = at(c * CELL + CELL / 2, CELL * 1.5), y = y0 + 2, h = homes[i], size = Math.min(1.3, u() * 1.16), leap = party && !calm.matches ? Math.abs(Math.sin(party.t * 0.13 + i * 0.7)) * 13 : 0
      if (!h.on && !s.down && mode !== 'over') glow(ctx, x, y - 14, 34 * size, '#ffb8d5', calm.matches ? 0.4 : 0.34 + Math.sin(now / 17 + i) * 0.14)
      if (!h.on) { // a bud nods, and nobody sits in it
        ctx.save(); ctx.translate(x, y); ctx.rotate(calm.matches ? 0 : Math.sin(now / 30 + i * 1.7) * 0.05); flower(0, 0, size, h.open, 'whole'); ctx.restore()
        return
      }
      flower(x, y, size, h.open, 'back')
      friend(friends[i], x, y - 4 * size - leap, size * 0.74, party || now - h.since < 90 || Math.sin(now / 70 + i * 2.4) > 0.75 ? 'glad' : 'calm', undefined, leap / 26)
      flower(x, y, size, h.open, 'front')
    })
  }
  const line = () => { // those that wait for their turn
    for (let i = 0; i < s.lives - 1; i++) {
      const [x, y] = at(...waiting(i)), size = u() * 0.76
      const dx = Math.round(Math.max(-2, Math.min(2, (X(s.x) - x) / 90)))
      friend(friends[5 + i % 4], x, y - (joy > 0 && !calm.matches ? Math.abs(Math.sin(joy * 0.16 + i)) * 9 : 0), size, scare > 0 ? 'fear' : joy > 0 ? 'glad' : 'calm', [dx, -1.4])
    }
  }
  const garland = () => { // the time as a string of marigolds: one falls after the other
    const t = part(s.timer / s.cfg.timer), n = Math.ceil(t * FLOWERS - 0.001), late = s.timer <= 10, r = Math.max(4.3, Math.min(6, fit.sx * 4.4)), y0 = view.top + 13
    const spot = (v) => { const a = v * 5, d = a - Math.floor(a); return [X(20 + v * 600), y0 + Math.sin(d * Math.PI) * 13] }
    const beat = late && mode === 'playing' && !calm.matches ? 1 + Math.max(0, Math.sin(now / 5)) * 0.22 : 1, q = r * beat
    const string = (g) => {
      g.strokeStyle = 'rgba(70,40,30,0.75)'; g.lineWidth = 1.8; g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(...spot(Math.min(0.9999, i / 60))); g.stroke()
      for (let i = 0; i < n; i++) {
        const [x, y] = spot((i + 0.5) / FLOWERS)
        g.fillStyle = late ? '#a51f2c' : '#c25a12'; g.beginPath(); g.arc(x, y + 0.9, q, 0, 7); g.fill()
        g.fillStyle = late ? '#ff5147' : i % 2 ? '#ffa51f' : '#ffcb35'; g.beginPath(); g.arc(x, y, q * 0.88, 0, 7); g.fill()
        g.fillStyle = late ? '#ffb09a' : '#ffe99a'; g.beginPath(); g.arc(x - q * 0.15, y - q * 0.2, q * 0.36, 0, 7); g.fill()
      }
    }
    if (strung !== n) { strung = n; kept.delete('string') }
    if (late) string(ctx)
    else keep('string', view.w, 40, 0, W / 2, view.top + 40, (g) => { g.translate(-W / 2, -view.top - 40); string(g) })
    const off = FLOWERS - n
    if (off > fallen && mode === 'playing' && !s.down) { const [x, y] = spot((n + 0.5) / FLOWERS); feel.sparks(x, y, { color: late ? '#ff5147' : '#ffb52e', n: 3, speed: 1.1, size: 5, dir: Math.PI / 2, wide: 1, fall: 0.05, life: 44 }); if (late) sfx.tick() }
    fallen = off
  }
  const mood = () => {
    if (joy > 0 && s.y > 13 * CELL) return 'calm'
    if (s.rides && depth(s.rides.item, s.rides.i) < -0.25 && (rowOf() === 3 || rowOf() === 5)) return 'fear'
    const lane = isRoad(rowOf()) && s.lanes.find((l) => l.row === rowOf())
    if (lane && lane.items.some((it) => { const gap = lane.dir > 0 ? s.x - it.x - it.w : it.x - s.x; return gap > 0 && gap < 96 })) return 'fear'
    return s.timer < 10 ? 'fear' : 'calm'
  }
  const hero = () => {
    const size = u()
    if (lost) return fail(size)
    let x = s.x, y = s.y, up = 0, air = 0
    if (from) { const t = from.t / from.of, e = from.of > HOP ? t : ease(t); x = from.x + (s.x - from.x) * e; y = from.y + (s.y - from.y) * e; up = Math.sin(t * Math.PI) * from.high; air = Math.sin(t * Math.PI) }
    const [px, py] = at(x, y), idle = frog.still > 95 && !s.air
    const m = mood()
    if (!s.rides || from) { ctx.fillStyle = 'rgba(20,10,30,0.3)'; ctx.beginPath(); ctx.ellipse(px, py + 1, (17 - up * 0.12) * size, 5 * size, 0, 0, 7); ctx.fill() }
    drawFrog(ctx, frog, px, py - up * size, { size, air, view: idle ? 'down' : frog.view, mood: m, look: idle ? [0, 0.8] : undefined })
    if (s.timer <= 10 && mode !== 'over') say(ctx, Math.ceil(s.timer), px, py - (up + 50) * size, '#ffd0c8', 24, 800)
  }
  const fail = (size) => {
    const l = lost, t = l.t, [x, y] = at(l.x, l.y)
    if (l.why === 'time') {
      drawFrog(ctx, frog, x, y, { size, view: 'down', mood: 'sleep', wide: calm.matches ? 0 : Math.sin(t / 9) * 0.035 })
      for (let i = 0; i < 3; i++) { const q = calm.matches ? 0.3 + i * 0.25 : ((t / 50 + i / 3) % 1); ctx.globalAlpha = Math.sin(q * Math.PI); say(ctx, 'z', x + (14 + q * 16) * size, y - (34 + q * 34) * size, '#ffffff', 13 + q * 9, 800) }
      ctx.globalAlpha = 1
      return
    }
    if (l.why === 'hit') {
      const flat = l.up ? 1 : 0.3 + 0.12 * Math.max(0, 1 - t / 5)
      ctx.save(); ctx.translate(x, y); if (!l.up) ctx.scale(1.42, flat)
      drawFrog(ctx, frog, 0, 0, { size, view: 'down', mood: l.up ? 'dizzy' : 'fear', bare: !l.up })
      ctx.restore()
      if (l.up) for (let i = 0; i < 4; i++) { const a = i * 1.571 + (calm.matches ? 0 : t * 0.09), sx = x + Math.cos(a) * 25 * size, sy = y - 47 * size + Math.sin(a) * 7 * size; star(sx, sy, 5.4 * size) }
      else { const f = part(t / 32); drawCap(ctx, x + Math.sin(t * 0.2) * 8, y - (70 - f * 58) * size, Math.sin(t * 0.2) * 0.4, size * 0.84) } // its cap comes down after it
      return
    }
    if (l.why === 'wall' && !l.wet) {
      const slide = ease(part((t - 12) / 14)), py = Y(CELL * 2 - 6) * slide + (y - 6) * (1 - slide)
      drawFrog(ctx, frog, x, py, { size, view: 'up', air: t < 12 ? 0.5 : 0.8, wide: t < 5 ? 0.22 : 0.08, mood: 'fear' })
      return
    }
    if (!l.wet) { const f = t / 5; ctx.globalAlpha = 1 - f * 0.4; drawFrog(ctx, frog, x, y + f * 10, { size: size * (1 - f * 0.4), air: 0.6, mood: 'fear' }); ctx.globalAlpha = 1; return }
    const [px, py] = pool(), w = t - wetAt(l), bob = calm.matches ? 0 : Math.sin(w / 8) * 1.6, rise = calm.matches ? 1 : ease(part((w - 16) / 14))
    ctx.strokeStyle = 'rgba(230,255,246,0.8)'; ctx.lineWidth = 2
    for (let i = 0; i < 2; i++) { const q = calm.matches ? 0.4 + i * 0.3 : (w / 46 + i / 2) % 1; ctx.globalAlpha = 1 - q; ctx.beginPath(); ctx.ellipse(px, py, (16 + q * 26) * size, (6 + q * 10) * size, 0, 0, 7); ctx.stroke() }
    ctx.globalAlpha = 1
    ctx.save(); ctx.beginPath(); ctx.rect(px - 60, py - 120, 120, 121 + 1.5); ctx.clip()
    if (rise > 0) drawFrog(ctx, frog, px, py + (40 - rise * 25 + bob) * size, { size, view: 'down', mood: l.spat && w < 50 ? 'spit' : 'cross' })
    else drawCap(ctx, px, py - 1 + bob, 0.24 + bob * 0.03, size * 0.84)
    ctx.restore()
    ctx.fillStyle = 'rgba(214,255,240,0.75)'; ctx.beginPath(); ctx.ellipse(px, py + 1, (rise > 0 ? 19 : 11) * size, 2.4 * size, 0, 0, 7); ctx.fill()
  }
  const star = (x, y, r) => { ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#6b3b12'; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 - 1.571, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } ctx.closePath(); ctx.fill(); ctx.stroke() }
  const shower = () => { for (const p of petals) { ctx.save(); ctx.translate(view.left + p.x * view.w, view.top + p.y * view.h); ctx.rotate(p.a); ctx.fillStyle = ['#ff8dbb', '#ffc4dc', '#ffb52e'][p.c]; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6 * Math.abs(Math.cos(p.a * 1.7)) + 0.8, 0, 0, 7); ctx.fill(); ctx.restore() } }

  function draw() {
    if (!s) return
    const k = canvas.width / view.w, i = placeOf(s.level), p = PLACES[i]
    if (sized !== (sized = stage())) { canvas.dataset.k = k; scene.size(); kept.clear() }
    feel.before(ctx, view)
    scene.ground(ctx, i)
    scene.water(ctx, i, now, s.lanes)
    nest()
    things(trafficOf(i).own, p, p.lamp * (p.dark || p.rain ? 1 : 0))
    line()
    if (veil) { ctx.globalAlpha = 1 - ease(veil.t / 44); ctx.drawImage(veil.c, view.left, view.top, view.w, view.h); ctx.globalAlpha = 1; nest() }
    hero()
    scene.over(ctx, i, now)
    if (petals.length) shower()
    garland()
    feel.after(ctx)
    if (sign) {
      const size = Math.max(30, 20 * view.dot)
      ctx.globalAlpha = Math.min(1, sign.t / 12, (150 - sign.t) / 25)
      say(ctx, sign.text[0].toUpperCase() + sign.text.slice(1), W / 2, Y(CELL * 7) + textSize(ctx, size) * 0.9, '#ffffff', size, 800)
      ctx.globalAlpha = 1
    }
  }

  /* ── Keys, mouse, finger ─────────────────────────── */
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' }
  const key = (e) => {
    if (e.code === 'Enter' && e.type === 'keydown' && !e.repeat && now - wonAt > 40) goOn()
    const dir = KEYS[e.code]
    if (!dir) return
    if (e.type === 'keyup') { press(dir, false, 'key'); return }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('[role="dialog"]') || e.target.closest?.('input, [role="slider"]')) return
    e.preventDefault()
    if (!e.repeat) press(dir, true, 'key')
  }
  // A finger or the mouse: it hops toward the spot, and goes on while it is held.
  let spot = null
  const aim = () => { const [x, y] = at(s.x, s.y), dx = spot[0] - x, dy = spot[1] - y + 16; return Math.abs(dx) < 14 && Math.abs(dy) < 14 ? 'up' : Math.abs(dx) / fit.sx > Math.abs(dy) / fit.sy ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down' }
  const point = (e) => { if (e.button) return; spot = view.at(e); press(aim(), true, 'point'); if (held) held.aim = aim }
  const drag = (e) => { if (held?.by === 'point') spot = view.at(e) }
  const lift = () => press(null, false, 'point')
  const letGo = () => { held = null; queue = [] }
  const goOn = () => { if (mode === 'won') { letGo(); setMode('ready') } }
  const away = () => { letGo(); if (document.hidden && mode === 'playing') setMode('paused') }
  const heard = [[window, 'keydown', key], [window, 'keyup', key], [canvas, 'pointerdown', point], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  heard.forEach(([target, what, does]) => target.addEventListener(what, does))

  begin()
  raf = requestAnimationFrame((t) => { last = t; frame(t); draw() })
  return {
    begin, press, goOn,
    toggle: () => { letGo(); if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([target, what, does]) => target.removeEventListener(what, does)) },
  }
}
