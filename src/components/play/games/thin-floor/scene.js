// The picture of a match on the thin floor. It asks the live game for the moment in
// every frame and shows it; nothing in here decides anything.
//
//   const scene = makeScene(canvas, { live, looks, me, labels, onHud, onLost })     null without WebGL
//   scene.ask(steer.read)   scene.watch()  the next one to look at, when one is out   scene.dispose()
import { Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import game from '../../shared/games/thin-floor.js'
import { shine } from '../../stage/studio.js'
import makeBits from './bits.js'
import makeFigure from './figures.js'
import makeSounds from './sounds.js'
import makeTiles from './tiles.js'
import makeWorld from './worlds.js'

const { floorOf, turned, under, look } = game
const { JUMP, FALL, WIND, COOL, HUB, WIDE, READY } = look
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const mix = (a, b, k) => a + (b - a) * k
const within = (v, most) => v - Math.min(most, Math.max(-most, v)) // as near to the middle as it may be with v still in the picture
const turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const ease = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
const lost = (p) => !p.in || p.place > 1
const FOV = 34, TALL = 2 * Math.tan((FOV * Math.PI) / 360)
const CHIPS = { harbour: ['#c98f56', '#8a5f3a', '#e0b27a'], orchard: ['#7fae52', '#8b8f8e', '#5f9442'], clockwork: ['#f0cd86', '#c9964a', '#ff9d3c'] }
const DROPS = { harbour: ['#e6f7f2', '#9fd6cf'], orchard: ['#e8f6ee', '#a9d3c0'], clockwork: ['#ffb45a', '#ff7a1f'] }
const PARTY = ['#ffd45e', '#ff7a9a', '#6fd3ff', '#9be08a', '#c9a2ff']

export default function makeScene(canvas, { live, looks, me, labels, onHud, onLost }) {
  let built = false // the stage tells its size at once, before the scene is there
  const stage = makeStage(canvas, { fov: FOV, near: 0.5, far: 170, onFrame: frame, onSize: () => built && fit(), onLost })
  if (!stage) return null
  const { scene, camera } = stage, seats = live.seats, name = live.options.map
  const floor = floorOf(name, seats), world = makeWorld(name, floor), tiles = makeTiles(name, floor), bits = makeBits(), sounds = makeSounds(name)
  const first = game.create({ options: live.options, seats, seed: 1 }) // until the first picture is here
  const people = looks.map((who, i) => makeFigure(who, { own: i === me, cheap: i !== me && (seats > 4 || stage.quality < 2), shadow: stage.quality > 0 }))
  scene.add(world.group, tiles.group, bits.mesh, ...people.map((p) => p.group))

  const { sky } = world, { sun } = stage.light({ from: sky.from, sun: sky.sun, power: sky.power, sky: sky.above, ground: sky.below, fill: sky.fill })
  const wide = floor.radius + 2.5, c = sun.shadow.camera
  Object.assign(c, { left: -wide, right: wide, top: wide, bottom: -wide, near: 4, far: 60 })
  c.updateProjectionMatrix()
  sun.position.set(...sky.from).normalize().multiplyScalar(30)
  sun.target.position.set(0, -1.5, 0)
  stage.air(sky.back, ...sky.fog)
  if (name === 'clockwork') scene.environment = shine()

  let time = 0, away = 20, high = 1, upper = 1, watching = me, fellAt = 0, hud = '', started = false, walked = 0, round = 0, wonAt = 0, ended = 0
  const aim = new Vector3(), eye = new Vector3(), spot = new Vector3(), was = Array.from({ length: seats }, () => null)

  function fit() {
    const { w, h } = stage.size
    if (!w) return
    // So many metres across and deep at least: a phone held upright sees less to the sides, more ahead.
    away = Math.max(8 / (TALL * (w / h)), Math.min(w, h) < 480 && w > h ? 9 / TALL : 11.2 / TALL)
    high = h > w ? 1.02 : 0.94
  }

  // How far a place still counts for the ear: here 1, at the other end of the floor little.
  const near = (x, z) => 1 / (1 + ((x - aim.x) ** 2 + (z - aim.z) ** 2) * 0.05)

  tiles.on = (kind, i, x, z) => {
    const tile = floor.tiles[i], y = floor.levels[tile.level]
    if (tile.ring >= 0) { const a = tile.angle + turned(floor, tile.ring, tiles.step); x = Math.cos(a) * tile.middle; z = Math.sin(a) * tile.middle }
    const v = near(x, z)
    if (kind === 'crack') { sounds.crack(v); if (v > 0.2) bits.burst(x, y + 0.05, z, { n: 4, colors: CHIPS[name], up: 1.6, speed: 1.1, life: 0.5, size: 0.06 }) }
    else if (kind === 'fall') { sounds.fall(v); if (v > 0.12) bits.burst(x, y - 0.05, z, { n: 8, colors: CHIPS[name], up: 0.8, speed: 1.4, life: 0.8, size: 0.1, wide: 0.7 }) } else sounds.back(v)
  }

  let hand = null
  function frame(dt) {
    time += dt
    if (hand) live.input = hand()
    const f = live.frame()
    show(f, dt)
    world.update(time, dt)
    bits.step(dt)
  }

  // What everybody does at this moment: the own figure from the prediction, the others a little back.
  function read(f) {
    if (!f) return { s: first, step: 0, mine: null, list: first.people }
    const a = f.past, b = f.next, same = a.round === b.round, step = mix(a.t, b.t, f.k)
    const between = (p, q, k, off) => {
      if (!p.in || !q.in) return q
      return { ...q, x: mix(p.x, q.x, k) + off[0], y: mix(p.y, q.y, k) + off[1], z: mix(p.z, q.z, k) + off[2], vx: mix(p.vx, q.vx, k), vy: mix(p.vy, q.vy, k), vz: mix(p.vz, q.vz, k), a: turnTo(p.a, q.a, k) }
    }
    const list = b.people.map((q, i) => between(same ? a.people[i] : q, q, f.k, [0, 0, 0]))
    let mine = null
    if (f.mine) {
      const q = f.mine.people[me], p = f.was.round === f.mine.round ? f.was.people[me] : q
      list[me] = between(p, q, f.j, [f.off[0] || 0, f.off[1] || 0, f.off[2] || 0])
      mine = { s: f.mine, step: mix(f.was.t, f.mine.t, f.j), x: list[me].x, z: list[me].z }
      if (!q.in) mine = null // whoever is out watches the others, in their time
    }
    return { s: same ? a : b, step, mine, list }
  }

  function groundUnder(s, p) {
    for (let level = 0; level < floor.levels.length; level++) if (p.y > floor.levels[level] - 0.12 && under(s, floor, p.x, p.z, level) >= 0) return floor.levels[level]
    return null
  }

  function show(f, dt) {
    const { s, step, mine, list } = read(f), now = mine?.s ?? s
    const before = now.go - now.t + Math.max(0, -(f?.step ?? -READY)) // steps until they may run, the room's countdown too
    if (now.round !== round) { round = now.round; fellAt = 0; watching = me; wonAt = 0; was.fill(null) }
    tiles.step = mine ? mine.step : step
    tiles.update(mine, { s, step }, dt)

    const over = !!f && !!game.over(f.next)
    ended = over ? ended + dt : 0

    list.forEach((p, i) => {
      const own = i === me, state = own && f?.mine ? f.mine : s, ground = p.in ? groundUnder(state, p) : null
      if (over && p.in) p = rest(p, ground)
      // The rings are drawn where they are for me: the others ride along on theirs.
      if (!own && mine && floor.turns && p.in) p = ride(p, i, mine.step, step, dt)
      const foreseen = !own && !!f?.mine && !p.stun && f.mine.people[i].stun > 0 && f.mine.people[i].by === me
      people[i].show(p, { dt, wins: state.end > 0 && state.won === i, waits: before > 40, floor: ground, foreseen })
      hear(p, i, own, foreseen)
      label(p, i, own)
    })

    const lead = list[me]
    if (me >= 0 && lost(lead) && !fellAt) fellAt = time
    if (watching < 0 || (fellAt && time > fellAt + 1.3 && watching === me) || (watching !== me && lost(list[watching]) && !now.end)) pick(list)
    if (now.end && now.won >= 0) watching = now.won
    if (now.end && !wonAt) {
      wonAt = time
      sounds.won(now.won === me)
      const p = list[now.won]
      if (p?.in) bits.burst(p.x, p.y + 2, p.z, { n: 46, colors: PARTY, up: 3.2, speed: 2.6, life: 1.5, size: 0.09, wide: 0.3 })
    }
    film(now, list[Math.max(0, watching)], before, dt)
    if (f && !started && now.t >= now.go) { sounds.go(); started = true } else if (now.t < now.go) started = false

    const standing = list.filter((p) => p.on && !lost(p)).length
    const told = { round: now.round, rounds: now.rounds, phase: now.end ? 'end' : now.t < now.go ? 'ready' : 'run', standing, out: me >= 0 && !!fellAt, watching: watching === me ? -1 : watching, won: now.end ? now.won : -1, list: list.map((p) => ({ on: p.on, in: !lost(p), wins: p.wins })) }
    const text = JSON.stringify(told)
    if (text !== hud) { hud = text; onHud(told) }
  }

  // The match is over and the numbers stand still: whoever is in the air comes down, whoever runs stops.
  function rest(p, ground) {
    const y = p.ground ? p.y : Math.max(ground ?? -99, p.y + p.vy * ended - (FALL * ended * ended) / 2)
    return { ...p, y, vx: 0, vz: 0, vy: p.vy - FALL * ended, ground: p.ground || y === ground, in: y > world.deep }
  }

  const rides = Array(seats).fill(0)
  function ride(p, i, to, from, dt) {
    const r = Math.hypot(p.x, p.z), ring = Math.min(floor.turns.first.length - 1, Math.floor((r - HUB) / WIDE))
    const want = ring < 0 ? 0 : turned(floor, ring, to) - turned(floor, ring, from)
    if (p.ground) rides[i] = toward(rides[i], Math.atan2(Math.sin(want), Math.cos(want)), 14, dt)
    const k = Math.cos(rides[i]), q = Math.sin(rides[i])
    return { ...p, x: p.x * k - p.z * q, z: p.x * q + p.z * k, a: p.a - rides[i] }
  }

  function hear(p, i, own, foreseen) {
    const b = was[i], v = own ? 1 : near(p.x, p.z) * 0.8
    if (b) {
      if (b.in && !p.in) {
        sounds.out(own ? 1 : 0.8 * near(b.x, b.z))
        world.splash?.(b.x, b.z)
        bits.burst(b.x, world.deep + 0.2, b.z, { n: 18, colors: DROPS[name], up: 4.4, speed: 1.6, life: 0.9, size: 0.12, wide: 0.4 })
      } else if (p.in && b.in) {
        if (b.ground && !p.ground && p.vy > JUMP * 0.6) sounds.jump(v)
        if (!b.ground && p.ground && b.vy < -2) { sounds.land(v, Math.min(1, -b.vy / 12)); tiles.press(standsOn(p), Math.min(1.6, -b.vy * 0.16)); if (v > 0.3) bits.burst(p.x, p.y + 0.04, p.z, { n: 3, colors: CHIPS[name], up: 0.9, speed: 1.4, life: 0.35, size: 0.045, wide: 0.3 }) }
        if (p.cool > b.cool) sounds.wind(v)
        const hit = p.stun > b.stun || (foreseen && !b.foreseen && !b.stun)
        if (hit && !(p.stun > b.stun && b.foreseen)) { sounds.push(own || p.by === me ? 1 : v); bits.burst(p.x, p.y + 1, p.z, { n: 9, colors: ['#ffffff', '#ffe9b8'], up: 1.6, speed: 3, life: 0.4, size: 0.07, wide: 0.15 }) }
        if (own && p.ground) { walked += Math.hypot(p.vx, p.vz) * (time - b.time); if (walked > 1.35) { walked = 0; sounds.step(1) } }
      }
    }
    was[i] = { in: p.in, x: p.x, z: p.z, vy: p.vy, ground: p.ground, cool: p.cool, stun: p.stun, foreseen, time }
  }
  function standsOn(p) {
    let best = -1, least = 1.1
    if (floor.turns) return best
    floor.tiles.forEach((t, i) => { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < least && Math.abs(floor.levels[t.level] - p.y) < 0.2) { least = d; best = i } })
    return best
  }

  function label(p, i, own) {
    const el = labels[i]
    if (!el) return
    const seen = !own && p.in
    if (seen) {
      spot.set(p.x, p.y + people[i].avatar.height + 0.32, p.z).project(camera)
      el.style.transform = `translate(${((spot.x + 1) / 2) * stage.size.w}px, ${((1 - spot.y) / 2) * stage.size.h}px) translate(-50%, -100%)`
    }
    // Not behind the line at the top.
    const covered = (1 - spot.y) * stage.size.h < 130 && Math.abs(spot.x) * stage.size.w < 400
    el.style.opacity = seen && !covered && Math.abs(spot.x) < 1.05 && Math.abs(spot.y) < 1.02 ? 1 : 0
  }

  // The next one who still stands, for somebody who is out or only watches.
  function pick(list) {
    for (let k = 1; k <= seats; k++) { const i = (Math.max(0, watching) + k) % seats; if (i !== me && !lost(list[i])) { watching = i; return } }
    if (watching < 0) watching = 0
  }

  // From above and behind, never turning, so that up on the stick is always up on the screen.
  function film(s, p, before, dt) {
    const follow = me < 0 || watching !== me, side = (stage.size.w / stage.size.h) * TALL * away * 0.5
    const near = p.in ? p : { x: aim.x, y: aim.y, z: aim.z }
    const hold = (v, half) => { const most = Math.max(0, floor.radius - half * 0.62); return Math.min(most, Math.max(-most, v * 0.92)) }
    let k = follow ? 1.16 : 1, x = hold(near.x, side), z = hold(near.z, TALL * away * 0.62)
    if (!calm.matches) {
      if (before > 0) { const start = ease((before - READY * 0.2) / (READY * 0.5)); k += 0.42 * start; x = mix(x, within(near.x, side * k * 0.7), start); z = mix(z, within(near.z, TALL * away * k * 0.34), start) } // the whole floor first
      if (s.end) k *= 1 - 0.3 * ease((time - wonAt) / 0.9)
    }
    if (s.end && p.in) { x = p.x; z = p.z }
    // Only as deep as the level one stands on: a jump does not move the picture.
    const level = floor.levels.length > 1 && near.y < -1.6 ? floor.levels[1] : 0, y = level + 0.5
    const quick = film.begun ? 5 : 1e4
    film.begun = true
    aim.set(toward(aim.x, x, quick, dt), toward(aim.y, y, quick * 0.8, dt), toward(aim.z, z, quick, dt))
    film.k = toward(film.k ?? k, k, 6, dt)
    const d = away * film.k
    eye.set(aim.x, aim.y + Math.sin(high) * d, aim.z + Math.cos(high) * d)
    camera.position.copy(eye)
    camera.lookAt(aim)
    camera.updateMatrixWorld()
    scene.fog.near = d + sky.fog[0] - 20
    scene.fog.far = d + sky.fog[1] - 20
    if (floor.levels.length > 1) {
      const to = near.y < -1.2 ? 0.1 : 1
      if (upper !== to) { upper = Math.abs(upper - to) < 0.01 ? to : toward(upper, to, 9, dt); tiles.fade(0, upper) }
    }
  }

  built = true
  fit()
  stage.start()
  return {
    /** What the player wants is read right before every picture, so that a press is in it. */
    ask(read) { hand = read },
    watch() { const list = live.newest?.people; if (list) pick(list) },
    dispose() { people.forEach((p) => p.dispose()); stage.dispose() },
  }
}
