// The people who run.
//
//   const figure = makeFigure('ines')
//   scene.add(figure.root)            stands on y = 0 and runs towards -z
//   figure.update(dt, { move, speed, t, lean, turn, powers, hit, scare, sore })   every frame
//   figure.warm()                     shows everything it can ever show once, for the shaders
//   figure.saved()                    the shield has held: its outer layer bursts
//   figure.aura.tint({ shield: '#4fd6a0' })   other colours for magnet, shield, boost, sprint
//   figure.ready                      a promise: the body is modelled beside the page
//   figure.dust.set('#c9b79a')        the colour of the ground its shoes kick up
//   figure.lamp = 0.8                 light on the figure alone, from the camera's side
//   figure.dispose()
//
// The game moves figure.root or what it hangs on (x for the lane, y for the
// height of a jump); the ground is at y = 0. Every change of move is blended.
//   move   idle run jump slide land stumble
//   t      0..1, how far a jump or a slide is. The others know their own time.
//          … and what can happen to them: hits.js, with `hit`
//   powers { magnet, shield, boost, sprint }: the seconds each still has, 0 or
//          nothing is off; they go together. `layers`: of the shield, 1 or 2
//   scare  0..1, sees it coming: eyes wide, mouth open, over whatever it does
//   sore   while waiting: it has just been hit, a hand on the head and no smile
//
// solid.js makes surfaces from soft shapes, build.js the parts of a person,
// people.js the ten persons, joints.js and rig.js their skeleton, moves.js the
// movement, falls.js what a crash does, contact.js keeps them out of the ground
// and the wall, cloth.js what flies behind them, loose.js what comes off,
// auras.js power-ups, dust and stars.
import { Bone, Group, Matrix4, Skeleton, SkinnedMesh, Vector3 } from 'three'
import makeAura from './auras'
import body from './bodies'
import makeCloth from './cloth'
import makeContact from './contact'
import * as falls from './falls'
import { FOLK } from './folk'
import { HITS, lands, USUAL } from './hits'
import { BONES, joints } from './joints'
import makeLook from './look'
import makeLoose from './loose'
import * as moves from './moves'
import { blend, clear, differ, makeRig, newPose } from './rig'

export { CASTS } from './casts'

const SOFT = { idle: 0.4, run: 0.16, jump: 0.09, slide: 0.13, land: 0.06, stumble: 0.12, caught: 0.12, brink: 0.1, plunge: 0.1 }
const CHALK = { ayla: true } // the bag on her back
const NO_FLOOR = { plunge: 1, brink: 1 }
const SOFT_HIT = 0.032, SOFT_CALM = 0.24
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const NONE = {}, HOME = { age: -1 }
const REST = 0.9 // seconds of quiet between two things a waiting figure does
const { min, max, sin, PI } = Math
const ease = (x) => { x = min(1, max(0, x)); return x * x * (3 - 2 * x) }

// Code that has never run is slow, and a crash is a lot of it in one picture. A
// double goes through every hit once, before the first figure is shown.
let practised = false
async function practise(id) {
  practised = true
  const double = makeFigure(id)
  await double.ready
  for (const kind in HITS) {
    await new Promise((done) => { setTimeout(done) })
    double.update(0.1, { move: 'run', speed: 9 })
    for (let i = 0; i < 9; i++) double.update(i < 3 ? 0.03 : 0.15, { move: kind, scare: 1 })
  }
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
  let hang = null, mesh = null, contact = null, loose = null, gone = false

  const ready = body(id).then(async ({ geometry, bind, strings, loose: list, tips, round }) => {
    if (!practised) await practise(id)
    if (gone) return
    J.round = round
    more(bind.length)
    mesh = new SkinnedMesh(geometry, look.material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false // its bounds would have to follow every pose
    mesh.bind(new Skeleton(bones, bind.map((m) => m.clone().invert())), new Matrix4())
    hang = makeCloth(strings, bind, bones, J)
    contact = makeContact({ geometry, tips, bind, bones, spots, solve, rig })
    loose = makeLoose(list, bind, bones, rig, contact)
    solve(shown)
    loose.update(0, HOME)
    hang(0, spots, at, 0, 0)
    rig.add(mesh)
    aura.group.visible = true
  })

  const at = new Vector3(), next = newPose(), shown = newPose(), off = newPose(), act = newPose(), off2 = newPose()
  const calls = { phase: 0, speed: 0, st, J, t: 0, age: 0, side: 1, hit: NONE, calm: false }
  const struck = {}, flown = { kind: '', age: -1, floor: 0, sunk: 0, side: 1, calm: false, hit: struck }
  let move = null, age = 0, landed = 9, side = 1, lean = 0, turn = 0, now = 0, blink = 1.5, glum = 9, jolted = 9

  const own = moves.OWN[id], rounds = own.filter((x) => typeof x === 'number')
  const total = rounds.reduce((a, d) => a + d + REST, 0) + 1.4

  function waiting() {
    if (calls.sore) { moves.sore(next, calls); return }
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
    else if (HITS[kind]) {
      (calls.calm && HITS[kind].card && !NO_FLOOR[kind] && kind !== 'caught' ? falls.calmly : falls[kind])(next, calls)
      if (!NO_FLOOR[kind]) next.body.y -= at.y // wherever the game has the root
    } else { moves.run(next, calls); moves.land(next, landed) }
    // a hand that holds nothing keeps the last spot, so letting go is no jump
    for (let i = 0; i < 2; i++) if (!next.arm[i].hold) { const a = next.arm[i], b = shown.arm[i]; a.hx = b.hx; a.hy = b.hy; a.hz = b.hz }
  }

  const v = new Vector3(), chalkFrom = new Vector3(...J.hips), crown = new Vector3(), lies = new Vector3(), seen = { spots, at, crown, lies, scale: J.high / 1.55 }
  const figure = {
    root, ready, get here() { return !!mesh }, height: J.high, wide: FOLK[id].wide ?? 0.86, rim: look.edge, dust: aura.dust, spots,
    aura: { tint: aura.tint },
    update(dt, { move: want = 'idle', speed = 0, t = 0, lean: toLean = 0, turn: toTurn = 0, powers = NONE, hit = NONE, scare = 0, sore = false } = {}) {
      now += dt
      age += dt
      landed += dt
      glum += dt
      const kind = want === 'land' ? 'run' : want
      root.getWorldPosition(at)
      calls.speed = speed; calls.scare = scare; calls.sore = sore; calls.calm = calm.matches; calls.kind = kind
      const crash = kind in HITS
      if (kind === 'run' || kind === 'stumble' || kind === 'stub' || kind === 'smack') calls.phase = (calls.phase + dt / moves.stride(max(speed, 0.5), st)) % 1
      if (want !== move) {
        const before = move
        if (crash) {
          Object.assign(struck, { side: 1, top: undefined, under: undefined, wall: 0, deep: 0, high: max(0, at.y), blocks: '' }, USUAL[kind], hit)
          if (kind === 'splat' || kind === 'drop') struck.high = hit.high ?? max(0, at.y)
          struck.side = struck.side < 0 ? -1 : 1
          if (calm.matches && struck.blocks === 'over') struck.blocks = 'ahead' // they sit down in front of it
          calls.hit = struck
          jolted = 0
        }
        if (want === 'land' || ((kind === 'run' || kind === 'idle') && before === 'jump')) landed = 0
        if (kind === 'jump') side = calls.phase % 1 < 0.5 ? 1 : 0
        if (kind === 'run' && before === 'jump') calls.phase = side ? 0.5 : 0
        move = want
        if (!(want === 'run' && before === 'land')) {
          age = 0
          pose(kind, t)
          if (before === null || (HITS[before]?.card && !crash)) { clear(off); lean = turn = 0 } else {
            differ(off, shown, next)
            for (let i = 0; i < 2; i++) if (shown.arm[i].hold < 0.001) off.arm[i].hx = off.arm[i].hy = off.arm[i].hz = 0
          }
        }
      }
      pose(kind, t)
      blend(shown, next, off, 1 - ease(age / (SOFT[want] ?? (calls.calm ? SOFT_CALM : SOFT_HIT))))
      const over = crash && !!HITS[kind].card
      if (crash) { const k = 1 - ease(age / 0.014); for (const f in shown.face) shown.face[f] = next.face[f] + off.face[f] * k } // pain is quick
      if (crash) glum = 0
      else if (kind !== 'idle' && glum < 2) shown.face.smile = min(shown.face.smile, -0.25 + (shown.face.smile + 0.25) * ease(glum - 1)) // that was no fun
      if (scare > 0 && !crash) falls.scared(shown, scare)

      // Changing lanes and turning corners: the whole body goes along, the eyes first.
      const k = 1 - Math.exp(-dt * 11)
      lean += ((over ? 0 : toLean) - lean) * k
      turn += ((over ? 0 : toTurn) - turn) * k
      const b = shown.body
      b.hipYaw -= lean * 0.3 + turn * 0.35
      b.yaw -= lean * 0.32 + turn * 0.5
      b.headYaw -= lean * 0.42 + turn * 0.75
      b.headRoll += lean * 0.1
      rig.rotation.z = -lean * 0.17 - turn * 0.16
      rig.rotation.y = b.spin
      rig.position.set(b.x, b.y, b.z)
      rig.scale.z = 1 - b.press

      blink -= dt
      if (blink < 0) blink = 1.8 + ((now * 7.31) % 1) * 3.4
      if (blink < 0.15) shown.face.lid *= 1 - 0.96 * sin((blink / 0.15) * PI)

      solve(shown)
      if (crash && contact) {
        rig.updateMatrix()
        if (!NO_FLOOR[kind]) contact.settle(shown, -at.y, struck)
      }
      if (loose?.many) {
        flown.kind = kind; flown.age = over ? age : -1; flown.floor = NO_FLOOR[kind] ? null : -at.y; flown.sunk = at.y; flown.side = struck.side; flown.calm = calls.calm
        loose.update(dt, flown)
      }
      const going = kind === 'run' || kind === 'jump' || kind === 'slide' || kind === 'stumble' || kind === 'stub' || kind === 'smack' ? speed : 0
      // what they carry answers: on the touch, and when they come down
      if (crash && hang && !calls.calm && (jolted === 0 || (jolted === 1 && over && age > (lands(kind, struck) ?? 9)))) {
        jolted++
        if (kind !== 'plunge' && kind !== 'brink') {
          if (jolted === 2) { v.copy(spots.hips).applyMatrix4(rig.matrix); aura.thud(at.x + v.x, v.z) }
          hang.jolt(struck.side * -1.2, 3.4, kind === 'trip' ? -3 : 2.4)
          if (CHALK[id] && over) { v.set(0, J.hips[1] + 0.02, 0.17).sub(chalkFrom).applyQuaternion(spots.hipsQ).add(spots.hips).applyMatrix4(rig.matrix); aura.chalk(at.x + v.x, at.y + v.y, v.z) }
        }
      }
      hang?.(dt, spots, at, root.rotation.y, going)
      if (over && !NO_FLOOR[kind]) contact?.lay(-at.y, struck)
      seen.powers = powers; seen.move = kind; seen.speed = going; seen.landed = landed; seen.high = max(0, at.y)
      if (over) { lies.copy(spots.hips).applyMatrix4(rig.matrix); lies.y = kind === 'plunge' || (kind === 'brink' && age > struck.edge) ? -1 : 0 } else lies.set(0, 0, 0)
      seen.dizzy = min(1, shown.face.cross / 0.3)
      if (seen.dizzy > 0) { crown.set(0, 0.165 * J.big, 0).applyQuaternion(spots.headQ).add(spots.head).applyMatrix4(rig.matrix); crown.y += 0.25 * J.big }
      aura.update(dt, seen)
    },
    saved() { aura.saved() },
    warm() { aura.warm() },
    get smile() { return shown.face.smile }, // for the tests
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
