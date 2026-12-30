// The board: it draws the level, takes the pen and rides. React only tells it
// what there is (`now()`, read anew every frame) and hears what happened.
//
//   const board = makeBoard(canvas, () => props)
//   board.send() · board.stop() · board.show() · board.home() · board.close()
//
// now(): { level, strokes, tool, kind, valley, how, night, look, paused, still,
//          guide, hint, trail, onDraw(raw, reach), onRub(at, r, first), onEvent(event), onEnd(result) }
import stageCanvas from '../../../components/arcade/stageCanvas'
import makeBackdrop, { snowfall } from './backdrop'
import { H, TICK, W, createRide, endsOf, placeOf, solve } from './ride'
import { makeBits, makeRider } from './rider'
import { curve, lay, lengthOf } from './strokes'
import { rideValley, valleyOf } from './valley'
import { drawBehind, drawDots, drawFlag, drawGround, drawLines, drawMist, drawRing, drawStars, drawStart, drawThings, drawTrail } from './world'

const STEP = 1000 / 60
const mix = (a, b, t) => a + (b - a) * t
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export default function makeBoard(canvas, now) {
  const ctx = canvas.getContext('2d')
  const view = stageCanvas(canvas, W, H, { box: [8, -14, W - 16, H + 10], up: 0.56, redraw: () => frame(0, 0) })
  const backdrop = makeBackdrop(), rider = makeRider(), bits = makeBits()
  const mid = () => [(view.left + view.right) / 2, (view.top + view.bottom) / 2]
  const s = {
    ride: null, was: null, phase: 'draw', wait: 0, demo: null, way: [], shake: 0, cheer: 0, lead: 0,
    cam: null, pan: null, raw: null, pen: null, hover: null, rubbing: false, sky: 0, world: null, last: 0, due: 0, clock: 0,
  }
  const small = () => view.dot > 1.25
  const rest = () => { const [x, y] = mid(); return now().valley ? { x: 120 + (view.w / 2 - 70) / valleyZoom(), y: 100 + view.h * 0.16 / valleyZoom(), z: valleyZoom() } : { x, y, z: 1 } }
  const valleyZoom = () => (small() ? 0.92 : 0.74)
  s.cam = rest()

  const dot = () => view.dot / s.cam.z
  const reach = () => clamp(22 * dot(), 15, 27)
  const at = (e) => { const [x, y] = view.at(e), [cx, cy] = mid(); return [s.cam.x + (x - cx) / s.cam.z, s.cam.y + (y - cy) / s.cam.z] }
  const bell = (event) => now().onEvent?.(event)

  /* ── The ride ────────────────────────────────────── */

  const begin = (strokes) => {
    const p = now()
    s.world = p.valley ? valleyOf(strokes) : p.level
    s.ride = p.valley ? rideValley(strokes, p.how) : createRide(p.level, strokes)
    s.was = { x: s.ride.x, y: s.ride.y }
    s.way = []; s.wait = 0; s.cheer = 0; s.raw = null; s.pan = null
    bits.clear(); rider.reset()
    s.phase = 'ride'
    if (p.valley && !p.still) { const r = rest(); if (Math.abs(s.cam.x - r.x) > 900) s.cam = { ...r } }
  }
  const over = () => { s.ride = null; s.phase = 'draw'; s.demo = null; bits.clear() }

  const step = () => {
    const p = now(), { ride } = s
    if (s.phase === 'show') {
      s.demo.t += 1
      if (s.demo.t >= s.demo.long) begin(s.demo.strokes)
      return
    }
    bits.step()
    s.shake *= 0.86
    if (!ride) return
    s.was = { x: ride.x, y: ride.y, ux: ride.ux, uy: ride.uy }
    ride.step()
    if (ride.state !== 'crash') rider.step(ride)
    if (ride.state === 'ride') { if (!p.still) bits.spray(ride, p.night); if (ride.ticks % 2) s.way.push([ride.x + ride.ux * 12, ride.y + ride.uy * 12]) }
    for (const e of ride.events) {
      if (e.type === 'land') { rider.land(e.hard); if (!p.still) bits.puff(e.x, e.y, e.hard, p.night) }
      if (e.type === 'star' && !p.still) bits.sparks(e.x, e.y)
      if (e.type === 'crash') { s.way.push([ride.x, ride.y - 6]); if (!p.still) { s.shake = e.why === 'fell' || e.why === 'slow' || e.why === 'out' ? 0 : 5; if (s.shake) bits.puff(e.x, e.y, 1, p.night) } }
      if (e.type === 'finish' && !p.still) bits.paper(...s.world.flag)
      bell({ ...e, speed: Math.sqrt(ride.vx ** 2 + ride.vy ** 2), stars: ride.stars.filter(Boolean).length, shown: !!s.demo })
    }
    if (ride.state === 'ride') { if (ride.ticks % 7 === 0) bell({ type: 'slide', on: !!ride.on, speed: Math.abs(ride.v) || 0, best: ride.best }) } else {
      s.wait++
      if (ride.state === 'done') s.cheer = Math.min(1, s.cheer + 0.08)
      if (s.wait === (ride.state === 'done' ? 62 : 66)) {
        const out = { state: ride.state, ride, level: s.world, stars: ride.stars.filter(Boolean).length, best: Math.floor(ride.best), shown: !!s.demo, way: s.demo ? null : s.way }
        const stay = ride.state === 'done' && !s.demo
        if (!stay) over(); else s.phase = 'done'
        p.onEnd?.(out)
      }
    }
  }

  /* ── The picture ─────────────────────────────────── */

  const aim = (seconds) => {
    const p = now(), c = s.cam, r = rest()
    if (s.ride && !p.still) {
      const { ride } = s, [cx, cy] = mid(), man = ride.state === 'crash' ? ride.body[0] : ride
      let x, y, z, k
      if (p.valley) { z = r.z; x = man.x + clamp(ride.vx * 0.32, -170, 170); y = man.y + clamp(ride.vy * 0.2, -90, 90); k = 1 - Math.exp(-seconds * (2 + p.how.cameraLerp * 30)) } else {
        z = small() ? 1.42 : 1.2
        const hw = view.w / 2 / z, hh = view.h / 2 / z
        x = clamp(man.x + ride.vx * 0.22, cx - view.w / 2 + hw, cx + view.w / 2 - hw)
        y = clamp(man.y - 10 + ride.vy * 0.12, cy - view.h / 2 + hh, cy + view.h / 2 - hh)
        k = 1 - Math.exp(-seconds * 3)
      }
      c.x = mix(c.x, x, k); c.y = mix(c.y, y, k); c.z = mix(c.z, z, k)
    } else if (s.ride && p.valley) { c.x = s.ride.x; c.y = s.ride.y; c.z = r.z } else if (!p.valley || s.homing) {
      const k = p.still ? 1 : 1 - Math.exp(-seconds * 7)
      c.x = mix(c.x, r.x, k); c.y = mix(c.y, r.y, k); c.z = mix(c.z, r.z, k)
      if (Math.abs(c.x - r.x) + Math.abs(c.y - r.y) < 0.4) { Object.assign(c, r); s.homing = false }
    } else c.z = r.z
    // Near the edge the valley moves along with the pen.
    if (p.valley && s.raw && s.tip) {
      const [vx, vy] = s.tip, room = Math.min(view.w, view.h) * 0.2, go = 420 * seconds / c.z
      const dx = vx > view.right - room ? (vx - view.right + room) / room : vx < view.left + room ? (vx - view.left - room) / room : 0
      const dy = vy > view.bottom - room ? (vy - view.bottom + room) / room : vy < view.top + room ? (vy - view.top - room) / room : 0
      if (dx || dy) { c.x += clamp(dx, -1, 1) * go; c.y += clamp(dy, -1, 1) * go; const [cx, cy] = mid(); add([c.x + (vx - cx) / c.z, c.y + (vy - cy) / c.z]) }
    }
  }

  function frame(seconds, part) {
    const p = now()
    if (!p) return
    aim(seconds)
    const time = p.still ? 0.6 : s.clock, { level, valley, look, night } = p, { cam, ride } = s, [cx, cy] = mid(), d = dot()
    const world = valley ? (ride ? s.world : valleyOf(p.strokes)) : level
    if (ride && !p.paused && !p.still) s.sky += seconds
    ctx.save()
    const calm = !ride && Math.abs(cam.z - rest().z) < 0.002 && (valley ? !s.pan && !s.raw && !s.homing : true)
    backdrop.draw(ctx, canvas, view, look, night, { x: cam.x - (valley ? 0 : cx), y: cam.y - (valley ? 0 : cy) }, s.sky, { level: !valley, calm })

    ctx.translate(cx, cy); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y)
    if (s.shake > 0.3) { ctx.translate(Math.sin(s.clock * 71) * s.shake * 0.5, Math.cos(s.clock * 83) * s.shake * 0.5) }
    const hand = s.phase === 'show' ? s.demo : null
    const strokes = hand ? hand.upTo() : s.demo ? s.demo.strokes : p.strokes

    // the hammer eases back to its beginning when he sets off
    const beat = ride ? ride.time : p.still ? 0 : s.clock * 60 * TICK
    if (!ride) s.lead = beat
    const clock = ride && level?.movers && ride.time < 0.4 ? mix(nearest(s.lead, level.movers[0].every), ride.time, Math.min(1, ride.time / 0.4)) : beat

    if (!valley) drawBehind(ctx, level, look, { time, night, dot: d, calm: p.still })
    const waiting = !ride && !hand && !p.strokes.length && !s.raw
    drawStart(ctx, world, look, time, waiting, d)
    if (!valley) { drawGround(ctx, level, look, night, ride) }
    if (p.guide && !ride && !hand) p.guide.forEach((g) => drawDots(ctx, curve(g.pts), { fast: '#ff7a5c', bounce: '#b89aff', slow: '#5ade98' }[g.kind] || '#ffd257', time, d))
    if (p.hint && waiting) drawDots(ctx, p.hint, '#ffd257', time, d)
    drawLines(ctx, strokes, look, { night, dot: d })
    if (!ride && !hand && p.trail) drawTrail(ctx, p.trail, night, d)
    if (!valley) { drawThings(ctx, level, look, { time, clock, ride }); drawStars(ctx, level.stars || [], ride?.stars, time, d) }
    if (world.flag) drawFlag(ctx, world.flag, time, ride?.state === 'done', d, !valley && world.flag[0] > 588)

    // the line that is being drawn, as it will lie
    if (s.raw && s.raw.length > 1) {
      const live = lay(s.raw, placed(p)), last = s.raw[s.raw.length - 1]
      drawLines(ctx, live.strokes, look, { night, dot: d })
      tell(live, p.kind)
      p.onInk?.(live.strokes.reduce((n, x) => n + lengthOf(curve(x.pts)), 0))
      for (const e of endsOf(world, p.strokes)) if (Math.hypot(e[0] - last[0], e[1] - last[1]) < reach()) drawRing(ctx, e, time, d * 0.8)
    } else if (!ride && !hand && s.hover && p.tool === 'draw') {
      const e = endsOf(world, p.strokes).find((q) => Math.hypot(q[0] - s.hover[0], q[1] - s.hover[1]) < reach())
      if (e && !waiting) drawRing(ctx, e, time, d * 0.8)
    }

    const size = clamp(d * 0.8, 1, 1.3)
    if (!ride || hand) {
      // he waits on the ramp
      const { start: [x, y], left } = world, k = left ? 1 : -1, l = Math.sqrt(46 * 46 + 225)
      rider.draw(ctx, { x: x + k * 28.5, y: y - 9.3, ux: left ? -15 / l : 15 / l, uy: -46 / l, face: left ? -1 : 1, vx: 0, vy: 0 }, size)
      if (!s.waitFace || s.waitFace !== world) { s.waitFace = world; rider.reset(); if (left) rider.step({ x, y, ux: 0, uy: -1, vx: 0, vy: 0, face: -1 }) }
    } else if (ride.state === 'crash') rider.drawFall(ctx, ride.body, size)
    else {
      const x = mix(s.was.x, ride.x, part), y = mix(s.was.y, ride.y, part)
      if (!ride.on) shadow(ride, x, size, night)
      rider.draw(ctx, { ...ride, x, y }, size, s.cheer)
    }
    bits.draw(ctx)
    if (hand) pencil(ctx, hand.tip(), d)
    else if (p.hint && waiting && !p.still && !s.pen) { const t = (time * 0.32) % 1.25; if (t < 1) pencil(ctx, along(p.hint, 1 - (1 - t) ** 2), d) }
    if (s.pen && !ride && !hand) pencil(ctx, s.pen.at, d, !s.pen.down)
    if (p.tool === 'erase' && s.hover && !ride && !hand) { ctx.lineWidth = 2 * d; for (const [c, r] of [['rgba(8,18,44,0.75)', 0], ['#ffffff', 2 * d]]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(s.hover[0], s.hover[1], 13 * d - r, 0, Math.PI * 2); ctx.stroke() } }
    if (!valley) drawMist(ctx, view, look)
    ctx.restore()
    if (!p.still) snowfall(ctx, view, { x: cam.x - cx, y: cam.y - cy }, s.clock, night)
  }

  const nearest = (t, every) => { const p = t % every; return p > every / 2 ? p - every : p }
  const along = (pts, t) => { const want = lengthOf(pts) * t; let n = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (n + l >= want) { const k = (want - n) / (l || 1); return [mix(pts[i - 1][0], pts[i][0], k), mix(pts[i - 1][1], pts[i][1], k)] } n += l } return pts[pts.length - 1] }
  const shadow = (ride, x, size, night) => {
    const y = ride.floor(x)
    if (y === null) return
    const far = clamp((y - ride.y) / 150, 0, 1)
    ctx.fillStyle = night ? `rgba(2,6,22,${0.5 * (1 - far)})` : `rgba(24,48,92,${0.32 * (1 - far)})`
    ctx.beginPath(); ctx.ellipse(x, y - 1, (15 + far * 7) * size, 2.6 * size, 0, 0, Math.PI * 2); ctx.fill()
  }
  const pencil = (g, [x, y], d, up) => {
    const k = 1.15 * Math.max(0.8, d * 0.9)
    g.save(); g.translate(x, y - (up ? 5 * k : 0)); g.rotate(0.62); g.scale(k, k); g.lineJoin = 'round'
    g.strokeStyle = 'rgba(8,18,44,0.9)'; g.lineWidth = 3.4
    const body = new Path2D('M0 0L-4.6 -10V-34H4.6V-10Z')
    g.stroke(body); g.fillStyle = '#ffc93c'; g.fill(body)
    g.fillStyle = '#ffe7b8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-4.6, -10); g.lineTo(4.6, -10); g.fill()
    g.fillStyle = '#23304f'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-1.7, -3.7); g.lineTo(1.7, -3.7); g.fill()
    g.fillStyle = '#f0483a'; g.fillRect(-4.6, -34, 9.2, 5); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(-2.6, -28.5, 2, 18)
    g.restore()
  }

  /* ── The pen ─────────────────────────────────────── */

  const placed = (p) => placeOf(p.valley ? { start: valleyOf([]).start, ground: [], lines: { fast: Infinity, bounce: Infinity, slow: Infinity } } : p.level, p.strokes, p.kind, reach())
  const add = (q) => { const l = s.raw[s.raw.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1.2) s.raw.push(q) }
  // Once for each stroke: the ink is gone, or the warm air has melted a piece.
  const tell = ({ empty, melted }, kind) => {
    if (empty && !s.dry) { s.dry = true; bell({ type: 'dry', kind }) }
    if (melted && !s.melted) { s.melted = true; bell({ type: 'melt' }) }
  }
  const finish = () => {
    const { raw } = s
    s.raw = null
    if (!raw) return
    const out = lay(raw, placed(now()))
    tell(out, now().kind)
    s.dry = s.melted = false
    if (out.strokes.length) now().onDraw(out.strokes, out)
    now().onInk?.(0)
  }
  const free = () => !s.ride && s.phase === 'draw'
  const fingers = new Map()

  const down = (e) => {
    if (e.button > 0) return
    fingers.set(e.pointerId, view.at(e))
    try { canvas.setPointerCapture(e.pointerId) } catch { /* the finger is already gone */ }
    const p = now()
    if (!free() || p.closed) return
    s.pen = null
    // The picture may still be easing back from the last ride: the pen does not wait for it.
    if (!p.valley) s.cam = rest()
    if (fingers.size > 1) { s.raw = null; if (p.valley) s.pan = { two: true, from: middle(), cam: { ...s.cam } }; return }
    const q = at(e)
    s.hover = q; s.tip = view.at(e)
    if (p.tool === 'erase') { s.rubbing = true; p.onRub(q, 13 * dot(), true) }
    else if (p.tool === 'move') s.pan = { from: view.at(e), cam: { ...s.cam } }
    else { s.raw = [q]; s.homing = s.dry = s.melted = false; bell({ type: 'pen' }) }
  }
  const middle = () => { const l = [...fingers.values()]; return [l.reduce((n, q) => n + q[0], 0) / l.length, l.reduce((n, q) => n + q[1], 0) / l.length] }
  const move = (e) => {
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, view.at(e))
    const p = now()
    s.hover = e.pointerType === 'touch' && !fingers.size ? null : at(e); s.tip = view.at(e)
    if (s.pan) { const [x, y] = s.pan.two ? middle() : view.at(e); s.homing = false; s.cam.x = s.pan.cam.x - (x - s.pan.from[0]) / s.cam.z; s.cam.y = s.pan.cam.y - (y - s.pan.from[1]) / s.cam.z; return }
    if (s.rubbing) return p.onRub(s.hover, 13 * dot(), false)
    if (s.raw) for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) add(at(c))
  }
  const up = (e) => {
    fingers.delete(e.pointerId)
    if (e.pointerType === 'touch') s.hover = null
    if (!fingers.size || !s.pan?.two) s.pan = null
    s.rubbing = false
    if (e.type === 'pointercancel') { s.raw = null; now().onInk?.(0); return }
    if (s.raw) finish()
  }
  const out = () => { if (!fingers.size) s.hover = null }
  const wheel = (e) => { if (!now().valley || !free()) return; e.preventDefault(); s.homing = false; s.cam.x += e.deltaX * dot() + (e.shiftKey ? e.deltaY * dot() : 0); if (!e.shiftKey) s.cam.y += e.deltaY * dot() }
  // With the keys: arrows move the pencil, Enter sets it down and takes it up.
  const key = (e) => {
    const p = now()
    if (!free() || p.closed) return
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (dir) {
      e.preventDefault()
      const by = e.shiftKey ? 3 : 10
      if (p.tool === 'move') { s.homing = false; s.cam.x += dir[0] * by * 4; s.cam.y += dir[1] * by * 4; return }
      const world = p.valley ? valleyOf(p.strokes) : p.level
      s.pen ??= { at: [...world.start], down: false }
      const q = [s.pen.at[0] + dir[0] * by, s.pen.at[1] + dir[1] * by]
      if (!p.valley) { q[0] = clamp(q[0], 0, W); q[1] = clamp(q[1], 0, H) } else { s.cam.x = q[0]; s.cam.y = q[1] }
      s.pen.at = q
      if (p.tool === 'erase') { if (s.pen.down) p.onRub(q, 13, false) } else if (s.raw) add(q)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const world = p.valley ? valleyOf(p.strokes) : p.level
      s.pen ??= { at: [...world.start], down: false }
      s.pen.down = !s.pen.down
      if (p.tool === 'erase') { if (s.pen.down) p.onRub(s.pen.at, 13, true) } else if (s.pen.down) s.raw = [[...s.pen.at]]; else finish()
      bell({ type: 'pen', keys: s.pen.down ? 'down' : 'up' })
    } else if (e.key === 'Escape' && s.raw) { s.raw = null; s.pen.down = false; p.onInk?.(0) }
  }
  const blur = () => { if (s.pen) { if (s.raw) finish(); s.pen = null } }
  const quiet = (e) => e.preventDefault()
  const heard = [
    // A quick stroke counts as a swipe, and Chrome then swallows a tap right after
    // it: the first press on "Send the rider" got lost.
    ['touchstart', quiet, { passive: false }], ['contextmenu', quiet],
    ['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['pointerleave', out], ['wheel', wheel, { passive: false }], ['keydown', key], ['blur', blur],
  ]
  heard.forEach(([name, f, o]) => canvas.addEventListener(name, f, o))

  /* ── The clock ───────────────────────────────────── */

  let raf = 0
  const loop = (t) => {
    raf = requestAnimationFrame(loop)
    const gap = s.last ? Math.min(100, t - s.last) : STEP
    s.last = t
    const p = now()
    let part = 1
    if (p.paused) s.due = 0
    else {
      s.clock += gap / 1000
      // A 60 Hz screen gets one step a picture; others the place between two steps.
      if (Math.abs(gap - STEP) < 2 && s.due < 0.01) step()
      else {
        s.due += Math.min(gap, STEP * 4)
        while (s.due >= STEP) { step(); s.due -= STEP }
        part = s.ride ? s.due / STEP : 1
        if (s.due < 0.8) s.due = 0
      }
    }
    frame(gap / 1000, part)
  }
  raf = requestAnimationFrame(loop)

  return {
    send() { if (s.phase === 'draw') begin(now().strokes) },
    stop() { over() },
    home() { s.homing = true },
    riding: () => s.phase !== 'draw',
    // Draws one solution as a hand would, then rides it.
    show() {
      const { level } = now(), strokes = solve(level), lines = strokes.map((x) => curve(x.pts)), all = lines.reduce((n, l) => n + lengthOf(l), 0)
      over()
      const long = now().still ? 1 : Math.round(clamp(all / 7, 60, 150))
      s.demo = {
        strokes, t: 0, long,
        upTo() { let rest = (all * Math.min(1, this.t / (long - 12))) ; const o = []; lines.forEach((l, i) => { const n = lengthOf(l); if (rest <= 4) return; if (rest >= n) o.push(strokes[i]); else { const cut = []; let k = 0; for (let j = 0; j < l.length; j++) { if (j) k += Math.hypot(l[j][0] - l[j - 1][0], l[j][1] - l[j - 1][1]); if (k > rest) break; cut.push(l[j]) } if (cut.length > 1) o.push({ kind: strokes[i].kind, pts: cut }) } rest -= n }); return o },
        tip() { let rest = all * Math.min(1, this.t / (long - 12)); for (const l of lines) { const n = lengthOf(l); if (rest <= n) return along(l, rest / n); rest -= n } const l = lines[lines.length - 1]; return l[l.length - 1] },
      }
      s.phase = 'show'
    },
    reset() { over(); s.pen = null; s.raw = null; s.cam = rest(); s.homing = false },
    view, // for the tests
    toScreen([x, y]) { const [cx, cy] = mid(), r = canvas.getBoundingClientRect(); return [r.left + ((x - s.cam.x) * s.cam.z + cx - view.left) / view.dot, r.top + ((y - s.cam.y) * s.cam.z + cy - view.top) / view.dot] },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([name, f, o]) => canvas.removeEventListener(name, f, o)) },
  }
}
