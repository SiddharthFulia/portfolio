// A character in a three.js scene.
//
//   const a = makeAvatar(look, { cheap })
//   scene.add(a.root)                 stands on y = 0, looks towards -z, about 1.55 high
//   a.update(dt, pose)                every frame
//   a.react('wave')                   one of REACTIONS, over whatever it does
//   a.set(look)                       puts on something else, without a gap
//   a.ready, a.here                   the body is modelled beside the page: a promise, and whether it is there;
//                                     until then a simple figure in the same colours moves in its place
//   a.height, a.head                  how high it is, and the middle of its head
//   a.lamp = 0.8                      light on this figure alone, from the camera's side
//   a.dispose()
//
// pose = {
//   move     idle  stand (as idle, without the little scenes)  run jump land slide stumble
//            sit fall cheer proud sad  win (what the look says)
//   speed    of a run, metres a second
//   t        0..1, how far a jump or a slide is
//   lean     -1..1 into a curve
//   gaze     [to the right, up] in radians: where the head turns
//   hands    [left, right], each null or [x, y, z] in the figure's own space
//   seat, table   heights, for sit
// }
//
// cheap: about a third of the triangles and no shadow, for the many or the far away.
import { Bone, Group, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3 } from 'three'
import makeCloth from '../../arcade/runner/cloth'
import { FOLK } from '../../arcade/runner/folk'
import { BONES, joints } from '../../arcade/runner/joints'
import makeLook from '../../arcade/runner/look'
import * as moves from '../../arcade/runner/moves'
import { blend, clear, differ, makeRig, newPose } from '../../arcade/runner/rig'
import { cleanLook } from '../shared/look.js'
import * as own from './gestures'
import { wear } from './outfit'
import plain from './plain'

const SOFT = { idle: 0.4, stand: 0.4, run: 0.16, jump: 0.09, slide: 0.13, land: 0.06, stumble: 0.12, sit: 0.35, fall: 0.12, cheer: 0.25, proud: 0.4, sad: 0.5, win: 0.3 }
const REST = 0.9 // seconds of quiet between two little scenes of somebody who waits
const { min, max, sin, exp, PI } = Math
const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }
const NONE = {}
const X = new Vector3(1, 0, 0), turnX = new Quaternion(), pivot = new Vector3()

// A hand that holds nothing keeps the last spot, so letting go is no jump.
const keepHands = (p, from) => { for (let i = 0; i < 2; i++) if (!p.arm[i].hold) { const a = p.arm[i], b = from.arm[i]; a.hx = b.hx; a.hy = b.hy; a.hz = b.hz } }

export default function makeAvatar(given, { cheap = false, shadow = !cheap } = {}) {
  let look = cleanLook(given)
  const root = new Group(), rig = new Group(), skin = makeLook(), at = new Vector3()
  root.add(rig)

  let J, st, bones, solve, spots, scenes, total          // of the person
  let worn = null, simple = null, mesh = null, hang = null, loose = []  // of the clothes
  let gone = false, asked = 0
  const next = newPose(), shown = newPose(), off = newPose(), act = newPose(), diff = newPose(), extra = { flip: 0, up: 0 }
  const calls = { phase: 0, speed: 0, st: null, J: null, t: 0, age: 0, side: 1 }
  let move = null, age = 0, landed = 9, lean = 0, now = Math.random() * 20, blink = 2 + Math.random() * 3, gazeX = 0, gazeY = 0
  let does = null, doing = 0

  function person(who) {
    J = joints(FOLK[who].body)
    J.round = 0.15
    st = { ...moves.STYLE, ...FOLK[who].style }
    calls.st = st
    calls.J = J
    bones = []
    grow(BONES.length)
    ;({ solve, spots } = makeRig(J, bones))
    scenes = moves.OWN[who]
    total = scenes.reduce((a, d) => (typeof d === 'number' ? a + d + REST : a), 1.4)
  }
  function grow(n) { while (bones.length < n) { const b = new Bone(); b.matrixAutoUpdate = false; bones.push(b) } }

  function show(geometry, bind) {
    mesh?.skeleton.dispose()
    rig.clear()
    grow(bind.length)
    bones.length = bind.length
    mesh = new SkinnedMesh(geometry, skin.material)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    mesh.frustumCulled = false // its bounds would have to follow every pose
    mesh.bind(new Skeleton(bones, bind.map((m) => m.clone().invert())), new Matrix4())
    rig.add(...bones, mesh)
  }
  function standIn() {
    person(look.who)
    simple = plain(look, J)
    show(simple.geometry, simple.bind)
  }

  // The old clothes stay on until the new ones are sewn.
  async function dress(to) {
    const mine = ++asked, fresh = wear(to, cheap)
    const { geometry, bind, strings, loose: flying, round } = await fresh.ready
    if (gone || mine !== asked) { fresh.release(); return }
    if (!bones || look.who !== to.who || !mesh) { person(to.who); move = null }
    look = to
    J.round = round
    show(geometry, bind)
    simple?.geometry.dispose()
    simple = null
    // What the runners can lose in a crash stays on here.
    loose = flying.map(({ bone, anchor }) => ({ bone: bones[bone], anchor: bones[anchor], from: bind[anchor].clone().invert().multiply(bind[bone]) }))
    hang = strings.length ? makeCloth(strings, bind, bones, J) : null
    worn?.release()
    worn = fresh
    avatar.update(0, last)
  }

  function scene() {
    let t = (age - 0.55) % total
    if (t < 0) return
    for (let i = 0; i < scenes.length; i += 2) {
      const long = scenes[i]
      if (t < long) {
        clear(act)
        moves.idle(act, calls)
        scenes[i + 1](act, t, J)
        over(ease(t / 0.38) * (1 - ease((t - long + 0.36) / 0.36)))
        return
      }
      t -= long + REST
    }
  }
  // Lays `act` over `next`, by k.
  function over(k) {
    for (let n = 0; n < 2; n++) {
      const a = act.arm[n], b = next.arm[n]
      if (a.hold && !b.hold) { b.hx = a.hx; b.hy = a.hy; b.hz = a.hz } else if (b.hold && !a.hold) { a.hx = b.hx; a.hy = b.hy; a.hz = b.hz }
    }
    differ(diff, act, next)
    blend(next, next, diff, k)
  }

  function pose(kind, t, want) {
    clear(next)
    extra.flip = extra.up = 0
    calls.age = age
    calls.t = t
    if (kind === 'idle') { moves.idle(next, calls); if (!does) scene(); moves.land(next, landed) }
    else if (kind === 'stand') { moves.idle(next, calls); moves.land(next, landed) }
    else if (kind === 'jump') moves.jump(next, calls)
    else if (kind === 'slide') moves.slide(next, calls)
    else if (kind === 'stumble') moves.stumble(next, calls)
    else if (kind === 'cheer') own.cheer(next, calls)
    else if (kind === 'win') { if (look.win !== 'hop' && look.win !== 'dance') moves.idle(next, calls); own.WIN[look.win](next, calls, extra) }
    else if (kind === 'sit' || kind === 'fall' || kind === 'proud' || kind === 'sad') own[kind](next, calls, want)
    else { moves.run(next, calls); moves.land(next, landed) }

    if (does) {
      const [long, does_] = own.REACTS[does]
      if (doing >= long) does = null
      else {
        differ(act, next, next)
        blend(act, next, act, 0)
        does_(act, doing, J)
        // Spots for the hands are told for somebody who stands: they go down with the body.
        for (const r of act.arm) if (r.hold && kind === 'sit') { r.hy += next.body.hy; }
        over(ease(doing / 0.22) * (1 - ease((doing - long + 0.3) / 0.3)))
      }
    }
    if (want.hands) for (let i = 0; i < 2; i++) if (want.hands[i]) { const [hx, hy, hz] = want.hands[i]; Object.assign(next.arm[i], { hold: 1, hx, hy, hz, out: 0.6, curl: 0.7 }) }
    keepHands(next, shown)
  }

  let last = NONE
  const avatar = {
    root,
    get look() { return look },
    get here() { return !!worn },
    get height() { return J ? J.high : 1.55 },
    get head() { return J ? J.skull[1] : 1.25 }, // the middle of it, when standing
    get spots() { return spots },
    ready: null,
    set lamp(v) { skin.key = v },
    set rim(v) { skin.edge.set(v) },
    set(to) {
      to = cleanLook(to)
      const { win } = to
      if (JSON.stringify({ ...to, win: 0 }) === JSON.stringify({ ...look, win: 0 }) && mesh && asked === done) { look = to; if (move === 'win') age = 0; return avatar.ready }
      const mine = asked + 1
      return (avatar.ready = dress(to).then(() => { done = Math.max(done, mine); look.win = win }))
    },
    react(name) { if (name in own.REACTS) { does = name; doing = 0 } },

    update(dt, want = NONE) {
      last = want
      now += dt
      doing += dt
      if (!mesh) standIn()
      const { move: asks = 'idle', speed = 0, t = 0, lean: toLean = 0, gaze } = want
      const kind = asks === 'land' ? 'run' : asks
      age += dt
      landed += dt
      calls.speed = speed
      if (kind === 'run' || kind === 'stumble') calls.phase = (calls.phase + dt / moves.stride(max(speed, 0.5), st)) % 1
      if (asks !== move) {
        const before = move
        if (asks === 'land' || ((kind === 'run' || kind === 'idle' || kind === 'stand') && before === 'jump')) landed = 0
        if (kind === 'jump') calls.side = calls.phase % 1 < 0.5 ? 1 : 0
        if (kind === 'run' && before === 'jump') calls.phase = calls.side ? 0.5 : 0
        move = asks
        if (!(asks === 'run' && before === 'land')) {
          age = 0
          pose(kind, t, want)
          if (before === null) clear(off)
          else {
            differ(off, shown, next)
            for (let i = 0; i < 2; i++) if (shown.arm[i].hold < 0.001) off.arm[i].hx = off.arm[i].hy = off.arm[i].hz = 0
          }
        }
      }
      pose(kind, t, want)
      blend(shown, next, off, 1 - ease(age / (SOFT[asks] ?? 0.2)))

      const k = 1 - exp(-dt * 11), slow = 1 - exp(-dt * 6)
      lean += (toLean - lean) * k
      gazeX += ((gaze?.[0] ?? 0) - gazeX) * slow
      gazeY += ((gaze?.[1] ?? 0) - gazeY) * slow
      const b = shown.body
      b.hipYaw -= lean * 0.3
      b.yaw -= lean * 0.32 + gazeX * 0.25
      b.headYaw -= lean * 0.42 + gazeX
      b.headPitch -= gazeY
      b.headRoll += lean * 0.1
      rig.rotation.set(extra.flip, b.spin, -lean * 0.17)
      pivot.set(0, J.hips[1], 0).applyQuaternion(turnX.setFromAxisAngle(X, extra.flip))
      rig.position.set(b.x, (b.y ?? 0) + extra.up + J.hips[1] - pivot.y, b.z - pivot.z)

      blink -= dt
      if (blink < 0) blink = 1.8 + ((now * 7.31) % 1) * 3.4
      if (blink < 0.15) shown.face.lid *= 1 - 0.96 * sin((blink / 0.15) * PI)

      solve(shown)
      for (const l of loose) l.bone.matrix.multiplyMatrices(l.anchor.matrix, l.from)
      if (hang) {
        root.getWorldPosition(at)
        // The cloth thinks the ground is at the world's 0; a seat or a podium is higher.
        hang(dt, spots, at, root.rotation.y, kind === 'run' || kind === 'jump' || kind === 'slide' || kind === 'stumble' ? speed : 0)
      }
    },
    dispose() {
      gone = true
      worn?.release()
      simple?.geometry.dispose()
      mesh?.skeleton.dispose()
      skin.material.dispose()
      root.removeFromParent()
    },
  }
  let done = 0
  avatar.ready = dress(look).then(() => { done = 1 })
  return avatar
}
