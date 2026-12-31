// The board of Rush Hour: hands, movement, light and sound.
//
//   const board = makeBoard(canvas, host)
//   host.current = { onPick, onSlide, onPlaces }
//   board.show({ puzzle, looks, spots, won, leaves, picked, cursor, nudge })   what the page knows
//
// The page says where every vehicle belongs, the board brings it there. A drag
// moves the vehicle itself, only the drop is a move. Nothing is drawn while
// nothing moves.
import { glow, stamps } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawCar, lampsOf } from './cars'
import { BEAM, LOT, drawBoom, layout, paintBeam, paintDeck, puddles } from './deck'
import { EXIT, N, park, room } from './engine'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const START = 5           // px before a touch is a drag
const ROLL = [230, 92]    // ms a slide takes, and more for every square
const roll = (t) => 1 - (1 - t ** 1.45) ** 2.5 // slow to start, long to stop
const near = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by))

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel()
  let stamp = stamps(), scale = 0, letters = 0, plan = null, raf = 0, last = 0
  let s = null, cars = [], beam = null, drag = null, hover = null
  const look = { boom: 0, dip: 0, nudge: 0, reach: [0, 0], open: false }

  const measure = () => { plan = layout(canvas.clientWidth || 1, canvas.clientHeight || 1, s?.puzzle.cars[0][2] ?? 2); return plan.box }
  const view = stageCanvas(canvas, LOT, LOT, { box: measure, redraw: () => { places(); draw() } })
  function places() {
    const px = (v) => v / view.dot, { station: b } = plan
    host.current.onPlaces({ upright: plan.upright, station: { left: px(b.x - view.left), top: px(b.y - view.top), width: px(b.w), height: px(b.h) }, puddles: puddles(plan).map(([x, y, r]) => [px(x - view.left), px(y - view.top), px(r)]) })
  }
  document.fonts?.load('800 40px Poppins', 'OUTPAXI').then(() => { letters++; stamp = stamps(); wake() }).catch(() => {})

  /* ── What the page says ──────────────────────────── */
  const show = (next) => {
    const was = s
    s = next
    if (was?.puzzle !== s.puzzle) {
      if (was?.puzzle.cars[0][2] !== s.puzzle.cars[0][2]) { measure(); places() }
      lay()
      look.boom = look.open = free(); look.boom = Number(look.boom)
      if (was) look.dip = 1
    } else {
      const other = s.spots.flatMap((p, i) => (p === cars[i].to || drag?.i === i ? [] : [i]))
      if (drag && s.spots[drag.i] !== drag.from) drop(true)
      if (other.length > 1 || cars[0].gone || (cars[0].leaves && !s.won)) { lay(); look.dip = 1 } else if (other.length) send(other[0], s.spots[other[0]])
    }
    if (s.nudge != null && s.nudge !== was?.nudge) look.nudge = 1
    if (s.won && s.leaves && !was?.won && !calm.matches) cars[0].leaves = true
    gate(); wake()
  }
  const lay = () => { drag = null; feel.clear(); cars = s.puzzle.cars.map(([across, long, line], i) => ({ across, long, line, at: s.spots[i], to: s.spots[i], v: 0, was: 0, rock: 0, rv: 0, brake: 0, engine: i ? 0 : 1, run: null })) }
  const send = (i, to) => {
    const c = cars[i], far = Math.abs(to - c.at)
    c.to = to
    if (calm.matches || far < 0.02) { c.at = to; c.v = 0; c.run = null; return }
    c.run = { from: c.at, t: 0, ms: (ROLL[0] + ROLL[1] * far) * (c.long === 3 ? 1.16 : 1) }
    sound(c, far)
  }
  const sound = (c, far) => {
    const long = Math.min(0.62, 0.16 + far * 0.1)
    sfx.beep({ freq: c.long === 3 ? 62 : 84, type: 'triangle', dur: long, gain: 0.075, sweep: c.long === 3 ? 26 : 40 })
    sfx.noise({ dur: long, gain: 0.02, filterFreq: 1500, sweep: -700, filter: 'bandpass' })
  }
  const spots = () => cars.map((c) => c.to)
  const free = () => room(s.puzzle.cars, drag ? s.spots.map((p, i) => (i === drag.i ? Math.round(cars[i].at) : p)) : s.spots, 0)[1] === EXIT
  // The bar goes up as soon as nothing stands between the red car and the lane.
  const gate = () => {
    const open = free()
    if (open === look.open) return
    look.open = open
    sfx.beep({ freq: open ? 190 : 260, type: 'triangle', dur: 0.32, gain: 0.03, sweep: open ? 110 : -90 })
    if (open) sfx.beep({ freq: 880, type: 'sine', dur: 0.12, gain: 0.03, delay: 0.3 })
  }

  /* ── Hands ───────────────────────────────────────── */
  // The vehicle at a point: where it is drawn, or where it is on its way to.
  const on = (c, at, [x, y]) => { const [u, v] = c.across ? [x, y] : [y, x]; return !c.gone && u >= at * 100 && u < (at + c.long) * 100 && v >= c.line * 100 && v < c.line * 100 + 100 }
  const carAt = (p) => { const i = cars.findIndex((c) => on(c, c.at, p)); return i < 0 ? cars.findIndex((c) => on(c, c.to, p)) : i }
  const press = (e) => {
    if (!s || s.won || drag || e.button) return
    const p = view.at(e), i = carAt(p)
    if (i < 0) { ground(p); return }
    canvas.setPointerCapture?.(e.pointerId)
    drag = { id: e.pointerId, i, p, from: s.spots[i], at: cars[i].at, to: cars[i].at, moved: false, reach: room(s.puzzle.cars, s.spots, i) }
  }
  const pull = (e) => {
    if (!drag) { if (e.pointerType === 'mouse' && s) { const i = s.won ? -1 : carAt(view.at(e)); if (i !== hover) { hover = i; canvas.style.cursor = i < 0 ? 'default' : 'grab'; wake() } } return }
    if (e.pointerId !== drag.id) return
    const [x, y] = view.at(e), c = cars[drag.i], along = c.across ? x - drag.p[0] : y - drag.p[1], slack = START * view.dot
    if (!drag.moved) {
      if (Math.abs(along) < slack) return
      drag.moved = true; drag.slack = Math.sign(along) * slack; c.run = null; canvas.style.cursor = 'grabbing'
      host.current.onPick(null); sound(c, 1)
    }
    const want = drag.at + (along - drag.slack) / 100, [low, high] = drag.reach
    drag.to = Math.max(low, Math.min(high, want))
    // Pushed against a neighbour: a dull knock, once.
    const over = want < low - 0.1 ? -1 : want > high + 0.1 ? 1 : 0
    if (over && over !== drag.over) drag.hits = over
    drag.over = over
    if (!drag.i && high === EXIT && want > EXIT + 0.3) { drag.to = EXIT; drop() }
    wake()
  }
  const drop = (cancelled) => {
    const d = drag
    if (!d) return
    drag = null; canvas.style.cursor = hover == null || hover < 0 ? 'default' : 'grab'
    const c = cars[d.i]
    if (!d.moved) { if (!cancelled) host.current.onPick(s.picked === d.i ? null : d.i); return }
    const to = cancelled ? s.spots[d.i] : Math.max(d.reach[0], Math.min(d.reach[1], Math.round(d.to)))
    c.to = to
    if (calm.matches) { c.at = to; c.v = 0 } else c.run = null
    wake()
    if (to !== s.spots[d.i]) host.current.onSlide(d.i, to)
    else gate()
  }
  const let_go = (e) => { if (drag && e.pointerId === drag.id) drop(e.type === 'pointercancel') }
  // With a vehicle picked, a tap on a free square slides it there.
  const ground = ([x, y]) => {
    if (s.picked == null) return
    const i = s.picked, c = cars[i], [u, v] = c.across ? [x, y] : [y, x], p = Math.floor(u / 100), at = s.spots[i], to = p < at ? p : p - c.long + 1, [low, high] = room(s.puzzle.cars, s.spots, i)
    if (Math.floor(v / 100) === c.line && to !== at && to >= low && to <= high) host.current.onSlide(i, to)
    else host.current.onPick(null)
  }

  /* ── One frame ───────────────────────────────────── */
  const push = (i, way) => {
    // Whoever stands there feels it too.
    const c = cars[i], on = park(s.puzzle.cars, spots()), [r, k] = c.across ? [c.line, way > 0 ? c.to + c.long : c.to - 1] : [way > 0 ? c.to + c.long : c.to - 1, c.line]
    const other = r >= 0 && k >= 0 && r < N && k < N ? on[r * N + k] : -1
    if (other >= 0 && cars[other].across === c.across) cars[other].rv += way * 0.5
    c.rv -= way * 0.7
    sfx.beep({ freq: 92, type: 'sine', dur: 0.09, gain: 0.11, sweep: -34 }); sfx.noise({ dur: 0.05, gain: 0.03, filterFreq: 520 }); sfx.buzz(6)
  }
  const step = (dt) => {
    const t = dt / 1000
    let moves = false
    cars.forEach((c, i) => {
      const from = c.at, held = drag?.i === i && drag.moved
      if (held) {
        if (calm.matches) c.at = drag.to
        else { const k = c.long === 3 ? 30 : 38, a = k * k * (drag.to - c.at) - 2 * k * c.v; c.v += a * t; c.at += c.v * t; if (Math.abs(drag.to - c.at) < 0.004 && Math.abs(c.v) < 0.05) { c.at = drag.to; c.v = 0 } }
        if (drag.hits && Math.abs(drag.to - c.at) < 0.05) { push(i, drag.hits); drag.hits = 0 }
        if (c.at !== drag.to) moves = true
      } else if (c.leaves && c.at >= EXIT - 0.02) {
        c.run = null; c.v = Math.min(12, Math.max(c.v, 0.6) + 9 * t); c.at += c.v * t; moves = true
        if (!c.roared) { c.roared = true; sfx.beep({ freq: 70, type: 'triangle', dur: 0.8, gain: 0.09, sweep: 120 }); sfx.noise({ dur: 1, gain: 0.035, filterFreq: 900, sweep: 1400, filter: 'bandpass' }) }
        if (c.at * 100 > view.right + 40) { c.gone = true; c.leaves = false; c.v = 0 }
      } else if (c.run) {
        c.run.t = Math.min(1, c.run.t + dt / c.run.ms)
        c.at = c.run.from + (c.to - c.run.from) * roll(c.run.t); c.v = (c.at - from) / t; moves = true
        if (c.run.t >= 1) { c.run = null; c.at = c.to; c.v = 0 }
      } else if (c.at !== c.to) {
        const k = 24, a = k * k * (c.to - c.at) - 2 * k * c.v; c.v += a * t; c.at += c.v * t; moves = true
        if (Math.abs(c.to - c.at) < 0.004 && Math.abs(c.v) < 0.08) { c.at = c.to; c.v = 0 }
      }
      // The body leans back when it starts and nods when it stops.
      const a = Math.max(-46, Math.min(46, (c.v - c.was) / t))
      if (c.was || c.v || c.rock || c.rv) {
        c.rv += (-a * 0.26 - c.rock * 420 - c.rv * 15) * t; c.rock = Math.max(-0.05, Math.min(0.05, c.rock + c.rv * t))
        if (Math.abs(c.rock) + Math.abs(c.rv) * 0.04 < 0.0012) c.rock = c.rv = 0; else moves = true
      }
      const nose = s.looks[i].back ? -1 : 1, slows = c.was * c.v >= 0 && Math.abs(c.v) < Math.abs(c.was) - 0.02
      c.brake = c.v * nose < -0.2 || slows ? 1 : Math.max(0, c.brake - dt / 420)
      const on = !i || held || s.picked === i || c.run ? 1 : 0; c.engine = near(c.engine, on, dt / 180)
      if (c.brake || c.engine !== on) moves = true
      if (slows && Math.abs(c.was) > 3.4) { const w = (c.at + (c.v > 0 ? 0.2 : c.long - 0.2)) * 100, l = c.line * 100 + 50, dir = c.v > 0 ? Math.PI : 0; for (const d of [-32, 32]) feel.sparks(c.across ? w : l + d, c.across ? l + d : w, { color: ['#a8c6ea', '#dcebff'], n: 1, speed: 1.5, size: 2.2, life: 20, fall: 0, dir: c.across ? dir : dir + Math.PI / 2, wide: 1.6 }) }
      c.was = c.v
    })
    if (drag?.moved) gate()
    const up = look.open ? 1 : 0
    if (look.boom !== up) { look.boom = calm.matches ? up : near(look.boom, up, dt / 460); moves = true }
    // Each headlamp reaches as far as nothing stands in its own way.
    for (const n of [0, 1]) { const to = clear(n), v = look.reach[n]; look.reach[n] = calm.matches || Math.abs(to - v) < 1 ? to : v + (to - v) * Math.min(1, dt / (to > v ? 70 : 26)); if (look.reach[n] !== to) moves = true }
    if (look.dip) { look.dip = calm.matches ? 0 : Math.max(0, look.dip - dt / 320); moves = true }
    if (look.nudge) { look.nudge = Math.max(0, look.nudge - dt / 1300); moves = true }
    return moves
  }
  // From the nose of the red car to the first thing in the way of lamp n, in units.
  const clear = (n) => {
    const red = cars[0], y = red.line * 100 + (n ? 74 : 26), nose = red.at * 100 + 189
    let end = nose + BEAM
    for (const c of cars) {
      if (c === red) continue
      const a = c.at * 100, l = c.line * 100
      if (c.across) { if (c.line === red.line && a > red.at * 100) end = Math.min(end, a + 11) } else if (l > red.at * 100 && a + 10 < y + 8 && a + c.long * 100 - 10 > y - 8) end = Math.min(end, l + 12)
    }
    return Math.max(0, end - nose)
  }
  const frame = (now) => {
    raf = 0
    const dt = Math.min(40, Math.max(1, now - last))
    last = now
    feel.steps(dt / (1000 / 60))
    let moves = false
    for (let left = dt; left > 0; left -= 8) moves = step(Math.min(8, left)) || moves // stiff springs want small steps
    draw()
    if (moves || feel.busy) raf = requestAnimationFrame(frame)
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }

  /* ── The picture ─────────────────────────────────── */
  const ring = (c, color, width, grow = 0) => { const [x, y, w, h] = c.across ? [c.at, c.line, c.long, 1] : [c.line, c.at, 1, c.long]; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.roundRect(x * 100 + 5 - grow, y * 100 + 5 - grow, w * 100 - 10 + grow * 2, h * 100 - 10 + grow * 2, 24 + grow); ctx.stroke() }
  const lamps = (c, i) => {
    if (!c.brake && !c.engine) return
    const { front, rear } = lampsOf(c.long, s.looks[i].kind), turn = s.looks[i].turn, x = (c.across ? c.at + c.long / 2 : c.line + 0.5) * 100, y = (c.across ? c.line + 0.5 : c.at + c.long / 2) * 100
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.translate(c.rock * 100 * (s.looks[i].back ? -1 : 1), 0); ctx.globalCompositeOperation = 'lighter'
    const red = Math.max(c.brake, c.engine * 0.32)
    for (const y of [-rear[1], rear[1]]) { glow(ctx, rear[0] - 9, y, 40, '#ff1f2a', red * 0.75); glow(ctx, rear[0] + 3, y, 13, '#ff6a5e', red) }
    if (i && c.engine) for (const y of [-front[1], front[1]]) { glow(ctx, front[0] + 12, y, 34, '#ffe9b8', c.engine * 0.5); glow(ctx, front[0], y, 11, '#ffffff', c.engine * 0.9) }
    ctx.restore()
  }
  function draw() {
    if (!s || !cars.length) return
    const k = canvas.width / view.w
    if (k !== scale) { scale = k; canvas.dataset.k = k; beam = null }
    const { cars: list } = s.puzzle, row = list[0][2], red = cars[0]
    view.stamp(ctx, 'deck', `${row} ${letters}`, (g) => paintDeck(g, view, plan))
    if (!beam) { beam = document.createElement('canvas'); beam.width = Math.ceil(BEAM * k); beam.height = Math.ceil(100 * k); const g = beam.getContext('2d'); g.scale(k, k); paintBeam(g) }

    // The light on the ground, and on whatever stops it.
    if (!red.gone) {
      ctx.globalCompositeOperation = 'lighter'
      const x = (red.at + red.rock) * 100 + 187
      for (const n of [0, 1]) { const far = Math.min(look.reach[n], BEAM); if (far > 1) ctx.drawImage(beam, 0, n * beam.height / 2, far * k, beam.height / 2, x, row * 100 + n * 50, far, 50) }
      ctx.globalCompositeOperation = 'source-over'
    }
    if (s.picked != null && !s.won) {
      const c = cars[s.picked], at = s.spots[s.picked], [low, high] = room(list, s.spots, s.picked)
      ctx.strokeStyle = '#ffd27a'; ctx.fillStyle = 'rgba(255,205,110,0.13)'; ctx.lineWidth = Math.max(3, 2 * view.dot); ctx.setLineDash([11, 8])
      for (let p = low; p < high + c.long; p++) if (p < at || p >= at + c.long) { const [x, y] = c.across ? [p, c.line] : [c.line, p]; ctx.beginPath(); ctx.roundRect(x * 100 + 15, y * 100 + 15, 70, 70, 13); ctx.fill(); ctx.stroke() }
      ctx.setLineDash([])
    }

    feel.before(ctx, view)
    cars.forEach((c, i) => {
      if (c.gone) return
      const a = c.at + c.rock + c.long / 2, { turn } = s.looks[i]
      if (c.across) drawCar(ctx, stamp, s.looks[i], a * 100, c.line * 100 + 50, turn, i + 1)
      else drawCar(ctx, stamp, s.looks[i], c.line * 100 + 50, a * 100, turn, i + 1)
    })
    cars.forEach((c, i) => { if (!c.gone) lamps(c, i) })
    if (!red.gone) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'
      for (const n of [0, 1]) if (look.reach[n] < 620) {
        const x = (red.at + red.rock) * 100 + 187 + look.reach[n], y = row * 100 + (n ? 74 : 26), much = 0.62 * (1 - look.reach[n] / 720), lit = ctx.createRadialGradient(x - 4, y, 2, x - 4, y, 34)
        lit.addColorStop(0, `rgba(255,238,200,${much})`); lit.addColorStop(1, 'rgba(255,238,200,0)'); ctx.fillStyle = lit; ctx.fillRect(x, y - 24, 34, 48)
      }
      ctx.restore()
    }
    if (hover >= 0 && hover !== null && cars[hover] && !drag && s.picked !== hover) ring(cars[hover], 'rgba(255,255,255,0.4)', 2)
    if (s.cursor != null && s.cursor !== s.picked) ring(cars[s.cursor], 'rgba(255,255,255,0.75)', 2.6)
    if (s.picked != null) { ring(cars[s.picked], 'rgba(255,214,130,0.3)', 8); ring(cars[s.picked], '#fff4d8', 3) }
    if (s.nudge != null && look.nudge) { const t = calm.matches ? 0 : 1 - look.nudge; ctx.globalAlpha = Math.min(1, look.nudge * 2.4); ring(cars[s.nudge], '#ffc65a', 4, Math.abs(Math.sin(t * 9)) * 3); ctx.globalAlpha = 1 }
    drawBoom(ctx, plan, look.boom * look.boom * (3 - 2 * look.boom))
    feel.after(ctx)
    if (look.dip) { ctx.fillStyle = `rgba(4,6,14,${look.dip * 0.72})`; ctx.fillRect(0, 0, LOT, LOT) }
  }

  // A quick drag is a fling to the browser, which then swallows the next tap
  // anywhere on the page. The pointer events still come through.
  const still = (e) => { if (e.cancelable) e.preventDefault() }
  const leave = () => { if (hover !== null && !drag) { hover = null; wake() } }
  const heard = [['pointerdown', press], ['pointermove', pull], ['pointerup', let_go], ['pointercancel', let_go], ['pointerleave', leave]]
  heard.forEach(([what, does]) => canvas.addEventListener(what, does))
  canvas.addEventListener('touchstart', still, { passive: false })
  places()
  return {
    show,
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([what, does]) => canvas.removeEventListener(what, does)); canvas.removeEventListener('touchstart', still) },
  }
}
