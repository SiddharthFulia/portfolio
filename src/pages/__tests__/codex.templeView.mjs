// What the player sees in Temple Runner when the vines have hit: neither the
// runner nor the track may disappear behind the gate.
// Run with: node src/pages/__tests__/codex.templeView.mjs

import assert from 'node:assert/strict'
import { newRun, step } from '../arcade/temple-runner/run.js'
import { DIFFICULTIES } from '../arcade/temple-runner/rules.js'
import { behind, topple } from '../arcade/temple-runner/view.js'
import { LANE, METRE } from '../arcade/temple-runner/way.js'

const DT = 1 / 60, UP_TO = 1.4
const BEAM = { x: 0.95, y: [2.2, 2.44], z: 0.15 }, VINES = { x: 0.74, y: [1.0, 2.2], z: 0.08 } // things.js

// Does the line from a to b go through a box of the gate, as it leans now?
const through = (a, b, box, gate, fall) => {
  const cos = Math.cos(fall.lean), sin = Math.sin(fall.lean) * Math.sign(fall.off || 1)
  const local = ([x, y, z]) => { const dx = x - gate.x - fall.off, dy = y - fall.up; return [dx * cos - dy * sin, dx * sin + dy * cos, z - gate.z] }
  const p = local(a), q = local(b), low = [-box.x, box.y[0], -box.z], top = [box.x, box.y[1], box.z]
  let from = 0, to = 1
  for (let i = 0; i < 3; i++) {
    const d = q[i] - p[i]
    if (Math.abs(d) < 1e-9) { if (p[i] < low[i] || p[i] > top[i]) return false; continue }
    const t1 = (low[i] - p[i]) / d, t2 = (top[i] - p[i]) / d
    from = Math.max(from, Math.min(t1, t2)); to = Math.min(to, Math.max(t1, t2))
  }
  return from < to
}

// One gate in this lane, `fast` times the usual speed; how long is what hidden?
const pass = ({ cfg, lane, tall, calm, knock, sprint, late, stands, shield }) => {
  const run = newRun(3), cam = { x: 0, y: tall ? 3.7 : 2.95, z: tall ? 6.2 : 5, tx: 0, ty: 1, tz: -7, fov: 58 }
  const x = (lane - 1) * LANE, side = lane === 1 ? 1 : lane > 1 ? -1 : 1, hidden = { beamHead: 0, beamTrack: 0, vinesHead: 0 }
  run.lane = lane
  const alone = () => { run.obstacles.length = run.coins.length = run.gems.length = run.charms.length = 0; run.turnIn = 99; run.turnDir = 0; run.spawnIn = 99; run.powerIn = 99; run.stamina = 1; run.sprint = sprint }
  for (let i = 0; i < (late ? 3600 : 90); i++) { alone(); step(run, DT, cfg); behind(cam, { x, tall, calm }, DT) }
  assert.ok(run.pace > 3, 'they run')
  let gate = 0.6, pull = 0
  for (let t = 0; t < UP_TO; t += DT) {
    alone(); step(run, DT, cfg)
    gate -= run.pace * DT
    if (knock && !shield) pull += (1 - pull) * (1 - Math.exp(-2.4 * DT))
    behind(cam, { x, trip: knock && !shield ? Math.max(0, 0.9 - t) : 0, vine: true, side, pull, tall, calm }, DT)
    const eye = [cam.x, cam.y, cam.z], at = { x, z: -gate * METRE }, fall = knock && !stands ? topple(t, side) : { off: 0, up: 0, lean: 0 }
    if (at.z > cam.z) break
    const head = [x, knock ? 1.45 : 0.75, 0]
    hidden.beamHead += through(eye, head, BEAM, at, fall); hidden.beamTrack += through(eye, [x, 0, -6], BEAM, at, fall); hidden.vinesHead += through(eye, head, VINES, at, fall)
  }
  return { ...hidden, pace: run.pace * METRE }
}

const NAMES = ['Easy', 'Medium', 'Hard'], frames = (n) => `${(n * DT).toFixed(2)} s`
for (const name of NAMES) for (const tall of [false, true]) {
  const worst = {}
  for (const how of ['hit', 'shield', 'slide']) {
    const knock = how !== 'slide', w = worst[how] = { beamHead: 0, beamTrack: 0, vinesHead: 0 }
    for (const lane of [0, 1, 2]) for (const sprint of [false, true]) for (const calm of [false, true]) {
      for (const late of [false, true]) {
      const seen = pass({ cfg: DIFFICULTIES[name], lane, tall, calm, knock, sprint, late, shield: how === 'shield' })
      for (const k of ['beamHead', 'beamTrack', 'vinesHead']) w[k] = Math.max(w[k], seen[k])
      w.pace = [Math.min(w.pace?.[0] ?? 99, seen.pace), Math.max(w.pace?.[1] ?? 0, seen.pace)]
      }
    }
  }
  const k = worst.hit, s = worst.slide
  console.log(`${name} ${tall ? 'tall' : 'wide'}, ${k.pace.map((v) => v.toFixed(1)).join(' to ')} m/s: hit, the beam hides the head ${frames(k.beamHead)}, the track ${frames(k.beamTrack)}, the vines the head ${frames(k.vinesHead)}; shield: ${frames(worst.shield.beamHead)}, ${frames(worst.shield.beamTrack)}; slid under: ${frames(s.beamHead)}, ${frames(s.beamTrack)}, ${frames(s.vinesHead)}`)
  assert.ok(s.vinesHead > 0, 'whoever slides is behind the vines for a moment: the test can see them')
  for (const how of ['hit', 'shield']) assert.deepEqual([worst[how].beamHead, worst[how].beamTrack], [0, 0], `${name}, ${tall ? 'tall' : 'wide'}, ${how}: the beam lies between camera and runner or track`)
}
{ const old = pass({ cfg: DIFFICULTIES.Easy, lane: 1, knock: true, stands: true })
  assert.ok(old.beamHead > 0 && old.beamTrack > 0, 'a gate that stays standing does hide them: the test can see the beam')
  console.log(`a gate that stays standing: the head ${frames(old.beamHead)}, the track ${frames(old.beamTrack)}`) }
console.log('PASS after a knock, with and without the shield, the beam hides neither the runner nor the track 6 m ahead')
