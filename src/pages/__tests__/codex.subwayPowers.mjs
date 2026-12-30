// Subway Runner: the three power-ups in every combination, what a crash is
// called, and where the camera goes then. Run with: node src/pages/__tests__/codex.subwayPowers.mjs

import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { changeLane, comes, hitOf, jump, LAYERS, MOST_S, newRun, pace, POWERS, POWER_S, slide, step } from '../arcade/subway-runner/engine.js'
import newFall from '../arcade/subway-runner/fall.js'
import { DIFFICULTIES } from '../arcade/subway-runner/rules.js'

const cfg = DIFFICULTIES.Medium, STEP = 1 / 60
const bare = () => Object.assign(newRun(7), { spawnZ: 1e9 }) // nothing comes along by itself
const take = (s, kind) => { s.pickups.push({ lane: s.lane, z: 0.3, type: kind }); return [...step(s, STEP, cfg)] }
const run = (s, seconds) => { const seen = []; for (let i = 0; i < seconds * 60 && s.alive; i++) seen.push(...step(s, STEP, cfg).map((e) => ({ ...e, at: (i + 1) * STEP }))); return seen }
const of = (seen, type) => seen.filter((e) => e.type === type)
const hit = (s, type = 'low') => { s.obstacles.push({ lane: s.lane, z: 0.5, type }); return [...step(s, STEP, cfg)] }
const near = (a, b, by = 0.03) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`)

// ── every combination of the three ──
for (let mask = 0; mask < 8; mask++) {
  const on = POWERS.filter((_, i) => mask & (1 << i)), s = bare(), before = pace(s)
  for (const kind of on) assert.deepEqual(of(take(s, kind), 'pickup').map((e) => [e.kind, e.again]), [[kind, false]])
  for (const kind of POWERS) assert.equal(s.powers[kind] > POWER_S - 0.1, on.includes(kind), `${on}: ${kind}`)
  near(pace(s) / s.speed, on.includes('boost') ? 1.25 : 1, 1e-9)
  assert.ok(before > 0)

  // a coin two lanes away comes only to the magnet
  s.lane = 0; s.changed = 9
  s.coins.push({ lane: 2, z: 0.3, h: 0 }, { lane: 0, z: 0.3, h: 0 })
  step(s, STEP, cfg)
  assert.equal(s.coinCount, on.includes('magnet') ? 2 : 1, `${on}: coins`)

  // a crash: the shield takes it and is gone, the others go on
  const left = { ...s.powers }, seen = hit(s)
  assert.equal(s.alive, on.includes('shield'), `${on}: alive`)
  if (!s.alive) { assert.equal(of(seen, 'crash').length, 1); continue }
  assert.deepEqual(of(seen, 'saved').map((e) => e.layers), [0])
  assert.equal(s.powers.shield, 0)
  for (const kind of on) if (kind !== 'shield') near(s.powers[kind], left[kind] - STEP, 1e-9)

  // the others run out by themselves, each once
  const ends = of(run(s, MOST_S + 1), 'spent').map((e) => e.kind).sort()
  assert.deepEqual(ends, on.filter((k) => k !== 'shield').sort())
  assert.ok(!hit(s).some((e) => e.type === 'saved') && !s.alive, `${on}: without the shield the next one counts`)
}
console.log('PASS all eight combinations of magnet, shield and boost: they protect, pull and hurry together')

// ── each its own clock ──
{
  const s = bare()
  take(s, 'magnet'); run(s, 2); take(s, 'shield'); run(s, 1.5); take(s, 'boost')
  const seen = of(run(s, 8), 'spent')
  assert.deepEqual(seen.map((e) => e.kind), ['magnet', 'shield', 'boost'])
  near(seen[1].at - seen[0].at, 2, 0.05); near(seen[2].at - seen[1].at, 1.5, 0.05)
  console.log('PASS a new one never ends another, and each runs out after its own six seconds')
}

// ── the same one again ──
for (const kind of POWERS) {
  const s = bare()
  take(s, kind); run(s, 2)
  assert.deepEqual(of(take(s, kind), 'pickup').map((e) => e.again), [true])
  near(s.powers[kind], POWER_S * 2 - 2, 0.05)
  take(s, kind); take(s, kind)
  near(s.powers[kind], MOST_S, 0.05)
  assert.equal(s.layers, kind === 'shield' ? LAYERS : 0)
  if (kind === 'shield') {
    const left = s.powers.shield
    assert.deepEqual(of(hit(s), 'saved').map((e) => e.layers), [1])
    near(s.powers.shield, left, 0.05)
    assert.deepEqual(of(hit(s, 'high'), 'saved').map((e) => e.layers), [0])
    assert.equal(s.powers.shield, 0)
    hit(s)
    assert.equal(s.alive, false, 'two layers take two hits, not three')
  } else assert.equal(of(run(s, MOST_S + 1), 'spent').length, 1)
}
{
  const s = bare()
  take(s, 'shield'); take(s, 'shield'); run(s, MOST_S + 1)
  assert.deepEqual([s.layers, s.powers.shield], [0, 0], 'both layers go when the time is over')
  take(s, 'shield')
  assert.equal(s.layers, 1)
  console.log('PASS the same one again adds its time, up to twelve seconds; a second shield is a second layer')
}

// ── rather one that is not on ──
{
  let same = 0, other = 0
  for (let seed = 1; seed <= 400; seed++) {
    const s = Object.assign(newRun(seed), { powers: { magnet: MOST_S, shield: 0, boost: 0 }, spawnZ: 0 })
    step(s, STEP, { ...cfg, powerupChance: 0.999 })
    for (const p of s.pickups) if (p.type === 'magnet') same += 1; else other += 1
  }
  assert.ok(other > same * 4 && same > 0, `${same} the same, ${other} others`)
  console.log(`PASS while the magnet is on, ${Math.round((other / (same + other)) * 100)} of 100 offers are something else`)
}

// ── what a crash is called ──
const crash = (type, does = () => {}) => {
  const s = bare()
  s.changed = 9
  does(s)
  const [e] = of(hit(s, type), 'crash')
  return e && [e.hit, e.side]
}
const up = (s) => { jump(s); while (s.jumpH < 0.4) step(s, STEP, cfg) }
const falling = (s) => { jump(s); do step(s, STEP, cfg); while (s.jumpVy < 0 || s.jumpH > 0.5) }
assert.deepEqual(crash('low'), ['trip', 1])
assert.deepEqual(crash('high'), ['flip', 1])
assert.deepEqual(crash('low', slide), ['plow', 1])
assert.equal(crash('high', slide), undefined, 'who slides gets under it')
assert.deepEqual(crash('low', up), ['drop', 1])
assert.deepEqual(crash('low', falling), ['drop', 1])
assert.deepEqual(crash('high', up), ['splat', 1])
assert.deepEqual(crash('low', (s) => { jump(s); step(s, STEP, cfg) }), ['trip', 1], 'too late to jump: the foot is still down')
assert.deepEqual(crash('full'), ['splat', 1])
assert.deepEqual(crash('full', slide), ['splat', 1])
for (const by of [-1, 1]) for (const type of ['low', 'high']) {
  assert.deepEqual(crash(type, (s) => changeLane(s, by)), ['side', by], 'a press just before')
  const s = bare()
  s.changed = 9
  s.obstacles.push({ lane: 1 + by, z: 0.5, type })
  for (let i = 0; i < 3; i++) step(s, STEP, cfg)
  assert.ok(s.alive)
  changeLane(s, by)
  const [e] = of([...step(s, STEP, cfg)], 'crash')
  assert.deepEqual([e.hit, e.side, e.into.type], ['side', by, type], 'it stood beside the runner')
}
{
  const s = bare()
  changeLane(s, 1); run(s, 0.3)
  assert.deepEqual(hitOf(s, { lane: 2, z: 0.6, type: 'low' }), { hit: 'trip', side: 1 }, 'the change is over')
}
console.log('PASS each way to crash has its own name, and knows the side')

// ── the look ahead: what it says a moment before is what happens ──
{
  let right = 0, wrong = 0
  for (let seed = 1; seed <= 300; seed++) {
    const s = newRun(seed), will = []
    let r = seed
    const chance = () => { r = (r * 16807) % 2147483647; return r / 2147483647 }
    for (let i = 0; i < 3600 && s.alive; i++) {
      const pressed = chance() < 0.04 && [() => jump(s), () => slide(s), () => changeLane(s, -1), () => changeLane(s, 1)][Math.floor(chance() * 4)]()
      if (pressed) will.length = 0
      const next = comes(s, 0.25)
      if (next) will.push(next)
      step(s, STEP, DIFFICULTIES.Hard)
    }
    if (s.alive) continue
    const { into } = s.events.find((e) => e.type === 'crash')
    if (will.length && will[will.length - 1].o === into && will[will.length - 1].left < 0.05) right += 1; else wrong += 1
  }
  assert.ok(right > 250 && wrong < right * 0.02, `${right} seen, ${wrong} not`)
  const s = bare()
  s.obstacles.push({ lane: 1, z: 2, type: 'low' }, { lane: 0, z: 1, type: 'low' })
  assert.equal(comes(s, 0.4)?.o.lane, 1)
  assert.equal(comes(s, 0.1), null)
  s.powers.shield = 3; s.layers = 1
  assert.equal(comes(s, 0.4), null, 'nothing to fear behind a shield')
  console.log(`PASS the runner sees it coming: ${right} of ${right + wrong} crashes`)
}

// ── the fall: they touch at once, and the camera sees it from a free place ──
{
  const low = { front: 0.66, deep: 1.32, top: 0.64, half: 0.86 }, high = { front: 0.5, deep: 0.62, top: 2.7, under: 0.98, half: 0.98 }
  const lanes = [-2.1, 0, 2.1], rest = { x: 0, y: 2.7, z: 4.85, tx: 0, ty: 1.2, tz: -7, fov: 56 }
  let many = 0, widest = 0
  for (const kind of ['trip', 'plow', 'drop', 'flip', 'splat', 'side']) for (const lane of [0, 1, 2]) for (const by of [-1, 1]) for (const beside of ['none', 'low', 'high']) for (const tall of [false, true]) for (const z of [0.52, 0.6]) {
    if (kind === 'side' && !lanes[lane + by]) continue
    const size = /flip|splat/.test(kind) ? high : low, at = kind === 'side' ? lane + by : lane
    const other = [lane + 1, lane - 1].find((l) => l >= 0 && l < 3 && l !== at)
    const others = beside === 'none' || other === undefined ? [] : [{ x: lanes[other], z: -z * 1.6, low: beside === 'low' }]
    const fall = newFall({ hit: kind, side: by, into: { z, type: 'low' } }, { M: 1.6, lane: lanes[at], x: lanes[lane], high: 0.4, sink: 0, speed: 9, shown: -z * 1.6, size, kind: size === high ? 1 : 0, where: 0, others })
    let frames = 0
    while (!fall.touched) { fall.step(STEP, false); frames += 1 }
    assert.ok(frames <= 7, `${kind}: ${frames} pictures until they touch`)
    assert.ok(fall.ran >= 0 && fall.ran < 0.8)
    fall.aim({ ...rest, x: lanes[lane] * 0.6 }, tall)
    let seen = 0
    for (let t = 0; t < 1.3; t += STEP) {
      fall.step(STEP, false)
      const cam = { ...rest, x: lanes[lane] * 0.6 }, k = fall.look(cam, tall, false, [lanes[lane], 0.6, -0.5])
      assert.ok(Object.values(cam).every(Number.isFinite) && cam.y > 0.9 && Math.abs(cam.x) < 3.5, `${kind}: the camera is at ${cam.x}, ${cam.y}, ${cam.z}`)
      for (const o of others) if (!o.low) assert.ok(Math.abs(cam.x - o.x) > 1 || cam.y > 2.8 || Math.abs(cam.z - o.z) > 0.8, `${kind} in lane ${lane}: the camera goes through what stands beside`)
      if (t < 0.5) seen = k
      widest = Math.max(widest, Math.abs(cam.x))
    }
    assert.ok(seen > 0.75, `${kind}: most of the way within half a second, not ${seen}`)
    assert.ok(fall.age > 0.9 && fall.age < 1.2, 'the slow moment is short')
    many += 1
  }
  console.log(`PASS ${many} falls: they touch within a tenth of a second, and the camera goes round through free air`)
}

// ── with reduced motion they sit down before the thing: no piece of it comes to them ──
{
  globalThis.window = { matchMedia: () => ({ matches: true, addEventListener() {} }) }
  const { outputFiles: [bundle] } = await build({
    stdin: { contents: "export { default as makeThings } from './things.js'; export { default as makeWreck } from './wreck.js'; export * from 'three'", resolveDir: fileURLToPath(new URL('../arcade/subway-runner/', import.meta.url)) },
    bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
  })
  const { makeThings, makeWreck, Scene, Fog, Vector3, Matrix4 } = await import(`data:text/javascript;base64,${Buffer.from(bundle.contents).toString('base64')}`)
  const scene = Object.assign(new Scene(), { fog: new Fog('#fff', 1, 2) }), things = makeThings({ scene, bend: (m) => m }, null)
  const wreck = makeWreck({ things, bits: new Proxy({}, { get: () => () => {} }), sounds: { thing() {} } }), v = new Vector3(), m = new Matrix4()
  let many = 0
  for (const [kind, hits] of [[0, ['trip', 'plow', 'drop', 'side']], [1, ['flip', 'splat', 'side']]]) for (const where of [0, 1, 2]) for (const hit of hits) for (const side of [-1, 1]) for (const force of [0.8, 1.3]) {
    const { name, front, half, under = 0 } = things.size(kind, where), parts = Object.entries(things.pieces[kind][where])
    // How far a corner is in the place where they sit; what hangs may stay above the legs.
    const inside = hit === 'side'
      ? () => (Math.abs(v.z) < 0.5 && v.y > 0.1 && v.y < 1.3 ? -side * v.x - half - 0.02 : -1)
      : () => (v.y > 0.1 && v.y < 1.3 && Math.abs(v.x) < 1 ? Math.max(v.z - front, Math.abs(v.x) < 0.5 && v.z > front - 0.4 && under ? under - v.y : -1) : -1)
    const worst = () => {
      let far = -1, which = ''
      for (const [part, { mesh }] of parts) {
        if (!mesh.visible) continue
        mesh.getMatrixAt(0, m)
        const { position } = mesh.geometry.attributes
        for (let i = 0; i < position.count; i++) { v.fromBufferAttribute(position, i).applyMatrix4(m); const d = inside(); if (d > far) { far = d; which = part } }
      }
      return [far, which]
    }
    wreck.hit({ kind, where, hit, side, force, dx: 0.1, high: hit === 'splat' ? 0.6 : 0, x: 0, room: { left: 2, right: 2 } })
    wreck.update(0, 0)
    const [rest] = worst()
    for (let i = 1; i <= 90; i++) {
      wreck.update(STEP, 0)
      if (i % 6) continue
      const [far, part] = worst()
      assert.ok(far <= Math.max(rest, 0) + 0.06, `${name}, ${hit}: its ${part} comes ${far.toFixed(2)} m towards them after ${(i * STEP).toFixed(1)} s`)
    }
    wreck.clear()
    many += 1
  }
  console.log(`PASS ${many} crashes with reduced motion: nothing falls on who sits there`)
}
