// The board of Tempest: hands, picture and sound around the rules.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, keys, onMode, onShow, onAgain }
//   board.begin()  a new run · board.toggle()  pause, go on · board.press(key)
//   board.goOn()   after a win, the same run
//
// A lane of the rules becomes a strip of the tube through tube.at() and
// tube.frame() (tube.js). Between two levels one flies down the tube.
import makeArena from '../../../components/arcade/arena'
import { glow, say } from '../../../components/arcade/canvasArt'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { BOLT, CLAW, HUE, drawLines, figure, place } from './art.js'
import { GOAL, LANES, PAYS, apart, lap, laneOf, newRun, step, toGo } from './rules.js'
import makeShatter from './shatter.js'
import makeTube, { SIZE, beam, paintTube } from './tube.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const soft = (t) => { const u = Math.max(0, Math.min(1, t)); return u * u * (3 - 2 * u) }
const spring = (t) => { const u = Math.max(0, Math.min(1, t)) - 1; return 1 + 2.4 * u ** 3 + 1.4 * u ** 2 }
const FLIGHT = 50, GOLD = '#ffe45c'

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), shatter = makeShatter()
  const view = stageCanvas(canvas, SIZE, SIZE, { box: [30, 14, SIZE - 60, SIZE - 28], redraw: () => { fit(); if (s) draw(0) } })
  let s = null, tube = null, before = null, t = 0, look = {}, shown = ''

  function fit() {
    canvas.dataset.k = canvas.width / view.w
    canvas.dataset.left = view.left
    if (s) tube = makeTube(s.level, view)
  }

  /* ── What the frame around the board shows ───────── */
  const show = () => {
    const ui = { score: s.score, lives: s.lives, level: s.level, zaps: s.zaps, toGo: toGo(s), ...((s.over || arena.mode === 'won') && { why: s.why, fired: s.fired, hits: s.hits }) }, text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const begin = () => {
    s = newRun(host.current.cfg)
    look = { lit: Array(LANES).fill(0), words: null, once: false, flight: FLIGHT, kick: 0, drone: 0 }
    t = 0; before = null
    tube = makeTube(1, view)
    shatter.clear(); arena.feel.clear()
    arena.set('ready')
    show()
  }

  /* ── What happened: seen and heard ───────────────── */
  const words = (text, more, color, life = 100) => { look.words = { t: 0, text, more, color, life } }
  const laneNow = (e) => { if (e.from === undefined) return e.lane; const q = soft((t - e.since) / 13); return e.from + apart(e.lane, e.from) * q }
  const spinNow = (e) => (e.from === undefined || calm.matches ? 0 : -Math.PI * apart(e.lane, e.from) * (1 - soft((t - e.since) / 13)))
  const shape = (e, z = e.z) => { const f = tube.frame(laneNow(e), z); return [f, place(f, figure(e.kind, calm.matches ? 0 : t, e), spinNow(e))] }
  const burst = (e, speed) => {
    const [f, lines] = shape(e)
    shatter.apart(lines, f, tube, speed)
    look.lit[e.lane] = 1
    return f
  }
  const worth = (f, z, pays, color) => arena.feel.say(f.x, f.y - 6, `+${pays}`, { color, size: 14 + z * 9, life: 40 })
  const chord = (list, gain, dur = 0.12) => list.forEach((freq, i) => sfx.beep({ freq, type: 'square', dur, gain, delay: i * 0.03 }))
  const on = {
    shoot() { look.kick = 1; look.lit[laneOf(s)] = Math.max(look.lit[laneOf(s)], 0.45); sfx.beep({ freq: 1500, type: 'sawtooth', dur: 0.075, gain: 0.03, sweep: -1150 }) },
    comes() {},
    hit(e, pays) {
      const f = burst(e, 1)
      worth(f, e.z, pays, '#ffffff')
      arena.feel.sparks(f.x, f.y, { color: [HUE[e.kind], '#ffffff'], n: 6 + e.z * 14, speed: 1.4 + e.z * 3, fall: 0, life: 24, size: 1.6 + e.z * 1.6 })
      arena.feel.knock(0.4 + e.z * 1.1)
      chord({ flipper: [660, 990], tanker: [330, 494, 660], spiker: [880, 700], fuseball: [523, 784, 1046, 1568] }[e.kind], 0.028)
      sfx.noise({ dur: 0.1, gain: 0.04, filterFreq: 5200, filter: 'highpass' })
    },
    spike(lane, z) { const [x, y] = tube.at(lane, z); arena.feel.sparks(x, y, { color: [HUE.spiker, '#ffffff'], n: 7, speed: 2.2, fall: 0, life: 16, size: 2 }); look.lit[lane] = 0.6; sfx.beep({ freq: 1900 - z * 600, type: 'triangle', dur: 0.05, gain: 0.05 }) },
    flips(e, from) { e.from = e.from === undefined ? from : laneNow({ ...e, lane: from }); e.since = t; sfx.beep({ freq: 240 + e.z * 520, type: 'square', dur: 0.03, gain: 0.012 + e.z * 0.016 }) },
    splits(e) { burst(e, 0.6); sfx.beep({ freq: 220, type: 'square', dur: 0.14, gain: 0.04, sweep: 240 }) },
    gone(e) { burst(e, 0.7); look.lit[e.lane] = 1; sfx.beep({ freq: 180, type: 'triangle', dur: 0.1, gain: 0.03 }) },
    zap(list) {
      const [x, y] = tube.at(s.at, 1.02)
      for (const e of list) { const f = burst(e, 1.5); shatter.bolt(x, y, f.x, f.y, '#7fd4ff'); worth(f, e.z, PAYS.zap, '#bfe9ff') }
      look.wave = calm.matches ? undefined : 1.25; look.lit = look.lit.map((v) => Math.max(v, 0.5)); look.zapped = 1
      arena.feel.knock(3); arena.feel.hold(70)
      sfx.beep({ freq: 2200, type: 'sawtooth', dur: 0.55, gain: 0.07, sweep: -2120 }); sfx.noise({ dur: 0.5, gain: 0.1, filterFreq: 5200, sweep: -4800 }); for (let i = 0; i < 6; i++) sfx.noise({ dur: 0.03, gain: 0.08, filterFreq: 3000 + Math.random() * 3000, delay: 0.05 + i * 0.05 }); sfx.buzz(50)
      if (list.length > 1) arena.feel.say(tube.vx, tube.vy + 12, `${list.length} with one zap`, { color: '#e2f6ff', size: 30, life: 80 })
    },
    lose(why) {
      const f = tube.frame(s.at, 1), lines = place(f, [{ color: GOLD, points: CLAW, closed: true }, { color: '#ffffff', points: CLAW.map(([x, y]) => [x * 0.7, y * 0.7]), closed: true }])
      shatter.apart(lines, f, tube, 1.7)
      for (const e of s.enemies) if (!e.dead) burst(e, 0.8)
      arena.feel.sparks(f.x, f.y, { color: ['#ffffff', GOLD, '#ff7a3a'], n: 46, speed: 5.4, fall: 0, life: 44, size: 3 })
      arena.feel.ring(f.x, f.y, { color: '#ffffff', r: 84, life: 22, width: 5 }); arena.feel.ring(f.x, f.y, { color: GOLD, r: 170, life: 42, width: 3 })
      arena.feel.knock(3.4); arena.feel.hold(90); look.dark = 1; look.home = -14
      sfx.boom(); sfx.death(); sfx.buzz(80)
      if (s.lives > 0) words(why === 'spike' ? 'Hit by a spike' : 'Claw lost', s.lives === 1 ? 'This is the last one' : `${s.lives} left`, '#ffb8a0', 84)
    },
    level() {
      arena.feel.clear() // what floated over the old tube
      before = tube; tube = makeTube(s.level, view); look.flight = 0; look.lit.fill(0); look.gain = 1
      words(`Level ${s.level}`, 'One more zap for you', tube.colors[1], 110)
      sfx.beep({ freq: 110, type: 'sawtooth', dur: 0.8, gain: 0.05, sweep: 1300 }); sfx.noise({ dur: 0.8, gain: 0.05, filterFreq: 300, sweep: 5200, filter: 'bandpass' })
      if (s.level !== GOAL + 1) sfx.win() // that one is the win, and has its own
    },
    extra() { words('One more claw', '20,000 points', GOLD, 130); const f = tube.frame(s.at, 1); arena.feel.ring(f.x, f.y, { color: GOLD, r: 150, life: 46, width: 6 }); sfx.win() },
    over() {},
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── Hands ───────────────────────────────────────── */
  // The claw slides to the lane the mouse points at. A finger does the same.
  const mouse = { finger: false, zap: false }
  const buttons = (e) => { mouse.finger = e.pointerType !== 'mouse'; mouse.zap = !mouse.finger && area.contains(e.target) && (e.buttons & 2) > 0 }
  const quiet = (e) => e.preventDefault()
  for (const what of ['pointerdown', 'pointermove', 'pointerup']) window.addEventListener(what, buttons)
  area.addEventListener('contextmenu', quiet)
  // Even a press shorter than one frame counts.
  const press = (key) => { if (arena.mode === 'playing' && (key === 'z' || key === 'Shift')) look.once = true; arena.press(key) }

  const hands = { left: false, right: false, to: null, fire: false, zap: false }
  const oneStep = () => {
    const { hand, held } = arena
    hands.left = held('ArrowLeft', 'a'); hands.right = held('ArrowRight', 'd')
    if (hands.left || hands.right) hand.x = null // keys take over from a resting mouse
    hands.to = hand.x !== null && (!mouse.finger || hand.down) ? tube.toward(...view.at({ clientX: hand.x, clientY: hand.y })) : null
    hands.fire = held(' ', 'ArrowUp', 'w', 'Enter') || hand.down || hand.tap
    hands.zap = held('z', 'Shift') || mouse.zap || look.once
    look.once = false
    s.was = s.at
    for (const list of [s.enemies, s.shots]) for (const o of list) o.pz = o.z
    step(s, hands, tell)
    arena.after(s)
  }

  const move = (n) => {
    const playing = arena.mode === 'playing', less = (name, by) => { look[name] = Math.max(0, (look[name] ?? 0) - by * n) }
    t += n
    look.flight = Math.min(FLIGHT, look.flight + n)
    for (let i = 0; i < LANES; i++) look.lit[i] = Math.max(0, look.lit[i] - 0.055 * n)
    less('kick', 0.2); less('dark', 0.02); less('zapped', 0.05); less('gain', 0.018)
    if (look.wave !== undefined && (look.wave -= 0.035 * n) < 0) look.wave = undefined
    if (look.home !== undefined && (look.home += n) > 26) look.home = undefined
    if (look.words && (look.words.t += n) > look.words.life) look.words = null
    if (playing) {
      if ((look.drone -= n) <= 0) { look.drone = 32; look.low = !look.low; sfx.beep({ freq: (look.low ? 55 : 65.4) * 2 ** (((s.level - 1) % 4) / 12), type: 'sawtooth', dur: 0.22, gain: 0.03, sweep: -8 }) }
      const near = s.enemies.reduce((z, e) => Math.max(z, e.kind === 'spiker' ? 0 : e.z), 0)
      if (near > 0.76 && (look.alarm = (look.alarm ?? 0) - n) <= 0) { look.alarm = 15; sfx.beep({ freq: 700 + near * 500, type: 'square', dur: 0.05, gain: 0.022 }) }
    }
    shatter.move(n)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const claw = (f, k = 1, alpha = 1) => {
    const lines = place({ ...f, half: f.half * k }, [{ color: GOLD, points: CLAW.map(([x, y]) => [x, y + look.kick * 0.12]), closed: true, fill: 0.42 }])
    ctx.globalAlpha = alpha; glow(ctx, f.x - f.nx * 14, f.y - f.ny * 14, 58 * k, GOLD, 0.5); drawLines(ctx, lines, 2.6); ctx.globalAlpha = 1
  }
  const bolt = (x, y, k, alpha) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.globalAlpha = alpha; if (alpha > 0.5) glow(ctx, 0, 0, 22, '#4fc0ff', 0.7)
    ctx.beginPath(); for (const p of BOLT) ctx.lineTo(...p); ctx.closePath(); ctx.fillStyle = '#e2f6ff'; ctx.fill(); ctx.strokeStyle = '#4fc0ff'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore()
  }
  // Zaps and claws that are left, large, in the corners the tube leaves free.
  const stock = () => {
    const k = Math.max(1, view.dot * 0.86), y = view.bottom - 46 * k, size = Math.max(12, 12 * view.dot), of = Math.max(s.zaps, Math.min(5, host.current.cfg.superzaps), 1), shownZaps = Math.min(8, of), gap = Math.min(32, 170 / shownZaps) * k
    for (let i = 0; i < shownZaps; i++) bolt(view.left + 28 * k + i * gap, y, k * 1.7 * (i === s.zaps - 1 ? 1 + 0.6 * (look.gain ?? 0) : 1), i < s.zaps ? 1 : 0.2)
    say(ctx, s.zaps > 8 ? `${s.zaps} zaps` : 'Zaps', view.left + 28 * k + ((shownZaps - 1) * gap) / 2, y + 34 * k, '#d6f0ff', size, 700)
    const left = Math.max(0, s.lives - 1), x0 = view.right - 26 * k
    for (let i = 0; i < Math.min(5, left); i++) drawLines(ctx, place({ x: x0 - i * 38 * k, y: y + 8 * k, tx: 1, ty: 0, nx: 0, ny: 1, half: 14 * k }, [{ color: GOLD, points: CLAW, closed: true, fill: 0.42 }]), 1.8)
    if (left) say(ctx, 'Claws', x0 - ((Math.min(5, left) - 1) * 38 * k) / 2, y + 34 * k, '#fff3b8', size, 700)
  }
  const banner = ({ text, more, color, t: gone, life }) => {
    const x = view.left + view.w / 2, y = SIZE * 0.47, k = calm.matches ? 1 : 0.75 + 0.25 * spring(gone / 16), room = view.w / (text.length * 0.64)
    ctx.globalAlpha = Math.max(0, Math.min(1, gone / 8, (life - gone) / 20))
    glow(ctx, x, y - 8, 200, '#020207', 0.9); say(ctx, text, x, y, color, Math.min(room, Math.max(46, 34 * view.dot)) * k, 800); say(ctx, more, x, y + Math.max(30, 23 * view.dot), '#ffffff', Math.max(18, 15 * view.dot), 600)
    ctx.globalAlpha = 1
  }
  const zoomed = (of, k, alpha, paint) => { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, alpha)); ctx.translate(of.vx, of.vy); ctx.scale(k, k); ctx.translate(-of.vx, -of.vy); paint(); ctx.restore() }

  function draw(rest) {
    if (!s || !tube) return
    const { feel } = arena, still = calm.matches, go = arena.mode === 'playing' ? rest : 1, [line, light] = tube.colors, q = still ? 1 : look.flight / FLIGHT, name = `tube${s.level % 2}`
    ctx.fillStyle = '#020207'; ctx.fillRect(view.left, view.top, view.w, view.h)
    feel.before(ctx, view)
    ctx.save()
    if (q < 1) {
      zoomed(tube, 0.1 + 0.9 * soft(q), q * 1.6, () => view.stamp(ctx, name, s.level, (g) => paintTube(g, view, tube)))
      if (before) zoomed(before, 1 + q * q * 9, 1 - q * 1.5, () => { ctx.globalCompositeOperation = 'lighter'; view.stamp(ctx, `tube${(s.level - 1) % 2}`, s.level - 1, (g) => paintTube(g, view, before)) })
      ctx.translate(tube.vx, tube.vy); ctx.scale(0.1 + 0.9 * soft(q), 0.1 + 0.9 * soft(q)); ctx.translate(-tube.vx, -tube.vy); ctx.globalAlpha = q
    } else view.stamp(ctx, name, s.level, (g) => paintTube(g, view, tube))

    ctx.globalCompositeOperation = 'lighter'
    const mine = laneOf(s), far = tube.frame(mine, 0), near = tube.frame(mine, 1), beamOn = ctx.createLinearGradient(far.x, far.y, near.x, near.y)
    beamOn.addColorStop(0, 'rgba(255,228,92,0.02)'); beamOn.addColorStop(1, 'rgba(255,228,92,0.36)'); tube.lane(ctx, mine, 0, 1); ctx.fillStyle = beamOn; ctx.fill()
    for (let i = 0; i < LANES; i++) if (look.lit[i] > 0.02) { const a = ctx.globalAlpha; ctx.globalAlpha = a * look.lit[i] * (still ? 0.2 : 0.42); ctx.fillStyle = light; tube.lane(ctx, i, 0, 1); ctx.fill(); ctx.globalAlpha = a }
    // Light runs up the edges, from the hot end to the rim.
    if (!still) for (let j = 0; j < LANES; j++) { const z = (t * 0.0085 + ((j * 7) % 16) / 16) % 1.15; if (z < 1) beam(ctx, light, 0.6 + z * 1.5, (g) => { g.moveTo(...tube.at(j + 0.5, z)); g.lineTo(...tube.at(j + 0.5, Math.min(1, z + 0.05 + z * 0.05))) }) }
    if (look.wave !== undefined) { const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(1, look.wave + 0.2); beam(ctx, '#7fd4ff', 2 + look.wave * 7, (g) => tube.ring(g, look.wave)); ctx.globalAlpha = a }

    for (const [lane, spike] of s.spikes) {
      const danger = spike.z > 0.62, color = danger ? '#ff7a3a' : HUE.spiker, [x, y] = tube.at(lane, spike.z)
      beam(ctx, color, danger ? 2.6 : 2, (g) => { g.moveTo(...tube.at(lane, 0)); for (let z = 0.04, i = 0; z < spike.z; z += 0.045, i++) g.lineTo(...tube.at(lane + (i % 2 ? 0.1 : -0.1), z)); g.lineTo(x, y) })
      const p = danger && !still ? 1 + 0.4 * Math.sin(t * 0.3) : 1; glow(ctx, x, y, (10 + spike.z * 16) * p, color, 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 1.6 + spike.z * 2.6, 0, 7); ctx.fill()
    }
    for (const e of [...s.enemies].sort((a, b) => a.z - b.z)) {
      const [f, lines] = shape(e, e.z - (e.z - (e.pz ?? e.z)) * (1 - go))
      glow(ctx, f.x + f.nx * f.half * 0.5, f.y + f.ny * f.half * 0.5, f.half * 2.3 + 4, HUE[e.kind], 0.5)
      drawLines(ctx, lines, 1 + e.z * 1.7)
    }
    const wide = 0.1 + 0.05 * s.cfg.beamWidth
    for (const b of s.shots) {
      const z = b.z + (b.pz === undefined ? 0 : (b.pz - b.z) * (1 - go)), to = Math.min(1, z + 0.07), [x, y] = tube.at(b.lane, z)
      glow(ctx, x, y, 8 + z * 24, GOLD, 0.9); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); for (const [p, d] of [[-wide, z], [0, z - 0.02], [wide, z], [wide * 0.5, to], [-wide * 0.5, to]]) ctx.lineTo(...tube.at(b.lane + p, d)); ctx.fill()
    }
    if (!s.over && (look.home === undefined || look.home > 0)) {
      const p = s.was === undefined ? s.at : lap(s.was + apart(s.at, s.was) * go), f = tube.frame(p, look.home === undefined || still ? 1 : 1 + (1 - soft(look.home / 24)) * 1.1)
      claw(f, 1, look.home === undefined ? 1 : soft(look.home / 16))
      const back = tube.frame(p, 0.93), a = place(f, [{ points: CLAW }])[0].points, b = place(back, [{ points: CLAW }])[0].points
      ctx.globalAlpha = 0.5; beam(ctx, GOLD, 1, (g) => { b.forEach((v, i) => g[i ? 'lineTo' : 'moveTo'](...v)); g.closePath(); for (const i of [0, 2, 3, 5]) { g.moveTo(...a[i]); g.lineTo(...b[i]) } }); ctx.globalAlpha = 1
    }
    shatter.draw(ctx)
    ctx.restore()
    ctx.globalAlpha = 1
    stock()
    if (look.words) banner(look.words)
    feel.after(ctx)
    if (!still) {
      if (look.zapped) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(90,180,255,${look.zapped * 0.12})`; ctx.fillRect(view.left, view.top, view.w, view.h); ctx.globalCompositeOperation = 'source-over' }
      if (look.dark) { ctx.fillStyle = `rgba(2,2,7,${look.dark * 0.45})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
    }
  }

  const arena = makeArena(area, host, { step: oneStep, move, draw, busy: () => shatter.busy || (look.dark ?? 0) > 0 })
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
