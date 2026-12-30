// The picture of a run. It asks the page for the run in every frame and shows it;
// nothing in here decides anything.
//
//   const scene = makeScene(canvas, { id, tick, sounds, onLost })      null without WebGL
//     tick(dt)   the page moves its run on and answers { run, rest, status, pace, hand }
//                rest: seconds since the last step of the rules, to draw smoothly
//                pace: 0 the world stands … 1 it runs
//                hand: { seen, lane, x } of the hand that steers, or null
//   scene.begin()             everything is made; the promise ends when the picture runs
//   scene.choose(id, dir)     scene.start(swing)     scene.wait({ sore })     scene.happened(event)
//   scene.counter             where the coins fly to, on the screen, -1 … 1
//   scene.here                the chosen runner has a body
import { Color, Vector3 } from 'three'
import makeCast from '../../arcade/runner/castView'
import { HITS } from '../../arcade/runner/hits'
import makePickup from '../../arcade/runner/pickups'
import makeStage from '../../arcade/runner/stage'
import newFall from '../../../pages/arcade/subway-runner/fall'
import { JUMP_V, LANE, SLIDE_S } from '../rules'
import makeAir, { seen } from './air'
import { sparks } from './glow'
import makeMotes from './motes'
import makePath from './path'
import { LONG } from './places'
import makeThings, { TINTS } from './things'
import makeWater from './water'
import makeWorld from './world'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const mix = (a, b, k) => a + (b - a) * k
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t) => t * t * (3 - 2 * t)
const laneX = (lane) => (lane - 1) * LANE
const HUES = Object.fromEntries(Object.entries({ ...TINTS, gold: '#ffc65a', shield: '#6fe3ff', magnet: '#ff8a5c' }).map(([k, v]) => [k, seen(v)]))
const SIGN = Object.fromEntries(Object.entries(HUES).map(([k, v]) => [k, { r: v.x, g: v.y, b: v.z }]))
const GLOWS = { shield: '#7fe6ff', magnet: '#ff9a70' }
const COIN_Y = 0.72, SORE = new Color('#ff3d6e'), STUMBLE_S = 0.8
// metres: from the middle to the front, half the width, height, lower edge, depth, and what stands behind each other in it
const SIZES = {
  low: { front: 0.25, half: 0.9, top: 0.66, under: 0, deep: 0.5, all: [0] },
  high: { front: 0.15, half: 0.98, top: 2.52, under: 1.1, deep: 0.3, all: [0] },
  wall: { front: 1.9, half: 0.86, top: 2.36, under: 0, deep: 3.75, all: [-1.3, 0, 1.3] },
}

export default function makeScene(canvas, { id, tick, sounds, onLost }) {
  const stage = makeStage(canvas, { fov: 55, onFrame: frame, onLost })
  if (!stage) return null
  const { scene, bend } = stage
  const cast = makeCast(stage, { id, game: 'hand' }) // first: its body is modelled beside the page meanwhile
  const air = makeAir(stage), world = makeWorld(stage, air), water = makeWater(stage, air), path = makePath(stage, air)
  const things = makeThings(stage, air), motes = makeMotes(stage, air), bits = sparks(stage, air)
  const gives = { shield: makePickup('shield'), magnet: makePickup('magnet') }
  for (const { root } of Object.values(gives)) { root.visible = false; scene.add(root) }
  let dead = false

  // Everything is made and drawn once before the canvas is shown, piece by piece:
  // the page stays awake, and no shader has to be translated in the run.
  const pause = (ms = 0) => new Promise((done) => { setTimeout(done, ms) })
  async function begin() {
    await world.ready()
    for (const i of [0, 1, 2]) { await pause(); if (dead) return; world.build(i) }
    await Promise.race([cast.figure.ready, pause(1500)])
    if (dead) return
    cast.figure.warm()
    for (const kind in things.all) things.put(kind, 0, 0, -6)
    things.done()
    for (const { root } of Object.values(gives)) root.visible = true
    path.sign('low', 0, -6, 4, SIGN.low, 1)
    bits.burst(1, { x: 0, y: 1, z: -4 })
    bits.update(0, 0)
    show(0, 0, 0)
    const { renderer, camera } = stage, parts = scene.children.filter((o) => !o.isLight), were = parts.map((o) => o.visible)
    for (const o of parts) o.visible = false
    for (const o of parts) {
      o.visible = true
      renderer.render(scene, camera)
      o.visible = false
      await pause()
      if (dead) return
    }
    parts.forEach((o, i) => { o.visible = were[i] })
    bits.clear()
    stage.start()
  }

  const pose = { move: 'run', speed: 0, t: 0, lean: 0, turn: 0, powers: {}, hit: undefined }
  const cam = { x: 0, y: 3, z: 6, tx: 0, ty: 1.2, tz: -7, fov: 55 }
  const counter = [-0.9, 0.86], corner = new Vector3(), middle = new Vector3(), found = [0, 0, 0], fly = [], down = [false, false]
  let shown = null, was = 0, x = 0, y = 0, dip = 0, vdip = 0, landed = 9, fall = null, sore = null, camX = 0, shake = 0, wide = 0, leadX = 0, lead = 0, here = -1, clock = 0, nudge = 0

  const reset = (run) => { dip = vdip = shake = wide = nudge = 0; fall = sore = null; pose.hit = undefined; landed = 9; was = run.way; x = run.x; fly.length = 0; here = Math.floor(run.way / LONG); bits.clear() }

  function show(way, speed, now) {
    const { place, into } = world.show(way, cam.z)
    water.show(way, place, into)
    path.show(way, Math.min(104, Math.max(46, speed * 2.3)))
    motes.show(way, place)
    air.horizon(stage.camera.position.y, bend.by)
    return place
  }

  function frame(real, now) {
    const { run, rest, status, pace, hand } = tick(real)
    if (run !== shown) { shown = run; reset(run) }
    const still = calm.matches, ended = status === 'over', moving = (status === 'playing' || status === 'practice') && cast.here
    const before = fall?.touched, dt = fall ? fall.step(real, still) : real, down = Boolean(fall?.touched)
    clock += status === 'paused' ? 0 : still ? dt * 0.25 : dt
    air.tick(clock)

    const speed = run.speed * pace, extra = moving && run.alive ? rest * speed : 0
    const way = run.way + extra + (fall?.ran ?? 0), flow = Math.max(-1, way - was)
    was = way

    // ── the runner ──
    x = fall ? fall.x : run.x + (moving && run.alive ? run.vx * rest : 0)
    y = down ? toward(y, 0, 9, dt) : fall ? fall.high : Math.max(0, run.y + (moving ? run.vy * rest : 0))
    landed += dt
    const inAir = run.y > 0
    if (sore && status !== 'paused' && (sore.t += dt) > sore.lasts) sore = null
    pose.move = down ? fall.hit : status === 'ready' ? 'idle' : run.slide > 0 ? 'slide' : inAir ? 'jump' : sore ? sore.hit : landed < 0.16 ? 'land' : pace < 0.06 ? 'idle' : 'run'
    pose.speed = moving && !fall ? Math.max(speed, pace > 0.06 ? 3 : 0) : 0
    pose.t = run.slide > 0 ? 1 - run.slide / SLIDE_S : inAir ? clamp((run.vy + JUMP_V) / (-2 * JUMP_V) + 1) : 0
    pose.lean = toward(pose.lean, clamp(run.vx / 8, -1, 1) + (hand?.seen ? clamp(hand.x, -1, 1) * 0.12 : 0), 18, dt)
    pose.turn = pose.lean
    for (const kind in gives) pose.powers[kind] = ended ? 0 : run[kind]
    cast.figure.dust.copy(air.now.dust)
    cast.figure.rim.lerp(run.hurt > 0 ? SORE : air.now.rim, 1 - Math.exp((run.hurt > 0 ? -14 : -4) * dt))
    cast.root.position.set(x, y, 0)
    cast.root.rotation.y = down ? fall.turned : 0
    if (down && !before) touch(run)
    if (down && !fall.landed && fall.age >= fall.lands) { fall.landed = true; settle() }
    if (status !== 'paused') cast.update(dt, pose)

    // ── the camera: behind and above, a little late, wider when it is fast ──
    const { tall } = stage.size
    wide = toward(wide, still || !moving ? 0 : clamp((speed - 7) / 17) * 8, 2.5, dt)
    vdip += (-dip * 150 - vdip * 17) * dt
    dip += vdip * dt
    shake = Math.max(0, shake - dt * 2.6)
    nudge = toward(nudge, 0, 6, dt)
    const sway = still ? 0 : shake * shake, side = tall ? 0.74 : 0.62
    if (!down) camX = toward(camX, x * side, 7.5, dt)
    cam.x = camX + Math.sin(now * 0.071) * sway * 0.22
    cam.y = (tall ? 3.4 : 2.75) + (still ? 0 : dip) + y * 0.24 + Math.sin(now * 0.093) * sway * 0.18
    cam.z = tall ? 6.7 : 5.0
    cam.tx = x * (side + 0.16) + (still ? 0 : nudge)
    cam.ty = (tall ? 1.15 : 1.35) + y * 0.3
    cam.tz = -7
    cam.fov = (tall ? 62 : 54) + wide
    if (down) fall.look(cam, tall, still, body())
    cast.aim(dt, cam)
    bend.side = still ? 0 : (Math.sin(way * 0.019) * 0.6 + Math.sin(way * 0.0079 + 1) * 0.7) * 0.0005 * clamp(way / 60)

    // ── the way ──
    show(way, run.speed, now)
    const n = Math.floor(way / LONG)
    if (n !== here && moving) { here = n; sounds.place(n % 3); bits.burst(46, { x: 0, y: 7.4, z: -1, wide: 5, tall: 1, speed: 4, up: 0.6, fall: 3, life: 1.6, size: 0.11, hue: ['#ffe1ae', '#ffffff', '#ffb95e'], ride: 0.4 }) }
    path.age(status === 'paused' ? 0 : dt)
    const wish = hand?.seen ? laneX(hand.lane) * 0.8 + clamp(hand.x, -1.2, 1.2) * LANE * 0.2 : laneX(run.lane)
    leadX = toward(leadX, wish, 14, dt)
    lead = toward(lead, moving ? (hand?.seen ? 0.95 : 0.42) : 0.25, 4, dt)
    path.lead(leadX, lead, x)
    steps(moving && !inAir && run.slide <= 0 && pace > 0.3)

    path.clear()
    things.clear()
    obstacles(run, way, dt)
    gold(run, way, now, dt)
    gifts(run, way, now, dt)
    things.done()
    if (moving && run.slide > 0 && !still) bits.burst(1, { x: x + (Math.random() < 0.5 ? -0.4 : 0.4), y: 0.1, z: 0.3, speed: 1.2, up: 1.8, life: 0.35, size: 0.06, hue: air.now.dust })
    if (status !== 'paused') bits.update(dt, flow)
  }

  // The run is over: where the thing stands, and what else stands about.
  function falls({ into, hit, side }, run) {
    const box = SIZES[into.kind], ahead = into.at - run.way
    // beside a long block they touch it where they are
    const off = hit === 'side' ? clamp(ahead, 0.35 - box.front, box.front - 0.35) : 0, z = ahead - off
    const others = run.things.filter((o) => (o === into ? hit === 'side' : !o.gone) && Math.abs(o.at - run.way) < 8)
      .flatMap((o) => SIZES[o.kind].all.map((k) => ({ x: laneX(o.lane), z: run.way - o.at + k, low: o.kind === 'low' })))
    fall = Object.assign(newFall({ hit, side, into: { z, of: into } }, { M: 1, x: run.x, speed: run.speed, kind: into.kind === 'low' ? 0 : 1, where: 0, size: box, lane: laneX(into.lane), high: run.y, sink: -run.vy, shown: -z, others }), { off })
  }
  function touch(run) {
    const { of } = fall.into, hue = TINTS[of.kind], at = { x: (x + laneX(of.lane)) / 2, y: of.kind === 'low' ? 0.4 : 1.1 + y, z: -0.4 }
    fall.aim({ x: cam.x, y: cam.y, z: cam.z }, stage.size.tall)
    pose.hit = fall.facts()
    shake = 0.5
    sounds.crash()
    bits.shards(18, { ...at, hue: [hue, '#ffffff'], speed: 3.2, ride: 0 })
    bits.burst(20, { ...at, hue, speed: 4, ride: 0 })
    bits.ring({ ...at, size: 0.5, hue, ride: 0 })
    path.step(run.x, 1.6)
  }
  // The body comes down: the path answers with a ring of light.
  // where the head is, a little towards the hips: the eye follows it
  function body() {
    const { root, spots } = cast.figure, rig = root.children[0]
    rig.updateWorldMatrix(true, false)
    return middle.copy(spots.head).lerp(spots.hips, 0.3).applyMatrix4(rig.matrixWorld).toArray(found)
  }
  function settle() {
    const [fx, , fz] = fall.focus
    sounds.falls()
    path.step(fx, 2.4, fz)
    bits.dust(12, { x: fx, y: 0.06, z: fz, hue: air.now.dust, wide: 6, speed: 3, up: 0.3, size: 0.2, life: 0.5 }) // flat and away from them: the face stays free
  }

  // a ring of light where a foot comes down
  function steps(on) {
    const { spots } = cast.figure
    if (!spots) return
    for (const i of [0, 1]) {
      const low = spots.foot[i].y < 0.13
      if (low && !down[i] && on) { path.step(spots.foot[i].x, 0.8); sounds.step(i) }
      down[i] = low
    }
  }

  const born = (o, dt) => { const k = path.up(o.z); o.grown = clamp((o.grown ?? 0) + dt * 5); return Math.min(k, smooth(o.grown)) }

  function obstacles(run, way, dt) {
    for (const o of run.things) {
      const hit = fall && o === fall.into.of
      o.z = hit ? fall.z - fall.off : way - o.at
      if (o.z > 7) continue
      const k = born(o, dt)
      if (k < 0.02) continue
      if (o.gone && o.away) o.sunk = Math.min(1, (o.sunk ?? 0) + dt * 4) // taken away: back into the floor
      if ((o.gone && !o.away && run.alive) || o.sunk >= 1) continue
      // behind the runner it goes back into the floor, out of the way of the camera
      const s = k * (1 - (o.sunk ?? 0)) * (hit ? 1 : 1 - smooth(clamp((o.z - (o.kind === 'wall' ? 0.5 : 0.15)) / (o.kind === 'wall' ? 2.2 : 1.1)))), shiver = hit && fall.touched && !calm.matches ? Math.sin(fall.age * 70) * Math.exp(-fall.age * 11) * 0.07 : 0, at = laneX(o.lane) + shiver, { z } = o
      things.put(o.kind, at, 0, z, 0, 1, Math.max(0.01, s))
      const low = bend.at(z), hue = HUES[o.kind], far = clamp((z + 80) / 60)
      if (z < -1) {
        const top = { low: 0.4, high: 1.7, wall: 1.3 }[o.kind], front = o.kind === 'wall' ? z + 2 : z + 0.2
        bits.halo(at + low.x, top * s + low.y, front, { low: 1.5, high: 1.9, wall: 2.3 }[o.kind] * s, hue, (o.kind === 'low' ? 0.16 : 0.24) * far)
      }
      // the sign on the floor says what to do, about a second before it is time
      const reach = clamp((run.speed * 2.1 + z) / (run.speed * 0.7)), long = Math.min(9, Math.max(3.4, run.speed * 0.42))
      if (!fall && reach > 0.02 && z < 0.5) {
        const taken = run.things.filter((e) => e.at === o.at && e !== o).map((e) => e.lane)
        const l = o.lane > 0 && !taken.includes(o.lane - 1), r = o.lane < 2 && !taken.includes(o.lane + 1)
        path.sign(o.kind === 'wall' ? (l && r ? 'both' : l ? 'left' : 'right') : o.kind, at, z + o.reach - 0.5 + long / 2, long, SIGN[o.kind], reach * s * 0.95)
      }
    }
  }

  function gold(run, way, now, dt) {
    for (const c of run.gold) {
      if (c.gone) continue
      c.z = way - c.at
      if (c.z > 2.4) continue
      const k = born(c, dt) * (1 - smooth(clamp((c.z - 0.6) / 1.8))) // gone before it is large beside the camera
      if (k < 0.02) continue
      const pull = Math.min(1, c.pull ?? 0) ** 2, high = mix(COIN_Y + c.y + (k - 1) * 0.8, y + 0.95, pull), at = mix(laneX(c.lane), x, pull)
      c.z = mix(c.z, -0.2, pull)
      things.put('coin', at, high, c.z, calm.matches ? 0.5 : now * 0.0032 + c.at * 0.3, Math.max(0.01, k))
      if (c.z > -45) { const low = bend.at(c.z); bits.halo(at + low.x, high + low.y, c.z, 0.62 * k, HUES.gold, 0.15 + pull * 0.4) }
    }
    // taken ones fly up to the counter
    if (!fly.length) return
    corner.set(counter[0], counter[1], 0.5).unproject(stage.camera).sub(stage.camera.position).normalize().multiplyScalar(3.2).add(stage.camera.position)
    for (let i = fly.length - 1; i >= 0; i--) {
      const f = fly[i]
      f.t += dt / 0.42
      if (f.t >= 1) { fly.splice(i, 1); continue }
      const e = f.t * f.t * (3 - 2 * f.t), px = f.x + (corner.x - f.x) * e, py = f.y + (corner.y - f.y) * e + Math.sin(f.t * Math.PI) * 0.35, pz = f.z + (corner.z - f.z) * e
      things.put('coin', px, py, pz, now * 0.02, 0.75 - 0.62 * e)
      bits.halo(px, py, pz, 0.4 * (1 - 0.7 * e), HUES.gold, 0.5)
    }
  }

  function gifts(run, way, now, dt) {
    for (const kind in gives) {
      const give = gives[kind], g = run.gifts.find((o) => o.kind === kind && !o.gone && way - o.at < 5)
      give.root.visible = false
      if (!g) continue
      g.z = way - g.at
      const k = born(g, dt)
      if (k < 0.02) continue
      const low = bend.at(g.z)
      give.root.visible = true
      give.root.position.set(laneX(g.lane) + low.x, low.y, g.z)
      give.root.scale.setScalar(1.6 * k)
      give.update(dt, now)
      bits.halo(laneX(g.lane) + low.x, 0.9 + low.y, g.z, 1.9 * k, HUES[kind], 0.5)
    }
  }

  return {
    stage, counter, begin,
    get here() { return cast.here },
    get place() { return Math.max(0, here) % 3 },
    choose: (next, dir) => cast.choose(next, dir),
    start(swing) { cast.start({ swing }) },
    wait(state) { cast.wait(state) },
    happened(e, run) {
      const foot = { x, y: 0.12, z: 0 }
      if (e.type === 'land') { landed = 0; vdip = e.hard ? -2.2 : -1.5; path.step(x, 1.8); bits.dust(7, { ...foot, hue: air.now.dust, wide: 0.7 }) }
      else if (e.type === 'jump') path.step(x, 1.4)
      else if (e.type === 'coin') { const from = e.coin.pull ? { x, y: y + 0.95 } : { x: laneX(e.coin.lane), y: COIN_Y + e.coin.y }; if (!calm.matches && fly.length < 14) fly.push({ ...from, z: 0, t: 0 }); bits.burst(5, { ...from, z: -0.2, speed: 1.8, up: 1.4, size: 0.06, life: 0.35, hue: '#ffd98a', ride: 0.5 }) }
      else if (e.type === 'close') { const s = Math.sign(laneX(e.by.lane) - x) || 1; nudge = -s * 0.16; bits.burst(12, { x: x + s * 0.7, y: e.by.kind === 'low' ? 0.5 : 1, z: -0.2, wide: 0.2, tall: 1, speed: 1.6, up: 1, life: 0.4, size: 0.07, hue: TINTS[e.by.kind], ride: 0.8 }) }
      else if (e.type === 'gift') { bits.burst(26, { x, y: 1, z: -0.3, speed: 4, up: 2, hue: [GLOWS[e.kind], '#ffffff'], ride: 0.3 }); bits.ring({ x, y: 1, z: -0.2, size: 0.6, hue: GLOWS[e.kind], ride: 0 }) }
      else if (e.type === 'saved') {
        shake = 0.7
        cast.figure.saved()
        const at = { x: laneX(e.from.lane), y: { low: 0.4, high: 1.7, wall: 1.2 }[e.from.kind], z: -0.8 }
        bits.shards(34, { ...at, wide: 1.4, tall: 1.2, speed: 5, hue: [TINTS[e.from.kind], '#ffffff'], size: 0.15, ride: 0.5 })
        bits.burst(24, { ...at, speed: 6, hue: ['#8fe9ff', '#ffffff'], ride: 0.4 })
        bits.ring({ x, y: 1, z: -0.3, size: 0.7, hue: '#8fe9ff', ride: 0 })
      } else if (e.type === 'hurt') {
        sore = { hit: e.hit, t: 0, lasts: HITS[e.hit]?.lasts ?? STUMBLE_S }
        pose.hit = { side: e.side }
        shake = 0.85
        vdip = -1.6
        const at = { x: laneX(e.by.lane), y: { low: 0.4, high: 1.7, wall: 1.2 }[e.by.kind], z: -0.6 }, hue = TINTS[e.by.kind]
        bits.shards(26, { ...at, wide: 1.2, tall: 1, hue: [hue, '#ffffff'], speed: 4.4, ride: 0.6 })
        bits.burst(18, { ...at, hue, speed: 4.5, ride: 0.5 })
        bits.ring({ ...at, size: 0.5, hue: '#ff6d8f', ride: 0 })
      } else if (e.type === 'won') {
        for (const s of [-1, 1]) bits.burst(70, { x: s * 3.4, y: 1.2, z: -5, wide: 1.4, tall: 1, speed: 3.6, up: 9, fall: 7, life: 1.9, size: 0.13, hue: ['#ffd98a', '#ffffff', '#ff9ec2', '#9fe6ff'], ride: 0.25 })
      } else if (e.type === 'crash') {
        sore = null
        falls(e, run)
      } else if (e.type === 'revive') { fall = null; bits.burst(30, { x, y: 0.9, z: 0, speed: 3.4, up: 2.4, hue: ['#8fe9ff', '#ffffff'], ride: 0 }) }
    },
    dispose() { dead = true; for (const it of Object.values(gives)) it.dispose(); cast.dispose(); stage.dispose() },
  }
}
