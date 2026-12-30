// What the light between the hands does, without drawing it.
//
//   const light = makeLight()
//   light.feed({ t, hands })             every answer of the hand tracker
//   const scene = light.step(now, T, at) every picture on the screen. T: when the
//                                        camera picture that is shown was taken;
//                                        at: onto(box, video), from shares to px.
//                                        A fourth value, the height of the stage in px,
//                                        keeps the arcs inside it.
//
// Beams join the same finger of two hands. Which hand is which comes from the
// tracker's id, never from its place in the list. Lengths are counted in hand
// sizes, so near to and far from the camera feel the same.
export const TIPS = [4, 8, 12, 16, 20]
const JOINTS = [3, 7, 11, 15, 19]

const IN = 0.16, OUT = 0.13          // seconds the light of a hand takes to come and go
const DEAF = 700                     // ms without any answer: the tracker hangs, light off
const KEEP = 400                     // ms a lost hand is remembered
const AHEAD = 60, EASE = 20          // ms the light runs ahead of the last answer in full, and how it comes to rest after that
const CATCH = 0.045                  // seconds in which the light catches up with a hand that was gone for a moment
const LEAP = 2.5                     // hand sizes between two answers that no hand moves
const FULL = 1.4                     // seconds until a pinch is charged
const TRAIL = 2600                   // ms a painted light lasts
export const RING = 950              // ms a ring lasts

const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const mix = (a, b, k) => a + (b - a) * k
const toward = (was, want, dt, tau) => was + (want - was) * (1 - Math.exp(-dt / tau))
const unit = (x, y) => { const n = Math.hypot(x, y) || 1; return { x: x / n, y: y / n } }

/** How close two fingertips are: 0 from four hand sizes on, 1 when they nearly touch. */
export const closeness = (q) => clamp(1 - (q - 0.3) / 3.9) ** 1.7

// The speed to look ahead with. A hand that slows down is not carried on at its
// old speed, and one that turns round is not carried on at all.
const carry = (now, was) => (now * was <= 0 ? 0 : Math.abs(now) >= Math.abs(was) ? now : Math.sign(now) * Math.max(0, Math.abs(now) - 0.6 * (Math.abs(was) - Math.abs(now))))

/** Where point i of a hand is at time T, between two answers or a little ahead of the last one. */
function place(hand, i, T) {
  const p = track(hand.seen, i, T)
  return { x: p.x + hand.slip.x, y: p.y + hand.slip.y }
}
function track(s, i, T) {
  let j = s.length - 1
  while (j > 0 && s[j].t > T) j--
  const a = s[j], b = s[j + 1], p = a.points[i]
  if (T <= a.t) return { x: p.x, y: p.y }
  if (b) { const k = (T - a.t) / (b.t - a.t), q = b.points[i]; return { x: mix(p.x, q.x, k), y: mix(p.y, q.y, k) } }
  if (s.length < 2) return { x: p.x, y: p.y }
  const z = s[j - 1], q = z.points[i], y = s[j - 2], r = y?.points[i]
  const d1 = a.t - z.t || 1, d2 = y ? z.t - y.t || 1 : 1
  const more = T - a.t - AHEAD, go = more < 0 ? T - a.t : AHEAD + EASE * (1 - Math.exp(-more / EASE))
  const along = (key) => { const v = (p[key] - q[key]) / d1; return p[key] + go * (r ? carry(v, (q[key] - r[key]) / d2) : 0) }
  return { x: along('x'), y: along('y') }
}

export function makeLight() {
  let hands = [], rings = [], trails = [], touching = {}, near = {}
  let heard = -1e9, before = null, duo = 0, hum = { level: 0, near: 0, charge: 0 }

  function feed({ t, hands: found }, now = t) {
    heard = now
    for (const h of hands) { h.gone = !h.there; h.there = false }
    for (const f of found) {
      let h = hands.find((k) => k.id === f.id)
      if (!h) hands.push(h = { id: f.id, power: 0, lit: [1, 1, 1, 1, 1], seen: [], slip: { x: 0, y: 0 }, size: f.size, charge: null, paint: null, points: now })
      const last = h.seen[h.seen.length - 1], palm = f.points[9]
      // The tracker shows a hand it has lost for a moment where it was last.
      const held = last && palm.x === last.points[9].x && palm.y === last.points[9].y && f.points[8].x === last.points[8].x
      if (last && Math.hypot(palm.x - last.points[9].x, palm.y - last.points[9].y) > LEAP * f.size) {
        Object.assign(h, { seen: [], slip: { x: 0, y: 0 }, paint: null })
        h.power *= 0.3
      } else if (h.at && !held && (h.held || h.gone)) {
        h.slip = { x: h.at.x - palm.x, y: h.at.y - palm.y }
        h.seen = []
      }
      h.held = held
      if (!held) {
        if (last && t <= last.t) h.seen = h.seen.filter((s) => s.t < t)
        h.seen.push({ t, points: f.points })
        if (h.seen.length > 6) h.seen.shift()
      }
      Object.assign(h, { there: true, lost: 0, side: f.side, gesture: f.gesture, fingers: f.fingers, pinching: f.pinching ?? f.pinch > 0.8, wanted: f.size })
    }
  }

  function step(now, T, at, stage = 0) {
    const dt = before === null ? 0 : clamp((now - before) / 1000, 0, 0.1)
    before = now
    const high = at({ x: 0, y: 1 }).y - at({ x: 0, y: 0 }).y
    const events = [], beams = [], tips = [], charges = []

    for (const h of hands) {
      const there = h.there && now - heard < DEAF
      h.power = clamp(h.power + (there ? dt / IN : -dt / OUT))
      if (!there) h.lost ||= now
      h.size = toward(h.size, h.wanted, dt, 0.12)
      h.px = h.size * high
      const left = Math.exp(-dt / CATCH)
      h.slip = { x: h.slip.x * left, y: h.slip.y * left }
      h.at = place(h, 9, T)
      h.tips = TIPS.map((i, f) => {
        const p = at(place(h, i, T)), q = at(place(h, JOINTS[f], T))
        // A finger is only taken for folded when the whole hand makes a clear sign.
        const folded = there && !h.pinching && h.gesture && h.gesture !== 'open' && h.fingers && (!h.fingers[f] || (!f && h.gesture === 'point'))
        h.lit[f] = toward(h.lit[f], folded ? (h.gesture === 'fist' ? 0.16 : 0) : 1, dt, 0.09)
        return { ...p, dir: unit(p.x - q.x, p.y - q.y) }
      })
      h.mid = { x: (h.tips[0].x + h.tips[1].x) / 2, y: (h.tips[0].y + h.tips[1].y) / 2 }

      if (there && h.pinching) {
        h.charge ??= { since: now, level: 0 }
        if (!h.charge.level) events.push({ kind: 'charge', id: h.id })
        h.charge.level = clamp((now - h.charge.since) / 1000 / FULL, 0.001)
      } else if (h.charge) {
        if (there) {
          const strength = 0.25 + 0.75 * h.charge.level
          rings.push({ ...h.mid, born: now, strength, size: h.px, id: h.id })
          events.push({ kind: 'release', strength, ...h.mid })
        }
        h.charge = null
      }
      if (h.charge) charges.push({ ...h.mid, level: h.charge.level, size: h.px, id: h.id, power: h.power })
    }
    hands = hands.filter((h) => h.power > 0 || h.there || now - h.lost < KEEP)
    rings = rings.filter((r) => now - r.born < RING)

    const lit = hands.filter((h) => h.power > 0).sort((a, b) => a.id - b.id)
    const [A, B] = [...lit].sort((a, b) => b.power - a.power || a.id - b.id).slice(0, 2).sort((a, b) => a.id - b.id)
    duo = B ? Math.min(A.power, B.power) : 0
    const alive = new Set()

    const join = (a, b, f, g, power, bend, key) => {
      const p = a.tips[f], q = b.tips[g], size = (a.px + b.px) / 2 || 1
      const long = Math.hypot(q.x - p.x, q.y - p.y), far = long / size
      const to = unit(q.x - p.x, q.y - p.y)
      bend *= clamp(far / 1.4)                        // close together the light goes straight across
      const da = unit(mix(to.x, p.dir.x, bend), mix(to.y, p.dir.y, bend)), db = unit(mix(-to.x, q.dir.x, bend), mix(-to.y, q.dir.y, bend))
      const want = closeness(far)
      near[key] = near[key] === undefined ? want : toward(near[key], want, dt, 0.06)
      alive.add(key)
      const middle = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }
      if (far < 0.26 && !touching[key] && power > 0.6) { touching[key] = true; events.push({ kind: 'touch', finger: g, size, ...middle }) }
      if (far > 0.45) touching[key] = false
      // Neighbours fan out a little, so that five beams stay five beams.
      const l = long * 0.3, fan = (g - 2) * Math.min(long, size * 3) * 0.075 * (to.x < 0 ? -1 : 1)
      // An arc that would leave the picture at the top or below lies down before the edge.
      const stay = (y, tip) => {
        if (!stage) return y
        const edge = 0.06 * stage, up = Math.min(tip, (edge - tip / 4) / 0.75), down = Math.max(tip, (stage - edge - tip / 4) / 0.75)
        return y < up ? up + (y - up) * 0.25 : y > down ? down + (y - down) * 0.25 : y
      }
      const pull = (e, d) => ({ x: e.x + d.x * l - to.y * fan, y: stay(e.y + d.y * l + to.x * fan, e.y) })
      beams.push({ key, finger: g, a: p, b: q, ca: pull(p, da), cb: pull(q, db), long, far, size, near: near[key], power })
    }

    if (duo > 0) for (let f = 0; f < 5; f++) join(A, B, f, f, duo * Math.min(A.lit[f], B.lit[f]), 0.4, `${A.id}-${B.id}-${f}`)
    // One hand alone: from the thumb to every finger, or a line painted in the air.
    for (const h of lit) {
      const alone = h === A || h === B ? h.power * (1 - duo) : 0
      if (alone > 0.01) for (let f = 1; f < 5; f++) join(h, h, 0, f, alone * Math.min(h.lit[0], h.lit[f]) * (h.gesture === 'fist' ? 0.3 : 1), 0.55, `${h.id}-${f}`)
      if (h.gesture !== 'point' || h.pinching || !h.there) h.points = now       // since when it does anything else
      if (now - h.points > 140 && duo < 0.2) {
        const p = place(h, 8, T), line = h.paint ??= { id: h.id, points: [] }
        if (!trails.includes(line)) trails.push(line)
        const last = line.points[line.points.length - 1]
        // Points that lie too close give the line no direction: the newest one just moves along.
        const back = line.points[line.points.length - 2]
        if (last && back && Math.hypot(last.x - back.x, last.y - back.y) < 0.035 * h.size) Object.assign(last, p, { born: now })
        else line.points.push({ ...p, born: now })
        if (line.points.length > 260) line.points.shift()
      } else h.paint = null
      h.tips.forEach((p, f) => tips.push({ x: p.x, y: p.y, dir: p.dir, finger: f, size: h.px, power: h.power * h.lit[f], id: h.id }))
    }
    for (const key of Object.keys(near)) if (!alive.has(key)) { delete near[key]; delete touching[key] }

    // A painted line goes with its hand: nothing stays behind in an empty picture.
    for (const line of trails) {
      const own = hands.some((h) => h.id === line.id && h.power > 0)
      if (!own) for (const p of line.points) p.born -= dt * 1000 * 6
      line.points = line.points.filter((p) => now - p.born < TRAIL)
    }
    trails = trails.filter((l) => l.points.length)

    const power = lit.length ? Math.max(...lit.map((h) => h.power)) : 0
    const nearest = beams.reduce((m, b) => Math.max(m, b.near * b.power), 0)
    hum = {
      level: toward(hum.level, power * (duo > 0.5 ? 0.35 + 0.65 * nearest : 0.12 + 0.3 * nearest), dt, 0.08),
      near: toward(hum.near, nearest, dt, 0.08),
      charge: Math.max(0, ...charges.map((c) => c.level)),
    }

    return {
      now, beams, tips, charges, events, hum, duo,
      count: hands.filter((h) => h.there).length,
      rings: rings.map((r) => { const age = (now - r.born) / RING; return { ...r, age, r: r.size * (0.25 + (1.6 + 4.6 * r.strength) * (1 - (1 - age) ** 3)) } }),
      trails: trails.map((l) => ({ id: l.id, points: l.points.map((p) => ({ ...at(p), left: 1 - (now - p.born) / TRAIL })) })),
    }
  }

  return {
    feed, step,
    /** A ring from a click, without a hand. */
    ring: (x, y, size, strength = 0.4) => rings.push({ x, y, born: before ?? 0, strength, size, id: 0 }),
    clear() { hands = []; rings = []; trails = []; touching = {}; near = {}; duo = 0 },
  }
}
