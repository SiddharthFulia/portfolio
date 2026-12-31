// Steering the Hand Runner with a bare hand, tried by made-up people:
//   node scripts/test-hand-steer.mjs [people per case]
//
// Every person has a reach, a trembling, a way of drifting and a camera of their
// own. What they mean to do is known, so wrong and missed actions can be counted.
// The first rule (fixed borders in the picture) and a second idea (flicks
// instead of places) run beside the one in use.
import { makeSteer, reachToRules, place } from '../src/components/runner/hand/steer.js'

const PEOPLE = Number(process.argv[2]) || 12
const ACTIONS = 100

const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const glide = (u) => { u = clamp(u, 0, 1); return u * u * u * (10 - 15 * u + 6 * u * u) }

// ── The person ───────────────────────────────────────────────────────────────
// style 'place': the hand goes to a lane and stays there. 'flick': it goes out and comes back.
// restless: they swing back before a jump, go too far and correct it, move on a bow,
// fidget between the actions and lean over now and then. pace: slow or fast arms.
export function person({ seed, size, aspect, fps, style = 'place', second = false, gaps = false, borders = false, small = false, restless = false, idle = false, pace = 1 }) {
  const rnd = dice(seed), between = (a, b) => a + rnd() * (b - a)
  const more = dice(seed + 7), some = (a, b) => a + more() * (b - a), either = () => (more() < 0.5 ? -1 : 1)
  const bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
  const room = Math.min(0.5 * aspect / size - 0.6, 1.7)          // how far the picture lets a hand go
  const who = {
    side: Math.min(style === 'flick' ? between(0.8, 1.3) : between(0.9, 1.6), room),
    up: between(0.85, 1.5), down: between(0.75, 1.3), fist: rnd() < 0.35, tremble: between(0.012, 0.035),
    x: 0.5 + between(-0.05, 0.05), y: between(0.52, 0.62), pace: between(0.85, 1.25),
  }
  who.pace *= pace
  if (small) Object.assign(who, { side: between(0.62, 0.85), up: between(0.6, 0.85), down: between(0.55, 0.8) })
  // Somebody who has learned the old borders moves by shares of the picture.
  if (borders) Object.assign(who, { side: 0.25 * aspect / size, up: 0.27 / size, down: 0.27 / size, fist: false, y: 0.52 - 0.92 * size })

  const moves = [], plan = []       // moves: { axis, t0, t1, by }, plan: { kind, lane, t0, t1 }
  let t = 2, lane = 1
  const go = (axis, t0, T, by) => { moves.push({ axis, t0, t1: t0 + T, by }); return t0 + T }
  let atX = 0, leant = [0, 0]
  // What the hand does beside the actions: it fidgets, or the whole person leans over.
  const fidget = () => { for (const axis of ['x', 'y']) { const by = either() * some(0.05, 0.28), T = some(0.12, 0.3); go(axis, t + 0.1, T, by); go(axis, t + 0.1 + T, T, -by) } }
  const leans = () => { const T = some(0.6, 1.4), to = [some(-0.4, 0.4), some(-0.3, 0.3)]; go('leanX', t, T, to[0] - leant[0]); go('leanY', t, T, to[1] - leant[1]); leant = to }
  for (let i = 0; i < ACTIONS; i++) {
    const dieFor = rnd(), t0 = t
    if (idle) {
      if (idle === 'calm' || more() < 0.6) fidget(); else leans()
      t += some(1, 2.2)
      continue
    }
    if (dieFor < 0.55) {
      const to = style === 'place' ? [0, 1, 2].filter((l) => l !== lane)[rnd() < 0.7 && lane !== 1 ? 0 + (lane === 0 ? 0 : 1) : rnd() < 0.5 ? 0 : 1] : clamp(lane + (lane === 0 ? 1 : lane === 2 ? -1 : rnd() < 0.5 ? -1 : 1), 0, 2)
      let end
      if (style === 'place') {
        const x = (to - 1) * who.side * (1 + 0.1 * bell()) + (to === 1 ? 0.08 * bell() : 0)
        end = go('x', t0, between(0.2, 0.42) * who.pace * (Math.abs(to - lane) > 1 ? 1.3 : 1), x - atX)
        if (restless) {
          const over = (x - atX) * some(0, 0.16), bow = either() * some(0, 0.22), half = (end - t0) / 2
          moves.at(-1).by += over; go('x', end + some(0, 0.1), some(0.15, 0.3), -over)
          go('y', t0, half, bow); go('y', t0 + half, half, -bow)
        }
        atX = x
      } else {
        const by = Math.sign(to - lane) * who.side * (1 + 0.12 * bell())
        const out = go('x', t0, between(0.14, 0.24) * who.pace, by)
        end = go('x', out + between(0.02, 0.2), between(0.22, 0.42) * who.pace, -by - atX + 0.08 * bell())
        atX = 0
      }
      plan.push({ kind: 'lane', lane: to, t0, t1: end })
      lane = to
      t = end
    } else {
      const jump = dieFor < 0.78
      if (!jump && who.fist && rnd() < 0.8) {
        moves.push({ axis: 'fist', t0, t1: t0 + between(0.12, 0.22), hold: between(0.08, 0.35) })
        plan.push({ kind: 'slide', t0, t1: t0 + 0.3 })
        t = t0 + 0.7
      } else {
        const by = (jump ? who.up : -who.down) * (1 + 0.12 * bell()), out = go('y', t0, between(0.14, 0.27) * who.pace, by)
        if (restless && more() < 0.6) { const dip = -Math.sign(by) * some(0.08, 0.3), T = some(0.1, 0.2); go('y', t0 - T, T, dip); go('y', t0, out - t0, -dip) }
        const slip = 0.18 * by * bell()
        go('x', t0, 0.25, slip)
        const hold = rnd() < 0.06 ? 1.2 : between(0.02, 0.3)
        const T = between(0.2, 0.42) * who.pace, over = 0.1 * bell()
        go('y', out + hold, T, -by + over)
        go('y', out + hold + T, 0.3, -over)
        go('x', out + hold, T, -slip)
        plan.push({ kind: jump ? 'jump' : 'slide', t0, t1: out })
        t = out + hold + T
      }
    }
    const rest = rnd() < 0.2 ? between(0.12, 0.3) : between(0.35, 1.3)
    if (restless && rest > 0.7) {
      if (more() < 0.4) fidget(); else if (more() < 0.15) leans()
    }
    t += rest
  }

  const sway = [0, 1, 2, 3].map(() => ({ f: between(0.02, 0.09), p: rnd() * 6.3, a: between(0.06, 0.2) }))
  const shift = between(-0.012, 0.012)        // hands a second: slowly sliding off the chair
  const at = (time) => {
    let x = 0, y = 0, fist = 0, leanX = 0, leanY = 0
    for (const m of moves) {
      if (m.axis === 'leanX') { leanX += m.by * glide((time - m.t0) / (m.t1 - m.t0)); continue }
      if (m.axis === 'leanY') { leanY += m.by * glide((time - m.t0) / (m.t1 - m.t0)); continue }
      if (m.axis === 'fist') { fist = Math.max(fist, Math.min(glide((time - m.t0) / (m.t1 - m.t0)), 1 - glide((time - m.t1 - m.hold) / 0.2))) }
      else if (time > m.t0) { if (m.axis === 'x') x += m.by * glide((time - m.t0) / (m.t1 - m.t0)); else y += m.by * glide((time - m.t0) / (m.t1 - m.t0)) }
    }
    y -= 3.8 - Math.sqrt(3.8 * 3.8 - x * x)     // the elbow stands on the table
    x += leanX + clamp(shift * time, -1, 1) + sway[0].a * Math.sin(sway[0].f * 6.3 * time + sway[0].p)
    y += leanY + sway[1].a * Math.sin(sway[1].f * 6.3 * time + sway[1].p)
    return { x, y, fist, size: size * (1 + 0.06 * Math.sin(sway[2].f * 6.3 * time + sway[2].p)) }
  }

  // ── The camera and the model ──
  const frames = []
  let slowNoise = { x: 0, y: 0 }, id = 1, away = 0, last = at(0)
  for (let time = 0; time < t + 1; time += (1 / fps) * between(0.8, 1.2)) {
    const p = at(time), speed = Math.hypot(p.x - last.x, p.y - last.y) * fps
    last = p
    if (away > 0) away--
    else if (rnd() < 0.004 || (speed > 7 && rnd() < 0.12)) away = 1 + Math.floor(rnd() * Math.min(5, fps * 0.12))
    if (gaps && rnd() < 0.003) { away = Math.round(fps * between(0.32, 0.9)); id++ }
    const hands = []
    slowNoise = { x: slowNoise.x * 0.9 + who.tremble * 0.4 * bell(), y: slowNoise.y * 0.9 + who.tremble * 0.4 * bell() }
    if (!away) hands.push(handAt(id, 'right', {
      x: who.x * aspect + (p.x + slowNoise.x + who.tremble * bell()) * p.size,
      y: who.y - (p.y + slowNoise.y + who.tremble * bell()) * p.size,
    }, p.size * (p.y < -0.4 ? 0.85 : 1) * (1 + 0.02 * bell()), aspect, 1 - 0.93 * p.fist + 0.03 * bell()))
    if (second && time > 1.5 && Math.sin(time * 0.35) > -0.3) hands.push(handAt(900 + Math.floor(time / 18), 'left', {
      x: (who.x + 0.3 * Math.sin(time * 0.9)) * aspect, y: 0.6 + 0.25 * Math.sin(time * 1.7),
    }, size * 1.1, aspect, 1))
    if (rnd() < 0.5) hands.reverse()
    frames.push({ t: time, hands, aspect })
  }
  return { who, plan, frames, at, seconds: t }
}

// A hand whose knuckles have their middle at p; the wrist lies 0.92 hands below.
function handAt(id, side, p, size, aspect, open) {
  const points = Array.from({ length: 21 }, () => ({ x: p.x / aspect, y: p.y - 0.6 * size * open, z: 0 }))
  points[0] = { x: p.x / aspect, y: p.y + 0.92 * size, z: 0 }
  ;[[5, -0.33, 0.02], [9, -0.1, -0.08], [13, 0.13, -0.03], [17, 0.3, 0.09]].forEach(([i, dx, dy]) => { points[i] = { x: (p.x + dx * size) / aspect, y: p.y + dy * size, z: 0 } })
  return { id, side, points, size, open, sure: 0.95 }
}

// ── Three rules ──────────────────────────────────────────────────────────────
function borderRule() {
  let zone = 'center', last = {}
  return {
    read({ t, hands }) {
      const w = hands[0]?.points[0], out = []
      const x = w && 1 - w.x                     // it read the picture before it was mirrored
      const next = !w ? 'center' : w.y < 0.32 ? 'jump' : w.y > 0.72 ? 'slide' : x > 0.68 ? 'left' : x < 0.32 ? 'right' : 'center'
      if (next !== zone && next !== 'center' && t - (last[next] ?? -9) >= 0.25) {
        last[next] = t
        out.push(next === 'left' ? { type: 'step', by: -1, t } : next === 'right' ? { type: 'step', by: 1, t } : { type: next, t })
      }
      zone = next
      return out
    },
  }
}

// Second idea: a quick movement away from the rest position is one step, the way
// back is not. It gets the same rest position, speeds and care as the rule in use.
function flickRule() {
  const steer = makeSteer()
  let set = false, away = 0, last = -9
  return {
    read(f) {
      const out = steer.read(f).filter((e) => e.type !== 'lane'), s = steer.state
      if (!set && f.t > 1) set = steer.settle()
      if (!set || !s.seen) return out
      const x = s.x + clamp(s.vx * 0.055, -0.4, 0.4)
      if (away && (Math.abs(s.x) < 0.3 || Math.sign(s.x) !== away)) away = 0
      if (!away && Math.abs(x) > 0.55 && Math.abs(s.vx) > 2 && Math.sign(s.vx) === Math.sign(x) && Math.abs(s.vx) > 0.8 * Math.abs(s.vy) && f.t - last > 0.2) {
        away = Math.sign(x)
        last = f.t
        out.push({ type: 'step', by: away, t: f.t })
      }
      return out
    },
  }
}

function placeRule(own) {
  const steer = makeSteer(own)
  let set = false
  return {
    read(f) {
      const out = steer.read(f)
      if (!set && f.t > 1) set = steer.settle()
      return out
    },
  }
}

// ── The judge ────────────────────────────────────────────────────────────────
export function judge(rule, { plan, frames }) {
  const events = []
  for (const f of frames) for (const e of rule.read(f)) events.push(e)
  let lane = 1, k = 0, wrong = 0, missed = 0, waits = []
  const seen = events.filter((e) => e.type !== 'lost' && e.type !== 'back')
  plan.forEach((a, i) => {
    const until = plan[i + 1]?.t0 ?? Infinity
    let hit = 0
    while (k < seen.length && seen[k].t < until + 0.02) {
      const e = seen[k++]
      if (e.t < a.t0) { wrong++; if (e.type === 'lane') lane = e.lane; else if (e.type === 'step') lane = clamp(lane + e.by, 0, 2); continue }
      if (e.type === 'jump' || e.type === 'slide') { if (e.type === a.kind && !hit) { hit = 1; waits.push(e.t - a.t0) } else wrong++; continue }
      const next = e.type === 'lane' ? e.lane : clamp(lane + e.by, 0, 2)
      if (a.kind === 'lane' && Math.abs(next - a.lane) < Math.abs(lane - a.lane)) { if (next === a.lane && !hit) { hit = 1; waits.push(e.t - a.t0) } }
      else if (next !== lane || e.type === 'step') wrong++
      lane = next
    }
    if (a.kind === 'lane') { if (lane !== a.lane) missed++; lane = a.lane }
    else if (!hit) missed++
  })
  waits.sort((a, b) => a - b)
  return { wrong, missed, wait: waits[Math.floor(waits.length / 2)] ?? NaN }
}

const CASES = [
  ['near, 30 readings', { size: 0.27, aspect: 16 / 9, fps: 30 }],
  ['usual, 30 readings', { size: 0.19, aspect: 16 / 9, fps: 30 }],
  ['usual, 24 readings', { size: 0.19, aspect: 16 / 9, fps: 24 }],
  ['usual, 15 readings', { size: 0.19, aspect: 16 / 9, fps: 15 }],
  ['far, 30 readings', { size: 0.1, aspect: 16 / 9, fps: 30 }],
  ['4:3 camera, 24', { size: 0.2, aspect: 4 / 3, fps: 24 }],
  ['phone upright, 24', { size: 0.14, aspect: 9 / 16, fps: 24 }],
  ['small movements, 24', { size: 0.19, aspect: 16 / 9, fps: 24, small: true }],
  ['a second hand, 24', { size: 0.19, aspect: 16 / 9, fps: 24, second: true }],
  ['hand often lost, 24', { size: 0.19, aspect: 16 / 9, fps: 24, gaps: true }],
  ['slow arms, 24', { size: 0.19, aspect: 16 / 9, fps: 24, pace: 1.9 }],
  ['fast arms, 24', { size: 0.19, aspect: 16 / 9, fps: 24, pace: 0.55 }],
  ['restless, 24', { size: 0.19, aspect: 16 / 9, fps: 24, restless: true }],
  ['restless, 15', { size: 0.19, aspect: 16 / 9, fps: 15, restless: true }],
]

export function run(rule, options, people = PEOPLE, salt = 0) {
  let wrong = 0, missed = 0, waits = []
  for (let i = 0; i < people; i++) {
    const one = person({ seed: 1000 * salt + 17 * i + 5, ...options })
    const r = judge(rule(one.who), one)
    wrong += r.wrong; missed += r.missed; waits.push(r.wait)
  }
  waits = waits.filter(Number.isFinite).sort((a, b) => a - b)
  return { wrong: wrong / people, missed: missed / people, wait: Math.round(1000 * waits[Math.floor(waits.length / 2)]) }
}

const isMain = process.argv[1]?.endsWith('test-hand-steer.mjs')
if (isMain) {
  const n = (v) => v.toFixed(1).padStart(6)
  console.log(`wrong and missed actions of 100, ${PEOPLE} people each`.padEnd(46), 'wrong missed   ms after the hand began to move')
  let bad = 0
  for (const [name, o] of CASES) {
    const rows = [
      ['before: borders in the picture', borderRule, { ...o, style: 'flick' }],
      ['before, by somebody who knows them', borderRule, { ...o, style: 'flick', borders: true }],
      ['idea b: flicks', flickRule, { ...o, style: 'flick' }],
      ['in use: the lane is where the hand is', () => placeRule(), o],
      ['in use, after the four first moves', (who) => placeRule(reachToRules(who)), o],
    ]
    console.log(`\n${name}`)
    rows.forEach(([label, rule, options], i) => {
      const r = run(rule, options)
      console.log(`  ${label.padEnd(44)}${n(r.wrong)}${n(r.missed)}   ${r.wait}`)
      if (i === 4 && r.wrong + r.missed > (o.gaps || o.small ? 8 : o.restless ? 6 : 1.5)) { bad++; console.log('  too many') }
    })
  }
  // What must never happen, and what always has to.
  const still = (id, side, x, y, open = 1) => handAt(id, side, { x: 0.89 + x * 0.19 + 0.002 * Math.sin(97 * x + 31 * y + (still.n = (still.n || 0) + 1)), y: 0.57 - y * 0.19 }, 0.19, 16 / 9, open)
  const play = (at, until, step = 1 / 30, hung = [0, 0]) => {
    const steer = makeSteer(), out = []
    let stop = false
    for (let t = 0; t < until; t += step) {
      if (t > hung[0] && t < hung[1]) { stop = true; continue }
      // The first picture after it may still show the time before it.
      if (stop) { stop = false; steer.stood(hung[1] - hung[0], t); out.push(...steer.read({ t: hung[0], hands: at(hung[0]), aspect: 16 / 9 }).map((e) => ({ ...e }))); out.push(...steer.wait(t).map((e) => ({ ...e }))) }
      const hands = at(t)
      out.push(...steer.read({ t, hands, aspect: 16 / 9 }).map((e) => ({ ...e })))
      if (t > 0.9 && !steer.state.ready) steer.settle()
    }
    return out.map((e) => (e.type === 'lane' ? `lane ${e.lane}` : e.type)).join(', ')
  }
  const expect = (name, got, want) => { if (got !== want) { bad++; console.log(`  ${name}: got "${got}", expected "${want}"`) } }
  expect('lost for 0.28 s', play((t) => (t > 2 && t < 2.28 ? [] : [still(1, 'right', 0, 0)]), 4), '')
  expect('lost for 1.2 s, back with a new number', play((t) => (t > 2 && t < 3.2 ? [] : [still(t < 3 ? 1 : 2, 'right', 0, 0)]), 5), '')
  expect('lost for 2 s', play((t) => (t > 2 && t < 4 ? [] : [still(1, 'right', 0, 0)]), 6), 'lost, back')
  {
    const at = (hung) => {
      const steer = makeSteer(), out = []
      for (let t = 0; t < 2; t += 1 / 30) { steer.read({ t, hands: [still(1, 'right', 0, 0)], aspect: 16 / 9 }); if (t > 0.9 && !steer.state.ready) steer.settle() }
      if (hung) steer.stood(2.4, 4.4)
      for (let t = 4.4; t < 7; t += 0.1) out.push(...steer.wait(t).map((e) => `${e.type} ${t.toFixed(1)}`))
      return out.join(', ')
    }
    expect('the page hangs for 2.4 s, and the hand is gone afterwards', at(true), 'lost 5.9')
    expect('the hand is gone for 2.4 s', at(false), 'lost 4.4')
  }
  // The page hangs from 2 to 4.4 s: no reading, no call of wait().
  const hang = (at) => play((t) => [still(1, 'right', ...at(t))], 7, 1 / 30, [2, 4.4])
  expect('the page hangs, the hand stays', hang(() => [0, 0]), '')
  expect('the page hangs, the hand is up afterwards and comes down', hang((t) => [0, t < 2 ? 0 : 1.2 * (1 - glide((t - 5) / 0.3))]), '')
  expect('the page hangs, the hand is down afterwards and comes up', hang((t) => [0, t < 2 ? 0 : -1.2 * (1 - glide((t - 5) / 0.3))]), '')
  expect('the page hangs, the hand is on the right afterwards', hang((t) => [t < 2 ? 0 : 1.2, 0]), 'lane 2')
  expect('the page hangs, the hand has gone back to the middle and a little further', hang((t) => [t < 1.5 ? 0 : t < 2 ? 1.2 * glide((t - 1.5) / 0.2) : 0.35, 0]), 'lane 2, lane 1')
  expect('the page hangs, then a jump', hang((t) => [0, 1.3 * glide((t - 5) / 0.2)]), 'jump')
  expect('a second hand while the first is away', play((t) => (t > 2 && t < 4 ? [still(2, 'left', -1.4, 0)] : [still(1, 'right', 0, 0), still(2, 'left', -1.4, 0)]), 6), 'lost, back')
  // The tracker has two numbers for one hand after a jump: the old one stays up there, the new one comes down.
  const up = (t) => 1.4 * (glide((t - 2) / 0.15) - glide((t - 2.4) / 0.25)), left = {}
  expect('one hand with two numbers for a moment', play((t) => {
    if (t < 2.15) return [still(1, 'right', 0, up(t))]
    left.behind ??= still(1, 'right', 0, 1.4)
    return [...(t < 2.6 ? [left.behind] : []), still(2, 'right', 0, up(t), 1 - 0.95 * (glide((t - 4) / 0.15) - glide((t - 4.6) / 0.2)))]
  }, 6), 'jump, slide')
  expect('slowly to the side', play((t) => [still(1, 'right', clamp((t - 2) / 1.6, 0, 1) * 1.3, 0)], 5), 'lane 2')
  expect('slowly up', play((t) => [still(1, 'right', 0, clamp((t - 2) / 1.5, 0, 1) * 1.2)], 6), '')
  expect('from left to right in one go', play((t) => [still(1, 'right', t < 2 ? 0 : -1.2 * glide((t - 2) / 0.3) + 2.4 * glide((t - 3) / 0.4), 0)], 5), 'lane 0, lane 1, lane 2')
  expect('up, held for two seconds, and down again', play((t) => [still(1, 'right', 0, 1.2 * (glide((t - 2) / 0.2) - glide((t - 4) / 0.4)))], 6), 'jump')
  const held = (t) => glide((t - 2) / 0.2) - glide((t - 3.4) / 0.3)
  expect('up and to one side, held there, and back', play((t) => [still(1, 'right', -0.66 * held(t), 1.6 * held(t))], 6), 'jump')
  expect('the same with eight readings a second', play((t) => [still(1, 'right', -0.66 * held(t), 1.6 * held(t))], 6, 1 / 8), 'jump')
  expect('from the left to the middle with seven readings a second', play((t) => [still(1, 'right', -1.1 * (glide((t - 2) / 0.2) - glide((t - 4) / 0.15)), 0)], 6, 1 / 7), 'lane 0, lane 1')
  expect('a fist', play((t) => [still(1, 'right', 0, 0, 1 - 0.95 * (glide((t - 2) / 0.15) - glide((t - 2.6) / 0.2)))], 5), 'slide')
  const once = (t, by) => (Math.abs(t - 3) < 1 / 60 ? by : 0)
  expect('one wrong picture, half a hand lower', play((t) => [still(1, 'right', 0, once(t, -0.6))], 5), '')
  expect('one wrong picture, a hand to the side', play((t) => [still(1, 'right', once(t, 1.1), 0)], 5), '')
  expect('a fist that seems to drop while it opens', play((t) => [still(1, 'right', 0, t > 2.6 && t < 2.68 ? -0.6 : 0, 1 - 0.95 * (glide((t - 2) / 0.15) - glide((t - 2.55) / 0.1)))], 5), 'slide')
  expect('a fist, and then the hand goes down', play((t) => [still(1, 'right', 0, -1.2 * (glide((t - 3.4) / 0.2) - glide((t - 4) / 0.3)), 1 - 0.95 * (glide((t - 2) / 0.15) - glide((t - 2.6) / 0.2)))], 6), 'slide, slide')
  expect('a fist with six readings a second', play((t) => [still(1, 'right', 0, 0, 1 - 0.95 * (glide((t - 2) / 0.15) - glide((t - 2.3) / 0.2)))], 5, 1 / 6), 'slide')
  expect('a hand that was closed all the time', play((t) => [still(1, 'right', 0, 0, 0.1)], 4), '')
  expect('gone downwards out of the picture', play((t) => (t > 2.12 && t < 2.6 ? [] : [still(1, 'right', 0, -1.4 * (glide((t - 2) / 0.2) - glide((t - 2.6) / 0.3)))]), 5), 'slide')

  // Slow hands. Afterwards the hand goes to every lane, and each one has to be right at once.
  const line = (u) => clamp(u, 0, 1), name = (side) => (side < 0 ? 'left' : 'right')
  const round = (t) => glide(t / 0.3) - glide((t - 1) / 0.3) - glide((t - 2) / 0.3) + glide((t - 3) / 0.3), ALL = 'lane 2, lane 1, lane 0, lane 1'
  for (const side of [-1, 1]) for (const speed of [0.2, 0.4, 0.6]) for (const readings of [30, 12]) {
    for (const far of [0.8, 1, 2]) for (const back of [0.35, far / speed]) {
      const there = 2 + far / speed, home = there + 1.5 + back, go = back < 1 ? glide : line
      expect(`carried ${far} to the ${name(side)} at ${speed} hands a second, held there, back in ${back.toFixed(1)} s, ${readings} readings`,
        play((t) => [still(1, 'right', side * far * (line((t - 2) * speed / far) - go((t - there - 1.5) / back)) + round(t - home - 0.5), 0)], home + 5, 1 / readings), `lane ${1 + side}, lane 1, ${ALL}`)
    }
    const leant = 2 + 0.5 / speed
    expect(`leans over by half a lane to the ${name(side)} at ${speed} and stays, ${readings} readings`,
      play((t) => [still(1, 'right', side * 0.5 * line((t - 2) * speed / 0.5) + round(t - leant - 0.5), 0)], leant + 5, 1 / readings), ALL)
  }
  // The middle was taken a whole lane beside the real one. The hand alone cannot tell
  // before it goes a lane further out than the outer one; from then on all is right.
  for (const side of [-1, 1]) {
    const beside = (t) => side * (1 - glide((t - 1.5) / 0.3) + glide((t - 2.5) / 0.3) - glide((t - 3.5) / 0.3) - glide((t - 4.5) / 0.3) + glide((t - 5.5) / 0.3)) + round(t - 6.5)
    expect(`the middle was taken a lane too far to the ${name(side)}`, play((t) => [still(1, 'right', beside(t), 0)], 11), `lane ${1 - side}, lane 1, lane ${1 - side}, lane 1, ${ALL}`)
  }

  {
    const steer = makeSteer()
    for (let t = 0; t < 1; t += 1 / 30) steer.read({ t, aspect: 16 / 9, hands: [still(1, 'left', -3.6, -1.6, 0.4), ...(t > 0.3 ? [still(2, 'right', 0, 0)] : [])] })
    expect('the hand that is held up, not the one that lay there first', String(steer.state.id), '2')
  }

  // Somebody who means nothing: the runner must do nothing. Leaning over by up to
  // eight tenths of a hand every few seconds may be taken for a lane now and then.
  for (const idle of ['calm', 'leans']) {
    let moved = 0, minutes = 0
    for (let i = 0; i < 2 * PEOPLE; i++) {
      const one = person({ seed: 31 * i + 2, size: 0.19, aspect: 16 / 9, fps: 30, idle, second: i % 2 === 1 }), rule = placeRule()
      for (const f of one.frames) for (const e of rule.read(f)) if (e.type !== 'lost' && e.type !== 'back') moved++
      minutes += one.seconds / 60
    }
    console.log(`\n${idle === 'calm' ? 'a hand that is held up, trembles and fidgets' : 'the same by somebody who leans over every few seconds'}, ${minutes.toFixed(0)} minutes: ${moved} actions`)
    if (moved > (idle === 'calm' ? 0 : minutes)) bad++
  }

  // A hand that rests exactly on a border and trembles must not throw the runner about.
  let most = 0
  for (let x = -0.8; x < 0.81; x += 0.05) {
    const steer = makeSteer(), rnd = dice(Math.round(1000 * x) + 9), bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
    let turns = 0
    for (let t = 0; t < 30; t += 1 / 30) {
      const p = { x: 0.89 + (t < 1.2 ? 0 : x + 0.07 * Math.sin(1.9 * t) + 0.03 * bell()) * 0.19, y: 0.57 + 0.03 * bell() * 0.19 }
      const out = steer.read({ t, aspect: 16 / 9, hands: [handAt(1, 'right', p, 0.19, 16 / 9, 1)] })
      if (t > 1 && !steer.state.ready) steer.settle()
      turns += out.filter((e) => e.type === 'lane').length
    }
    most = Math.max(most, turns)
  }
  console.log(`\na hand that rests and wanders near a border for 30 s: ${most} changes of lane at most`)
  if (most > 2) bad++

  if (bad) { console.log(`\n${bad} cases are not good enough`); process.exit(1) }
  console.log('\nall good')
}
