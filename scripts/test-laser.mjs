// The rules of the light between the hands (src/components/vision/laser/rules.js):
// who is joined with whom, where the light is between two answers of the tracker,
// pinch and ring, what the hum follows, and that no light is left without a hand.
//
//   node scripts/test-laser.mjs
import { closeness, makeLight, TIPS } from '../src/components/vision/laser/rules.js'
import { makeHand } from '../src/components/vision/laser/sources.js'

let bad = 0
const ok = (what, right, more = '') => { if (!right) bad++; console.log(`${right ? 'ok  ' : 'BAD '} ${what}${more !== '' ? `  (${more})` : ''}`) }

const W = 1280, H = 720
const at = (p) => ({ x: p.x * W, y: p.y * H })
const hand = (id, x, y, more = {}) => makeHand({ id, x, y, size: 0.2, wide: W / H, side: id === 1 ? 'left' : 'right', turn: id === 1 ? 1 : -1, ...more })

/** Plays film(ms) → hands: 30 answers a second, each `delay` late, drawn at 60. picture: the camera picture waits for its answer. */
function play(film, { from = 0, to = 2000, delay = 25, step = 1000 / 60, picture = false, high = 0, each, light = makeLight() } = {}) {
  let next = from
  const waiting = []
  let shown = from
  for (let now = from; now <= to; now += step) {
    for (; next <= now; next += 1000 / 30) waiting.push({ t: next, hands: film(next) })
    while (waiting.length && waiting[0].t + delay <= now) { const f = waiting.shift(); light.feed(f, now); shown = f.t }
    const T = picture ? shown : now         // the camera picture on the screen
    each?.(light.step(now, T, at, high), now, film(T))
  }
  return light
}
const end = (beam, hands) => Math.min(...hands.map((h) => { const p = at(h.points[TIPS[beam.finger]]); return Math.min(Math.hypot(p.x - beam.a.x, p.y - beam.a.y), Math.hypot(p.x - beam.b.x, p.y - beam.b.y)) }))

{
  const swapped = (t) => { const two = [hand(1, 0.3, 0.5), hand(2, 0.7, 0.5)]; return Math.round(t / 33) % 2 ? two.reverse() : two }
  let scene, jump = 0, was = null
  play(swapped, { each: (s, now) => { scene = s; if (now > 300) { const b = s.beams.find((k) => k.finger === 1); if (was) jump = Math.max(jump, Math.hypot(b.a.x - was.x, b.a.y - was.y)); was = b.a } } })
  ok('five beams, one for each finger', scene.beams.length === 5 && new Set(scene.beams.map((b) => b.finger)).size === 5, scene.beams.length)
  ok('each ends in the same finger of both hands', scene.beams.every((b) => { const f = TIPS[b.finger], [p, q] = [at(hand(1, 0.3, 0.5).points[f]), at(hand(2, 0.7, 0.5).points[f])]; return Math.hypot(p.x - b.a.x, p.y - b.a.y) < 0.5 && Math.hypot(q.x - b.b.x, q.y - b.b.y) < 0.5 }))
  ok('the order of the list changes nothing', jump < 0.01, `${jump.toFixed(3)} px`)
}
{
  const cross = (t) => { const s = Math.min(1, t / 2000), k = s * s * (3 - 2 * s); return [hand(1, 0.2 + 0.6 * k, 0.42), hand(2, 0.8 - 0.6 * k, 0.6)] }
  let worst = 0, most = 0, was = {}
  play(cross, { to: 2300, each: (s, now, truth) => {
    if (now < 200) return
    for (const b of s.beams) { worst = Math.max(worst, end(b, truth)); if (was[b.key]) most = Math.max(most, Math.hypot(b.a.x - was[b.key].x, b.a.y - was[b.key].y)); was[b.key] = b.a }
    ok.keys = new Set(s.beams.map((b) => b.key)).size
  } })
  ok('two hands that cross keep their light', ok.keys === 5 && most < 12, `largest step ${most.toFixed(1)} px`)
  ok('and it stays in the fingertips on the way', worst < 5, `${worst.toFixed(1)} px`)
}
// A hand that starts, moves 640 px a second and comes to rest within 0.2 s.
{
  const way = (t) => { const s = t / 1000; return 0.2 + 0.5 * (s < 0.7 ? s : s < 0.9 ? 0.7 + (s - 0.7) - (s - 0.7) ** 2 / 0.4 : 0.8) }
  const run = (delay, picture) => {
    let beside = 0, over = 0
    play((t) => [hand(1, way(t), 0.5)], { to: 1400, delay, picture, each: (s, now, truth) => {
      if (now < 250) return
      const x = s.tips.find((k) => k.finger === 1).x - at(truth[0].points[8]).x
      beside = Math.max(beside, Math.abs(x))
      if (now > 700) over = Math.max(over, x)
    } })
    return [beside, over]
  }
  let [beside, over] = run(25, true)
  ok('the picture is shown with its own answer: no way beside at all', beside < 0.5, `${beside.toFixed(2)} px`)
  ;[beside, over] = run(25)
  ok('looking ahead instead, 25 ms late: near the finger', beside < 12, `${beside.toFixed(1)} px beside, ${(640 * 0.058).toFixed(0)} without`)
  ok('and hardly past it when the hand stops', over < 9, `${over.toFixed(1)} px`)
}
{
  const gap = (t) => (t > 1000 && t < 1200 ? [] : [hand(1, 0.3 + t / 10000, 0.5), hand(2, 0.75, 0.5)])
  let most = 0, least = 1, was = null, behind = 0
  play(gap, { to: 1800, each: (s, now, truth) => {
    if (now < 400) return
    const b = s.beams.find((k) => k.finger === 1)
    if (b) { least = Math.min(least, b.power); if (was) most = Math.max(most, Math.hypot(b.a.x - was.x, b.a.y - was.y)); was = b.a; if (now > 1450) behind = Math.max(behind, end(b, truth)) } else least = 0
  } })
  ok('a hand gone for 200 ms: the light dims but does not jump', most < 12, `largest step ${most.toFixed(1)} px, light down to ${(least * 100).toFixed(0)} %`)
  ok('and is back in the fingertip after', behind < 3, `${behind.toFixed(1)} px`)
}
{
  const leave = (t) => (t < 800 ? [hand(1, 0.3, 0.5, { gesture: 'point' })] : [])
  let last = 0
  play(leave, { to: 3000, each: (s, now) => { if (s.beams.length || s.tips.length || s.trails.length || s.charges.length) last = now } })
  ok('no light stays behind without a hand', last < 1400, `gone after ${(last - 800).toFixed(0)} ms`)
  const light = makeLight()
  light.feed({ t: 0, hands: [hand(1, 0.3, 0.5)] }, 0)
  for (let now = 0; now < 2000; now += 16) last = light.step(now, now, at).tips.length ? now : last
  ok('nor when the tracker falls silent', last < 900, `${last} ms`)
}
{
  const said = []
  let level = 0, ring = 0
  const pinch = (t) => [hand(1, 0.4, 0.5, { pinch: t > 300 && t < 1300 ? 1 : 0 })]
  play(pinch, { to: 2600, each: (s) => { said.push(...s.events.map((e) => e.kind)); level = Math.max(level, s.charges[0]?.level ?? 0); ring = Math.max(ring, s.rings[0]?.r ?? 0) } })
  ok('a pinch charges, letting go sends one ring', said.filter((k) => k === 'charge').length === 1 && said.filter((k) => k === 'release').length === 1 && level > 0.6, `${said.filter((k) => k !== 'touch').join(', ')}, level ${level.toFixed(2)}, ring ${ring.toFixed(0)} px`)
  said.length = 0
  play((t) => (t < 700 ? [hand(1, 0.4, 0.5, { pinch: 1 })] : []), { to: 1500, each: (s) => said.push(...s.events.map((e) => e.kind)) })
  ok('a hand that vanishes in a pinch sends none', !said.includes('release'))
}
{
  const hums = []
  play((t) => { const k = t / 2000; return [hand(1, 0.1 + 0.28 * k, 0.5), hand(2, 0.9 - 0.28 * k, 0.5)] }, { each: (s, now) => { if (now > 300 && Math.round(now / 16.7) % 12 === 0) hums.push(s.hum.level) } })
  ok('the hum rises all the way as the hands come closer', hums.every((n, i) => !i || n >= hums[i - 1] - 1e-6) && hums.at(-1) > hums[0] * 1.6, `${hums[0].toFixed(2)} to ${hums.at(-1).toFixed(2)}`)
  const near = (size) => { let s; play(() => [hand(1, 0.5 - size * 0.9, 0.5, { size }), hand(2, 0.5 + size * 0.9, 0.5, { size })], { to: 800, each: (k) => { s = k } }); return s.hum.near }
  ok('and depends on the hands, not on how far the camera is', Math.abs(near(0.1) - near(0.25)) < 0.02, `${near(0.1).toFixed(2)} and ${near(0.25).toFixed(2)}`)
  ok('closeness runs from 0 to 1', closeness(5) === 0 && closeness(0.2) === 1 && closeness(2) > 0 && closeness(2) < 0.6)
}
{
  let s
  play(() => [hand(1, 0.5, 0.5)], { to: 600, each: (k) => { s = k } })
  ok('one hand alone: from the thumb to four fingers', s.beams.length === 4 && s.beams.every((b) => b.power > 0.9))
  play((t) => [hand(1, 0.4 + t / 8000, 0.5 + 0.1 * Math.sin(t / 200), { gesture: 'point' })], { to: 1200, each: (k) => { s = k } })
  ok('a pointing finger paints a line, and nothing else', s.trails.length === 1 && s.trails[0].points.length > 20 && s.beams.every((b) => b.power < 0.02), `${s.trails[0]?.points.length} points`)
  let first = null
  play((t) => [hand(1, 0.5, 0.5, { gesture: t < 500 ? 'open' : 'point' })], { to: 1000, each: (k, now) => { if (k.trails.length) first ??= now } })
  ok('it starts once the sign is held, not while the fingers are folding', first > 620 && first < 720, `after ${(first - 500).toFixed(0)} ms`)
}
{
  const highest = (high) => {
    let scene, top = Infinity
    play(() => [hand(1, 0.12, 0.4), hand(2, 0.88, 0.4)], { high, to: 600, each: (k) => { scene = k } })
    for (const b of scene.beams) for (let t = 0; t <= 1; t += 0.05) { const o = 1 - t; top = Math.min(top, o ** 3 * b.a.y + 3 * o * o * t * b.ca.y + 3 * o * t * t * b.cb.y + t ** 3 * b.b.y) }
    return top
  }
  ok('an arc between hands far apart stays inside the picture', highest(H) > 0 && highest(0) < highest(H), `top at ${highest(H).toFixed(0)} px, ${highest(0).toFixed(0)} without the rule`)
}

console.log(bad ? `${bad} BAD` : 'all right')
process.exit(bad ? 1 : 0)
