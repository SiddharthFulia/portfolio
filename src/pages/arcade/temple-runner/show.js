// The picture of a run: takes what the rules say and moves the world, the
// figure, the light and the camera. The runner stays at the origin and looks
// towards -z; the land moves and turns under it.
//
//   const show = await makeShow(canvas, { id, calm, frame, onLost })
//   show.fresh(run)            a new run, not started yet
//   show.begin({ swing })      it starts
//   show.draw(run, dt, lead, cfg, best)   lead: seconds since the last step of the
//                              rules, best: how many z it is to the old best, or null
//   show.figureOnScreen()      { x, y, tall } in CSS pixels
//   show.petals()              thrown over the runner
//   show.event(e, run)         one thing that happened (run.js)
//   show.over                  the last scene of this run has been seen
//   show.cheer()               a new best: the runner in front of the city
import { Vector3 } from 'three'
import makeStage from '../../../components/arcade/runner/stage'
import makeCast from '../../../components/arcade/runner/castView'
import makeLook, { HOLES } from './look'
import makeBits from './bits'
import makeChase from './chase'
import makeSpots from './glow'
import makeSky from './sky'
import makeWorld, { HOLE } from './world'
import { JUMP_S, SLIDE_S, TURN_ROLL, TURN_Z } from './run'
import { ARC, HALF, METRE, ROUND, laneX } from './way'

const UP = 0.92 // metres for one unit of height in the rules
const corner3 = new Vector3()
const ease = (t) => t * t * (3 - 2 * t)
const near = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const pause = () => new Promise((r) => { setTimeout(r, 0) })

// How long the scene of an end lasts before the card comes, in seconds.
const LASTS = { gap: 1.7, corner: 2, monkey: 1.9 }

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
  // Where somebody will stand as soon as their body is made: a soft light.
  const light = makeSpots(look, 6)
  stage.scene.add(light.mesh)
  let glows = 0, breathes = 0
  const shine = (dt) => {
    glows = near(glows, cast.here ? 0 : 1, cast.here ? 7 : 3, dt)
    light.mesh.visible = glows > 0.01
    if (!light.mesh.visible) return
    breathes += calm() ? 0 : dt
    const a = glows * (0.88 + 0.12 * Math.sin(breathes * 3))
    light.set(0, { x: 0, y: 0.03, z: 0, size: 2.2, color: '#ffb52e', a: a * 0.9, flat: true })
    for (let i = 0; i < 4; i++) light.set(i + 1, { x: 0, y: 0.3 + i * 0.32, z: 0, size: 1.05 + i * 0.08, color: '#ffb83d', a: a * 0.62 })
    light.set(5, { x: 0, y: 0.86, z: 0.02, size: 0.8, color: '#fff3cf', a: a * 0.8 })
  }
  world.group.add(bits.mesh)

  const pose = { move: 'run', speed: 0, t: 0, lean: 0, turn: 0, power: null }
  const cam = { x: 0, y: 3.2, z: 5.5, tx: 0, ty: 1, tz: -7, fov: 58 }
  const p = { x: 0, z: 0, turn: 0 }, ahead = { x: 0, z: 0, turn: 0 }
  let s = 0, heading = 0, x = 0, vx = 0, dip = 0, wide = 0, landed = 9, jumped = 0, slid = 0
  let waiting = [], live = [], corner = null, end = null, cheering = false, pull = 0, side = 1, ribbon = 0

  // Thrown up in front of the camera, but left lying on the land.
  const throwAt = (sx, y, sz, how) => {
    if (calm()) return
    const cos = Math.cos(heading), sin = Math.sin(heading)
    bits.burst(sx * cos + sz * sin + p.x, y, -sx * sin + sz * cos + p.z, how)
  }
  const PETALS = { color: ['#ff7a5c', '#ffb08a', '#ffd9a0', '#fff1d8'], add: 2, size: 0.11, life: 2.2, fall: 1.5, up: 3.4, speed: 2.6 }

  // A place by the path, seen from the runner.
  const spot = { x: 0, z: 0, turn: 0 }, seen = { x: 0, z: 0, yaw: 0 }
  const put = (at, x2) => {
    world.way.at(at, x2, spot)
    const cos = Math.cos(heading), sin = Math.sin(heading), dx = spot.x - p.x, dz = spot.z - p.z
    seen.x = dx * cos - dz * sin
    seen.z = dx * sin + dz * cos
    seen.yaw = spot.turn - heading
    return seen
  }

  const show = {
    stage, cast, look, world, chase,
    get over() { return !!end && end.t > (calm() ? 0.9 : LASTS[end.cause]) },
    fresh(run) {
      s = heading = x = vx = dip = wide = 0
      landed = 9
      waiting = []; live = []; corner = end = null; cheering = false; pull = 0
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
      if (e.type === 'spawn') waiting.push({ kind: e.kind, thing: e.thing, s: e.at * METRE })
      else if (e.type === 'corner') { corner = { s: e.at * METRE, dir: e.dir, done: false }; world.corner(corner.s, e.dir, s) }
      else if (e.type === 'turned') { if (corner) corner.done = true; chase.thrown(1.6); throwAt(x, 0.3, -0.4, { color: ['#7dffd2', '#d9fff0'], add: 1.2, n: 10, size: 0.22, life: 0.5, up: 2, speed: 2.6 }) }
      else if (e.type === 'land') { landed = 0; dip = -0.16 }
      else if (e.type === 'jump') jumped = 0
      else if (e.type === 'slide') slid = 0
      else if (e.type === 'level') look.time(e.level)
      else if (e.type === 'coin' || e.type === 'gem') {
        const it = live.find((l) => l.thing === e.thing)
        if (it) { world.take(it.pool, it.i); live.splice(live.indexOf(it), 1) }
        const y = e.type === 'gem' ? 1 : 0.82 + e.thing.h * UP
        throwAt(x, y, -0.2, e.type === 'gem' ? { color: ['#e05cff', '#f7c4ff', '#ffffff'], add: 1.2, n: 22, size: 0.3, life: 0.8, up: 3, speed: 3.6, fall: 5 } : { color: ['#ffd75e', '#fff3c4'], add: 1.2, n: 5, size: 0.2, life: 0.38, up: 1.8, speed: 1.9, fall: 4 })
        if (e.type === 'gem') chase.thrown(1.4)
      } else if (e.type === 'knock') { // the rock flies aside, the vines tear
        const it = live.find((l) => l.thing === e.thing)
        if (it?.kind === 'rock') { world.take(it.pool, it.i); live.splice(live.indexOf(it), 1); throwAt(x, 0.35, -0.5, { color: ['#4d6a8f', '#33486b', '#7f9bb8'], add: 2, n: 20, size: 0.24, life: 0.8, speed: 4, up: 3.4, fall: 11 }) } else throwAt(x, 1.2, -0.5, { color: ['#48a83f', '#2f8f3c', '#ff6f4e'], add: 2, n: 24, size: 0.17, life: 1.2, speed: 2.8, up: 2.2, fall: 3 })
      } else if (e.type === 'stumble') { dip = -0.3; chase.comes(run.lane)
      } else if (e.type === 'end') {
        end = { cause: e.cause, t: 0, s: run.gone * METRE, speed: run.pace * METRE, high: run.height * UP }
        side = x > 0.5 ? -1 : 1
        if (e.cause === 'gap') throwAt(x, 0.2, -0.6, { color: ['#d9c79c', '#c3ab7c', '#e8dcb8'], n: 16, size: 0.6, life: 0.9, speed: 2.4, up: 2 })
      }
    },

    cheer() { cheering = true; chase.root.visible = false; cast.root.visible = true; show.petals() },
    petals() { for (const side2 of [-1, 1]) throwAt(cheering ? side2 * 1.4 : side2 * 2.4, 0.4, cheering ? -0.6 : -3, { ...PETALS, n: 26 }) },
    figureOnScreen() {
      const { camera, size } = stage, high = cast.figure.height, r = cast.root.position
      corner3.set(r.x, r.y + high * 0.55, r.z).project(camera)
      const x2 = (corner3.x * 0.5 + 0.5) * size.w, y2 = (0.5 - corner3.y * 0.5) * size.h
      corner3.set(r.x, r.y, r.z).project(camera)
      return { x: x2, y: y2, tall: Math.min(size.h * 0.4, Math.abs((0.5 - corner3.y * 0.5) * size.h - y2) / 0.55) }
    },

    draw(run, dt, lead, cfg, best = null) {
      const still = calm(), running = !cast.choosing
      // After the end the picture goes on for a moment by itself.
      let speed = running ? run.pace * METRE : 0, high = 0, ahead2 = 0, falls = 0
      if (end) {
        end.t += dt
        const { t, cause } = end, edge = cause === 'corner' ? ROUND + HALF - 0.6 : 0
        const roll = cause === 'corner' ? end.speed * t : cause === 'gap' ? Math.min(0.5, end.speed * t * 0.3) : end.speed * 0.16 * (1 - Math.exp(-t * 6))
        const on = cause === 'corner' ? Math.min(edge, roll) : roll
        s = end.s + on
        ahead2 = Math.min(roll - on, 1 + end.speed * 0.35 * (1 - Math.exp(-Math.max(0, roll - on) / 5)))
        const since = cause === 'gap' ? t : cause === 'corner' ? t - edge / end.speed : -1
        falls = since > 0 ? since * since * 8.5 : 0
        high = cause === 'gap' || cause === 'corner' ? -falls : Math.max(0, end.high * (1 - t * 3.5))
        speed = cause === 'corner' && since < 0 ? end.speed : 0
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
        const y = w.kind === 'coin' ? 0.82 + w.thing.h * UP : w.kind === 'gem' ? 1 : 0
        w.i = world.put(w.pool, p.x, y, p.z, p.turn)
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

      const to = laneX(run.lane), before = x
      if (!end) x = near(x, to, 13, dt)
      vx = near(vx, dt ? (x - before) / dt : 0, 14, dt)
      const yaw = p.turn - heading
      if (!end) high = Math.max(0, run.height - lead * run.fall * (run.height > 0 ? 1 : 0)) * UP
      if (cheering) { cast.root.position.set(0, 0, 0); cast.root.rotation.y = 0 } else {
        cast.root.position.set(x * Math.cos(yaw), high, -x * Math.sin(yaw) - ahead2)
        cast.root.rotation.y = yaw
        if (falls) cast.root.visible = high > -26
      }

      jumped += dt; slid += dt; landed += dt
      pose.speed = speed
      pose.lean = Math.max(-1, Math.min(1, vx / 9))
      pose.turn = Math.max(-1, Math.min(1, -yaw / 0.6))
      pose.power = run.sprinting && !end ? 'sprint' : null
      pose.t = 0
      if (cheering) pose.move = 'cheer'
      else if (end) { pose.move = end.cause === 'monkey' ? 'caught' : falls || end.cause === 'gap' ? 'stumble' : 'run'; if (pose.move === 'stumble') pose.speed = 9 }
      else if (run.height > 0) { pose.move = 'jump'; pose.t = Math.min(1, jumped / JUMP_S) } else if (run.slide > 0) { pose.move = 'slide'; pose.t = Math.min(1, slid / SLIDE_S) } else pose.move = run.trip > 0.1 ? 'stumble' : landed < 0.16 ? 'land' : 'run'
      cast.figure.dust.set('#d8c59a')
      cast.update(dt, pose)
      bits.update(dt)
      shine(dt)
      if (!cheering) chase.update(dt, { run, s, x, speed, live, put, trees: world.trees, end, calm: still })

      const { tall } = stage.size, fast = Math.min(1, speed / 14)
      pull = near(pull, end ? 0.5 : Math.max(0, Math.min(1, (chase.close - 0.2) / 0.12)), 2.4, dt)
      wide = near(wide, still || end ? 0 : fast * 4 + (run.sprinting ? 6 : 0), 2.5, dt)
      dip = near(dip, 0, 9, dt)
      if (cheering) Object.assign(cam, { x: tall ? 0 : 0.9, y: 1.25, z: tall ? -4.6 : -3.9, tx: tall ? 0 : 0.95, ty: tall ? 0.1 : 0.95, tz: 0, fov: 42 })
      else if (end && !(end.cause === 'gap' || missed)) {
        // Round to the front, to see both faces.
        const k = still ? 1 : ease(Math.min(1, end.t / 1.15)), a = k * 2.35, far = 5 + (tall ? 0.9 : 0) - k * 1.5
        cam.x = x * 0.8 + side * Math.sin(a) * far
        cam.z = Math.cos(a) * far
        cam.y = (tall ? 3.7 : 2.95) - k * (tall ? 2 : 1.45)
        cam.tx = near(cam.tx, x, 6, dt); cam.ty = near(cam.ty, tall ? 0.45 : 0.75, 6, dt); cam.tz = near(cam.tz, 0.3, 6, dt)
        cam.fov = near(cam.fov, tall ? 58 : 50, 5, dt)
      } else if (end) {
        // To the edge, and a look after them.
        const down = Math.max(-8, high * 0.75), out = missed ? ahead2 : 0.3
        Object.assign(cam, {
          x: near(cam.x, x * 0.8 + side * 0.9, 3, dt), y: near(cam.y, falls ? 3.9 : 3, 4, dt), z: near(cam.z, falls ? 2.1 : 4.2, 4, dt),
          tx: near(cam.tx, x, 6, dt), ty: near(cam.ty, falls ? down : 0.7, 9, dt), tz: near(cam.tz, falls ? -out - 0.2 : -1.5, 7, dt), fov: near(cam.fov, tall ? 62 : 56, 5, dt),
        })
      } else {
        const follow = near(cam.x, x * 0.66, 7, dt)
        Object.assign(cam, {
          x: follow, tx: follow * 0.86 + x * 0.06,
          y: near(cam.y, (tall ? 3.7 : 2.95) + pull * 0.75 + (still ? 0 : dip) + Math.max(0, high) * 0.22, 40, dt),
          z: near(cam.z, (tall ? 6.2 : 5) + pull * 1.35, 40, dt),
          ty: near(cam.ty, (tall ? 0.55 : 1.05) + high * 0.12, 40, dt),
          tz: near(cam.tz, tall ? -6 : -7, 40, dt),
          fov: near(cam.fov, (tall ? 62 : 56) + wide, 10, dt),
        })
      }
      cast.aim(dt, cam)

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
    dispose() { cast.dispose(); chase.dispose(); look.dispose(); stage.dispose() },
  }
  return show
}
