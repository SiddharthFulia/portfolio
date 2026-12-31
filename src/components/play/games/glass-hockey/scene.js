// The picture of a match. It asks the live game for the moment in every frame and
// shows it; nothing in here decides anything.
//
//   const scene = makeScene(canvas, { live, seat, onBegin, onScore, onLost })     null without WebGL
//   scene.dispose()
import { Color, Group, Vector3 } from 'three'
import makeStage from '../../../arcade/runner/stage'
import game from '../../shared/games/glass-hockey.js'
import { lying } from '../lying.js'
import { makeLight, TEAMS } from './glass.js'
import { makeMallet, makePuck, makeSparks, makeTrail } from './pieces.js'
import makePuckClock from './puckClock.js'
import makeSounds from './sounds.js'
import makeSteer from './steer.js'
import makeTable, { THICK } from './table.js'

const { look, teamOf, wishFor } = game
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const TURN = 0.42 // seconds from sideways to upright
const toward = (v, to, k, dt) => v + (to - v) * (1 - Math.exp(-k * dt))
const mix = (a, b, k) => a + (b - a) * k
const WHITE = new Color('#fff4e2')

export default function makeScene(canvas, { live, seat, onBegin, onScore, onLost }) {
  let built = false // the stage tells its size at once, before there is anything to fit in
  const stage = makeStage(canvas, { fov: 24, near: 0.5, far: 40, onFrame: frame, onSize: () => built && lay(false), onLost })
  if (!stage) return null
  const { scene, camera, renderer } = stage
  renderer.shadowMap.enabled = false
  scene.background = new Color('#050508')

  const seats = live.seats, team = teamOf(Math.max(0, seat)), goal = look.GOAL[seats > 2 ? 1 : 0]
  const light = makeLight(look, goal), table = makeTable(light, look, goal), all = new Group(), scale = { value: 600 }
  const mallets = Array.from({ length: seats }, (_, i) => makeMallet(light, teamOf(i), i === seat))
  const puck = makePuck(light), trail = makeTrail(light), sparks = makeSparks(scale)
  all.add(table.group, trail.mesh, puck.group, sparks.mesh, ...mallets.map((m) => m.mesh))
  all.rotation.y = team ? Math.PI : 0 // everybody has their own goal in front of them
  scene.add(all)
  mallets.forEach((_, i) => { light.uMalletTint.value[i].set(TEAMS[teamOf(i)]) })
  table.score([0, 0])

  const clock = makePuckClock(live, { ...look, teamOf }, seat), sounds = makeSounds()
  const tints = TEAMS.map((c) => new Color(c))
  let across = false, gone = 0, turn = 0, time = 0, angle = 0, struck = Array(seats).fill(0), next = 0, score = null, shake = 0, waited = 0, warned = 0, lit = 0, ended = 0
  const eye = new Vector3(), aim = new Vector3(), ray = new Vector3()

  // The table turns softly when the player asks for it, at once with a new window.
  function lay(soft) {
    const { w, h } = stage.size, was = across
    if (!w) return
    across = lying.lay(game.id, w, h)
    if (calm.matches || (!soft && across !== was)) gone = +across
    fit()
  }

  // The camera: as near as the whole table allows, also while it turns. Sideways the
  // own goal is on the left, upright it is below.
  function fit() {
    const { w, h } = stage.size, k = gone * gone * (3 - 2 * gone)
    // How steeply it looks down: more on a phone, and more where a table lies sideways under much empty room.
    const high = mix(h > w * 1.7 ? 1.2 : 1.05, Math.min(1.33, (Math.min(w, h) < 480 ? 1.24 : 1.08) + Math.max(0, h / w - 0.6) * 0.45), k)
    turn = k * Math.PI / 2
    const c = Math.cos(turn), s = Math.sin(turn), flat = Math.cos(high), away = new Vector3(s * flat, Math.sin(high), c * flat)
    const edge = { x: 1 - 2 * Math.min(0.05, 12 / w), y: 1 - 2 * Math.min(0.05, 6 / h) }
    let d = 6
    aim.set(0, 0, 0)
    for (let i = 0; i < 14; i++) {
      eye.copy(aim).addScaledVector(away, d)
      camera.position.copy(eye)
      camera.lookAt(aim)
      camera.updateMatrixWorld()
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9
      for (const [x, y] of table.corners) for (const up of [-THICK, 0.03]) {
        ray.set(x, up, -y).project(camera)
        x0 = Math.min(x0, ray.x); x1 = Math.max(x1, ray.x); y0 = Math.min(y0, ray.y); y1 = Math.max(y1, ray.y)
      }
      d *= Math.max((x1 - x0) / (2 * edge.x), (y1 - y0) / (2 * edge.y))
      const half = d * Math.tan((camera.fov * Math.PI) / 360), right = (x0 + x1) / 2 * half * camera.aspect, ahead = (y0 + y1) / 2 * half / Math.sin(high)
      aim.x += c * right - s * ahead
      aim.z -= s * right + c * ahead
    }
    scale.value = stage.size.ratio * h / (2 * Math.tan((camera.fov * Math.PI) / 360))
    // The numbers stand upright for the one who looks.
    const a = turn + (team ? Math.PI : 0)
    light.uTurn.value.set(Math.cos(a), Math.sin(a))
    steer?.again()
  }

  const flip = team ? -1 : 1
  const steer = seat < 0 ? null : makeSteer(canvas, {
    toTable(px, py) {
      ray.set((px / stage.size.w) * 2 - 1, 1 - (py / stage.size.h) * 2, 0.5).unproject(camera).sub(eye).normalize()
      const t = -eye.y / Math.min(-1e-3, ray.y)
      return [(eye.x + ray.x * t) * flip, -(eye.z + ray.z * t) * flip]
    },
    along() { const c = Math.cos(turn) * flip, s = Math.sin(turn) * flip; return [[c, s], [-s, c]] },
    stay: ([x, y]) => [Math.max(look.MALLET - look.W, Math.min(look.W - look.MALLET, x)), flip * Math.max(look.MALLET - look.L, Math.min(-look.MALLET, y * flip))],
  })

  function hit(e, own) {
    light.uHit.value[next++ % 4].set(e.x, e.y, 0, Math.min(1, e.hard / 4.5))
    if (e.kind === 'hit') {
      struck[e.by] = 1
      sounds.hit(e.hard, own)
      if (e.hard > 1.5) sparks.burst(Math.min(14, Math.round(e.hard * 2.6)), e.x, e.y, tints[teamOf(Math.max(0, e.by))], { speed: 0.25 + e.hard * 0.14, up: 0.35, life: 0.32 })
    } else {
      sounds.wall(e.hard)
      if (e.hard > 2.4) sparks.burst(5, e.x, e.y, light.uPuckTint.value, { speed: 0.4, up: 0.3, life: 0.28 })
    }
  }

  function scored(now) {
    const by = now[0] !== score[0] ? 0 : 1, more = now[by] > score[by], end = by === 0 ? 1 : -1
    score = [...now]
    table.score(score)
    onScore?.(score)
    if (!more) return
    light.uGoal.value.set(end, 0, by)
    light.uScore.value.setComponent(by, 1)
    sounds.goal(seat < 0 || by === team)
    if (!calm.matches) shake = 1
    for (const x of [-1, 0, 1]) sparks.burst(22, x * goal * 0.6, end * look.L, tints[by], { angle: -end * Math.PI / 2, wide: 2.2, speed: 1.7, up: 0.9, life: 0.9 })
  }

  function frame(dt) {
    time += dt
    light.uTime.value = time
    light.uGoal.value.y += dt
    light.uHit.value.forEach((h) => { h.z += dt })
    light.uScore.value.multiplyScalar(Math.exp(-dt * 1.1))
    struck = struck.map((v) => v * Math.exp(-dt * 9))
    if (gone !== +across) { gone = across ? Math.min(1, gone + dt / TURN) : Math.max(0, gone - dt / TURN); fit() }
    const f = live.frame()
    if (f) show(f, dt)
    sparks.step(dt)
    shake *= Math.exp(-dt * 5)
    camera.position.copy(eye)
    if (shake > 0.01) { camera.position.x += Math.sin(time * 61) * 0.012 * shake; camera.position.z += Math.cos(time * 53) * 0.012 * shake }
    camera.lookAt(aim)
  }

  let begun = false
  function show(f, dt) {
    if (!begun && f.step > 0) { begun = true; onBegin?.() }
    let own = null
    const others = []
    mallets.forEach((m, i) => {
      const mine = i === seat && f.mine, [a, b, k] = mine ? [f.was, f.mine, f.j] : [f.past, f.next, f.k], p = a.m[i], q = b.m[i]
      const at = { x: mix(p.x, q.x, k) + (mine ? f.off[0] || 0 : 0), y: mix(p.y, q.y, k) + (mine ? f.off[1] || 0 : 0), vx: q.vx, vy: q.vy }
      m.mesh.visible = q.on
      m.set(at.x, at.y, struck[i])
      light.uMallet.value[i].set(at.x, at.y, q.on ? 1 : 0)
      if (mine) own = at; else if (q.on) others.push(at)
    })
    if (steer && own) {
      const wish = steer.read(dt, own)
      if (wish) live.input = { ...wishFor(seat, wish[0], wish[1]), home: 0 }
    }
    // The match ends with the last goal: it stands in the last picture only.
    const over = !!game.over(f.next), now = (over ? f.next : f.past).score
    ended = over ? ended + dt : 0
    if (!score) { score = [...now]; table.score(score); onScore?.(score) } else if (now[0] !== score[0] || now[1] !== score[1]) scored(now)

    const p = clock.show(f, dt, own, others, over)
    if (!p) return
    for (const e of p.events) hit(e, e.by === seat)
    apart(p, own, others)
    angle += p.w * dt
    const speed = Math.hypot(p.vx, p.vy), tint = p.by < 0 || p.wait > 0 ? WHITE : tints[teamOf(p.by)]
    light.uPuckTint.value.lerp(tint, 1 - Math.exp(-dt * 14))
    let high = 0, size = 1, want = 0.8 + Math.min(0.5, speed * 0.16)
    if (over && Math.abs(p.y) > look.L) p.fell = ended
    if (p.fell >= 0) { size = Math.max(0, 1 - p.fell * 2.6); want = 1.6 * size } // it falls into the slot: that is only painted, so it gets smaller and never dips under the glass
    else if (p.wait > 0) {                                                 // it comes down on the table
      const c = 1 - Math.min(1, p.wait / look.DROP)
      high = (1 - c) ** 2 * 0.30 + (f.step <= 0 && !calm.matches ? Math.sin(time * 2.2) * 0.012 : 0)
      want = 0.35 + 0.45 * c
      if (waited > look.DROP) { trail.clear(); sounds.drop(); lit = 0 }
    } else if (waited > 0 && f.step > 0) { sounds.go(); light.uHit.value[next++ % 4].set(p.x, p.y, 0, 0.8) }
    waited = p.wait
    lit = toward(lit, want, 12, dt)
    puck.set({ x: p.x, y: p.y, high, size, lit, angle, spin: p.w, late: p.wait ? 0 : p.late })
    light.uPuck.value.set(p.x, p.y, lit * size * Math.max(0, 1 - Math.max(0, high) * 2.4))
    trail.add(p.x, p.y, time, p.wait ? 0 : speed)
    const beat = p.late > 0.6 && !p.wait ? Math.floor(p.late * 14) : 0
    if (beat > warned) sounds.late()
    warned = beat
    sounds.glide(own && !over ? Math.hypot(own.vx, own.vy) : 0, p.wait || over ? 0 : speed)
  }

  // A correction must never draw the puck inside a mallet.
  function apart(p, own, others) {
    if (p.wait) return
    for (const m of own ? [...others, own] : others) {
      const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), r = look.PUCK + look.MALLET
      if (d >= r || d < 1e-6) continue
      p.x = Math.max(look.PUCK - look.W, Math.min(look.W - look.PUCK, m.x + (dx / d) * r))
      p.y = m.y + (dy / d) * r
    }
  }

  built = true
  lay(false)
  const deaf = lying.hear(() => lay(true))
  stage.start()
  return { dispose() { live.onStep = null; deaf(); steer?.dispose(); sounds.stop(); light.uDigits.value?.dispose(); stage.dispose() } }
}
