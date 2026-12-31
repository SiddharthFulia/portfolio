// The picture of a race over the roofs. It asks the live game for the moment in every
// frame and shows it; nothing in here decides anything.
//
//   const scene = makeScene(canvas, { live, looks, me, labels, marks, onHud, onLost })     null without WebGL
//   scene.ask(steer.read)   scene.watch()  the next one to look at   scene.dispose()
import { Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import game, { GAP, WALL, courseOf } from '../../shared/games/marigold-mile.js'
import makeBits, { DUST, PAPER, PETALS, makeGusts, makeStreaks } from './bits'
import { LANE } from './mason'
import makeRunner, { makeSpots } from './runners'
import makeSounds from './sounds'
import makeTown, { AIR } from './town'

const { LENGTH, FALL, AIR: UP_TIME, BLOWS } = game.look, UP = (FALL * UP_TIME) / 2, TPS = 128, COUNT = 384
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const mix = (a, b, k) => a + (b - a) * k
const clamp = (v) => Math.min(1, Math.max(0, v))
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t) }
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const SUN = new Vector3(-7.5, 8.6, 6.4), AHEAD = 13, SPAN = 21 // metres: the shadow's window lies ahead of the camera
const HOME = [0, -1.25, 1.25, -2.5, 2.5, -0.62, 0.62, 1.9] // where each place stands when it is in, the last ones behind
const NEXT = [0, -0.58, 0.58, -0.3, 0.3] // how far aside those stand who share a lane with somebody

export default function makeScene(canvas, { live, looks, me, labels, marks, onHud, onLost }) {
  const stage = makeStage(canvas, { fov: 50, near: 0.3, far: 900, onFrame: frame, onLost })
  if (!stage) return null
  const { scene, camera } = stage, seats = live.seats, bits = makeBits(), streaks = makeStreaks(), sounds = makeSounds(), spots = makeSpots(seats)
  stage.air(AIR, 60, 330)
  const { sun } = stage.light({ from: SUN.toArray(), sun: '#ffd9a6', power: 3.5, sky: '#c3c6ee', ground: '#b98468', fill: 1.75 })
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: SPAN, bottom: -SPAN, near: 1, far: 70 })
  sun.shadow.camera.up.set(0, 0, -1) // so that a step along the way is a step along the shadow's grid, and nothing flickers
  sun.shadow.camera.updateProjectionMatrix()
  const people = looks.map((look, i) => makeRunner(look, { own: i === me, cheap: i !== me && (seats > 4 || stage.quality < 2), shadow: stage.quality > 0, spot: (...spot) => spots.put(i, ...spot) }))
  scene.add(bits.mesh, streaks.mesh, spots.mesh, ...people.map((p) => p.group))

  let course = null, town = null, gusts = null, time = 0, seenAt = 0, told = '', toldAt = 0, watching = me, started = false, counted = 9, homeAt = 0, wasPlace = 0, petals = 0, steps = 0, calmNow = calm.matches
  const shown = Array.from({ length: seats }, () => null), was = Array.from({ length: seats }, () => null), aside = Array(seats).fill(0), rests = Array(seats).fill(0), named = Array(seats).fill(null), wides = [], tags = []
  const eye = new Vector3(0, 12, 14), look = new Vector3(0, 0, -40), spot = new Vector3(), lens = { shake: 0, wide: 0, zoom: 0, set: false }

  function build(seed) {
    course = courseOf(seed)
    town = makeTown(course, { seed, length: LENGTH, fine: stage.quality })
    gusts = makeGusts(course.gusts, LANE)
    scene.add(town.group, gusts.mesh)
    stage.air(AIR, 45, town.seen + 30)
  }

  // ── where everybody is ──
  // The own runner comes from the prediction. In a race it matters who is ahead, so the others
  // are shown there too, where they are by now, and glide when the server knows better.
  const between = (p, q, k, n) => ({ ...q, d: mix(p.d, q.d, k), x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), v: mix(p.v, q.v, k), vy: mix(p.vy, q.vy, k), slide: Math.max(0, q.slide - n), slow: Math.max(0, q.slow - n), blown: Math.max(0, q.blown - n) })
  function read(f, dt) {
    if (f.mine) {
      const n = mix(f.was.n, f.mine.n, f.j)
      return f.mine.runners.map((q, i) => {
        const p = between(f.was.runners[i], q, f.j, n)
        if (i === me) { p.d += f.off[0] || 0; p.x += f.off[1] || 0; p.y = Math.max(0, p.y + (f.off[2] || 0)); return p }
        return glide(i, p, dt)
      })
    }
    const n = mix(f.past.n, f.next.n, f.k)
    return f.next.runners.map((q, i) => between(f.past.runners[i], q, f.k, n))
  }
  function glide(i, p, dt) {
    const row = course.rows[p.at]
    if (row && !p.met && !p.time && row.lanes[p.lane] === WALL && p.d > row.d - 0.35) p.d = Math.max(row.d - 0.35, 0) // nobody is seen in a wall
    const g = shown[i]
    if (!g || Math.abs(p.d - g.d) > 7) { shown[i] = { d: p.d, x: p.x, y: p.y }; return p }
    const on = g.d + p.v * dt
    g.d = Math.max(g.d, on + (p.d - on) * (1 - Math.exp(-dt * 9)))
    g.x = toward(g.x, p.x, 16, dt); g.y = toward(g.y, p.y, 28, dt)
    return { ...p, d: g.d, x: g.x, y: g.y < 0.01 ? 0 : g.y }
  }
  // Over an alley one sinks into the awning and is thrown up again.
  function sink(p) {
    const row = course.rows[p.at], way = row?.gap ? p.d - row.d : -1
    if (way <= 0 || p.d > row.end) return 0
    if (!p.met) return p.y > 0 ? 0 : -0.35 * clamp(way / 0.6) ** 2
    const age = (UP - p.vy) / FALL
    return -(0.35 + 0.62 * Math.sin(clamp(age / 0.17) * Math.PI)) * (1 - ease(age / 0.3))
  }
  const overRoof = (d) => { for (const g of course.rows) { if (g.gap && d > g.d && d < g.end) return false; if (g.d > d) break } return true }

  // ── one picture ──
  let hand = null
  function frame(dt, now) {
    const went = seenAt ? Math.min(0.5, (now - seenAt) / 1000) : dt // the stage counts 0.05 s at most: on a slow device everybody would run away from the camera
    seenAt = now
    time += dt
    calmNow = calm.matches
    if (hand) live.input = hand(performance.now(), was[me]?.lane ?? 1)
    const f = live.frame(now)
    if (!f) return
    if (!course) build(f.next.seed)
    const list = read(f, went), s = f.mine ?? f.next, step = me >= 0 && f.step > 0 ? f.step : Math.min(0, f.shown) || (me < 0 ? f.shown : 0), over = !!game.over(f.next)
    // Everybody at the gate, and who is where.
    const before = (a, b) => (a.on !== b.on ? a.on > b.on : a.time && b.time ? a.time < b.time : a.time || b.time ? a.time > 0 : a.d > b.d)
    const places = list.map((p) => 1 + list.filter((o) => before(o, p)).length)
    if (watching < 0 || !list[watching]?.on) watching = places.indexOf(1)
    const at = list[watching], z = -at.d, view = camera.matrixWorld.elements // its third column points away from what it looks at

    list.forEach((p, i) => {
      // Those who share a lane give each other room; the own runner keeps to the middle.
      const beside = list.filter((o, k) => k !== i && o.on && Math.round(o.x) === Math.round(p.x) && Math.abs(o.d - p.d) < 3.2 && (k === me || k < i)).length
      const room = i === me ? 0 : NEXT[Math.min(4, beside)]
      aside[i] = lens.set ? toward(aside[i], room, 5, dt) : room
      rests[i] = p.time ? (lens.set ? Math.min(1, rests[i] + dt / 1.7) : 1) : 0
      const rest = ease(rests[i]), spot = places[i] - 1, X = mix((p.x - 1) * LANE + aside[i], HOME[spot], rest), Z = mix(-p.d, (spot > 4 ? 1.15 : 0) - LENGTH - 9.2, rest), down = sink(p), back = at.d - p.d
      const clear = i === watching || p.on === 0 || lens.back ? p.on : back > 0.7 && back < 9 && Math.abs(X - mix(eye.x, (at.x - 1) * LANE, 0.6)) < 1.15 ? 1 - clamp((back - 0.7) / 0.6) : 1
      p.X = X; p.Z = Z
      p.clear = clear
      people[i].show({ ...p, x: X, y: p.y + down, z: Z }, { dt, waits: step <= 0, home: !!p.time, first: places[i] === 1, floor: overRoof(p.d), clear, away: (camera.position.x - X) * view[8] + (camera.position.z - Z) * view[10] })
      hear(p, i, step)
    })
    spots.done()

    if (watching === me && me >= 0) {
      if (at.time && !homeAt) { homeAt = time; sounds.home(places[me]); party(at) }
      const place = places[me]
      if (wasPlace && place < wasPlace && step > 256 && !at.time) sounds.ahead()
      wasPlace = place
    }
    wind(at, dt)
    film(at, step, went)
    const texel = (2 * SPAN) / sun.shadow.mapSize.y / 0.86, zz = Math.round((eye.z - AHEAD) / texel) * texel
    sun.target.position.set(0, 0, zz)
    sun.position.set(SUN.x * 2.6, SUN.y * 2.6, zz + SUN.z * 2.6)
    town.update(time, dt, eye.x, camera.position.z, lens.back, at, zz)
    gusts.update(time, dt)
    bits.step(dt)
    tags.length = 0
    const from = lens.back ? camera.position.z : at.Z // at the gate whoever stands in front comes first
    list.map((_, i) => i).sort((a, b) => Math.abs(list[a].Z - from) - Math.abs(list[b].Z - from)).forEach((i) => label(list[i], i, z))
    if (now - toldAt > 60) { toldAt = now; tell(list, places, s, step, over) }
    lens.set = true
    if (!started && step > 0) { started = true; if (step < 128) sounds.go() }
    const left = Math.ceil(-step / TPS)
    if (left < counted && left > 0 && left < 3) sounds.count()
    counted = left
  }

  // ── what happened since the last picture ──
  function hear(p, i, step) {
    const b = was[i], own = i === watching
    if (b && step > 0 && p.on) {
      const far = Math.abs(p.d - (was[watching]?.d ?? p.d)), near = own ? 1 : 0.55 / (1 + far * far * 0.05), seen = far < 40
      if (p.jumps !== b.jumps) { sounds.jump(near); if (seen) bits.burst(p.X, 0.06, p.Z, { n: 4, up: 0.9, speed: 0.9, size: 0.06, life: 0.4 }) }
      if (p.hits !== b.hits) {
        sounds.hit(p.by, near)
        if (own && !calmNow) { lens.shake = p.by === GAP ? 0.5 : 1; lens.wide = -0.7 }
        if (p.by === GAP) town.land(p.X, p.Z, own ? 0.5 : 0.35)
        else if (seen) bits.burst(p.X, p.by === WALL ? 1.1 : 0.6, p.Z + (p.by === WALL ? 0.35 : -0.2), { n: calmNow ? 8 : 26, colors: p.by === WALL ? DUST : p.by === 1 ? [...PETALS, '#b9603a'] : PAPER, up: 3.4, speed: 3.6, life: 0.95, size: 0.13, wide: 0.75, along: p.by === WALL ? 0 : 3 })
      } else if (b.y > 0.03 && p.y <= 0.03 && b.vy < -1) { sounds.land(near); if (seen) bits.burst(p.X, 0.05, p.Z, { n: 7, up: 1, speed: 1.5, size: 0.075, life: 0.45, wide: 0.25 }) }
      if (p.slide > b.slide + 10) sounds.slide(near)
      if (p.slide > 0 && p.y <= 0 && seen && Math.random() < 0.3) bits.burst(p.X, 0.04, p.Z + 0.35, { n: 1, up: 0.8, speed: 0.7, size: 0.07, life: 0.4 })
      if (p.lane !== b.lane && own) sounds.lane(1)
      if (p.gusts !== b.gusts) { if (own) { gusts.take(p.gust - 1); sounds.gust(); lens.wide = 1 } if (seen) bits.burst(p.X, 1, p.Z, { n: calmNow ? 8 : 20, colors: PETALS, up: 1.6, speed: 2.2, life: 1.1, size: 0.1, along: 5, fall: 3 }) }
      if (own && p.y <= 0 && !p.slide && !p.time) { steps += (p.d - b.d) / 1.9; if (steps > 1) { steps %= 1; sounds.step() } }
    }
    was[i] = { d: p.d, y: p.y, vy: p.vy, jumps: p.jumps, hits: p.hits, slide: p.slide, lane: p.lane, gusts: p.gusts }
  }
  function party(p) {
    for (const o of [-1, 0, 1]) bits.burst(o * 2.4, 3.6, -LENGTH, { n: calmNow ? 10 : 34, colors: [...PETALS, ...PAPER], up: 2.4, speed: 2.4, life: 2.4, size: 0.11, wide: 0.8, along: p.v * 0.5, fall: 2.6 })
  }
  function wind(p, dt) {
    const blown = clamp(p.blown / 30), spared = started && !p.time ? game.lee({ runners: was.map((w, i) => ({ on: 1, time: 0, lane: w.lane, d: w.d, ...(i === watching && { d: p.d }) })) }, watching) : 0
    streaks.update(time, p.X, p.Z, calmNow ? 0.4 * blown : Math.max(blown, 0.28 * (spared >= 1 ? 1 : 0)))
    sounds.wind(started && !p.time ? clamp(p.v / 14) * (0.5 + 0.5 * Math.max(blown, p.y > 0 ? 0.6 : 0)) : 0)
    if (p.blown > 0 && !calmNow) { petals += dt; if (petals > 0.045) { petals = 0; bits.burst(p.X, 0.3 + Math.random() * 1.2, p.Z + 0.3, { n: 1, colors: PETALS, up: 0.5, speed: 0.7, life: 0.9, size: 0.085, fall: 2 }) } }
    lens.wide = toward(lens.wide, p.blown > BLOWS * 0.12 ? 1 : 0, 4, dt)
  }

  // ── the camera: behind and above, a little to the side of the way ──
  function film(p, step, dt) {
    lens.zoom = toward(lens.zoom, lens.wide, 13, dt)
    const { w, h } = stage.size, shape = w / h, tall = clamp((1.25 - shape) / 0.7), X = p.X, Z = p.Z
    const back = mix(5.7, 6.5, tall) + (p.v - 9) * 0.07 + 0.35 * lens.zoom, high = mix(3.15, 4.0, tall)
    const to = spot.set(X * mix(0.62, 0.86, tall), high + p.y * 0.22, Z + back), aimX = X * mix(0.74, 0.92, tall), aimY = 0.95 + p.y * 0.2, aimZ = Z - 7
    const quick = lens.set && Math.abs(eye.z - to.z) < 25 ? 1 : 0
    if (!quick) { eye.copy(to); look.set(aimX, aimY, aimZ) }
    else { eye.x = toward(eye.x, to.x, 8, dt); eye.y = toward(eye.y, to.y, 7, dt); look.x = toward(look.x, aimX, 9, dt); look.y = toward(look.y, aimY, 7, dt) }
    eye.z = quick ? toward(eye.z - p.v * dt, to.z, 7, dt) : to.z
    look.z = eye.z - back - 7
    const c = camera.position
    c.copy(eye)
    let lx = look.x, ly = look.y, lz = look.z
    // First over the town, then down behind the runner while it counts.
    if (step < 0 && !calmNow) { const k = 1 - ease((step + COUNT) / (COUNT * 0.8)); c.x += 3.5 * k; c.y += 9 * k; c.z += 5 * k; ly -= 2.4 * k; lz -= 14 * k }
    // Home: around to the front, to see who else comes in.
    if (p.time && (me < 0 || watching === me)) {
      const k = calmNow ? (p.v < 2 ? 1 : 0) : ease((time - (homeAt || (homeAt = time)) - 0.75) / 1.5), a = k * Math.PI * 0.86, r = mix(back, mix(4.6, 6.4, tall), k)
      if (k > 0) { c.x = Math.max(-3.1, Math.min(3.1, mix(c.x, X, k) + Math.sin(a) * r)); c.z = Z + Math.cos(a) * r; c.y = mix(eye.y, 1.9, k); lx = mix(lx, X * 0.8, k); ly = mix(ly, 1.0, k); lz = mix(lz, Z + 1.2, k) }
    }
    if (lens.shake > 0.001) { const s = lens.shake * lens.shake * 0.12; c.x += Math.sin(time * 71) * s; c.y += Math.cos(time * 63) * s; lens.shake = Math.max(0, lens.shake - dt * 3) }
    const fov = mix(50, 67, tall) + (shape > 1.9 ? -3 : 0) + (calmNow ? 0 : 5 * lens.zoom)
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
    camera.lookAt(lx, ly, lz)
    lens.back = lz > c.z
    camera.updateMatrixWorld()
  }

  // The nearest one's name comes first; a name that would lie on another one waits.
  function label(p, i, z) {
    const el = labels[i]
    if (!el) return
    const far = z - p.Z
    let seen = i !== watching && p.clear > 0.6 && far > -3 && far < 60
    if (seen) {
      spot.set(p.X, p.y + people[i].height + 0.28, p.Z).project(camera)
      const half = (wides[i] ??= el.offsetWidth) / 2, x = Math.max(half + 6, Math.min(stage.size.w - half - 6, ((spot.x + 1) / 2) * stage.size.w)), y = ((1 - spot.y) / 2) * stage.size.h, room = named[i] ? 0 : 6
      const plate = homeAt && Math.abs(x - stage.size.w / 2) < half + 112 && y < stage.size.h * 0.17 + 150 // where the place is written
      seen = spot.z < 1 && !plate && Math.abs(spot.x) < 0.96 && y > 74 && y < stage.size.h * 0.86 && !tags.some((t) => Math.abs(t.x - x) < t.half + half + room && Math.abs(t.y - y) < 22 + room)
      if (seen) tags.push({ x, y, half })
      if (seen) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%) scale(${mix(1, 0.78, clamp(far / 45)).toFixed(2)})`
    }
    if (named[i] !== seen) el.style.opacity = seen ? 1 : 0
    named[i] = seen
  }

  // ── what the page writes over it ──
  function tell(list, places, s, step, over) {
    // Heads close together on the way make room for each other: the own one stays where it is.
    const order = list.map((_, i) => i).sort((a, b) => places[a] - places[b] || a - b), n = order.length, room = Math.min(20, way / (2 * n))
    const spots = list.map((p) => clamp(p.d / LENGTH) * way), mid = Math.max(0, order.indexOf(me)), own = order[mid]
    spots[own] = Math.min(way - mid * room, Math.max((n - 1 - mid) * room, spots[own]))
    for (let k = mid - 1; k >= 0; k--) spots[order[k]] = Math.min(way - k * room, Math.max(spots[order[k]], spots[order[k + 1]] + room))
    for (let k = mid + 1; k < n; k++) spots[order[k]] = Math.max((n - 1 - k) * room, Math.min(spots[order[k]], spots[order[k - 1]] - room))
    list.forEach((p, i) => { const el = marks[i]; if (el) { el.style.transform = `translateX(${spots[i].toFixed(1)}px)`; el.style.zIndex = i === me ? 20 : 10 - places[i]; el.style.opacity = p.on ? 1 : 0.3 } })
    const p = list[me], now = { begun: step > 0, place: p ? places[me] : 0, of: list.filter((o) => o.on).length, time: p?.time || 0, home: !!p?.time, left: p ? Math.max(0, Math.ceil((LENGTH - p.d) / 50) * 50) : 0, seconds: Math.max(0, Math.floor(step / TPS)), ends: s.end && !over ? Math.max(0, Math.ceil((s.end - s.n) / TPS)) : -1, over, watching: watching === me ? -1 : watching, leader: places.indexOf(1) }
    const text = JSON.stringify(now)
    if (text !== told) { told = text; onHud(now) }
  }

  // What stands beside the way to the end changes its width.
  let way = 400
  const wide = new ResizeObserver(([e]) => { way = e.contentRect.width || way; toldAt = 0 })
  if (marks[0]) wide.observe(marks[0].parentElement)
  stage.start()
  return {
    /** What the player wants is read right before every picture, so that a press is in it. */
    ask(read) { hand = read },
    watch() { for (let k = 1; k <= seats; k++) { const i = (watching + k) % seats; if (was[i] && live.newest?.runners[i]?.on) { watching = i; lens.set = false; return } } },
    dispose() { wide.disconnect(); sounds.stop(); people.forEach((p) => p.dispose()); town?.dispose(); stage.dispose() },
  }
}
