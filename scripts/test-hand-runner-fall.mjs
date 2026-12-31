// Plays every last hit of the Hand Runner through the fall that the runner games
// share:  node scripts/test-hand-runner-fall.mjs
// Fails when that fall is called in another way than it wants to be: then a value of
// the camera or of the runner is no number, and the picture would stay black.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { HITS } from '../src/components/arcade/runner/hits.js'
import lastHit, { SIZES } from '../src/components/runner/scene/last.js'
import { KINDS, LANE, clear, newRun, revive, step } from '../src/components/runner/rules.js'

const laneX = (lane) => (lane - 1) * LANE
const GOES_ON = Number(readFileSync(new URL('../src/pages/Runner.jsx', import.meta.url), 'utf8').match(/revive\(run\)[\s\S]*?clear\(run, ([\d.]+)\)/)[1])
const numbers = (what, at) => { for (const [name, v] of Object.entries(what)) if (typeof v !== 'boolean') assert.ok([v].flat().every(Number.isFinite), `${name} is ${v}: ${at}`) }
const inside = (cam, o, z, sunk) => {
  const { half, under, top, front } = SIZES[o.kind]
  return Math.abs(cam.x - laneX(o.lane)) < half && cam.y > under && cam.y < top * (1 - sunk) && Math.abs(cam.z - z) < front
}

// what stands in the way, what they are doing, and what comes of it
const WAYS = [
  ['low', {}, 'trip'], ['low', { slide: 0.4 }, 'plow'], ['low', { y: 0.3, vy: -6 }, 'drop'], ['high', {}, 'flip'], ['high', { y: 0.8 }, 'splat'],
  ['wall', {}, 'splat'], ['wall', { slide: 0.4 }, 'plow'], ['wall', { off: 0.8 }, 'side'], ['wall', { off: -0.8 }, 'side'], ['low', { off: -0.8 }, 'side'],
]
let played = 0
const seen = new Set()
for (const [kind, { off = 0, ...doing }, want] of WAYS) for (const lane of [0, 1, 2]) for (const beside of [null, 'low', 'high', 'wall']) {
  for (const next of [5.5, 9]) for (const tall of [false, true]) for (const still of [false, true]) for (const dt of [1 / 60, 1 / 12]) {
    const run = newRun('easy', { seed: 8 }), { reach } = KINDS[kind], at = run.way + reach + 0.05, about = `${want} at ${kind}, lane ${lane}, ${beside} beside it, more after ${next} m, tall ${tall}, still ${still}, ${Math.round(1 / dt)} pictures a second`
    const thing = (k, l, z = 0) => ({ at: at + z, lane: l, kind: k, reach: KINDS[k].reach, gone: false, met: false })
    Object.assign(run, { lives: 1, lane, x: laneX(lane) + off, next: Infinity, things: [thing(kind, lane), ...(beside ? [0, 1, 2].filter((l) => l !== lane).map((l) => thing(beside, l)) : []), thing('wall', (lane + 1) % 3, next), thing('low', lane, next)] }, doing)
    const crash = step(run).find((e) => e.type === 'crash') ?? step(run).find((e) => e.type === 'crash')
    assert.equal(crash?.hit, want, about)
    if (off && beside) continue // they would stand in the thing beside it
    seen.add(want)
    const last = lastHit(crash, run)
    let knows = null, touched = 0, cam
    for (let t = 0; t < 2.4; t += dt) {
      numbers({ dt: last.step(dt, still) }, about)
      const now = last.now(still)
      numbers(now, about)
      // the camera of the run, from which that of the fall goes on
      cam = { x: now.x * 0.7, y: tall ? 3.4 : 2.75, z: tall ? 6.7 : 5, tx: now.x, ty: 1.3, tz: -7, fov: tall ? 62 : 54 }
      if (!now.touched) continue
      if (!knows) { knows = last.touch(cam, tall, still); numbers(knows, about) } else touched += dt
      last.look(cam, tall, still, [now.x, 0.9, 0])
      numbers(cam, about)
      assert.ok(cam.fov > 20 && cam.fov < 90, `the view is ${cam.fov} degrees wide: ${about}`)
      for (const o of run.things) assert.ok(!inside(cam, o, o === last.of ? now.z : run.way - o.at + now.ran, last.sinks(o) ? now.sunk : 0), `the camera is inside of the ${o.kind} after ${touched.toFixed(2)} s: ${about}`)
    }
    assert.ok(knows && last.now(still).lies, `they touch it and come down: ${about}`)
    numbers({ focus: last.focus }, about)
    const far = Math.hypot(cam.x - last.focus[0], cam.y - last.focus[1], cam.z - last.focus[2])
    assert.ok(far > 1.2 && far < 4.5, `the camera ends ${far.toFixed(1)} m from them: ${about}`)
    if (!still && (want === 'side' || want === 'trip')) assert.ok(cam.z < last.focus[2] - 1, `one sees them from behind: ${about}`)
    assert.ok(HITS[want].card > 0.8, 'the card waits until it is seen')
    assert.ok(revive(run))
    clear(run, GOES_ON)
    for (const o of run.things) assert.ok(!last.sinks(o) || o.gone, `a ${o.kind} that one cannot see is in the way when the run goes on: ${about}`)
    played++
  }
}
const scene = readFileSync(new URL('../src/components/runner/scene/scene.js', import.meta.url), 'utf8')
assert.ok(!/subway-runner/.test(scene), 'the scene calls the shared fall only through last.js, else this test sees nothing')
console.log(`${played} last hits of ${seen.size} kinds, every value a number, the camera beside them and in nothing, nothing unseen in the way afterwards`)
console.log('all good')
