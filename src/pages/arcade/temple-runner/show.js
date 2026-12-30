// The picture of a run: takes what the rules say and moves the world, the
// figure, the light and the camera. The runner stays at the origin and looks
// towards -z; the land moves and turns under it.
//
//   const show = await makeShow(canvas, { id, calm, frame, onLost, onCall })
//                              onCall: what is heard in the scene (chase.js), and 'drop' and 'below' in a fall
//   show.fresh(run)            a new run, not started yet
//   show.begin({ swing })      it starts
//   show.draw(run, dt, lead, cfg, best)   lead: seconds since the last step of the
//                              rules, best: how many z it is to the old best, or null
//   show.figureOnScreen()      { x, y, tall } in CSS pixels
//   show.petals()              thrown into the picture from both sides
//   show.event(e, run)         one thing that happened (run.js)
//   show.over                  the last scene of this run has been seen
import { Vector3 } from 'three'
import makeStage from '../../../components/arcade/runner/stage'
import makeCast from '../../../components/arcade/runner/castView'
import { CALM_CARD, HITS, slowly } from '../../../components/arcade/runner/hits'
import makeLook, { HOLES } from './look'
import makeBits from './bits'
import makeChase from './chase'
import makeSpots from './glow'
import makeSky from './sky'
import makeWorld, { HOLE } from './world'
import { HANG } from './things'
import { JUMP_S, SLIDE_S, TURN_ROLL, TURN_Z } from './run'
import { behind, topple } from './view'
import { ARC, HALF, METRE, ROUND, laneX } from './way'

const UP = 0.92 // metres for one unit of height in the rules
const corner3 = new Vector3()
const ease = (t) => t * t * (3 - 2 * t)
const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const pause = () => new Promise((r) => { setTimeout(r, 0) })

// Past a corner: metres to the edge, and how long they hang over nothing.
const EDGE = ROUND + HALF - 0.6, HANGS = 0.24
const CHARM = { magnet: ['#ffb02e', '#ffe08a', '#ffcf6a'], shield: ['#3fc48e', '#b8f5d8', '#7fe3b0'] }
const MARKS = 8 // spots of light for each charm on the path

export default async function makeShow(canvas, { id, calm, frame, onLost, onCall }) {
  const stage = makeStage(canvas, { fov: 58, far: 300, onFrame: (dt, now) => frame(dt, now), onLost })
  if (!stage) return null
  const look = makeLook()
  await pause()
  const sky = makeSky(look)
  await pause()
  const world = makeWorld(look)
  await pause()
  const { sun, sky: air } = stage.light({ reach: 15 })
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 20, bottom: -15, near: 1, far: 70 })
  sun.shadow.camera.updateProjectionMatrix()
  stage.scene.add(sky, world.group)
  const cast = makeCast(stage, { id })
  await pause()
  const chase = makeChase(look, { onCall })
  stage.scene.add(chase.root)
  const bits = makeBits(look)
  const marks = makeSpots(look, MARKS * 3 + 6)
  world.group.add(bits.mesh, marks.mesh)

  const pose = { move: 'run', speed: 0, t: 0, lean: 0, turn: 0, powers: {}, hit: {}, scare: 0 }
  const shaken = {}, cam = { x: 0, y: 3.2, z: 5.5, tx: 0, ty: 1, tz: -7, fov: 58 }
  const p = { x: 0, z: 0, turn: 0 }, ahead = { x: 0, z: 0, turn: 0 }
  let s = 0, high = 0, heading = 0, x = 0, vx = 0, dip = 0, wide = 0, landed = 9, jumped = 0, slid = 0
  let waiting = [], live = [], corner = null, end = null, pull = 0, side = 1, ribbon = 0
  let now = 0, kick = 0, fright = 0, hurt = 'stub'
  let pieces = [], swings = [], flights = [], charms = [null, null, null], span = null, puff = 0, told = 0, dressed = null

  // Thrown up in front of the camera, but left lying on the land.
  const here = { x: 0, z: 0, turn: 0 }, spotOn = { x: 0, z: 0 }
  const onLand = (sx, sz) => {
    const cos = Math.cos(heading), sin = Math.sin(heading)
    spotOn.x = sx * cos + sz * sin + here.x
    spotOn.z = -sx * sin + sz * cos + here.z
    return spotOn
  }
  const throwAt = (sx, y, sz, how) => {
    if (calm()) return
    const at = onLand(sx, sz)
    bits.burst(at.x, y, at.z, how)
  }
  // Pieces that fly, bounce once and are gone: { pool, i } of something in world.js.
  const fling = (piece) => { pieces.push({ turn: 0, tilt: 0, roll: 0, t: 0, life: 0.9, size: 1, fall: 14, ...piece }) }
  const LEAFY = { pool: 'sprig', fall: 5, up: 0.8, life: 1 }
  const clear = (lane) => (lane === 1 ? -chase.side : lane > 1 ? -1 : 1) // the side with room, away from the monkey
  const chips = (at, y, many, push, { pool = 'chip', fall = 14, up = 2.6, life = 0.75 } = {}) => {
    if (calm()) return
    for (let k = 0; k < many; k++) {
      const a = (k / many) * 6.28 + now * 7, v = 2.2 + ((k * 7) % 5) * 0.55, size = (0.7 + ((k * 3) % 4) * 0.3) * (pool === 'chip' ? 1 : 0.7)
      const high = pool === 'chip' ? y : y + ((k * 5) % 7) * 0.17, off = pool === 'chip' ? 0 : 0.5
      const px = at.x + Math.cos(a) * off, pz = at.z + Math.sin(a) * off
      fling({ pool, fall, i: world.put(pool, px, high, pz, a, size), x: px, y: high, z: pz, vx: Math.cos(a) * v + push.x, vy: up + ((k * 5) % 4) * 0.7, vz: Math.sin(a) * v + push.z, turn: a, spin: (pool === 'chip' ? 9 : 4) + (k % 6), life: life + (k % 3) * 0.15, size })
    }
  }
  const onward = ({ turn }) => ({ x: -Math.sin(turn) * 3, z: -Math.cos(turn) * 3 }) // a little with the runner
  const fly = (dt) => {
    for (let k = pieces.length - 1; k >= 0; k--) {
      const f = pieces[k]
      f.t += dt
      if (f.t > f.life) { world.take(f.pool, f.i); pieces.splice(k, 1); continue }
      f.vy -= f.fall * dt
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt
      if (f.y < 0.08 && f.vy < 0) { f.y = 0.08; f.vy *= -0.38; f.vx *= 0.6; f.vz *= 0.6; f.spin *= 0.5 }
      f.tilt += f.spin * dt; f.roll += f.spin * 0.6 * dt
      const { size } = f
      f.size = size * Math.min(1, (f.life - f.t) / 0.25)
      world.place(f.pool, f.i, f)
      f.size = size
    }
    for (let k = swings.length - 1; k >= 0; k--) {
      const w = swings[k]
      w.t += dt
      if (w.t > 2.4) { swings.splice(k, 1); continue }
      const { off, up, lean } = topple(w.t, w.away), cos = Math.cos(lean), sin = Math.sin(lean), over = off + w.away * HANG * sin
      const swing = w.far * Math.exp(-1.7 * w.t) * Math.sin(w.t * 6.5 + 0.35)
      world.place('vineGate', w.i, { x: w.x + off * Math.cos(w.turn), y: up, z: w.z - off * Math.sin(w.turn), turn: w.turn, roll: -w.away * lean })
      if (w.v >= 0) world.place('vines', w.v, { x: w.x + over * Math.cos(w.turn), y: up + HANG * cos, z: w.z - over * Math.sin(w.turn), turn: w.turn, tilt: swing * cos, roll: -w.away * lean })
    }
    // gold on its way to the magnet
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k], e = Math.min(1, (f.t += dt) / f.long), at = onLand(x, -0.1), to = e * e
      if (e === 1) { world.take(f.pool, f.i); flights.splice(k, 1); throwAt(x, 1, -0.3, f.pool === 'gem' ? GEM : COIN); continue }
      world.place(f.pool, f.i, { x: f.x + (at.x - f.x) * to, y: f.y + (1 + high - f.y) * to + Math.sin(e * Math.PI) * 0.35, z: f.z + (at.z - f.z) * to, turn: f.turn, size: 1 - to * 0.45 })
    }
  }
  const COIN = { color: ['#ffd75e', '#fff3c4'], add: 1.2, n: 5, size: 0.2, life: 0.38, up: 1.8, speed: 1.9, fall: 4 }
  const GEM = { color: ['#e05cff', '#f7c4ff', '#ffffff'], add: 1.2, n: 22, size: 0.3, life: 0.8, up: 3, speed: 3.6, fall: 5 }
  const LEAVES = { color: ['#6fb04a', '#ff6f4e', '#ff9070'], add: 2, n: 14, size: 0.1, life: 1, speed: 2.8, up: 2.2, fall: 3 }
  const STONE = { color: ['#4d6a8f', '#33486b', '#7f9bb8'], add: 2, n: 14, size: 0.2, life: 0.8, speed: 4, up: 3.4, fall: 11 }
  const JADE = { color: CHARM.shield, add: 2, n: 18, size: 0.17, life: 0.7, speed: 4.4, up: 2.6, fall: 5 }

  // What helps can be seen from far: a haze of its colour, a light on the
  // ground, and fireflies or splinters of jade round it.
  const markCharms = () => {
    charms.forEach((l, slot) => {
      const first = slot * MARKS
      if (!l) return
      if (l.gone || l.s < s - 4) { for (let k = 0; k < MARKS; k++) marks.hide(first + k); charms[slot] = null; return }
      const [deep, pale, mid] = CHARM[l.kind], beat = calm() ? 0.5 : 0.5 + 0.5 * Math.sin(now * 3 + slot)
      marks.set(first, { x: l.x, y: 1.05, z: l.z, size: 2.6 + beat * 0.3, color: mid, a: 0.5 })
      marks.set(first + 1, { x: l.x, y: 0.04, z: l.z, size: 2.5, color: deep, a: 0.95, flat: true })
      marks.set(first + 2, { x: l.x, y: 2.5, z: l.z, size: 1.5, color: pale, a: 0.2 + beat * 0.1 })
      for (let k = 3; k < MARKS; k++) {
        const a = (calm() ? 0 : now * (l.kind === 'magnet' ? 1.7 : 1.1)) + k * 1.257, r = 0.68 + 0.12 * Math.sin(now * 2.3 + k * 2)
        marks.set(first + k, { x: l.x + Math.cos(a) * r, y: 1.02 + 0.42 * Math.sin(a * 1.3 + k), z: l.z + Math.sin(a) * r, size: 0.1 + 0.05 * Math.sin(now * 6 + k * 3), color: k % 2 ? pale : deep, a: 1, add: 2 })
      }
    })
  }

  // The shield lies down over a hole and carries the runner across.
  const layBridge = (run, dt) => {
    const l = end ? null : live.find((g) => g.kind === 'gap' && g.thing.lane === run.lane && g.s - s < 3 && g.s - s > -1.5 && (g.thing.hit || (run.layers > 0 && run.height <= 0)))
    if (l && span?.l !== l) { if (span) world.take('bridge', span.i); span = { l, k: 0, i: world.put('bridge', l.x, 0.03, l.z, l.turn, 0.01) } }
    if (!span) return
    span.k = near(span.k, l ? 1 : 0, l ? 15 : 11, dt)
    if (!l && span.k < 0.03) { world.take('bridge', span.i); marks.hide(MARKS * 3); span = null; return }
    world.place('bridge', span.i, { x: span.l.x, y: 0.03, z: span.l.z, turn: span.l.turn, size: Math.max(0.01, span.k) })
    marks.set(MARKS * 3, { x: span.l.x, y: 0.06, z: span.l.z, size: 5 * span.k, color: '#8df0c4', a: 0.32, flat: true })
  }
  const PETALS = { color: ['#ff7a5c', '#ffb08a', '#ffd9a0', '#fff1d8'], add: 2, size: 0.11, life: 2.2, fall: 1.5, up: 3.4, speed: 2.6 }

  // A place by the path, seen from the runner.
  const spot = { x: 0, z: 0, turn: 0 }, seen = { x: 0, z: 0, yaw: 0 }
  const put = (at, x2) => {
    const past = end?.cause === 'corner' ? Math.max(0, at - end.s) : 0 // straight on, not round the corner
    world.way.at(at - past - (past && 0.01), x2, spot)
    if (past) { spot.x -= Math.sin(spot.turn) * past; spot.z -= Math.cos(spot.turn) * past }
    const cos = Math.cos(heading), sin = Math.sin(heading), dx = spot.x - p.x, dz = spot.z - p.z
    seen.x = dx * cos - dz * sin
    seen.z = dx * sin + dz * cos
    seen.yaw = spot.turn - heading
    return seen
  }

  const show = {
    stage, cast, look, world, chase,
    get over() { return !!end && end.real > (calm() ? CALM_CARD : HITS[end.hit].card) },
    fresh(run) {
      s = heading = x = vx = dip = wide = cam.follow = 0
      landed = 9
      waiting = []; live = []; corner = end = span = null; pull = kick = fright = puff = told = 0
      pieces = []; swings = []; flights = []; charms = [null, null, null]
      for (let i = 0; i < MARKS * 3 + 6; i++) marks.hide(i)
      pose.scare = 0
      chase.reset()
      bits.clear()
      ribbon = 0
      cast.root.visible = true
      cast.root.position.set(0, 0, 0)
      cast.root.rotation.y = 0
      world.reset(run.seed)
      look.time(1, true)
      look.u.uHoles.value.forEach((h) => { h.w = 0 })
      look.u.uTurnWay.value.w = 0
      run.events.length = 0
    },
    begin(how) { cast.start(how) },

    event(e, run) {
      const drop = (thing) => { const i = live.findIndex((l) => l.thing === thing); return i < 0 ? null : live.splice(i, 1)[0] }
      if (e.type === 'spawn') waiting.push({ kind: e.kind, thing: e.thing, s: e.at * METRE })
      else if (e.type === 'corner') { corner = { s: e.at * METRE, dir: e.dir, done: false }; world.corner(corner.s, e.dir, s) }
      else if (e.type === 'turned') { if (corner) corner.done = true; chase.thrown(1.6); throwAt(x, 0.3, -0.4, { color: ['#7dffd2', '#d9fff0'], add: 1.2, n: 10, size: 0.22, life: 0.5, up: 2, speed: 2.6 }) }
      else if (e.type === 'land') { landed = 0; dip = -0.16 }
      else if (e.type === 'jump') jumped = 0
      else if (e.type === 'slide') slid = 0
      else if (e.type === 'level') look.time(e.level)
      else if (e.type === 'coin' || e.type === 'gem') {
        const it = drop(e.thing), y = e.type === 'gem' ? 1 : 0.82 + e.thing.h * UP
        if (e.type === 'gem') chase.thrown(1.4)
        if (it && e.pulled && !calm()) flights.push({ pool: it.pool, i: it.i, x: it.x, y, z: it.z, turn: it.turn, t: 0, long: 0.26 })
        else { if (it) world.take(it.pool, it.i); throwAt(x, y, -0.2, e.type === 'gem' ? GEM : COIN) }
      } else if (e.type === 'knock') { // the rock flies aside, the vines swing and tear
        const it = drop(e.thing), away = clear(e.thing.lane) * (run.alive ? 1 : -1) // at the end not in front of the camera
        hurt = e.thing.type === 'vine' ? 'smack' : 'stub'
        pose.hit = { side: away, speed: run.pace * METRE }
        kick = 1
        if (!it) return
        if (it.kind === 'rock') {
          const cos = Math.cos(it.turn), sin = Math.sin(it.turn), on = run.alive ? 2.4 : 7, push = { x: away * cos * 3.6 - sin * on, z: -away * sin * 3.6 - cos * on } // at the end well ahead of who stops there
          fling({ pool: it.pool, i: it.i, x: it.x, y: 0.1, z: it.z, turn: it.turn, vx: push.x, vy: 4.2, vz: push.z, spin: -7, life: 1.1 })
          chips(it, 0.4, 6, push)
          throwAt(x, 0.35, -0.5, STONE)
        } else if (run.alive) { swings.push({ ...it, t: 0, away, far: calm() ? 0.5 : 1.25 }); throwAt(x, 1.3, -0.5, LEAVES); chips(it, 0.95, 10, onward(it), LEAFY)
        } else { // the monkey comes through here
          world.take(it.pool, it.i); world.take('vines', it.v)
          chips(it, 1.2, 9, onward(it)); chips(it, 0.95, 14, onward(it), LEAFY)
        }
      } else if (e.type === 'stumble') { dip = -0.3; chase.comes(run.lane)
      } else if (e.type === 'power') {
        const it = drop(e.thing)
        if (it) { world.take(it.pool, it.i); it.gone = true }
        throwAt(x, 1, -0.2, { color: CHARM[e.kind], add: 2, n: 16, size: 0.13, life: 0.8, up: 2.6, speed: 3, fall: 3 })
      } else if (e.type === 'spent') throwAt(x, 1, 0, { color: CHARM[e.kind], add: 2, n: 7, size: 0.1, life: 0.6, up: 1.4, speed: 1.6, fall: 2 })
      else if (e.type === 'saved') { // it bursts on the shield
        const it = drop(e.thing)
        cast.figure.saved?.()
        fright = 0.5; kick = 0.6
        throwAt(x, 1, -0.7, JADE)
        if (!it) return
        if (it.kind === 'rock') { world.take(it.pool, it.i); chips(it, 0.45, 11, { x: 0, z: 0 }); throwAt(x, 0.4, -0.7, { ...STONE, n: 22 }) } else {
          world.take('vines', it.v)
          swings.push({ ...it, v: -1, t: 0, away: clear(e.thing.lane), far: 0 })
          chips(it, 0.8, 26, onward(it), LEAFY)
          throwAt(x, 1.4, -0.7, { ...LEAVES, n: 22, speed: 4 })
        }
      } else if (e.type === 'carried') { fright = 0.75; cast.figure.saved?.(); throwAt(x, 0.1, -0.8, JADE)
      } else if (e.type === 'end') {
        const speed = run.pace * METRE
        end = { cause: e.cause, hit: e.hit, t: 0, real: 0, s: run.gone * METRE, speed, high: run.height * UP, side: 1, edge: Math.max(0.42, Math.min(0.6, EDGE / speed)) }
        side = e.cause === 'corner' && corner ? corner.dir : clear(run.lane)
        end.side = side
        pose.hit = { side: e.cause === 'monkey' ? side : -side, speed, edge: end.edge, hang: HANGS } // they turn towards the camera
        kick = e.cause === 'monkey' ? 1 : 0.4
        if (e.cause === 'gap') throwAt(x, 0.2, -0.6, { color: ['#d9c79c', '#c3ab7c', '#e8dcb8'], n: 9, size: 0.4, life: 0.6, speed: 3, up: 1.4, wide: 0.7 }) // little: the face is to be seen
      }
    },

    petals() {
      const { camera } = stage
      for (const to of [-1, 1]) {
        if (!end) { throwAt(to * 2.4, 0.4, -3, { ...PETALS, n: 26 }); continue }
        corner3.set(to * (stage.size.tall ? 0.7 : 1.5), -0.7, -3.2).applyMatrix4(camera.matrixWorld)
        throwAt(corner3.x, corner3.y, corner3.z, { ...PETALS, n: 40, up: 4.4, speed: 1.8 })
      }
    },
    figureOnScreen() {
      const { camera, size } = stage, high = cast.figure.height, r = cast.root.position
      corner3.set(r.x, r.y + high * 0.55, r.z).project(camera)
      const x2 = (corner3.x * 0.5 + 0.5) * size.w, y2 = (0.5 - corner3.y * 0.5) * size.h
      corner3.set(r.x, r.y, r.z).project(camera)
      return { x: x2, y: y2, tall: Math.min(size.h * 0.4, Math.abs((0.5 - corner3.y * 0.5) * size.h - y2) / 0.55) }
    },

    draw(run, dt, lead, cfg, best = null) {
      const still = calm(), running = !cast.choosing, real = dt
      now += real
      // The moment of the hit is slow, past a corner that in which they see it.
      if (end) { end.real += real; dt *= slowly(end.real - (end.cause === 'corner' ? end.edge : 0), still) }
      // After the end the picture goes on for a moment by itself.
      let speed = running ? run.pace * METRE : 0, ahead2 = 0, falls = 0
      high = 0
      if (end) {
        end.t += dt
        const { t, cause, edge } = end, out = t - edge
        const since = cause === 'gap' ? t - 0.14 : cause === 'corner' ? out - HANGS : -1
        falls = since > 0 ? since * since * (still ? 5 : 9) : 0
        high = cause === 'monkey' ? Math.max(0, end.high * (1 - t * 3.5)) : -falls
        speed = cause === 'corner' && out < 0 ? end.speed : 0
        if (cause === 'corner') { // brakes, and is over the edge all the same
          s = end.s + EDGE * (out < 0 ? 1 - (1 - t / edge) ** 1.35 : 1)
          ahead2 = out > 0 ? 1.15 * (1 - Math.exp(-out * 9)) + Math.min(2, falls * 0.2) : 0
        } else s = end.s + (cause === 'gap' ? Math.min(0.62, end.speed * t * 0.4) : end.speed * 0.16 * (1 - Math.exp(-t * 6)))
      } else s = (run.gone + lead * run.pace) * METRE
      if (!end) world.grow(s, s + (run.turnIn + TURN_ROLL / Math.max(0.2, cfg.turnRate)) * METRE)

      // things that have reached the laid path
      for (let i = waiting.length - 1; i >= 0; i--) {
        const w = waiting[i]
        if (w.s > world.built - 0.5) continue
        waiting.splice(i, 1)
        if (w.thing.taken) continue
        world.way.at(w.s, laneX(w.thing.lane), p)
        w.pool = w.kind === 'rock' ? `rock${Math.floor(w.s) % 2}` : w.kind === 'vine' ? 'vineGate' : w.kind
        const y = w.kind === 'coin' ? 0.82 + w.thing.h * UP : w.kind === 'gem' || CHARM[w.kind] ? 1 : 0
        w.i = world.put(w.pool, p.x, y, p.z, p.turn)
        if (w.kind === 'vine') w.v = world.put('vines', p.x, HANG, p.z, p.turn)
        w.x = p.x; w.z = p.z; w.turn = p.turn
        if (CHARM[w.kind] && charms.includes(null)) charms[charms.indexOf(null)] = w
        live.push(w)
      }
      if (live.length && live[0].s < s - 12) live = live.filter((l) => l.s > s - 12)
      // a garland hangs where the best run so far has ended
      if (best !== null && !ribbon && best > 2 && s + best * METRE < world.built - 1) {
        ribbon = s + best * METRE
        world.way.at(ribbon, 0, p)
        world.put('garland', p.x, 0, p.z, p.turn)
      }
      const holes = look.u.uHoles.value
      let n = 0
      for (const l of live) if (l.kind === 'gap' && n < HOLES) holes[n++].set(l.s, laneX(l.thing.lane), HOLE, 1)
      while (n < HOLES) holes[n++].w = 0

      if (corner && s > corner.s + ARC) corner = null
      const mark = look.u.uTurnWay.value
      if (corner) mark.set(corner.s, TURN_Z * METRE, corner.done ? 2 : run.turnIn < TURN_Z ? 1 : 0, corner.dir); else mark.w = 0

      // Where the runner is, and which way the picture looks. Who misses a
      // corner runs straight on.
      const missed = end?.cause === 'corner'
      world.way.at(missed ? end.s - 0.01 : s, 0, p)
      if (missed) { p.x -= Math.sin(p.turn) * (s - end.s); p.z -= Math.cos(p.turn) * (s - end.s) }
      world.way.at(missed ? end.s - 0.01 : s + 1.6 + speed * 0.09, 0, ahead)
      heading = near(heading, ahead.turn, 4.6 + speed * 0.28, dt)
      const cos = Math.cos(heading), sin = Math.sin(heading)
      for (const g of [world.group, sky]) g.rotation.y = -heading
      world.group.position.set(-(p.x * cos - p.z * sin), 0, -(p.x * sin + p.z * cos))
      look.u.uHere.value.set(p.x, 0, p.z)
      here.x = p.x; here.z = p.z

      const to = laneX(run.lane), before = x
      if (!end || end.cause === 'gap') x = near(x, to, 13, dt) // into the hole, not through the stone beside it
      vx = near(vx, dt ? (x - before) / dt : 0, 14, dt)
      const yaw = p.turn - heading
      if (!end) high = Math.max(0, run.height - lead * run.fall * (run.height > 0 ? 1 : 0)) * UP
      cast.root.position.set(x * Math.cos(yaw), high, -x * Math.sin(yaw) - ahead2)
      cast.root.rotation.y = yaw
      if (falls) {
        cast.root.visible = high > -10
        if (!told) { told = 1; onCall?.('drop') } else if (told === 1 && high < -7.5) { told = 2; onCall?.('below') }
      }
      // far below, where the mist takes them
      if (high < -7.5 && !still) {
        const at = onLand(x, -ahead2), k = (puff = Math.min(1, puff + dt * 1.1))
        for (let i = 0; i < 4; i++) marks.set(MARKS * 3 + 1 + i, { x: at.x + (i - 1.5) * k * 1.1, y: -9 + k * (0.8 + (i % 2) * 0.7), z: at.z + (i % 2 ? 0.9 : -0.9) * k, size: 1 + k * 3.4, color: '#f4ead2', a: 0.7 * (1 - k) })
      }

      jumped += dt; slid += dt; landed += dt
      pose.speed = speed
      pose.lean = Math.max(-1, Math.min(1, vx / 9))
      pose.turn = Math.max(-1, Math.min(1, -yaw / 0.6))
      pose.powers = end ? {} : { magnet: run.powers.magnet, shield: run.powers.shield, layers: run.layers, sprint: run.sprinting ? 9 : 0 }
      pose.t = 0
      if (end) pose.move = end.hit
      else if (run.height > 0) { pose.move = 'jump'; pose.t = Math.min(1, jumped / JUMP_S) } else if (run.slide > 0) { pose.move = 'slide'; pose.t = Math.min(1, slid / SLIDE_S) } else pose.move = run.trip > 0 ? hurt : landed < 0.16 ? 'land' : 'run'
      // They see it coming a moment before.
      fright = Math.max(0, fright - dt)
      const soon = run.pace * 0.2, comes = !end && running && ((run.turnDir !== 0 && run.turnIn < soon) || run.obstacles.some((o) => o.lane === run.lane && !o.hit && o.z > 0.5 && o.z < 0.6 + soon && (o.type === 'vine' ? run.slide <= 0 : run.height <= 0)))
      pose.scare = near(pose.scare, end ? 0 : fright > 0 ? 0.8 : comes ? (run.layers ? 0.5 : 1) : 0, comes ? 26 : 9, dt)
      if (dressed !== cast.figure) {
        dressed = cast.figure
        dressed.dust.set('#d8c59a')
        dressed.aura.tint({ shield: '#4fd6a0', magnet: '#ffb02e' })
      }
      cast.update(dt, pose)
      fly(dt)
      markCharms()
      layBridge(run, dt)
      bits.update(dt)
      chase.update(dt, { run, s, x, speed, live, put, trees: world.trees, end, calm: still })

      const { tall } = stage.size, fast = Math.min(1, speed / 14)
      pull = near(pull, end ? 0.5 : Math.max(0, Math.min(1, (chase.close - 0.2) / 0.12)), 2.4, dt)
      wide = near(wide, still || end ? 0 : fast * 4 + (run.sprinting ? 6 : 0), 2.5, dt)
      dip = near(dip, 0, 9, dt)
      kick = still ? 0 : near(kick, 0, 9, real)
      if (end && end.cause !== 'gap') {
        // Whoever is caught turns round to the monkey: from the side one sees both.
        // In reduced motion only their head turns, so round to the front. Past a
        // corner to the side the path takes, and then a look after them.
        const k = still ? 1 : ease(Math.min(1, end.real / (missed ? 0.75 : 0.85))), turns = !missed && !still
        const a = k * (missed ? 1.75 : still ? 2.35 : tall ? 1.06 : 1.2), far = 5 + (tall ? 0.9 : 0) - k * (turns ? (tall ? 2.8 : 2.1) : 1.5)
        const down = Math.min(1, falls / 3), quick = still ? 1e3 : 8
        cam.x = x * 0.8 + side * Math.sin(a) * far * (1 - down * 0.45)
        if (turns) cam.x = Math.max(-2.7, Math.min(2.7, cam.x)) // the lamps stand farther out
        cam.z = Math.cos(a) * far - ahead2 * 0.4
        cam.y = near(cam.y, (tall ? 3.7 : 2.95) - k * (tall ? 2 : 1.45) + down * 2.2, still ? 1e3 : 14, real)
        cam.tx = near(cam.tx, x, quick, real); cam.tz = near(cam.tz, missed ? -ahead2 : 0.3, quick, real)
        cam.ty = near(cam.ty, falls ? Math.max(-8, high * 0.8 + 0.6) : tall ? 0.45 : 0.75, quick, real)
        cam.fov = near(cam.fov, turns ? (tall ? 64 : 57) : tall ? 58 : 50, 5, real)
      } else if (end) {
        // Down over the edge of the hole: they look up once more. In reduced
        // motion they do not turn, so one looks from the other side.
        const quick = still ? 1e3 : 7, high0 = still ? 2.5 : tall ? 3.6 : 3.1, far = still ? -2.6 : tall ? 2.3 : 1.95
        Object.assign(cam, {
          x: near(cam.x, x + side * 0.55, quick, real), y: near(cam.y, high0, quick, real), z: near(cam.z, far, quick, real),
          tx: near(cam.tx, x, quick, real), ty: near(cam.ty, Math.max(-7, high * 0.8 + 0.5), 10, real), tz: near(cam.tz, -0.25, quick, real), fov: near(cam.fov, tall ? 60 : 54, 5, real),
        })
      } else {
        behind(cam, { x, trip: run.trip, vine: hurt === 'smack', side: pose.hit.side, pull, high, dip, wide, tall, calm: still }, dt)
      }
      const shake = kick * 0.075
      if (kick > 0.02) Object.assign(shaken, cam, { x: cam.x + Math.sin(now * 71) * shake, y: cam.y + Math.cos(now * 57) * shake })
      cast.aim(real, kick > 0.02 ? shaken : cam)

      const { position: c } = stage.camera
      look.u.uEye.value.set(c.x * cos + c.z * sin + p.x, c.y, -c.x * sin + c.z * cos + p.z)
      look.update(dt, still)
      const d = look.sun
      sun.target.position.set(0, 0, -7)
      sun.position.set((d.x * cos - d.z * sin) * 34, d.y * 34, (d.x * sin + d.z * cos) * 34 - 7)
      sun.color.copy(look.sunColor); sun.intensity = look.power
      air.color.copy(look.above); air.groundColor.copy(look.below); air.intensity = look.fill
      world.update(dt, still)
    },
    get place() { return { s, x, heading } },
    dispose() { gone = true; cast.dispose(); chase.dispose(); look.dispose(); stage.dispose() },
  }

  // Everything that comes later in a run is drawn once before it is needed, or
  // a shader would have to be translated in the middle of it.
  let gone = false
  const draw = () => stage.renderer.render(stage.scene, stage.camera)
  for (const name of ['gap', 'rock0', 'vineGate', 'vines', 'coin', 'gem', 'magnet', 'shield', 'bridge', 'chip', 'sprig', 'garland']) world.put(name, 0, 1, -6)
  marks.set(0, { x: 0, y: 1, z: -6, size: 1 })
  bits.burst(0, 1, -6, { n: 1 })
  bits.update(0)
  await pause()
  draw()
  cast.figure.ready.then(() => { if (!gone) { cast.figure.warm?.(); draw() } })
  return show
}
