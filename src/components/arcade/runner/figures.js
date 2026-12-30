// The people who run.
//
//   const figure = makeFigure('ines')
//   scene.add(figure.root)            stands on y = 0 and runs towards -z
//   figure.update(dt, { move, speed, t, lean, turn, power })     every frame
//   figure.saved()                    the shield has held: it bursts
//   figure.dispose()
//
// The game moves figure.root (x for the lane, y for the height of a jump); the
// ground is at y = 0. Every change of move is blended.
//   move   idle run jump slide land stumble fall caught cheer
//   t      0..1, how far a jump or a slide is. The others know their own time.
//
// solid.js makes surfaces from soft shapes, build.js the parts of a person,
// people.js the ten persons, rig.js the joints, moves.js the movement,
// cloth.js what flies behind them.
import { Bone, Group, Skeleton, SkinnedMesh } from 'three'
import makeBuilder from './build'
import makeCloth from './cloth'
import makeLook from './look'
import * as moves from './moves'
import { PEOPLE } from './people'
import { blend, differ, makeRig, newPose } from './rig'

export { CASTS } from './casts'

const SOFT = { idle: 0.4, run: 0.16, jump: 0.09, slide: 0.13, land: 0.06, stumble: 0.12, fall: 0.09, caught: 0.16, cheer: 0.25 }
const REST = 0.9 // seconds of quiet between two things a waiting figure does
const { min, max, sin, PI } = Math
const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }

const bodies = new Map()
/** Models a person, once. Takes a moment: call it ahead, while nothing moves. */
export function bodyOf(id) {
  if (!bodies.has(id)) {
    const h = makeBuilder(PEOPLE[id].body)
    PEOPLE[id].dress(h)
    bodies.set(id, h.finish())
  }
  return bodies.get(id)
}

const clear = (p) => {
  for (const part of [p.body, p.face, ...p.arm, ...p.leg]) for (const k in part) part[k] = 0
}

export function makeFigure(id) {
  const { geometry, bind, strings, J, count } = bodyOf(id)
  const st = { ...moves.STYLE, ...PEOPLE[id].style }
  const root = new Group(), rig = new Group()
  root.add(rig)
  const bones = Array.from({ length: count }, () => { const b = new Bone(); b.matrixAutoUpdate = false; rig.add(b); return b })
  const look = makeLook()
  const mesh = new SkinnedMesh(geometry, look.material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false // its bounds would have to follow every pose
  rig.add(mesh)
  const skeleton = new Skeleton(bones, bind.map((m) => m.clone().invert()))
  mesh.bind(skeleton, mesh.matrixWorld.clone().identity())
  const { solve, spots } = makeRig(J, bones)
  const hang = makeCloth(strings, bind, bones, J)

  const next = newPose(), shown = newPose(), off = newPose(), act = newPose(), off2 = newPose()
  const calls = { phase: 0, speed: 0, st, J, t: 0, age: 0, side: 1 }
  let move = null, age = 0, landed = 9, side = 1, lean = 0, turn = 0, now = 0, blink = 1.5, wait = 0

  const own = moves.OWN[id], rounds = own.filter((x) => typeof x === 'number')
  const total = rounds.reduce((a, d) => a + d + REST, 0) + 1.4

  function waiting() {
    moves.idle(next, calls)
    let t = (age - 0.55) % total
    if (t < 0) return
    for (let i = 0; i < own.length; i += 2) {
      const long = own[i]
      if (t < long) {
        clear(act)
        moves.idle(act, calls)
        own[i + 1](act, t, J)
        const k = ease(t / 0.38) * (1 - ease((t - long + 0.36) / 0.36))
        for (let n = 0; n < 2; n++) if (act.arm[n].hold) for (const h of ['hx', 'hy', 'hz']) next.arm[n][h] = act.arm[n][h]
        differ(off2, act, next)
        blend(next, next, off2, k)
        return
      }
      t -= long + REST
    }
  }

  function pose(kind, t) {
    clear(next)
    calls.age = age; calls.t = t; calls.side = side
    if (kind === 'idle') waiting()
    else if (kind === 'jump') moves.jump(next, calls)
    else if (kind === 'slide') moves.slide(next, calls)
    else if (kind === 'stumble') moves.stumble(next, calls)
    else if (kind === 'fall') moves.fall(next, calls)
    else if (kind === 'caught') moves.caught(next, calls)
    else if (kind === 'cheer') moves.cheer(next, calls)
    else { moves.run(next, calls); moves.land(next, landed) }
    // a hand that holds nothing keeps the last spot, so letting go is no jump
    for (let i = 0; i < 2; i++) if (!next.arm[i].hold) { const a = next.arm[i], b = shown.arm[i]; a.hx = b.hx; a.hy = b.hy; a.hz = b.hz }
  }

  const figure = {
    root, mesh, height: J.high, rim: look.edge, spots,
    update(dt, { move: want = 'idle', speed = 0, t = 0, lean: toLean = 0, turn: toTurn = 0 } = {}) {
      now += dt
      age += dt
      landed += dt
      const kind = want === 'land' ? 'run' : want
      calls.speed = speed
      if (kind === 'run' || kind === 'stumble') calls.phase = (calls.phase + dt / moves.stride(max(speed, 0.5), st)) % 1
      if (want !== move) {
        const before = move
        if (want === 'land' || (kind === 'run' && before === 'jump')) landed = 0
        if (kind === 'jump') side = calls.phase % 1 < 0.5 ? 1 : 0
        if (kind === 'run' && before === 'jump') calls.phase = side ? 0.5 : 0
        move = want
        if (!(want === 'run' && before === 'land')) {
          age = 0
          pose(kind, t)
          if (before === null) { clear(off) } else {
            differ(off, shown, next)
            for (let i = 0; i < 2; i++) if (shown.arm[i].hold < 0.001) off.arm[i].hx = off.arm[i].hy = off.arm[i].hz = 0
          }
        }
      }
      pose(kind, t)
      blend(shown, next, off, 1 - ease(age / SOFT[want]))

      // Changing lanes and turning corners: the whole body goes along, the eyes first.
      const k = 1 - Math.exp(-dt * 11)
      lean += (toLean - lean) * k
      turn += (toTurn - turn) * k
      const b = shown.body
      b.hipYaw -= lean * 0.3 + turn * 0.35
      b.yaw -= lean * 0.32 + turn * 0.5
      b.headYaw -= lean * 0.42 + turn * 0.75
      b.headRoll += lean * 0.1
      rig.rotation.z = -lean * 0.17 - turn * 0.16
      rig.rotation.y = b.spin
      rig.position.set(b.x, 0, b.z)

      blink -= dt
      if (blink < 0) blink = 1.8 + ((now * 7.31) % 1) * 3.4
      if (blink < 0.15) shown.face.lid *= 1 - 0.96 * sin((blink / 0.15) * PI)

      solve(shown)
      hang(dt, spots, root, kind === 'run' || kind === 'jump' || kind === 'slide' || kind === 'stumble' ? speed : 0)
    },
    saved() {},
    dispose() {
      geometry.dispose()
      skeleton.dispose()
      look.material.dispose()
    },
  }
  figure.update(0, {})
  return figure
}
