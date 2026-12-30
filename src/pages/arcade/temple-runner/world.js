// The city along the path. It grows ahead of the runner tile by tile and forgets
// what lies behind. Every leg between two corners is a place of its own: garden,
// colonnade, water wheels or high bridge.
//
//   const world = makeWorld(look)
//   scene.add(world.group)
//   world.reset(seed)
//   world.grow(s, sure)        s: where the runner is, sure: up to where no
//                              corner can come any more, both in metres
//   world.corner(s, dir)       the next corner is known now
//   world.put(name, x, y, z, turn) -> i     world.take(name, i)
//   world.place(name, i, { x, y, z, turn, tilt, roll, size })   moves one that is there
//   world.update(dt)
import { Color, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Object3D } from 'three'
import * as city from './city.js'
import * as green from './green.js'
import * as things from './things.js'
import { dice } from './forge.js'
import makeSpots from './glow.js'
import makeWay, { ARC, HALF, ROUND } from './way.js'

const { TILE } = city
export const HOLE = 0.92 // half as long as a gap looks
const AHEAD = 92            // metres of city in front of the runner
const BEHIND = 16           // so far behind them it is out of the picture for good
const SPOTS = 90
const PLACES = ['bridge', 'garden', 'wheels', 'columns']
const GREENS = ['#ffffff', '#e4f2c0', '#c7e6b8', '#f4f0b0', '#b9dcc4'].map((c) => new Color(c))
const none = new Matrix4().makeScale(0, 0, 0)

export default function makeWorld(look) {
  const group = new Group(), way = makeWay(), o = new Object3D(), pools = {}, p = {}
  const pool = (name, geometry, material, many, { casts = false, tinted = false, thing = false } = {}) => {
    const mesh = new InstancedMesh(geometry, material, many)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.castShadow = casts
    mesh.receiveShadow = material !== look.water
    if (tinted) mesh.setColorAt(0, GREENS[0])
    pools[name] = { mesh, many, thing, until: new Float32Array(many).fill(-1e9) }
    group.add(mesh)
  }
  for (let i = 0; i < 3; i++) pool(`tile${i}`, city.pathTile(11 + i), look.path, 11)
  pool('right', city.cornerTile(1), look.path, 3)
  pool('left', city.cornerTile(-1), look.path, 3)
  for (const name of ['tile0', 'tile1', 'tile2', 'right', 'left']) {
    const { mesh, many } = pools[name]
    pools[name].way = new InstancedBufferAttribute(new Float32Array(many * 3), 3)
    mesh.geometry.setAttribute('way', pools[name].way)
  }
  pool('sign', city.cornerSign(), look.stone, 3, { casts: true })
  pool('gate', city.ringGate(1, false), look.stone, 3, { casts: true })
  pool('broken', city.ringGate(2, true), look.stone, 3, { casts: true })
  pool('column', city.column(1, 6.2), look.stone, 46, { casts: true })
  pool('stump', city.column(2, 2.4), look.stone, 24, { casts: true })
  pool('arch', city.crossArch(), look.stone, 14, { casts: true })
  pool('lamp', city.lamp(), look.stone, 22, { casts: true })
  pool('wheel', city.waterWheel(), look.stone, 5, { casts: true })
  pool('pier', city.wheelPier(), look.stone, 5)
  pool('aqueduct', city.aqueduct(), look.stone, 14)
  pool('tower', city.tower(1), look.stone, 7)
  pool('fall', city.fall(), look.water, 14)
  pool('trunk', green.trunk(1), look.stone, 40)
  pool('crown', green.crown(1), look.leaf, 110, { tinted: true, casts: true })
  pool('far', green.crown(2, 14), look.leaf, 130, { tinted: true })
  pool('leaves', green.bigLeaves(1), look.leaf, 26, { tinted: true })
  pool('fern', green.fern(1), look.leaf, 34, { tinted: true })
  pool('flowers', green.flowers(1), look.leaf, 40)
  pool('vine', green.vine(1), look.leaf, 40, { tinted: true })
  // what the rules put on the path
  pool('gap', things.shaft(HOLE), look.plain, 10, { thing: true })
  pool('rock0', things.rock(0), look.slate, 6, { casts: true, thing: true })
  pool('rock1', things.rock(1), look.slate, 6, { casts: true, thing: true })
  pool('vineGate', things.frame(), look.leaf, 10, { casts: true, thing: true })
  pool('vines', things.curtain(), look.leaf, 10, { casts: true, thing: true })
  pool('coin', things.coin(), look.coin, 48, { casts: true, thing: true })
  pool('gem', things.gem(), look.coin, 5, { casts: true, thing: true })
  pool('magnet', things.lodestone(), look.charm, 3, { casts: true, thing: true })
  pool('shield', things.jade(), look.charm, 3, { casts: true, thing: true })
  pool('bridge', things.bridge(), look.coin, 2, { thing: true })
  pool('chip', things.chip(), look.slate, 20, { thing: true })
  pool('sprig', green.vine(4, 0.42), look.leaf, 30, { thing: true })
  pool('garland', things.garland(), look.leaf, 1, { casts: true, thing: true })

  const spots = makeSpots(look, SPOTS)
  let nextSpot = 0
  group.add(spots.mesh)
  const shines = new Float32Array(SPOTS).fill(-1e9)
  const glow = (spot) => { spots.set(nextSpot, spot); shines[nextSpot] = laying + BEHIND; nextSpot = (nextSpot + 1) % SPOTS }

  let built = 0, tiles = 0, seed = 1, turning = [], trees = [], here = 0, laying = 0

  const put = (name, x, y, z, turn = 0, size = 1, tint) => {
    // The first place whose piece is out of sight; only up to the last one in
    // use is drawn.
    const pl = pools[name], { until, many, mesh } = pl
    let i = 0
    for (let k = 1; k < many && until[i] >= here; k++) if (until[k] < until[i]) i = k
    until[i] = laying + BEHIND
    mesh.count = many
    while (mesh.count > 1 && until[mesh.count - 1] < here) mesh.count -= 1
    o.position.set(x, y, z)
    o.rotation.set(0, turn, 0)
    if (typeof size === 'number') o.scale.setScalar(size); else o.scale.set(...size)
    o.updateMatrix()
    pl.mesh.setMatrixAt(i, o.matrix)
    pl.mesh.instanceMatrix.needsUpdate = true
    if (tint) { pl.mesh.setColorAt(i, tint); pl.mesh.instanceColor.needsUpdate = true }
    return i
  }
  // The same, by the path: s along, x to the side. -1 if somebody runs there.
  const beside = (name, s, x, y, { turn = 0, size = 1, tint, room = 0 } = {}) => {
    way.at(s, x, p)
    if (room && !way.free(p.x, p.z, room)) return -1
    return put(name, p.x, y, p.z, p.turn + turn, size, tint)
  }

  function tree(rnd, s, x, size) {
    way.at(s, x, p)
    if (!way.free(p.x, p.z, 2.2 * size)) return
    if (Math.abs(x) < 11) trees.push({ s, x })
    const { x: tx, z: tz } = p, lift = rnd.in(-1.5, 1.5), kind = Math.abs(x) > 11 ? 'far' : 'crown'
    put('trunk', tx, lift, tz, rnd() * 6, size)
    const top = 8 * size + lift, many = 4
    for (let i = 0; i < many; i++) {
      const a = (i / many) * 6.28 + rnd(), out = i ? rnd.in(1.4, 2.5) * size : 0
      put(kind, tx + Math.cos(a) * out, top + (i ? rnd.in(-1.5, 0.4) : 1.1), tz + Math.sin(a) * out, rnd() * 6, rnd.in(1, 1.4) * size, rnd.of(GREENS))
    }
    if (rnd() < 0.5) put('vine', tx + rnd.in(-1.6, 1.6), top - 1, tz + rnd.in(-1.6, 1.6), rnd() * 6, [1, rnd.in(1, 1.6), 1], rnd.of(GREENS))
  }
  const lampAt = (s, x) => {
    beside('lamp', s, x, 0.32)
    glow({ x: p.x, y: 2.1, z: p.z, size: 2.6, color: '#ffa040', a: 0.5, add: 1 })
    way.at(s, x * 0.55, p)
    glow({ x: p.x, y: 0.03, z: p.z, size: 5.4, color: '#ff9238', a: 0.24, add: 1, flat: true })
  }

  const dress = {
    garden(rnd, s, k) {
      const side = k % 2 ? 1 : -1
      if (k % 3) tree(rnd, s + rnd() * 3, side * rnd.in(7.2, 9.5), rnd.in(0.95, 1.15))
      if (k % 2) tree(rnd, s + rnd() * 3, -side * rnd.in(13, 19), rnd.in(1.1, 1.35))
      beside('leaves', s + rnd() * 3, side * rnd.in(3.7, 4.4), -0.7, { turn: rnd() * 6, size: rnd.in(1, 1.35), tint: rnd.of(GREENS) })
      beside('crown', s + rnd() * 3, -side * rnd.in(5.4, 6.6), rnd.in(-2.4, -1.4), { turn: rnd() * 6, size: rnd.in(0.9, 1.2), tint: rnd.of(GREENS), room: 2 })
      beside('fern', s + 1 + rnd() * 2, -side * (HALF + 0.35), 0.06, { turn: rnd() * 6, size: rnd.in(0.8, 1.15), tint: rnd.of(GREENS) })
      if (k % 4 === 1) lampAt(s + 2, side * (HALF + 0.12))
      if (rnd() < 0.35) beside('stump', s + 3, side * (HALF + 0.9), -0.15, { turn: rnd() })
    },
    columns(rnd, s, k) {
      for (const side of [-1, 1]) {
        const whole = rnd() > 0.3 || k % 2 === 0
        beside(whole ? 'column' : 'stump', s + 2.2, side * (HALF + 0.75), -0.1, { turn: rnd() * 0.2 })
        if (rnd() < 0.5) beside('flowers', s + 1 + rnd() * 2, side * (HALF + 0.3), 0.1, { turn: rnd() * 6 })
      }
      if (k % 2 === 0) {
        beside('arch', s + 2.2, 0, 6.9)
        for (let i = 0; i < 2; i++) beside('vine', s + 2.2, rnd.in(-3, 3), 8.2, { size: [1, rnd.in(0.7, 1.2), 1], turn: rnd() * 6, tint: rnd.of(GREENS) })
      }
      if (k % 3 === 0) beside('crown', s + rnd() * 4, (rnd() < 0.5 ? -1 : 1) * rnd.in(7, 10), rnd.in(-2, 1), { turn: rnd() * 6, size: rnd.in(1.1, 1.6), tint: rnd.of(GREENS), room: 2.4 })
      if (k % 4 === 2) { const side = rnd() < 0.5 ? -1 : 1; lampAt(s, side * (HALF + 0.12)) }
      if (k % 5 === 3) tree(rnd, s, (rnd() < 0.5 ? -1 : 1) * rnd.in(12, 18), 1.2)
    },
    wheels(rnd, s, k, side) {
      if (k % 2 === 0) if (beside('aqueduct', s, side * 15.5, 0, { room: 2 }) >= 0 && k % 4 === 0) beside('fall', s + 4.4, side * 14.4, 6.3, { turn: side > 0 ? Math.PI / 2 : -Math.PI / 2 })
      if (k % 7 === 3) {
        const x = side * 8.4
        if (beside('pier', s, x, 0.9, { room: 3 }) >= 0) {
          const i = beside('wheel', s, x, 0.9)
          turning = turning.filter((w) => w.i !== i)
          turning.push({ i, x: p.x, z: p.z, turn: p.turn, a: rnd() })
          beside('fall', s - 3.4, x + side * 0.2, 6.6, { turn: side > 0 ? Math.PI / 2 : -Math.PI / 2 })
        }
      }
      if (k % 3 === 1) beside('leaves', s + rnd() * 3, -side * rnd.in(3.7, 4.3), -0.6, { turn: rnd() * 6, size: rnd.in(0.9, 1.2), tint: rnd.of(GREENS) })
      if (rnd() < 0.5) beside('fern', s + rnd() * 3, side * (HALF + 0.35), 0.05, { turn: rnd() * 6, size: rnd.in(0.8, 1.1), tint: rnd.of(GREENS) })
      if (k % 3 === 0) beside('crown', s + rnd() * 4, -side * rnd.in(6.4, 10), rnd.in(-4, -1.6), { turn: rnd() * 6, size: rnd.in(1.2, 1.7), tint: rnd.of(GREENS), room: 2.4 })
      if (k % 5 === 2) tree(rnd, s, -side * rnd.in(11, 17), rnd.in(1, 1.25))
      if (k % 4 === 2) lampAt(s, -side * (HALF + 0.12))
    },
    bridge(rnd, s, k) {
      if (k % 3 === 1) for (const side of [-1, 1]) lampAt(s, side * (HALF + 0.12))
      if (k % 4 === 2) beside('tower', s, (k % 8 === 2 ? -1 : 1) * rnd.in(13, 22), rnd.in(-3, 0.6), { turn: rnd() * 6, room: 4 })
      if (rnd() < 0.4) beside('flowers', s + rnd() * 4, (rnd() < 0.5 ? -1 : 1) * (HALF + 0.3), 0.08, { turn: rnd() * 6 })
      if (rnd() < 0.3) beside('fern', s + rnd() * 4, (rnd() < 0.5 ? -1 : 1) * (HALF + 0.35), 0.05, { turn: rnd() * 6, tint: rnd.of(GREENS) })
      if (k % 4 === 0) tree(rnd, s, (rnd() < 0.5 ? -1 : 1) * rnd.in(10, 17), rnd.in(0.8, 1.05))
      if (rnd() < 0.3) beside('stump', s + 2, (rnd() < 0.5 ? -1 : 1) * (HALF + 0.85), -0.15, { turn: rnd() })
    },
  }

  const setWay = (name, i, s, scale, kind) => { pools[name].way.setXYZ(i, s, scale, kind); pools[name].way.needsUpdate = true }

  function tile(leg, s, scale) {
    const k = Math.round((s - leg.from) / TILE), rnd = dice(seed + leg.i * 7919 + k * 131), name = `tile${tiles % 3}`
    way.at(s, 0, p)
    const i = put(name, p.x, 0, p.z, p.turn, [1, 1, scale])
    setWay(name, i, s, scale, 0)
    tiles += 1
    if (leg.i === 0 && s < 4) return // room for the one who is being chosen
    const place = PLACES[(leg.i + (seed % 4) * (leg.i > 0 ? 1 : 0)) % 4]
    dress[place](rnd, s, k, dice(seed + leg.i)() < 0.5 ? -1 : 1)
    // the wood below, up to its crowns in mist
    for (let n = 0; n < 3; n++) {
      const x = (n % 2 ? 1 : -1) * rnd.in(5.5, 34)
      beside('far', s + rnd() * TILE, x, rnd.in(-9.5, -5.5) + Math.abs(x) * 0.07, { turn: rnd() * 6, size: rnd.in(1.7, 2.9), tint: rnd.of(GREENS), room: 1 })
    }
  }

  // Which gate stands where a leg begins, and halfway along a long one.
  function gates(leg, from, to) {
    for (const at of leg.i === 0 ? [15, 62] : [leg.from + 11]) if (at >= from && at < to) {
      beside(leg.i % 3 === 1 ? 'broken' : 'gate', at, 0, 0)
      for (const x of [-2.6, 1.9, 3]) beside('vine', at, x, 6.1 - Math.abs(x) * 0.28, { size: [1, 0.45 + (x + 3) * 0.06, 1], tint: GREENS[1] })
    }
  }

  // The path winds: what is left standing would come into sight once more.
  const tidy = () => {
    for (const { mesh, many, until } of Object.values(pools)) for (let i = 0; i < many; i++) if (until[i] < here && until[i] > -1e8) { until[i] = -1e9; mesh.setMatrixAt(i, none); mesh.instanceMatrix.needsUpdate = true }
    for (let i = 0; i < SPOTS; i++) if (shines[i] < here && shines[i] > -1e8) { shines[i] = -1e9; spots.hide(i) }
    turning = turning.filter((w) => pools.wheel.until[w.i] > -1e8)
  }

  const wipe = (all) => {
    for (const { mesh, many, until, thing } of Object.values(pools)) {
      if (thing && !all) continue
      for (let i = 0; i < many; i++) mesh.setMatrixAt(i, none)
      mesh.instanceMatrix.needsUpdate = true
      mesh.count = 0
      until.fill(-1e9)
    }
    for (let i = 0; i < SPOTS; i++) spots.hide(i)
    shines.fill(-1e9)
    turning = []
  }

  const world = {
    group, way, spots, pools, put,
    place(name, i, { x, y, z, turn = 0, tilt = 0, roll = 0, size = 1 }) {
      const { mesh } = pools[name]
      o.position.set(x, y, z)
      o.rotation.set(tilt, turn, roll, 'YXZ')
      o.scale.setScalar(size)
      o.updateMatrix()
      o.rotation.order = 'XYZ'
      mesh.setMatrixAt(i, o.matrix)
      mesh.instanceMatrix.needsUpdate = true
    },
    take(name, i) { const { mesh, until } = pools[name]; until[i] = -1e9; mesh.setMatrixAt(i, none); mesh.instanceMatrix.needsUpdate = true },
    get built() { return built },
    // Trees in a row on this side, a little ahead on a straight past its gate: [from, to], or null.
    trees(s, side) {
      const leg = way.legAt(s)
      if (s < leg.from + 14 || s > leg.to - 20) return null
      const row = trees.filter((t) => t.x * side > 0 && t.s > s + 6 && t.s < Math.min(s + 36, leg.to)).sort((a, b) => a.s - b.s)
      if (!row.length || row[0].s > s + 13) return null
      let to = row[0].s
      for (const t of row) if (t.s < to + 13) to = t.s
      return to > row[0].s + 5 ? [row[0].s, to] : null
    },
    reset(n) {
      seed = n % 100000
      way.clear()
      built = laying = here = way.last.from
      wipe(true)
      trees = []
    },
    // `s` can lie nearer than the city reaches when somebody makes corners more
    // frequent in the middle of a run: then what is ahead is laid again.
    corner(s, dir, runner) {
      if (s < built) {
        const { from } = way.last
        wipe()
        built = Math.max(from, from + TILE * (Math.floor((runner - from) / TILE) - 3))
        trees = trees.filter((t) => t.s < built)
      }
      way.bend(s, dir)
    },
    grow(s, sure) {
      here = s
      const goal = Math.min(s + AHEAD, sure - 1)
      if (built < goal) { tidy(); trees = trees.filter((t) => t.s > s) }
      for (let guard = 0; built < goal && guard < 60; guard++) {
        const leg = way.legAt(built + 0.01)
        laying = built + TILE
        if (leg.to === Infinity) {
          if (built + TILE > goal) break
          tile(leg, built, 1)
          gates(leg, built, built + TILE)
          built += TILE
          continue
        }
        const left = leg.to - built
        if (left > 0.05) {
          const long = left / Math.max(1, Math.round(left / TILE))
          tile(leg, built, long / TILE)
          gates(leg, built, built + long)
          built += long
          continue
        }
        laying = leg.to + ARC
        // the corner itself, its sign on the outer edge, the next leg
        way.at(leg.to, 0, p)
        const name = leg.dir > 0 ? 'right' : 'left'
        setWay(name, put(name, p.x, 0, p.z, p.turn), leg.to, 1, leg.dir)
        const sin = Math.sin(p.turn), cos = Math.cos(p.turn), sx = -leg.dir * (HALF - 0.1), sz = -(ROUND + HALF - 0.2)
        const x = p.x + sx * cos + sz * sin, z = p.z - sx * sin + sz * cos
        put('sign', x, 0, z, p.turn - leg.dir * Math.PI / 4)
        glow({ x, y: 3.1, z, size: 3.6, color: '#ffb04a', a: 0.7, add: 1 })
        built = leg.to + ARC
      }
    },
    update(dt, still) {
      if (still || !turning.length) return
      const { mesh } = pools.wheel
      for (const w of turning) {
        w.a += dt * 0.45
        o.position.set(w.x, 0.9, w.z)
        o.rotation.set(w.a, w.turn, 0, 'YXZ')
        o.scale.setScalar(1)
        o.updateMatrix()
        mesh.setMatrixAt(w.i, o.matrix)
      }
      o.rotation.order = 'XYZ'
      mesh.instanceMatrix.needsUpdate = true
    },
  }
  return world
}
