// The people who run.
//
//   const figure = makeFigure('ines')
//   scene.add(figure.root)            stands on y = 0 and runs towards -z
//   figure.update(dt, { move, speed, t, lean, turn, powers, hit, scare, sore })   every frame
//   figure.warm()                     shows everything it can ever show once, for the shaders
//   figure.saved()                    the shield has held: it bursts
//   figure.ready                      a promise: the body is modelled beside the page
//   figure.dust.set('#c9b79a')        the colour of the ground its shoes kick up
//   figure.lamp = 0.8                 light on the figure alone, from the camera's side
//   figure.dispose()
//
// The game moves figure.root or what it hangs on (x for the lane, y for the
// height of a jump); the ground is at y = 0. Every change of move is blended.
//   move   idle run jump slide land stumble fall caught cheer
//   t      0..1, how far a jump or a slide is. The others know their own time.
//          … and what can happen to them: hits.js, with `hit`
//   powers { magnet, shield, boost, sprint }: the seconds each still has, 0 or
//          nothing is off; they go together. `layers`: of the shield, 1 or 2
//   scare  0..1, sees it coming: eyes wide, mouth open, over whatever it does
//   sore   while waiting: it has just been hit, a hand on the head and no smile
//
// solid.js makes surfaces from soft shapes, build.js the parts of a person,
// people.js the ten persons, joints.js and rig.js their skeleton, moves.js the
// movement, cloth.js what flies behind them, auras.js power-ups and dust.
import { Bone, Group, Matrix4, Skeleton, SkinnedMesh, Vector3 } from 'three'
import makeAura from './auras'
import body from './bodies'
import makeCloth from './cloth'
import { FOLK } from './folk'
import { HITS } from './hits'
import { BONES, joints } from './joints'
import makeLook from './look'
import * as moves from './moves'
import { blend, differ, makeRig, newPose } from './rig'

export { CASTS } from './casts'

const SOFT = { idle: 0.4, run: 0.16, jump: 0.09, slide: 0.13, land: 0.06, stumble: 0.12, caught: 0.16, cheer: 0.25 }
const SOFT_HIT = 0.07
const NONE = {}
const REST = 0.9 // seconds of quiet between two things a waiting figure does
const { min, max, sin, PI } = Math
const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }

const clear = (p) => {
  for (const part of [p.body, p.face, ...p.arm, ...p.leg]) for (const k in part) part[k] = 0
}

export function makeFigure(id) {
  const J = joints(FOLK[id].body), st = { ...moves.STYLE, ...FOLK[id].style }
  J.round = 0.15
  const root = new Group(), rig = new Group(), aura = makeAura()
  root.add(rig, aura.group)
  aura.group.visible = false // no shadow before there is a body
  const bones = [], more = (n) => { while (bones.length < n) { const b = new Bone(); b.matrixAutoUpdate = false; rig.add(b); bones.push(b) } }
  more(BONES.length)
  const look = makeLook()
  const { solve, spots } = makeRig(J, bones)
  let hang = null, mesh = null, gone = false

  const ready = body(id).then(({ geometry, bind, strings, round }) => {
    if (gone) return
    J.round = round
    more(bind.length)
    mesh = new SkinnedMesh(geometry, look.material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false // its bounds would have to follow every pose
    mesh.bind(new Skeleton(bones, bind.map((m) => m.clone().invert())), new Matrix4())
    hang = makeCloth(strings, bind, bones, J)
    solve(shown)
    hang(0, spots, at, 0, 0)
    rig.add(mesh)
    aura.group.visible = true
  })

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
    if (kind === 'idle') { waiting(); moves.land(next, landed) }
    else if (kind === 'jump') moves.jump(next, calls)
    else if (kind === 'slide') moves.slide(next, calls)
    else if (kind === 'stumble') moves.stumble(next, calls)
    else if (kind === 'caught') moves.caught(next, calls)
    else if (kind === 'cheer') moves.cheer(next, calls)
    else if (HITS[kind]) { const f = moves[kind] ?? ('lasts' in HITS[kind] || kind === 'plunge' || kind === 'brink' ? moves.stumble : moves.fall); f(next, calls) } else { moves.run(next, calls); moves.land(next, landed) }
    // a hand that holds nothing keeps the last spot, so letting go is no jump
    for (let i = 0; i < 2; i++) if (!next.arm[i].hold) { const a = next.arm[i], b = shown.arm[i]; a.hx = b.hx; a.hy = b.hy; a.hz = b.hz }
  }

  const at = new Vector3(), seen = { spots, at, scale: J.high / 1.55 }
  const figure = {
    root, ready, get here() { return !!mesh }, height: J.high, wide: FOLK[id].wide ?? 0.86, rim: look.edge, dust: aura.dust, spots,
    update(dt, { move: want = 'idle', speed = 0, t = 0, lean: toLean = 0, turn: toTurn = 0, powers = NONE, hit = NONE, scare = 0, sore = false } = {}) {
      now += dt
      age += dt
      landed += dt
      const kind = want === 'land' ? 'run' : want
      calls.speed = speed; calls.hit = hit; calls.scare = scare; calls.sore = sore
      if (kind === 'run' || kind === 'stumble' || kind === 'stub' || kind === 'smack') calls.phase = (calls.phase + dt / moves.stride(max(speed, 0.5), st)) % 1
      if (want !== move) {
        const before = move
        if (want === 'land' || ((kind === 'run' || kind === 'idle') && before === 'jump')) landed = 0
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
      blend(shown, next, off, 1 - ease(age / (SOFT[want] ?? SOFT_HIT)))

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
      const going = kind === 'run' || kind === 'jump' || kind === 'slide' || kind === 'stumble' || kind === 'stub' || kind === 'smack' ? speed : 0
      root.getWorldPosition(at)
      hang?.(dt, spots, at, root.rotation.y, going)
      seen.powers = powers; seen.move = kind; seen.speed = going; seen.landed = landed; seen.high = max(0, at.y)
      aura.update(dt, seen)
    },
    saved() { aura.saved() },
    warm() { aura.warm() },
    set lamp(v) { look.key = v },
    dispose() {
      gone = true
      mesh?.skeleton.dispose()
      mesh?.geometry.dispose()
      look.material.dispose()
      aura.dispose()
    },
  }
  figure.update(0, {})
  return figure
}
