// The picture of a run. It asks the page for the run in every frame and shows it;
// nothing in here decides anything.
//
//   const scene = makeScene(canvas, { id, tick, onLost })      null without WebGL
//     tick(dt)  the page moves its run on and answers { run, rest, status, best }
//               rest: seconds since the last step of the rules, to draw smoothly
//   scene.choose(id, dir)   scene.start(swing)   scene.wait()   scene.happened(event)
//   scene.begin()   everything is made; the promise ends when the picture runs
//   scene.here      the chosen runner has a body
//   scene.stage, scene.dispose()
import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three'
import makeCast from '../../../components/arcade/runner/castView'
import makePickup from '../../../components/arcade/runner/pickups'
import makeStage from '../../../components/arcade/runner/stage'
import brush from './brush'
import { makeBeacon, makeBits, makeWind } from './effects'
import { AHEAD, JUMP_V, pace, SLIDE_S } from './engine'
import { PLAIN } from './grain'
import paint from './paint'
import { LANE } from './places/parts'
import makeThings from './things'
import makeWorld from './world'

export const M = 1.6 // metres in the picture for one z of the rules
const GROUND = AHEAD * M // and for one metre of score
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const smooth = (t) => t * t * (3 - 2 * t)
const lanes = [-LANE, 0, LANE]
const TINTS = { magnet: '#ff7a59', shield: '#5fd0e8', boost: '#ffd25e' }
// what the shoes kick up, and the edge of light on the runner
const GROUNDS = [['#8f8ba3', '#ffc79a'], ['#e6d2ae', '#fff0cf'], ['#7fa3ba', '#9fe4ff']].map(([dust, rim]) => ({ dust: new Color(dust), rim: new Color(rim) }))

export default function makeScene(canvas, { id, tick, sounds, onLost }) {
  const stage = makeStage(canvas, { fov: 56, onFrame: frame, onLost })
  if (!stage) return null
  const { scene } = stage
  const cast = makeCast(stage, { id }) // first: its body is modelled beside the page meanwhile
  const world = makeWorld(stage), things = makeThings(stage, world.grain), bits = makeBits(stage), wind = makeWind(stage)
  const line = bestLine(stage, world.grain)
  let dead = false

  // Everything is made and drawn once before the canvas is shown, piece by piece:
  // the page stays awake, and no shader has to be translated in the run.
  const pause = (ms = 0) => new Promise((done) => { setTimeout(done, ms) })
  async function begin() {
    for (const i of [0, 1, 2]) { await pause(); if (dead) return; world.build(i) }
    await Promise.race([cast.figure.ready, pause(1500)])
    if (dead) return
    Object.keys(TINTS).forEach((kind) => { picks[kind] = [sign(kind)]; cast.figure.update(0.05, { power: kind }) })
    warm()
    const { renderer, camera } = stage, parts = scene.children.filter((o) => !o.isLight)
    for (const o of parts) o.visible = false
    for (const o of parts) {
      o.visible = true
      renderer.render(scene, camera)
      o.visible = false
      await pause()
      if (dead) return
    }
    for (const o of parts) o.visible = true
    stage.start()
  }

  const pose = { move: 'run', speed: 0, t: 0, lean: 0, turn: 0, power: null }
  const cam = { x: 0, y: 3.2, z: 6.4, tx: 0, ty: 1.2, tz: -7, fov: 56 }
  const picks = {}, fly = [], thrown = []
  let x = 0, vx = 0, dip = 0, vdip = 0, landed = 9, over = 0, recoil = 0, shake = 0, boost = 0, wide = 0, shown = null, was = 0, rub = 0, slip = 0, passed = false

  const reset = () => { x = 0; vx = dip = vdip = shake = boost = wide = over = was = slip = 0; landed = 9; fly.length = thrown.length = 0; bits.clear(); passed = false }

  function frame(dt, now) {
    const { run, rest, status, best } = tick(dt)
    if (run !== shown) { shown = run; reset(); line.set(best) }
    const playing = status === 'playing', ended = status === 'over', still = calm.matches
    const speed = pace(run) * GROUND, extra = playing ? rest * speed : 0
    const gone = run.distance * GROUND + extra
    if (ended) {
      if (best.beaten && over <= 1.35 && over + dt > 1.35) { sounds.best(); bits.paper(60, { x, y: 0.4, z: -0.5, wide: 8, up: 6.5, speed: 2.6, life: 2.2 }) }
      over += dt
    }
    slip = ended ? recoil * smooth(clamp(over / 0.28)) : 0
    const at = gone - slip, flow = Math.max(-0.5, at - was)
    was = at

    // ── the runner ──
    const goal = lanes[run.lane]
    if (playing) { const pull = (goal - x) * 420 - vx * 33; vx += pull * dt; x += vx * dt; if (Math.abs(goal - x) < 0.002 && Math.abs(vx) < 0.02) { x = goal; vx = 0 } } else if (!ended) x = toward(x, goal, 12, dt)
    const high = Math.max(0, run.jumpH - run.jumpVy * (playing ? rest : 0))
    landed += dt
    const air = run.jumpH > 0
    pose.move = ended ? (best.beaten && over > 1.2 ? 'cheer' : 'fall') : status === 'ready' ? 'idle' : run.slide > 0 ? 'slide' : air ? 'jump' : landed < 0.16 ? 'land' : 'run'
    pose.speed = playing ? speed : status === 'paused' ? 0 : ended ? 0 : speed
    pose.t = run.slide > 0 ? 1 - run.slide / SLIDE_S : air ? clamp((run.jumpVy + JUMP_V) / (2 * JUMP_V)) : 0
    pose.lean = toward(pose.lean, clamp(vx / 7, -1, 1), 18, dt)
    pose.turn = pose.lean
    pose.power = run.power
    pose.left = run.powerT
    const ground = GROUNDS[world.placeAt(at)]
    cast.figure.dust.copy(ground.dust)
    cast.figure.rim.lerp(ground.rim, 1 - Math.exp(-4 * dt))
    cast.root.position.set(x, ended ? toward(cast.root.position.y, 0, 9, dt) : high, 0)
    // At a new best the runner turns round to us in the first hop, and has light on the face.
    const round = ended && best.beaten ? smooth(clamp((over - 1.3) / 0.5)) : 0
    cast.root.rotation.y = round * Math.atan2(x - cam.x, -cam.z)
    if (status !== 'paused') cast.update(dt, pose)
    if (round) cast.figure.lamp = 0.85 * round

    // ── the camera: behind and above, a little late, wider when it is fast ──
    const tall = stage.size.tall, fast = clamp((speed - 7) / 11)
    boost = toward(boost, run.power === 'boost' && playing ? 1 : 0, 4, dt)
    wide = toward(wide, still ? 0 : fast * 4 + boost * 9, 3, dt)
    vdip += (-dip * 150 - vdip * 17) * dt
    dip += vdip * dt
    shake = Math.max(0, shake - dt * 2.4)
    const near = ended && !still ? smooth(clamp(over / 1.6)) : 0, sway = still ? 0 : shake * shake
    const side = tall ? 0.72 : 0.6
    cam.x = toward(cam.x, x * side + near * 1.3, 7, dt) + Math.sin(now * 0.071) * sway * 0.28
    cam.y = (tall ? 3.55 : 2.7) + (still ? 0 : dip) + high * 0.22 - near * 1.35 + Math.sin(now * 0.093) * sway * 0.22 - boost * (still ? 0 : 0.3)
    cam.z = (tall ? 6.5 : 4.85) - near * ((tall ? 1.9 : 0.9) + round * 0.9)
    cam.tx = x * (side + 0.16) + near * 0.1
    cam.ty = (tall ? 1.0 : 1.25) + high * 0.3 - near * 0.65
    cam.tz = -7 + near * 6
    cam.fov = (tall ? 60 : 54) + wide
    cast.aim(dt, cam)

    // ── the way ──
    stage.bend.side = still ? 0 : (Math.sin(at * 0.021) * 0.6 + Math.sin(at * 0.0083 + 1) * 0.7) * 0.00042 * clamp(at / 60)
    world.show(at, cam.z, now, speed)
    things.air(world)
    blocks(run, extra - slip, now, at)
    coins(run, extra, now, dt, high)
    pickups(run, extra - slip, now, dt)
    line.show(at, now)
    if (playing && !passed && best.from > 0 && run.score > best.from) { passed = true; bits.paper(70, { x: 0, y: 3.4, z: -1.5, wide: 26, tall: 2.6, speed: 4, up: 1.5, ride: 0.35 }); sounds.best() }

    if (playing && run.slide > 0 && !still) {
      rub += dt
      if (rub > 0.03) { rub = 0; bits.sparks(1, { x: x + (Math.random() < 0.5 ? -0.5 : 0.5), y: 0.12, z: 0.2, speed: 1.4, up: 1.6, life: 0.3, ride: 0.6 }) }
    }
    if (status !== 'paused') bits.update(dt, flow)
    wind.blow(still || !playing ? 0 : clamp((speed - 13) / 9) * 0.1 + boost * 0.5, flow)
  }

  // One of everything that comes later in the run.
  function warm() {
    for (const mesh of [...things.blocks.flat(), things.coins, things.flying, things.under]) { things.set(mesh, 0, 0, 0, -4); mesh.count = 1; mesh.visible = mesh.instanceMatrix.needsUpdate = true }
    bits.dust(1, { x: 0, y: 1, z: -4 })
    bits.update(0, 0)
    bits.clear()
    wind.blow(0.1, 0)
  }

  // ── What lies on the track ──
  function blocks(run, extra, now, at) {
    const count = [[0, 0, 0], [0, 0, 0]]
    for (const o of run.obstacles) {
      if (o.z < -3) continue
      o.where ??= world.placeAt(run.distance * GROUND + o.z * M)
      o.born ??= now
      const kind = o.type === 'low' ? 0 : 1, mesh = things.blocks[kind][o.where], i = count[kind][o.where]
      if (i >= mesh.instanceMatrix.count) continue
      const grow = clamp((now - o.born) / 350)
      things.set(mesh, i, lanes[o.lane], 0, extra - o.z * M, 0, 0.3 + 0.7 * smooth(grow))
      count[kind][o.where] += 1
    }
    for (let k = thrown.length - 1; k >= 0; k--) { // what the shield has knocked out of the way
      const o = thrown[k], t = (now - o.at) / 1000
      if (t > 0.9) { thrown.splice(k, 1); continue }
      const mesh = things.blocks[o.kind][o.where], i = count[o.kind][o.where]
      if (i >= mesh.instanceMatrix.count) continue
      things.set(mesh, i, o.x + o.side * t * 4.5, t * 7 - t * t * 9, o.z + at - o.gone - t * 9, o.side * t * 5, 1 - t * 0.5, -t * 7)
      count[o.kind][o.where] += 1
    }
    things.blocks.forEach((kinds, k) => kinds.forEach((mesh, w) => { mesh.count = count[k][w]; mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = mesh.visible }))
  }

  function coins(run, extra, now, dt, high) {
    const { coins: mesh, under, flying } = things
    let n = 0, s = 0
    const pull = run.power === 'magnet' && run.alive && !calm.matches
    for (const c of run.coins) {
      if (c.h < -0.6 || n >= 160) continue // deeper than the ground: nobody can take it, nobody sees it
      c.born ??= now
      const pop = clamp((now - c.born) / 300), z = extra - c.z * M, cx = lanes[c.lane], cy = 0.62 + Math.max(0, c.h)
      let px = cx, py = cy
      if (pull && c.z > -0.4 && c.z < 5) { const k = smooth(clamp((5 - c.z) / 4.6)); px += (x - cx) * k * 0.72; py += Math.sin(k * Math.PI * 0.8) * 0.75 + (high + 0.9 - cy) * k * 0.4 }
      c.px = px; c.py = py; c.pz = z
      const size = pop < 1 ? 1 + Math.sin(pop * Math.PI) * 0.35 - (1 - pop) : 1
      things.set(mesh, n++, px, py + Math.sin(now * 0.004 + c.z) * 0.03, z, now * 0.0042 + c.z * 0.32, Math.max(0.01, size))
      things.set(under, s++, px, 0.095, z, 0, size * Math.max(0.3, 1 - (py - 0.6) * 0.45))
    }
    mesh.count = n; under.count = s
    mesh.visible = under.visible = n > 0
    if (n) mesh.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = true
    // Taken coins fly in an arc to the magnet, or up past the shoulder.
    let f = 0
    for (let k = fly.length - 1; k >= 0; k--) {
      const c = fly[k]
      c.t += dt / c.long
      const tx = x + (c.magnet ? 0.28 : 0), ty = high + (c.magnet ? 1.15 : 1.0)
      if (c.t >= 1) { bits.sparks(c.magnet ? 5 : 3, { x: tx, y: ty, z: -0.1, speed: 1.6, up: 1.2, life: 0.32, ride: 0 }); fly.splice(k, 1); continue }
      const e = c.t * c.t * (2.2 - 1.2 * c.t), arc = Math.sin(c.t * Math.PI)
      things.set(flying, f++, c.x + (tx - c.x) * e, c.y + (ty - c.y) * e + arc * c.arc, c.z + (0 - c.z) * e, now * 0.02, 1 - c.t * 0.55)
      if (f >= 24) break
    }
    flying.count = f
    flying.visible = f > 0
    if (f) flying.instanceMatrix.needsUpdate = true
  }

  // One power-up on the track: the thing, and the light it stands in.
  function sign(kind) {
    const root = new Group(), thing = makePickup(kind), beacon = makeBeacon(TINTS[kind])
    root.add(thing.root, beacon.root)
    scene.add(root)
    return { root, thing, beacon }
  }

  function pickups(run, extra, now, dt) {
    for (const list of Object.values(picks)) for (const p of list) p.root.visible = false
    const used = {}
    for (const p of run.pickups) {
      const list = (picks[p.type] ??= []), i = used[p.type] = (used[p.type] ?? -1) + 1
      list[i] ??= sign(p.type)
      const { root, thing, beacon } = list[i], z = extra - p.z * M, low = stage.bend.at(z)
      p.born ??= now
      root.visible = true
      root.position.set(lanes[p.lane] + low.x, low.y, z)
      const grown = Math.max(0.01, smooth(clamp((now - p.born) / 400)))
      thing.root.scale.setScalar(grown * 1.55)
      thing.update(dt, now)
      beacon.update(calm.matches ? 0 : now, grown)
    }
  }

  return {
    stage, begin,
    get here() { return cast.here },
    choose: (next, dir) => cast.choose(next, dir),
    start(swing) { cast.start({ swing }); sounds.start() },
    wait() { cast.wait() },
    happened(e, run) {
      if (e.type === 'land') { landed = 0; vdip = -1.5 }
      else if (e.type === 'coin') { const { coin: c } = e; if (c.pz !== undefined && !calm.matches) fly.push({ x: c.px, y: c.py, z: Math.min(0, c.pz), t: 0, long: e.magnet && c.lane !== run.lane ? 0.3 : 0.16, arc: e.magnet && c.lane !== run.lane ? 0.8 : 0.1, magnet: e.magnet }) }
      else if (e.type === 'pickup') { bits.sparks(26, { x, y: 1, z: -0.4, speed: 4.4, up: 2, color: TINTS[e.kind], size: 0.13, ride: 0.3 }); if (e.kind === 'boost') vdip = -0.8 }
      else if (e.type === 'saved') {
        shake = 0.8
        cast.figure.saved()
        bits.sparks(44, { x, y: 1, z: -0.7, speed: 6, up: 3, color: ['#9fe9fa', '#ffffff', '#5fd0e8'], size: 0.13, life: 0.8, ride: 0.3 })
        if (!calm.matches) thrown.push({ kind: e.from.type === 'low' ? 0 : 1, where: e.from.where ?? 0, x: lanes[e.from.lane], z: -e.z * M, side: run.lane === 0 ? -1 : run.lane === 2 ? 1 : Math.random() < 0.5 ? -1 : 1, at: performance.now(), gone: was })
      } else if (e.type === 'won') bits.paper(110, { x: 0, y: 3.4, z: -1.5, wide: 26, tall: 2.6, speed: 4, up: 1.5, ride: 0.35, life: 2.6 })
      else if (e.type === 'crash') { shake = 1.1; recoil = Math.max(0.25, 1.25 - e.into.z * M); bits.dust(16, { x, y: 0.5, z: -0.4, speed: 2.4, size: 0.34, life: 0.9 }); bits.sparks(14, { x, y: 0.8, z: -0.5, speed: 3.4 }) }
    },
    dispose() { dead = true; cast.dispose(); for (const list of Object.values(picks)) for (const p of list) { p.thing.dispose(); p.beacon.dispose() } world.dispose(); stage.dispose() },
  }
}

// ── Where the best run ended: a banner over the track, seen from far ──
function bestLine(stage, grain) {
  const group = new Group(), b = brush(), wide = 4.7
  const rope = (t) => 5.05 - Math.sin(t * Math.PI) * 0.55
  b.look('#26343e').pipe(Array.from({ length: 15 }, (_, i) => [-wide + (i / 14) * wide * 2, rope(i / 14), 0]), 0.025, 5)
  for (let i = 0; i < 22; i++) {
    const t = (i + 0.5) / 22, x = -wide + t * wide * 2, y = rope(t)
    if (Math.abs(x) < 1.75) continue
    b.look(['#e2442a', '#fbf0da', '#ffb629', '#3f8fa8'][i % 4], { on: PLAIN, glow: 0.3, sway: 0.02 })
    for (const f of [1, -1]) { const p = [x - 0.17, y, 0], q = [x + 0.17, y, 0], u = [x, y - 0.42, 0.02]; if (f > 0) b.face(u, q, p, p); else b.face(u, p, q, q) }
  }
  for (let i = 0; i < 24; i++) b.look(i % 2 ? '#fbf0da' : '#e2442a', { glow: 0.35 }).box(-3.3 + (i + 0.5) * 0.275, 0.09, 0, 0.275, 0.012, 0.34, 'dbflr')
  const material = paint(stage, grain, { air: '#4f7689', near: 60, far: 170, power: 0 })
  const canvas = document.createElement('canvas')
  canvas.width = 1024; canvas.height = 256
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const sign = new Mesh(new PlaneGeometry(3.3, 0.825), stage.bend(new MeshBasicMaterial({ map, toneMapped: false })))
  sign.position.set(0, 4.12, 0.03)
  const rest = new Mesh(b.geometry(), material)
  rest.frustumCulled = sign.frustumCulled = false
  group.add(rest, sign)
  group.visible = false
  stage.scene.add(group)
  let at = 0, says = null
  const write = (metres) => {
    if (says === metres) return
    says = metres
    const c = canvas.getContext('2d')
    c.fillStyle = '#fbf0da'; c.fillRect(0, 0, 1024, 256)
    c.fillStyle = '#e2442a'; c.fillRect(0, 0, 1024, 18); c.fillRect(0, 238, 1024, 18)
    c.fillStyle = '#1b2630'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = '800 118px Poppins, sans-serif'
    c.fillText(`Best ${metres.toLocaleString()} m`, 512, 134, 960)
    map.needsUpdate = true
  }
  return {
    set({ from }) { at = from * GROUND; if (from > 0) write(from) },
    show(gone) { group.visible = at > 0 && at - gone < 130 && gone - at < 9; group.position.z = gone - at },
  }
}
